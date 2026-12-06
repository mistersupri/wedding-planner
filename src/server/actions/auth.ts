"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut, hashPassword, auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations";
import { fromZod, formToObject, type ActionState } from "@/lib/action-result";
import { acceptInvitation, findUsableInvitation } from "@/server/services/invitations";

function safeNext(next: string | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const data = formToObject(fd);
  try {
    await signIn("credentials", { email: data.email ?? "", password: data.password ?? "", redirectTo: safeNext(data.next) });
  } catch (e) {
    if (e instanceof AuthError) {
      if ((e as AuthError & { code?: string }).code === "rate_limited") {
        return { ok: false, message: "Terlalu banyak percobaan. Coba lagi 15 menit lagi." };
      }
      return { ok: false, message: "Email atau password salah." };
    }
    throw e;
  }
  return { ok: true };
}

export async function registerAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const raw = formToObject(fd);
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return fromZod(parsed.error);
  const { name, email, password } = parsed.data;
  const token = raw.inviteToken;

  if (token) {
    const found = await findUsableInvitation(token);
    if ("error" in found) return { ok: false, message: found.error };
    if (found.invitation.email !== email) {
      return { ok: false, fieldErrors: { email: [`Undangan ini untuk ${found.invitation.email}`] } };
    }
  }

  const exists = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) return { ok: false, fieldErrors: { email: ["Email ini sudah terdaftar. Silakan masuk."] } };

  const user = await prisma.user.create({ data: { name, email, passwordHash: await hashPassword(password) } });

  if (token) {
    const res = await acceptInvitation(token, user.id, user.email);
    if ("error" in res) return { ok: false, message: res.error };
  }

  try {
    await signIn("credentials", { email, password, redirectTo: token ? "/dashboard" : "/onboarding" });
  } catch (e) {
    if (e instanceof AuthError) return { ok: false, message: "Akun dibuat, tetapi gagal masuk otomatis. Silakan masuk manual." };
    throw e;
  }
  return { ok: true };
}

export async function acceptInviteAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const token = String(fd.get("token") ?? "");
  const res = await acceptInvitation(token, session.user.id, session.user.email);
  if ("error" in res) return { ok: false, message: res.error };
  redirect("/dashboard");
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}
