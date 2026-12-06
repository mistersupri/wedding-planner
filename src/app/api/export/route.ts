import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { membershipForRequest } from "@/server/services/session";
import { txStatusLabel, txTypeLabel } from "@/lib/labels";

// Post-wedding archive: every transaction as CSV (opens in Excel / Sheets).
function cell(v: unknown) {
  const s = v == null ? "" : String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // block formula injection in spreadsheets
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  const member = await membershipForRequest();
  if (!member) return new NextResponse("Unauthorized", { status: 401 });
  const txs = await prisma.financialTransaction.findMany({
    where: { weddingId: member.weddingId },
    include: { category: true, vendor: true },
    orderBy: [{ category: { name: "asc" } }, { createdAt: "asc" }],
  });
  const head = ["Judul", "Kategori", "Vendor", "Jenis", "Status", "Nominal", "Jatuh tempo", "Dibayar", "Metode", "Referensi", "Keterangan"];
  const rows = txs.map((t) => [
    t.title,
    t.category?.name,
    t.vendor?.name,
    txTypeLabel[t.type],
    txStatusLabel[t.status],
    Number(t.amount),
    t.dueDate?.toISOString().slice(0, 10),
    t.paidAt?.toISOString().slice(0, 10),
    t.paymentMethod,
    t.referenceNumber,
    t.description,
  ]);
  const csv = "﻿" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="wedora-transaksi.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
