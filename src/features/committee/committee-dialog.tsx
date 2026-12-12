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
import { saveCommitteeAction, deleteCommitteeAction } from "@/server/actions/people";
import type { SideKey } from "@/lib/labels";

export type CommitteeValues = { id: string; workType: string; workDescription: string | null; fullName: string; side: string; relation: string | null };

export function CommitteeDialog({ member, sides, workTypes }: { member?: CommitteeValues; sides: Record<SideKey, string>; workTypes: string[] }) {
  const m = useActionModal(saveCommitteeAction);
  const fe = m.state.fieldErrors ?? {};
  return (
    <>
      {member ? (
        <EditButton onClick={m.show} label={member.fullName} />
      ) : (
        <Button onClick={m.show}>
          <Plus className="size-4" aria-hidden /> Tambah panitia
        </Button>
      )}
      <Modal open={m.open} onClose={m.close} title={member ? "Ubah anggota panitia" : "Anggota panitia baru"} wide>
        <ActionForm key={m.formKey} action={m.formAction} className="grid gap-4 sm:grid-cols-2" noValidate>
          {member ? <input type="hidden" name="id" value={member.id} /> : null}
          <TextField label="Jenis pekerjaan" name="workType" defaultValue={member?.workType} error={fe.workType} required list="committee-work-types" placeholder="Penerima tamu, dokumentasi, konsumsi" autoFocus />
          <datalist id="committee-work-types">
            {workTypes.map((w) => (
              <option key={w} value={w} />
            ))}
          </datalist>
          <TextField label="Nama lengkap" name="fullName" defaultValue={member?.fullName} error={fe.fullName} required />
          <SelectField label="Pihak" name="side" options={Object.entries(sides).map(([value, label]) => ({ value, label }))} defaultValue={member?.side ?? "BOTH"} />
          <TextField label="Relasi" name="relation" defaultValue={member?.relation ?? ""} placeholder="Kakak kandung, sepupu, teman SMA" />
          <TextAreaField label="Deskripsi pekerjaan" name="workDescription" defaultValue={member?.workDescription ?? ""} rows={3} className="sm:col-span-2" />
          <div className="sm:col-span-2">
            <FormMessage state={m.state} />
            <FormActions onCancel={m.close}>
              <SubmitButton>{member ? "Simpan perubahan" : "Tambah panitia"}</SubmitButton>
            </FormActions>
          </div>
        </ActionForm>
        {member ? (
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-[13px] text-muted">Data yang dihapus tidak bisa dikembalikan.</p>
            <ConfirmAction action={deleteCommitteeAction} id={member.id} label="Hapus" title="Hapus anggota panitia ini?" body={<>“{member.fullName}” akan dihapus dari kepanitiaan.</>} />
          </div>
        ) : null}
      </Modal>
    </>
  );
}
