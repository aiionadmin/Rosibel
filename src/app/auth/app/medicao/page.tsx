import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { createMedicaoAction } from "./actions";
import { CroquiPad } from "@/components/medicao/CroquiPad";
import { OfflineMedicaoBar } from "@/components/medicao/OfflineMedicao";
import { SignaturePad } from "@/components/medicao/SignaturePad";

export default async function MedicaoPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "medicao")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const empresaId = session.empresaId;
  const [negocios, medicoes] = await Promise.all([
    prisma.negocio.findMany({
      where: {
        empresaId,
        etapa: { codigo: { in: ["FECHADO", "MEDICAO", "PROJETO"] } },
        deletedAt: null,
      },
      include: { contato: true, etapa: true },
      orderBy: { dataPrometida: "asc" },
    }),
    prisma.medicao.findMany({
      where: { empresaId },
      include: { negocio: { include: { contato: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-black uppercase">Medição técnica</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Ficha de campo + croqui na tela + assinatura do cliente.
        </p>
      </header>

      <OfflineMedicaoBar formId="form-medicao" />

      <form
        id="form-medicao"
        action={createMedicaoAction}
        className="rp-card grid gap-4 p-4 lg:grid-cols-2"
      >
        <div className="grid gap-3 self-start">
          <h2 className="font-display text-xl font-black uppercase">Nova ficha</h2>
          <label className="grid gap-1">
            <span className="font-mono-label text-[var(--muted)]">Negócio</span>
            <select className="rp-input" name="negocioId" required>
              {negocios.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.titulo} · {n.contato?.nome || "—"}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1">
            <span className="font-mono-label text-[var(--muted)]">Agendada para</span>
            <input className="rp-input" type="datetime-local" name="agendadaPara" />
          </label>
          <label className="grid gap-1">
            <span className="font-mono-label text-[var(--muted)]">Peça</span>
            <input className="rp-input" name="pecaNome" defaultValue="Bancada" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1">
              <span className="font-mono-label text-[var(--muted)]">Comp. cm</span>
              <input className="rp-input" type="number" name="comp" defaultValue={280} />
            </label>
            <label className="grid gap-1">
              <span className="font-mono-label text-[var(--muted)]">Larg. cm</span>
              <input className="rp-input" type="number" name="larg" defaultValue={65} />
            </label>
          </div>
          <label className="grid gap-1">
            <span className="font-mono-label text-[var(--muted)]">Obs. peça</span>
            <input className="rp-input" name="pecaObs" placeholder="Esquadro, desnível…" />
          </label>
          <div className="flex flex-wrap gap-4 text-sm text-[var(--muted)]">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="armarios" /> Armários instalados
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="hidraulica" /> Pontos hidráulicos ok
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="acessoOk" /> Acesso ok
            </label>
          </div>
          <label className="grid gap-1">
            <span className="font-mono-label text-[var(--muted)]">Nome do cliente</span>
            <input className="rp-input" name="assinaturaCliente" placeholder="Quem assina" />
          </label>
          <div>
            <div className="font-mono-label mb-1 text-[var(--muted)]">Assinatura (canvas)</div>
            <SignaturePad name="assinaturaDataUrl" />
          </div>
          <label className="grid gap-1">
            <span className="font-mono-label text-[var(--muted)]">Observações</span>
            <textarea className="rp-input" name="observacoes" rows={2} />
          </label>
          <label className="grid gap-1">
            <span className="font-mono-label text-[var(--muted)]">Fotos (offline: ficam na fila)</span>
            <input className="rp-input" type="file" name="fotos" accept="image/*" multiple capture="environment" />
          </label>
          <button className="rp-btn rp-btn-primary" type="submit">
            Salvar medição
          </button>
          <p className="text-xs text-[var(--muted)]">
            Sem rede: use “Salvar offline”. Ao voltar online, a fila sincroniza sozinha.
          </p>
        </div>
        <div>
          <div className="font-mono-label mb-2 text-[var(--quartz)]">Croqui</div>
          <CroquiPad />
        </div>
      </form>

      <section className="grid gap-3">
        <h2 className="font-display text-xl font-black uppercase">Registros</h2>
        {medicoes.map((m) => {
          const medidas = m.medidasJson ? (JSON.parse(m.medidasJson) as { pecas: { nome: string; comp: number; larg: number }[] }) : null;
          return (
            <article key={m.id} className="rp-card grid gap-3 p-4 md:grid-cols-[1fr_auto]">
              <div>
                <h3 className="font-semibold">{m.negocio.titulo}</h3>
                <p className="text-sm text-[var(--muted)]">
                  {m.negocio.contato?.nome || "—"} · {m.status}
                  {m.assinaturaCliente ? ` · assinado: ${m.assinaturaCliente}` : ""}
                </p>
                {medidas?.pecas?.map((p, i) => (
                  <p key={i} className="mt-1 text-sm">
                    {p.nome}: {p.comp}×{p.larg} cm
                  </p>
                ))}
              </div>
              {m.croquiDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.croquiDataUrl} alt="Croqui" className="h-28 w-auto rounded border border-white/10" />
              ) : null}
            </article>
          );
        })}
      </section>

      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-2 text-lg font-black uppercase">Agenda (fila)</h2>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Negócio</th>
              <th>Cliente</th>
              <th>Etapa</th>
              <th>Prometida</th>
            </tr>
          </thead>
          <tbody>
            {negocios.map((n) => (
              <tr key={n.id}>
                <td>{n.titulo}</td>
                <td>{n.contato?.nome || "—"}</td>
                <td>{n.etapa.nome}</td>
                <td>{n.dataPrometida ? n.dataPrometida.toLocaleDateString("pt-BR") : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
