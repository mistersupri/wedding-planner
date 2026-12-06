"use client";

import { ActionForm } from "@/components/ui/action-form";
import { useActionState } from "react";
import { initialState, type ActionState } from "@/lib/action-result";
import { MoneyField, TextAreaField, TextField } from "@/components/ui/field";
import { FormMessage, SubmitButton } from "@/components/ui/form-bits";
import { toDateInput } from "@/lib/format";

export type WeddingFormValues = {
  partnerOne?: string | null;
  partnerTwo?: string | null;
  weddingDate?: string | null;
  venue?: string | null;
  venueAddress?: string | null;
  totalBudget?: number | null;
  description?: string | null;
};

export function WeddingForm({
  action,
  values = {},
  submitLabel,
}: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  values?: WeddingFormValues;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const fe = state.fieldErrors ?? {};
  return (
    <ActionForm action={formAction} className="grid gap-4 sm:grid-cols-2" noValidate>
      <TextField label="Nama calon pengantin pria" name="partnerOne" defaultValue={values.partnerOne ?? ""} required error={fe.partnerOne} />
      <TextField label="Nama calon pengantin wanita" name="partnerTwo" defaultValue={values.partnerTwo ?? ""} required error={fe.partnerTwo} />
      <TextField label="Tanggal pernikahan" name="weddingDate" type="date" defaultValue={toDateInput(values.weddingDate)} required error={fe.weddingDate} />
      <MoneyField
        label="Total anggaran"
        name="totalBudget"
        defaultValue={values.totalBudget != null ? values.totalBudget.toLocaleString("id-ID") : ""}
        error={fe.totalBudget}
        hint="Boleh dikosongkan dulu."
      />
      <TextField label="Venue" name="venue" defaultValue={values.venue ?? ""} error={fe.venue} className="sm:col-span-2" />
      <TextField label="Alamat venue" name="venueAddress" defaultValue={values.venueAddress ?? ""} error={fe.venueAddress} className="sm:col-span-2" />
      <TextAreaField label="Catatan singkat" name="description" defaultValue={values.description ?? ""} error={fe.description} className="sm:col-span-2" rows={3} />
      <div className="flex flex-col gap-3 sm:col-span-2">
        <FormMessage state={state} />
        <SubmitButton className="sm:self-end">{submitLabel}</SubmitButton>
      </div>
    </ActionForm>
  );
}
