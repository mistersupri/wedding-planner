import "server-only";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatDate, formatRupiah } from "@/lib/format";
import type { Cell, IoSpec } from "./types";

// The built-in PDF fonts only cover Latin-1; swap typographic characters for plain ones.
const plain = (s: string) =>
  s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/[^\x00-\xFF]/g, "?");

function show(v: Cell, kind: IoSpec["columns"][number]["kind"]) {
  if (v == null || v === "") return "-";
  if (kind === "money" && typeof v === "number") return formatRupiah(v);
  if (kind === "date" && v instanceof Date) return formatDate(v);
  return plain(String(v));
}

export function buildPdf(spec: IoSpec, rows: Cell[][], meta: { wedding: string; date: string }) {
  const doc = new jsPDF({ orientation: spec.landscape ? "landscape" : "portrait", unit: "pt", format: "a4" });
  const margin = 36;
  doc.setFont("helvetica", "bold").setFontSize(16).setTextColor(55, 51, 47);
  doc.text(plain(spec.title), margin, 44);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(103, 95, 87);
  doc.text(plain(`${meta.wedding}  |  dicetak ${meta.date}  |  ${rows.length} baris`), margin, 60);

  const footer = spec.footer?.(rows);
  const body = rows.map((r) => r.map((v, i) => show(v, spec.columns[i]!.kind)));
  if (footer) body.push(footer.map((v, i) => (v == null ? "" : show(v, spec.columns[i]!.kind))));

  const right = (i: number) => (spec.columns[i]!.kind === "money" || spec.columns[i]!.kind === "int" ? "right" : "left");
  autoTable(doc, {
    startY: 72,
    head: [spec.columns.map((c) => c.header)],
    body,
    margin: { left: margin, right: margin, bottom: 40 },
    styles: { font: "helvetica", fontSize: 8, cellPadding: 4, textColor: [55, 51, 47], lineColor: [232, 221, 209], lineWidth: 0.4, overflow: "linebreak" },
    headStyles: { fillColor: [232, 221, 209], textColor: [55, 51, 47], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [250, 248, 244] },
    columnStyles: Object.fromEntries(spec.columns.map((_, i) => [i, { halign: right(i) }])),
    didParseCell: (d) => {
      if (footer && d.section === "body" && d.row.index === body.length - 1) {
        d.cell.styles.fontStyle = "bold";
        d.cell.styles.fillColor = [243, 238, 231];
      }
      if (d.section === "head") d.cell.styles.halign = right(d.column.index);
    },
    didDrawPage: () => {
      const n = doc.getNumberOfPages();
      doc.setFontSize(8).setTextColor(103, 95, 87);
      doc.text(`Halaman ${doc.getCurrentPageInfo().pageNumber} dari ${n}`, doc.internal.pageSize.getWidth() - margin, doc.internal.pageSize.getHeight() - 20, { align: "right" });
    },
  });
  return Buffer.from(doc.output("arraybuffer"));
}
