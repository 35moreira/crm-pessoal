"use client";

import { useEffect, useRef } from "react";
import type { PartialBlock } from "@blocknote/core";
import { pt } from "@blocknote/core/locales";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import { useTheme } from "next-themes";
import "@blocknote/shadcn/style.css";
import { actions } from "@/store";
import type { NotePage } from "@/lib/types";

export default function NoteEditor({ note }: { note: NotePage }) {
  const { resolvedTheme } = useTheme();
  const editor = useCreateBlockNote({
    dictionary: pt,
    initialContent: note.content.length ? (note.content as PartialBlock[]) : undefined,
  });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef<() => void>(undefined);
  // grava o que ficou pendente ao trocar de página, mudar de separador ou sair
  useEffect(() => {
    const flush = () => pending.current?.();
    const onHide = () => document.visibilityState === "hidden" && flush();
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      flush();
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
  return (
    <BlockNoteView
      editor={editor}
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      onChange={() => {
        const save = () => {
          clearTimeout(timer.current);
          pending.current = undefined;
          actions().update("notes", note.id, { content: editor.document as unknown[], updatedAt: new Date().toISOString() });
        };
        pending.current = save;
        clearTimeout(timer.current);
        timer.current = setTimeout(save, 500);
      }}
    />
  );
}
