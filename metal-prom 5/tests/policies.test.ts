import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
test("hosted migrations isolate tenant revisions and deny direct ledger access", async () => {
  const pg = new PGlite();
  try {
    // Minimal Supabase schema contracts for migration and SQL role tests.
    await pg.exec(`create role authenticated; create role anon; create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select current_setting('test.uid')::uuid$$;
 create schema storage;create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create publication supabase_realtime;`);
    for (const f of ["001_core", "002_hosted", "003_notifications"])
      await pg.exec(
        await readFile("supabase/migrations/" + f + ".sql", "utf8"),
      );
    const uid = randomUUID(),
      cid = randomUUID(),
      other = randomUUID();
    await pg.exec(`insert into auth.users values('${uid}');insert into companies(id,name) values('${cid}','A'),('${other}','B');
 insert into memberships values('${cid}','${uid}');set test.uid='${uid}';set role authenticated;`);
    assert.deepEqual((await pg.query("select id from companies")).rows, [
      { id: cid },
    ]);
    for (const sql of [
      "select * from entries",
      "select * from changes",
      "select * from deliveries",
      "select erp_snapshot('" + cid + "')",
      "update companies set name='x'",
      "delete from memberships",
    ])
      await assert.rejects(pg.query(sql), /permission denied/);
    await pg.exec("reset role; set role anon");
    await assert.rejects(
      pg.query("select * from companies"),
      /permission denied/,
    );
    await pg.exec("reset role; set role service_role");
    assert.equal(
      (await pg.query<Row>("select erp_snapshot($1) as s", [cid])).rows[0].s
        .name,
      "A",
    );
  } finally {
    await pg.close();
  }
});
type Row = { s: { name: string } };
