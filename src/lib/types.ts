export type ID = string;
/** Data local no formato YYYY-MM-DD. */
export type DateKey = string;
/** Hora local no formato HH:mm. */
export type Time = string;
/** 0 = segunda … 6 = domingo. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Base {
  id: ID;
  createdAt: string;
}

export interface Subject extends Base {
  name: string;
  /** sigla para sítios apertados (calendário) */
  short?: string;
  color: string;
  teacher?: string;
}

export interface ClassSlot extends Base {
  subjectId: ID;
  weekday: Weekday;
  start: Time;
  end: Time;
  room?: string;
  /** só neste dia; sem data repete todas as semanas no `weekday` */
  date?: DateKey;
  teacher?: string;
}

export type Area = "escola" | "clientes" | "pessoal";
export type Priority = "baixa" | "media" | "alta";
export type TaskKind = "tarefa" | "teste" | "trabalho";

export interface Task extends Base {
  title: string;
  due?: DateKey;
  dueTime?: Time;
  priority: Priority;
  area: Area;
  subjectId?: ID;
  kind: TaskKind;
  done: boolean;
  doneAt?: string;
}

export interface Transaction extends Base {
  type: "gasto" | "rendimento";
  amountCents: number;
  category: string;
  date: DateKey;
  note?: string;
  invoiceId?: ID;
}

export interface Invoice extends Base {
  client: string;
  description: string;
  amountCents: number;
  dueDate: DateKey;
  status: "pendente" | "paga";
  paidAt?: DateKey;
}

export interface Habit extends Base {
  name: string;
  weekdays: Weekday[];
}

export interface HabitLog {
  habitId: ID;
  date: DateKey;
  /** dia de descanso: não conta como feito, mas não quebra a sequência */
  rest?: true;
}

export interface GoalItem {
  id: ID;
  title: string;
  done: boolean;
}

export interface Goal extends Base {
  period: "mes" | "ano";
  /** YYYY-MM para mês, YYYY para ano. */
  periodKey: string;
  title: string;
  done: boolean;
  items: GoalItem[];
}

export interface CalEvent extends Base {
  title: string;
  date: DateKey;
  time?: Time;
  endTime?: Time;
}

export interface NotePage extends Base {
  parentId?: ID;
  title: string;
  /** Blocos do BlockNote. */
  content: unknown[];
  updatedAt: string;
}

export type LinkGroup = "portefolio" | "dashboard" | "clientes";

export interface LinkItem extends Base {
  title: string;
  url: string;
  group: LinkGroup;
}

export interface AppData {
  links: LinkItem[];
  subjects: Subject[];
  classSlots: ClassSlot[];
  tasks: Task[];
  transactions: Transaction[];
  invoices: Invoice[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  events: CalEvent[];
  notes: NotePage[];
  categories: string[];
}

export type Collection = Exclude<keyof AppData, "habitLogs" | "categories">;
export type ItemOf<C extends Collection> = AppData[C][number];
export type NewItem<C extends Collection> = Omit<ItemOf<C>, "id" | "createdAt">;

export const DEFAULT_CATEGORIES = ["Comida", "Transporte", "Escola", "Lazer", "Subscrições", "Outros"];

export const DATA_KEYS: (keyof AppData)[] = [
  "links",
  "subjects",
  "classSlots",
  "tasks",
  "transactions",
  "invoices",
  "habits",
  "habitLogs",
  "goals",
  "events",
  "notes",
  "categories",
];

export const emptyData = (): AppData => ({
  links: [],
  subjects: [],
  classSlots: [],
  tasks: [],
  transactions: [],
  invoices: [],
  habits: [],
  habitLogs: [],
  goals: [],
  events: [],
  notes: [],
  categories: [...DEFAULT_CATEGORIES],
});
