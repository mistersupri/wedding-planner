import "server-only";
import ExcelJS from "exceljs";
import type { Cell, IoSpec } from "./types";

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 2000;

const numFmt = { money: "#,##0", int: "0", date: "yyyy-mm-dd", text: "@" } as const;

/** Workbook with a styled header row. `rows` may be empty (template without data). */
export async function buildWorkbook(spec: IoSpec, rows: Cell[][], opts: { sheetName?: string; note?: string } = {}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Wedora";
  wb.created = new Date();
  const ws = wb.addWorksheet(opts.sheetName ?? spec.title.slice(0, 31), { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = spec.columns.map((c) => ({ header: c.header, width: c.width, style: c.kind === "text" ? {} : { numFmt: numFmt[c.kind] } }));
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FF37332F" } };
  head.alignment = { vertical: "middle", wrapText: true };
  head.height = 22;
  head.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8DDD1" } };
    cell.border = { bottom: { style: "thin", color: { argb: "FF704B43" } } };
  });
  for (const r of rows) ws.addRow(r.map((v) => (v === "" ? null : v)));
  spec.columns.forEach((c, i) => {
    if (c.kind === "money" || c.kind === "int") ws.getColumn(i + 1).alignment = { horizontal: "right" };
  });
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: spec.columns.length } };
  if (opts.note) {
    const info = wb.addWorksheet("Petunjuk");
    info.getColumn(1).width = 100;
    for (const line of opts.note.split("\n")) info.addRow([line]);
    info.getRow(1).font = { bold: true };
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

function cellText(v: ExcelJS.CellValue): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10); // dates are stored at UTC midnight
  if (typeof v === "object") {
    if ("result" in v && v.result != null) return cellText(v.result as ExcelJS.CellValue);
    if ("richText" in v) return v.richText.map((t) => t.text).join("");
    if ("text" in v && typeof v.text === "string") return v.text; // hyperlink
    if ("error" in v) return "";
    return "";
  }
  return String(v).trim();
}

export type ParsedSheet = { rows: Record<string, string>[]; missing: string[] };

/** Reads the first sheet and maps columns by header text, so column order does not matter. */
export async function readSheet(buffer: Buffer, spec: IoSpec): Promise<ParsedSheet> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as unknown as ArrayBuffer);
  const ws = wb.worksheets[0];
  if (!ws) return { rows: [], missing: spec.columns.map((c) => c.header) };

  const index = new Map<string, number>();
  ws.getRow(1).eachCell({ includeEmpty: false }, (cell, col) => {
    index.set(cellText(cell.value).toLowerCase(), col);
  });
  const missing = spec.columns.filter((c) => !index.has(c.header.toLowerCase())).map((c) => c.header);

  const rows: Record<string, string>[] = [];
  const last = Math.min(ws.rowCount, MAX_IMPORT_ROWS + 1);
  for (let r = 2; r <= last; r++) {
    const row = ws.getRow(r);
    const obj: Record<string, string> = {};
    let any = false;
    for (const c of spec.columns) {
      const col = index.get(c.header.toLowerCase());
      const text = col ? cellText(row.getCell(col).value) : "";
      if (text) any = true;
      obj[c.header] = text;
    }
    if (any) rows.push(obj);
  }
  return { rows, missing };
}
