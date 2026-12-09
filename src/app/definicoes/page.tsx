"use client";

import { useRef, useState } from "react";
import { Download, Shapes, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Btn, Card, CardHeader, PageHead } from "@/components/kit";
import { ConfirmDialog } from "@/components/dialogs";
import { exportBackup, parseBackup } from "@/lib/backup";
import { toDateKey } from "@/lib/dates";
import { sampleData } from "@/lib/sample-data";
import type { AppData } from "@/lib/types";
import { actions, appStore, useApp } from "@/store";

export default function DefinicoesPage() {
  const categories = useApp((s) => s.categories);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<AppData | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [newCat, setNewCat] = useState("");

  function doExport() {
    const blob = new Blob([exportBackup(appStore.getState())], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `crm-idea-${toDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("Dados exportados");
  }

  async function onFile(f: File | undefined) {
    if (!f) return;
    try {
      setPending(parseBackup(await f.text()));
    } catch {
      toast.error("Ficheiro inválido. Os teus dados não foram alterados.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function addCategory() {
    const c = newCat.trim();
    if (!c || categories.includes(c)) return;
    actions().setCategories([...categories, c]);
    setNewCat("");
  }

  return (
    <>
      <PageHead title="Definições" />
      <div className="mc-grid">
        <Card span={6}>
          <CardHeader title="Os teus dados" meta="ficam só neste browser" />
          <p style={{ color: "var(--ink-2)", marginBottom: 20 }}>
            Exporta uma cópia de vez em quando. Se limpares os dados do browser, é a única forma de os recuperar.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Btn variant="primary" onClick={doExport}>
              <Download className="size-4" strokeWidth={1.5} />
              Exportar dados
            </Btn>
            <Btn onClick={() => fileRef.current?.click()}>
              <Upload className="size-4" strokeWidth={1.5} />
              Importar
            </Btn>
            <Btn onClick={() => setPending(sampleData())}>
              <Shapes className="size-4" strokeWidth={1.5} />
              Carregar exemplo
            </Btn>
            <Btn onClick={() => setConfirmReset(true)}>
              <Trash2 className="size-4" strokeWidth={1.5} />
              <span className="danger-text">Apagar tudo</span>
            </Btn>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </Card>

        <Card span={6}>
          <CardHeader title="Categorias de gastos" meta={`${categories.length}`} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
            {categories.map((c) => (
              <span key={c} className="pill pill-neutral" style={{ height: 32, paddingRight: 6 }}>
                {c}
                <button
                  type="button"
                  aria-label={`Remover ${c}`}
                  onClick={() => actions().setCategories(categories.filter((x) => x !== c))}
                  style={{ display: "grid", placeItems: "center", width: 20, height: 20, borderRadius: 999 }}
                >
                  <X className="size-3" strokeWidth={1.5} />
                </button>
              </span>
            ))}
          </div>
          <form
            style={{ display: "flex", gap: 8 }}
            onSubmit={(e) => {
              e.preventDefault();
              addCategory();
            }}
          >
            <input className="input" placeholder="Nova categoria" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
            <Btn type="submit">Adicionar</Btn>
          </form>
        </Card>
      </div>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(o) => !o && setPending(null)}
        title="Substituir os dados atuais?"
        description="Tudo o que tens agora é trocado pelos dados novos."
        confirmLabel="Importar"
        onConfirm={() => {
          if (pending) actions().replaceAll(pending);
          toast.success("Dados carregados");
        }}
      />
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Apagar todos os dados?"
        description="Isto não se pode desfazer. Exporta antes se quiseres guardar uma cópia."
        confirmLabel="Apagar tudo"
        danger
        onConfirm={() => {
          actions().resetAll();
          toast.success("Dados apagados");
        }}
      />
    </>
  );
}
