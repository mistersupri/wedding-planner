"use server";

import { prisma } from "@/lib/prisma";
import { requireWeddingAccess } from "@/lib/access";
import { taskSchema, reminderSchema } from "@/lib/validations";
import { fromZod, formToObject, type ActionState } from "@/lib/action-result";
import { logActivity } from "@/lib/activity";
import { assertInWedding } from "@/server/services/ownership";
import { guarded, refreshWorkspace } from "./_shared";

export async function saveTaskAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const raw = formToObject(fd);
  const parsed = taskSchema.safeParse(raw);
  if (!parsed.success) return fromZod(parsed.error);
  const d = parsed.data;
  const id = raw.id;

  return guarded(async () => {
    const assigneeId = await assertInWedding(a.weddingId, "member", d.assigneeId);
    const data = {
      title: d.title,
      description: d.description ?? null,
      category: d.category,
      priority: d.priority,
      status: d.status,
      dueDate: d.dueDate,
      assigneeId,
    };
    await prisma.$transaction(async (tx) => {
      if (id) {
        await assertInWedding(a.weddingId, "task", id);
        const before = await tx.task.findUniqueOrThrow({ where: { id } });
        const completedAt = d.status === "COMPLETED" ? (before.completedAt ?? new Date()) : null;
        await tx.task.update({ where: { id }, data: { ...data, completedAt } });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "task.updated", entityType: "task", entityId: id, label: d.title });
      } else {
        const t = await tx.task.create({
          data: { ...data, weddingId: a.weddingId, creatorId: a.memberId, completedAt: d.status === "COMPLETED" ? new Date() : null },
        });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "task.created", entityType: "task", entityId: t.id, label: d.title });
      }
    });
    refreshWorkspace();
    return { ok: true, message: id ? "Tugas diperbarui." : "Tugas ditambahkan." };
  });
}

export async function toggleTaskAction(fd: FormData) {
  const a = await requireWeddingAccess();
  const id = String(fd.get("id"));
  const task = await prisma.task.findFirst({ where: { id, weddingId: a.weddingId } });
  if (!task) return;
  const done = task.status !== "COMPLETED";
  await prisma.$transaction(async (tx) => {
    await tx.task.update({
      where: { id },
      data: { status: done ? "COMPLETED" : "TODO", completedAt: done ? new Date() : null },
    });
    await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: done ? "task.completed" : "task.reopened", entityType: "task", entityId: id, label: task.title });
  });
  refreshWorkspace();
}

export async function deleteTaskAction(fd: FormData) {
  const a = await requireWeddingAccess();
  const id = String(fd.get("id"));
  const task = await prisma.task.findFirst({ where: { id, weddingId: a.weddingId } });
  if (!task) return;
  await prisma.$transaction(async (tx) => {
    await tx.task.delete({ where: { id } });
    await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "task.deleted", entityType: "task", entityId: id, label: task.title });
  });
  refreshWorkspace();
}

export async function createReminderAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const parsed = reminderSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fromZod(parsed.error);
  const d = parsed.data;
  return guarded(async () => {
    await assertInWedding(a.weddingId, "task", d.taskId);
    await assertInWedding(a.weddingId, "transaction", d.transactionId);
    await assertInWedding(a.weddingId, "schedule", d.scheduleId);
    await prisma.$transaction(async (tx) => {
      await tx.reminder.create({
        data: { weddingId: a.weddingId, recipientId: a.memberId, title: d.title, remindAt: d.remindAt, taskId: d.taskId, transactionId: d.transactionId, scheduleId: d.scheduleId },
      });
      await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "reminder.created", entityType: "reminder", label: d.title });
    });
    refreshWorkspace();
    return { ok: true, message: "Pengingat dipasang. Muncul di dashboard saat waktunya dekat." };
  });
}

export async function dismissReminderAction(fd: FormData) {
  const a = await requireWeddingAccess();
  await prisma.reminder.updateMany({
    where: { id: String(fd.get("id")), weddingId: a.weddingId, recipientId: a.memberId },
    data: { status: "DISMISSED" },
  });
  refreshWorkspace();
}
