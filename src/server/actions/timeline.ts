"use server";

import { prisma } from "@/lib/prisma";
import { requireWeddingAccess } from "@/lib/access";
import { scheduleSchema } from "@/lib/validations";
import { fromZod, formToObject, type ActionState } from "@/lib/action-result";
import { logActivity } from "@/lib/activity";
import { assertInWedding } from "@/server/services/ownership";
import { guarded, refreshWorkspace } from "./_shared";

export async function saveScheduleAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const raw = formToObject(fd);
  const parsed = scheduleSchema.safeParse(raw);
  if (!parsed.success) return fromZod(parsed.error);
  const d = parsed.data;
  if (d.endAt && d.endAt < d.startAt) return { ok: false, fieldErrors: { endAt: ["Waktu selesai harus setelah waktu mulai."] } };
  const data = {
    title: d.title,
    description: d.description ?? null,
    type: d.type,
    startAt: d.startAt,
    endAt: d.endAt,
    location: d.location ?? null,
    picName: d.picName ?? null,
    picPhone: d.picPhone ?? null,
  };
  return guarded(async () => {
    await prisma.$transaction(async (tx) => {
      if (raw.id) {
        await assertInWedding(a.weddingId, "schedule", raw.id);
        await tx.eventSchedule.update({ where: { id: raw.id }, data });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "schedule.updated", entityType: "schedule", entityId: raw.id, label: d.title });
      } else {
        const s = await tx.eventSchedule.create({ data: { ...data, weddingId: a.weddingId } });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "schedule.created", entityType: "schedule", entityId: s.id, label: d.title });
      }
    });
    refreshWorkspace();
    return { ok: true, message: "Jadwal disimpan." };
  });
}

export async function toggleScheduleAction(fd: FormData) {
  const a = await requireWeddingAccess();
  const id = String(fd.get("id"));
  const s = await prisma.eventSchedule.findFirst({ where: { id, weddingId: a.weddingId } });
  if (!s) return;
  await prisma.eventSchedule.update({ where: { id }, data: { isCompleted: !s.isCompleted } });
  refreshWorkspace();
}

export async function deleteScheduleAction(fd: FormData) {
  const a = await requireWeddingAccess();
  const id = String(fd.get("id"));
  const s = await prisma.eventSchedule.findFirst({ where: { id, weddingId: a.weddingId } });
  if (!s) return;
  await prisma.$transaction(async (tx) => {
    await tx.eventSchedule.delete({ where: { id } });
    await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "schedule.deleted", entityType: "schedule", entityId: id, label: s.title });
  });
  refreshWorkspace();
}
