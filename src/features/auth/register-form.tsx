"use client";

import { ActionForm } from "@/components/ui/action-form";
import { useActionState } from "react";
import Link from "next/link";
import { registerAction } from "@/server/actions/auth";
import { initialState } from "@/lib/action-result";
import { TextField } from "@/components/ui/field";
import { FormMessage, SubmitButton } from "@/components/ui/form-bits";

export function RegisterForm({ inviteToken, invitedEmail }: { inviteToken?: string; invitedEmail?: string }) {
  const [state, action] = useActionState(registerAction, initialState);
  const fe = state.fieldErrors ?? {};
  return (
    <ActionForm action={action} className="flex flex-col gap-4" noValidate>
      {inviteToken ? <input type="hidden" name="inviteToken" value={inviteToken} /> : null}
      <TextField label="Nama" name="name" autoComplete="name" required error={fe.name} />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={invitedEmail}
        readOnly={!!invitedEmail}
        error={fe.email}
        hint={invitedEmail ? "Sesuai email undangan." : undefined}
      />
      <TextField label="Password" name="password" type="password" autoComplete="new-password" required error={fe.password} hint="Minimal 10 karakter." />
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Membuat akun…">{inviteToken ? "Buat akun dan gabung" : "Buat akun"}</SubmitButton>
      {!inviteToken ? (
        <p className="text-center text-sm text-muted">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-medium text-accent underline underline-offset-4">
            Masuk
          </Link>
        </p>
      ) : null}
    </ActionForm>
  );
}
