import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { brl } from "@/lib/format";
import { baixarPagarAction, baixarReceberAction } from "./actions";

export default async function FinanceiroPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "financeiro")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }
  const empresaId = session.empresaId;
  const [receber, pagar] = await Promise.all([
    prisma.tituloReceber.findMany({ where: { empresaId }, include: { pedido: true }, orderBy: { vencimento: "asc" } }),
    prisma.tituloPagar.findMany({ where: { empresaId }, orderBy: { vencimento: "asc" } }),
  ]);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Financeiro</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Contas a receber/pagar · comissões · conciliação.</p>
      </header>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rp-card overflow-x-auto p-4">
          <h2 className="font-display mb-2 text-xl font-black uppercase">A receber</h2>
          <table className="table-erp">
            <thead><tr><th>Descrição</th><th>Venc.</th><th>Valor</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {receber.map((t) => (
                <tr key={t.id}>
                  <td>{t.descricao}</td>
                  <td>{t.vencimento.toLocaleDateString("pt-BR")}</td>
                  <td>{brl(t.valor)}</td>
                  <td>{t.status}</td>
                  <td>
                    {t.status === "ABERTO" ? (
                      <form action={baixarReceberAction.bind(null, t.id)}>
                        <button className="text-xs text-[var(--quartz)]" type="submit">Baixar Pix</button>
                      </form>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="rp-card overflow-x-auto p-4">
          <h2 className="font-display mb-2 text-xl font-black uppercase">A pagar</h2>
          <table className="table-erp">
            <thead><tr><th>Descrição</th><th>Venc.</th><th>Valor</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {pagar.map((t) => (
                <tr key={t.id}>
                  <td>{t.descricao}</td>
                  <td>{t.vencimento.toLocaleDateString("pt-BR")}</td>
                  <td>{brl(t.valor)}</td>
                  <td>{t.status}</td>
                  <td>
                    {t.status === "ABERTO" ? (
                      <form action={baixarPagarAction.bind(null, t.id)}>
                        <button className="text-xs text-[var(--quartz)]" type="submit">Pagar</button>
                      </form>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <section className="rp-card p-4 text-sm text-[var(--muted)]">
        <p className="font-mono-label text-[var(--quartz)]">Integrações</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>TODO: Open Finance / OFX — importação de extrato e conciliação automática.</li>
          <li>TODO: Gateway Pix/boleto/cartão com webhook de baixa.</li>
          <li>TODO: Motor de comissões (venda/recebimento/retalho/parceiro) com extrato.</li>
        </ul>
      </section>
    </div>
  );
}
