import type { StateStorage } from "zustand/middleware";
import { supabase } from "@/lib/supabase";

/** A cópia na nuvem: `at` é o carimbo que o servidor devolveu, só se compara por igualdade. */
export type Remote = {
  pull(): Promise<{ data: string; at: string } | null>;
  push(data: string): Promise<string>;
};

type Meta = { syncedAt: string | null; dirty: boolean; localAt: string | null };
const NO_META: Meta = { syncedAt: null, dirty: false, localAt: null };

/**
 * Grava sempre no aparelho e sincroniza com a nuvem:
 * - aparelho que nunca sincronizou adota a nuvem (um telemóvel vazio não apaga os dados do Mac);
 * - a nuvem mudou e aqui não: fica a da nuvem; mudou aqui e não lá: envia;
 * - mudou nos dois: ganha a gravação mais recente.
 * Sem rede ou sem sessão, funciona só com o que está no aparelho.
 */
export function syncedStorage(local: StateStorage, remote: Remote | null, delay = 800): StateStorage {
  const metaKey = (name: string) => `${name}:sync`;
  const readMeta = async (name: string): Promise<Meta> => {
    const raw = await local.getItem(metaKey(name));
    return raw ? { ...NO_META, ...JSON.parse(raw) } : NO_META;
  };
  const writeMeta = (name: string, m: Meta) => local.setItem(metaKey(name), JSON.stringify(m));

  let timer: ReturnType<typeof setTimeout> | undefined;
  let edits = 0; // gravações feitas enquanto um envio está a decorrer não ficam marcadas como enviadas

  const push = async (name: string) => {
    if (!remote) return;
    const value = await local.getItem(name);
    if (value == null) return;
    const seen = edits;
    try {
      const at = await remote.push(value);
      const m = await readMeta(name);
      await writeMeta(name, { ...m, syncedAt: at, dirty: edits !== seen });
    } catch {
      // sem rede: fica marcado por enviar e segue na próxima gravação ou abertura
    }
  };

  return {
    async getItem(name) {
      const value = await local.getItem(name);
      if (!remote) return value;
      let cloud: Awaited<ReturnType<Remote["pull"]>>;
      try {
        cloud = await remote.pull();
      } catch {
        return value;
      }
      const m = await readMeta(name);
      if (!cloud) {
        if (value != null) await push(name);
        return value;
      }
      const cloudChanged = cloud.at !== m.syncedAt;
      const takeCloud = m.syncedAt === null || value == null || (cloudChanged && (!m.dirty || !m.localAt || Date.parse(cloud.at) >= Date.parse(m.localAt)));
      if (takeCloud) {
        await local.setItem(name, cloud.data);
        await writeMeta(name, { syncedAt: cloud.at, dirty: false, localAt: null });
        return cloud.data;
      }
      if (m.dirty) await push(name);
      return value;
    },
    async setItem(name, value) {
      await local.setItem(name, value);
      edits++;
      const m = await readMeta(name);
      await writeMeta(name, { ...m, dirty: true, localAt: new Date().toISOString() });
      clearTimeout(timer);
      timer = setTimeout(() => void push(name), delay);
    },
    removeItem: (name) => local.removeItem(name),
  };
}

/** A linha `app_state` da pessoa com sessão iniciada. */
export const supabaseRemote: Remote | null = supabase && remoteFor(supabase);

function remoteFor(supabase: NonNullable<typeof import("@/lib/supabase").supabase>): Remote {
  return {
    async pull() {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) throw new Error("sem sessão");
      const { data, error } = await supabase.from("app_state").select("data, updated_at").maybeSingle();
      if (error) throw error;
      return data && { data: JSON.stringify(data.data), at: data.updated_at as string };
    },
    async push(value) {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) throw new Error("sem sessão");
      const { data, error } = await supabase
        .from("app_state")
        .upsert({ user_id: s.session.user.id, data: JSON.parse(value), updated_at: new Date().toISOString() })
        .select("updated_at")
        .single();
      if (error) throw error;
      return data.updated_at as string;
    },
  };
}
