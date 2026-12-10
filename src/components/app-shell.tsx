"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  CalendarDays,
  GraduationCap,
  House,
  LayoutGrid,
  ListChecks,
  Moon,
  NotebookPen,
  Plus,
  Repeat,
  Search,
  Settings,
  Sun,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useState, type ReactNode } from "react";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CommandPalette } from "./command-palette";
import { HydrationGate } from "./hydration-gate";
import { AuthGate } from "@/features/auth/auth-gate";

export const NAV = [
  { href: "/", label: "Início", icon: House },
  { href: "/ossis", label: "OSSIS", icon: Briefcase },
  { href: "/calendario", label: "Calendário", icon: CalendarDays },
  { href: "/financas", label: "Finanças", icon: Wallet },
  { href: "/habitos", label: "Hábitos", icon: Repeat },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/tarefas", label: "Tarefas", icon: ListChecks },
  { href: "/notas", label: "Notas", icon: NotebookPen },
  { href: "/escola", label: "ISTEC", icon: GraduationCap },
  { href: "/definicoes", label: "Definições", icon: Settings },
] as const;

type NavHref = (typeof NAV)[number]["href"];
const byHref = (href: NavHref) => NAV.find((n) => n.href === href)!;

// menu "Ir para" no telemóvel: secções agrupadas por tema; Definições fica à parte, no fim
const SHEET_GROUPS: { label: string; items: NavHref[] }[] = [
  { label: "Dia a dia", items: ["/", "/tarefas", "/calendario", "/notas"] },
  { label: "Vida", items: ["/financas", "/habitos", "/goals"] },
  { label: "Trabalho e estudo", items: ["/ossis", "/escola"] },
];

// barra de baixo no telemóvel: as 4 primeiras secções; o resto no botão redondo
const DOCK: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Início", icon: House },
  { href: "/ossis", label: "OSSIS", icon: Briefcase },
  { href: "/calendario", label: "Calendário", icon: CalendarDays },
  { href: "/financas", label: "Finanças", icon: Wallet },
];

export function openPalette() {
  window.dispatchEvent(new Event("mc:palette"));
}

function ThemeButton() {
  const { resolvedTheme, setTheme } = useTheme();
  // rótulo fixo: o tema só se conhece no browser e o HTML do servidor tem de bater certo
  return (
    <button type="button" className="icon-btn theme-btn" aria-label="Mudar tema" title="Mudar tema" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
      {/* os dois ícones no HTML: o tema só se sabe no browser, o CSS mostra o certo sem saltar */}
      <Moon className="size-4 only-light" strokeWidth={1.5} />
      <Sun className="size-4 only-dark" strokeWidth={1.5} />
    </button>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <div className="shell">
      <header className="top">
        <Link href="/" className="brand">
          <span className="mark" aria-hidden />
          35Moreira
        </Link>
        <nav className="tabs" aria-label="Secções">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="tab" aria-current={isActive(n.href) ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="actions">
          <ThemeButton />
          <button type="button" className="btn btn-ghost" aria-label="Pesquisar" onClick={() => openPalette()}>
            <Search className="size-4" strokeWidth={1.5} />
            <span className="hide-sm">Pesquisar</span><span className="kbd hide-sm">⌘K</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={() => openPalette()}>
            <Plus className="size-4" strokeWidth={1.5} />
            Novo
          </button>
        </div>
      </header>
      {/* no telemóvel: barra flutuante em baixo, com o resto das secções no botão redondo */}
      <div className="dock">
        <nav className="dock-bar" aria-label="Secções principais">
          {DOCK.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="dock-tab" aria-current={isActive(href) ? "page" : undefined}>
              <Icon className="size-[22px]" strokeWidth={1.75} />
              {label}
            </Link>
          ))}
        </nav>
          <Sheet open={menu} onOpenChange={setMenu}>
            <SheetTrigger
              render={<button type="button" className="dock-more" aria-label="Mais secções" data-on={DOCK.some((d) => isActive(d.href)) ? undefined : ""} />}
            >
              <LayoutGrid className="size-[22px]" strokeWidth={1.75} />
            </SheetTrigger>
            <SheetContent side="bottom" className="nav-sheet">
              <SheetTitle className="nav-sheet-title">Ir para</SheetTitle>
              <nav aria-label="Secções" className="nav-sheet-nav">
                {SHEET_GROUPS.map((g) => (
                  <section key={g.label} className="nav-sheet-group" aria-label={g.label}>
                    <h3 className="nav-sheet-label">{g.label}</h3>
                    <div className="nav-sheet-list">
                      {g.items.map((href) => {
                        const { label, icon: Icon } = byHref(href);
                        return (
                          <Link key={href} href={href} className="nav-sheet-item" aria-current={isActive(href) ? "page" : undefined} onClick={() => setMenu(false)}>
                            <Icon className="size-[18px]" strokeWidth={1.5} aria-hidden />
                            {label}
                          </Link>
                        );
                      })}
                    </div>
                  </section>
                ))}
                <Separator className="nav-sheet-sep" />
                <Link href="/definicoes" className="nav-sheet-item" aria-current={isActive("/definicoes") ? "page" : undefined} onClick={() => setMenu(false)}>
                  <Settings className="size-[18px]" strokeWidth={1.5} aria-hidden />
                  Definições
                </Link>
              </nav>
            </SheetContent>
          </Sheet>
      </div>
      <main>
        <AuthGate>
          <HydrationGate>
            {children}
            <CommandPalette />
          </HydrationGate>
        </AuthGate>
      </main>
    </div>
  );
}
