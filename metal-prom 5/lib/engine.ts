import { z } from "zod";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
  D,
  allowed,
  roles,
  now,
  today,
  money,
  sum,
  key,
  priceLine,
  units,
  incomes,
  expenses,
  wages,
  type Row,
  type State,
} from "./model";
import { catalog } from "./seed";
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
function check(ok: any, e = "invalid"): asserts ok {
  if (!ok) throw Error(e);
}
function str(s: any, required = true) {
  check(
    typeof (s ?? "") === "string" &&
      (s || "").trim().length <= 500 &&
      (!required || s?.trim()),
  );
  return (s || "").trim();
}
function num(s: any, positive = false, places = 2) {
  check(
    new RegExp("^[0-9]{1,15}([.][0-9]{1," + places + "})?$").test(String(s)) &&
      (!positive || D(s).gt(0)),
  );
  return D(s).toFixed();
}
function date(s: any) {
  return z.iso.date().parse(s || today());
}
function pick(s: string, a: string[]) {
  check(a.includes(s));
  return s;
}
function file(v: any) {
  return v ? z.uuid().parse(v) : undefined;
}
export function view(s: State, uid: string) {
  const me = s.rows.find((r) => r.kind === "person" && r.id === uid)!;
  check(me && !me.disabled, "denied");
  const can = (p: string) => allowed(me, p);
  const visible = (r: Row) => {
    switch (r.kind) {
      case "invite":
        return false;
      case "ledger":
        return can("ledger") || r.actor === uid;
      case "audit":
        return can("audit");
      case "history":
        return can("prices");
      case "settings":
        return can("settings");
      case "pay":
      case "attendance":
        return can("payroll") || r.person === uid;
      case "debt":
      case "contact":
        return can("crm");
      case "order":
        return (
          can("orders") ||
          can("produce") ||
          can("crm") ||
          can("profit") ||
          r.actor === uid
        );
      case "quote":
        return can("orders") || r.actor === uid;
      case "task":
        return can("team") || r.person === uid;
      default:
        return true;
    }
  };
  const rows = s.rows.filter(visible).map((row) => {
    const r = { ...row };
    if (row.kind === "person" && row.id !== uid) {
      if (!can("team")) {
        delete r.email;
        delete r.phone;
        delete r.rights;
      }
      if (!can("payroll")) {
        delete r.monthly;
        delete r.daily;
        delete r.perMeter;
      }
    }
    if (!can("profit") && !can("prices")) {
      delete r.cost;
      delete r.profit;
      delete r.purchase;
      if (r.lines)
        r.lines = r.lines.map(({ cost, profit, ...line }: Row) => line);
    }
    return r;
  });
  return { ...s, rows, me };
}
export function apply(
  s: State,
  uid: string,
  email: string,
  op: string,
  x: Row,
) {
  const rows = s.rows,
    changed = new Map<string, Row>(),
    at = now(),
    day = at.slice(0, 10);
  const find = (kind: string, id: any) => {
    const r = rows.find((r) => r.kind === kind && r.id === id);
    check(r);
    return r;
  };
  const all = (kind: string) => rows.filter((r) => r.kind === kind);
  function put(r: Row) {
    changed.set(r.id, r);
    return r;
  }
  function add(kind: string, fields: Row) {
    const r: Row = {
      id: randomUUID(),
      kind,
      date: day,
      at,
      actor: uid,
      ...fields,
    };
    rows.push(r);
    return put(r);
  }
  let link: string | undefined;
  if (op === "create" || op === "join") {
    let role = "owner";
    if (op === "create") {
      check(!s.rev && !rows.length);
      s.name = str(x.company);
      for (const r of catalog()) {
        rows.push(r);
        put(r);
      }
    } else {
      const i = all("invite").find((i) => i.hash === hash(str(x.token)));
      check(
        i && !i.used && i.email === email && i.expires > Date.now(),
        "denied",
      );
      role = i.role;
      put(Object.assign(i, { used: true }));
    }
    add("person", { name: str(x.name), email, role, id: uid });
  } else {
    const me = find("person", uid);
    const need = (p: string) => check(allowed(me, p), "denied");
    need("");
    const account = (id: string) => find("account", id);
    function post(
      flow: string,
      category: string,
      amount: any,
      a: string,
      fields: Row = {},
    ) {
      const ac = account(a),
        rate =
          ac.currency === "USD"
            ? num(fields.rate || all("rate").at(-1)?.rate, true, 4)
            : "1";
      return add("ledger", {
        flow,
        category,
        amount: money(amount),
        account: a,
        currency: ac.currency,
        base: money(D(amount).mul(rate)),
        rate,
        time: at.slice(11),
        person: uid,
        ...fields,
      });
    }
    function linked(flow: string, category: string, v: string, r: Row) {
      need("post");
      check(account(x.account).currency === "UZS");
      return post(flow, category, v, x.account, {
        ref: r.id,
        partner: r.name || "",
        note: str(x.note, false),
      });
    }
    function transaction(t: Row) {
      need("post");
      const flow = pick(t.flow, ["income", "expense"]),
        cat = pick(t.category, flow === "income" ? incomes : expenses);
      const amount = num(t.amount, true),
        person = t.person ? find("person", t.person).id : uid;
      check(person === uid || allowed(me, "ledger"), "denied");
      const when = date(t.date),
        time = z.iso.time().parse(t.time || at.slice(11));
      check(when <= day);
      const cost = ["retail", "cashSale", "bankSale"].includes(cat)
        ? num(t.cost)
        : undefined;
      const note = str(t.note, false),
        partner = str(t.partner, false);
      const fingerprint = hash(
        JSON.stringify([
          flow,
          cat,
          amount,
          t.account,
          when,
          time.length === 5 ? time + ":00" : time,
          note,
          partner,
        ]),
      );
      check(
        !all("ledger").some((l) => l.fingerprint === fingerprint),
        "duplicate",
      );
      const rate =
        account(t.account).currency === "USD"
          ? num(t.rate || all("rate").at(-1)?.rate, true, 4)
          : "1";
      post(flow, cat, amount, t.account, {
        date: when,
        time,
        note,
        partner,
        person,
        receipt: file(t.receipt),
        fingerprint,
        cost,
        rate,
      });
    }
    function setPrice(t: Row) {
      need("prices");
      const product = find("product", t.product).id,
        color = find("color", t.color).id,
        thickness = find("thickness", t.thickness).id,
        unit = pick(t.unit, units);
      const k = key(t),
        prev = all("price").find((r) => r.key === k);
      const values = {
        product,
        color,
        thickness,
        unit,
        key: k,
        cost: num(t.cost),
        cash: num(t.cash || 0),
        bank: num(t.bank || 0),
        wholesale: num(t.wholesale || 0),
        archived: t.archived === true,
        maxDiscount: num(t.maxDiscount ?? 100),
      };
      check(D(values.maxDiscount).lte(100));
      const price = prev
        ? put(Object.assign(prev, values))
        : add("price", values);
      add("history", { ...values, ref: price.id });
    }
    function move(r: Row, v: any, waste: any, type: string, ref?: string) {
      const left = D(r.left).plus(v);
      check(left.gte(r.reserved) && left.lte(r.length), "stock");
      r.left = left.toString();
      put(r);
      add("movement", {
        roll: r.id,
        meters: D(v).toString(),
        waste: D(waste).toString(),
        type,
        ref,
        note: str(x.note, false),
      });
    }
    function payOrder(r: Row) {
      const amount = num(x.amount, true);
      check(r.status !== "cancelled" && D(r.paid).plus(amount).lte(r.total));
      r.paid = money(D(r.paid).plus(amount));
      put(r);
      linked(
        "income",
        r.status === "delivered" ? "debtIn" : "prepaid",
        amount,
        r,
      );
    }
    switch (op) {
      case "invite": {
        need("team");
        const role = pick(x.role, Object.keys(roles).slice(1));
        link = randomBytes(32).toString("hex");
        add("invite", {
          role,
          email: z.email().parse(str(x.email).toLowerCase()),
          hash: hash(link),
          expires: Date.now() + 604800000,
        });
        break;
      }
      case "rights": {
        need("team");
        const p = find("person", x.id);
        check(p.role !== "owner" && p.id !== uid);
        const rights = z
          .array(
            z.enum(
              roles.owner.filter((v) => !["team", "settings"].includes(v)),
            ),
          )
          .parse(x.rights);
        put(
          Object.assign(p, {
            rights,
            disabled: !!x.disabled,
            role: pick(x.role, Object.keys(roles).slice(1)),
          }),
        );
        break;
      }
      case "profile":
        put(
          Object.assign(me, {
            name: str(x.name),
            phone: str(x.phone, false),
            position: str(x.position, false),
            image: file(x.image),
          }),
        );
        break;
      case "settings": {
        need("settings");
        s.name = str(x.company);
        const prefs = {
          since: at,
          recipients: str(x.recipients, false),
          hour: z.iso.time().parse(x.hour || "18:00"),
          events: z.array(z.string().max(30)).parse(x.events),
          threshold: num(x.threshold || 0),
        };
        const old = all("settings")[0];
        old ? put(Object.assign(old, prefs)) : add("settings", prefs);
        break;
      }
      case "ledger":
        transaction(x);
        break;
      case "transfer": {
        need("ledger");
        need("post");
        const a = account(x.account),
          b = account(x.target),
          v = num(x.amount, true);
        check(a.id !== b.id);
        const src = post("transfer", "transfer", D(v).neg(), a.id, {
          target: b.id,
        });
        post(
          "transfer",
          "transfer",
          a.currency === b.currency ? v : num(x.received, true),
          b.id,
          { target: a.id, ref: src.id },
        );
        break;
      }
      case "reverse": {
        need("reverse");
        const r = find("ledger", x.id);
        check(
          !r.ref &&
            !r.reversal &&
            !all("ledger").some((l) => l.reversal === r.id),
          "duplicate",
        );
        for (const l of [
          r,
          ...all("ledger").filter(
            (l) => l.ref === r.id && l.flow === "transfer",
          ),
        ]) {
          post(l.flow, l.category, D(l.amount).neg(), l.account, {
            reversal: l.id,
            rate: l.rate,
            cost: l.cost ? money(D(l.cost).neg()) : undefined,
            note: str(x.note),
          });
        }
        break;
      }
      case "account":
        need("ledger");
        add(op, {
          name: str(x.name),
          type: pick(x.type, ["bank", "cash"]),
          currency: pick(x.currency, ["USD", "UZS"]),
        });
        break;
      case "rate":
        need("prices");
        add(op, { rate: num(x.rate, true, 4) });
        break;
      case "price":
        setPrice(x);
        break;
      case "restore":
        setPrice(find("history", x.id));
        break;
      case "bulk": {
        need("prices");
        const factor = D(num(x.percent, true, 4))
          .div(100)
          .mul(x.down ? -1 : 1)
          .plus(1);
        check(factor.gt(0));
        for (const id of z.array(z.string()).min(1).parse(x.ids)) {
          const r = find("price", id);
          setPrice({
            ...r,
            ...Object.fromEntries(
              ["cash", "bank", "wholesale"].map((k) => [
                k,
                money(D(r[k]).mul(factor)),
              ]),
            ),
          });
        }
        break;
      }
      case "import": {
        need(x.type === "ledger" ? "ledger" : "prices");
        const seen = new Set();
        for (const t of z
          .array(z.record(z.string(), z.any()))
          .min(1)
          .max(1000)
          .parse(x.rows)) {
          if (x.type === "ledger") {
            check(t.date && t.time);
            transaction(t);
          } else {
            check(!seen.has(key(t)), "duplicate");
            seen.add(key(t));
            setPrice(t);
          }
        }
        break;
      }
      case "archive": {
        need("prices");
        const r = find(
          pick(x.kind, ["product", "color", "thickness", "price", "category"]),
          x.id,
        );
        if (r.kind === "price") setPrice({ ...r, archived: !r.archived });
        else {
          r.archived = !r.archived;
          put(r);
        }
        break;
      }
      case "product":
      case "color":
      case "thickness":
      case "category":
      case "contact": {
        need(op === "contact" ? "crm" : "prices");
        const name =
          op === "thickness"
            ? D(num(x.name, true, 3))
                .toFixed(3)
                .replace(/0$/, "")
            : str(x.name);
        check(
          op === "contact" ||
            !all(op).some((r) => r.name === name && r.id !== x.id),
          "duplicate",
        );
        const data: Row = { name, description: str(x.description, false) };
        if (op === "color")
          data.hex = z
            .string()
            .regex(/^#[0-9a-f]{6}$/i)
            .parse(x.hex);
        if (op === "product")
          Object.assign(data, {
            width: num(x.width || 0, false, 4),
            category: x.category ? find("category", x.category).id : "",
            image: file(x.image),
          });
        if (op === "contact")
          Object.assign(data, {
            phone: str(x.phone, false),
            address: str(x.address, false),
            telegram: str(x.telegram, false),
            type: pick(x.type, ["customer", "supplier", "partner"]),
          });
        x.id ? put(Object.assign(find(op, x.id), data)) : add(op, data);
        break;
      }
      case "roll": {
        need("warehouse");
        const length = num(x.length, true, 4);
        check(!all(op).some((r) => r.name === str(x.name)), "duplicate");
        const r = add(op, {
          name: str(x.name),
          length,
          left: length,
          reserved: "0",
          color: find("color", x.color).id,
          thickness: find("thickness", x.thickness).id,
          width: num(x.width, true, 4),
          weight: num(x.weight, true, 4),
          purchase: num(x.purchase),
          date: date(x.date),
          location: str(x.location),
          supplier: str(x.supplier),
          low: num(x.low || 0, false, 4),
        });
        add("movement", { roll: r.id, meters: length, type: "roll" });
        break;
      }
      case "movement": {
        need("warehouse");
        const r = find("roll", x.roll),
          type = pick(x.type, ["scrap", "defect", "count", "use"]),
          v = num(x.meters, type !== "count", 4);
        move(
          r,
          type === "count" ? D(v).minus(r.left) : D(v).neg(),
          ["scrap", "defect"].includes(type) ? v : 0,
          type,
        );
        break;
      }
      case "accessory": {
        need("warehouse");
        const data = {
          name: str(x.name),
          qty: num(x.qty, false, 4),
          low: num(x.low || 0, false, 4),
          cost: num(x.cost),
        };
        const r = x.id
          ? put(Object.assign(find(op, x.id), data))
          : add(op, data);
        add("movement", { roll: r.id, meters: data.qty, type: "count" });
        break;
      }
      case "order":
      case "quote": {
        need("orders");
        const lines = z
          .array(z.record(z.string(), z.any()))
          .min(1)
          .max(100)
          .parse(x.lines)
          .map((t) => {
            const line = priceLine(rows, {
              product: str(t.product),
              color: str(t.color),
              thickness: str(t.thickness),
              method: str(t.method),
              unit: pick(t.unit, units),
              length: num(t.length, true, 4),
              qty: num(t.qty, true),
              weight: num(t.weight || 0, false, 4),
              width: num(t.width || 0, false, 4),
              discount: num(t.discount || 0),
              delivery: num(t.delivery || 0),
            });
            check(
              D(line.discount).lte(
                all("price").find((p) => p.key === key(t))!.maxDiscount,
              ),
            );
            check(
              line.total === t.total && line.unitPrice === t.unitPrice,
              "stale",
            );
            return line;
          });
        const customer = x.contact ? find("contact", x.contact) : null;
        const name = customer?.name || str(x.name),
          phone = str(x.phone || customer?.phone, false),
          address = str(x.address || customer?.address, false);
        const contact =
          customer?.id ||
          (op === "order"
            ? add("contact", { name, phone, address, type: "customer" }).id
            : "");
        const order = add(op, {
          number:
            (op === "order" ? "MP-" : "Q-") +
            String(all(op).length + 1).padStart(5, "0"),
          contact,
          name,
          phone,
          address,
          due: date(x.due),
          person: x.person ? find("person", x.person).id : uid,
          lines,
          meters: sum(lines, "meters").toString(),
          total: money(sum(lines, "total")),
          cost: money(sum(lines, "cost")),
          paid: "0",
          status: "new",
        });
        if (op === "order" && D(x.amount).gt(0)) payOrder(order);
        break;
      }
      case "payment":
        need("orders");
        payOrder(find("order", x.id));
        break;
      case "status": {
        need("orders");
        const r = find("order", x.id);
        if (x.status === "cancelled") {
          check(
            !["cancelled", "delivered"].includes(r.status) &&
              !all("machine").some((m) => m.order === r.id),
          );
          for (const line of r.lines)
            for (const a of line.alloc) {
              const roll = find("roll", a.roll);
              roll.reserved = D(roll.reserved).minus(a.remaining).toString();
              if (D(a.remaining).gt(0))
                add("movement", {
                  roll: roll.id,
                  type: "release",
                  meters: a.remaining,
                  waste: "0",
                  ref: r.id,
                });
              a.remaining = "0";
              put(roll);
            }
          if (D(r.paid).gt(0)) {
            linked("expense", "refund", r.paid, r);
            r.paid = "0";
          }
        } else if (r.status === "new" && x.status === "confirmed") {
          for (const line of r.lines) {
            let remaining = D(line.meters);
            for (const roll of all("roll").filter(
              (r) =>
                r.color === line.color &&
                r.thickness === line.thickness &&
                D(r.width).gte(line.width),
            )) {
              const free = D(roll.left).minus(roll.reserved),
                v = remaining.lt(free) ? remaining : free;
              if (v.gt(0)) {
                roll.reserved = D(roll.reserved).plus(v).toString();
                put(roll);
                line.alloc.push({ roll: roll.id, remaining: v.toString() });
                add("movement", {
                  roll: roll.id,
                  type: "reserve",
                  meters: v.toString(),
                  waste: "0",
                  ref: r.id,
                });
                remaining = remaining.minus(v);
              }
            }
            check(remaining.eq(0), "stock");
          }
        } else if (
          ["ready", "shipping"].includes(r.status) &&
          x.status === "delivered"
        )
          r.sold = day;
        else check(r.status === "ready" && x.status === "shipping");
        r.status = x.status;
        put(r);
        break;
      }
      case "start":
      case "stop":
      case "pause":
      case "finish": {
        need("produce");
        const m = find("machine", x.machine);
        if (op === "start") {
          check(m.status === "idle");
          const order = find("order", x.order),
            line = order.lines[x.index];
          check(
            ["confirmed", "making"].includes(order.status) &&
              line &&
              D(line.done).lt(line.meters) &&
              !all("machine").some(
                (a) => a.order === order.id && a.index === Number(x.index),
              ),
          );
          order.status = "making";
          put(order);
          put(
            Object.assign(m, {
              status: "running",
              order: order.id,
              index: Number(x.index),
              person: uid,
              started: Date.now(),
              elapsed: 0,
            }),
          );
          break;
        }
        check(m.order && (m.person === uid || allowed(me, "team")), "denied");
        if (op === "stop") {
          const order = find("order", m.order);
          put(
            Object.assign(m, {
              status: "idle",
              order: null,
              person: null,
              index: null,
            }),
          );
          if (
            !all("machine").some((a) => a.order === order.id) &&
            order.lines.every((l: Row) => D(l.done).eq(0))
          )
            put(Object.assign(order, { status: "confirmed" }));
          break;
        }
        if (m.status === "running") m.elapsed += Date.now() - m.started;
        if (op === "pause") {
          m.status = m.status === "running" ? "paused" : "running";
          m.started = Date.now();
          put(m);
          break;
        }
        const order = find("order", m.order),
          line = order.lines[m.index],
          a = line.alloc.find((a: Row) => a.roll === x.roll);
        const meters = num(x.meters, true, 4),
          waste = num(x.waste || 0, false, 4);
        check(a && D(a.remaining).gte(meters), "stock");
        const roll = find("roll", a.roll);
        roll.reserved = D(roll.reserved).minus(meters).toString();
        move(roll, D(meters).plus(waste).neg(), waste, "production", order.id);
        a.remaining = D(a.remaining).minus(meters).toString();
        line.done = D(line.done).plus(meters).toString();
        add("production", {
          machine: m.id,
          person: m.person,
          order: order.id,
          meters,
          waste,
          roll: roll.id,
          hours: D(m.elapsed).div(3600000).toFixed(6),
        });
        if (order.lines.every((l: Row) => D(l.done).eq(l.meters)))
          order.status = "ready";
        put(order);
        put(
          Object.assign(m, {
            status: "idle",
            order: null,
            person: null,
            index: null,
          }),
        );
        break;
      }
      case "service":
        need("produce");
        add(op, {
          machine: find("machine", x.machine).id,
          note: str(x.note),
          date: date(x.date),
        });
        break;
      case "debt":
        need("crm");
        add(op, {
          contact: find("contact", x.contact).id,
          type: pick(x.type, ["owe", "owed"]),
          amount: num(x.amount, true),
          paid: "0",
          due: date(x.due),
          note: str(x.note, false),
        });
        break;
      case "settle": {
        need("crm");
        const r = find("debt", x.id),
          amount = num(x.amount, true);
        check(D(r.paid).plus(amount).lte(r.amount));
        r.paid = money(D(r.paid).plus(amount));
        put(r);
        r.type === "owe"
          ? linked("expense", "debtOut", amount, r)
          : linked("income", "debtIn", amount, r);
        break;
      }
      case "attendance":
      case "pay":
      case "salary":
      case "task": {
        need(op === "task" ? "team" : "payroll");
        const p = find("person", x.person),
          person = p.id;
        if (op === "task")
          add(op, { person, due: date(x.due), note: str(x.note) });
        if (op === "salary")
          put(
            Object.assign(p, {
              monthly: num(x.monthly),
              daily: num(x.daily),
              perMeter: num(x.perMeter),
            }),
          );
        if (op === "attendance") {
          const d = date(x.date);
          check(
            D(x.hours).lte(24) &&
              !all(op).some((r) => r.person === person && r.date === d),
            "duplicate",
          );
          add(op, { person, date: d, hours: num(x.hours, true) });
        }
        if (op === "pay") {
          const month = date(x.month + "-01").slice(0, 7),
            type = pick(x.type, ["bonus", "advance", "salary"]),
            amount = num(x.amount, true);
          if (type === "salary")
            check(D(money(wages(rows, person, month).remaining)).gte(amount));
          const r = add(op, { person, month, type, amount, name: p.name });
          if (type !== "bonus") linked("expense", "salary", amount, r);
        }
        break;
      }
      case "done": {
        const t = find("task", x.id);
        check(t.person === uid);
        t.done = true;
        put(t);
        break;
      }
      default:
        throw Error("invalid");
    }
  }
  add("audit", {
    action: op,
    refs: Array.from(changed.keys()),
    name: find("person", uid).name,
  });
  return { batch: Array.from(changed.values()), link };
}
