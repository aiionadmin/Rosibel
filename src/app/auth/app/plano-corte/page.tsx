import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { aprovarPlanoAction, otimizarPlanoAction } from "./actions";

type PlanoDados = {
  chapa: { w: number; h: number };
  pecas: { id: string; x: number; y: number; w: number; h: number; label?: string }[];
  sheets?: number;
  unplaced?: string[];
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
          Etapa 1: mesa visual · Etapa 2: otimização retângulos (shelf) · Etapa 3: NFP/veio TODO
        </p>
      </header>

      <form action={otimizarPlanoAction} className="rp-card grid gap-2 p-4 sm:grid-cols-4">
        <h2 className="font-display text-lg font-black uppercase sm:col-span-4">Otimizar (etapa 2)</h2>
        <input className="rp-input" name="nome" defaultValue="Plano automático" placeholder="Nome" />
        <input className="rp-input" name="sheetW" type="number" defaultValue={290} placeholder="Chapa W cm" />
        <input className="rp-input" name="sheetH" type="number" defaultValue={180} placeholder="Chapa H cm" />
        <button className="rp-btn rp-btn-primary" type="submit">
          Gerar cenário
        </button>
        <p className="text-xs text-[var(--muted)] sm:col-span-4">
          Usa peças da fila de OP quando houver; senão demo. Retalho-first e veio contínuo: TODO etapa 3.
        </p>
      </form>

      {planos.map((pl) => {
        const dados = pl.dadosJson ? (JSON.parse(pl.dadosJson) as PlanoDados) : null;
        return (
          <article key={pl.id} className="rp-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-black uppercase">{pl.nome}</h2>
              <div className="flex items-center gap-3">
                <span className="font-mono-label text-[var(--quartz)]">
                  {pl.status} · {pl.aproveitamento}%
                  {dados?.sheets ? ` · ${dados.sheets} chapa(s)` : ""}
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
              <svg
                viewBox={`0 0 ${dados.chapa.w} ${dados.chapa.h}`}
                className="mt-4 w-full max-w-xl rounded border border-white/10 bg-[rgba(20,26,49,.8)]"
              >
                <rect
                  x={0}
                  y={0}
                  width={dados.chapa.w}
                  height={dados.chapa.h}
                  fill="#1e2645"
                  stroke="#bda77d"
                  strokeWidth={2}
                />
                {dados.pecas.map((pc) => (
                  <g key={pc.id}>
                    <rect
                      x={pc.x}
                      y={pc.y}
                      width={pc.w}
                      height={pc.h}
                      fill="rgba(189,167,125,.35)"
                      stroke="#bda77d"
                      strokeWidth={1}
                    />
                    <text x={pc.x + 4} y={pc.y + 14} fill="#f6f3ee" fontSize={10}>
                      {pc.w}×{pc.h}
                    </text>
                  </g>
                ))}
              </svg>
            ) : null}
            {dados?.unplaced?.length ? (
              <p className="mt-2 text-xs text-red-300">Sem encaixe: {dados.unplaced.join(", ")}</p>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
