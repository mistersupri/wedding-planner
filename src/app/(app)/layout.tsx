import Link from "next/link";
import { LogOut } from "lucide-react";
import { requireWeddingAccess } from "@/lib/access";
import { SidebarNav, BottomNav } from "@/components/layout/nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { logoutAction } from "@/server/actions/auth";
import { formatDate, initials } from "@/lib/format";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { wedding, user } = await requireWeddingAccess();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="hidden border-r border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="px-5 pt-6 pb-5">
          {/* Wordmark set in the display face; no logo asset exists yet. */}
          <Link href="/dashboard" className="font-display text-[28px] leading-none font-semibold tracking-tight text-accent">
            Wedora
          </Link>
          <p className="mt-3 text-sm font-medium text-ink">{wedding.title}</p>
          <p className="num text-[13px] text-muted">{formatDate(wedding.weddingDate, "d MMMM yyyy")}</p>
        </div>
        <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3">
          <SidebarNav />
        </nav>
        <div className="border-t border-line p-3">
          <div className="flex items-center gap-3 px-2 py-1">
            <span aria-hidden className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft font-display text-base font-semibold text-accent">
              {initials(user.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-[12px] text-muted">{user.email}</p>
            </div>
          </div>
          <div className="mt-1 flex items-center gap-1">
            <ThemeToggle />
            <form action={logoutAction} className="flex-1">
              <button type="submit" className="flex min-h-11 w-full items-center gap-2 rounded-[var(--radius-control)] px-3 text-sm text-muted hover:bg-sunken hover:text-ink">
                <LogOut className="size-4" aria-hidden />
                Keluar
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-paper/95 px-4 py-2 backdrop-blur-sm lg:hidden">
          <Link href="/dashboard" className="font-display text-2xl font-semibold text-accent">
            Wedora
          </Link>
          <div className="flex items-center">
            <ThemeToggle />
            <form action={logoutAction}>
              <button type="submit" aria-label="Keluar" className="inline-flex size-11 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-sunken hover:text-ink">
                <LogOut className="size-[18px]" aria-hidden />
              </button>
            </form>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-16">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
