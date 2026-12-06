"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireWeddingAccess } from "@/lib/access";
import { vendorSchema } from "@/lib/validations";
import { fromZod, formToObject, type ActionState } from "@/lib/action-result";
import { logActivity } from "@/lib/activity";
import { assertInWedding } from "@/server/services/ownership";
import { guarded, refreshWorkspace } from "./_shared";

export async function saveVendorAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const raw = formToObject(fd);
  const parsed = vendorSchema.safeParse(raw);
  if (!parsed.success) return fromZod(parsed.error);
  const d = parsed.data;
  const data = {
    name: d.name,
    category: d.category,
    contactName: d.contactName ?? null,
    phone: d.phone ?? null,
    email: d.email || null,
    website: d.website ?? null,
    instagram: d.instagram?.replace(/^@/, "") ?? null,
    packageName: d.packageName ?? null,
    agreedPrice: d.agreedPrice,
    status: d.status,
    contractDate: d.contractDate,
    notes: d.notes ?? null,
  };
  return guarded(async () => {
    await prisma.$transaction(async (tx) => {
      if (raw.id) {
        await assertInWedding(a.weddingId, "vendor", raw.id);
        await tx.vendor.update({ where: { id: raw.id }, data });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "vendor.updated", entityType: "vendor", entityId: raw.id, label: d.name });
      } else {
        const v = await tx.vendor.create({ data: { ...data, weddingId: a.weddingId } });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "vendor.created", entityType: "vendor", entityId: v.id, label: d.name });
      }
    });
    refreshWorkspace();
    return { ok: true, message: "Vendor disimpan." };
  });
}

export async function deleteVendorAction(fd: FormData) {
  const a = await requireWeddingAccess();
  const id = String(fd.get("id"));
  const v = await prisma.vendor.findFirst({ where: { id, weddingId: a.weddingId } });
  if (!v) return;
  await prisma.$transaction(async (tx) => {
    // Keep the payment history readable after the vendor row is gone.
    const txs = await tx.financialTransaction.findMany({ where: { vendorId: id }, select: { id: true, description: true } });
    for (const t of txs) {
      await tx.financialTransaction.update({
        where: { id: t.id },
        data: { description: [t.description, `Vendor (dihapus): ${v.name}`].filter(Boolean).join("\n") },
      });
    }
    await tx.vendor.delete({ where: { id } });
    await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "vendor.deleted", entityType: "vendor", entityId: id, label: v.name });
  });
  refreshWorkspace();
  redirect("/vendors");
}
