"use client";

import { useStore } from "zustand";
import { createAppStore, STORE_KEY, type AppState } from "./app-store";

// vários separadores: quem grava avisa, os outros voltam a ler
const channel = typeof window !== "undefined" && "BroadcastChannel" in window ? new BroadcastChannel(STORE_KEY) : null;

export const appStore = createAppStore(undefined, () => channel?.postMessage("changed"));

if (channel) channel.onmessage = () => void appStore.persist.rehydrate();

export function useApp<T>(selector: (s: AppState) => T): T {
  return useStore(appStore, selector);
}

export const actions = () => appStore.getState();
