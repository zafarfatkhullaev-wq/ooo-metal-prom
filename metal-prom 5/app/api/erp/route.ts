import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hash } from "@/lib/engine";
import {
  local,
  cloud,
  query,
  login,
  identify,
  execute,
  getCompany,
} from "@/lib/server";
export const runtime = "nodejs";
const json = (v: any, status = 200) =>
  NextResponse.json(v, {
    status,
    headers: { "Cache-Control": "private,no-store" },
  });
export async function POST(req: NextRequest) {
  try {
    if (local && !["127.0.0.1", "localhost"].includes(req.nextUrl.hostname))
      return json({ error: "denied" }, 403);
    if (
      !req.headers.get("x-metal") ||
      Number(req.headers.get("content-length")) > 3500000
    )
      return json({ error: "invalid" }, 400);
    if (
      local &&
      req.headers.get("origin") &&
      new URL(req.headers.get("origin")!).host !== req.headers.get("host")
    )
      throw Error("denied");
    const token = local
      ? req.cookies.get("mp_session")?.value || ""
      : req.headers.get("authorization")?.slice(7) || "";
    const { op, x = {}, rid, rev } = await req.json();
    if (local && ["login", "signup"].includes(op)) {
      const session = await login(op === "signup", x);
      const res = json({ ok: true });
      res.cookies.set("mp_session", session, {
        httpOnly: true,
        sameSite: "strict",
        path: "/",
        maxAge: 43200,
      });
      return res;
    }
    const u = await identify(token);
    if (!u) return json({ guest: true, local }, 401);
    if (local && ["logout", "others"].includes(op)) {
      await query(
        op === "logout"
          ? "delete from sessions where token=$1"
          : "delete from sessions where token<>$1 and person=$2",
        hash(token),
        ...(op === "others" ? [u.id] : []),
      );
      const res = json({ ok: true });
      if (op === "logout") res.cookies.delete("mp_session");
      return res;
    }
    if (op === "upload" || op === "download") {
      const cid = (await getCompany(u.id))?.id;
      const v = await execute(u, "read");
      if (!cid || !v.state) throw Error("denied");
      if (op === "upload") {
        const mime = z
          .enum(["image/png", "image/jpeg", "image/webp", "application/pdf"])
          .parse(x.mime);
        const body = Buffer.from(x.body, "base64"),
          id = randomUUID();
        if (!body.length || body.length > 2097152) throw Error("invalid");
        if (local)
          await query(
            "insert into blobs values($1,$2,$3,$4)",
            id,
            cid,
            mime,
            body,
          );
        else if (
          (
            await cloud()
              .storage.from("erp")
              .upload(cid + "/" + id, body, { contentType: mime })
          ).error
        )
          throw Error("failed");
        return json({ id });
      }
      const id = z.uuid().parse(x.id);
      if (!v.state.rows.some((r) => [r.receipt, r.image].includes(id)))
        throw Error("denied");
      if (local) {
        const r = await query(
          "select * from blobs where id=$1 and company=$2",
          id,
          cid,
        );
        return json({
          url:
            "data:" +
            r.mime +
            ";base64," +
            Buffer.from(r.body).toString("base64"),
        });
      }
      const { data, error } = await cloud()
        .storage.from("erp")
        .createSignedUrl(cid + "/" + id, 120);
      if (error) throw Error("failed");
      return json({ url: data.signedUrl });
    }
    return json(await execute(u, op, x, rid, rev));
  } catch (e: any) {
    const msg = e instanceof z.ZodError ? "invalid" : String(e.message);
    const error =
      [
        "invalid",
        "failed",
        "stock",
        "duplicate",
        "denied",
        "credentials",
        "noPrice",
        "stale",
        "mfa",
      ].find((k) => msg.includes(k)) || "failed";
    if (error === "failed")
      console.error("ERP request failed", e.code || e.name);
    return json({ error }, error === "denied" ? 403 : 400);
  }
}
