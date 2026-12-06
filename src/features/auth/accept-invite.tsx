"use client";

import { useActionState } from "react";
import { acceptInviteAction } from "@/server/actions/auth";
import { initialState } from "@/lib/action-result";
import { FormMessage, SubmitButton } from "@/components/ui/form-bits";

export function AcceptInvite({ token }: { token: string }) {
  const [state, action] = useActionState(acceptInviteAction, initialState);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Bergabung…">Gabung ke workspace ini</SubmitButton>
    </form>
  );
}
