import "server-only";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Route-handler variant of requireWeddingAccess: returns null instead of redirecting. */
export async function membershipForRequest() {
  const session = await auth();
  if (!session?.user?.id) return null;
  return prisma.weddingMember.findFirst({ where: { userId: session.user.id, status: "ACTIVE" } });
}
