import { useState, useEffect, type ReactNode } from "react";
import {
  Building2,
  LayoutDashboard,
  ChartNoAxesCombined,
  Bell,
  Calculator,
  ShoppingBag,
  History,
  Users,
  ArrowRightLeft,
  Wallet,
  Landmark,
  ChartPie,
  HandCoins,
  BadgeDollarSign,
  Cylinder,
  Package,
  Boxes,
  ClipboardList,
  Truck,
  Factory,
  Cog,
  Recycle,
  Contact,
  CalendarCheck,
  Coins,
  ShieldCheck,
  CalendarDays,
  ChartColumn,
  ChartLine,
  Layers,
  SlidersHorizontal,
  Tags,
  Palette,
  Ruler,
  Activity,
  Settings,
  UserRound,
  LogOut,
  Plus,
  Minus,
  Search,
  PanelLeft,
  ChevronRight,
  Menu,
  ArrowUpRight,
  Printer,
  Copy,
  Download,
  Upload,
  Send,
  Trash2,
  ArrowDownLeft,
  FileText,
  ChevronDown,
  Warehouse,
  PackagePlus,
  Check,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button as B } from "@/components/ui/button";
import {
  allowed,
  D,
  key,
  priceLine,
  today,
  now,
  money,
  sum,
  stockValue,
  roles,
  methods,
  units,
  incomes,
  expenses,
  wages,
  type Row,
} from "@/lib/model";
import { Brand, api, sb, type Props } from "./client";
import {
  Table,
  Fields,
  Picture,
  Dialog,
  fmt,
  Empty,
  saveFile,
  parseFile,
  type Field,
} from "./common";
import Reports from "./reports";
const groups: Record<string, string[]> = {
  main: ["dashboard", "analytics", "notifications"],
  trade: ["calculator", "orders", "salesHistory", "customers"],
  finance: ["ledger", "till", "banks", "net", "debts", "rate"],
  stockGroup: ["rolls", "products", "accessories", "movements", "suppliers"],
  factory: ["machines", "production", "scraps"],
  staff: ["people", "attendance", "payroll", "rights"],
  reports: ["dailyReport", "monthlyReport", "annual", "years"],
  manage: [
    "adminPanel",
    "prices",
    "colors",
    "gauges",
    "audit",
    "settings",
    "profile",
    "logout",
  ],
};
const pages = Object.values(groups).flat();
const icons = [
  LayoutDashboard,
  ChartNoAxesCombined,
  Bell,
  Calculator,
  ShoppingBag,
  History,
  Users,
  ArrowRightLeft,
  Wallet,
  Landmark,
  ChartPie,
  HandCoins,
  BadgeDollarSign,
  Cylinder,
  Package,
  Boxes,
  ClipboardList,
  Truck,
  Factory,
  Cog,
  Recycle,
  Contact,
  CalendarCheck,
  Coins,
  ShieldCheck,
  CalendarDays,
  ChartColumn,
  ChartLine,
  Layers,
  SlidersHorizontal,
  Tags,
  Palette,
  Ruler,
  Activity,
  Settings,
  UserRound,
  LogOut,
];
const permission: Record<string, string> = {
  net: "profit",
  analytics: "ledger",
  till: "ledger",
  banks: "ledger",
  customers: "crm",
  suppliers: "crm",
  debts: "crm",
  rights: "team",
  audit: "audit",
  settings: "settings",
  adminPanel: "prices",
  prices: "prices",
  ...Object.fromEntries(groups.reports.map((p) => [p, "ledger"])),
};
const priceFields =
  "product color thickness unit cost cash bank wholesale maxDiscount";
const ledgerFields =
  "date time flow category account amount rate cost note partner";
const numeric =
  "amount received purchase width length weight qty hours meters waste cost low rate cash bank wholesale discount delivery maxDiscount percent monthly daily perMeter threshold".split(
    " ",
  );
const standard: Record<string, string[]> = {
  unit: units,
  method: methods,
  currency: ["UZS", "USD"],
  role: Object.keys(roles).slice(1),
};
const related =
  "person contact color thickness product machine roll category order".split(
    " ",
  );
const events = [
  "summary",
  "income",
  "expense",
  "order",
  "finish",
  "low",
  "overdue",
  "price",
  "large",
];
export default function Workspace({ s, t, run, notify, tools, busy }: Props) {
  const [page, P] = useState("dashboard"),
    [collapsed, C] = useState(false),
    [menu, M] = useState(false),
    [search, Q] = useState(""),
    [modal, O] = useState(""),
    [x, X] = useState<Row>({}),
    [calc, A] = useState<Row>({}),
    [cart, K] = useState<Row[]>([]),
    [ids, I] = useState<string[]>([]),
    [month, H] = useState(today().slice(0, 7));
  const me = s.me,
    rows = s.rows,
    can = (right = "") => allowed(me, right),
    all = (k: string) => rows.filter((r) => r.kind === k),
    active = (k: string) => all(k).filter((r) => !r.archived && !r.disabled),
    get = (id: string) => rows.find((r) => r.id === id),
    rev = (k: string) => all(k).reverse();
  const priceOK = can("prices"),
    confidential = can("profit") || priceOK;
  const display = (r?: Row): string =>
    !r
      ? "—"
      : r.kind === "account"
        ? t(r.name) + " · " + r.currency
        : r.kind === "color"
          ? t(r.name) + " " + t(r.description)
          : r.number || r.name || r.id;
  const go = (p: string) => {
    if (p === "logout") {
      run("logout");
      return;
    }
    if (!can(permission[p])) return;
    P(p);
    M(false);
    O("");
    Q("");
    window.scrollTo(0, 0);
  };
  const ops = (k: string) =>
    active(k).map((r) => [r.id, display(r)] as [string, string]);
  const account = "cashUZS",
    options = (a: string[]) => a.map((k) => [k, t(k)] as [string, string]);
  const sales = rev("order"),
    payments = rev("ledger").sort((a, b) =>
      (b.date + b.time).localeCompare(a.date + a.time),
    );
  const debts = [
    ...rev("debt"),
    ...sales
      .filter((r) => r.status !== "cancelled" && D(r.total).gt(r.paid))
      .map((r) => ({ ...r, amount: r.total, type: "owed" }) as Row),
  ];
  const late = debts.filter((r) => r.due < today() && D(r.amount).gt(r.paid));
  const low = [...all("roll"), ...all("accessory")].filter((r) =>
    D(r.left ?? r.qty)
      .minus(D(r.reserved))
      .lte(r.low),
  );
  const tasks = rev("task").filter((r) => !r.done);
  const count = late.length + low.length + tasks.length;
  const iconFor = (p: string) => {
    const Icon = icons[pages.indexOf(p)];
    return <Icon />;
  };
  const open = (op: string, data: Row = {}) => {
    X({
      date: today(),
      time: now().slice(11),
      account,
      person: me.id,
      month,
      due: today(),
      currency: "UZS",
      role: "employee",
      ...data,
    });
    O(op);
  };
  const close = () => O("");
  useEffect(() => {
    function keypress(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        O("search");
      }
    }
    window.addEventListener("keydown", keypress);
    return () => window.removeEventListener("keydown", keypress);
  }, []);
  function fields(list: string, custom: Row = {}): Field[] {
    return list
      .split(" ")
      .filter(Boolean)
      .map((raw) => {
        const k = raw.replace("?", "");
        const opts =
          custom[k] ||
          (standard[k] && options(standard[k])) ||
          (related.includes(k) || ["account", "target"].includes(k)
            ? ops(k === "target" ? "account" : k)
            : undefined);
        const type = numeric.includes(k)
          ? "number"
          : (
              {
                time: "time",
                date: "date",
                due: "date",
                month: "month",
                image: "file",
                receipt: "file",
                email: "email",
                hex: "color",
                down: "switch",
                disabled: "switch",
                hour: "time",
              } as Row
            )[k];
        return { k, opts, optional: raw.includes("?"), type };
      });
  }
  const action = (
    label: string,
    cb: () => void,
    primary = false,
    icon?: ReactNode,
  ) => (
    <B type="button" variant={primary ? "default" : "outline"} onClick={cb}>
      {icon}
      {t(label)}
    </B>
  );
  const link = (label: string, cb: () => void) => (
    <button type="button" className="link" onClick={cb}>
      {t(label)}
    </button>
  );
  const plus = (op: string, data?: Row, label = "add") =>
    action(label, () => open(op, data), true, <Plus />);
  const group = Object.keys(groups).find((k) => groups[k].includes(page))!;
  const status = (v: string) => <span className={"pill " + v}>{t(v)}</span>;
  function cell(r: Row, k: string): any {
    const v = r[k];
    if (k === "name")
      return (
        <span className="strong">
          {r.image && <Picture id={r.image} />}
          {r.hex && <i className="dot" style={{ background: r.hex }} />}
          {r.kind === "order" || r.kind === "quote" ? r.name : display(r)}
        </span>
      );
    if (k === "status")
      return status(v ?? (r.archived ? "archived" : "active"));
    if (k === "remaining" && r.remaining != null) return fmt(r.remaining);
    if (k === "remaining" && r.paid != null)
      return fmt(D(r.amount ?? r.total).minus(r.paid));
    if (k === "due" && v < today() && late.some((d) => d.id === r.id))
      return <span className="negative">{v}</span>;
    if (k === "available") return fmt(D(r.left).minus(r.reserved));
    if (k === "stockValue") return fmt(stockValue(r));
    if (k === "perMeter" && r.kind === "roll")
      return fmt(D(r.purchase).div(r.length));

    if (k === "lines")
      return r.lines
        .map((l: Row) => l.name + " · " + l.ral + " · " + l.mm + " mm")
        .join(", ");
    if (k === "at") return v?.replace("T", " ");
    if (k === "refs") return r.refs.join(", ");
    if (k === "base" || (k === "amount" && r.kind === "ledger"))
      return (
        <b
          className={
            r.flow === "income"
              ? "positive"
              : r.flow === "expense"
                ? "negative"
                : ""
          }
        >
          {r.flow === "expense" ? "−" : r.flow === "income" ? "+" : ""}
          {fmt(v)} {k === "amount" ? r.currency : ""}
        </b>
      );
    if (
      k === "actor" ||
      k === "account" ||
      related.includes(k) ||
      k === "target"
    )
      return v ? (get(v) ? display(get(v)) : t(v)) : "—";
    if (
      [
        "role",
        "type",
        "flow",
        "action",
        "description",
        "method",
        "unit",
      ].includes(k)
    )
      return t(v);
    if (
      [
        "total",
        "cost",
        "amount",
        "cash",
        "bank",
        "wholesale",
        "paid",
        "purchase",
        "monthly",
        "daily",
        "earned",
        "bonus",
      ].includes(k) &&
      v != null
    )
      return fmt(v);
    if (k === "weight" && r.kind === "roll")
      return fmt(D(v).times(r.left).div(r.length)) + " / " + v;
    return v;
  }
  const table = (
    kind: string | Row[],
    cols: string,
    title = page,
    actions?: (r: Row) => ReactNode,
    extra?: ReactNode,
    raw?: string,
  ) => (
    <Table
      rs={typeof kind === "string" ? rev(kind) : kind}
      {...{ t, cols, title, cell, actions, extra }}
      raw={raw?.split(" ")}
    />
  );
  const details = (r: Row) => link("show", () => open("detail", r));
  const adminActions = (r: Row) =>
    priceOK ? (
      <>
        {!r.archived && link("edit", () => open(r.kind, r))}
        {link(r.archived ? "restore" : "archive", () => open("archive", r))}
      </>
    ) : null;
  const ledgerActions = (r: Row) => (
    <>
      {details(r)}
      {can("reverse") &&
        !r.ref &&
        !r.reversal &&
        !payments.some((l) => l.reversal === r.id) &&
        link("reverse", () => open("reverse", { id: r.id }))}
    </>
  );
  const payButton = (r: Row) =>
    can("post") &&
    can(r.kind === "order" ? "orders" : "crm") &&
    D(r.amount ?? r.total).gt(r.paid) &&
    link("payment", () =>
      open(r.kind === "order" ? "payment" : "settle", {
        id: r.id,
        amount: D(r.amount ?? r.total)
          .minus(r.paid)
          .toFixed(2),
      }),
    );
  const orderActions = (r: Row) => (
    <>
      {details(r)}
      {r.status !== "cancelled" && payButton(r)}
      {can("orders") && (
        <>
          {(
            {
              new: ["confirmed"],
              ready: ["shipping", "delivered"],
              shipping: ["delivered"],
            } as Row
          )[r.status]?.map((v: string) => (
            <span key={v}>
              {link(v, () => open("status", { id: r.id, status: v }))}
            </span>
          ))}
          {!["delivered", "cancelled"].includes(r.status) &&
            link("cancel", () =>
              open("status", { id: r.id, status: "cancelled" }),
            )}
        </>
      )}
    </>
  );
  const ledgerButtons = can("post") && (
    <div className="cashActions">
      {action(
        "addIn",
        () => open("ledger", { flow: "income", category: "retail" }),
        true,
        <Plus />,
      )}
      {action(
        "addOut",
        () => open("ledger", { flow: "expense", category: "material" }),
        false,
        <Minus />,
      )}
    </div>
  );
  const importing = (type: string) =>
    action("import", () => open("import", { type }), false, <Upload />);
  const defaults = {
    product: active("product")[0]?.id,
    color: active("color")[0]?.id,
    thickness: active("thickness")[0]?.id,
    unit: "m",
    method: "cash",
    qty: "1",
    length: "1",
    discount: "0",
    delivery: "0",
  };
  const c: Row = { ...defaults, ...calc };
  if (c.width == null) c.width = get(c.product)?.width || "";
  let line: Row | undefined,
    problem = "";
  try {
    line = priceLine(rows, c);
  } catch (e: any) {
    problem = e.message === "noPrice" ? "noPrice" : "invalid";
  }
  const available = sum(
    all("roll").filter(
      (r) =>
        r.color === c.color &&
        r.thickness === c.thickness &&
        D(r.width).gte(line?.width || 0),
    ),
    (r) => D(r.left).minus(r.reserved),
  );
  const total = money(sum(cart, "total"));
  function startOrder(kind: string) {
    const lines = cart.length ? cart : line ? [line] : [];
    if (lines.length) open(kind, { lines });
  }
  function invoice(lines: Row[]) {
    return (
      <div className="invoice">
        <h3>{s.name}</h3>
        {lines.map((l, i) => (
          <div className="invoiceLine" key={i}>
            <strong>
              {l.name} · {l.ral} · {l.mm} mm
            </strong>
            <p>
              {l.qty} × {l.length} m · {l.width} m · {l.bill} {t(l.unit)} ×{" "}
              {fmt(l.unitPrice)} UZS
            </p>
            <div className="line">
              <span>
                {t("off")} −{fmt(l.off)} · {t("delivery")} +{fmt(l.delivery)}
              </span>
              <b>{fmt(l.total)}</b>
            </div>
          </div>
        ))}
        <div className="line">
          <h3>{t("total")}</h3>
          <h2>{fmt(sum(lines, "total"))} UZS</h2>
        </div>
      </div>
    );
  }
  const printButtons = (lines: Row[]) => (
    <div className="actions no-print">
      {action("print", () => window.print(), false, <Printer />)}
      {action("PDF", () => window.print(), false, <Download />)}
      {action(
        "Telegram",
        () =>
          window.open(
            "https://t.me/share/url?url=" +
              encodeURIComponent(location.origin) +
              "&text=" +
              encodeURIComponent(
                [
                  s.name,
                  ...lines.map(
                    (l) =>
                      l.name +
                      " " +
                      l.ral +
                      " · " +
                      l.bill +
                      " " +
                      t(l.unit) +
                      " · " +
                      fmt(l.total) +
                      " UZS",
                  ),
                  t("total") + " " + fmt(sum(lines, "total")) + " UZS",
                ].join("\n"),
              ),
            "_blank",
            "noopener,noreferrer",
          ),
        false,
        <Send />,
      )}
    </div>
  );
  const priceCols = confidential
    ? priceFields
    : priceFields.replace(" cost", "");
  function calculator() {
    return (
      <>
        <div className="split">
          <section className="panel padded">
            <h3>{t("product")}</h3>
            <Fields
              t={t}
              x={c}
              set={(v) =>
                A(v.product !== c.product ? { ...v, width: undefined } : v)
              }
              list={fields(
                "product thickness unit method length qty width? " +
                  (["kg", "t"].includes(c.unit) ? "weight " : "") +
                  "discount delivery",
              )}
            />
            <div className="line">
              <b>{t("color")}</b>
              <span>{display(get(c.color))}</span>
            </div>
            <div className="swatches">
              {active("color").map((r) => (
                <button
                  key={r.id}
                  title={display(r)}
                  aria-label={display(r)}
                  aria-pressed={c.color === r.id}
                  className={c.color === r.id ? "selected" : ""}
                  style={{ background: r.hex }}
                  onClick={() => A({ ...c, color: r.id })}
                >
                  {c.color === r.id && <Check />}
                </button>
              ))}
            </div>
          </section>
          <section className="panel padded">
            <div className="line">
              <h3>{t("calculator")}</h3>
              {link("clear", () => {
                K([]);
                A({});
              })}
            </div>
            {get(c.color)?.hex && (
              <div className="metalPreview">
                <div>
                  <span>{t("colorSample")}</span>
                  <b>{display(get(c.color))}</b>
                </div>
                <div
                  className="sheet"
                  style={{ backgroundColor: get(c.color)?.hex }}
                  aria-hidden="true"
                />
              </div>
            )}
            {line ? (
              <>
                {[
                  "unitPrice",
                  "meters",
                  "area",
                  "qty",
                  "subtotal",
                  "off",
                  "delivery",
                  ...(confidential ? ["cost", "gross"] : []),
                ].map((k) => (
                  <div key={k} className="line result">
                    <span>{t(k)}</span>
                    <strong>{fmt(line![k === "gross" ? "profit" : k])}</strong>
                  </div>
                ))}
                <div className="line result">
                  <span>{t("available")}</span>
                  <b>{fmt(available)} m</b>
                </div>
                <h2 className="total">{fmt(line.total)} UZS</h2>
                <div className="actions">
                  {can("orders") &&
                    action("add", () => K([...cart, line!]), false, <Plus />)}
                  {!cart.length &&
                    can("orders") &&
                    action("newOrder", () => startOrder("order"), true)}
                  {!cart.length &&
                    can("orders") &&
                    action("quote", () => startOrder("quote"))}
                  {action(
                    "PDF",
                    () => open("preview", { lines: [line] }),
                    false,
                    <FileText />,
                  )}
                </div>
              </>
            ) : (
              <div className="empty">
                <Calculator />
                <p>{t(problem)}</p>
                {priceOK &&
                  action("prices", () =>
                    open("price", { ...c, maxDiscount: "100" }),
                  )}
              </div>
            )}
          </section>
        </div>
        {cart.length > 0 && (
          <section className="panel padded">
            {cart.map((r, i) => (
              <div className="line invoiceLine" key={i}>
                {r.name} · {r.ral} · {r.bill} {t(r.unit)}{" "}
                <b>{fmt(r.total)} UZS</b>
                <button
                  aria-label={t("cancel")}
                  onClick={() => K(cart.filter((_, n) => n !== i))}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
            <h2>{fmt(total)} UZS</h2>
            <div className="actions">
              {action("newOrder", () => startOrder("order"), true)}
              {action("quote", () => startOrder("quote"))}
              {action("PDF", () => open("preview", { lines: cart }))}
            </div>
          </section>
        )}
        {table("quote", "number date name lines total", "quotes", (r) => (
          <>
            {details(r)}
            {link("newOrder", () =>
              open("order", {
                lines: r.lines,
                name: r.name,
                phone: r.phone,
                address: r.address,
              }),
            )}
          </>
        ))}
      </>
    );
  }
  function machines() {
    return (
      <>
        <div className="gridcards">
          {all("machine").map((m) => {
            const jobs = all("production").filter((r) => r.machine === m.id),
              meters = sum(jobs, "meters"),
              used = meters.plus(sum(jobs, "waste"));
            return (
              <section className="panel padded machine" key={m.id}>
                <div className="line">
                  <Factory />
                  {status(m.status)}
                </div>
                <h3>{m.name}</h3>
                <p>
                  {display(get(m.order))} · {display(get(m.person))}
                </p>
                {[
                  [
                    t("today"),
                    fmt(
                      sum(
                        jobs.filter((r) => r.date === today()),
                        "meters",
                      ),
                    ) + " m",
                  ],
                  [
                    t("thisMonth"),
                    fmt(
                      sum(
                        jobs.filter((r) =>
                          r.date.startsWith(today().slice(0, 7)),
                        ),
                        "meters",
                      ),
                    ) + " m",
                  ],
                  [t("use"), fmt(used) + " m"],
                  [t("hours"), fmt(sum(jobs, "hours"))],
                  [
                    t("wastePercent"),
                    used.gt(0)
                      ? fmt(sum(jobs, "waste").div(used).mul(100)) + "%"
                      : "—",
                  ],
                  [
                    t("efficiency"),
                    used.gt(0) ? fmt(meters.div(used).mul(100)) + "%" : "—",
                  ],
                ].map(([k, v]) => (
                  <div className="line result" key={k}>
                    <span>{k}</span>
                    <b>{v}</b>
                  </div>
                ))}
                {can("produce") && (
                  <div className="actions">
                    {m.order ? (
                      <>
                        {action(m.status === "paused" ? "next" : "pause", () =>
                          run("pause", { machine: m.id }),
                        )}
                        {action(
                          "finish",
                          () => open("finish", { machine: m.id }),
                          true,
                        )}
                        {link("stop", () => open("stop", { machine: m.id }))}
                      </>
                    ) : (
                      action(
                        "start",
                        () => open("start", { machine: m.id }),
                        true,
                      )
                    )}
                    {action("service", () =>
                      open("service", { machine: m.id }),
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
        {table("service", "date machine note actor", "service")}
      </>
    );
  }
  function content(): ReactNode {
    switch (page) {
      case "calculator":
        return calculator();
      case "people":
      case "rights":
        return (
          <>
            {table(
              "person",
              "name role position phone",
              page,
              (r) =>
                can("team") &&
                r.role !== "owner" &&
                link("rights", () =>
                  open("rights", { ...r, rights: r.rights || roles[r.role] }),
                ),
              can("team") && plus("invite", {}, "invite"),
            )}
            {table(
              "task",
              "person note due",
              "task",
              (r) =>
                r.done
                  ? status("done")
                  : r.person === me.id &&
                    link("done", () => run("done", { id: r.id })),
              can("team") && plus("task"),
            )}
          </>
        );
      case "notifications":
        return (
          <>
            {table(
              tasks,
              "person note due",
              "task",
              (r) =>
                r.person === me.id &&
                link("done", () => run("done", { id: r.id })),
            )}
            {table(late, "contact amount paid due", "overdue", payButton)}
            {table(low, "name left qty low", "low")}
            {table(
              payments.slice(0, 20),
              "at category amount actor",
              "recent",
              details,
            )}
          </>
        );
      case "orders":
      case "salesHistory":
        return table(
          sales.filter((r) => page === "orders" || r.status === "delivered"),
          "number name phone lines total paid remaining status due date person",
          page,
          orderActions,
          can("orders") &&
            action("newOrder", () => go("calculator"), true, <Plus />),
        );
      case "customers":
      case "suppliers":
        return table(
          rev("contact")
            .filter((r) =>
              page === "customers"
                ? r.type !== "supplier"
                : r.type === "supplier",
            )
            .map((r) => {
              const rs = sales.filter(
                (a) => a.contact === r.id && a.status !== "cancelled",
              );
              return { ...r, total: sum(rs, "total"), paid: sum(rs, "paid") };
            }),
          "name type phone address telegram total paid remaining description",
          page,
          (r) => (
            <>
              {details(r)}
              {link("edit", () => open("contact", r))}
            </>
          ),
          plus("contact", {
            type: page === "customers" ? "customer" : "supplier",
          }),
        );
      case "ledger":
        return (
          <>
            <div className="actions">
              {ledgerButtons}
              {can("ledger") && (
                <>
                  {action(
                    "transfer",
                    () => open("transfer"),
                    false,
                    <ArrowRightLeft />,
                  )}
                  {importing("ledger")}
                </>
              )}
            </div>
            {table(
              payments,
              "date time category amount account partner note actor person id",
              page,
              ledgerActions,
            )}
          </>
        );
      case "banks":
      case "till": {
        const type = page === "banks" ? "bank" : "cash",
          ac = all("account").filter((a) => a.type === type);
        return (
          <>
            <div className="actions">
              {plus("account", { type })}
              {action("transfer", () => open("transfer"))}
            </div>
            <div className="gridcards">
              {ac.map((a) => (
                <section className="panel padded" key={a.id}>
                  <Wallet />
                  <h3>{display(a)}</h3>
                  <h2>
                    {fmt(
                      sum(
                        payments.filter((r) => r.account === a.id),
                        (r) => D(r.amount).mul(r.flow === "expense" ? -1 : 1),
                      ),
                    )}
                  </h2>
                </section>
              ))}
            </div>
            {table(
              payments.filter((r) => get(r.account)?.type === type),
              "date category account amount actor",
              "recent",
              details,
            )}
          </>
        );
      }
      case "rate":
        return table(
          "rate",
          "at rate actor",
          page,
          undefined,
          priceOK && plus("rate"),
        );
      case "debts":
        return (
          <div className="stack">
            <div className="actions">{plus("debt", { type: "owed" })}</div>
            {["owed", "owe"].map((v) => (
              <div key={v}>
                {table(
                  debts.filter((r) => r.type === v),
                  "contact amount paid remaining due note",
                  v,
                  (r) => (
                    <>
                      {payButton(r)}
                      {details(r)}
                    </>
                  ),
                )}
              </div>
            ))}
          </div>
        );
      case "products":
      case "adminPanel":
        return (
          <>
            {page === "adminPanel" && (
              <div className="actions">
                {["prices", "colors", "gauges", "rate"].map((k) => (
                  <span key={k}>
                    {action(k, () => go(k), false, iconFor(k))}
                  </span>
                ))}
              </div>
            )}
            {table(
              "product",
              "name category width description status",
              "products",
              adminActions,
              priceOK && plus("product"),
            )}
            {table(
              "category",
              "name description status",
              "category",
              adminActions,
              priceOK && plus("category"),
            )}
          </>
        );
      case "colors":
      case "gauges":
        return table(
          page === "colors" ? "color" : "thickness",
          "name description status",
          page,
          adminActions,
          priceOK &&
            plus(page === "colors" ? "color" : "thickness", { hex: "#2563eb" }),
        );
      case "prices":
        return (
          <>
            <div className="actions">
              {plus("price", { ...defaults, maxDiscount: "100" })}
              {importing("price")}
              {!!ids.length && action("bulk", () => open("bulk", { ids }))}
            </div>
            <Table
              t={t}
              rs={rev("price")}
              cols={"✓ " + priceCols + " status"}
              title="prices"
              actions={adminActions}
              raw={priceFields.split(" ")}
              cell={(r, k) =>
                k === "✓" ? (
                  <input
                    type="checkbox"
                    checked={ids.includes(r.id)}
                    onChange={() =>
                      I(
                        ids.includes(r.id)
                          ? ids.filter((id) => id !== r.id)
                          : ids.concat(r.id),
                      )
                    }
                  />
                ) : (
                  cell(r, k)
                )
              }
            />
            {table("history", "at " + priceCols + " actor", "history", (r) =>
              link("restore", () => open("restore", r)),
            )}
          </>
        );
      case "rolls":
        return (
          <>
            {table(
              "roll",
              "name supplier color thickness width length left reserved available weight location date" +
                (confidential ? " purchase perMeter stockValue" : ""),
              page,
              (r) => (
                <>
                  {details(r)}
                  {can("warehouse") &&
                    link("use", () =>
                      open("movement", { roll: r.id, type: "use" }),
                    )}
                </>
              ),
              can("warehouse") && plus("roll"),
            )}
            {table(low, "name left qty low", "low")}
          </>
        );
      case "accessories":
        return table(
          "accessory",
          "name qty low" + (confidential ? " cost" : ""),
          page,
          (r) => can("warehouse") && link("count", () => open("accessory", r)),
          can("warehouse") && plus("accessory"),
        );
      case "movements":
      case "scraps":
        return table(
          rev("movement").filter(
            (r) => page === "movements" || D(r.waste).gt(0),
          ),
          "at roll type meters waste actor note",
          page,
          undefined,
          can("warehouse") &&
            plus("movement", { type: page === "scraps" ? "scrap" : "count" }),
        );
      case "machines":
        return machines();
      case "production":
        return (
          <>
            {table(
              sales.filter((r) => ["confirmed", "making"].includes(r.status)),
              "number lines meters status due",
              "orders",
              details,
              action("machines", () => go("machines"), true),
            )}
            {table(
              "production",
              "at machine order roll meters waste hours person",
            )}
          </>
        );
      case "attendance":
        return table(
          "attendance",
          "date person hours actor",
          page,
          undefined,
          can("payroll") && plus("attendance"),
        );
      case "payroll":
        return (
          <>
            <div className="actions">
              <input
                type="month"
                value={month}
                onChange={(e) => H(e.target.value)}
              />
              {can("payroll") && plus("pay", { type: "salary" }, "pay")}
            </div>
            {table(
              all("person")
                .filter((p) => can("payroll") || p.id === me.id)
                .map((p) => ({
                  ...p,
                  ...Object.fromEntries(
                    Object.entries(wages(rows, p.id, month)).map(([k, v]) => [
                      k,
                      money(v),
                    ]),
                  ),
                })),
              "name hours meters monthly daily perMeter bonus earned paid remaining",
              page,
              (r) =>
                can("payroll") &&
                link("edit", () =>
                  open("salary", {
                    person: r.id,
                    monthly: r.monthly || 0,
                    daily: r.daily || 0,
                    perMeter: r.perMeter || 0,
                  }),
                ),
            )}
            {table("pay", "at person month type amount actor", "pay")}
          </>
        );
      case "audit":
        return table("audit", "at name action refs", page, details);
      case "profile":
        return (
          <section className="panel padded">
            <h2>{me.name}</h2>
            <p>
              {me.email} · {t(me.role)} · {me.phone}
            </p>
            <div className="actions">
              {action("edit", () => open("profile", me), true)}
              {action("others", () => run("others"))}
              {sb &&
                action("mfa", async () => {
                  const a = sb!.auth.mfa;
                  const { data, error } = await a.enroll({
                    factorType: "totp",
                  });
                  if (error) return notify("failed", true);
                  open("mfa", { qr: data.totp.qr_code, factorId: data.id });
                })}
              {action("logout", () => go("logout"))}
            </div>
          </section>
        );
      case "settings":
        return (
          <section className="panel padded">
            <h2>{s.name}</h2>
            <p>Asia/Tashkent · UZS / USD</p>
            <div className="actions">
              {action(
                "edit",
                () =>
                  open("settings", {
                    company: s.name,
                    events: [],
                    hour: "18:00",
                    ...all("settings")[0],
                  }),
                true,
              )}
              {action("rights", () => go("rights"))}
            </div>
          </section>
        );
      default:
        return (
          <Reports
            {...{ s, t, go, cell, details, page, ledgerButtons, can, open }}
            key={page}
            importing={importing("ledger")}
          />
        );
    }
  }
  function form() {
    const r = get(x.id)!,
      m = get(x.machine),
      job = get(m?.order)?.lines[m?.index];
    if (
      ["detail", "reverse", "status", "restore", "archive"].includes(modal) &&
      !r
    )
      return <p>{t("denied")}</p>;
    let list = "",
      custom: Row = {},
      extra: ReactNode = null;
    const toggle = (k: string, v: string) => (
      <label className="line toggle" key={v}>
        {t(v)}
        <input
          type="checkbox"
          role="switch"
          checked={x[k]?.includes(v) || false}
          onChange={(e) =>
            X({
              ...x,
              [k]: e.target.checked
                ? [...x[k], v]
                : x[k].filter((p: string) => p !== v),
            })
          }
        />
      </label>
    );
    switch (modal) {
      case "search":
        return (
          <>
            <div className="input-icon">
              <Search />
              <input
                autoFocus
                value={search}
                placeholder={t("search")}
                onChange={(e) => Q(e.target.value)}
              />
            </div>
            <div className="searchlist">
              {pages
                .filter(
                  (p) =>
                    can(permission[p]) &&
                    t(p).toLowerCase().includes(search.toLowerCase()),
                )
                .map((p) => (
                  <button key={p} onClick={() => go(p)}>
                    {iconFor(p)}
                    {t(p)}
                  </button>
                ))}
              {search &&
                rows
                  .filter(
                    (r) =>
                      ["product", "contact", "order", "roll"].includes(
                        r.kind,
                      ) &&
                      [r.name, r.number, r.phone]
                        .join(" ")
                        .toLowerCase()
                        .includes(search.toLowerCase()),
                  )
                  .slice(0, 15)
                  .map((r) => (
                    <button key={r.id} onClick={() => open("detail", r)}>
                      {display(r)} · {r.name}
                    </button>
                  ))}
            </div>
          </>
        );
      case "preview":
        return (
          <>
            {invoice(x.lines)}
            {printButtons(x.lines)}
          </>
        );
      case "link":
        return (
          <>
            <input readOnly value={x.url} />
            {action("copy", async () => {
              await navigator.clipboard.writeText(x.url);
              notify("saved");
            })}
          </>
        );
      case "detail": {
        const rel = payments.filter(
          (p) =>
            p.ref === r.id ||
            p.reversal === r.id ||
            (r.kind === "contact" && get(p.ref)?.contact === r.id),
        );
        return (
          <>
            {r.kind === "roll" && <QRCodeSVG value={r.id} size={115} />}
            {r.lines && (
              <>
                <p>
                  {r.number} · {r.date} · {r.name} · {r.phone} · {r.address}
                </p>
                {invoice(r.lines)}
                <p>
                  {t("paid")} {fmt(r.paid)} UZS · {t("remaining")}{" "}
                  {fmt(D(r.total).minus(r.paid))} UZS
                </p>
              </>
            )}
            <div className={r.lines ? "details no-print" : "details"}>
              {Object.keys(r)
                .filter(
                  (k) =>
                    ![
                      "kind",
                      "lines",
                      "image",
                      "receipt",
                      "fingerprint",
                      "key",
                      "hash",
                      "hex",
                      "company",
                    ].includes(k) &&
                    r[k] != null &&
                    r[k] !== "",
                )
                .map((k) => (
                  <div className="line result" key={k}>
                    <span>{t(k)}</span>
                    <b>{cell(r, k)}</b>
                  </div>
                ))}
            </div>
            {r.receipt &&
              action("receipt", async () => {
                const res = await api("download", { id: r.receipt });
                const a = document.createElement("a");
                a.href = res.url;
                a.download = "receipt";
                a.click();
              })}
            {r.kind === "contact" &&
              table(
                sales.filter((a) => a.contact === r.id),
                "number date total paid status",
                "orders",
              )}
            {!!rel.length && table(rel, "date category amount actor", "ledger")}
            {r.kind === "ledger" &&
              table(
                rev("audit").filter(
                  (a) =>
                    a.refs.includes(r.id) ||
                    rel.some((l) => a.refs.includes(l.id)),
                ),
                "at name action",
                "audit",
              )}
            {r.lines
              ? printButtons(r.lines)
              : action("PDF", () => window.print(), false, <Printer />)}
          </>
        );
      }
      case "rights":
        list = "role disabled";
        extra = roles.owner
          .filter((k) => !["team", "settings"].includes(k))
          .map((k) => toggle("rights", k));
        break;
      case "profile":
        list = "name phone? position? image?";
        break;
      case "settings":
        list = "company recipients? hour threshold?";
        extra = events.map((v) => toggle("events", v));
        break;
      case "mfa":
        list = "code";
        extra = <img src={x.qr} alt="QR" />;
        break;
      case "invite":
        list = "email role";
        break;
      case "task":
        list = "person due note";
        break;
      case "ledger": {
        const inc = x.flow === "income";
        custom.category = options(inc ? incomes : expenses);
        list =
          "amount account category " +
          (["retail", "cashSale", "bankSale"].includes(x.category)
            ? "cost "
            : "") +
          (get(x.account)?.currency === "USD" ? "rate " : "") +
          "date time partner? note? receipt? " +
          (can("ledger") ? "person" : "");
        break;
      }
      case "transfer":
        list =
          "account target amount " +
          (get(x.account)?.currency !== get(x.target)?.currency
            ? "received"
            : "");
        break;
      case "reverse":
        list = "note";
        extra = (
          <p>
            {r.id} · {r.amount} {r.currency}
          </p>
        );
        break;
      case "account":
        list = "name currency type";
        custom.type = options(["cash", "bank"]);
        break;
      case "rate":
        list = "rate";
        break;
      case "price":
        list = priceFields.replace(
          "cash bank wholesale",
          "cash? bank? wholesale?",
        );
        break;
      case "bulk":
        list = "percent down";
        break;
      case "product":
        list = "name width? category? image? description?";
        break;
      case "category":
      case "thickness":
        list = "name description?";
        break;
      case "color":
        list = "name hex description";
        break;
      case "contact":
        list = "name type phone? address? telegram? description?";
        custom.type = options(["customer", "supplier", "partner"]);
        break;
      case "order":
      case "quote":
        list =
          "contact? " +
          (x.contact ? "" : "name ") +
          "phone? address? due person " +
          (modal === "order" && can("post") ? "amount? account" : "");
        extra = invoice(x.lines);
        break;
      case "payment":
      case "settle":
        list = "amount account note?";
        break;
      case "debt":
        list = "contact type amount due note?";
        custom.type = options(["owed", "owe"]);
        break;
      case "roll":
        list =
          "name supplier color thickness width weight length purchase date location low?";
        break;
      case "accessory":
        list = "name qty low? cost";
        break;
      case "movement":
        list = "roll type meters note?";
        custom.type = options(["use", "scrap", "defect", "count"]);
        break;
      case "attendance":
        list = "person date hours";
        break;
      case "salary":
        list = "monthly daily perMeter";
        break;
      case "pay":
        list =
          "person month type amount " + (x.type !== "bonus" ? "account" : "");
        custom.type = options(["salary", "advance", "bonus"]);
        break;
      case "stop":
        extra = (
          <p>
            {display(m)} · {display(get(m?.order))}
          </p>
        );
        break;
      case "service":
        list = "machine date note";
        break;
      case "start":
        list = "order index";
        custom.order = sales
          .filter((a) => ["confirmed", "making"].includes(a.status))
          .map((a) => [a.id, a.number]);
        custom.index =
          get(x.order)?.lines.flatMap((l: Row, i: number) =>
            D(l.meters).gt(l.done)
              ? [[String(i), l.name + " · " + l.ral + " · " + l.mm + " mm"]]
              : [],
          ) || [];
        break;
      case "finish":
        list = "roll meters waste? note?";
        custom.roll =
          job?.alloc
            .filter((a: Row) => D(a.remaining).gt(0))
            .map((a: Row) => [
              a.roll,
              display(get(a.roll)) + " · " + a.remaining + " m",
            ]) || [];
        break;
      case "status":
        extra = (
          <h3>
            {r.number} → {t(x.status)}
          </h3>
        );
        if (x.status === "cancelled" && D(r.paid).gt(0)) list = "account";
        break;
      case "archive":
      case "restore":
        extra = (
          <h3>
            {r.product
              ? display(get(r.product)) +
                " · " +
                display(get(r.color)) +
                " · " +
                display(get(r.thickness))
              : display(r)}{" "}
            {r.cash}
          </h3>
        );
        break;
      case "import": {
        const keys = (x.type === "ledger" ? ledgerFields : priceFields).split(
          " ",
        );
        extra = (
          <>
            <p>{keys.join(" · ")}</p>
            <details>
              <summary>{t("codes")}</summary>
              {(x.type === "ledger"
                ? ["account"]
                : ["product", "color", "thickness"]
              ).map((k) => (
                <div key={k}>
                  <b>{t(k)}</b>
                  {ops(k).map(([id, name]) => (
                    <p key={id}>
                      {name} · {id}
                    </p>
                  ))}
                </div>
              ))}
              {x.type === "ledger" &&
                [...incomes, ...expenses].map((v) => (
                  <p key={v}>
                    {t(v)} · {v}
                  </p>
                ))}
            </details>
            {action("template", () =>
              saveFile([Object.fromEntries(keys.map((k) => [k, ""]))], x.type),
            )}
            <input
              required
              type="file"
              accept=".csv,.xlsx"
              onChange={async (e) => {
                try {
                  const data = await parseFile(e.target.files![0]);
                  X({ ...x, rows: data });
                } catch {
                  X({ ...x, rows: null });
                  notify("invalid", true);
                }
              }}
            />
            <p>{x.rows?.length || 0} / 1000</p>
          </>
        );
        break;
      }
    }
    if (["order", "settle", "payment", "pay", "status"].includes(modal))
      custom.account = ops("account").filter(
        ([id]) => get(id)?.currency === "UZS",
      );
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (modal === "mfa") {
            const { error } = await sb!.auth.mfa.challengeAndVerify({
              factorId: x.factorId,
              code: x.code,
            });
            if (error) notify("invalid", true);
            else close();
            return;
          }
          const result = await run(modal, x);
          if (!result) return;
          if (result.link) {
            open("link", { url: location.origin + "/?invite=" + result.link });
            return;
          }
          if (modal === "order" || modal === "quote") {
            K([]);
            if (modal === "order") go("orders");
          }
          close();
        }}
      >
        {list.trim() && (
          <Fields
            list={fields(list, custom)}
            t={t}
            x={x}
            set={(v) =>
              X(
                modal === "rights" && v.role !== x.role
                  ? { ...v, rights: roles[v.role] }
                  : v,
              )
            }
          />
        )}
        {extra}
        <div className="actions justify-end foot">
          {action("cancel", close)}
          <B
            variant="default"
            disabled={busy || (modal === "import" && !x.rows?.length)}
          >
            {t("save")}
          </B>
        </div>
      </form>
    );
  }
  const title =
    modal === "thickness"
      ? "thickness"
      : modal === "ledger"
        ? x.flow === "income"
          ? "addIn"
          : "addOut"
        : modal === "detail"
          ? t(x.kind)
          : modal === "link"
            ? "invite"
            : modal === "preview"
              ? "calculator"
              : modal;
  return (
    <div
      className={
        "app " + (collapsed ? "compact " : "") + (menu ? "mobile-open" : "")
      }
    >
      {menu && <div className="backdrop" onClick={() => M(false)} />}
      <aside>
        <Brand />
        <nav>
          {Object.entries(groups).map(([g, items]) => (
            <div key={g}>
              {items.some((p) => can(permission[p])) && <h4>{t(g)}</h4>}
              {items
                .filter((p) => can(permission[p]))
                .map((p) => (
                  <button
                    key={p}
                    aria-current={page === p ? "page" : undefined}
                    className={page === p ? "active" : ""}
                    title={t(p)}
                    onClick={() => go(p)}
                  >
                    {iconFor(p)}
                    <span>{t(p)}</span>
                    {p === "notifications" && count > 0 && (
                      <small>{count}</small>
                    )}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <button className="identity" onClick={() => go("profile")}>
          <div className="avatar">
            {me.image ? <Picture id={me.image} /> : me.name[0]}
          </div>
          <span>
            <b>{me.name}</b>
            <p>{t(me.role)}</p>
          </span>
          <ChevronRight />
        </button>
      </aside>
      <main className="main">
        <header className="top">
          <button
            className="icon desk"
            aria-label={t("menu")}
            onClick={() => C(!collapsed)}
          >
            <PanelLeft />
          </button>
          <button
            className="icon mobile"
            aria-label={t("menu")}
            onClick={() => M(!menu)}
          >
            <Menu />
          </button>
          <span className="company">
            <Building2 />
            {s.name}
          </span>
          <img
            className="mobile mobile-brand"
            src="/mark.svg"
            alt="Metal Prom"
          />
          <button
            className="search"
            aria-label={t("search")}
            onClick={() => O("search")}
          >
            <Search />
            <span>{t("search")}</span>
            <kbd>⌘ K</kbd>
          </button>
          {tools}
          <button
            className="icon bell"
            onClick={() => go("notifications")}
            aria-label={t("notifications")}
          >
            <Bell />
            {count > 0 && <i />}
          </button>
        </header>
        <div key={page} className={"content stack view-" + page}>
          <div className="line heading">
            <div>
              <div className="crumb">
                {t(group)} <ChevronRight /> {t(page)}
              </div>
              <h1>{t(page)}</h1>
            </div>
            {page === "dashboard" &&
              can("orders") &&
              action("newOrder", () => go("calculator"), true, <Plus />)}
          </div>
          {content()}
        </div>
      </main>
      <div className="mobile dock no-print">
        {["dashboard", "calculator", "orders", "ledger", "profile"].map(
          (p, i) => (
            <button
              key={p}
              aria-current={page === p ? "page" : undefined}
              onClick={() => go(p)}
            >
              {iconFor(p)}
              {t(
                [
                  "homeShort",
                  "calculator",
                  "tradeShort",
                  "moneyShort",
                  "profile",
                ][i],
              )}
            </button>
          ),
        )}
      </div>
      {modal && (
        <Dialog title={t(title)} close={close}>
          {form()}
        </Dialog>
      )}
    </div>
  );
}
