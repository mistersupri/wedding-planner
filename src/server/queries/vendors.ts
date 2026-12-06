import "server-only";
import { prisma } from "@/lib/prisma";
import { vendorBalance } from "@/lib/finance";
import { toTx } from "./index";

export async function getVendorsWithBalance(weddingId: string) {
  const vendors = await prisma.vendor.findMany({
    where: { weddingId },
    include: { transactions: { select: { type: true, status: true, amount: true } }, _count: { select: { documents: true } } },
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });
  return vendors.map((v) => ({ ...v, balance: vendorBalance(v.agreedPrice == null ? null : Number(v.agreedPrice), v.transactions.map(toTx)) }));
}
