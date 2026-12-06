import Link from "next/link";
import { auth } from "@/lib/auth";
import { findUsableInvitation } from "@/server/services/invitations";
import { RegisterForm } from "@/features/auth/register-form";
import { AcceptInvite } from "@/features/auth/accept-invite";
import { formatDateLong } from "@/lib/format";

export const metadata = { title: "Undangan workspace" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await findUsableInvitation(token);
  if ("error" in found) {
    return (
      <>
        <h1 className="font-display text-2xl">Undangan tidak bisa dipakai</h1>
        <p className="mt-2 text-sm text-muted">{found.error}</p>
        <Link href="/login" className="mt-4 inline-block text-sm font-medium text-accent underline underline-offset-4">
          Ke halaman masuk
        </Link>
      </>
    );
  }
  const inv = found.invitation;
  const session = await auth();
  return (
    <>
      <p className="text-sm text-muted">Kamu diundang ke workspace</p>
      <h1 className="font-display text-3xl leading-tight">{inv.wedding.title}</h1>
      <p className="num mt-1 mb-5 text-sm text-muted">{formatDateLong(inv.wedding.weddingDate)}</p>
      {session?.user ? (
        <>
          <p className="mb-4 text-sm">
            Masuk sebagai <strong>{session.user.email}</strong>.
          </p>
          <AcceptInvite token={token} />
        </>
      ) : (
        <>
          <RegisterForm inviteToken={token} invitedEmail={inv.email} />
          <p className="mt-4 text-center text-sm text-muted">
            Sudah punya akun dengan {inv.email}?{" "}
            <Link href={`/login?next=/invite/${token}`} className="font-medium text-accent underline underline-offset-4">
              Masuk dulu
            </Link>
          </p>
        </>
      )}
    </>
  );
}
