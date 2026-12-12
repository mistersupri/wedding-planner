/**
 * Development seed: Ahmad & Herlina's workspace, built from
 * "Rencana_Pernikahan_Rapi_v2.xlsx" (extracted to prisma/data/rencana.json).
 *
 * PRD section 13: seed data is for development only. Production workspaces are
 * created through onboarding, so this script refuses to run in production.
 *
 * Guest list (Tamu Undangan, Among Tamu) is intentionally not imported: guest
 * management is out of MVP scope. Only aggregate pax counts are used, to price
 * the extra catering exactly as the spreadsheet formula does.
 */
import { PrismaClient, type TaskCategory, type TaskPriority, type TaskStatus, type VendorStatus } from "@prisma/client";
import argon2 from "argon2";
import data from "./data/rencana.json";

const prisma = new PrismaClient();

if (process.env.NODE_ENV === "production" && process.env.SEED_FORCE !== "1") {
  console.error("Seed dibatalkan: NODE_ENV=production. Workspace production dibuat lewat onboarding.");
  process.exit(1);
}

type Item = (typeof data.items)[number];

const DEV_PASSWORD = process.env.SEED_PASSWORD ?? "wedora-dev-2027";

// Spreadsheet category -> workspace budget category.
const categoryNames: Record<string, { name: string; description?: string }> = {
  "SESERAHAN (Estimasi 8 kotak)": { name: "Seserahan", description: "Estimasi 8 kotak" },
  "HIAS SESERAHAN DAN MAHAR": { name: "Hias Seserahan & Mahar" },
  "MAHAR DAN CINCIN": { name: "Mahar & Cincin" },
  "WEDDING ALL IN + CATERING": { name: "Paket All-in & Katering", description: "Paket Mawar Tiga Dara + tambahan porsi di atas kuota" },
  VENUE: { name: "Venue", description: "Termasuk paket Tiga Dara" },
  DECOR: { name: "Dekorasi", description: "Termasuk paket Tiga Dara" },
  "ATTIRE + MAKEUP": { name: "Busana & Rias" },
  "DOKUMENTASI ACARA": { name: "Dokumentasi" },
  SOUVENIR: { name: "Souvenir" },
  "UNDANGAN + GUEST BOOK": { name: "Undangan & Buku Tamu" },
  Acara: { name: "Acara (MC & WO)", description: "Termasuk paket Tiga Dara" },
  "Berkas KUA & Penghulu": { name: "Berkas KUA & Penghulu" },
  Akomodasi: { name: "Akomodasi" },
  "Lain-Lain": { name: "Lain-lain", description: "Tip dan uang lelah koordinator keluarga" },
};

// Vendors with a contract or a real payment relationship.
const vendorSeeds: {
  key: string;
  name: string;
  category: string;
  status: VendorStatus;
  agreedPrice?: number;
  packageName?: string;
  instagram?: string;
  phone?: string;
  contactName?: string;
  notes?: string;
}[] = [
  {
    key: "Tiga Dara Catering",
    name: "Tiga Dara Catering",
    category: "Wedding all-in & katering",
    status: "DEAL",
    agreedPrice: 85_100_000,
    packageName: "All In Paket Mawar, 500 pax",
    instagram: "tigadaracatering_official",
    notes:
      "Paket all-in: venue Islamic Center Bekasi, dekorasi, MUA, busana (Lise Wedding), entertainment, MC, WO, buku tamu, katering.\n" +
      "Buffet 400 porsi (tengah) + 50 porsi (VIP); tambahan Rp60.000/porsi di atas kuota.\n" +
      "Bonus paket: undangan online, buku tamu digital (QR), rundown acara, 30 porsi makanan setelah akad, 15 nasi box petugas gedung.\n" +
      "Minta rincian tagihan tertulis (lihat catatan technical meeting).",
  },
  {
    key: "Minimal Pictures",
    name: "Minimal Pictures",
    category: "Dokumentasi",
    status: "DEAL",
    agreedPrice: 9_500_000,
    packageName: "Photography & videography, prewedding + wedding",
    notes: "Tanyakan potongan paket Tiga Dara bila dokumentasi bawaan paket tidak dipakai.",
  },
  { key: "Arisyi Souvenir", name: "Arisyi Souvenir", category: "Souvenir", status: "DEAL", agreedPrice: 2_320_000, packageName: "Tumbler 400 pcs @ Rp5.800" },
  { key: "Kotagede Jewelry", name: "Kotagede Jewelry", category: "Cincin", status: "COMPLETED", agreedPrice: 11_357_000, packageName: "Cincin emas 12K (3,17 gr) & cincin silver" },
  { key: "Antam", name: "Antam", category: "Mahar", status: "COMPLETED", agreedPrice: 44_800_000, packageName: "Logam mulia 24 karat, 16 gram" },
  {
    key: "Lise Wedding",
    name: "Lise Wedding",
    category: "Busana",
    status: "DEAL",
    packageName: "Busana pengantin & keluarga (via paket Tiga Dara)",
    notes: "Busana akad, resepsi, ibu, ayah/abang termasuk paket Tiga Dara. Konfirmasi apakah Lise Wedding subkontraktor Tiga Dara dan jadwal fitting.",
  },
];

// From "Perbandingan Vendor": quotes that were compared but not chosen.
function comparisonVendors() {
  const rows = (data.vendorComparison as unknown[][]).slice(1);
  const byName = new Map<string, unknown[][]>();
  for (const r of rows) {
    const name = String(r[0]);
    if (/tiga\s*dara/i.test(name)) continue;
    byName.set(name, [...(byName.get(name) ?? []), r]);
  }
  return [...byName.entries()].map(([name, list]) => {
    const contact = String(list[0][1] ?? "");
    const ig = contact.match(/ig:\s*([\w.]+)/)?.[1];
    const wa = contact.match(/wa:\s*([\d]+)/)?.[1];
    const pic = contact.match(/\(([^)]+)\)/)?.[1];
    const quotes = list
      .filter((r) => r[5])
      .map((r) => `- ${r[3] ?? ""} ${r[4] ? `${r[4]} pax` : ""} · Rp${Number(r[5]).toLocaleString("id-ID")}${r[6] ? ` · ${r[6]}` : ""}`.replace(/\s+·/g, " ·").trim());
    return {
      name,
      category: String(list[0][2] ?? "Pembanding"),
      instagram: ig,
      phone: wa,
      contactName: pic,
      notes: ["Penawaran dari sheet Perbandingan Vendor:", ...quotes].join("\n") + (quotes.length ? "" : "\n- Belum ada penawaran tercatat"),
    };
  });
}

async function main() {
  // SEED_IF_EMPTY=1: dipakai Docker Compose. Isi data awal hanya pada database kosong,
  // sehingga aman dijalankan di setiap start dan tidak menimpa data yang sudah dipakai.
  if (process.env.SEED_IF_EMPTY === "1" && (await prisma.user.count()) > 0) {
    console.log("Seed dilewati: database sudah berisi user.");
    return;
  }
  console.log("Menghapus data lama…");
  await prisma.wedding.deleteMany({ where: { title: "Ahmad & Herlina" } });
  await prisma.user.deleteMany({ where: { email: { in: ["ahmad@wedora.test", "herlina@wedora.test"] } } });

  const hash = await argon2.hash(DEV_PASSWORD, { type: argon2.argon2id });
  const ahmad = await prisma.user.create({ data: { name: "Ahmad", email: "ahmad@wedora.test", passwordHash: hash } });
  const herlina = await prisma.user.create({ data: { name: "Herlina", email: "herlina@wedora.test", passwordHash: hash } });

  const items = data.items as Item[];
  const plannedTotal = items.reduce((a, i) => a + i.total, 0);
  const reserveRate = 0.1; // sheet Asumsi: dana cadangan 10%

  const wedding = await prisma.wedding.create({
    data: {
      title: "Ahmad & Herlina",
      partnerOne: "Ahmad",
      partnerTwo: "Herlina",
      weddingDate: new Date("2027-01-16T00:00:00+07:00"),
      venue: "Islamic Center Bekasi",
      timezone: "Asia/Jakarta",
      // Ringkasan sheet: TOTAL + CADANGAN (10%).
      totalBudget: Math.round(plannedTotal * (1 + reserveRate)),
      description: `Total anggaran = total rincian biaya + dana cadangan ${reserveRate * 100}% (rumus sheet Ringkasan).`,
    },
  });
  const owner = await prisma.weddingMember.create({ data: { weddingId: wedding.id, userId: ahmad.id, role: "OWNER" } });
  const partner = await prisma.weddingMember.create({ data: { weddingId: wedding.id, userId: herlina.id, role: "PARTNER" } });

  // Budget categories with planned amount = sum of line totals.
  const catIds = new Map<string, string>();
  for (const [sheetName, meta] of Object.entries(categoryNames)) {
    const planned = items.filter((i) => i.category === sheetName).reduce((a, i) => a + i.total, 0);
    const c = await prisma.budgetCategory.create({ data: { weddingId: wedding.id, name: meta.name, description: meta.description, plannedAmount: planned } });
    catIds.set(sheetName, c.id);
  }

  // Vendors
  const vendorIds = new Map<string, string>();
  for (const v of vendorSeeds) {
    const row = await prisma.vendor.create({
      data: {
        weddingId: wedding.id,
        name: v.name,
        category: v.category,
        status: v.status,
        agreedPrice: v.agreedPrice,
        packageName: v.packageName,
        instagram: v.instagram,
        notes: v.notes,
      },
    });
    vendorIds.set(v.key, row.id);
  }
  for (const v of comparisonVendors()) {
    await prisma.vendor.create({ data: { weddingId: wedding.id, status: "CANCELLED", ...v } });
  }

  // Transactions: paid part becomes PAID, the remainder becomes PLANNED.
  // The planning figures (anggaran, tagihan, DP) describe the whole spreadsheet
  // line, so only the first transaction of a line carries them; otherwise the
  // category totals would count the same invoice twice.
  const figured = new Set<Item>();
  const tx = (d: { title: string; amount: number; status: "PAID" | "PLANNED"; item: Item; description?: string | null }) => {
    const first = !figured.has(d.item);
    figured.add(d.item);
    return prisma.financialTransaction.create({
      data: {
        weddingId: wedding.id,
        title: d.title,
        amount: d.amount,
        budgetAmount: first ? d.item.total : null,
        billedAmount: first ? d.item.total : null,
        dpAmount: first && d.item.paid > 0 && d.item.paid < d.item.total ? d.item.paid : null,
        status: d.status,
        type: "EXPENSE",
        categoryId: catIds.get(d.item.category) ?? null,
        vendorId: d.item.vendor ? (vendorIds.get(d.item.vendor) ?? null) : null,
        description: d.description ?? null,
      },
    });
  };

  for (const it of items) {
    if (it.inPackage) continue; // Rp0, covered by the Tiga Dara package
    if (it.total === 0 && it.paid === 0) continue;
    const shop = it.vendor && !vendorIds.has(it.vendor) ? `Toko/merek: ${it.vendor}` : null;
    const qty = it.qty > 1 ? `${it.qty} × Rp${it.price.toLocaleString("id-ID")}` : null;
    const desc = [qty, shop, it.note].filter(Boolean).join("\n") || null;

    if (it.item.startsWith("Venue, Dekorasi")) {
      await tx({ title: "DP paket all-in Tiga Dara", amount: it.paid, status: "PAID", item: it, description: "Paket Mawar: venue, dekorasi, MUA, entertainment, katering 500 pax" });
      await tx({ title: "Pelunasan paket all-in Tiga Dara", amount: it.total - it.paid, status: "PLANNED", item: it, description: "Sheet Jadwal mencatat pelunasan Rp59.790.000; angka ini mengikuti Rincian Biaya. Konfirmasi di technical meeting." });
      continue;
    }
    if (it.item.startsWith("Photography")) {
      await tx({ title: "DP foto & video prewed + wedding", amount: 500_000, status: "PAID", item: it });
      await tx({ title: "Pelunasan foto & video prewedding", amount: 3_000_000, status: "PAID", item: it });
      await tx({ title: "Pelunasan foto & video wedding", amount: it.total - 3_500_000, status: "PLANNED", item: it });
      continue;
    }
    if (it.item.startsWith("Tumbler")) {
      await tx({ title: "DP souvenir tumbler", amount: it.paid, status: "PAID", item: it, description: desc });
      await tx({ title: "Pelunasan souvenir tumbler", amount: it.total - it.paid, status: "PLANNED", item: it });
      continue;
    }
    if (it.item.startsWith("Tambahan Catering")) {
      const label = it.item.endsWith("VIP") ? "VIP" : "umum";
      await tx({
        title: `Tambahan katering ${label} (${it.qty} porsi)`,
        amount: it.total,
        status: "PLANNED",
        item: it,
        description: `Estimasi tamu ${label} ${label === "VIP" ? data.guests.VIP : data.guests.Umum} pax dikurangi kuota paket ${label === "VIP" ? 50 : 400} porsi, × Rp60.000.`,
      });
      continue;
    }
    if (it.paid > 0) {
      const partial = it.paid < it.total;
      await tx({ title: partial ? `DP ${it.item}` : it.item, amount: it.paid, status: "PAID", item: it, description: desc });
    }
    if (it.total - it.paid > 0) {
      await tx({ title: it.paid > 0 ? `Pelunasan ${it.item}` : it.item, amount: it.total - it.paid, status: "PLANNED", item: it, description: desc });
    }
  }

  // Checklist
  type T = { title: string; category: TaskCategory; status?: TaskStatus; priority?: TaskPriority; assignee?: string; dueDate?: Date; description?: string };
  const tasks: T[] = [];
  let section = "";
  for (const [name, cpp, cpw] of data.adminChecklist as (string | null)[][]) {
    if (!name || name === "Daftar Persiapan") continue;
    if (cpp == null && cpw == null) {
      section = name;
      continue;
    }
    if (cpp === "CPP") continue;
    const both = cpw != null;
    const done = cpp === "Sudah" && (!both || cpw === "Sudah");
    const assignee = both && cpp !== "Sudah" && cpw === "Sudah" ? owner.id : both && cpw !== "Sudah" && cpp === "Sudah" ? partner.id : undefined;
    const isAdmin = section !== "Persiapan Awal";
    tasks.push({
      title: name.replace("Fotocpy", "Fotocopy"),
      category: isAdmin ? "ADMINISTRATION" : name.includes("tema") ? "DECORATION" : "OTHER",
      status: done ? "COMPLETED" : "TODO",
      priority: done ? "MEDIUM" : "HIGH",
      assignee,
      description: both && !done ? `CPP: ${cpp ?? "-"} · CPW: ${cpw ?? "-"}` : undefined,
    });
  }
  const theme = tasks.find((t) => t.title.startsWith("Menentukan tema"));
  if (theme) theme.description = "Tanyakan batas akhir pilih tema & warna dan jadwal konsultasi dekor ke Tiga Dara.";
  const budget = tasks.find((t) => t.title.startsWith("Menentukan estimasi budget"));
  if (budget) {
    budget.title = "Sepakati total anggaran";
    budget.description = "Total anggaran di Wedora masih draf: total rincian biaya + cadangan 10%. Ubah di halaman Anggaran setelah disepakati.";
  }

  tasks.push(
    { title: "Technical meeting dengan Tiga Dara", category: "CATERING", priority: "URGENT", description: "29 pertanyaan sudah disiapkan per topik di Catatan & Keputusan." },
    { title: "Konfirmasi kuota katering: 450 atau 500 porsi", category: "CATERING", priority: "HIGH", description: "Paket tertulis 500 pax, porsi buffet 400 + VIP 50 = 450." },
    { title: "Cocokkan sisa tagihan Tiga Dara", category: "CATERING", priority: "HIGH", description: "Sheet Jadwal: pelunasan Rp59.790.000. Rincian Biaya: sisa paket Rp79.100.000 + tambahan katering. Ada juga \"DP Vendor Rp1.000.000\" yang belum jelas vendornya." },
    { title: "Pastikan souvenir tumbler sudah dikirim", category: "SOUVENIR", priority: "URGENT", dueDate: new Date("2026-12-01T00:00:00+07:00"), description: "Jadwal pengiriman 1 Desember 2026 belum dicentang di spreadsheet." },
    { title: "Pilih satu menu mie", category: "CATERING", priority: "MEDIUM", description: "Paket: pilih salah satu. Yang tercentang dua: Mie Goreng Singapore dan Mie goreng sambal petir." },
    { title: "Pesan hias mahar dan hias seserahan", category: "MAHAR", priority: "MEDIUM", description: "Rencana Rp600.000 (mahar) + Rp300.000 (seserahan). Shoulder bag Alona juga belum dibayar." },
    { title: "Beli baju among tamu", category: "ATTIRE", priority: "MEDIUM", description: "22 gamis + 26 batik. Cek dulu 4 among tamu + 4 penerima tamu yang sudah dapat busana dari paket agar tidak dobel." },
    { title: "Isi nama PIC keluarga", category: "OTHER", priority: "HIGH", description: "11 peran di sheet PIC Keluarga belum ada namanya. Daftar peran ada di halaman Kepanitiaan." },
    { title: "Siapkan biaya penghulu dan tip", category: "CEREMONY", priority: "MEDIUM", description: "Biaya bawa penghulu Rp600.000 + tip Rp200.000." },
    { title: "Pesan penginapan dan transport", category: "OTHER", priority: "LOW" },
    { title: "Minta draft rundown akad & resepsi dari WO", category: "RECEPTION", priority: "HIGH", description: "Setelah ada, masukkan ke Timeline > Rundown hari H." },
    { title: "Jadwalkan fitting busana orang tua", category: "ATTIRE", priority: "MEDIUM", description: "Baju ibu: atasan sudah tidak diproduksi, diganti dress. Minta foto contoh." },
  );
  for (const t of tasks) {
    await prisma.task.create({
      data: {
        weddingId: wedding.id,
        creatorId: owner.id,
        title: t.title,
        category: t.category,
        status: t.status ?? "TODO",
        priority: t.priority ?? "MEDIUM",
        assigneeId: t.assignee,
        dueDate: t.dueDate,
        description: t.description,
        completedAt: t.status === "COMPLETED" ? new Date() : null,
      },
    });
  }

  // Preparation timeline: only the rows that carry a real date in "Jadwal & Pembayaran".
  await prisma.eventSchedule.createMany({
    data: [
      { weddingId: wedding.id, type: "PREPARATION", title: "Pengiriman souvenir", startAt: new Date("2026-12-01T09:00:00+07:00"), description: "Tumbler 400 pcs dari Arisyi Souvenir" },
      {
        weddingId: wedding.id,
        type: "PREPARATION",
        title: "Persiapan dekorasi",
        startAt: new Date("2027-01-15T09:00:00+07:00"),
        location: "Islamic Center Bekasi",
        description: "Spreadsheet menulis 15/1/2026; diasumsikan 15/1/2027 (H-1). Periksa lagi.",
      },
      { weddingId: wedding.id, type: "PREPARATION", title: "Akad & resepsi", startAt: new Date("2027-01-16T07:00:00+07:00"), location: "Islamic Center Bekasi", description: "Jam pasti menunggu rundown dari WO." },
    ],
  });

  // Notes & decisions
  const notes: { title: string; content: string; status: "DRAFT" | "DISCUSSION" | "APPROVED" }[] = [];
  const byTopic = new Map<string, string[]>();
  for (const q of (data.techMeeting as { no: unknown; topic: string; question: string; context: string | null }[]).filter((q) => typeof q.no === "number")) {
    byTopic.set(q.topic, [...(byTopic.get(q.topic) ?? []), `${q.no}. ${q.question}${q.context ? `\n   Konteks: ${q.context}` : ""}`]);
  }
  for (const [topic, qs] of byTopic) {
    notes.push({ title: `Technical meeting: ${topic}`, content: qs.join("\n\n"), status: "DISCUSSION" });
  }
  notes.push({
    title: "Vendor utama: Tiga Dara Catering",
    status: "APPROVED",
    content:
      "Dipilih paket all-in Tiga Dara (Paket Mawar, 500 pax, Rp85.100.000) di Islamic Center Bekasi.\n\n" +
      "Pembanding yang dicatat: Rahmandiri (Rp75 jt sampai Rp175 jt tergantung venue), Aston Hotel Bekasi - Hello WO (Rp107 jt sampai Rp115 jt), Ghina Rasa Catering (Rp81 jt, 400 pax), Kreasi Wedding (all-in Rp126 jt sampai Rp128 jt di Islamic Center Bekasi). Rincian ada di halaman Vendor > vendor pembanding.",
  });
  const menu = (data.menu as (string | null)[][]).filter((r) => r[1] === "✓").map((r) => `- ${String(r[0]).replace(/^-\s*/, "")}`);
  notes.push({
    title: "Menu Paket Mawar yang dipilih",
    status: "DISCUSSION",
    content: ["Pilihan yang dicentang di sheet Menu Paket:", ...menu, "", "Catatan: mie seharusnya pilih satu, tetapi dua yang tercentang."].join("\n"),
  });
  notes.push({
    title: "Isi kotak seserahan",
    status: "DISCUSSION",
    content: [
      ...(data.seserahanBoxes as (string | number | null)[][]).map((r) => `${r[0]}. ${r[1]}${r[2] ? ` (${r[2]})` : ""}`),
      "",
      "Rincian biaya menulis estimasi 8 kotak, daftar ini berisi 9.",
    ].join("\n"),
  });
  notes.push({
    title: "Pembagian peran PIC keluarga",
    status: "DRAFT",
    content: (data.picRoles as (string | null)[][])
      .filter((r) => r[0] !== "Jenis Pekerjaan")
      .map((r) => `- ${r[0]}: ${r[1] ?? ""}\n  Nama: (belum diisi)`)
      .join("\n"),
  });
  notes.push({
    title: "Keperluan tambahan hari H",
    status: "DRAFT",
    content:
      "Kebutuhan akad: kotak cincin & mahar, pulpen untuk tanda tangan, air minum untuk keluarga/pihak akad, perlengkapan wali & saksi.\n" +
      "Kebutuhan keluarga: ruang tunggu keluarga, emergency kit, barang pribadi yang perlu dibawa atau dititipkan.\n" +
      "Souvenir dan buku tamu.\n" +
      "Hal tambahan yang belum ter-cover vendor.",
  });
  for (const n of notes) {
    await prisma.note.create({ data: { weddingId: wedding.id, authorId: owner.id, ...n } });
  }

  await prisma.activityLog.createMany({
    data: [
      { weddingId: wedding.id, actorId: owner.id, action: "wedding.created", entityType: "wedding", entityId: wedding.id, metadata: { label: wedding.title } },
      { weddingId: wedding.id, actorId: partner.id, action: "member.joined", entityType: "member", entityId: partner.id, metadata: { label: null } },
    ],
  });

  // Kepanitiaan: roles come from the "PIC Keluarga" sheet; nobody is named there yet.
  const roles = (data.picRoles as (string | null)[][]).filter((r) => r[0] && r[0] !== "Jenis Pekerjaan");
  await prisma.committeeMember.createMany({
    data: roles.map((r) => ({ weddingId: wedding.id, workType: r[0]!, workDescription: r[1] ?? null, fullName: "Belum ditentukan", side: "BOTH" as const })),
  });

  const counts = {
    committee: roles.length,
    transactions: await prisma.financialTransaction.count({ where: { weddingId: wedding.id } }),
    tasks: tasks.length,
    vendors: await prisma.vendor.count({ where: { weddingId: wedding.id } }),
    notes: notes.length,
  };
  console.log("Seed selesai:", counts);
  console.log(`Login: ahmad@wedora.test / herlina@wedora.test, password: ${DEV_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
