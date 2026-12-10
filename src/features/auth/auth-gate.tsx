"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { Btn } from "@/components/kit";
import { Field, formStyle } from "@/components/form";
import { supabase } from "@/lib/supabase";

/** Sem sessão não se vê nada: os dados só sincronizam para quem entrou. */
export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null);
  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (!supabase || session) return <>{children}</>;
  if (session === undefined)
    return (
      <div className="head" style={{ color: "var(--ink-3)" }}>
        A carregar…
      </div>
    );
  return <Login />;
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const run = async (mode: "entrar" | "criar") => {
    if (!supabase || !email || !password) return;
    setBusy(true);
    setMsg(null);
    if (mode === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg(error.message === "Invalid login credentials" ? "Email ou palavra-passe errados." : error.message);
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) setMsg(error.message);
      else if (!data.session) setMsg("Conta criada. Abre o email de confirmação e depois entra aqui.");
    }
    setBusy(false);
  };

  return (
    <div className="head" style={{ flexDirection: "column", alignItems: "stretch", maxWidth: 360, margin: "0 auto", gap: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: 500 }}>Entrar</h1>
      <form
        style={formStyle}
        onSubmit={(e) => {
          e.preventDefault();
          void run("entrar");
        }}
      >
        <Field label="Email">
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Palavra-passe">
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {msg && <p style={{ fontSize: 13, color: "var(--ink-2)" }}>{msg}</p>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <Btn onClick={() => void run("criar")} disabled={busy}>
            Criar conta
          </Btn>
          <Btn variant="primary" type="submit" disabled={busy}>
            Entrar
          </Btn>
        </div>
      </form>
    </div>
  );
}
