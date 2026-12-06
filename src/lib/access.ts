import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Session user or redirect to /login. */
export const requireUser = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true },
  });
  if (!user) redirect("/login");
  return user;
});

/**
 * Every workspace read and mutation goes through here. weddingId, memberId and
 * role come from the server session, never from the browser (PRD 6.3).
 */
export const requireWeddingAccess = cache(async () => {
  const user = await requireUser();
  const membership = await prisma.weddingMember.findFirst({
    where: { userId: user.id, status: "ACTIVE" },
    include: { wedding: true },
  });
  if (!membership) redirect("/onboarding");
  return {
    user,
    userId: user.id,
    memberId: membership.id,
    role: membership.role,
    wedding: membership.wedding,
    weddingId: membership.weddingId,
  };
});

export type WeddingAccess = Awaited<ReturnType<typeof requireWeddingAccess>>;
