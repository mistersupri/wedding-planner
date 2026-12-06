import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { RegisterForm } from "@/features/auth/register-form";

export const metadata = { title: "Daftar" };

export default async function RegisterPage() {
  const session = await auth();
  if (session?.user?.id) redirect("/dashboard");
  return (
    <>
      <h1 className="font-display text-2xl">Buat akun</h1>
      <p className="mt-1 mb-5 text-sm text-muted">
        Akun pertama membuat workspace pernikahan. Pasanganmu bergabung lewat tautan undangan dari halaman Pengaturan.
      </p>
      <RegisterForm />
    </>
  );
}
