"use client";

import { Suspense, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { FilePlus, Plus, Search, Trash2 } from "lucide-react";
import { Btn, Card, EmptyState, IconButton, PageHead } from "@/components/kit";
import { ConfirmDialog } from "@/components/dialogs";
import { buildTree, descendantIds, searchNotes, type NoteNode } from "@/lib/notes";
import type { ID } from "@/lib/types";
import { actions, useApp } from "@/store";

const NoteEditor = dynamic(() => import("@/features/notes/note-editor"), { ssr: false, loading: () => <p style={{ color: "var(--ink-3)" }}>A abrir…</p> });

export function newNote(parentId?: ID): ID {
  return actions().add("notes", { title: "", parentId, content: [], updatedAt: new Date().toISOString() });
}

function Tree({ nodes, active, onPick, depth = 0 }: { nodes: NoteNode[]; active?: ID; onPick: (id: ID) => void; depth?: number }) {
  return (
    <>
      {nodes.map((n) => (
        <div key={n.page.id}>
          <button
            type="button"
            className="item"
            onClick={() => onPick(n.page.id)}
            style={{ width: "100%", minHeight: 36, paddingLeft: 12 + depth * 16, background: n.page.id === active ? "var(--raised)" : undefined, textAlign: "left" }}
          >
            <span className="t" style={{ fontWeight: n.page.id === active ? 500 : 400, color: n.page.title ? undefined : "var(--ink-3)" }}>
              {n.page.title || "Sem título"}
            </span>
          </button>
          <Tree nodes={n.children} active={active} onPick={onPick} depth={depth + 1} />
        </div>
      ))}
    </>
  );
}

function Notas() {
  const notes = useApp((s) => s.notes);
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [confirm, setConfirm] = useState(false);
  const activeId = params.get("id") ?? undefined;
  const active = notes.find((n) => n.id === activeId);
  const pick = (id: ID) => router.replace(`/notas?id=${id}`);
  const results = q.trim() ? searchNotes(notes, q) : null;
  const subCount = active ? descendantIds(notes, active.id).length : 0;

  return (
    <>
      <PageHead
        title="Notas"
        soft={`${notes.length} páginas`}
        right={
          <Btn variant="primary" onClick={() => pick(newNote())}>
            <Plus className="size-4" strokeWidth={1.5} /> Nova página
          </Btn>
        }
      />
      <div className="mc-grid">
        <Card span={3}>
          <label style={{ position: "relative", display: "block", marginBottom: 12 }}>
            <Search className="size-4" strokeWidth={1.5} style={{ position: "absolute", left: 12, top: 12, color: "var(--ink-3)" }} />
            <input className="input" style={{ paddingLeft: 36 }} placeholder="Pesquisar" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Pesquisar notas" />
          </label>
          <div className="list">
            {results ? (
              results.length ? (
                results.map((n) => (
                  <button key={n.id} type="button" className="item" style={{ width: "100%", minHeight: 36, textAlign: "left" }} onClick={() => pick(n.id)}>
                    <span className="t">{n.title || "Sem título"}</span>
                  </button>
                ))
              ) : (
                <p style={{ color: "var(--ink-3)", padding: "8px 12px" }}>Nada encontrado</p>
              )
            ) : (
              <Tree nodes={buildTree(notes)} active={activeId} onPick={pick} />
            )}
          </div>
        </Card>
        <Card span={9} className="note-card">
          {!active ? (
            <EmptyState
              title={notes.length ? "Escolhe uma página" : "Ainda sem notas"}
              hint="Escreve / para inserir títulos, listas, tarefas e mais"
              action={<Btn onClick={() => pick(newNote())}>Nova página</Btn>}
            />
          ) : (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                <input
                  aria-label="Título"
                  value={active.title}
                  placeholder="Sem título"
                  onChange={(e) => actions().update("notes", active.id, { title: e.target.value, updatedAt: new Date().toISOString() })}
                  style={{ flex: 1, fontSize: 32, lineHeight: "40px", fontWeight: 300, letterSpacing: "-0.02em", outline: "none", background: "transparent" }}
                />
                <IconButton icon={FilePlus} label="Nova subpágina" onClick={() => pick(newNote(active.id))} />
                <IconButton icon={Trash2} label="Apagar página" onClick={() => setConfirm(true)} />
              </div>
              <div className="note-body" style={{ minHeight: 420 }}>
                <NoteEditor key={active.id} note={active} />
              </div>
            </>
          )}
        </Card>
      </div>
      {active && (
        <ConfirmDialog
          open={confirm}
          onOpenChange={setConfirm}
          title="Apagar esta página?"
          description={subCount ? `As ${subCount} subpáginas também são apagadas.` : undefined}
          confirmLabel="Apagar"
          danger
          onConfirm={() => {
            actions().removeNote(active.id);
            router.replace("/notas");
          }}
        />
      )}
    </>
  );
}

export default function NotasPage() {
  return (
    <Suspense>
      <Notas />
    </Suspense>
  );
}
