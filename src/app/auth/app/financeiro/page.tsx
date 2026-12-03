import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { brl } from "@/lib/format";
import {
  baixarPagarAction,
  baixarReceberAction,
  createCentroCustoAction,
  pagarComissaoAction,
} from "./actions";

export default async function FinanceiroPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "financeiro")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }
  const empresaId = session.empresaId;
  const now = new Date();
  const mesIni = new Date(now.getFullYear(), now.getMonth(), 1);
  const mesFim = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  const [receber, pagar, comissoes, regras, centros] = await Promise.all([
    prisma.tituloReceber.findMany({
      where: { empresaId },
      include: { pedido: true },
      orderBy: { vencimento: "asc" },
    }),
    prisma.tituloPagar.findMany({ where: { empresaId }, orderBy: { vencimento: "asc" } }),
    prisma.comissaoLancamento.findMany({
      where: { empresaId },
      include: { pedido: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.comissaoRegra.findMany({ where: { empresaId, ativo: true } }),
    prisma.centroCusto.findMany({ where: { empresaId, ativo: true }, orderBy: { codigo: "asc" } }),
  ]);

  const recebidoMes = receber
    .filter((t) => t.status === "PAGO" && t.pagoEm && t.pagoEm >= mesIni && t.pagoEm <= mesFim)
    .reduce((s, t) => s + t.valor, 0);
  const pagoMes = pagar
    .filter((t) => t.status === "PAGO" && t.pagoEm && t.pagoEm >= mesIni && t.pagoEm <= mesFim)
    .reduce((s, t) => s + t.valor, 0);
  const aReceber = receber.filter((t) => t.status === "ABERTO").reduce((s, t) => s + t.valor, 0);
  const aPagar = pagar.filter((t) => t.status === "ABERTO").reduce((s, t) => s + t.valor, 0);

  // Fluxo projetado próximos 30 dias
  const horizonte = new Date(Date.now() + 30 * 86400000);
  const fluxoIn = receber
    .filter((t) => t.status === "ABERTO" && t.vencimento <= horizonte)
    .reduce((s, t) => s + t.valor, 0);
  const fluxoOut = pagar
    .filter((t) => t.status === "ABERTO" && t.vencimento <= horizonte)
    .reduce((s, t) => s + t.valor, 0);

  // DRE gerencial simplificado
  const receita = recebidoMes;
  const custos = pagoMes;
  const comissoesMes = comissoes
    .filter((c) => c.createdAt >= mesIni)
    .reduce((s, c) => s + c.valor, 0);
  const resultado = receita - custos - comissoesMes;

  return (
    <div className="grid gap-6">
      <header>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-black uppercase">Financeiro</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Contas, comissões, DRE gerencial e fluxo de caixa projetado.
            </p>
          </div>
          <a className="rp-btn rp-btn-primary text-sm" href="/auth/app/financeiro/export">
            Export contábil CSV
          </a>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { l: "Recebido no mês", v: brl(receita) },
          { l: "Pago no mês", v: brl(custos) },
          { l: "A receber", v: brl(aReceber) },
          { l: "A pagar", v: brl(aPagar) },
        ].map((k) => (
          <div key={k.l} className="rp-card p-4">
            <div className="font-mono-label text-[var(--muted)]">{k.l}</div>
            <div className="font-display mt-2 text-3xl font-black">{k.v}</div>
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rp-card p-4">
          <h2 className="font-display mb-2 text-xl font-black uppercase">DRE gerencial (mês)</h2>
          <ul className="space-y-2 text-sm">
            <li className="flex justify-between"><span>Receita (títulos pagos)</span><span>{brl(receita)}</span></li>
            <li className="flex justify-between text-[var(--muted)]"><span>(−) Despesas / compras pagas</span><span>{brl(custos)}</span></li>
            <li className="flex justify-between text-[var(--muted)]"><span>(−) Comissões lançadas</span><span>{brl(comissoesMes)}</span></li>
            <li className="flex justify-between border-t border-white/10 pt-2 text-[var(--quartz)]">
              <span>Resultado</span><span>{brl(resultado)}</span>
            </li>
          </ul>
        </section>
        <section className="rp-card p-4">
          <h2 className="font-display mb-2 text-xl font-black uppercase">Fluxo 30 dias</h2>
          <ul className="space-y-2 text-sm">
            <li className="flex justify-between"><span>Entradas previstas</span><span>{brl(fluxoIn)}</span></li>
            <li className="flex justify-between"><span>Saídas previstas</span><span>{brl(fluxoOut)}</span></li>
            <li className="flex justify-between border-t border-white/10 pt-2 text-[var(--quartz)]">
              <span>Saldo projetado</span><span>{brl(fluxoIn - fluxoOut)}</span>
            </li>
          </ul>
          <p className="mt-3 text-xs text-[var(--muted)]">
            TODO: Open Finance / OFX e baixa automática por webhook de gateway.
          </p>
        </section>
      </div>

      <section className="rp-card p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Centros de custo</h2>
        <form action={createCentroCustoAction} className="mb-3 grid gap-2 sm:grid-cols-4">
          <input className="rp-input" name="codigo" placeholder="Código (ex. 3.1)" required />
          <input className="rp-input" name="nome" placeholder="Nome" required />
          <select className="rp-input" name="tipo" defaultValue="CUSTO">
            <option value="RECEITA">Receita</option>
            <option value="CUSTO">Custo</option>
            <option value="DESPESA">Despesa</option>
          </select>
          <button className="rp-btn rp-btn-primary" type="submit">
            Incluir
          </button>
        </form>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Código</th>
              <th>Nome</th>
              <th>Tipo</th>
            </tr>
          </thead>
          <tbody>
            {centros.map((c) => (
              <tr key={c.id}>
                <td>{c.codigo}</td>
                <td>{c.nome}</td>
                <td>{c.tipo}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-[var(--muted)]">
          Plano de contas completo + export contábil: TODO.
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rp-card overflow-x-auto p-4">
          <h2 className="font-display mb-2 text-xl font-black uppercase">A receber</h2>
          <table className="table-erp table-responsive-cards">
            <thead>
              <tr>
                <th>Descrição</th>
                <th>Venc.</th>
                <th>Valor</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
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
                        <button className="text-xs text-[var(--quartz)]" type="submit">
                          Baixar Pix
                        </button>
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
          <table className="table-erp table-responsive-cards">
            <thead>
              <tr>
                <th>Descrição</th>
                <th>Venc.</th>
                <th>Valor</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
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
                        <button className="text-xs text-[var(--quartz)]" type="submit">
                          Pagar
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

      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Comissões</h2>
        <p className="mb-3 text-xs text-[var(--muted)]">
          Regras ativas:{" "}
          {regras.map((r) => `${r.nome} ${r.percentual}% (${r.base})`).join(" · ") || "nenhuma"}
        </p>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Beneficiário</th>
              <th>Pedido</th>
              <th>Base</th>
              <th>%</th>
              <th>Valor</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {comissoes.map((c) => (
              <tr key={c.id}>
                <td>{c.beneficiario}</td>
                <td>{c.pedido?.numero || "—"}</td>
                <td>{brl(c.baseValor)}</td>
                <td>{c.percentual}%</td>
                <td>{brl(c.valor)}</td>
                <td>{c.status}</td>
                <td>
                  {c.status === "ABERTO" ? (
                    <form action={pagarComissaoAction.bind(null, c.id)}>
                      <button className="text-xs text-[var(--quartz)]" type="submit">
                        Marcar pago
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
