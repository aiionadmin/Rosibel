import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess, canSeeFinance } from "@/lib/rbac";
import { KanbanBoard } from "@/components/kanban/KanbanBoard";
import { KanbanRealtimeBadge } from "@/components/kanban/KanbanRealtimeBadge";
import { createLeadAction } from "./actions";

export default async function KanbanPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "kanban")) {
    return <p className="text-[var(--muted)]">Sem permissão para o Kanban.</p>;
  }

  const [etapas, negocios] = await Promise.all([
    prisma.etapaKanban.findMany({
      where: { empresaId: session.empresaId, ativo: true },
      orderBy: { ordem: "asc" },
    }),
    prisma.negocio.findMany({
      where: { empresaId: session.empresaId, deletedAt: null },
      include: { contato: true, responsavel: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return (
    <div className="grid gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black uppercase tracking-wide">
            Kanban mestre
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Do lead à entrega — um cartão, histórico completo, persistido.
          </p>
          <div className="mt-3">
            <KanbanRealtimeBadge />
          </div>
        </div>
        <details className="rp-card p-3">
          <summary className="cursor-pointer font-mono-label text-[var(--quartz)]">
            + Novo lead
          </summary>
          <form action={createLeadAction} className="mt-3 grid min-w-[260px] gap-2">
            <input className="rp-input" name="nome" placeholder="Nome" required />
            <input className="rp-input" name="telefone" placeholder="Telefone" required />
            <input className="rp-input" name="cidade" placeholder="Cidade" />
            <input className="rp-input" name="titulo" placeholder="Título do negócio" />
            <select className="rp-input" name="origem" defaultValue="Balcão">
              <option>Balcão</option>
              <option>Site</option>
              <option>ORKAI WhatsApp</option>
              <option>Google Ads</option>
              <option>Meta Ads</option>
              <option>Indicação</option>
              <option>Telefone</option>
            </select>
            <button className="rp-btn rp-btn-primary" type="submit">
              Criar
            </button>
          </form>
        </details>
      </header>

      <KanbanBoard
        canSeeFinance={canSeeFinance(session.perfil)}
        etapas={etapas.map((e) => ({
          id: e.id,
          nome: e.nome,
          codigo: e.codigo,
          cor: e.cor,
          ordem: e.ordem,
          lateral: e.lateral,
          setor: e.setor,
        }))}
        cards={negocios.map((n) => ({
          id: n.id,
          titulo: n.titulo,
          etapaId: n.etapaId,
          tipoPeca: n.tipoPeca,
          material: n.material,
          valor: n.valor,
          origem: n.origem,
          cidade: n.cidade,
          qualificado: n.qualificado,
          dataPrometida: n.dataPrometida?.toISOString() ?? null,
          etapaEntradaEm: n.etapaEntradaEm.toISOString(),
          contatoNome: n.contato?.nome ?? null,
          responsavelNome: n.responsavel?.nome ?? null,
        }))}
      />
    </div>
  );
}
