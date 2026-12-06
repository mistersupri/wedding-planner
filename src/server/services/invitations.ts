import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export const MAX_ACTIVE_MEMBERS = 2;

export function newInviteToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function findUsableInvitation(token: string) {
  const inv = await prisma.weddingInvitation.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { wedding: { select: { id: true, title: true, weddingDate: true } } },
  });
  if (!inv) return { error: "Tautan undangan tidak dikenali. Minta tautan baru ke pasanganmu." } as const;
  if (inv.acceptedAt) return { error: "Undangan ini sudah dipakai." } as const;
  if (inv.expiresAt < new Date()) return { error: "Undangan sudah kedaluwarsa. Minta tautan baru ke pasanganmu." } as const;
  const active = await prisma.weddingMember.count({ where: { weddingId: inv.weddingId, status: "ACTIVE" } });
  if (active >= MAX_ACTIVE_MEMBERS) return { error: "Workspace ini sudah berisi dua anggota." } as const;
  return { invitation: inv } as const;
}

/** Joins the user to the invited wedding inside one transaction. */
export async function acceptInvitation(token: string, userId: string, userEmail: string) {
  const found = await findUsableInvitation(token);
  if ("error" in found) return { error: found.error };
  const inv = found.invitation;
  if (inv.email !== userEmail.toLowerCase()) {
    return { error: `Undangan ini untuk ${inv.email}. Masuk dengan email tersebut.` };
  }
  const existing = await prisma.weddingMember.findFirst({ where: { userId, status: "ACTIVE" } });
  if (existing && existing.weddingId !== inv.weddingId) {
    return { error: "Akunmu sudah tergabung di workspace lain." };
  }
  await prisma.$transaction(async (tx) => {
    const member = await tx.weddingMember.upsert({
      where: { weddingId_userId: { weddingId: inv.weddingId, userId } },
      update: { status: "ACTIVE", role: "PARTNER" },
      create: { weddingId: inv.weddingId, userId, role: "PARTNER" },
    });
    await tx.weddingInvitation.update({ where: { id: inv.id }, data: { acceptedAt: new Date() } });
    await tx.activityLog.create({
      data: { weddingId: inv.weddingId, actorId: member.id, action: "member.joined", entityType: "member", entityId: member.id, metadata: { label: null } },
    });
  });
  return { ok: true as const };
}
