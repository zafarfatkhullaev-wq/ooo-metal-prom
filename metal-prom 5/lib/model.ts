import Decimal from "decimal.js";
Decimal.set({ precision: 50 });
export type Row = Record<string, any>;
export type State = { id: string; name: string; rev: number; rows: Row[] };
export const D = (v: any = 0) => new Decimal(v === "" || v === null ? 0 : v);
export const money = (v: any) => D(v).toFixed(2);
export const sum = (rs: Row[], field: string | ((r: Row) => any)) =>
  rs.reduce<Decimal>(
    (n, r) => n.plus(D(typeof field === "string" ? r[field] : field(r))),
    D(0),
  );
export const now = () =>
  new Date(Date.now() + 18000000).toISOString().slice(0, 19);
export const today = () => now().slice(0, 10);
export const roles: Record<string, string[]> = {
  owner:
    "ledger post profit reverse team prices warehouse produce orders crm payroll settings audit".split(
      " ",
    ),
  admin:
    "ledger post profit prices warehouse produce orders crm payroll audit".split(
      " ",
    ),
  accountant: "ledger post profit crm payroll".split(" "),
  cashier: ["ledger", "post", "crm"],
  sales: ["orders", "post", "crm"],
  store: ["warehouse"],
  operator: ["produce"],
  employee: ["orders", "post"],
};
export const allowed = (m: Row, p: string) =>
  !!m &&
  !m.disabled &&
  (!p || m.role === "owner" || (m.rights || roles[m.role]).includes(p));
export const incomes =
  "retail cashSale bankSale debtIn prepaid investment loan otherIn".split(" ");
export const expenses =
  "coil material salary electricity gas water transport delivery repair tax ads rent loanPay otherOut".split(
    " ",
  );
export const units = ["m", "m²", "pcs", "kg", "t"];
export const methods = ["cash", "bank", "wholesale"];
export const statusList = [
  "new",
  "confirmed",
  "making",
  "ready",
  "shipping",
  "delivered",
  "cancelled",
];
export const key = (r: Row) =>
  [r.product, r.color, r.thickness, r.unit].join("/");
export function priceLine(rows: Row[], x: Row) {
  const find = (kind: string, id: string) =>
    rows.find((r) => r.kind === kind && r.id === id && !r.archived);
  const p = find("product", x.product),
    color = find("color", x.color),
    th = find("thickness", x.thickness);
  const price = rows.find(
    (r) => r.kind === "price" && r.key === key(x) && !r.archived,
  );
  if (
    !p ||
    !color ||
    !th ||
    !price ||
    !methods.includes(x.method) ||
    !D(price[x.method]).gt(0)
  )
    throw Error("noPrice");
  const length = D(x.length),
    qty = D(x.qty),
    width = D(x.width || p.width),
    meters = length.mul(qty),
    area = meters.mul(width);
  const bill = (
    {
      m: meters,
      "m²": area,
      pcs: qty,
      kg: D(x.weight),
      t: D(x.weight).div(1000),
    } as Row
  )[x.unit];
  const discount = D(x.discount),
    delivery = D(x.delivery),
    unitPrice = price[x.method];
  if (
    !bill?.gt(0) ||
    !qty.isInteger() ||
    !qty.gt(0) ||
    !length.gt(0) ||
    width.lt(0) ||
    discount.lt(0) ||
    delivery.lt(0) ||
    discount.gt(100)
  )
    throw Error("invalid");
  const subtotal = D(money(bill.mul(unitPrice))),
    off = D(money(subtotal.mul(discount).div(100))),
    cost = price.cost == null ? undefined : money(bill.mul(price.cost));
  return {
    product: p.id,
    name: p.name,
    color: color.id,
    ral: color.name,
    thickness: th.id,
    mm: th.name,
    method: x.method,
    unit: x.unit,
    width: width.toString(),
    length: length.toString(),
    qty: qty.toString(),
    weight: x.weight,
    meters: meters.toString(),
    area: area.toString(),
    bill: bill.toString(),
    unitPrice,
    discount: discount.toString(),
    delivery: money(delivery),
    off: money(off),
    subtotal: money(subtotal),
    total: money(subtotal.minus(off).plus(delivery)),
    cost,
    profit:
      cost === undefined ? undefined : money(subtotal.minus(off).minus(cost)),
    done: "0",
    alloc: [] as Row[],
  };
}
export function stats(rows: Row[], start = "", end = "9999") {
  const rs = rows.filter((r) => r.date >= start && r.date <= end),
    l = rs.filter((r) => r.kind === "ledger" && r.flow !== "transfer");
  const sold = rows.filter(
    (r) =>
      r.kind === "order" &&
      r.sold >= start &&
      r.sold <= end &&
      r.status === "delivered",
  );
  const inc = sum(
      l.filter((r) => r.flow === "income"),
      "base",
    ),
    out = sum(
      l.filter((r) => r.flow === "expense"),
      "base",
    );
  const sales = l.filter((r) =>
    ["retail", "cashSale", "bankSale"].includes(r.category),
  );
  const revenue = sum(sold, "total").plus(sum(sales, "base")),
    cogs = sum(sold, "cost").plus(sum(sales, "cost"));
  const operating = sum(
    l.filter(
      (r) =>
        r.flow === "expense" &&
        !["coil", "material", "loanPay", "debtOut", "refund", "tax"].includes(
          r.category,
        ),
    ),
    "base",
  );
  const tax = sum(
      l.filter((r) => r.category === "tax"),
      "base",
    ),
    gross = revenue.minus(cogs);
  return {
    income: inc,
    expense: out,
    flow: inc.minus(out),
    revenue,
    cogs,
    operating,
    tax,
    gross,
    net: gross.minus(operating).minus(tax),
    orders: D(
      rs.filter((r) => r.kind === "order" && r.status !== "cancelled").length,
    ),
    meters: sum(
      rs.filter((r) => r.kind === "production"),
      "meters",
    ),
  };
}
export function wages(rows: Row[], person: string, month: string) {
  const profile = rows.find((r) => r.id === person)!,
    rs = rows.filter(
      (r) => r.person === person && (r.month || r.date?.slice(0, 7)) === month,
    );
  const shifts = rs.filter((r) => r.kind === "attendance"),
    hours = sum(shifts, "hours"),
    meters = sum(
      rs.filter((r) => r.kind === "production"),
      "meters",
    );
  const paid = sum(
      rs.filter((r) => r.kind === "pay" && r.type !== "bonus"),
      "amount",
    ),
    bonus = sum(
      rs.filter((r) => r.kind === "pay" && r.type === "bonus"),
      "amount",
    );
  const earned = D(profile.monthly)
    .plus(D(profile.daily).mul(shifts.length))
    .plus(D(profile.perMeter).mul(meters))
    .plus(bonus);
  return { hours, meters, paid, bonus, earned, remaining: earned.minus(paid) };
}
export const stockValue = (r: Row) => D(r.purchase).mul(r.left).div(r.length);
