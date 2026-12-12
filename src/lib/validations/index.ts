import { z } from "zod";

const optionalText = (max = 500) => z.string().trim().max(max).optional();

/** Accepts "85.100.000", "Rp 85.100.000" or "85100000". */
export const rupiah = z
  .string({ error: "Isi nominal" })
  .transform((s) => s.replace(/[^\d]/g, ""))
  .pipe(z.string().min(1, "Isi nominal").max(15, "Nominal terlalu besar"))
  .transform(Number);

export const optionalRupiah = z
  .string()
  .optional()
  .transform((s) => (s ? s.replace(/[^\d]/g, "") : ""))
  .transform((s) => (s === "" ? null : Number(s)));

const optionalDate = z
  .string()
  .optional()
  .transform((s, ctx) => {
    if (!s) return null;
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "Tanggal tidak valid" });
      return z.NEVER;
    }
    return d;
  });

const requiredDate = z
  .string({ error: "Isi tanggal" })
  .min(1, "Isi tanggal")
  .transform((s, ctx) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "Tanggal tidak valid" });
      return z.NEVER;
    }
    return d;
  });

export const registerSchema = z.object({
  name: z.string({ error: "Nama minimal 2 huruf" }).trim().min(2, "Nama minimal 2 huruf").max(80),
  email: z.string({ error: "Isi email" }).trim().toLowerCase().email("Email tidak valid"),
  password: z.string({ error: "Isi password" }).min(10, "Password minimal 10 karakter").max(200),
});

export const weddingSchema = z.object({
  partnerOne: z.string({ error: "Isi nama" }).trim().min(1, "Isi nama").max(80),
  partnerTwo: z.string({ error: "Isi nama" }).trim().min(1, "Isi nama").max(80),
  weddingDate: requiredDate,
  venue: optionalText(160),
  venueAddress: optionalText(300),
  totalBudget: optionalRupiah,
  description: optionalText(1000),
});

export const inviteSchema = z.object({
  email: z.string({ error: "Isi email" }).trim().toLowerCase().email("Email tidak valid"),
});

export const taskSchema = z.object({
  title: z.string({ error: "Judul wajib diisi" }).trim().min(1, "Judul wajib diisi").max(200),
  description: optionalText(4000),
  category: z.enum(["ADMINISTRATION", "VENUE", "CATERING", "DECORATION", "ATTIRE", "MAKEUP", "DOCUMENTATION", "INVITATION", "MAHAR", "SOUVENIR", "CEREMONY", "RECEPTION", "OTHER"]),
  status: z.enum(["TODO", "IN_PROGRESS", "COMPLETED", "CANCELLED"]).default("TODO"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  dueDate: optionalDate,
  assigneeId: z.string().optional(),
});

export const categorySchema = z.object({
  name: z.string({ error: "Nama wajib diisi" }).trim().min(1, "Nama wajib diisi").max(80),
  description: optionalText(500),
  plannedAmount: rupiah,
});

export const transactionSchema = z.object({
  title: z.string({ error: "Judul wajib diisi" }).trim().min(1, "Judul wajib diisi").max(200),
  description: optionalText(2000),
  type: z.enum(["EXPENSE", "INCOME"]),
  status: z.enum(["PLANNED", "PAID", "CANCELLED"]),
  amount: rupiah.refine((n) => n > 0, "Nominal harus lebih dari 0"),
  categoryId: z.string().optional(),
  vendorId: z.string().optional(),
  dueDate: optionalDate,
  paidAt: optionalDate,
  paymentMethod: optionalText(60),
  referenceNumber: optionalText(120),
  budgetAmount: optionalRupiah,
  billedAmount: optionalRupiah,
  dpAmount: optionalRupiah,
});

export const budgetTotalSchema = z.object({ totalBudget: optionalRupiah });

export const vendorSchema = z.object({
  name: z.string({ error: "Nama wajib diisi" }).trim().min(1, "Nama wajib diisi").max(120),
  category: z.string({ error: "Kategori wajib diisi" }).trim().min(1, "Kategori wajib diisi").max(60),
  contactName: optionalText(80),
  phone: optionalText(40),
  email: z.union([z.literal(""), z.string().trim().email("Email tidak valid")]).optional(),
  website: optionalText(200),
  instagram: optionalText(80),
  packageName: optionalText(160),
  agreedPrice: optionalRupiah,
  status: z.enum(["PROSPECT", "CONTACTED", "NEGOTIATION", "DEAL", "COMPLETED", "CANCELLED"]),
  contractDate: optionalDate,
  notes: optionalText(4000),
});

export const scheduleSchema = z.object({
  title: z.string({ error: "Judul wajib diisi" }).trim().min(1, "Judul wajib diisi").max(200),
  description: optionalText(2000),
  type: z.enum(["PREPARATION", "WEDDING_DAY"]),
  startAt: requiredDate,
  endAt: optionalDate,
  location: optionalText(160),
  picName: optionalText(80),
  picPhone: optionalText(40),
});

export const noteSchema = z.object({
  title: z.string({ error: "Judul wajib diisi" }).trim().min(1, "Judul wajib diisi").max(200),
  content: z.string({ error: "Isi catatan" }).trim().min(1, "Isi catatan").max(20000),
  status: z.enum(["DRAFT", "DISCUSSION", "APPROVED", "ARCHIVED"]),
});

export const profileSchema = z.object({
  name: z.string({ error: "Nama minimal 2 huruf" }).trim().min(2, "Nama minimal 2 huruf").max(80),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Isi password lama"),
  newPassword: z.string().min(10, "Password minimal 10 karakter").max(200),
});

export const reminderSchema = z.object({
  title: z.string().trim().min(1).max(200),
  remindAt: requiredDate,
  taskId: z.string().optional(),
  transactionId: z.string().optional(),
  scheduleId: z.string().optional(),
});

const side = z.enum(["PARTNER_ONE", "PARTNER_TWO", "BOTH", "OTHER"]);

const pax = z
  .string()
  .optional()
  .transform((s, ctx) => {
    if (!s) return 1;
    const n = Number(s.replace(/[^\d]/g, ""));
    if (!Number.isInteger(n) || n < 1 || n > 999) {
      ctx.addIssue({ code: "custom", message: "Isi 1 sampai 999" });
      return z.NEVER;
    }
    return n;
  });

export const guestSchema = z.object({
  name: z.string({ error: "Nama wajib diisi" }).trim().min(1, "Nama wajib diisi").max(120),
  side,
  relation: optionalText(80),
  phone: optionalText(40),
  pax,
  rsvp: z.enum(["PENDING", "CONFIRMED", "DECLINED"]).default("PENDING"),
  notes: optionalText(1000),
});

export const committeeSchema = z.object({
  workType: z.string({ error: "Jenis pekerjaan wajib diisi" }).trim().min(1, "Jenis pekerjaan wajib diisi").max(120),
  workDescription: optionalText(2000),
  fullName: z.string({ error: "Nama lengkap wajib diisi" }).trim().min(1, "Nama lengkap wajib diisi").max(120),
  side,
  relation: optionalText(120),
});
