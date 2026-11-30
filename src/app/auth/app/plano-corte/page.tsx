import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "plano-corte")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }
  const empresaId = session.empresaId;

  const planos = await prisma.planoCorte.findMany({ where: { empresaId }, orderBy: { updatedAt: "desc" } });
  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Plano de corte</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Mesa de corte · aproveitamento · retalho automático (etapa 1).</p>
      </header>
      {planos.map((pl) => {
        const dados = pl.dadosJson ? JSON.parse(pl.dadosJson) as { chapa: { w: number; h: number }; pecas: { id: string; x: number; y: number; w: number; h: number }[] } : null;
        return (
          <article key={pl.id} className="rp-card p-4">
            <div className="flex justify-between gap-2">
              <h2 className="font-display text-xl font-black uppercase">{pl.nome}</h2>
              <span className="font-mono-label text-[var(--quartz)]">{pl.status} · {pl.aproveitamento}%</span>
            </div>
            {dados ? (
              <svg viewBox={`0 0 ${dados.chapa.w} ${dados.chapa.h}`} className="mt-4 w-full max-w-xl rounded border border-white/10 bg-[rgba(20,26,49,.8)]">
                <rect x={0} y={0} width={dados.chapa.w} height={dados.chapa.h} fill="#1e2645" stroke="#bda77d" strokeWidth={2} />
                {dados.pecas.map((pc) => (
                  <g key={pc.id}>
                    <rect x={pc.x} y={pc.y} width={pc.w} height={pc.h} fill="rgba(189,167,125,.35)" stroke="#bda77d" strokeWidth={1} />
                    <text x={pc.x + 4} y={pc.y + 14} fill="#f6f3ee" fontSize={10}>{pc.w}×{pc.h}</text>
                  </g>
                ))}
              </svg>
            ) : null}
          </article>
        );
      })}
      <p className="text-xs text-[var(--muted)]">TODO etapa 2/3: otimização automática retângulos, NFP formas livres, veio e export DXF CNC.</p>
    </div>
  );

}
