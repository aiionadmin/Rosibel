import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess, canSeeRh } from "@/lib/rbac";
import { brl } from "@/lib/format";
import {
  ajustarBonusOnusAction,
  baterPontoAction,
  createFuncionarioAction,
  updateAsoFeriasAction,
} from "./actions";
import { capacidadeProducao } from "@/lib/ferias-producao";
import { GovStubPanel } from "@/components/GovStubPanel";

export default async function RhPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "rh") || !canSeeRh(session.perfil)) {
    return <p className="text-[var(--muted)]">Dados de RH restritos.</p>;
  }

  const [funcs, pontos] = await Promise.all([
    prisma.funcionario.findMany({
      where: { empresaId: session.empresaId, deletedAt: null },
      include: { epiEntregas: true },
      orderBy: { nome: "asc" },
    }),
    prisma.pontoRegistro.findMany({
      where: { empresaId: session.empresaId },
      include: { funcionario: true },
      orderBy: { registradoEm: "desc" },
      take: 30,
    }),
  ]);
  const cap = capacidadeProducao(funcs);

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black uppercase">RH</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Funcionários, ponto, EPIs.</p>
        </div>
        <a className="rp-btn rp-btn-ghost text-sm" href="/auth/app/rh/esocial">
          Envelope eSocial (stub)
        </a>
      </header>
      <GovStubPanel modulo="rh" />

      <form action={createFuncionarioAction} className="rp-card grid gap-2 p-4 sm:grid-cols-3">
        <input className="rp-input" name="nome" placeholder="Nome" required />
        <input className="rp-input" name="cargo" placeholder="Cargo" required />
        <input className="rp-input" name="setor" placeholder="Setor" required />
        <input className="rp-input" name="salario" type="number" placeholder="Salário" />
        <input className="rp-input" name="pin" placeholder="PIN 4 dígitos" maxLength={4} />
        <button className="rp-btn rp-btn-primary" type="submit">
          Incluir
        </button>
      </form>

      <section className="rp-card p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Bater ponto</h2>
        <form action={baterPontoAction} className="flex flex-wrap gap-2">
          <select className="rp-input max-w-xs" name="funcionarioId" required>
            {funcs.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
          <select className="rp-input max-w-[200px]" name="tipo" defaultValue="ENTRADA">
            <option value="ENTRADA">Entrada</option>
            <option value="SAIDA">Saída</option>
            <option value="INTERVALO_INICIO">Intervalo início</option>
            <option value="INTERVALO_FIM">Intervalo fim</option>
          </select>
          <button className="rp-btn rp-btn-primary" type="submit">
            Registrar
          </button>
        </form>
        <p className="mt-2 text-xs text-[var(--muted)]">TODO: importação do relógio de ponto / eSocial.</p>
      </section>

      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Funcionários</h2>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Cargo</th>
              <th>Setor</th>
              <th>Salário</th>
              <th>EPIs</th>
              <th>PIN</th>
              <th>ASO</th>
              <th>Férias</th>
              <th>Bônus/ônus</th>
            </tr>
          </thead>
          <tbody>
            {funcs.map((f) => (
              <tr key={f.id}>
                <td>{f.nome}</td>
                <td>{f.cargo}</td>
                <td>{f.setor}</td>
                <td>{brl(f.salario)}</td>
                <td>{f.epiEntregas.length}</td>
                <td>{f.pin ? "••••" : "—"}</td>
                <td>{f.asoValidade ? f.asoValidade.toLocaleDateString("pt-BR") : "—"}</td>
                <td>
                  {f.feriasIni && f.feriasFim
                    ? `${f.feriasIni.toLocaleDateString("pt-BR")} → ${f.feriasFim.toLocaleDateString("pt-BR")}`
                    : "—"}
                </td>
                <td>{brl(f.bonusOnus || 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Produção agora: capacidade {Math.round(cap.capacidade * 100)}%
          {cap.nomesAfastados.length ? ` · afastados: ${cap.nomesAfastados.join(", ")}` : ""}
        </p>
      </section>

      <section className="rp-card p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Bônus / ônus</h2>
        <form action={ajustarBonusOnusAction} className="flex flex-wrap gap-2">
          <select className="rp-input max-w-xs" name="funcionarioId" required>
            {funcs.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
          <input className="rp-input max-w-[140px]" name="delta" type="number" step="0.01" placeholder="+/- R$" required />
          <button className="rp-btn rp-btn-primary" type="submit">
            Lançar
          </button>
        </form>
      </section>

      <section className="rp-card p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">ASO / férias</h2>
        <form action={updateAsoFeriasAction} className="grid gap-2 sm:grid-cols-4">
          <select className="rp-input" name="funcionarioId" required>
            {funcs.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
          <input className="rp-input" name="asoValidade" type="date" title="Validade ASO" />
          <input className="rp-input" name="feriasIni" type="date" title="Férias início" />
          <input className="rp-input" name="feriasFim" type="date" title="Férias fim" />
          <button className="rp-btn rp-btn-primary" type="submit">
            Salvar
          </button>
        </form>
        <p className="mt-2 text-xs text-[var(--muted)]">
          Férias coletivas ↔ bloqueio de produção / eSocial / bônus-ônus: TODO.
        </p>
      </section>

      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Últimos pontos</h2>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Quando</th>
              <th>Funcionário</th>
              <th>Tipo</th>
              <th>Origem</th>
            </tr>
          </thead>
          <tbody>
            {pontos.map((p) => (
              <tr key={p.id}>
                <td>{p.registradoEm.toLocaleString("pt-BR")}</td>
                <td>{p.funcionario.nome}</td>
                <td>{p.tipo}</td>
                <td>{p.origem}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
