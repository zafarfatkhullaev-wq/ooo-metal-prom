import { useEffect, useState, type ReactNode } from "react";
import {
  Inbox,
  Search,
  Printer,
  Download,
  FileSpreadsheet,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button as B } from "@/components/ui/button";
import { D, type Row } from "@/lib/model";
import { api } from "./client";
export type T = (k: string) => string;
export const fmt = (v: any) =>
  D(v)
    .toFixed(2)
    .replace(/\.00$/, "")
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
export function Empty({ t }: { t: T }) {
  return (
    <div className="empty">
      <Inbox />
      <b>{t("empty")}</b>
      <p>{t("emptyHint")}</p>
    </div>
  );
}
export function Picture({ id }: { id: string }) {
  const [url, set] = useState("");
  useEffect(() => {
    if (id)
      api("download", { id })
        .then((r) => set(r.url))
        .catch(() => {});
  }, [id]);
  return url ? <img alt="" className="thumb" src={url} /> : null;
}
export async function saveFile(data: Row[], name: string, csv = false) {
  let blob;
  if (csv) {
    const papa = (await import("papaparse")).default;
    blob = new Blob(["\ufeff" + papa.unparse(data, { escapeFormulae: true })], {
      type: "text/csv",
    });
  } else {
    const Excel = (await import("exceljs/dist/exceljs.min.js")).default;
    const book = new Excel.Workbook(),
      sheet = book.addWorksheet("ERP");
    sheet.columns = Object.keys(data[0]).map((k) => ({
      header: k,
      key: k,
      width: 24,
    }));
    sheet.addRows(data);
    sheet.getRow(1).font = { bold: true };
    blob = new Blob([await book.xlsx.writeBuffer()]);
  }
  const a = document.createElement("a");
  a.download = name + (csv ? ".csv" : ".xlsx");
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export async function parseFile(f: File) {
  if (!f || f.size > 3000000) throw Error();
  if (f.name.endsWith(".csv")) {
    const result = (await import("papaparse")).default.parse<Row>(
      await f.text(),
      { header: true, skipEmptyLines: true },
    );
    if (result.errors.length) throw Error();
    return result.data;
  }
  const Excel = (await import("exceljs/dist/exceljs.min.js")).default,
    book = new Excel.Workbook();
  await book.xlsx.load(await f.arrayBuffer());
  const rows = book.worksheets[0].getSheetValues().slice(1) as any[],
    headers = rows.shift();
  return rows
    .filter(Boolean)
    .map((row) =>
      Object.fromEntries(
        headers
          .slice(1)
          .map((h: string, i: number) => [
            h,
            row[i + 1] instanceof Date
              ? row[i + 1].toISOString().slice(0, 10)
              : String(row[i + 1] ?? ""),
          ]),
      ),
    );
}
export function Table({
  rs,
  cols,
  t,
  title,
  cell,
  actions,
  small = false,
  raw,
  extra,
}: {
  rs: Row[];
  cols: string;
  t: T;
  title?: string;
  cell?: (r: Row, k: string) => any;
  actions?: (r: Row) => ReactNode;
  small?: boolean;
  raw?: string[];
  extra?: ReactNode;
}) {
  const [q, Q] = useState(""),
    [page, P] = useState(0),
    [sort, F] = useState(""),
    [desc, H] = useState(false);
  const keys = cols.split(" ");
  const value = (r: Row, k: string) => cell?.(r, k) ?? r[k] ?? "";
  const plain = (r: Row, k: string) => {
    const v = value(r, k);
    return typeof v === "object" ? String(r[k] ?? "") : String(v);
  };
  const rows = q
    ? rs.filter((r) =>
        keys.some((k) => plain(r, k).toLowerCase().includes(q.toLowerCase())),
      )
    : rs.slice();
  if (sort)
    rows.sort(
      (a, b) =>
        (desc ? -1 : 1) *
        plain(a, sort).localeCompare(plain(b, sort), undefined, {
          numeric: true,
        }),
    );
  const pg = Math.min(page, Math.max(0, Math.ceil(rows.length / 25) - 1));
  function download(csv: boolean) {
    saveFile(
      rows.map((r) =>
        Object.fromEntries(
          (raw || keys).map((k) => [
            raw ? k : t(k),
            raw ? (r[k] ?? "") : plain(r, k),
          ]),
        ),
      ),
      title || "ERP",
      csv,
    );
  }
  return (
    <section className="panel tablepanel">
      <div className="line tablebar">
        <h3>
          {t(title || "all")} <small>{rs.length}</small>
        </h3>
        {extra}
        {!small && rs.length > 0 && (
          <div className="flex gap-2 items-center no-print">
            <div className="input-icon">
              <Search />
              <input
                placeholder={t("search")}
                value={q}
                onChange={(e) => {
                  Q(e.target.value);
                  P(0);
                }}
              />
            </div>
            {rows.length > 0 && (
              <>
                <B title="Excel" onClick={() => download(false)}>
                  <FileSpreadsheet />
                  XLSX
                </B>
                <B title="CSV" onClick={() => download(true)}>
                  <Download />
                  CSV
                </B>
                <B title={t("print")} onClick={() => window.print()}>
                  <Printer />
                  PDF
                </B>
              </>
            )}
          </div>
        )}
      </div>
      {!rows.length ? (
        <Empty t={t} />
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {keys.map((k) => (
                  <th key={k}>
                    <button
                      onClick={() => {
                        F(k);
                        H(sort === k ? !desc : false);
                      }}
                    >
                      {t(k)} {sort === k ? (desc ? "↓" : "↑") : ""}
                    </button>
                  </th>
                ))}
                {actions && <th />}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr
                  key={r.id || i}
                  className={Math.floor(i / 25) !== pg ? "offpage" : ""}
                >
                  {keys.map((k) => (
                    <td key={k}>{value(r, k) || "—"}</td>
                  ))}
                  {actions && (
                    <td>
                      <div className="actions">{actions(r)}</div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > 25 && (
        <div className="actions justify-end p-3 no-print">
          <B disabled={!pg} onClick={() => P(pg - 1)}>
            <ChevronLeft />
          </B>
          {pg + 1} / {Math.ceil(rows.length / 25)}
          <B
            disabled={pg >= Math.ceil(rows.length / 25) - 1}
            onClick={() => P(pg + 1)}
          >
            <ChevronRight />
          </B>
        </div>
      )}
    </section>
  );
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [close]);
  return (
    <div
      className="shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        className="panel dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="line">
          <h2>{title}</h2>
          <button className="icon no-print" aria-label="×" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export type Field = {
  k: string;
  label?: string;
  type?: string;
  opts?: [string, string][];
  optional?: boolean;
};
export function Fields({
  list,
  x,
  set,
  t,
}: {
  list: Field[];
  x: Row;
  set: (v: Row) => void;
  t: T;
}) {
  return (
    <div className="fields">
      {list.map(({ k, label, type, opts, optional }) => {
        const props = {
          required: !optional,
          value: x[k] ?? "",
          onChange: (e: any) => set({ ...x, [k]: e.target.value }),
        };
        return (
          <label
            key={k}
            className={type === "file" || type === "switch" ? "wide" : ""}
          >
            {t(label || k)}
            {opts ? (
              <select name={k} {...props}>
                <option value="">—</option>
                {opts.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            ) : type === "file" ? (
              <input
                type="file"
                accept={
                  k === "receipt"
                    ? "image/png,image/webp,image/jpeg,application/pdf"
                    : "image/png,image/webp,image/jpeg"
                }
                onChange={(e) => set({ ...x, [k]: e.target.files?.[0] })}
              />
            ) : type === "switch" ? (
              <input
                type="checkbox"
                role="switch"
                checked={!!x[k]}
                onChange={(e) => set({ ...x, [k]: e.target.checked })}
              />
            ) : (
              <input
                {...props}
                name={k}
                type={type || "text"}
                min={type === "number" ? 0 : undefined}
                step={
                  type === "number" ? "any" : type === "time" ? 1 : undefined
                }
              />
            )}
          </label>
        );
      })}
    </div>
  );
}
