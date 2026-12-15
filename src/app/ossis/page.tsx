"use client";

import { useState } from "react";
import { ArrowUpRight, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { FormDialog } from "@/components/dialogs";
import { Chips, Field, FormActions, formStyle } from "@/components/form";
import { Btn, Card, CardHeader, EmptyState, IconButton, PageHead } from "@/components/kit";
import type { LinkGroup, LinkItem } from "@/lib/types";
import { actions, useApp } from "@/store";

const GROUPS: { value: LinkGroup; label: string }[] = [
  { value: "portefolio", label: "Portefólio" },
  { value: "dashboard", label: "Dashboard" },
  { value: "clientes", label: "Sites dos clientes" },
];

/** O CRM do negócio é o leads-dashboard; aqui ficam só atalhos. */
const PAINEL = "https://leads-dashboard-cyan-nine.vercel.app";

const host = (url: string) => {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
};

function LinkDialog({ onClose, link, group }: { onClose: () => void; link?: LinkItem; group: LinkGroup }) {
  const [title, setTitle] = useState(link?.title ?? "");
  const [url, setUrl] = useState(link?.url ?? "");
  const [g, setG] = useState<LinkGroup>(link?.group ?? group);
  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={link ? "Editar atalho" : "Novo atalho"}>
      <form
        style={formStyle}
        onSubmit={(e) => {
          e.preventDefault();
          const full = /^https?:\/\//.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
          if (!title.trim()) return toast.error("Escreve o nome");
          try {
            new URL(full);
          } catch {
            return toast.error("Endereço inválido");
          }
          const data = { title: title.trim(), url: full, group: g };
          if (link) actions().update("links", link.id, data);
          else actions().add("links", data);
          onClose();
        }}
      >
        <Field label="Nome">
          <input className="input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="SM Estúdio" />
        </Field>
        <Field label="Endereço">
          <input className="input" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="smestudio.pt" />
        </Field>
        <Field label="Grupo" group>
          <Chips value={g} onChange={setG} options={GROUPS} />
        </Field>
        <FormActions onCancel={onClose} submitLabel={link ? "Guardar" : "Criar atalho"} onDelete={link ? () => (actions().remove("links", link.id), onClose()) : undefined} />
      </form>
    </FormDialog>
  );
}

export default function OssisPage() {
  const links = useApp((s) => s.links);
  const [dlg, setDlg] = useState<{ link?: LinkItem; group: LinkGroup } | null>(null);
  return (
    <>
      <PageHead
        title="OSSIS"
        right={
          <Btn variant="primary" onClick={() => setDlg({ group: "clientes" })}>
            <Plus className="size-4" strokeWidth={1.5} /> Novo atalho
          </Btn>
        }
      />
      <div className="mc-grid">
        {/* Clientes, leads e mensalidades vivem no painel de leads, não aqui. */}
        <Card span={12}>
          <CardHeader title="Painel de leads e clientes" meta="OSSIS" />
          <div className="list">
            <div className="item link-row">
              <a href={PAINEL} target="_blank" rel="noopener noreferrer" className="txt" style={{ flex: 1, minWidth: 0 }}>
                <span className="t">Leads, clientes fechados e mensalidades</span>
                <span className="s">{host(PAINEL)}</span>
              </a>
              <a className="icon-btn" href={PAINEL} target="_blank" rel="noopener noreferrer" aria-label="Abrir o painel de leads" title="Abrir o painel de leads">
                <ArrowUpRight className="size-4" strokeWidth={1.5} />
              </a>
            </div>
          </div>
        </Card>
        {GROUPS.map((gr) => {
          const list = links.filter((l) => l.group === gr.value);
          return (
            <Card key={gr.value} span={4}>
              <CardHeader title={gr.label} meta={`${list.length}`} action={<IconButton icon={Plus} label={`Novo atalho em ${gr.label}`} onClick={() => setDlg({ group: gr.value })} />} />
              {list.length === 0 ? (
                <EmptyState title="Sem atalhos" />
              ) : (
                <div className="list">
                  {list.map((l) => (
                    <div key={l.id} className="item link-row">
                      <a href={l.url} target="_blank" rel="noopener noreferrer" className="txt" style={{ flex: 1, minWidth: 0 }}>
                        <span className="t">{l.title}</span>
                        <span className="s">
                          {host(l.url)}
                          {/* um painel local só responde com o servidor dele ligado */}
                          {/^localhost|^127\./.test(host(l.url)) && " · liga primeiro o atalho dele no Mac"}
                        </span>
                      </a>
                      <IconButton icon={Pencil} label={`Editar ${l.title}`} onClick={() => setDlg({ link: l, group: l.group })} />
                      <a className="icon-btn" href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${l.title}`} title={`Abrir ${l.title}`}>
                        <ArrowUpRight className="size-4" strokeWidth={1.5} />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>
      {dlg && <LinkDialog onClose={() => setDlg(null)} link={dlg.link} group={dlg.group} />}
    </>
  );
}
