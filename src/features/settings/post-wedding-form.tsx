"use client";

import { ActionForm } from "@/components/ui/action-form";
import { useActionState } from "react";
import { savePostWeddingNotesAction } from "@/server/actions/wedding";
import { initialState } from "@/lib/action-result";
import { TextAreaField } from "@/components/ui/field";
import { FormMessage, SubmitButton } from "@/components/ui/form-bits";
import { Button } from "@/components/ui/button";

export function PostWeddingForm({ value }: { value: string | null }) {
  const [state, action] = useActionState(savePostWeddingNotesAction, initialState);
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <TextAreaField
        label="Evaluasi"
        name="postWeddingNotes"
        defaultValue={value ?? ""}
        rows={8}
        hint="Apa yang berjalan baik, vendor yang direkomendasikan, dan pengeluaran yang ternyata tidak perlu."
      />
      <FormMessage state={state} />
      <SubmitButton className="self-start">Simpan evaluasi</SubmitButton>
    </ActionForm>
  );
}

export function PrintButton() {
  return (
    <Button variant="secondary" onClick={() => window.print()} className="no-print">
      Cetak laporan
    </Button>
  );
}
