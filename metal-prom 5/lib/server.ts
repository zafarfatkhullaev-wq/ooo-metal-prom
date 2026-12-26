import { createClient } from "@supabase/supabase-js";
import { PGlite } from "@electric-sql/pglite";
import { readFile, mkdir } from "node:fs/promises";
import { randomUUID, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { apply, hash, view } from "./engine";
import { type Row, type State } from "./model";
export const local = process.env.ERP_LOCAL === "1";
const data = process.env.ERP_DATA || ".data";
export const cloud = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
const g = globalThis as typeof globalThis & { mpdb?: Promise<PGlite> };
export function db() {
  return (g.mpdb ??= (async () => {
    await mkdir(data, { recursive: true, mode: 0o700 });
    const pg = new PGlite(data + "/pg");
    if (
      !(await pg.query("select 1 from pg_class where relname='companies'")).rows
        .length
    )
      await pg.exec(await readFile("supabase/migrations/001_core.sql", "utf8"));
    await pg.exec(`create table if not exists users(id uuid primary key,email text unique, password text);
 create table if not exists sessions(token text primary key, person uuid references users(id), expiry timestamptz);
 create table if not exists blobs(id uuid primary key, company uuid references companies(id),mime text, body bytea);`);
    return pg;
  })());
}
export async function query(sql: string, ...params: any[]) {
  return (await (await db()).query<Row>(sql, params)).rows[0];
}
const stretch = async (password: string, salt: string) =>
  (await promisify(scrypt)(password, salt, 64)) as Buffer;
export async function login(signup: boolean, x: Row) {
  const email = z.email().max(254).parse(x.email.toLowerCase().trim()),
    pass = z.string().min(10).max(128).parse(x.password);
  let user = await query("select * from users where email=$1", email);
  if (signup) {
    if (user) throw Error("duplicate");
    const id = randomUUID(),
      password = (await stretch(pass, id)).toString("hex");
    user = await query(
      "insert into users values($1,$2,$3) returning id",
      id,
      email,
      password,
    );
  } else if (
    !user ||
    !timingSafeEqual(
      await stretch(pass, user.id),
      Buffer.from(user.password, "hex"),
    )
  )
    throw Error("credentials");
  const token = randomBytes(32).toString("hex");
  await query(
    "insert into sessions values($1,$2,now()+interval '12 hours')",
    hash(token),
    user.id,
  );
  return token;
}
export async function identify(token: string) {
  if (!token) return null;
  if (local)
    return query(
      "select id,email from users join sessions on person=id where token=$1 and expiry>now()",
      hash(token),
    );
  const sb = cloud();
  const {
    data: { user },
  } = await sb.auth.getUser(token);
  if (!user || !user.email_confirmed_at) return null;
  if (
    user.factors?.some((f) => f.status === "verified") &&
    JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).aal !==
      "aal2"
  )
    throw Error("mfa");
  return { id: user.id, email: user.email! };
}
function unwrap(r: any) {
  if (r.error) throw Error(r.error.message);
  return r.data;
}
export async function snapshot(cid: string): Promise<State> {
  return local
    ? (await query("select erp_snapshot($1) as s", cid)).s
    : unwrap(await cloud().rpc("erp_snapshot", { cid }));
}
export async function getCompany(uid: string) {
  const r = local
    ? await query(
        "select company,revision from memberships join companies on id=company where person=$1",
        uid,
      )
    : unwrap(
        await cloud()
          .from("memberships")
          .select("company,companies(revision)")
          .eq("person", uid)
          .maybeSingle(),
      );
  return r && { id: r.company, rev: r.revision ?? r.companies.revision };
}
export async function execute(
  user: Row,
  op: string,
  x: Row = {},
  rid = randomUUID() as string,
  rev?: number,
) {
  const uid = user.id,
    member = await getCompany(uid);
  if (member && op === "read" && member.rev === rev) return { same: true };
  let cid = member?.id;
  if (!cid && op === "join") {
    const h = hash(z.string().parse(x.token));
    cid = (
      local
        ? await query(
            "select company from entries where kind='invite' and data->>'hash'=$1",
            h,
          )
        : unwrap(
            await cloud()
              .from("entries")
              .select("company")
              .eq("kind", "invite")
              .eq("data->>hash", h)
              .maybeSingle(),
          )
    )?.company;
    if (!cid) throw Error("denied");
  } else if (!cid && op !== "create") return { setup: true, email: user.email };
  else if (member && ["join", "create"].includes(op)) throw Error("duplicate");
  const s: State = cid
    ? await snapshot(cid)
    : { id: randomUUID(), name: "", rev: 0, rows: [] };
  if (op === "read") return { state: view(s, uid) };
  const req = z.uuid().parse(rid);
  if (member) {
    const seen = local
      ? await query(
          "select revision from changes where company=$1 and request=$2 and actor=$3",
          cid,
          req,
          uid,
        )
      : unwrap(
          await cloud()
            .from("changes")
            .select("revision")
            .eq("company", cid)
            .eq("request", req)
            .eq("actor", uid)
            .maybeSingle(),
        );
    if (seen) return { state: view(s, uid) };
    if (rev !== undefined && rev !== s.rev) throw Error("stale");
  }
  const { batch, link } = apply(s, uid, user.email, op, x);
  const args = {
    cid: s.id,
    expected: s.rev,
    uid,
    rid: req,
    op,
    title: s.name,
    batch,
  };
  if (local)
    await query(
      "select erp_commit($1,$2,$3,$4,$5,$6,$7)",
      s.id,
      s.rev,
      uid,
      req,
      op,
      s.name,
      JSON.stringify(batch),
    );
  else unwrap(await cloud().rpc("erp_commit", args));
  return { state: view(await snapshot(s.id), uid), link };
}
