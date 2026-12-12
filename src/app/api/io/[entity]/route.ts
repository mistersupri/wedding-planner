import { NextResponse } from "next/server";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { prisma } from "@/lib/prisma";
import { membershipForRequest } from "@/server/services/session";
import { getSpec } from "@/server/io/specs";
import { buildWorkbook } from "@/server/io/xlsx";
import { buildPdf } from "@/server/io/pdf";
import type { IoContext } from "@/server/io/types";

export const runtime = "nodejs";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const NOTE = [
  "Cara impor ke Wedora",
  "1. Isi data mulai baris 2 pada sheet pertama. Jangan ubah nama kolom di baris 1; urutan kolom boleh berbeda.",
  "2. Hapus baris contoh bila tidak dipakai.",
  "3. Semua baris dicek dulu. Jika ada yang salah, tidak ada yang diimpor dan Anda mendapat daftar baris yang perlu diperbaiki.",
  "4. Impor selalu menambah data baru. Baris yang sama tidak digabung dengan data yang sudah ada.",
  "5. Nominal ditulis angka biasa, misalnya 45000000. Tanggal ditulis yyyy-mm-dd atau dd/mm/yyyy.",
].join("\n");

/** GET /api/io/{guests|committee|transactions|tasks|vendors}?format=xlsx|pdf|template */
export async function GET(req: Request, { params }: { params: Promise<{ entity: string }> }) {
  const member = await membershipForRequest();
  if (!member) return new NextResponse("Unauthorized", { status: 401 });

  const { entity } = await params;
  const spec = getSpec(entity);
  if (!spec) return new NextResponse("Not found", { status: 404 });
  const fmt = new URL(req.url).searchParams.get("format") ?? "xlsx";
  if (fmt !== "xlsx" && fmt !== "pdf" && fmt !== "template") return new NextResponse("Bad request", { status: 400 });

  const wedding = await prisma.wedding.findUniqueOrThrow({ where: { id: member.weddingId }, select: { title: true, partnerOne: true, partnerTwo: true, weddingDate: true } });
  const ctx: IoContext = { weddingId: member.weddingId, memberId: member.id, wedding };
  const headers = (file: string, type: string) => ({ "Content-Type": type, "Content-Disposition": `attachment; filename="${file}"`, "Cache-Control": "private, no-store" });

  if (fmt === "template") {
    const body = await buildWorkbook(spec, spec.sample, { note: NOTE });
    return new NextResponse(new Uint8Array(body), { headers: headers(`${spec.filename}-templat.xlsx`, XLSX) });
  }

  const rows = await spec.exportRows(ctx);
  if (fmt === "pdf") {
    const pdf = buildPdf(spec, rows, { wedding: wedding.title, date: format(new Date(), "d MMMM yyyy", { locale: idLocale }) });
    return new NextResponse(new Uint8Array(pdf), { headers: headers(`${spec.filename}.pdf`, "application/pdf") });
  }
  const body = await buildWorkbook(spec, rows);
  return new NextResponse(new Uint8Array(body), { headers: headers(`${spec.filename}.xlsx`, XLSX) });
}
