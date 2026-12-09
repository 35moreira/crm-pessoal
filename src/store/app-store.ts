import { createStore } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { incomeForInvoice } from "@/lib/finance";
import { newId } from "@/lib/ids";
import { descendantIds } from "@/lib/notes";
import { DATA_KEYS, emptyData, type AppData, type Collection, type DateKey, type ID, type ItemOf, type NewItem } from "@/lib/types";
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
  removeInvoice(id: ID): void;
  toggleHabit(habitId: ID, date: DateKey): void;
  removeHabit(id: ID): void;
  toggleGoalItem(goalId: ID, itemId: ID): void;
  addGoalItem(goalId: ID, title: string): void;
  removeGoalItem(goalId: ID, itemId: ID): void;
  removeNote(id: ID): void;
}

export type AppState = AppData & { hasHydrated: boolean } & Actions & DomainActions;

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
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function domainActions(set: Set, get: Get): DomainActions {
  return {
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
      set((s) => {
        const has = s.habitLogs.some((l) => l.habitId === habitId && l.date === date);
        return {
          habitLogs: has ? s.habitLogs.filter((l) => !(l.habitId === habitId && l.date === date)) : [...s.habitLogs, { habitId, date }],
        };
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

export function createAppStore() {
  const store = createStore<AppState>()(
    persist(
      (set, get) => {
        const s = set as unknown as Set;
        return {
          ...emptyData(),
          hasHydrated: false,
          ...baseActions(s),
          ...domainActions(s, get),
        };
      },
      {
        name: STORE_KEY,
        storage: createJSONStorage(() => idbStorage),
        skipHydration: true,
        partialize: (s) => Object.fromEntries(DATA_KEYS.map((k) => [k, s[k]])) as unknown as AppData,
        onRehydrateStorage: () => () => {
          queueMicrotask(() => store.setState({ hasHydrated: true }));
        },
      },
    ),
  );
  return store;
}
