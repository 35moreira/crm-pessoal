import { DATA_KEYS, type AppData } from "./types";

export const BACKUP_VERSION = 1;
const APP = "crm-idea";

export function exportBackup(data: AppData): string {
  const clean = Object.fromEntries(DATA_KEYS.map((k) => [k, data[k]])) as unknown as AppData;
  return JSON.stringify({ app: APP, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data: clean }, null, 2);
}

export function parseBackup(json: string): AppData {
  const fail = () => new Error("Ficheiro inválido");
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw fail();
  }
  if (!parsed || typeof parsed !== "object") throw fail();
  const p = parsed as { app?: unknown; version?: unknown; data?: unknown };
  if (p.app !== APP || p.version !== BACKUP_VERSION || !p.data || typeof p.data !== "object") throw fail();
  // chaves que vieram depois da versão 1: um backup antigo traz-as vazias
  const data: Record<string, unknown> = { links: [], ...(p.data as Record<string, unknown>) };
  for (const k of DATA_KEYS) if (!Array.isArray(data[k])) throw fail();
  return Object.fromEntries(DATA_KEYS.map((k) => [k, data[k]])) as unknown as AppData;
}
