import { cloud, local, snapshot } from "@/lib/server";
import { stats, now, D, type Row } from "@/lib/model";
import { translate } from "@/lib/i18n";
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET,
    bot = process.env.TELEGRAM_BOT_TOKEN;
  if (
    local ||
    !secret ||
    !bot ||
    req.headers.get("authorization") !== "Bearer " + secret
  )
    return new Response(null, { status: 403 });
  const sb = cloud(),
    stamp = now(),
    day = stamp.slice(0, 10),
    clock = stamp.slice(11, 16);
  const { data, error } = await sb
    .from("entries")
    .select("company,data")
    .eq("kind", "settings");
  if (error || !data) return new Response(null, { status: 500 });
  let sent = 0,
    failed = 0;
  for (const { company, data: p } of data) {
    const chats: string[] = Array.from(
      new Set<string>(
        p.recipients
          .split(",")
          .map((v: string) => v.trim())
          .filter((v: string) => /^-?[0-9]+$/.test(v)),
      ),
    );
    if (!chats.length || !p.events?.length) continue;
    const s = await snapshot(company),
      t = translate(0);
    async function send(type: string, key: string, text: string) {
      if (!p.events.includes(type)) return;
      for (const chat of chats) {
        const record = { company, event: type + "/" + key, chat };
        const { error } = await sb.from("deliveries").insert(record);
        if (error) {
          if (error.code !== "23505") failed++;
          continue;
        }
        try {
          const res = await fetch(
            "https://api.telegram.org/bot" + bot + "/sendMessage",
            {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                chat_id: chat,
                text: s.name + " · " + t(type) + "\n" + text,
              }),
              signal: AbortSignal.timeout(7000),
            },
          );
          if (!res.ok) throw Error();
          sent++;
        } catch {
          failed++;
          await sb.from("deliveries").delete().match(record);
        }
      }
    }
    if (clock >= p.hour.slice(0, 5)) {
      const a = stats(s.rows, day, day);
      await send(
        "summary",
        day,
        [
          day,
          ...(["income", "expense", "revenue", "net"] as const).map(
            (k) => t(k) + " " + a[k].toFixed(2) + " UZS",
          ),
        ].join("\n"),
      );
    }
    for (const r of s.rows) {
      if (
        (r.kind === "debt" ||
          (r.kind === "order" && r.status !== "cancelled")) &&
        r.due < day &&
        D(r.amount ?? r.total).gt(r.paid)
      )
        await send(
          "overdue",
          day + r.id,
          (r.name || s.rows.find((c) => c.id === r.contact)?.name) +
            " · " +
            r.due,
        );
      if (
        ["roll", "accessory"].includes(r.kind) &&
        D(r.left ?? r.qty)
          .minus(D(r.reserved))
          .lte(r.low)
      )
        await send("low", day + r.id, r.name + " · " + (r.left ?? r.qty));
      if (
        !r.at ||
        r.at < p.since ||
        Date.parse(stamp + "Z") - Date.parse(r.at + "Z") > 3600000
      )
        continue;
      if (r.kind === "ledger" && r.flow !== "transfer") {
        const text = t(r.category) + " · " + r.amount + " " + r.currency;
        await send(r.flow, r.id, text);
        if (D(p.threshold).gt(0) && D(r.base).abs().gte(p.threshold))
          await send("large", r.id, text);
      }
      if (r.kind === "order")
        await send("order", r.id, r.number + " · " + r.total + " UZS");
      if (r.kind === "production") await send("finish", r.id, r.meters + " m");
      if (r.kind === "history")
        await send(
          "price",
          r.id,
          s.rows.find((v) => v.id === r.product)?.name + " · " + r.unit,
        );
    }
  }
  return Response.json({ sent, failed }, { status: failed ? 502 : 200 });
}
