import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess, canSeeRh } from "@/lib/rbac";
import { brl } from "@/lib/format";
import { createFuncionarioAction } from "./actions";

export default async function RhPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "rh") || !canSeeRh(session.perfil)) {
    return <p className="text-[var(--muted)]">Dados de RH restritos.</p>;
  }
  const funcs = await prisma.funcionario.findMany({
    where: { empresaId: session.empresaId, deletedAt: null },
    include: { epiEntregas: true },
    orderBy: { nome: "asc" },
  });
  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">RH</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Funcionários, EPIs, ponto e férias.</p>
      </header>
      <form action={createFuncionarioAction} className="rp-card grid gap-2 p-4 sm:grid-cols-3">
        <input className="rp-input" name="nome" placeholder="Nome" required />
        <input className="rp-input" name="cargo" placeholder="Cargo" required />
        <input className="rp-input" name="setor" placeholder="Setor" required />
        <input className="rp-input" name="salario" type="number" placeholder="Salário" />
        <input className="rp-input" name="pin" placeholder="PIN 4 dígitos" maxLength={4} />
        <button className="rp-btn rp-btn-primary" type="submit">Incluir</button>
      </form>
      <section className="rp-card overflow-x-auto p-4">
        <table className="table-erp">
          <thead><tr><th>Nome</th><th>Cargo</th><th>Setor</th><th>Salário</th><th>EPIs</th><th>PIN</th></tr></thead>
          <tbody>
            {funcs.map((f) => (
              <tr key={f.id}>
                <td>{f.nome}</td>
                <td>{f.cargo}</td>
                <td>{f.setor}</td>
                <td>{brl(f.salario)}</td>
                <td>{f.epiEntregas.length}</td>
                <td>{f.pin ? "••••" : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-xs text-[var(--muted)]">TODO: ponto/relogio, férias coletivas ligadas à produção, ASO, bônus/ônus.</p>
    </div>
  );
}
