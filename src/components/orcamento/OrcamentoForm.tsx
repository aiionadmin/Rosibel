"use client";

import { useMemo, useState } from "react";
import { areaM2, calcularPeca, periimetroLinearM, precoMinimoM2 } from "@/lib/orcamento-calc";
import { brl } from "@/lib/format";

export function OrcamentoForm({
  action,
  negocios,
  precos,
  showMargin,
}: {
  action: (formData: FormData) => Promise<void>;
  negocios: { id: string; titulo: string }[];
  precos: { id: string; nome: string; precoM2: number; precoLinear: number }[];
  showMargin: boolean;
}) {
  const [precoId, setPrecoId] = useState(precos[0]?.id || "");
  const selected = precos.find((p) => p.id === precoId) || precos[0];
  const [comp, setComp] = useState(220);
  const [larg, setLarg] = useState(65);
  const [borda, setBorda] = useState(periimetroLinearM(220, 65));
  const [saia, setSaia] = useState(2.2);
  const [frontao, setFrontao] = useState(2.2);
  const [recortes, setRecortes] = useState(1);
  const [cubas, setCubas] = useState(1);
  const [frete, setFrete] = useState(350);
  const [instalacao, setInstalacao] = useState(600);
  const [desconto, setDesconto] = useState(0);

  const preview = useMemo(() => {
    if (!selected) return null;
    return calcularPeca({
      comprimentoCm: comp,
      larguraCm: larg,
      linearBordaM: borda,
      linearSaiaM: saia,
      linearFrontaoM: frontao,
      qtdRecortes: recortes,
      qtdCubas: cubas,
      precoM2: selected.precoM2,
      precoLinear: selected.precoLinear,
      precoRecorte: 180,
      precoCuba: 450,
    });
  }, [selected, comp, larg, borda, saia, frontao, recortes, cubas]);

  const total =
    preview &&
    Math.round(
      (preview.total * (1 - desconto / 100) + frete + instalacao) * 100,
    ) / 100;

  const sim = precoMinimoM2({
    custoChapaM2: 220,
    perdaPct: 10,
    despesasFixasM2: 40,
    impostosPct: 12,
    comissaoPct: 3,
    taxaCartaoPct: 2,
    margemPct: 25,
  });

  return (
    <section className="rp-card grid gap-4 p-4 lg:grid-cols-[1.4fr_0.8fr]">
      <form action={action} className="grid gap-3 sm:grid-cols-2">
        <h2 className="font-display text-xl font-black uppercase sm:col-span-2">
          Novo orçamento
        </h2>
        <label className="grid gap-1 sm:col-span-2">
          <span className="font-mono-label text-[var(--muted)]">Negócio</span>
          <select className="rp-input" name="negocioId" defaultValue="">
            <option value="">— avulso —</option>
            {negocios.map((n) => (
              <option key={n.id} value={n.id}>
                {n.titulo}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Ambiente</span>
          <select className="rp-input" name="ambiente" defaultValue="Cozinha">
            <option>Cozinha</option>
            <option>Banheiro</option>
            <option>Área gourmet</option>
            <option>Escada</option>
            <option>Soleiras</option>
          </select>
        </label>
        <label className="grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Tipo de peça</span>
          <input className="rp-input" name="tipoPeca" defaultValue="Bancada" />
        </label>
        <label className="grid gap-1 sm:col-span-2">
          <span className="font-mono-label text-[var(--muted)]">Material / tabela</span>
          <select
            className="rp-input"
            value={precoId}
            onChange={(e) => setPrecoId(e.target.value)}
          >
            {precos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} — {brl(p.precoM2)}/m²
              </option>
            ))}
          </select>
          <input type="hidden" name="material" value={selected?.nome || ""} />
          <input type="hidden" name="acabamento" value="Polido" />
          <input type="hidden" name="precoM2" value={selected?.precoM2 || 0} />
          <input type="hidden" name="precoLinear" value={selected?.precoLinear || 0} />
        </label>
        <label className="grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Comprimento (cm)</span>
          <input
            className="rp-input"
            type="number"
            name="comprimentoCm"
            value={comp}
            onChange={(e) => {
              const v = Number(e.target.value);
              setComp(v);
              setBorda(periimetroLinearM(v, larg));
            }}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Largura (cm)</span>
          <input
            className="rp-input"
            type="number"
            name="larguraCm"
            value={larg}
            onChange={(e) => {
              const v = Number(e.target.value);
              setLarg(v);
              setBorda(periimetroLinearM(comp, v));
            }}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Linear borda (m)</span>
          <input
            className="rp-input"
            type="number"
            step="0.01"
            name="linearBordaM"
            value={borda}
            onChange={(e) => setBorda(Number(e.target.value))}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Saia (m)</span>
          <input
            className="rp-input"
            type="number"
            step="0.01"
            name="linearSaiaM"
            value={saia}
            onChange={(e) => setSaia(Number(e.target.value))}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Frontão (m)</span>
          <input
            className="rp-input"
            type="number"
            step="0.01"
            name="linearFrontaoM"
            value={frontao}
            onChange={(e) => setFrontao(Number(e.target.value))}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Recortes</span>
          <input
            className="rp-input"
            type="number"
            name="qtdRecortes"
            value={recortes}
            onChange={(e) => setRecortes(Number(e.target.value))}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Cubas</span>
          <input
            className="rp-input"
            type="number"
            name="qtdCubas"
            value={cubas}
            onChange={(e) => setCubas(Number(e.target.value))}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Frete</span>
          <input
            className="rp-input"
            type="number"
            name="frete"
            value={frete}
            onChange={(e) => setFrete(Number(e.target.value))}
          />
        </label>
        <label className="grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Instalação</span>
          <input
            className="rp-input"
            type="number"
            name="instalacao"
            value={instalacao}
            onChange={(e) => setInstalacao(Number(e.target.value))}
          />
        </label>
        {showMargin ? (
          <label className="grid gap-1">
            <span className="font-mono-label text-[var(--muted)]">Desconto %</span>
            <input
              className="rp-input"
              type="number"
              name="descontoPct"
              value={desconto}
              onChange={(e) => setDesconto(Number(e.target.value))}
            />
          </label>
        ) : (
          <input type="hidden" name="descontoPct" value={0} />
        )}
        <div className="sm:col-span-2">
          <button className="rp-btn rp-btn-primary" type="submit">
            Salvar orçamento
          </button>
        </div>
      </form>

      <aside className="grid gap-3 self-start rounded-lg border border-white/10 bg-[rgba(20,26,49,0.6)] p-4">
        <div className="font-mono-label text-[var(--quartz)]">Prévia do cálculo</div>
        {preview ? (
          <>
            <p className="text-sm text-[var(--muted)]">
              Área c/ perda 10%: <b className="text-[var(--bone)]">{preview.areaM2} m²</b>
            </p>
            <p className="text-sm text-[var(--muted)]">
              Base limpa: {areaM2(comp, larg, 0)} m²
            </p>
            <p className="text-sm text-[var(--muted)]">
              Linear total: {preview.linearTotalM} m
            </p>
            {showMargin ? (
              <>
                <p className="text-sm text-[var(--muted)]">Peça: {brl(preview.total)}</p>
                <p className="font-display text-3xl font-black text-[var(--quartz)]">
                  {brl(total || 0)}
                </p>
                <p className="text-xs text-[var(--muted)]">
                  Simulador m² mínimo sugerido: {sim ? brl(sim) : "—"}
                </p>
              </>
            ) : (
              <p className="text-sm text-[var(--muted)]">Valores ocultos para seu perfil.</p>
            )}
          </>
        ) : (
          <p className="text-sm text-[var(--muted)]">Cadastre uma tabela de preços.</p>
        )}
      </aside>
    </section>
  );
}
