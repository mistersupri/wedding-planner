"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { initialState, type ActionState } from "@/lib/action-result";

/** Open state + server action state; closes the modal and refreshes once the action succeeds. */
export function useActionModal(action: (s: ActionState, fd: FormData) => Promise<ActionState>) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [state, formAction] = useActionState<ActionState, FormData>(action, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state.ok) {
      setOpen(false);
      router.refresh();
    }
  }, [state, router]);

  return {
    open,
    show: () => {
      setFormKey((k) => k + 1);
      setOpen(true);
    },
    close: () => setOpen(false),
    state: open ? state : initialState,
    formAction,
    formKey,
  };
}
