import { createClient } from "@supabase/supabase-js";
import { mkdir, readFile, writeFile, readdir } from "node:fs/promises";
import { join } from "node:path";
const [mode, dir] = process.argv.slice(2);
if (!dir || !["backup", "restore"].includes(mode))
  throw Error("Specify backup or restore and a directory");
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);
const bucket = db.storage.from("erp");
const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};
const id = /^[a-f0-9-]{36}$/;
if (mode === "backup") {
  await mkdir(join(dir, "erp"));
  for (let start = 0; ; start += 500) {
    const companies = unwrap(
      await db
        .from("companies")
        .select("id")
        .order("id")
        .range(start, start + 499),
    );
    for (const { id: cid } of companies) {
      const path = join(dir, "erp", cid);
      await mkdir(path);
      for (let offset = 0; ; offset += 100) {
        const files = unwrap(
          await bucket.list(cid, {
            limit: 100,
            offset,
            sortBy: { column: "name", order: "asc" },
          }),
        );
        for (const file of files) {
          if (!id.test(file.name)) throw Error("Unexpected object key");
          const blob = unwrap(await bucket.download(cid + "/" + file.name));
          await writeFile(
            join(path, file.name),
            Buffer.from(await blob.arrayBuffer()),
          );
          await writeFile(join(path, file.name + ".mime"), blob.type);
        }
        if (files.length < 100) break;
      }
    }
    if (companies.length < 500) break;
  }
} else {
  await readFile(join(dir, "complete"));
  for (const c of await readdir(join(dir, "erp"))) {
    if (!id.test(c)) continue;
    const folder = join(dir, "erp", c);
    for (const f of await readdir(folder)) {
      if (!id.test(f)) continue;
      unwrap(
        await bucket.upload(c + "/" + f, await readFile(join(folder, f)), {
          contentType: await readFile(join(folder, f + ".mime"), "utf8"),
          upsert: false,
        }),
      );
    }
  }
}
