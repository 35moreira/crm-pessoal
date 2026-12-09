"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, Search } from "lucide-react";
import type { ReactNode } from "react";
import { HydrationGate } from "./hydration-gate";

export const NAV = [
  { href: "/", label: "Início" },
  { href: "/escola", label: "Escola" },
  { href: "/financas", label: "Finanças" },
  { href: "/tarefas", label: "Tarefas" },
  { href: "/habitos", label: "Hábitos" },
  { href: "/goals", label: "Goals" },
  { href: "/calendario", label: "Calendário" },
  { href: "/notas", label: "Notas" },
  { href: "/definicoes", label: "Definições" },
] as const;

export function openPalette(mode: "search" | "create" = "search") {
  window.dispatchEvent(new CustomEvent("mc:palette", { detail: { mode } }));
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <div className="shell">
      <header className="top">
        <Link href="/" className="brand">
          <span className="mark" aria-hidden />
          Mission Control
        </Link>
        <nav className="tabs" aria-label="Secções">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="tab" aria-current={isActive(n.href) ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="actions">
          <button type="button" className="btn btn-ghost" onClick={() => openPalette("search")}>
            <Search className="size-4" strokeWidth={1.5} />
            Pesquisar<span className="kbd">⌘K</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={() => openPalette("create")}>
            <Plus className="size-4" strokeWidth={1.5} />
            Novo
          </button>
        </div>
      </header>
      <main>
        <HydrationGate>{children}</HydrationGate>
      </main>
    </div>
  );
}
