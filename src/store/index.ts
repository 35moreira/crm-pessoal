"use client";

import { useStore } from "zustand";
import { createAppStore, type AppState } from "./app-store";

export const appStore = createAppStore();

export function useApp<T>(selector: (s: AppState) => T): T {
  return useStore(appStore, selector);
}

export const actions = () => appStore.getState();
