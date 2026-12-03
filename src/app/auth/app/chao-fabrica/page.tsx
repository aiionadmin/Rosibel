import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { apontarPecaAction } from "../producao/actions";
import { getOperadorFromPin, pinLogoutAction } from "./pin/actions";
import { QrEtiqueta } from "@/components/producao/QrEtiqueta";
import { QrScanner } from "@/components/producao/QrScanner";
import { bloquearApontamentoPorFerias } from "@/lib/ferias-producao";

const POSTOS = ["SEPARACAO", "CORTE", "POLIBORDA", "FUROS", "MEIA_ESQUADRIA", "MONTAGEM", "POLIMENTO"];

export default async function ChaoFabricaPage({
  searchParams,
}: {
  searchParams: Promise<{ posto?: string; qr?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "chao-fabrica")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const operador = await getOperadorFromPin(session.empresaId);
  if (!operador && session.perfil === "OPERADOR") {
    redirect("/auth/app/chao-fabrica/pin");
  }
  const feriasBlock = bloquearApontamentoPorFerias(operador);

  const sp = await searchParams;
  const posto = sp.posto || "CORTE";

  let pecas = await prisma.opPeca.findMany({
    where: {
      etapaAtual: posto,
      status: { in: ["PENDENTE", "EM_ANDAMENTO", "PROBLEMA"] },
      op: { empresaId: session.empresaId },
    },
    include: { op: { include: { pedido: true } } },
    orderBy: { op: { prioridade: "asc" } },
  });

  if (sp.qr) {
    const byId = await prisma.opPeca.findFirst({
      where: { id: sp.qr, op: { empresaId: session.empresaId } },
      include: { op: { include: { pedido: true } } },
    });
    if (byId) pecas = [byId];
  }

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
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black uppercase">Chão de fábrica</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {operador ? `Operador: ${operador.nome}` : "Sessão gerente (sem PIN)"} · QR + botões grandes
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/auth/app/chao-fabrica/pin" className="rp-btn rp-btn-ghost text-xs">
            Trocar PIN
          </Link>
          {operador ? (
            <form action={pinLogoutAction}>
              <button className="rp-btn rp-btn-ghost text-xs" type="submit">
                Sair PIN
              </button>
            </form>
          ) : null}
        </div>
      </header>

      <div className="rp-card grid gap-3 p-3">
        <form className="flex flex-wrap items-end gap-2" method="get">
          <label className="grid flex-1 gap-1">
            <span className="font-mono-label text-[var(--muted)]">Abrir por QR / ID da peça</span>
            <input className="rp-input" name="qr" placeholder="Cole o ID ou escaneie" defaultValue={sp.qr || ""} />
          </label>
          <input type="hidden" name="posto" value={posto} />
          <button className="rp-btn rp-btn-primary" type="submit">
            Abrir
          </button>
        </form>
        <QrScanner posto={posto} />
      </div>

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
            <article key={peca.id} className="rp-card grid gap-4 p-5 lg:grid-cols-[1fr_auto]">
              <div>
                <div className="font-mono-label text-[var(--quartz)]">
                  {peca.op.numero} · {peca.op.pedido.numero}
                </div>
                <h2 className="font-display mt-1 text-3xl font-black uppercase">{peca.descricao}</h2>
                <p className="mt-1 text-[var(--muted)]">
                  {peca.material} · {peca.comprimentoCm}×{peca.larguraCm} cm · {peca.status} ·{" "}
                  {peca.etapaAtual}
                </p>
                {feriasBlock.bloqueado ? (
                  <p className="mt-4 text-sm text-red-300" role="alert">
                    {feriasBlock.motivo}
                  </p>
                ) : (
                  <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                    {(["INICIAR", "PAUSAR", "FEITO", "PROBLEMA"] as const).map((a) => (
                      <form key={a} action={apontarPecaAction.bind(null, peca.id, a)}>
                        {a === "PROBLEMA" ? <input type="hidden" name="motivo" value="Quebra" /> : null}
                        <button
                          type="submit"
                          className={`rp-btn w-full py-5 text-lg ${a === "FEITO" ? "rp-btn-primary" : "rp-btn-ghost"}`}
                        >
                          {a}
                        </button>
                      </form>
                    ))}
                  </div>
                )}
              </div>
              <QrEtiqueta value={peca.id} label={`${peca.op.numero}/${peca.descricao}`} />
            </article>
          ))
        )}
      </div>
    </div>
  );
}
