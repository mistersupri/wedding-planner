"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser, requireWeddingAccess } from "@/lib/access";
import { weddingSchema, inviteSchema, profileSchema, passwordSchema } from "@/lib/validations";
import { fromZod, formToObject, type ActionState } from "@/lib/action-result";
import { logActivity } from "@/lib/activity";
import { defaultCategories } from "@/server/services/defaults";
import { MAX_ACTIVE_MEMBERS, newInviteToken } from "@/server/services/invitations";
import { guarded, refreshWorkspace } from "./_shared";
import argon2 from "argon2";
import { hashPassword } from "@/lib/auth";

export async function createWeddingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = weddingSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fromZod(parsed.error);
  const d = parsed.data;

  const already = await prisma.weddingMember.findFirst({ where: { userId: user.id, status: "ACTIVE" } });
  if (already) redirect("/dashboard");

  await prisma.$transaction(async (tx) => {
    const wedding = await tx.wedding.create({
      data: {
        title: `${d.partnerOne} & ${d.partnerTwo}`,
        partnerOne: d.partnerOne,
        partnerTwo: d.partnerTwo,
        weddingDate: d.weddingDate,
        venue: d.venue,
        venueAddress: d.venueAddress,
        totalBudget: d.totalBudget,
        description: d.description,
        categories: { create: defaultCategories.map((name) => ({ name })) },
      },
    });
    const member = await tx.weddingMember.create({ data: { weddingId: wedding.id, userId: user.id, role: "OWNER" } });
    await logActivity(tx, { weddingId: wedding.id, actorId: member.id, action: "wedding.created", entityType: "wedding", entityId: wedding.id, label: wedding.title });
  });
  redirect("/dashboard");
}

export async function updateWeddingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const parsed = weddingSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fromZod(parsed.error);
  const d = parsed.data;
  return guarded(async () => {
    await prisma.$transaction(async (tx) => {
      await tx.wedding.update({
        where: { id: a.weddingId },
        data: { ...d, title: `${d.partnerOne} & ${d.partnerTwo}` },
      });
      await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "wedding.updated", entityType: "wedding", entityId: a.weddingId });
    });
    refreshWorkspace();
    return { ok: true, message: "Pengaturan pernikahan disimpan." };
  });
}

export async function createInvitationAction(_: ActionState, fd: FormData): Promise<ActionState & { link?: string }> {
  const a = await requireWeddingAccess();
  if (a.role !== "OWNER") return { ok: false, message: "Hanya pemilik workspace yang bisa mengundang." };
  const parsed = inviteSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fromZod(parsed.error);

  const active = await prisma.weddingMember.count({ where: { weddingId: a.weddingId, status: "ACTIVE" } });
  if (active >= MAX_ACTIVE_MEMBERS) return { ok: false, message: "Workspace sudah berisi dua anggota." };
  if (parsed.data.email === a.user.email) return { ok: false, fieldErrors: { email: ["Ini email akunmu sendiri."] } };

  const { token, tokenHash } = newInviteToken();
  await prisma.$transaction(async (tx) => {
    // Only one open invitation at a time: older unused links stop working.
    await tx.weddingInvitation.deleteMany({ where: { weddingId: a.weddingId, acceptedAt: null } });
    await tx.weddingInvitation.create({
      data: {
        weddingId: a.weddingId,
        createdById: a.userId,
        email: parsed.data.email,
        tokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    await logActivity(tx, { weddingId: a.weddingId, actorId: a.memberId, action: "invitation.created", entityType: "invitation", label: parsed.data.email });
  });
  refreshWorkspace();
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return { ok: true, message: "Tautan undangan dibuat. Tautan hanya ditampilkan sekali.", link: `${base}/invite/${token}` };
}

export async function revokeInvitationAction(fd: FormData) {
  const a = await requireWeddingAccess();
  if (a.role !== "OWNER") return;
  await prisma.weddingInvitation.deleteMany({ where: { id: String(fd.get("id")), weddingId: a.weddingId, acceptedAt: null } });
  refreshWorkspace();
}

export async function removePartnerAction(fd: FormData) {
  const a = await requireWeddingAccess();
  if (a.role !== "OWNER") return;
  const id = String(fd.get("memberId"));
  if (id === a.memberId) return;
  await prisma.weddingMember.updateMany({ where: { id, weddingId: a.weddingId, role: "PARTNER" }, data: { status: "REMOVED" } });
  refreshWorkspace();
}

export async function updateProfileAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const parsed = profileSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fromZod(parsed.error);
  await prisma.user.update({ where: { id: a.userId }, data: { name: parsed.data.name } });
  refreshWorkspace();
  return { ok: true, message: "Profil disimpan." };
}

export async function changePasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const parsed = passwordSchema.safeParse(formToObject(fd));
  if (!parsed.success) return fromZod(parsed.error);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: a.userId } });
  if (!(await argon2.verify(user.passwordHash, parsed.data.currentPassword))) {
    return { ok: false, fieldErrors: { currentPassword: ["Password lama salah."] } };
  }
  await prisma.user.update({ where: { id: a.userId }, data: { passwordHash: await hashPassword(parsed.data.newPassword) } });
  return { ok: true, message: "Password diganti." };
}

export async function savePostWeddingNotesAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireWeddingAccess();
  const text = String(fd.get("postWeddingNotes") ?? "").slice(0, 20000);
  await prisma.wedding.update({ where: { id: a.weddingId }, data: { postWeddingNotes: text.trim() || null } });
  refreshWorkspace();
  return { ok: true, message: "Evaluasi disimpan." };
}
