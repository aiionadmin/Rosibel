import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess, canSeeMargins } from "@/lib/rbac";
import { brl } from "@/lib/format";
import {
  acceptOrcamentoAction,
  createOrcamentoAction,
  sendOrcamentoAction,
} from "./actions";
import { OrcamentoForm } from "@/components/orcamento/OrcamentoForm";
import { BancadaEditor } from "@/components/orcamento/BancadaEditor";

export default async function OrcamentosPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "orcamentos")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const [orcs, negocios, precos] = await Promise.all([
    prisma.orcamento.findMany({
      where: { empresaId: session.empresaId, deletedAt: null },
      include: { pecas: true, negocio: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.negocio.findMany({
      where: { empresaId: session.empresaId, deletedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 50,
    }),
    prisma.tabelaPreco.findMany({ where: { empresaId: session.empresaId, ativo: true } }),
  ]);

  const showMargin = canSeeMargins(session.perfil);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Orçamentos</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Calculadora sob medida: m², linear, recortes, cubas, frete e instalação.
        </p>
      </header>

      <p className="text-xs text-[var(--muted)]">
        Orçamento expresso por foto/áudio (IA): TODO — requer ORKAI/API externa. Use o editor de bancada abaixo.
      </p>

      <BancadaEditor
        precoM2={precos[0]?.precoM2 ?? 890}
        precoLinear={precos[0]?.precoLinear ?? 120}
      />

      <OrcamentoForm
        action={createOrcamentoAction}
        negocios={negocios.map((n) => ({ id: n.id, titulo: n.titulo }))}
        precos={precos.map((p) => ({
          id: p.id,
          nome: p.nome,
          precoM2: p.precoM2,
          precoLinear: p.precoLinear,
        }))}
        showMargin={showMargin}
      />

      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-3 text-xl font-black uppercase">Lista</h2>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Número</th>
              <th>Negócio</th>
              <th>Status</th>
              <th>Peças</th>
              {showMargin ? <th>Total</th> : null}
              <th>Link / PDF</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {orcs.map((o) => (
              <tr key={o.id}>
                <td>
                  {o.numero}
                  <span className="text-[var(--muted)]"> v{o.versao}</span>
                </td>
                <td>{o.negocio?.titulo || "—"}</td>
                <td>{o.status}</td>
                <td>{o.pecas.length}</td>
                {showMargin ? <td>{brl(o.total)}</td> : null}
                <td className="text-xs">
                  {o.tokenPublico ? (
                    <div className="grid gap-1">
                      <a className="text-[var(--quartz)]" href={`/o/${o.tokenPublico}`} target="_blank" rel="noreferrer">
                        Link público
                      </a>
                      <a className="text-[var(--muted)]" href={`/o/${o.tokenPublico}/pdf`} target="_blank" rel="noreferrer">
                        PDF / impressão
                      </a>
                    </div>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="flex flex-wrap gap-2">
                  {o.status === "RASCUNHO" ? (
                    <form action={sendOrcamentoAction.bind(null, o.id)}>
                      <button className="rp-btn rp-btn-ghost px-3 py-1 text-xs" type="submit">
                        Enviar
                      </button>
                    </form>
                  ) : null}
                  {o.status === "ENVIADO" ? (
                    <form action={acceptOrcamentoAction.bind(null, o.id)}>
                      <button className="rp-btn rp-btn-primary px-3 py-1 text-xs" type="submit">
                        Aceitar → pedido
                      </button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
