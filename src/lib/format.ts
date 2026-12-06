import { format } from "date-fns";
import { id } from "date-fns/locale";

const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export function formatRupiah(value: number | null | undefined) {
  if (value == null) return "Belum diisi";
  return rupiah.format(value).replace(/ /g, " ");
}

/** Compact form for tight spaces: Rp85,1 jt */
export function formatRupiahShort(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}Rp${(abs / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} M`;
  if (abs >= 1_000_000) return `${sign}Rp${(abs / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  if (abs >= 1_000) return `${sign}Rp${(abs / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 0 })} rb`;
  return `${sign}Rp${abs}`;
}

export function formatDate(d: Date | string | null | undefined, pattern = "d MMM yyyy") {
  if (!d) return "Tanpa tanggal";
  return format(new Date(d), pattern, { locale: id });
}

export function formatDateLong(d: Date | string) {
  return format(new Date(d), "EEEE, d MMMM yyyy", { locale: id });
}

/** yyyy-MM-dd for <input type="date"> */
export function toDateInput(d: Date | string | null | undefined) {
  if (!d) return "";
  return format(new Date(d), "yyyy-MM-dd");
}

export function toDateTimeInput(d: Date | string | null | undefined) {
  if (!d) return "";
  return format(new Date(d), "yyyy-MM-dd'T'HH:mm");
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}
