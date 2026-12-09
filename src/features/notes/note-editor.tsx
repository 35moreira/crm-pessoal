"use client";

import { useEffect, useRef } from "react";
import type { PartialBlock } from "@blocknote/core";
import { pt } from "@blocknote/core/locales";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/shadcn/style.css";
import { actions } from "@/store";
import type { NotePage } from "@/lib/types";

export default function NoteEditor({ note }: { note: NotePage }) {
  const editor = useCreateBlockNote({
    dictionary: pt,
    initialContent: note.content.length ? (note.content as PartialBlock[]) : undefined,
  });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // grava o que ficou pendente ao trocar de página ou sair
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <BlockNoteView
      editor={editor}
      theme="light"
      onChange={() => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          actions().update("notes", note.id, { content: editor.document as unknown[], updatedAt: new Date().toISOString() });
        }, 500);
      }}
    />
  );
}
