// Indonesian display labels for every enum, in one place.
export const taskStatusLabel = {
  TODO: "Belum mulai",
  IN_PROGRESS: "Dikerjakan",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
} as const;

export const taskPriorityLabel = {
  LOW: "Rendah",
  MEDIUM: "Sedang",
  HIGH: "Tinggi",
  URGENT: "Mendesak",
} as const;

export const taskCategoryLabel = {
  ADMINISTRATION: "Administrasi & KUA",
  VENUE: "Venue",
  CATERING: "Katering",
  DECORATION: "Dekorasi",
  ATTIRE: "Busana",
  MAKEUP: "Rias",
  DOCUMENTATION: "Dokumentasi",
  INVITATION: "Undangan",
  MAHAR: "Mahar & Seserahan",
  SOUVENIR: "Souvenir",
  CEREMONY: "Akad",
  RECEPTION: "Resepsi",
  OTHER: "Lainnya",
} as const;

export const vendorStatusLabel = {
  PROSPECT: "Calon",
  CONTACTED: "Sudah dihubungi",
  NEGOTIATION: "Negosiasi",
  DEAL: "Deal",
  COMPLETED: "Selesai",
  CANCELLED: "Tidak dipilih",
} as const;

export const txStatusLabel = {
  PLANNED: "Belum dibayar",
  PAID: "Dibayar",
  CANCELLED: "Dibatalkan",
} as const;

export const txTypeLabel = { EXPENSE: "Pengeluaran", INCOME: "Pemasukan" } as const;

export const noteStatusLabel = {
  DRAFT: "Draft",
  DISCUSSION: "Dibahas",
  APPROVED: "Disepakati",
  ARCHIVED: "Arsip",
} as const;

export const scheduleTypeLabel = { PREPARATION: "Persiapan", WEDDING_DAY: "Hari H" } as const;

export const roleLabel = { OWNER: "Pemilik", PARTNER: "Pasangan" } as const;

export function enumOptions<T extends Record<string, string>>(labels: T) {
  return (Object.keys(labels) as (keyof T & string)[]).map((value) => ({ value, label: labels[value] }));
}
