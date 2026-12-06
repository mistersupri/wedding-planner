"use client";

import { ActionForm } from "@/components/ui/action-form";
import { useActionState, useState } from "react";
import { createInvitationAction, updateProfileAction, changePasswordAction } from "@/server/actions/wedding";
import { initialState, type ActionState } from "@/lib/action-result";
import { TextField } from "@/components/ui/field";
import { FormMessage, SubmitButton } from "@/components/ui/form-bits";
import { Button } from "@/components/ui/button";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action] = useActionState(updateProfileAction, initialState);
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      <TextField label="Nama" name="name" defaultValue={name} error={state.fieldErrors?.name} required />
      <TextField label="Email" name="email-display" defaultValue={email} readOnly hint="Email dipakai untuk masuk dan tidak bisa diubah." />
      <FormMessage state={state} />
      <SubmitButton className="self-start">Simpan profil</SubmitButton>
    </ActionForm>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, initialState);
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      <TextField label="Password lama" name="currentPassword" type="password" autoComplete="current-password" error={state.fieldErrors?.currentPassword} required />
      <TextField label="Password baru" name="newPassword" type="password" autoComplete="new-password" error={state.fieldErrors?.newPassword} hint="Minimal 10 karakter." required />
      <FormMessage state={state} />
      <SubmitButton className="self-start" variant="secondary">
        Ganti password
      </SubmitButton>
    </ActionForm>
  );
}

export function InviteForm({ coupleTitle }: { coupleTitle: string }) {
  const [state, action] = useActionState<ActionState & { link?: string }, FormData>(createInvitationAction, initialState);
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <ActionForm action={action} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <TextField label="Email pasangan" name="email" type="email" error={state.fieldErrors?.email} required className="sm:flex-1" />
        <SubmitButton pendingLabel="Membuat…">Buat tautan undangan</SubmitButton>
      </ActionForm>
      <FormMessage state={state} />
      {state.link ? (
        <div className="rounded-[var(--radius-control)] border border-line-strong bg-sunken p-3">
          <label htmlFor="invite-link" className="text-[13px] font-medium">
            Tautan undangan (berlaku 7 hari)
          </label>
          <input id="invite-link" readOnly value={state.link} onFocus={(e) => e.currentTarget.select()} className="mt-1.5 w-full min-h-11 rounded-[var(--radius-control)] border border-line bg-surface px-3 text-[13px]" />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                await navigator.clipboard.writeText(state.link!);
                setCopied(true);
              }}
            >
              {copied ? "Tersalin" : "Salin tautan"}
            </Button>
            <a
              className="inline-flex min-h-11 items-center rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-[13px] font-medium hover:bg-sunken sm:min-h-9"
              href={`https://wa.me/?text=${encodeURIComponent(`Ayo gabung ke workspace Wedora ${coupleTitle}: ${state.link}`)}`}
              target="_blank"
              rel="noopener"
            >
              Kirim lewat WhatsApp
            </a>
          </div>
        </div>
      ) : null}
    </div>
  );
}
