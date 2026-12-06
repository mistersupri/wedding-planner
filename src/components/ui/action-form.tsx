"use client";

import { createContext, useContext, useTransition, type FormHTMLAttributes } from "react";

const PendingContext = createContext(false);

export function useActionFormPending() {
  return useContext(PendingContext);
}

/**
 * Submits a server action without React 19's automatic form reset, so a
 * failed validation keeps what the user typed.
 */
export function ActionForm({ action, children, ...rest }: Omit<FormHTMLAttributes<HTMLFormElement>, "action" | "onSubmit"> & { action: (fd: FormData) => void }) {
  const [pending, start] = useTransition();
  return (
    <PendingContext.Provider value={pending}>
      <form
        {...rest}
        aria-busy={pending || undefined}
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          start(() => action(fd));
        }}
      >
        {children}
      </form>
    </PendingContext.Provider>
  );
}
