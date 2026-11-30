import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess, canSeeFinance } from "@/lib/rbac";
import { brl } from "@/lib/format";
import { createChapaAction, liberarChapaAction, reservarChapaAction } from "./actions";
import { QrEtiqueta } from "@/components/producao/QrEtiqueta";

export default async function EstoquePage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "estoque")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const [chapas, retalhos, insumos, materiais] = await Promise.all([
    prisma.chapa.findMany({
      where: { empresaId: session.empresaId, deletedAt: null },
      include: { material: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.retalho.findMany({
      where: { empresaId: session.empresaId },
      include: { material: true },
    }),
    prisma.insumo.findMany({ where: { empresaId: session.empresaId } }),
    prisma.material.findMany({ where: { empresaId: session.empresaId, ativo: true } }),
  ]);

  const showCusto = canSeeFinance(session.perfil);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Estoque</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Chapas unitárias, retalhos e insumos.
        </p>
      </header>

      <form action={createChapaAction} className="rp-card grid gap-2 p-4 sm:grid-cols-3 lg:grid-cols-6">
        <h2 className="font-display text-lg font-black uppercase sm:col-span-3 lg:col-span-6">
          Entrada de chapa
        </h2>
        <select className="rp-input" name="materialId" required>
          {materiais.map((m) => (
            <option key={m.id} value={m.id}>
              {m.familia} · {m.nome}
            </option>
          ))}
        </select>
        <input className="rp-input" name="numero" placeholder="Número" required />
        <input className="rp-input" name="lote" placeholder="Lote" />
        <input className="rp-input" name="comprimentoCm" type="number" placeholder="Comp. cm" required />
        <input className="rp-input" name="larguraCm" type="number" placeholder="Larg. cm" required />
        <input className="rp-input" name="localizacao" placeholder="Cavalete" />
        <input className="rp-input" name="custo" type="number" placeholder="Custo" />
        <button className="rp-btn rp-btn-primary" type="submit">
          Cadastrar
        </button>
      </form>

      <section className="rp-card p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Inventário QR (starter)</h2>
        <div className="flex flex-wrap gap-3">
          {chapas.slice(0, 6).map((c) => (
            <QrEtiqueta key={c.id} value={c.id} label={`${c.numero} · ${c.material.nome}`} />
          ))}
        </div>
        <p className="mt-2 text-xs text-[var(--muted)]">
          Vitrine pública de chapas no site institucional: TODO.
        </p>
      </section>

      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Chapas</h2>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Nº</th>
              <th>Material</th>
              <th>Medidas</th>
              <th>Local</th>
              <th>Status</th>
              {showCusto ? <th>Custo</th> : null}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {chapas.map((c) => (
              <tr key={c.id}>
                <td>
                  {c.numero}
                  {c.lote ? <span className="text-[var(--muted)]"> · {c.lote}</span> : null}
                </td>
                <td>{c.material.nome}</td>
                <td>
                  {c.comprimentoCm}×{c.larguraCm}×{c.espessuraMm}mm
                </td>
                <td>{c.localizacao || "—"}</td>
                <td>{c.status}</td>
                {showCusto ? <td>{brl(c.custo)}</td> : null}
                <td>
                  {c.status === "DISPONIVEL" ? (
                    <form action={reservarChapaAction.bind(null, c.id)}>
                      <button className="text-xs text-[var(--quartz)]" type="submit">
                        Reservar
                      </button>
                    </form>
                  ) : c.status === "RESERVADA" ? (
                    <form action={liberarChapaAction.bind(null, c.id)}>
                      <button className="text-xs text-[var(--muted)]" type="submit">
                        Liberar
                      </button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rp-card p-4">
          <h2 className="font-display mb-2 text-xl font-black uppercase">Retalhos</h2>
          <table className="table-erp table-responsive-cards">
            <thead>
              <tr>
                <th>Material</th>
                <th>Medidas</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {retalhos.map((r) => (
                <tr key={r.id}>
                  <td>{r.material.nome}</td>
                  <td>
                    {r.comprimentoCm}×{r.larguraCm}
                  </td>
                  <td>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="rp-card p-4">
          <h2 className="font-display mb-2 text-xl font-black uppercase">Insumos</h2>
          <table className="table-erp table-responsive-cards">
            <thead>
              <tr>
                <th>Item</th>
                <th>Estoque</th>
                <th>Mín.</th>
              </tr>
            </thead>
            <tbody>
              {insumos.map((i) => (
                <tr key={i.id}>
                  <td>{i.nome}</td>
                  <td className={i.estoque <= i.minimo ? "text-red-300" : ""}>
                    {i.estoque} {i.unidade}
                  </td>
                  <td>{i.minimo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
