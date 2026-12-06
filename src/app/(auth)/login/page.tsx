import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { LoginForm } from "@/features/auth/login-form";

export const metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const session = await auth();
  if (session?.user?.id) redirect("/dashboard");
  const { next } = await searchParams;
  return (
    <>
      <h1 className="mb-5 font-display text-2xl">Masuk</h1>
      <LoginForm next={next} />
    </>
  );
}
