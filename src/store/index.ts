"use client";

import { useStore } from "zustand";
import { createAppStore, STORE_KEY, type AppState } from "./app-store";
import { idbStorage } from "./storage";
import { supabaseRemote, syncedStorage } from "./sync";

// vários separadores: quem grava avisa, os outros voltam a ler
const channel = typeof window !== "undefined" && "BroadcastChannel" in window ? new BroadcastChannel(STORE_KEY) : null;

export const appStore = createAppStore(syncedStorage(idbStorage, supabaseRemote), () => channel?.postMessage("changed"));

if (channel) channel.onmessage = () => void appStore.persist.rehydrate();

// ao voltar à app (outro separador, telemóvel desbloqueado) vai buscar o que mudou noutro aparelho
if (typeof document !== "undefined")
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && appStore.getState().hasHydrated) void appStore.persist.rehydrate();
  });

export function useApp<T>(selector: (s: AppState) => T): T {
  return useStore(appStore, selector);
}

export const actions = () => appStore.getState();
