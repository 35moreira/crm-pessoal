"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Btn } from "@/components/kit";
import { describeWhen, parseQuickEvent } from "@/lib/quick-add";
import { actions } from "@/store";

const PLACEHOLDER = "ginásio amanhã às 18h\ndentista sexta 10h\njantar com a Ana sábado às 20h";

/** Uma linha, um evento: escreve a agenda toda e adiciona de uma vez. */
export function QuickAgenda({ autoFocus, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const [text, setText] = useState("");
  const lines = useMemo(
    () =>
      text
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line) => ({ line, ev: parseQuickEvent(line) })),
    [text],
  );
  const ready = lines.filter((l) => l.ev);

  const add = () => {
    if (!ready.length) return;
    for (const { ev } of ready) actions().add("events", ev!);
    toast.success(ready.length === 1 ? "1 evento adicionado" : `${ready.length} eventos adicionados`);
    // as linhas que não se perceberam ficam na caixa para corrigir
    setText(lines.filter((l) => !l.ev).map((l) => l.line).join("\n"));
    if (lines.every((l) => l.ev)) onDone?.();
  };

  return (
    <div className="qa">
      <textarea
        className="input qa-input"
        aria-label="Agenda: um evento por linha"
        placeholder={PLACEHOLDER}
        rows={4}
        autoFocus={autoFocus}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            add();
          }
        }}
      />
      {lines.length > 0 && (
        <ul className="qa-list" aria-live="polite">
          {lines.map(({ line, ev }, i) => (
            <li key={i} className="qa-row" data-bad={ev ? undefined : ""}>
              <span className="qa-title">{ev ? ev.title : line}</span>
              <span className="qa-when">{ev ? describeWhen(ev) : "falta o dia ou a hora"}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="qa-foot">
        <span className="qa-hint">Um evento por linha</span>
        <Btn variant="primary" onClick={add} disabled={!ready.length}>
          {ready.length > 1 ? `Adicionar ${ready.length}` : "Adicionar"}
        </Btn>
      </div>
    </div>
  );
}
