import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { apontarPecaAction } from "../producao/actions";

const POSTOS = ["SEPARACAO", "CORTE", "POLIBORDA", "FUROS", "MEIA_ESQUADRIA", "MONTAGEM", "POLIMENTO"];

export default async function ChaoFabricaPage({
  searchParams,
}: {
  searchParams: Promise<{ posto?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "chao-fabrica")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const sp = await searchParams;
  const posto = sp.posto || "CORTE";

  const pecas = await prisma.opPeca.findMany({
    where: {
      etapaAtual: posto,
      status: { in: ["PENDENTE", "EM_ANDAMENTO", "PROBLEMA"] },
      op: { empresaId: session.empresaId },
    },
    include: { op: { include: { pedido: true } } },
    orderBy: { op: { prioridade: "asc" } },
  });

  const counts = await Promise.all(
    POSTOS.map(async (p) => ({
      posto: p,
      n: await prisma.opPeca.count({
        where: {
          etapaAtual: p,
          status: { in: ["PENDENTE", "EM_ANDAMENTO"] },
          op: { empresaId: session.empresaId },
        },
      }),
    })),
  );

  return (
    <div className="grid gap-5">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Chão de fábrica</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Tablet: botões grandes · Iniciar / Pausar / Feito / Problema
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-7">
        {counts.map((c) => (
          <a
            key={c.posto}
            href={`/auth/app/chao-fabrica?posto=${c.posto}`}
            className={`rp-card p-4 text-center ${posto === c.posto ? "border-[var(--quartz)]" : ""}`}
          >
            <div className="font-mono-label text-[var(--muted)]">{c.posto}</div>
            <div className="font-display mt-2 text-4xl font-black">{c.n}</div>
          </a>
        ))}
      </div>

      <div className="grid gap-3">
        {pecas.length === 0 ? (
          <p className="text-[var(--muted)]">Nenhuma peça em {posto}.</p>
        ) : (
          pecas.map((peca) => (
            <article key={peca.id} className="rp-card p-5">
              <div className="font-mono-label text-[var(--quartz)]">
                {peca.op.numero} · {peca.op.pedido.numero}
              </div>
              <h2 className="font-display mt-1 text-3xl font-black uppercase">{peca.descricao}</h2>
              <p className="mt-1 text-[var(--muted)]">
                {peca.material} · {peca.comprimentoCm}×{peca.larguraCm} cm · {peca.status}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                {(["INICIAR", "PAUSAR", "FEITO", "PROBLEMA"] as const).map((a) => (
                  <form key={a} action={apontarPecaAction.bind(null, peca.id, a)}>
                    {a === "PROBLEMA" ? (
                      <input type="hidden" name="motivo" value="Quebra" />
                    ) : null}
                    <button
                      type="submit"
                      className={`rp-btn w-full py-5 text-lg ${a === "FEITO" ? "rp-btn-primary" : "rp-btn-ghost"}`}
                    >
                      {a}
                    </button>
                  </form>
                ))}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
