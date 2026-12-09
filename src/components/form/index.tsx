"use client";

import type { ReactNode } from "react";

/** group = true para grupos de botões (um <label> passaria o clique ao primeiro botão). */
export function Field({ label, children, group }: { label: string; children: ReactNode; group?: boolean }) {
  if (group)
    return (
      <div className="field" role="group" aria-label={label}>
        <span>{label}</span>
        {children}
      </div>
    );
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Chips<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {options.map((o) => (
        <button key={o.value} type="button" className="chip" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function FormActions({ onCancel, submitLabel, onDelete }: { onCancel: () => void; submitLabel: string; onDelete?: () => void }) {
  return (
    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
      {onDelete && (
        <button type="button" className="btn btn-ghost" style={{ marginRight: "auto" }} onClick={onDelete}>
          <span className="danger-text">Apagar</span>
        </button>
      )}
      <button type="button" className="btn btn-ghost" onClick={onCancel}>
        Cancelar
      </button>
      <button type="submit" className="btn btn-primary">
        {submitLabel}
      </button>
    </div>
  );
}

export const formStyle = { display: "flex", flexDirection: "column", gap: 16 } as const;
export const row2 = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 } as const;
