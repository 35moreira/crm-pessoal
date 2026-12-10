import { createStore } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { incomeForInvoice } from "@/lib/finance";
import { newId } from "@/lib/ids";
import { descendantIds } from "@/lib/notes";
import { DATA_KEYS, emptyData, type AppData, type ClassSlot, type Subject, type Task, type Collection, type DateKey, type ID, type ItemOf, type NewItem } from "@/lib/types";
import { idbStorage } from "./storage";

export const STORE_KEY = "crm-idea";

export interface Actions {
  add<C extends Collection>(c: C, item: NewItem<C>): ID;
  update<C extends Collection>(c: C, id: ID, patch: Partial<ItemOf<C>>): void;
  remove(c: Collection, id: ID): void;
  replaceAll(data: AppData): void;
  resetAll(): void;
  setCategories(categories: string[]): void;
}

export interface DomainActions {
  toggleTask(id: ID): void;
  setInvoicePaid(id: ID, paid: boolean, today: DateKey): void;
  updateInvoice(id: ID, patch: Partial<ItemOf<"invoices">>): void;
  removeInvoice(id: ID): void;
  toggleHabit(habitId: ID, date: DateKey): void;
  /** feito, descanso ou nada num dia */
  setHabitDay(habitId: ID, date: DateKey, state: "done" | "rest" | null): void;
  removeHabit(id: ID): void;
  toggleGoalItem(goalId: ID, itemId: ID): void;
  addGoalItem(goalId: ID, title: string): void;
  removeGoalItem(goalId: ID, itemId: ID): void;
  removeNote(id: ID): void;
  importSchedule(p: { subjects: Subject[]; slots: ClassSlot[]; exams: Task[] }): void;
}

export type AppState = AppData & { hasHydrated: boolean; hydrateError: boolean } & Actions & DomainActions;

type Set = (fn: (s: AppState) => Partial<AppState>) => void;
type Get = () => AppState;

/** Ações de domínio das tarefas seguintes acrescentam-se aqui. */
function baseActions(set: Set): Actions {
  return {
    add(c, item) {
      const id = newId();
      const full = { ...item, id, createdAt: new Date().toISOString() };
      set((s) => ({ [c]: [...(s[c] as unknown[]), full] }) as Partial<AppState>);
      return id;
    },
    update(c, id, patch) {
      set((s) => ({ [c]: (s[c] as { id: ID }[]).map((x) => (x.id === id ? { ...x, ...patch } : x)) }) as Partial<AppState>);
    },
    remove(c, id) {
      set((s) => ({ [c]: (s[c] as { id: ID }[]).filter((x) => x.id !== id) }) as Partial<AppState>);
    },
    replaceAll(data) {
      set(() => ({ ...data }));
    },
    resetAll() {
      set(() => emptyData());
    },
    setCategories(categories) {
      set(() => ({ categories }));
    },
  };
}

/** Ações de domínio, acrescentadas por cada área. */
function domainActions(set: Set, get: Get): DomainActions {
  return {
    updateInvoice(id, patch) {
      set((s) => {
        const inv = s.invoices.find((i) => i.id === id);
        if (!inv) return {};
        const next = { ...inv, ...patch };
        // uma fatura paga e o rendimento ligado não podem divergir
        const transactions = s.transactions.map((t) => {
          if (t.invoiceId !== id) return t;
          const { amountCents, note } = incomeForInvoice(next, t.date);
          return { ...t, amountCents, note };
        });
        return { invoices: s.invoices.map((i) => (i.id === id ? next : i)), transactions };
      });
    },
    setInvoicePaid(id, paid, today) {
      set((s) => {
        const inv = s.invoices.find((i) => i.id === id);
        if (!inv) return {};
        const others = s.transactions.filter((t) => t.invoiceId !== id);
        const linked = s.transactions.filter((t) => t.invoiceId === id);
        const invoices = s.invoices.map((i) =>
          i.id === id ? { ...i, status: paid ? ("paga" as const) : ("pendente" as const), paidAt: paid ? (i.paidAt ?? today) : undefined } : i,
        );
        if (!paid) return { invoices, transactions: others };
        if (linked.length) return { invoices };
        const tx = { ...incomeForInvoice(inv, today), id: newId(), createdAt: new Date().toISOString() };
        return { invoices, transactions: [...s.transactions, tx] };
      });
    },
    removeInvoice(id) {
      set((s) => ({ invoices: s.invoices.filter((i) => i.id !== id), transactions: s.transactions.filter((t) => t.invoiceId !== id) }));
    },
    toggleHabit(habitId, date) {
      // feito passa a nada; nada ou descanso passa a feito
      const log = get().habitLogs.find((l) => l.habitId === habitId && l.date === date);
      get().setHabitDay(habitId, date, log && !log.rest ? null : "done");
    },
    setHabitDay(habitId, date, state) {
      set((s) => {
        const rest = s.habitLogs.filter((l) => !(l.habitId === habitId && l.date === date));
        if (!state) return { habitLogs: rest };
        return { habitLogs: [...rest, state === "rest" ? { habitId, date, rest: true as const } : { habitId, date }] };
      });
    },
    removeHabit(id) {
      set((s) => ({ habits: s.habits.filter((h) => h.id !== id), habitLogs: s.habitLogs.filter((l) => l.habitId !== id) }));
    },
    toggleGoalItem(goalId, itemId) {
      set((s) => ({
        goals: s.goals.map((g) => (g.id === goalId ? { ...g, items: g.items.map((i) => (i.id === itemId ? { ...i, done: !i.done } : i)) } : g)),
      }));
    },
    addGoalItem(goalId, title) {
      set((s) => ({ goals: s.goals.map((g) => (g.id === goalId ? { ...g, items: [...g.items, { id: newId(), title, done: false }] } : g)) }));
    },
    removeGoalItem(goalId, itemId) {
      set((s) => ({ goals: s.goals.map((g) => (g.id === goalId ? { ...g, items: g.items.filter((i) => i.id !== itemId) } : g)) }));
    },
    importSchedule(p) {
      set((s) => {
        const key = (t: Task) => `${t.title}|${t.due}`;
        const fresh = new Set(p.exams.map(key));
        // tarefas de disciplinas antigas perdem a ligação (a UI lida com isso)
        return { subjects: p.subjects, classSlots: p.slots, tasks: [...s.tasks.filter((t) => !fresh.has(key(t))), ...p.exams] };
      });
    },
    removeNote(id) {
      set((s) => {
        const gone = new Set([id, ...descendantIds(s.notes, id)]);
        return { notes: s.notes.filter((n) => !gone.has(n.id)) };
      });
    },
    toggleTask(id) {
      set((s) => ({
        tasks: s.tasks.map((t) =>
          t.id === id ? { ...t, done: !t.done, doneAt: t.done ? undefined : new Date().toISOString() } : t,
        ),
      }));
    },
  };
}

export function createAppStore(base: StateStorage = idbStorage, onWrite?: () => void) {
  // só grava depois de ler com sucesso: uma leitura falhada não pode apagar os dados guardados
  let canWrite = false;
  // o que está no disco; gravar o mesmo não conta como mudança (evita ecos entre separadores)
  let last: string | null = null;
  const guarded: StateStorage = {
    getItem: async (k) => (last = await base.getItem(k)),
    setItem: async (k, v) => {
      if (!canWrite || v === last) return;
      last = v;
      await base.setItem(k, v);
      onWrite?.();
    },
    removeItem: (k) => base.removeItem(k),
  };
  const store = createStore<AppState>()(
    persist(
      (set, get) => {
        const s = set as unknown as Set;
        return {
          ...emptyData(),
          hasHydrated: false,
          hydrateError: false,
          ...baseActions(s),
          ...domainActions(s, get),
        };
      },
      {
        name: STORE_KEY,
        storage: createJSONStorage(() => guarded),
        skipHydration: true,
        partialize: (s) => Object.fromEntries(DATA_KEYS.map((k) => [k, s[k]])) as unknown as AppData,
        onRehydrateStorage: () => (_state, error) => {
          if (!error) canWrite = true;
          queueMicrotask(() => store.setState(error ? { hydrateError: true } : { hasHydrated: true, hydrateError: false }));
        },
      },
    ),
  );
  return store;
}
