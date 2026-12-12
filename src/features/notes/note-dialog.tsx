"use client";

import { ActionForm } from "@/components/ui/action-form";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { FormActions, FormMessage, SubmitButton } from "@/components/ui/form-bits";
import { useActionModal } from "@/components/shared/use-action-modal";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { EditButton } from "@/components/shared/edit-button";
import { saveNoteAction, deleteNoteAction } from "@/server/actions/notes";
import { enumOptions, noteStatusLabel } from "@/lib/labels";

export type NoteValues = { id: string; title: string; content: string; status: string };

export function NoteDialog({ note }: { note?: NoteValues }) {
  const m = useActionModal(saveNoteAction);
  const fe = m.state.fieldErrors ?? {};
  return (
    <>
      {note ? (
        <EditButton onClick={m.show} label={note.title} />
      ) : (
        <Button onClick={m.show}>
          <Plus className="size-4" aria-hidden /> Tulis catatan
        </Button>
      )}
      <Modal open={m.open} onClose={m.close} title={note ? "Ubah catatan" : "Catatan baru"} wide>
        <ActionForm key={m.formKey} action={m.formAction} className="flex flex-col gap-4" noValidate>
          {note ? <input type="hidden" name="id" value={note.id} /> : null}
          <TextField label="Judul" name="title" defaultValue={note?.title} error={fe.title} required autoFocus />
          <SelectField
            label="Status"
            name="status"
            options={enumOptions(noteStatusLabel)}
            defaultValue={note?.status ?? "DRAFT"}
            hint="Draft: masih ide. Dibahas: sedang didiskusikan. Disepakati: keputusan bersama."
          />
          <TextAreaField label="Isi" name="content" defaultValue={note?.content} error={fe.content} rows={10} required />
          {note?.status === "APPROVED" ? <p className="text-[13px] text-warn">Ini keputusan yang sudah disepakati. Versi sebelumnya disimpan di riwayat aktivitas bila diubah.</p> : null}
          <FormMessage state={m.state} />
          <FormActions onCancel={m.close}>
            <SubmitButton>Simpan catatan</SubmitButton>
          </FormActions>
        </ActionForm>
        {note ? (
          <div className="mt-5 flex justify-end border-t border-line pt-4">
            <ConfirmAction action={deleteNoteAction} id={note.id} label="Hapus catatan" title="Hapus catatan ini?" body={<>“{note.title}” akan dihapus. Isinya tetap tercatat di riwayat aktivitas.</>} />
          </div>
        ) : null}
      </Modal>
    </>
  );
}
