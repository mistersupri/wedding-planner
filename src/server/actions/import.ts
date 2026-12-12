"use server";

import { requireWeddingAccess } from "@/lib/access";
import { getSpec } from "@/server/io/specs";
import { MAX_IMPORT_BYTES, MAX_IMPORT_ROWS, readSheet } from "@/server/io/xlsx";
import type { ImportState } from "@/server/io/types";
import { refreshWorkspace } from "./_shared";

const MAX_ERRORS_SHOWN = 15;
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Imports an .xlsx file. Either every row is valid and all are saved, or nothing is saved. */
export async function importExcelAction(entity: string, _: ImportState, fd: FormData): Promise<ImportState> {
  const a = await requireWeddingAccess();
  const spec = getSpec(entity);
  if (!spec) return { ok: false, message: "Jenis data tidak dikenal." };

  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Pilih file Excel (.xlsx) terlebih dahulu." };
  if (file.size > MAX_IMPORT_BYTES) return { ok: false, message: "Ukuran file maksimal 5 MB." };
  if (!file.name.toLowerCase().endsWith(".xlsx") || (file.type && file.type !== XLSX_MIME && file.type !== "application/octet-stream")) {
    return { ok: false, message: "Format harus .xlsx. File .xls atau .csv: simpan ulang sebagai .xlsx dari Excel." };
  }

  try {
    const sheet = await readSheet(Buffer.from(await file.arrayBuffer()), spec);
    if (sheet.missing.length > 0) {
      return { ok: false, message: "Kolom berikut tidak ditemukan di baris pertama:", errors: sheet.missing };
    }
    if (sheet.rows.length === 0) return { ok: false, message: "Tidak ada baris data. Isi data mulai baris 2." };
    if (sheet.rows.length >= MAX_IMPORT_ROWS) return { ok: false, message: `Maksimal ${MAX_IMPORT_ROWS} baris per impor.` };

    const prepared = await spec.prepareImport({ weddingId: a.weddingId, memberId: a.memberId, wedding: a.wedding }, sheet.rows);
    if (prepared.errors.length > 0) {
      const more = prepared.errors.length - MAX_ERRORS_SHOWN;
      return {
        ok: false,
        message: `Tidak ada data yang diimpor. ${prepared.errors.length} baris perlu diperbaiki:`,
        errors: [...prepared.errors.slice(0, MAX_ERRORS_SHOWN), ...(more > 0 ? [`...dan ${more} baris lainnya`] : [])],
      };
    }
    const count = await prepared.commit();
    refreshWorkspace();
    return { ok: true, message: `${count} baris berhasil diimpor.` };
  } catch (e) {
    console.error(e);
    return { ok: false, message: "File tidak bisa dibaca. Pastikan ini file Excel (.xlsx) yang valid." };
  }
}
