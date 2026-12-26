import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { stats, priceLine, today, type Row } from "../lib/model";
process.env.ERP_LOCAL = "1";
const dir = (process.env.ERP_DATA = mkdtempSync(join(tmpdir(), "metal-test-")));
test("two accounts, invitations, concurrent ledger, price locks, stock, payroll and reports", async (t) => {
  const { db, login, execute, identify, query } = await import("../lib/server");
  const { hash } = await import("../lib/engine");
  after(async () => {
    await (await db()).close();
    rmSync(dir, { recursive: true, force: true });
  });
  const account = async (email: string) =>
    (await identify(
      await login(true, { email, password: "safe-test-password" }),
    ))!;
  const a = await account("a@example.org"),
    b = await account("b@example.org"),
    c = await account("c@example.org");
  const run = async (
    u: Row,
    op = "read",
    x: Row = {},
    rid?: string,
    rev?: number,
  ) => (await execute(u, op, x, rid, rev)).state!;
  await run(a, "create", { company: "Test", name: "Owner" });
  await run(c, "create", { company: "Other", name: "Other" });
  const { link } = await execute(a, "invite", {
    email: b.email,
    role: "employee",
  });
  await run(b, "join", { token: link, name: "Employee" });
  const exp = {
    amount: "500000",
    flow: "expense",
    account: "cashUZS",
    category: "gas",
  };
  const rid = randomUUID();
  await run(b, "ledger", exp, rid);
  await run(b, "ledger", exp, rid);
  const rows = (await run(a)).rows;
  assert.equal(rows.filter((r) => r.kind === "ledger").length, 1);
  assert.equal(
    (await run(c)).rows.some((r) => r.kind === "ledger"),
    false,
  );
  await assert.rejects(run(b, "ledger", exp, randomUUID(), 0), /stale/);
  await run(a, "ledger", {
    amount: "10000000",
    flow: "income",
    account: "bankUZS",
    category: "investment",
  });
  assert.equal(
    (await run(b)).rows.filter((r) => r.kind === "ledger").length,
    1,
  );
  await run(a, "rights", {
    role: "employee",
    id: b.id,
    rights: ["post", "orders", "ledger"],
  });
  assert.equal(
    (await run(b)).rows.filter((r) => r.kind === "ledger").length,
    2,
  );
  await assert.rejects(run(b, "price", {}), /denied/);
  const product = (await run(a, "product", { name: "Panel" })).rows.find(
    (r) => r.name === "Panel",
  )!.id;
  const price = {
    product,
    color: "ral3020",
    thickness: "thickness0",
    unit: "m",
    cost: "100.05",
    cash: "150.25",
  };
  assert.throws(() => priceLine(rows, price), /noPrice/);
  await run(a, "price", price);
  const emp = await run(b);
  assert.equal(emp.rows.find((r) => r.kind === "price")!.cost, undefined);
  const line = priceLine(emp.rows, {
    ...price,
    qty: 2,
    length: "2.5",
    method: "cash",
    discount: 10,
    delivery: 5,
  });
  assert.equal(line.total, "681.12");
  let state = await run(b, "order", { name: "Buyer", lines: [line] });
  const id = state.rows.find((r) => r.kind === "order")!.id;
  await assert.rejects(run(a, "status", { id, status: "confirmed" }), /stock/);
  await run(a, "roll", {
    ...price,
    length: 20,
    weight: 30,
    width: 1,
    purchase: 2000,
    name: "R1",
    supplier: "Factory",
    location: "A",
  });
  state = await run(a, "status", { id, status: "confirmed" });
  const roll = state.rows.find((r) => r.kind === "roll")!.id;
  await run(a, "price", { ...price, cash: 300, cost: 200 });
  const machine = "machine0";
  for (const meters of [2, 3]) {
    await run(a, "start", { order: id, index: 0, machine });
    await assert.rejects(
      run(a, "finish", { machine, roll, meters, waste: 100 }),
      /stock/,
    );
    state = await run(a, "finish", { machine, roll, meters, waste: "0.25" });
    await assert.rejects(run(a, "finish", { machine, roll, meters }), /denied/);
  }
  assert.equal(state.rows.find((r) => r.id === roll)!.left, "14.5");
  await run(b, "payment", { id, amount: 600, account: "cashUZS" });
  assert.equal(stats((await run(a)).rows).revenue.toString(), "0");
  state = await run(a, "status", { id, status: "delivered" });
  const total = stats(state.rows);
  assert.equal(total.revenue.toString(), "681.12");
  assert.equal(total.cogs.toString(), "500.25");
  assert.equal(total.net.toString(), "-499819.13");
  assert.equal(
    (await run(b)).rows.find((r) => r.id === id)!.lines[0].cost,
    undefined,
  );
  await run(a, "transfer", {
    account: "cashUZS",
    target: "bankUZS",
    amount: 500,
  });
  state = await run(a, "pay", {
    type: "advance",
    month: today().slice(0, 7),
    person: b.id,
    amount: 500,
    account: "bankUZS",
  });
  assert.equal(stats(state.rows).expense.toString(), "500500");
  const expense = rows.find((r) => r.kind === "ledger")!.id;
  await run(a, "reverse", { id: expense, note: "Correction" });
  await assert.rejects(
    run(a, "reverse", { id: expense, note: "Again" }),
    /duplicate/,
  );
  await assert.rejects(
    query("delete from entries where kind='ledger'"),
    /immutable/,
  );
  const newLine = priceLine(state.rows, {
    ...price,
    qty: "2",
    length: 1,
    method: "cash",
  });
  const created = await run(b, "order", {
    name: "Second buyer",
    lines: [newLine],
    amount: 100,
    account: "cashUZS",
  });
  const second = created.rows.find((r) => r.number === "MP-00002")!.id;
  await run(a, "status", { id: second, status: "confirmed" });
  await run(a, "start", { machine, order: second, index: 0 });
  await run(a, "stop", { machine });
  const cancelled = await run(a, "status", {
    id: second,
    status: "cancelled",
    account: "cashUZS",
  });
  assert.equal(cancelled.rows.find((r) => r.id === roll)!.reserved, "0");
  assert.equal(cancelled.rows.find((r) => r.id === roll)!.left, "14.5");
  assert.equal(stats(cancelled.rows).net.toString(), "-319.13");
  const record = {
    ...exp,
    date: "2020-01-01",
    time: "11:30",
    category: "tax",
    amount: "10.20",
  };
  await assert.rejects(
    run(a, "import", {
      type: "ledger",
      rows: [record, { ...record, time: "11:30:00" }],
    }),
    /duplicate/,
  );
  assert.equal(
    stats((await run(a)).rows, "2020", "2021").expense.toString(),
    "0",
  );
  await run(a, "import", { type: "ledger", rows: [record] });
  assert.equal(
    stats((await run(a)).rows, "2020", "2021").expense.toString(),
    "10.2",
  );
  const current = (await run(a)).rev;
  const race = await Promise.allSettled(
    [1, 2].map((n) =>
      run(
        a,
        "ledger",
        { ...exp, amount: n, category: "material" },
        randomUUID(),
        current,
      ),
    ),
  );
  assert.equal(race.filter((r) => r.status === "fulfilled").length, 1);
  const token = await login(false, {
    email: a.email,
    password: "safe-test-password",
  });
  await query("delete from sessions where token=$1", hash(token));
  assert.equal(await identify(token), undefined);
  const again = await identify(
    await login(false, { email: a.email, password: "safe-test-password" }),
  );
  assert.equal(stats((await run(again!)).rows).net.toString(), "-329.33");
});
