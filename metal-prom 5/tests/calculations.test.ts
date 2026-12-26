import { test } from "node:test";
import assert from "node:assert/strict";
import { priceLine, key, stats, D, money, type Row } from "../lib/model";
import { catalog } from "../lib/seed";
const input = {
  product: "product0",
  color: "ral6005",
  thickness: "thickness0",
  qty: "3",
  length: "2.45",
  width: "1.2",
  weight: "1250",
  method: "bank",
  delivery: "12.5",
  discount: 5,
};
for (const [unit, expected] of Object.entries({
  "m²": "8.82",
  m: "7.35",
  kg: "1250",
  t: "1.25",
  pcs: "3",
})) {
  test("Billable quantity and half-up rounding for " + unit, () => {
    const x = { ...input, unit };
    const price = { kind: "price", key: key(x), bank: "102.07", cost: "8.28" };
    const r = priceLine([...catalog(), price], x);
    assert.equal(r.bill, expected);
    assert.equal(r.total, money(D(r.subtotal).minus(r.off).plus("12.5")));
    assert.equal(r.cost, money(D(expected).times("8.28")));
    assert.throws(
      () => priceLine([...catalog(), price], { ...x, method: "cash" }),
      /noPrice/,
    );
  });
}
test("cash flow, historical profit and taxes are distinct", () => {
  const rs: Row[] = [];
  for (const [flow, categories] of Object.entries({
    income: ["retail", "investment", "loan", "prepaid", "debtIn"],
    expense: ["loanPay", "coil", "material", "tax", "gas", "debtOut"],
    transfer: ["transfer"],
  })) {
    for (const category of categories)
      rs.push({
        kind: "ledger",
        date: "2024-02-29",
        category,
        flow,
        base: "120.01",
        cost: category === "retail" ? "40.02" : undefined,
      });
  }
  const v = stats(rs, "2024-02-29", "2024-02-29");
  assert.equal(v.revenue.toString(), "120.01");
  assert.equal(v.gross.toString(), "79.99");
  assert.equal(v.net.toString(), "-160.03");
  assert.equal(v.flow.toString(), "-120.01");
  assert.equal(stats(rs, "2025").net.toString(), "0");
});
