"use client";

import { useEffect, type ReactNode } from "react";
import { appStore, useApp } from "@/store";

export function HydrationGate({ children }: { children: ReactNode }) {
  const ready = useApp((s) => s.hasHydrated);
  useEffect(() => {
    if (!appStore.getState().hasHydrated) void appStore.persist.rehydrate();
  }, []);
  if (!ready) return <div className="head" style={{ color: "var(--ink-3)" }}>A carregar…</div>;
  return <>{children}</>;
}
