"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Plus, Search, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CommandPalette } from "./command-palette";
import { HydrationGate } from "./hydration-gate";

export const NAV = [
  { href: "/", label: "Início" },
  { href: "/escola", label: "ISTEC" },
  { href: "/ossis", label: "OSSIS" },
  { href: "/financas", label: "Finanças" },
  { href: "/tarefas", label: "Tarefas" },
  { href: "/habitos", label: "Hábitos" },
  { href: "/goals", label: "Goals" },
  { href: "/calendario", label: "Calendário" },
  { href: "/notas", label: "Notas" },
  { href: "/definicoes", label: "Definições" },
] as const;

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
          {/* no telemóvel as secções vivem num menu, em vez de uma pílula cortada */}
          <Sheet open={menu} onOpenChange={setMenu}>
            <SheetTrigger render={<button type="button" className="icon-btn menu-btn" aria-label="Secções" />}>
              <Menu className="size-4" strokeWidth={1.5} />
            </SheetTrigger>
            <SheetContent side="bottom" className="nav-sheet">
              <SheetTitle className="nav-sheet-title">Ir para</SheetTitle>
              <nav aria-label="Secções" className="nav-sheet-list">
                {NAV.map((n) => (
                  <Link key={n.href} href={n.href} className="nav-sheet-item" aria-current={isActive(n.href) ? "page" : undefined} onClick={() => setMenu(false)}>
                    {n.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <main>
        <HydrationGate>
          {children}
          <CommandPalette />
        </HydrationGate>
      </main>
    </div>
  );
}
