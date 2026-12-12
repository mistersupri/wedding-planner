"use client";

import { Plus } from "lucide-react";
import { ActionForm } from "@/components/ui/action-form";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { FormActions, FormMessage, SubmitButton } from "@/components/ui/form-bits";
import { useActionModal } from "@/components/shared/use-action-modal";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { EditButton } from "@/components/shared/edit-button";
import { saveGuestAction, deleteGuestAction } from "@/server/actions/people";
import { enumOptions, rsvpLabel, type SideKey } from "@/lib/labels";

export type GuestValues = { id: string; name: string; side: string; relation: string | null; phone: string | null; pax: number; rsvp: string; notes: string | null };

export function GuestDialog({ guest, sides }: { guest?: GuestValues; sides: Record<SideKey, string> }) {
  const m = useActionModal(saveGuestAction);
  const fe = m.state.fieldErrors ?? {};
  return (
    <>
      {guest ? (
        <EditButton onClick={m.show} label={guest.name} />
      ) : (
        <Button onClick={m.show}>
          <Plus className="size-4" aria-hidden /> Tambah tamu
        </Button>
      )}
      <Modal open={m.open} onClose={m.close} title={guest ? "Ubah tamu" : "Tamu baru"} wide>
        <ActionForm key={m.formKey} action={m.formAction} className="grid gap-4 sm:grid-cols-2" noValidate>
          {guest ? <input type="hidden" name="id" value={guest.id} /> : null}
          <TextField label="Nama" name="name" defaultValue={guest?.name} error={fe.name} required className="sm:col-span-2" autoFocus />
          <SelectField label="Pihak" name="side" options={Object.entries(sides).map(([value, label]) => ({ value, label }))} defaultValue={guest?.side ?? "BOTH"} />
          <TextField label="Relasi" name="relation" defaultValue={guest?.relation ?? ""} placeholder="Keluarga, teman kantor, tetangga" />
          <TextField label="No. HP" name="phone" type="tel" defaultValue={guest?.phone ?? ""} />
          <TextField label="Jumlah orang" name="pax" inputMode="numeric" defaultValue={String(guest?.pax ?? 1)} error={fe.pax} hint="Termasuk pendamping dan anak." />
          <SelectField label="RSVP" name="rsvp" options={enumOptions(rsvpLabel)} defaultValue={guest?.rsvp ?? "PENDING"} />
          <TextAreaField label="Catatan" name="notes" defaultValue={guest?.notes ?? ""} rows={2} className="sm:col-span-2" />
          <div className="sm:col-span-2">
            <FormMessage state={m.state} />
            <FormActions onCancel={m.close}>
              <SubmitButton>{guest ? "Simpan perubahan" : "Tambah tamu"}</SubmitButton>
            </FormActions>
          </div>
        </ActionForm>
        {guest ? (
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-[13px] text-muted">Tamu yang dihapus tidak bisa dikembalikan.</p>
            <ConfirmAction action={deleteGuestAction} id={guest.id} label="Hapus" title="Hapus tamu ini?" body={<>“{guest.name}” akan dihapus dari daftar tamu.</>} />
          </div>
        ) : null}
      </Modal>
    </>
  );
}
