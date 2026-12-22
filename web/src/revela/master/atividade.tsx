"use client";
/* "Atividade por dia" da Visão geral: o botão marca no toque, o período chega sem recarregar a página e cada barra vai até o valor novo. */
import { useRouter } from "next/navigation";
import { startTransition, useOptimistic, useState, type MouseEvent, type ReactNode } from "react";
import { MCard, MTable, St, type MRow } from "../master-kit";
import type { AtividadeRow, AtividadeSerie } from "../screens/MasterVisaoAtividade";

export type Dias = 7 | 30;
export type Vista = "barras" | "tabela";
export const atividadeHref = (dias: Dias, vista: Vista): string => `/master?dias=${dias}${vista === "tabela" ? "&vista=tabela" : ""}`;

/** Ctrl, Cmd, Shift ou botão do meio: a pessoa quer outra aba, o link segue o caminho dele. */
const outraAba = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;

interface Opcao<T> { value: T; label: string; href?: string }
function Seg<T extends string | number>({ items, on, onPick }: { items: Opcao<T>[]; on: T; onPick?: (v: T, href: string) => void }) {
  return (
    <div className="seg">
      {items.map(({ value, label, href }) => {
        const marcado = value === on, cls = marcado ? "on" : "";
        return href ? (
          <a key={label} className={cls} href={href} aria-current={marcado ? "true" : undefined} onClick={(e) => { if (outraAba(e)) return; e.preventDefault(); if (!marcado) onPick?.(value, href); }}>{label}</a>
        ) : <span key={label} className={cls}>{label}</span>;
      })}
    </div>
  );
}

/** Período escolhido: marca na hora e troca os dados por baixo; `chegando` enquanto eles não vêm. */
function usePeriodo(dias: Dias) {
  const router = useRouter();
  const [marcado, marcar] = useOptimistic(dias);
  const escolher = (d: Dias, href: string) => startTransition(() => { marcar(d); router.replace(href, { scroll: false }); });
  return { marcado, escolher, chegando: marcado !== dias };
}

const PERIODOS = [{ value: 7, label: "7 dias" }, { value: 30, label: "30 dias" }] as const;

/** Só os botões de período: ficam na tela vazia, para dar para voltar ao outro período. */
export function AtividadePeriodo({ days, mode }: { days: Dias; mode: Vista }) {
  const { marcado, escolher } = usePeriodo(days);
  return <div style={{ width: "170px", marginBottom: "14px" }}><Seg<Dias> items={PERIODOS.map((p) => ({ ...p, href: atividadeHref(p.value, mode) }))} on={marcado} onPick={escolher} /></div>;
}

export interface AtividadeCartaoProps { days: Dias; mode: Vista; live?: boolean; series: AtividadeSerie[]; rows: AtividadeRow[]; state?: ReactNode }

export function AtividadeCartao({ days, mode, live, series, rows, state }: AtividadeCartaoProps) {
  const { marcado, escolher, chegando } = usePeriodo(days);
  const [vista, setVista] = useState(mode);
  // barras e tabela usam os mesmos números, que já estão aqui: a troca não pergunta nada ao servidor, só atualiza o endereço
  const verComo = (v: Vista, href: string) => { setVista(v); window.history.replaceState(null, "", href); };
  const trows: MRow[] = rows.map((r) => ({
    key: r.key,
    cells: [r.cells[0], r.cells[1], r.cells[2], r.cells[3], r.failuresBad ? <St key="f" tone="bad">{r.cells[4]}</St> : r.cells[4]],
  }));
  return (
    <MCard style={vista === "tabela" ? { paddingBottom: "6px" } : undefined}>
      <div className="row between">
        <h2 className="rv-title" style={{ fontSize: "1.125rem" }}>Atividade por dia</h2>
        <div className="row" style={{ gap: "8px" }}>
          <div style={{ width: "170px" }}><Seg<Dias> items={PERIODOS.map((p) => ({ ...p, href: live ? atividadeHref(p.value, vista) : undefined }))} on={marcado} onPick={escolher} /></div>
          <div style={{ width: "170px" }}><Seg<Vista> items={[{ value: "barras", label: "Barras" }, { value: "tabela", label: "Tabela" }].map((o) => ({ ...(o as Opcao<Vista>), href: live ? atividadeHref(marcado, o.value as Vista) : undefined }))} on={vista} onPick={verComo} /></div>
        </div>
      </div>
      {state ?? (vista === "tabela" ? (
        <MTable cols="1.2fr 1fr 1.2fr 1fr 1fr" head={["Dia", "Eventos criados", "Entradas de convidados", "Fotos", "Falhas de upload"]} rows={trows} empty="Sem atividade no período." />
      ) : (
        <div className="mminis" aria-busy={chegando || undefined}>
          {series.map((s) => (
            <div className={s.warn ? "mmini mmini--warn" : "mmini"} key={s.label}>
              <div className="row between"><span>{s.label}</span><b>{s.total}</b></div>
              <div className="bars">
                {/* a chave conta de hoje para trás: ao trocar o período, a barra de um dia continua sendo a mesma */}
                {s.bars.map((b, i) => (
                  <div key={s.bars.length - i}>
                    <i style={{ height: `${b.pct}%` }} className={b.on ? "on" : undefined} />
                    <span>{b.label}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
    </MCard>
  );
}
