"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";
import { navItems } from "./nav-items";
import { Modal } from "@/components/ui/modal";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-0.5">
      {navItems.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-10 items-center gap-3 rounded-[var(--radius-control)] px-3 text-sm ${
                active ? "bg-accent-soft font-semibold text-accent" : "text-ink hover:bg-sunken"
              }`}
            >
              <Icon className="size-[18px] shrink-0" aria-hidden />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Phone layout: four primary destinations in a bottom bar, the rest behind "Menu". */
export function BottomNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const secondaryActive = navItems.some((i) => !i.primary && isActive(pathname, i.href));
  return (
    <>
      <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid grid-cols-5">
          {navItems
            .filter((i) => i.primary)
            .map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${active ? "font-semibold text-accent" : "text-muted"}`}
                  >
                    <Icon className="size-5" aria-hidden />
                    {label}
                  </Link>
                </li>
              );
            })}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              className={`flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] ${secondaryActive ? "font-semibold text-accent" : "text-muted"}`}
            >
              <Menu className="size-5" aria-hidden />
              Menu
            </button>
          </li>
        </ul>
      </nav>
      <Modal open={open} onClose={() => setOpen(false)} title="Menu">
        <div onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
          <SidebarNav />
        </div>
      </Modal>
    </>
  );
}
