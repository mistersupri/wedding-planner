"use server";

import { prisma } from "@/lib/prisma";
import { requireWeddingAccess } from "@/lib/access";
import { categorySchema, transactionSchema, budgetTotalSchema } from "@/lib/validations";
import { fromZod, formToObject, type ActionState } from "@/lib/action-result";
import { logActivity } from "@/lib/activity";
import { assertInWedding } from "@/server/services/ownership";
import { guarded, refreshWorkspace } from "./_shared";

export async function updateTotalBudgetAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const parsed = budgetTotalSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fromZod(parsed.error);
  await prisma.$transaction(async (tx) => {
    await tx.wedding.update({ where: { id: a.weddingId }, data: { totalBudget: parsed.data.totalBudget } });
    await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "budget.updated", entityType: "wedding", entityId: a.weddingId });
  });
  refreshWorkspace();
  return { ok: true, message: "Total anggaran disimpan." };
}

export async function saveCategoryAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const raw = formToObject(fd);
  const parsed = categorySchema.safeParse(raw);
  if (!parsed.success) return fromZod(parsed.error);
  const d = parsed.data;
  return guarded(async () => {
    const clash = await prisma.budgetCategory.findFirst({ where: { weddingId: a.weddingId, name: d.name, NOT: raw.id ? { id: raw.id } : undefined } });
    if (clash) return { ok: false, fieldErrors: { name: ["Nama kategori sudah dipakai."] } };
    await prisma.$transaction(async (tx) => {
      if (raw.id) {
        await assertInWedding(a.weddingId, "category", raw.id);
        await tx.budgetCategory.update({ where: { id: raw.id }, data: { name: d.name, description: d.description ?? null, plannedAmount: d.plannedAmount } });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "category.updated", entityType: "category", entityId: raw.id, label: d.name });
      } else {
        const c = await tx.budgetCategory.create({ data: { weddingId: a.weddingId, name: d.name, description: d.description, plannedAmount: d.plannedAmount } });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "category.created", entityType: "category", entityId: c.id, label: d.name });
      }
    });
    refreshWorkspace();
    return { ok: true, message: "Kategori disimpan." };
  });
}

export async function deleteCategoryAction(fd: FormData) {
  const a = await requireWeddingAccess();
  const id = String(fd.get("id"));
  const c = await prisma.budgetCategory.findFirst({ where: { id, weddingId: a.weddingId } });
  if (!c) return;
  await prisma.$transaction(async (tx) => {
    await tx.budgetCategory.delete({ where: { id } }); // transactions keep their history (SetNull)
    await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "category.deleted", entityType: "category", entityId: id, label: c.name });
  });
  refreshWorkspace();
}

export async function saveTransactionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const raw = formToObject(fd);
  const parsed = transactionSchema.safeParse(raw);
  if (!parsed.success) return fromZod(parsed.error);
  const d = parsed.data;
  return guarded(async () => {
    const categoryId = await assertInWedding(a.weddingId, "category", d.categoryId);
    const vendorId = await assertInWedding(a.weddingId, "vendor", d.vendorId);
    const data = {
      title: d.title,
      description: d.description ?? null,
      type: d.type,
      status: d.status,
      amount: d.amount,
      categoryId,
      vendorId,
      dueDate: d.dueDate,
      paidAt: d.status === "PAID" ? (d.paidAt ?? new Date()) : null,
      paymentMethod: d.paymentMethod ?? null,
      referenceNumber: d.referenceNumber ?? null,
      budgetAmount: d.budgetAmount,
      billedAmount: d.billedAmount,
      dpAmount: d.dpAmount,
    };
    await prisma.$transaction(async (tx) => {
      if (raw.id) {
        await assertInWedding(a.weddingId, "transaction", raw.id);
        await tx.financialTransaction.update({ where: { id: raw.id }, data });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "transaction.updated", entityType: "transaction", entityId: raw.id, label: d.title, meta: { amount: d.amount } });
      } else {
        const t = await tx.financialTransaction.create({ data: { ...data, weddingId: a.weddingId } });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "transaction.created", entityType: "transaction", entityId: t.id, label: d.title, meta: { amount: d.amount } });
      }
    });
    refreshWorkspace();
    return { ok: true, message: "Transaksi disimpan." };
  });
}

export async function markPaidAction(fd: FormData) {
  const a = await requireWeddingAccess();
  const id = String(fd.get("id"));
  const t = await prisma.financialTransaction.findFirst({ where: { id, weddingId: a.weddingId, status: "PLANNED" } });
  if (!t) return;
  await prisma.$transaction(async (tx) => {
    await tx.financialTransaction.update({ where: { id }, data: { status: "PAID", paidAt: new Date() } });
    await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "transaction.paid", entityType: "transaction", entityId: id, label: t.title, meta: { amount: Number(t.amount) } });
  });
  refreshWorkspace();
}

export async function deleteTransactionAction(fd: FormData) {
  const a = await requireWeddingAccess();
  const id = String(fd.get("id"));
  const t = await prisma.financialTransaction.findFirst({ where: { id, weddingId: a.weddingId } });
  if (!t) return;
  await prisma.$transaction(async (tx) => {
    await tx.financialTransaction.delete({ where: { id } });
    await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "transaction.deleted", entityType: "transaction", entityId: id, label: t.title, meta: { amount: Number(t.amount) } });
  });
  refreshWorkspace();
}
