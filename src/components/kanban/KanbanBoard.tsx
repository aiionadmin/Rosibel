"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { moveNegocioAction, qualifyNegocioAction } from "@/app/auth/app/kanban/actions";
import { brl, diasNaEtapa } from "@/lib/format";

export type KanbanEtapa = {
  id: string;
  nome: string;
  codigo: string;
  cor: string;
  ordem: number;
  lateral: boolean;
  setor: string;
};

export type KanbanCard = {
  id: string;
  titulo: string;
  etapaId: string;
  tipoPeca: string | null;
  material: string | null;
  valor: number;
  origem: string | null;
  cidade: string | null;
  qualificado: boolean;
  dataPrometida: string | null;
  etapaEntradaEm: string;
  contatoNome: string | null;
  responsavelNome: string | null;
};

export function KanbanBoard({
  etapas,
  cards: initial,
  canSeeFinance,
}: {
  etapas: KanbanEtapa[];
  cards: KanbanCard[];
  canSeeFinance: boolean;
}) {
  const [cards, setCards] = useState(initial);
  const [filter, setFilter] = useState("");
  const [setor, setSetor] = useState("COMERCIAL");
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [dragId, setDragId] = useState<string | null>(null);

  // Desktop: show all sectors by default; phone stays on Comercial for swipeable columns
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setSetor(mq.matches ? "TODOS" : "COMERCIAL");
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const visibleEtapas = useMemo(() => {
    return etapas
      .filter((e) => (setor === "TODOS" ? true : e.setor === setor || e.lateral))
      .sort((a, b) => a.ordem - b.ordem);
  }, [etapas, setor]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter(
      (c) =>
        c.titulo.toLowerCase().includes(q) ||
        (c.contatoNome || "").toLowerCase().includes(q) ||
        (c.material || "").toLowerCase().includes(q) ||
        (c.origem || "").toLowerCase().includes(q),
    );
  }, [cards, filter]);

  function onDrop(etapaId: string) {
    if (!dragId) return;
    const card = cards.find((c) => c.id === dragId);
    if (!card || card.etapaId === etapaId) {
      setDragId(null);
      return;
    }
    const prev = cards;
    setCards((cs) => cs.map((c) => (c.id === dragId ? { ...c, etapaId, etapaEntradaEm: new Date().toISOString() } : c)));
    setDragId(null);
    setError(null);
    startTransition(async () => {
      try {
        await moveNegocioAction(card.id, etapaId);
      } catch (e) {
        setCards(prev);
        setError(e instanceof Error ? e.message : "Falha ao mover");
      }
    });
  }

  const selectedCard = selected ? cards.find((c) => c.id === selected) : null;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid min-w-[200px] flex-1 gap-1">
          <span className="font-mono-label text-[var(--muted)]">Filtro</span>
          <input
            className="rp-input"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Cliente, material, origem…"
          />
        </label>
        <label className="grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Visão por setor</span>
          <select
            className="rp-input"
            value={setor}
            onChange={(e) => setSetor(e.target.value)}
          >
            <option value="TODOS">Todas as etapas</option>
            <option value="COMERCIAL">Comercial</option>
            <option value="TECNICO">Técnico</option>
            <option value="PRODUCAO">Produção</option>
            <option value="LOGISTICA">Logística</option>
            <option value="POS">Pós-venda</option>
          </select>
        </label>
        {pending ? <span className="text-sm text-[var(--muted)]">Salvando…</span> : null}
        {error ? <span className="text-sm text-red-300">{error}</span> : null}
      </div>

      <div className="kanban-board">
        {visibleEtapas.map((etapa) => {
          const colCards = filtered.filter((c) => c.etapaId === etapa.id);
          return (
            <div
              key={etapa.id}
              className="kanban-col"
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDrop(etapa.id)}
            >
              <div className="kanban-col-h">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-black uppercase tracking-wide">
                    {etapa.nome}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-xs"
                    style={{ background: `${etapa.cor}33`, color: etapa.cor }}
                  >
                    {colCards.length}
                  </span>
                </div>
              </div>
              <div className="kanban-cards">
                {colCards.map((card) => {
                  const dias = diasNaEtapa(card.etapaEntradaEm);
                  return (
                    <article
                      key={card.id}
                      className={`kanban-card ${dragId === card.id ? "dragging" : ""}`}
                      draggable
                      onDragStart={() => setDragId(card.id)}
                      onDragEnd={() => setDragId(null)}
                      onClick={() => setSelected(card.id)}
                    >
                      <h3 className="text-sm font-semibold leading-snug">{card.titulo}</h3>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {card.contatoNome || "Sem contato"}
                        {card.cidade ? ` · ${card.cidade}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {[card.tipoPeca, card.material].filter(Boolean).join(" · ") || "—"}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        {canSeeFinance && card.valor > 0 ? (
                          <span className="text-[var(--quartz)]">{brl(card.valor)}</span>
                        ) : null}
                        <span className="text-[var(--muted)]">{dias}d na etapa</span>
                        {card.qualificado ? (
                          <span className="rounded border border-[rgba(127,208,138,.45)] px-1.5 py-0.5 text-[#9ed9a6]">
                            Qualificado
                          </span>
                        ) : null}
                      </div>
                      {card.responsavelNome ? (
                        <p className="mt-1.5 text-[0.7rem] text-[var(--muted)]">
                          {card.responsavelNome}
                        </p>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {selectedCard ? (
        <div className="rp-card fixed bottom-4 right-4 z-20 w-[min(360px,92vw)] p-4 shadow-2xl">
          <div className="mb-2 flex items-start justify-between gap-2">
            <h3 className="font-display text-lg font-black uppercase">{selectedCard.titulo}</h3>
            <button
              type="button"
              className="text-[var(--muted)] hover:text-[var(--bone)]"
              onClick={() => setSelected(null)}
            >
              Fechar
            </button>
          </div>
          <p className="text-sm text-[var(--muted)]">
            {selectedCard.contatoNome} · {selectedCard.origem || "sem origem"}
          </p>
          {!selectedCard.qualificado ? (
            <button
              type="button"
              className="rp-btn rp-btn-primary mt-3 text-sm"
              onClick={() => {
                startTransition(async () => {
                  await qualifyNegocioAction(selectedCard.id);
                  setCards((cs) =>
                    cs.map((c) => (c.id === selectedCard.id ? { ...c, qualificado: true } : c)),
                  );
                });
              }}
            >
              Marcar qualificado
            </button>
          ) : null}
          <p className="mt-3 text-xs text-[var(--muted)]">
            Arraste o cartão entre colunas. O histórico fica persistido no servidor.
          </p>
        </div>
      ) : null}
    </div>
  );
}
