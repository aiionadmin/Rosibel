import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { DxfViewer } from "@/components/projetos/DxfViewer";
import { Viewer3D } from "@/components/projetos/Viewer3D";
import { CadImportStub } from "@/components/projetos/CadImportStub";
import { compareProjetoVersoes } from "@/lib/cad-stubs";
import { registerCadArquivoAction } from "./actions";

export default async function ProjetosPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "projetos")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const projetos = await prisma.projeto.findMany({
    where: { empresaId: session.empresaId },
    include: { arquivos: true, pedido: true },
    orderBy: { updatedAt: "desc" },
  });

  const byPedido = new Map<string, typeof projetos>();
  for (const p of projetos) {
    const key = p.pedidoId || p.id;
    const list = byPedido.get(key) || [];
    list.push(p);
    byPedido.set(key, list);
  }

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Projetos</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Arquivos por pedido · viewer DXF/3D · stubs CAD (DWG/STEP/SKP).
        </p>
      </header>

      <div className="grid gap-3">
        {projetos.map((p) => (
          <article key={p.id} className="rp-card p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className="font-display text-xl font-black uppercase">{p.nome}</h2>
              <span className="font-mono-label text-[var(--quartz)]">
                {p.status} · v{p.versao}
              </span>
            </div>
            <p className="mt-1 text-sm text-[var(--muted)]">Pedido {p.pedido?.numero || "—"}</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {p.arquivos.map((a) => (
                <li key={a.id} className="rounded border border-white/10 p-3 text-sm">
                  <div className="font-mono-label text-[var(--muted)]">{a.tipo}</div>
                  <div>{a.nome}</div>
                </li>
              ))}
            </ul>
            <form action={registerCadArquivoAction} className="mt-3 grid gap-2 sm:grid-cols-3">
              <input type="hidden" name="projetoId" value={p.id} />
              <input
                className="rp-input"
                name="fileName"
                placeholder="nome.step / .dwg / .dxf"
                required
              />
              <input className="rp-input" name="sizeBytes" type="number" defaultValue={2048} />
              <button className="rp-btn rp-btn-ghost" type="submit">
                Registrar CAD
              </button>
            </form>
          </article>
        ))}
      </div>

      {[...byPedido.values()]
        .filter((list) => list.length >= 2)
        .map((list) => {
          const sorted = [...list].sort((a, b) => a.versao - b.versao);
          const a = sorted[0];
          const b = sorted[sorted.length - 1];
          const diff = compareProjetoVersoes(
            {
              id: a.id,
              versao: a.versao,
              nome: a.nome,
              arquivos: a.arquivos.map((f) => ({ nome: f.nome, tipo: f.tipo })),
            },
            {
              id: b.id,
              versao: b.versao,
              nome: b.nome,
              arquivos: b.arquivos.map((f) => ({ nome: f.nome, tipo: f.tipo })),
            },
          );
          return (
            <section key={a.id + b.id} className="rp-card p-4 text-sm">
              <h2 className="font-display text-lg font-black uppercase">
                Diff versões v{a.versao} → v{b.versao}
              </h2>
              <p className="mt-1 text-[var(--muted)]">{diff.note}</p>
              <ul className="mt-2 space-y-1 text-[var(--muted)]">
                <li>Só em v{a.versao}: {diff.onlyInA.join(", ") || "—"}</li>
                <li>Só em v{b.versao}: {diff.onlyInB.join(", ") || "—"}</li>
                <li>Comuns: {diff.common.join(", ") || "—"}</li>
              </ul>
            </section>
          );
        })}

      <section className="rp-card p-4">
        <CadImportStub />
      </section>
      <section className="rp-card p-4">
        <DxfViewer />
      </section>
      <section className="rp-card p-4">
        <Viewer3D />
      </section>
    </div>
  );
}
