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
import { saveScheduleAction, deleteScheduleAction } from "@/server/actions/timeline";
import { enumOptions, scheduleTypeLabel } from "@/lib/labels";
import { toDateTimeInput } from "@/lib/format";

export type ScheduleValues = {
  id: string;
  title: string;
  description: string | null;
  type: "PREPARATION" | "WEDDING_DAY";
  startAt: string;
  endAt: string | null;
  location: string | null;
  picName: string | null;
  picPhone: string | null;
};

export function ScheduleDialog({ item, defaultType = "PREPARATION", defaultStart }: { item?: ScheduleValues; defaultType?: ScheduleValues["type"]; defaultStart?: string }) {
  const m = useActionModal(saveScheduleAction);
  const fe = m.state.fieldErrors ?? {};
  return (
    <>
      {item ? (
        <div className="flex items-start justify-between gap-2">
          <button type="button" onClick={m.show} className="text-left text-sm font-medium hover:text-accent hover:underline underline-offset-4">
            {item.title}
          </button>
          <EditButton onClick={m.show} label={item.title} />
        </div>
      ) : (
        <Button onClick={m.show}>
          <Plus className="size-4" aria-hidden /> {defaultType === "WEDDING_DAY" ? "Tambah agenda" : "Tambah jadwal"}
        </Button>
      )}
      <Modal open={m.open} onClose={m.close} title={item ? "Ubah jadwal" : defaultType === "WEDDING_DAY" ? "Agenda hari H" : "Jadwal persiapan"} wide>
        <ActionForm key={m.formKey} action={m.formAction} className="grid gap-4 sm:grid-cols-2" noValidate>
          {item ? <input type="hidden" name="id" value={item.id} /> : null}
          <TextField label="Judul" name="title" defaultValue={item?.title} error={fe.title} required className="sm:col-span-2" autoFocus />
          <TextField label="Mulai" name="startAt" type="datetime-local" defaultValue={toDateTimeInput(item?.startAt ?? defaultStart)} error={fe.startAt} required />
          <TextField label="Selesai" name="endAt" type="datetime-local" defaultValue={toDateTimeInput(item?.endAt)} error={fe.endAt} />
          <SelectField label="Jenis" name="type" options={enumOptions(scheduleTypeLabel)} defaultValue={item?.type ?? defaultType} />
          <TextField label="Lokasi" name="location" defaultValue={item?.location ?? ""} />
          <TextField label="PIC" name="picName" defaultValue={item?.picName ?? ""} />
          <TextField label="No. HP PIC" name="picPhone" type="tel" defaultValue={item?.picPhone ?? ""} />
          <TextAreaField label="Keterangan" name="description" defaultValue={item?.description ?? ""} rows={2} className="sm:col-span-2" />
          <div className="sm:col-span-2">
            <FormMessage state={m.state} />
            <FormActions onCancel={m.close}>
              <SubmitButton>Simpan jadwal</SubmitButton>
            </FormActions>
          </div>
        </ActionForm>
        {item ? (
          <div className="mt-5 flex justify-end border-t border-line pt-4">
            <ConfirmAction action={deleteScheduleAction} id={item.id} label="Hapus jadwal" title="Hapus jadwal ini?" body={<>“{item.title}” akan dihapus.</>} />
          </div>
        ) : null}
      </Modal>
    </>
  );
}
