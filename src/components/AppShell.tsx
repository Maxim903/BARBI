"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenCheck, CalendarDays, Database, LayoutDashboard, PlayCircle, Scale } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/practice", label: "S'entraîner", icon: PlayCircle },
  { href: "/history", label: "Historique", icon: BookOpenCheck },
  { href: "/bank", label: "Banque de QCM", icon: Database },
  { href: "/plan", label: "Plan d'étude", icon: CalendarDays },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // The exam room is distraction-free: no global navigation.
  if (pathname.startsWith("/exam/")) return <>{children}</>;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 bg-navy text-white shadow">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-royal">
              <Scale className="h-4 w-4" aria-hidden />
            </span>
            <span className="text-lg">
              MySQE <span className="font-serif font-normal text-blue-200">Prep</span>
            </span>
          </Link>
          <nav className="flex flex-1 items-center gap-1 overflow-x-auto" aria-label="Navigation principale">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition",
                    active ? "bg-white/15 text-white" : "text-slate-300 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  <span className="hidden md:inline">{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        MySQE Prep · Outil d&apos;étude personnel, non affilié à la SRA ni à BARBRI. Votre progression reste dans ce navigateur.
      </footer>
    </div>
  );
}
