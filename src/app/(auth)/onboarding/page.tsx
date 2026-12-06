import { redirect } from "next/navigation";
import { requireUser } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { WeddingForm } from "@/features/auth/wedding-form";
import { createWeddingAction } from "@/server/actions/wedding";

export const metadata = { title: "Buat workspace" };

export default async function OnboardingPage() {
  const user = await requireUser();
  const member = await prisma.weddingMember.findFirst({ where: { userId: user.id, status: "ACTIVE" } });
  if (member) redirect("/dashboard");
  return (
    <>
      <h1 className="font-display text-2xl">Halo, {user.name.split(" ")[0]}</h1>
      <p className="mt-1 mb-5 text-sm text-muted">Isi data dasar pernikahan. Semua bisa diubah nanti di Pengaturan.</p>
      <WeddingForm action={createWeddingAction} submitLabel="Buat workspace" />
    </>
  );
}
