"use server";

import { prisma } from "@/lib/prisma";
import { requireWeddingAccess } from "@/lib/access";
import { guestSchema, committeeSchema } from "@/lib/validations";
import { fromZod, formToObject, type ActionState } from "@/lib/action-result";
import { logActivity } from "@/lib/activity";
import { assertInWedding } from "@/server/services/ownership";
import { guarded, refreshWorkspace } from "./_shared";

export async function saveGuestAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const raw = formToObject(fd);
  const parsed = guestSchema.safeParse(raw);
  if (!parsed.success) return fromZod(parsed.error);
  const d = parsed.data;
  const data = { name: d.name, side: d.side, relation: d.relation ?? null, phone: d.phone ?? null, pax: d.pax, rsvp: d.rsvp, notes: d.notes ?? null };
  return guarded(async () => {
    await prisma.$transaction(async (tx) => {
      if (raw.id) {
        await assertInWedding(a.weddingId, "guest", raw.id);
        await tx.guest.update({ where: { id: raw.id }, data });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "guest.updated", entityType: "guest", entityId: raw.id, label: d.name });
      } else {
        const g = await tx.guest.create({ data: { ...data, weddingId: a.weddingId } });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "guest.created", entityType: "guest", entityId: g.id, label: d.name });
      }
    });
    refreshWorkspace();
    return { ok: true, message: "Tamu disimpan." };
  });
}

export async function deleteGuestAction(fd: FormData) {
  const a = await requireWeddingAccess();
  const id = String(fd.get("id"));
  const g = await prisma.guest.findFirst({ where: { id, weddingId: a.weddingId } });
  if (!g) return;
  await prisma.$transaction(async (tx) => {
    await tx.guest.delete({ where: { id } });
    await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "guest.deleted", entityType: "guest", entityId: id, label: g.name });
  });
  refreshWorkspace();
}

export async function saveCommitteeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const raw = formToObject(fd);
  const parsed = committeeSchema.safeParse(raw);
  if (!parsed.success) return fromZod(parsed.error);
  const d = parsed.data;
  const data = { workType: d.workType, workDescription: d.workDescription ?? null, fullName: d.fullName, side: d.side, relation: d.relation ?? null };
  return guarded(async () => {
    await prisma.$transaction(async (tx) => {
      if (raw.id) {
        await assertInWedding(a.weddingId, "committee", raw.id);
        await tx.committeeMember.update({ where: { id: raw.id }, data });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "committee.updated", entityType: "committee", entityId: raw.id, label: d.fullName });
      } else {
        const c = await tx.committeeMember.create({ data: { ...data, weddingId: a.weddingId } });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "committee.created", entityType: "committee", entityId: c.id, label: d.fullName });
      }
    });
    refreshWorkspace();
    return { ok: true, message: "Anggota kepanitiaan disimpan." };
  });
}

export async function deleteCommitteeAction(fd: FormData) {
  const a = await requireWeddingAccess();
  const id = String(fd.get("id"));
  const c = await prisma.committeeMember.findFirst({ where: { id, weddingId: a.weddingId } });
  if (!c) return;
  await prisma.$transaction(async (tx) => {
    await tx.committeeMember.delete({ where: { id } });
    await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "committee.deleted", entityType: "committee", entityId: id, label: c.fullName });
  });
  refreshWorkspace();
}
