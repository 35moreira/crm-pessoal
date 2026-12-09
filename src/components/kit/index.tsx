"use client";

import Link from "next/link";
import { Check as CheckIcon, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { splitEUR } from "@/lib/money";

/* Números grandes em dois tons */
export function BigNumber({
  value,
  format = "eur",
  denominator,
  size = "l",
}: {
  /** Em cêntimos quando format = "eur". */
  value: number;
  format?: "eur" | "int";
  denominator?: number;
  size?: "m" | "l" | "xl";
}) {
  let hi: string;
  let lo = "";
  if (format === "eur") {
    const s = splitEUR(value);
    hi = s.whole;
    lo = s.rest;
  } else {
    hi = String(value);
    if (denominator !== undefined) lo = `/${denominator}`;
  }
  return (
    <div className={`num num-${size}`}>
      {hi}
      {lo && <span className="lo">{lo}</span>}
    </div>
  );
}

export type Tone = "done" | "late" | "neutral" | "info";
export function StatusPill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

export type DotTone = "yellow" | "red" | "blue" | "muted";
export function Dot({ tone }: { tone: DotTone }) {
  return <span className={`dot ${tone}`} aria-hidden />;
}

export function GradientCard({ children, className = "", span = 4 }: { children: ReactNode; className?: string; span?: number }) {
  return (
    <section className={`agora ${className}`} style={{ gridColumn: `span ${span}` }}>
      {children}
    </section>
  );
}

export function IconButton({
  icon: Icon,
  label,
  onClick,
  href,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
}) {
  const inner = <Icon className="size-4" strokeWidth={1.5} />;
  if (href)
    return (
      <Link className="icon-btn" href={href} aria-label={label} title={label}>
        {inner}
      </Link>
    );
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      style={disabled ? { opacity: 0.4, cursor: "default" } : undefined}
    >
      {inner}
    </button>
  );
}

export function CardHeader({ title, meta, action }: { title: ReactNode; meta?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card-head">
      <div className="left">
        <h2>{title}</h2>
        {meta !== undefined && <span className="meta">{meta}</span>}
      </div>
      {action}
    </div>
  );
}

export function Card({
  span = 4,
  children,
  className = "",
}: {
  span?: 3 | 4 | 5 | 6 | 7 | 8 | 9 | 12;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`} style={{ gridColumn: `span ${span}` }}>
      {children}
    </section>
  );
}

export function ListItem({
  dot,
  title,
  sub,
  end,
  done,
  lead,
  onClick,
}: {
  dot?: DotTone;
  title: ReactNode;
  sub?: ReactNode;
  end?: ReactNode;
  done?: boolean;
  lead?: ReactNode;
  onClick?: () => void;
}) {
  return (
    <div
      className={`item ${done ? "done" : ""}`}
      onClick={onClick}
      style={onClick ? { cursor: "pointer" } : undefined}
    >
      {lead}
      {dot && <Dot tone={dot} />}
      <div className="txt">
        <span className="t">{title}</span>
        {sub && <span className="s">{sub}</span>}
      </div>
      {end}
    </div>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className="bar" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {hint && <span>{hint}</span>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}

export function Check({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className="check"
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
    >
      <CheckIcon />
    </button>
  );
}

export function Seg<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="group">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PageHead({ title, soft, right }: { title: string; soft?: string; right?: ReactNode }) {
  return (
    <div className="head">
      <h1 className="page">
        {title}
        {soft && <span className="soft"> {soft}</span>}
      </h1>
      {right && <div className="status-row">{right}</div>}
    </div>
  );
}

export function Btn({
  children,
  variant = "ghost",
  onClick,
  type = "button",
  disabled,
}: {
  children: ReactNode;
  variant?: "ghost" | "primary";
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button type={type} className={`btn btn-${variant}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}
