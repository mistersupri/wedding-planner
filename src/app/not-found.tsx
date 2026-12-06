import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <p className="font-display text-5xl text-accent">404</p>
      <h1 className="mt-2 font-display text-2xl">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-sm text-muted">Mungkin datanya sudah dihapus, atau tautannya salah ketik.</p>
      <ButtonLink href="/dashboard" className="mt-6 self-start">
        Kembali ke ringkasan
      </ButtonLink>
    </main>
  );
}
