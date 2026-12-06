"use server";

import { prisma } from "@/lib/prisma";
import { requireWeddingAccess } from "@/lib/access";
import { noteSchema } from "@/lib/validations";
import { fromZod, formToObject, type ActionState } from "@/lib/action-result";
import { logActivity } from "@/lib/activity";
import { guarded, refreshWorkspace } from "./_shared";

export async function saveNoteAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const raw = formToObject(fd);
  const parsed = noteSchema.safeParse(raw);
  if (!parsed.success) return fromZod(parsed.error);
  const d = parsed.data;
  return guarded(async () => {
    await prisma.$transaction(async (tx) => {
      if (raw.id) {
        const before = await tx.note.findFirst({ where: { id: raw.id, weddingId: a.weddingId } });
        if (!before) throw new Error("note not found");
        await tx.note.update({ where: { id: raw.id }, data: d });
        // PRD 7.6: an approved decision is never changed silently. The previous
        // text goes into the activity log so it can be read back later.
        const action = d.status === "APPROVED" && before.status !== "APPROVED" ? "note.approved" : "note.updated";
        await logActivity(tx, {
          weddingId: a.weddingId,
          actorId: a.memberId,
          action,
          entityType: "note",
          entityId: raw.id,
          label: d.title,
          meta: before.status === "APPROVED" ? { previous: { title: before.title, content: before.content, status: before.status } } : undefined,
        });
      } else {
        const n = await tx.note.create({ data: { ...d, weddingId: a.weddingId, authorId: a.memberId } });
        await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "note.created", entityType: "note", entityId: n.id, label: d.title });
      }
    });
    refreshWorkspace();
    return { ok: true, message: "Catatan disimpan." };
  });
}

export async function deleteNoteAction(fd: FormData) {
  const a = await requireWeddingAccess();
  const id = String(fd.get("id"));
  const n = await prisma.note.findFirst({ where: { id, weddingId: a.weddingId } });
  if (!n) return;
  await prisma.$transaction(async (tx) => {
    await tx.note.delete({ where: { id } });
    await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "note.deleted", entityType: "note", entityId: id, label: n.title, meta: { previous: { title: n.title, content: n.content, status: n.status } } });
  });
  refreshWorkspace();
}
