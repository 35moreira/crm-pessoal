import type { ID, NotePage } from "./types";

type Block = { content?: unknown; children?: unknown[] };

export function blocksToText(blocks: unknown[]): string {
  const out: string[] = [];
  const walk = (list: unknown[]) => {
    for (const raw of list) {
      const b = raw as Block;
      if (Array.isArray(b.content)) for (const c of b.content as { text?: string }[]) if (c?.text) out.push(c.text);
      if (Array.isArray(b.children)) walk(b.children);
    }
  };
  walk(blocks);
  return out.join(" ");
}

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function searchNotes(notes: NotePage[], q: string): NotePage[] {
  const nq = norm(q.trim());
  return notes
    .filter((n) => !nq || norm(n.title).includes(nq) || norm(blocksToText(n.content)).includes(nq))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export type NoteNode = { page: NotePage; children: NoteNode[] };

export function buildTree(notes: NotePage[], parentId?: ID): NoteNode[] {
  return notes
    .filter((n) => n.parentId === parentId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((page) => ({ page, children: buildTree(notes, page.id) }));
}

export function descendantIds(notes: NotePage[], id: ID): ID[] {
  const kids = notes.filter((n) => n.parentId === id).map((n) => n.id);
  return kids.flatMap((k) => [k, ...descendantIds(notes, k)]);
}
