import { useState, type ReactNode } from "react";
import {
  AreaChart,
  Area,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ShoppingBag,
  Wallet,
  CalendarDays,
  ChartNoAxesCombined,
  Columns2,
  ChevronRight,
  FileSpreadsheet,
  Calculator,
  Users,
  Warehouse,
} from "lucide-react";
import { Button as B } from "@/components/ui/button";
import { D, sum, stats, stockValue, today, type Row } from "@/lib/model";
import { Empty, fmt, Table, type T } from "./common";
import type { AppState } from "./client";
function Trend({ series }: { series: number[] }) {
  if (series.length < 2) return null;
  const max = Math.max(...series),
    min = Math.min(...series);
  const path = series
    .map((v, i) =>
      [
        2 + (72 * i) / (series.length - 1),
        max === min ? 14 : 25 - ((v - min) * 22) / (max - min),
      ].join(","),
    )
    .join(" ");
  return (
    <svg className="trend" viewBox="0 0 76 28" fill="none" aria-hidden="true">
      <polyline
        points={path}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
function shift(date: string, n: number, months = false) {
  const d = new Date(date + "T00:00:00Z");
  if (months) {
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + n);
    d.setUTCDate(
      Math.min(
        day,
        new Date(
          Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
        ).getUTCDate(),
      ),
    );
  } else d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function presets() {
  const day = today(),
    first = day.slice(0, 7) + "-01";
  const periods: Record<string, string[]> = {
    today: [day, day],
    yesterday: [shift(day, -1), shift(day, -1)],
    week: [shift(day, -6), day],
    last30: [shift(day, -29), day],
    thisMonth: [first, day],
    lastMonth: [shift(first, -1, true), shift(first, -1)],
    ...Object.fromEntries(
      [3, 6, 12, 24, 36, 60, 120].map((n) => [
        "p" + n,
        [shift(day, -n, true), day],
      ]),
    ),
    allYears: ["1900-01-01", day],
    custom: [first, day],
  };
  return { day, periods };
}
type Props = {
  s: AppState;
  page: string;
  t: T;
  go: (p: string) => void;
  can: (p: string) => boolean;
  open: (p: string, x?: Row) => void;
  ledgerButtons: ReactNode;
  importing: ReactNode;
  cell: (r: Row, k: string) => any;
  details: (r: Row) => ReactNode;
};
export default function Reports({
  s,
  page,
  t,
  go,
  can,
  open,
  cell,
  details,
  ledgerButtons,
  importing,
}: Props) {
  const { day, periods } = presets();
  const { rows } = s,
    dash = page === "dashboard",
    profit = can("profit") && can("ledger"),
    init =
      (
        {
          dailyReport: "today",
          annual: "p12",
          years: "allYears",
          monthlyReport: "thisMonth",
        } as Row
      )[page] || "last30";
  const [preset, P] = useState<string>(init),
    [dates, R] = useState(periods[init]),
    [compare, C] = useState(false),
    [other, O] = useState(periods.lastMonth),
    [metric, M] = useState(page === "net" && profit ? "net" : "ledger"),
    [type, Y] = useState("period");
  const [a, b] = dates,
    inRange = (d: string) => d >= a && d <= b;
  const rs = rows.filter((r) => inRange(r.date)),
    ledger = rs
      .filter((r) => r.kind === "ledger")
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const sold = rows.filter((r) => r.kind === "order" && inRange(r.sold)),
    lines: Row[] = sold.flatMap((r) =>
      r.lines.map((l: Row) => ({ ...l, person: r.person })),
    );
  const current: Row = stats(rows, a, b),
    prev: Row = stats(rows, ...other);

  const keys = [
    "income",
    "expense",
    "flow",
    ...(profit ? ["revenue", "cogs", "gross", "operating", "tax", "net"] : []),
    "orders",
    "meters",
  ];
  const groups: Record<string, Row[]> = {};
  const grain =
    page === "years"
      ? 4
      : new Date(b).getTime() - new Date(a).getTime() > 86400000 * 62
        ? 7
        : 10;
  for (const r of rows) {
    if (
      ![
        "ledger",
        "production",
        "order",
        "movement",
        "debt",
        "attendance",
        "pay",
      ].includes(r.kind)
    )
      continue;
    for (const d of new Set([r.date, r.sold].filter(inRange))) {
      const k = d.slice(0, grain);
      (groups[k] ??= []).push(r);
    }
  }
  const timeline = Object.keys(groups)
    .sort()
    .map((k) => {
      const data = stats(groups[k], k, k + "Z");
      return {
        period: k,
        ...Object.fromEntries(
          keys.map((n) => [n, (data as Row)[n].toFixed(2)]),
        ),
      };
    });
  function grouped(
    data: Row[],
    field: string,
    value: string,
    withCost = false,
  ) {
    const map = new Map<string, Row[]>();
    for (const r of data) {
      const k = r[field];
      map.set(k, [...(map.get(k) || []), r]);
    }
    return Array.from(map, ([k, v]) => ({
      name: field === "person" ? rows.find((r) => r.id === k)?.name : t(k),
      amount: sum(v, value).toFixed(2),
      ...(withCost && profit
        ? { gross: sum(v, value).minus(sum(v, "cost")).toFixed(2) }
        : {}),
    })).sort((a, b) => D(b.amount).cmp(a.amount));
  }
  const products = grouped(lines, "name", "total", true),
    colors = grouped(lines, "ral", "total"),
    employees = grouped(lines, "person", "total"),
    expenses = grouped(
      ledger.filter((r) => r.flow === "expense"),
      "category",
      "base",
    );
  const categories: Record<string, Row[]> = {
    product: products,
    color: colors,
    person: employees,
    expense: expenses,
  };
  const data = categories[metric] || timeline,
    chartKeys = categories[metric]
      ? ["amount"]
      : metric === "ledger"
        ? ["income", "expense"]
        : [metric];
  const chartData = data.map((r: Row) => ({
    ...r,
    period: r.period || r.name,
    ...Object.fromEntries(chartKeys.map((k) => [k, +r[k]])),
  }));
  const icon = [
    ArrowDownLeft,
    ArrowUpRight,
    profit ? ChartNoAxesCombined : Wallet,
    ShoppingBag,
  ];
  const metrics = ["income", "expense", profit ? "net" : "flow", "orders"];
  const monthRows: Record<string, Row[]> = {};
  for (const r of rows) {
    const date =
      r.kind === "order" ? r.sold : r.kind === "ledger" ? r.date : null;
    if (date && inRange(date)) (monthRows[date.slice(0, 7)] ??= []).push(r);
  }
  const months = Object.keys(monthRows);
  const best = profit
    ? months
        .map((m) => ({ m, n: stats(monthRows[m]).net }))
        .sort((x, y) => y.n.cmp(x.n))[0]
    : null;
  const bestMargin = profit
    ? products.slice().sort((x, y) => D(y.gross).cmp(D(x.gross)))[0]
    : null;
  const running = rows.filter((r) => r.kind === "ledger"),
    balance = (type: string) =>
      sum(
        running.filter((l) =>
          rows.some((r) => r.id === l.account && r.type === type),
        ),
        (l) => D(l.base).mul(l.flow === "expense" ? -1 : 1),
      );
  const debt = (k: string) =>
    sum(
      rows.filter(
        (r) =>
          (r.kind === "debt" && r.type === k) ||
          (k === "owed" && r.kind === "order" && r.status !== "cancelled"),
      ),
      (r) => D(r.total ?? r.amount).minus(r.paid),
    );
  const extra: Row = {
    ...(profit
      ? {
          dailySales: stats(rows, day, day).revenue,
          revenue: current.revenue,
          gross: current.gross,
          stockValue: sum(
            rows.filter((r) => r.kind === "roll"),
            stockValue,
          ).plus(
            sum(
              rows.filter((r) => r.kind === "accessory"),
              (r) => D(r.qty).mul(r.cost),
            ),
          ),
        }
      : {}),
    ...(can("ledger") ? { till: balance("cash"), banks: balance("bank") } : {}),
    ...(can("crm") ? { owed: debt("owed"), owe: debt("owe") } : {}),
    meters: current.meters,
    rate: rows.filter((r) => r.kind === "rate").at(-1)?.rate,
    bestProduct: products[0]?.name,
    bestColor: colors[0]?.name,
  };
  const range = (v: string[], set: (v: string[]) => void) => (
    <div className="actions">
      {v.map((d, i) => (
        <input
          key={i}
          type="date"
          required
          value={d}
          max={i ? day : v[1]}
          min={i ? v[0] : undefined}
          onChange={(e) => {
            if (e.target.value) {
              const n = [...v];
              n[i] = e.target.value;
              set(n);
            }
          }}
        />
      ))}
    </div>
  );
  const reports: Record<string, [Row[], string]> = {
    period: [timeline, "period " + keys.join(" ")],
    ledger: [ledger, "date category amount account person note"],
    orders: [sold, "number name total paid person"],
    warehouse: [
      rs.filter((r) => r.kind === "movement"),
      "date roll type meters waste",
    ],
    production: [
      rs.filter((r) => r.kind === "production"),
      "date machine meters waste hours person",
    ],
    people: [employees, "name amount"],
    debts: [
      rs.filter((r) => r.kind === "debt"),
      "date contact amount paid due",
    ],
    product: [products, "name amount" + (profit ? " gross" : "")],
    color: [colors, "name amount"],
    expense: [expenses, "name amount"],
  };
  return (
    <>
      <div className="line filters">
        <div className="actions">
          <div className="dateChoice">
            <CalendarDays />
            <select
              aria-label={t("period")}
              value={preset}
              onChange={(e) => {
                P(e.target.value);
                R(periods[e.target.value]);
              }}
            >
              {Object.keys(periods).map((k) => (
                <option key={k} value={k}>
                  {/^p\d/.test(k)
                    ? +k.slice(1) >= 12
                      ? +k.slice(1) / 12 + " " + t("year")
                      : +k.slice(1) + " " + t("months")
                    : t(k)}
                </option>
              ))}
            </select>
          </div>
          {preset === "custom" && range(dates, R)}
          <B
            variant={compare ? "default" : "outline"}
            onClick={() => C(!compare)}
          >
            <Columns2 />
            {t("compare")}
          </B>
          {compare && range(other, O)}
        </div>
        <div className="actions">
          {dash ? ledgerButtons : can("post") && importing}
        </div>
      </div>
      <div className="metrics">
        {metrics.map((k, i) => {
          const Icon = icon[i],
            diff = current[k].minus(prev[k]),
            pct = prev[k].eq(0)
              ? "—"
              : fmt(diff.div(prev[k].abs()).mul(100)) + "%";
          return (
            <div key={k} className={"panel metric m" + i}>
              <div className="line">
                <i>
                  <Icon />
                </i>
                <span>{t(k)}</span>
                <Trend series={timeline.map((p) => Number((p as Row)[k]))} />
              </div>
              <strong
                className={k === "net" && current[k].lt(0) ? "negative" : ""}
              >
                {fmt(current[k])}
              </strong>{" "}
              {i !== 3 && <small>UZS</small>}
              {compare && (
                <p>
                  {diff.gt(0) ? "+" : ""}
                  {fmt(diff)} · {pct}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {compare && (
        <Table
          t={t}
          title="compare"
          rs={keys.map((k) => ({
            name: t(k),
            [a + " – " + b]: fmt(current[k]),
            ["↔" + other.join(" – ")]: fmt(prev[k]),
            difference: fmt(current[k].minus(prev[k])),
            "%": prev[k].isZero()
              ? "—"
              : fmt(current[k].minus(prev[k]).div(prev[k].abs()).mul(100)),
          }))}
          cols="name current previous difference %"
          cell={(r, k) =>
            k === "current"
              ? r[a + " – " + b]
              : k === "previous"
                ? r["↔" + other.join(" – ")]
                : null
          }
        />
      )}
      <div className={dash ? "chartgrid" : ""}>
        <section className="panel chart padded">
          <div className="line">
            <h3>{t("insights")}</h3>
            <select
              aria-label={t("insights")}
              value={metric}
              onChange={(e) => M(e.target.value)}
            >
              {[
                "ledger",
                "flow",
                "orders",
                "meters",
                ...(profit ? ["revenue", "net"] : []),
                ...Object.keys(categories),
              ].map((k) => (
                <option value={k} key={k}>
                  {t(k)}
                </option>
              ))}
            </select>
          </div>
          {!chartData.length ? (
            <div className="chartempty">
              {metric === "ledger" && can("ledger") && can("post") ? (
                <div className="chartStart">
                  <div className="papers" aria-hidden="true">
                    <FileSpreadsheet />
                  </div>
                  <b>{t("chartTitle")}</b>
                  <p>{t("chartHint")}</p>
                </div>
              ) : (
                <Empty t={t} />
              )}
              {can("ledger") && can("post") && importing}
            </div>
          ) : (
            <>
              <div className="actions legend">
                {chartKeys.map((k, i) => (
                  <span key={k}>
                    <i style={{ background: i ? "#f05261" : "#2563eb" }} />
                    {t(k)}
                  </span>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={238}>
                {categories[metric] || chartData.length === 1 ? (
                  <BarChart data={chartData} barGap={14}>
                    <CartesianGrid
                      vertical={false}
                      stroke="var(--border)"
                      strokeDasharray="4 5"
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      tickFormatter={(v) =>
                        Intl.NumberFormat("en", { notation: "compact" }).format(
                          v,
                        )
                      }
                    />
                    <XAxis dataKey="period" fontSize={11} />
                    <Tooltip />
                    {chartKeys.map((k, i) => (
                      <Bar
                        key={k}
                        dataKey={k}
                        maxBarSize={85}
                        name={t(k)}
                        fill={i ? "#f05261" : "#2563eb"}
                        radius={[6, 6, 0, 0]}
                      />
                    ))}
                  </BarChart>
                ) : (
                  <AreaChart data={chartData} margin={{ right: 15, top: 12 }}>
                    <defs>
                      {["#2563eb", "#f05261"].map((v, i) => (
                        <linearGradient
                          key={i}
                          id={"chart" + i}
                          x1="0"
                          x2="0"
                          y1="0"
                          y2="1"
                        >
                          <stop offset="0%" stopColor={v} stopOpacity=".22" />
                          <stop offset="100%" stopColor={v} stopOpacity="0" />
                        </linearGradient>
                      ))}
                    </defs>
                    <CartesianGrid
                      vertical={false}
                      stroke="var(--border)"
                      strokeDasharray="4 5"
                    />
                    <XAxis
                      dataKey="period"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      tickFormatter={(v) =>
                        Intl.NumberFormat("en", { notation: "compact" }).format(
                          v,
                        )
                      }
                    />
                    <Tooltip />
                    {chartKeys.map((k, i) => (
                      <Area
                        dot={{ r: 3 }}
                        key={k}
                        type="monotone"
                        name={t(k)}
                        dataKey={k}
                        strokeWidth={2.5}
                        stroke={i ? "#e35065" : "#2563eb"}
                        fill={"url(#chart" + i + ")"}
                      />
                    ))}
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </>
          )}
        </section>
        {dash && (
          <section className="panel quick">
            <div className="miniPhoto">
              <h3>{t("quick")}</h3>
            </div>
            {[
              "calculator",
              "rolls",
              can("team") ? "invite" : "people",
              "orders",
            ].map((k) => {
              const Icon = (
                {
                  calculator: Calculator,
                  rolls: Warehouse,
                  invite: Users,
                  people: Users,
                  orders: ShoppingBag,
                } as Row
              )[k];
              return (
                <button
                  key={k}
                  onClick={() => (k === "invite" ? open(k) : go(k))}
                >
                  <span className="quickIcon">
                    <Icon />
                  </span>
                  {t(k)}
                  <ChevronRight />
                </button>
              );
            })}
          </section>
        )}
      </div>
      {dash ? (
        <>
          <Table
            {...{ t, cell }}
            title="recent"
            small
            rs={ledger.slice(0, 6)}
            cols="category date amount account actor"
            actions={details}
            extra={
              <button className="link" onClick={() => go("ledger")}>
                {t("more")} →
              </button>
            }
          />
          <div className="metrics">
            {Object.entries(extra).map(([k, v]) => (
              <section className="panel metric" key={k}>
                <p>{t(k)}</p>
                <b>{v == null ? "—" : k.startsWith("best") ? v : fmt(v)}</b>
              </section>
            ))}
          </div>
        </>
      ) : (
        <>
          {profit && best && (
            <div className="metrics">
              {[
                ["bestMonth", best.m],
                ["bestMargin", bestMargin?.name],
                ["bestSeller", employees[0]?.name],
                ["bestColor", colors[0]?.name],
              ].map(([label, v]) => (
                <section key={label} className="panel metric">
                  <p>{t(label)}</p>
                  <b>{v || "—"}</b>
                </section>
              ))}
            </div>
          )}
          {profit && (
            <div className="panel padded">
              {keys.slice(0, -2).map((k) => (
                <div className="line result" key={k}>
                  <span>{t(k)}</span>
                  <b>{fmt(current[k])} UZS</b>
                </div>
              ))}
            </div>
          )}
          <div className="actions">
            {Object.keys(reports).map((k) => (
              <B
                key={k}
                variant={type === k ? "default" : "outline"}
                onClick={() => Y(k)}
              >
                {t(k)}
              </B>
            ))}
          </div>
          <Table
            {...{ t, cell }}
            key={type}
            rs={reports[type][0]}
            cols={reports[type][1]}
            title={type}
          />
        </>
      )}
    </>
  );
}
