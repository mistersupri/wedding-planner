import { requireWeddingAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { getMembers } from "@/server/queries";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { WeddingForm } from "@/features/auth/wedding-form";
import { ProfileForm, PasswordForm, InviteForm } from "@/features/settings/forms";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { updateWeddingAction, removePartnerAction, revokeInvitationAction } from "@/server/actions/wedding";
import { roleLabel } from "@/lib/labels";
import { formatDate, initials } from "@/lib/format";
import { MAX_ACTIVE_MEMBERS } from "@/server/services/invitations";

export const metadata = { title: "Pengaturan" };

export default async function SettingsPage() {
  const { wedding, weddingId, user, role, memberId } = await requireWeddingAccess();
  const [members, openInvite] = await Promise.all([
    getMembers(weddingId),
    prisma.weddingInvitation.findFirst({ where: { weddingId, acceptedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } }),
  ]);
  const canInvite = role === "OWNER" && members.length < MAX_ACTIVE_MEMBERS;

  return (
    <>
      <PageHeader title="Pengaturan" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Pernikahan" sub="Dipakai untuk hitung mundur, rundown, dan ringkasan anggaran." />
            <div className="p-4 sm:p-5">
              <WeddingForm
                action={updateWeddingAction}
                submitLabel="Simpan pengaturan"
                values={{
                  partnerOne: wedding.partnerOne,
                  partnerTwo: wedding.partnerTwo,
                  weddingDate: wedding.weddingDate.toISOString(),
                  venue: wedding.venue,
                  venueAddress: wedding.venueAddress,
                  totalBudget: wedding.totalBudget == null ? null : Number(wedding.totalBudget),
                  description: wedding.description,
                }}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Anggota workspace" sub={`Maksimal ${MAX_ACTIVE_MEMBERS} orang: kalian berdua.`} />
            <ul className="divide-y divide-line">
              {members.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft font-display text-lg font-semibold text-accent">
                    {initials(m.user.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {m.user.name} {m.id === memberId ? <span className="text-muted">(kamu)</span> : null}
                    </p>
                    <p className="truncate text-[13px] text-muted">{m.user.email}</p>
                  </div>
                  <Tag tone={m.role === "OWNER" ? "accent" : "neutral"}>{roleLabel[m.role]}</Tag>
                  {role === "OWNER" && m.role === "PARTNER" ? (
                    <ConfirmAction action={removePartnerAction} fieldName="memberId" id={m.id} label="Keluarkan" title={`Keluarkan ${m.user.name}?`} body="Akses ke workspace dicabut. Data yang dibuat tetap tersimpan." confirmLabel="Keluarkan" />
                  ) : null}
                </li>
              ))}
            </ul>
            {canInvite ? (
              <div className="border-t border-line p-4 sm:p-5">
                <h3 className="mb-1 text-sm font-semibold">Undang pasangan</h3>
                <p className="mb-4 text-[13px] text-muted">Tautan dibuat sekali pakai. Pasanganmu mendaftar dengan email yang sama dengan undangan.</p>
                {openInvite ? (
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-line bg-sunken px-3 py-2 text-[13px]">
                    <span>
                      Undangan aktif untuk <strong>{openInvite.email}</strong>, berlaku sampai <span className="num">{formatDate(openInvite.expiresAt)}</span>.
                    </span>
                    <form action={revokeInvitationAction}>
                      <input type="hidden" name="id" value={openInvite.id} />
                      <button type="submit" className="min-h-11 px-1 font-medium text-danger underline underline-offset-4 sm:min-h-0">
                        Batalkan
                      </button>
                    </form>
                  </div>
                ) : null}
                <InviteForm coupleTitle={wedding.title} />
              </div>
            ) : null}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Profil" />
            <div className="p-4 sm:p-5">
              <ProfileForm name={user.name} email={user.email} />
            </div>
          </Card>
          <Card>
            <CardHeader title="Keamanan" />
            <div className="p-4 sm:p-5">
              <PasswordForm />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
