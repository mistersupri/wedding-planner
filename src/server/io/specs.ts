import "server-only";
import { prisma } from "@/lib/prisma";
import { committeeSchema, guestSchema, taskSchema, transactionSchema, vendorSchema } from "@/lib/validations";
import { logActivity } from "@/lib/activity";
import { rsvpLabel, sideLabels, taskCategoryLabel, taskPriorityLabel, taskStatusLabel, txStatusLabel, txTypeLabel, vendorStatusLabel, type SideKey } from "@/lib/labels";
import { clip, enumLookup, normalizeDate, schemaMessage } from "./parse";
import type { Cell, IoContext, IoEntity, IoSpec } from "./types";

type Row = Record<string, string>;

const sideLookup = (ctx: IoContext) =>
  enumLookup<SideKey>(sideLabels(ctx.wedding.partnerOne, ctx.wedding.partnerTwo), {
    ...(ctx.wedding.partnerOne ? { [ctx.wedding.partnerOne]: "PARTNER_ONE" as const } : {}),
    ...(ctx.wedding.partnerTwo ? { [ctx.wedding.partnerTwo]: "PARTNER_TWO" as const } : {}),
  });

/** Runs `check` for each row and collects "Baris N: ..." messages. */
function collect<T>(rows: Row[], check: (row: Row) => T | string) {
  const errors: string[] = [];
  const ok: T[] = [];
  rows.forEach((row, i) => {
    const r = check(row);
    if (typeof r === "string") errors.push(`Baris ${i + 2}: ${r}`);
    else ok.push(r);
  });
  return { errors, ok };
}

async function finish(ctx: IoContext, entity: string, count: number, tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0]) {
  await logActivity(tx, { weddingId: ctx.weddingId, actorId: ctx.memberId, action: "import.completed", entityType: entity, label: `${count} baris`, meta: { entity, count } });
}

// ---------------------------------------------------------------- guests
const guests: IoSpec = {
  key: "guests",
  title: "Daftar Tamu",
  filename: "wedora-daftar-tamu",
  columns: [
    { header: "Nama", width: 30, kind: "text" },
    { header: "Pihak", width: 18, kind: "text" },
    { header: "Relasi", width: 22, kind: "text" },
    { header: "No. HP", width: 16, kind: "text" },
    { header: "Jumlah orang", width: 13, kind: "int" },
    { header: "RSVP", width: 17, kind: "text" },
    { header: "Catatan", width: 32, kind: "text" },
  ],
  sample: [["Budi Santoso", "Bersama", "Teman kantor", "081234567890", 2, "Belum konfirmasi", "Datang bersama istri"]],
  async exportRows(ctx) {
    const sides = sideLabels(ctx.wedding.partnerOne, ctx.wedding.partnerTwo);
    const list = await prisma.guest.findMany({ where: { weddingId: ctx.weddingId }, orderBy: [{ side: "asc" }, { name: "asc" }] });
    return list.map((g) => [g.name, sides[g.side], g.relation, g.phone, g.pax, rsvpLabel[g.rsvp], g.notes]);
  },
  footer: (rows) => ["Total", null, null, null, rows.reduce((a, r) => a + Number(r[4] ?? 0), 0), null, null],
  async prepareImport(ctx, rows) {
    const side = sideLookup(ctx);
    const rsvp = enumLookup(rsvpLabel);
    const { errors, ok } = collect(rows, (r) => {
      const s = side(r["Pihak"], "BOTH");
      if ("error" in s) return `Pihak ${s.error}`;
      const v = rsvp(r["RSVP"], "PENDING");
      if ("error" in v) return `RSVP ${v.error}`;
      const p = guestSchema.safeParse({ name: clip(r["Nama"]), side: s.value, relation: clip(r["Relasi"]), phone: clip(r["No. HP"]), pax: clip(r["Jumlah orang"]), rsvp: v.value, notes: clip(r["Catatan"]) });
      return p.success ? p.data : schemaMessage(p.error);
    });
    return {
      errors,
      commit: () =>
        prisma.$transaction(async (tx) => {
          await tx.guest.createMany({ data: ok.map((d) => ({ name: d.name, side: d.side, relation: d.relation ?? null, phone: d.phone ?? null, pax: d.pax, rsvp: d.rsvp, notes: d.notes ?? null, weddingId: ctx.weddingId })) });
          await finish(ctx, "guest", ok.length, tx);
          return ok.length;
        }),
    };
  },
};

// ------------------------------------------------------------- committee
const committee: IoSpec = {
  key: "committee",
  title: "Kepanitiaan Acara",
  filename: "wedora-kepanitiaan",
  landscape: true,
  columns: [
    { header: "Jenis pekerjaan", width: 24, kind: "text" },
    { header: "Deskripsi pekerjaan", width: 46, kind: "text" },
    { header: "Nama lengkap", width: 28, kind: "text" },
    { header: "Pihak", width: 18, kind: "text" },
    { header: "Relasi", width: 26, kind: "text" },
  ],
  sample: [["Penerima tamu", "Menyambut tamu dan mengarahkan ke meja buku tamu", "Siti Aminah", "Bersama", "Sepupu"]],
  async exportRows(ctx) {
    const sides = sideLabels(ctx.wedding.partnerOne, ctx.wedding.partnerTwo);
    const list = await prisma.committeeMember.findMany({ where: { weddingId: ctx.weddingId }, orderBy: [{ workType: "asc" }, { fullName: "asc" }] });
    return list.map((c) => [c.workType, c.workDescription, c.fullName, sides[c.side], c.relation]);
  },
  async prepareImport(ctx, rows) {
    const side = sideLookup(ctx);
    const { errors, ok } = collect(rows, (r) => {
      const s = side(r["Pihak"], "BOTH");
      if ("error" in s) return `Pihak ${s.error}`;
      const p = committeeSchema.safeParse({ workType: clip(r["Jenis pekerjaan"]), workDescription: clip(r["Deskripsi pekerjaan"]), fullName: clip(r["Nama lengkap"]), side: s.value, relation: clip(r["Relasi"]) });
      return p.success ? p.data : schemaMessage(p.error);
    });
    return {
      errors,
      commit: () =>
        prisma.$transaction(async (tx) => {
          await tx.committeeMember.createMany({ data: ok.map((d) => ({ workType: d.workType, workDescription: d.workDescription ?? null, fullName: d.fullName, side: d.side, relation: d.relation ?? null, weddingId: ctx.weddingId })) });
          await finish(ctx, "committee", ok.length, tx);
          return ok.length;
        }),
    };
  },
};

// ---------------------------------------------------------- transactions
const transactions: IoSpec = {
  key: "transactions",
  title: "Anggaran & Transaksi",
  filename: "wedora-anggaran",
  landscape: true,
  columns: [
    { header: "Kategori", width: 24, kind: "text" },
    { header: "Judul", width: 34, kind: "text" },
    { header: "Vendor", width: 24, kind: "text" },
    { header: "Jenis", width: 13, kind: "text" },
    { header: "Status", width: 15, kind: "text" },
    { header: "Nominal anggaran", width: 18, kind: "money" },
    { header: "Nominal tagihan", width: 18, kind: "money" },
    { header: "Nominal DP", width: 16, kind: "money" },
    { header: "Nominal transaksi", width: 18, kind: "money" },
    { header: "Jatuh tempo", width: 14, kind: "date" },
    { header: "Tanggal bayar", width: 14, kind: "date" },
    { header: "Metode bayar", width: 16, kind: "text" },
    { header: "No. referensi", width: 16, kind: "text" },
    { header: "Keterangan", width: 32, kind: "text" },
  ],
  sample: [["Katering", "DP paket katering", "Katering Bu Ratna", "Pengeluaran", "Dibayar", 30000000, 45000000, 10000000, 10000000, null, new Date("2026-12-01"), "Transfer", "TRX-001", ""]],
  async exportRows(ctx) {
    const list = await prisma.financialTransaction.findMany({
      where: { weddingId: ctx.weddingId },
      include: { category: { select: { name: true } }, vendor: { select: { name: true } } },
      orderBy: [{ category: { name: "asc" } }, { createdAt: "asc" }],
    });
    const n = (v: unknown) => (v == null ? null : Number(v));
    return list.map((t) => [t.category?.name ?? "Tanpa kategori", t.title, t.vendor?.name ?? null, txTypeLabel[t.type], txStatusLabel[t.status], n(t.budgetAmount), n(t.billedAmount), n(t.dpAmount), Number(t.amount), t.dueDate, t.paidAt, t.paymentMethod, t.referenceNumber, t.description]);
  },
  footer: (rows) => {
    const sum = (i: number) => rows.reduce((a, r) => a + (r[i] == null ? 0 : Number(r[i])), 0);
    // Only paid expenses count as spent (PRD 7.1), so the paid total is its own figure.
    return ["Total", null, null, null, null, sum(5), sum(6), sum(7), sum(8), null, null, null, null, null];
  },
  async prepareImport(ctx, rows) {
    const [cats, vendors] = await Promise.all([
      prisma.budgetCategory.findMany({ where: { weddingId: ctx.weddingId }, select: { id: true, name: true } }),
      prisma.vendor.findMany({ where: { weddingId: ctx.weddingId }, select: { id: true, name: true } }),
    ]);
    const catByName = new Map(cats.map((c) => [c.name.toLowerCase(), c.id]));
    const vendorByName = new Map(vendors.map((v) => [v.name.toLowerCase(), v.id]));
    const type = enumLookup(txTypeLabel);
    const status = enumLookup(txStatusLabel);
    const { errors, ok } = collect(rows, (r) => {
      const t = type(r["Jenis"], "EXPENSE");
      if ("error" in t) return `Jenis ${t.error}`;
      const s = status(r["Status"], "PLANNED");
      if ("error" in s) return `Status ${s.error}`;
      const vendorName = clip(r["Vendor"]);
      if (vendorName && !vendorByName.has(vendorName.toLowerCase())) return `Vendor "${vendorName}" belum ada di daftar vendor`;
      const p = transactionSchema.safeParse({
        title: clip(r["Judul"]),
        type: t.value,
        status: s.value,
        amount: clip(r["Nominal transaksi"]),
        budgetAmount: clip(r["Nominal anggaran"]),
        billedAmount: clip(r["Nominal tagihan"]),
        dpAmount: clip(r["Nominal DP"]),
        dueDate: normalizeDate(clip(r["Jatuh tempo"])),
        paidAt: normalizeDate(clip(r["Tanggal bayar"])),
        paymentMethod: clip(r["Metode bayar"]),
        referenceNumber: clip(r["No. referensi"]),
        description: clip(r["Keterangan"]),
      });
      if (!p.success) return schemaMessage(p.error);
      const category = clip(r["Kategori"]);
      return { d: p.data, category: category && category.toLowerCase() !== "tanpa kategori" ? category : null, vendorId: vendorName ? vendorByName.get(vendorName.toLowerCase())! : null };
    });
    return {
      errors,
      commit: () =>
        prisma.$transaction(async (tx) => {
          for (const row of ok) {
            let categoryId: string | null = null;
            if (row.category) {
              const key = row.category.toLowerCase();
              categoryId = catByName.get(key) ?? null;
              if (!categoryId) {
                categoryId = (await tx.budgetCategory.create({ data: { weddingId: ctx.weddingId, name: row.category.slice(0, 80) } })).id;
                catByName.set(key, categoryId);
              }
            }
            const d = row.d;
            await tx.financialTransaction.create({
              data: {
                weddingId: ctx.weddingId,
                categoryId,
                vendorId: row.vendorId,
                type: d.type,
                status: d.status,
                title: d.title,
                description: d.description ?? null,
                amount: d.amount,
                budgetAmount: d.budgetAmount,
                billedAmount: d.billedAmount,
                dpAmount: d.dpAmount,
                dueDate: d.dueDate,
                paidAt: d.status === "PAID" ? (d.paidAt ?? new Date()) : null,
                paymentMethod: d.paymentMethod ?? null,
                referenceNumber: d.referenceNumber ?? null,
              },
            });
          }
          await finish(ctx, "transaction", ok.length, tx);
          return ok.length;
        }),
    };
  },
};

// ----------------------------------------------------------------- tasks
const tasks: IoSpec = {
  key: "tasks",
  title: "Checklist",
  filename: "wedora-checklist",
  columns: [
    { header: "Judul", width: 38, kind: "text" },
    { header: "Kategori", width: 20, kind: "text" },
    { header: "PIC", width: 16, kind: "text" },
    { header: "Prioritas", width: 12, kind: "text" },
    { header: "Status", width: 14, kind: "text" },
    { header: "Tenggat", width: 14, kind: "date" },
    { header: "Catatan", width: 40, kind: "text" },
  ],
  sample: [["Daftar nikah ke KUA", "Administrasi & KUA", "", "Tinggi", "Belum mulai", new Date("2026-12-20"), "Bawa fotokopi KTP dan KK"]],
  async exportRows(ctx) {
    const list = await prisma.task.findMany({
      where: { weddingId: ctx.weddingId },
      include: { assignee: { include: { user: { select: { name: true } } } } },
      orderBy: [{ category: "asc" }, { dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    });
    return list.map((t) => [t.title, taskCategoryLabel[t.category], t.assignee?.user.name ?? null, taskPriorityLabel[t.priority], taskStatusLabel[t.status], t.dueDate, t.description]);
  },
  async prepareImport(ctx, rows) {
    const members = await prisma.weddingMember.findMany({ where: { weddingId: ctx.weddingId, status: "ACTIVE" }, include: { user: { select: { name: true } } } });
    const memberByName = new Map<string, string>();
    for (const m of members) {
      memberByName.set(m.user.name.toLowerCase(), m.id);
      const first = m.user.name.split(/\s+/)[0]?.toLowerCase();
      if (first && !memberByName.has(first)) memberByName.set(first, m.id);
    }
    const category = enumLookup(taskCategoryLabel);
    const priority = enumLookup(taskPriorityLabel);
    const status = enumLookup(taskStatusLabel);
    const { errors, ok } = collect(rows, (r) => {
      const c = category(r["Kategori"], "OTHER");
      if ("error" in c) return `Kategori ${c.error}`;
      const pr = priority(r["Prioritas"], "MEDIUM");
      if ("error" in pr) return `Prioritas ${pr.error}`;
      const st = status(r["Status"], "TODO");
      if ("error" in st) return `Status ${st.error}`;
      const pic = clip(r["PIC"]);
      if (pic && !memberByName.has(pic.toLowerCase())) return `PIC "${pic}" bukan anggota workspace`;
      const p = taskSchema.safeParse({ title: clip(r["Judul"]), category: c.value, priority: pr.value, status: st.value, dueDate: normalizeDate(clip(r["Tenggat"])), description: clip(r["Catatan"]) });
      if (!p.success) return schemaMessage(p.error);
      return { d: p.data, assigneeId: pic ? memberByName.get(pic.toLowerCase())! : null };
    });
    return {
      errors,
      commit: () =>
        prisma.$transaction(async (tx) => {
          await tx.task.createMany({
            data: ok.map(({ d, assigneeId }) => ({
              weddingId: ctx.weddingId,
              creatorId: ctx.memberId,
              assigneeId,
              title: d.title,
              description: d.description ?? null,
              category: d.category,
              priority: d.priority,
              status: d.status,
              dueDate: d.dueDate,
              completedAt: d.status === "COMPLETED" ? new Date() : null,
            })),
          });
          await finish(ctx, "task", ok.length, tx);
          return ok.length;
        }),
    };
  },
};

// --------------------------------------------------------------- vendors
const vendors: IoSpec = {
  key: "vendors",
  title: "Vendor",
  filename: "wedora-vendor",
  landscape: true,
  columns: [
    { header: "Nama", width: 28, kind: "text" },
    { header: "Kategori", width: 18, kind: "text" },
    { header: "Status", width: 16, kind: "text" },
    { header: "Paket", width: 26, kind: "text" },
    { header: "Harga kesepakatan", width: 19, kind: "money" },
    { header: "Nama kontak", width: 20, kind: "text" },
    { header: "No. HP", width: 16, kind: "text" },
    { header: "Email", width: 26, kind: "text" },
    { header: "Instagram", width: 18, kind: "text" },
    { header: "Catatan", width: 32, kind: "text" },
  ],
  sample: [["Katering Bu Ratna", "Katering", "Deal", "Paket 500 porsi", 45000000, "Bu Ratna", "081234567890", "", "katering.ratna", ""]],
  async exportRows(ctx) {
    const list = await prisma.vendor.findMany({ where: { weddingId: ctx.weddingId }, orderBy: [{ category: "asc" }, { name: "asc" }] });
    return list.map((v) => [v.name, v.category, vendorStatusLabel[v.status], v.packageName, v.agreedPrice == null ? null : Number(v.agreedPrice), v.contactName, v.phone, v.email, v.instagram, v.notes]);
  },
  async prepareImport(ctx, rows) {
    const status = enumLookup(vendorStatusLabel);
    const { errors, ok } = collect(rows, (r) => {
      const st = status(r["Status"], "PROSPECT");
      if ("error" in st) return `Status ${st.error}`;
      const p = vendorSchema.safeParse({
        name: clip(r["Nama"]),
        category: clip(r["Kategori"]),
        status: st.value,
        packageName: clip(r["Paket"]),
        agreedPrice: clip(r["Harga kesepakatan"]),
        contactName: clip(r["Nama kontak"]),
        phone: clip(r["No. HP"]),
        email: clip(r["Email"]),
        instagram: clip(r["Instagram"]),
        notes: clip(r["Catatan"]),
      });
      return p.success ? p.data : schemaMessage(p.error);
    });
    return {
      errors,
      commit: () =>
        prisma.$transaction(async (tx) => {
          await tx.vendor.createMany({
            data: ok.map((d) => ({
              weddingId: ctx.weddingId,
              name: d.name,
              category: d.category,
              status: d.status,
              packageName: d.packageName ?? null,
              agreedPrice: d.agreedPrice,
              contactName: d.contactName ?? null,
              phone: d.phone ?? null,
              email: d.email || null,
              instagram: d.instagram?.replace(/^@/, "") ?? null,
              notes: d.notes ?? null,
            })),
          });
          await finish(ctx, "vendor", ok.length, tx);
          return ok.length;
        }),
    };
  },
};

const specs: Record<IoEntity, IoSpec> = { guests, committee, transactions, tasks, vendors };

export function getSpec(entity: string): IoSpec | null {
  return Object.hasOwn(specs, entity) ? specs[entity as IoEntity] : null;
}

export type { Cell };
