import { Archive, CalendarClock, FileText, Home, ListChecks, NotebookPen, Settings, Store, UserRound, Users, Wallet } from "lucide-react";

export const navItems = [
  { href: "/dashboard", label: "Ringkasan", icon: Home, primary: true },
  { href: "/checklist", label: "Checklist", icon: ListChecks, primary: true },
  { href: "/budget", label: "Anggaran", icon: Wallet, primary: true },
  { href: "/vendors", label: "Vendor", icon: Store, primary: true },
  { href: "/guests", label: "Daftar Tamu", icon: Users, primary: false },
  { href: "/committee", label: "Kepanitiaan", icon: UserRound, primary: false },
  { href: "/timeline", label: "Timeline & Rundown", icon: CalendarClock, primary: false },
  { href: "/documents", label: "Dokumen", icon: FileText, primary: false },
  { href: "/notes", label: "Catatan & Keputusan", icon: NotebookPen, primary: false },
  { href: "/rekap", label: "Rekap Pasca Acara", icon: Archive, primary: false },
  { href: "/settings", label: "Pengaturan", icon: Settings, primary: false },
] as const;
