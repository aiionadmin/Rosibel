import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import {
  aprovarPlanoAction,
  otimizarNfpAction,
  otimizarNfpConcavoAction,
  otimizarNfpGeometricoAction,
  otimizarPlanoAction,
} from "./actions";
import { PlanoMesa } from "@/components/plano/PlanoMesa";

type PlanoDados = {
  chapa: { w: number; h: number };
  pecas: {
    id: string;
    x: number;
    y: number;
    w: number;
    h: number;
    label?: string;
    polygon?: { x: number; y: number }[];
  }[];
  sheets?: number;
  unplaced?: string[];
  defects?: { x: number; y: number; w: number; h: number }[];
  grainAxis?: "x" | "y" | "none";
  algoritmo?: string;
  mmExport?: string;
};

export default async function PlanoCortePage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "plano-corte")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const planos = await prisma.planoCorte.findMany({
    where: { empresaId: session.empresaId },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Plano de corte</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Etapa 2: otimização · Etapa 3: arrastar/girar, veio, defeitos, export DXF
        </p>
      </header>

      <form action={otimizarPlanoAction} className="rp-card grid gap-2 p-4 sm:grid-cols-4">
        <h2 className="font-display text-lg font-black uppercase sm:col-span-4">Otimizar retângulos (etapa 2)</h2>
        <input className="rp-input" name="nome" defaultValue="Plano automático" placeholder="Nome" />
        <input className="rp-input" name="sheetW" type="number" defaultValue={290} placeholder="Chapa W cm" />
        <input className="rp-input" name="sheetH" type="number" defaultValue={180} placeholder="Chapa H cm" />
        <button className="rp-btn rp-btn-primary" type="submit">
          Gerar cenário
        </button>
      </form>

      <form action={otimizarNfpAction} className="rp-card grid gap-2 p-4 sm:grid-cols-4">
        <h2 className="font-display text-lg font-black uppercase sm:col-span-4">
          Formas livres (grid bottom-left)
        </h2>
        <p className="text-xs text-[var(--muted)] sm:col-span-4">
          Colisão poligonal em grade. Bom para demo rápida.
        </p>
        <input className="rp-input" name="nome" defaultValue="Plano NFP starter" placeholder="Nome" />
        <input className="rp-input" name="sheetW" type="number" defaultValue={320} />
        <input className="rp-input" name="sheetH" type="number" defaultValue={200} />
        <button className="rp-btn rp-btn-primary" type="submit">
          Gerar NFP grid
        </button>
      </form>

      <form action={otimizarNfpGeometricoAction} className="rp-card grid gap-2 p-4 sm:grid-cols-4">
        <h2 className="font-display text-lg font-black uppercase sm:col-span-4">
          NFP Minkowski (convex approx) + export mm
        </h2>
        <p className="text-xs text-[var(--muted)] sm:col-span-4">
          Soma de Minkowski no hull convexo + validação poligonal.
        </p>
        <input className="rp-input" name="nome" defaultValue="Plano NFP Minkowski" />
        <input className="rp-input" name="sheetW" type="number" defaultValue={320} />
        <input className="rp-input" name="sheetH" type="number" defaultValue={200} />
        <button className="rp-btn rp-btn-primary" type="submit">
          Gerar NFP geométrico
        </button>
      </form>

      <form action={otimizarNfpConcavoAction} className="rp-card grid gap-2 p-4 sm:grid-cols-4">
        <h2 className="font-display text-lg font-black uppercase sm:col-span-4">
          NFP côncavo starter (ear-clip)
        </h2>
        <p className="text-xs text-[var(--muted)] sm:col-span-4">
          Decompõe L/U em convexos, NFP por partes, colisão no polígono original. Industrial com furos: TODO.
        </p>
        <input className="rp-input" name="nome" defaultValue="Plano NFP côncavo" />
        <input className="rp-input" name="sheetW" type="number" defaultValue={340} />
        <input className="rp-input" name="sheetH" type="number" defaultValue={220} />
        <button className="rp-btn rp-btn-primary" type="submit">
          Gerar NFP côncavo
        </button>
      </form>

      {planos.map((pl) => {
        const dados = pl.dadosJson
          ? (JSON.parse(pl.dadosJson) as PlanoDados)
          : null;
        const defects = dados?.defects?.length
          ? dados.defects
          : [{ x: 240, y: 20, w: 30, h: 25 }];
        return (
          <article key={pl.id} className="rp-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-black uppercase">{pl.nome}</h2>
              <div className="flex items-center gap-3">
                <span className="font-mono-label text-[var(--quartz)]">
                  {pl.status} · {pl.aproveitamento}%
                  {dados?.sheets ? ` · ${dados.sheets} chapa(s)` : ""}
                  {dados?.algoritmo ? ` · ${dados.algoritmo}` : ""}
                </span>
                {pl.status === "RASCUNHO" ? (
                  <form action={aprovarPlanoAction.bind(null, pl.id)}>
                    <button className="rp-btn rp-btn-primary px-3 py-1 text-xs" type="submit">
                      Aprovar
                    </button>
                  </form>
                ) : null}
              </div>
            </div>
            {dados ? (
              <div className="mt-4">
                <PlanoMesa
                  sheetW={dados.chapa.w}
                  sheetH={dados.chapa.h}
                  initial={dados.pecas.map((p) => ({
                    id: p.id,
                    x: p.x,
                    y: p.y,
                    w: p.w,
                    h: p.h,
                    label: p.label,
                    polygon: p.polygon,
                  }))}
                  grainAxis={dados.grainAxis || "x"}
                  defects={defects}
                />
              </div>
            ) : null}
            {dados?.unplaced?.length ? (
              <p className="mt-2 text-xs text-red-300">Sem encaixe: {dados.unplaced.join(", ")}</p>
            ) : null}
            {dados?.mmExport ? (
              <pre className="mt-3 max-h-40 overflow-auto rounded border border-white/10 bg-black/30 p-3 font-mono text-[0.65rem] text-[var(--muted)]">
                {dados.mmExport}
              </pre>
            ) : null}
            <p className="mt-2 text-xs text-[var(--muted)]">
              Vermelho = sobre defeito. Export mm acima quando gerado via NFP Minkowski.
            </p>
          </article>
        );
      })}
    </div>
  );
}
