import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { brl } from "@/lib/format";
import {
  createConsentimentoAction,
  createProcessoAction,
  executarExclusaoLgpdAction,
  revogarConsentimentoAction,
  solicitarExclusaoAction,
} from "./actions";
import { GovStubPanel } from "@/components/GovStubPanel";

export default async function JuridicoPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "juridico")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  const [contratos, consentimentos, processos] = await Promise.all([
    prisma.contratoGeral.findMany({
      where: { empresaId: session.empresaId },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.consentimentoLgpd.findMany({
      where: { empresaId: session.empresaId },
      orderBy: { coletadoEm: "desc" },
    }),
    prisma.processoJuridico.findMany({
      where: { empresaId: session.empresaId },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black uppercase">Jurídico</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Contratos, prazos e LGPD.</p>
        </div>
        <a className="rp-btn rp-btn-ghost text-sm" href="/auth/app/juridico/pje">
          Protocolos PJe (stub)
        </a>
      </header>
      <GovStubPanel modulo="juridico" />

      <section className="rp-card overflow-x-auto p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Contratos</h2>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Título</th>
              <th>Tipo</th>
              <th>Partes</th>
              <th>Vigência</th>
              <th>Valor</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {contratos.map((c) => (
              <tr key={c.id}>
                <td>{c.titulo}</td>
                <td>{c.tipo}</td>
                <td>{c.partes || "—"}</td>
                <td>
                  {c.vigenciaIni ? c.vigenciaIni.toLocaleDateString("pt-BR") : "—"}
                  {c.vigenciaFim ? ` → ${c.vigenciaFim.toLocaleDateString("pt-BR")}` : ""}
                </td>
                <td>{c.valor != null ? brl(c.valor) : "—"}</td>
                <td>{c.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rp-card p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">Pasta processual</h2>
        <form action={createProcessoAction} className="mb-3 grid gap-2 sm:grid-cols-3">
          <input className="rp-input" name="titulo" placeholder="Título" required />
          <input className="rp-input" name="numero" placeholder="Nº processo" />
          <input className="rp-input" name="contraparte" placeholder="Contraparte" />
          <select className="rp-input" name="polo" defaultValue="AUTOR">
            <option value="AUTOR">Autor</option>
            <option value="REU">Réu</option>
            <option value="TERCEIRO">Terceiro</option>
          </select>
          <input className="rp-input" name="valorCausa" type="number" placeholder="Valor causa" />
          <input className="rp-input" name="prazoProximo" type="date" />
          <button className="rp-btn rp-btn-primary" type="submit">
            Abrir pasta
          </button>
        </form>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Título</th>
              <th>Nº</th>
              <th>Polo</th>
              <th>Status</th>
              <th>Prazo</th>
            </tr>
          </thead>
          <tbody>
            {processos.map((p) => (
              <tr key={p.id}>
                <td>{p.titulo}</td>
                <td>{p.numero || "—"}</td>
                <td>{p.polo}</td>
                <td>{p.status}</td>
                <td>{p.prazoProximo ? p.prazoProximo.toLocaleDateString("pt-BR") : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-[var(--muted)]">
          Integração tribunal eletrônico / PJe: TODO (API externa).
        </p>
      </section>

      <section className="rp-card p-4">
        <h2 className="font-display mb-2 text-xl font-black uppercase">LGPD · consentimentos</h2>
        <form action={createConsentimentoAction} className="mb-4 grid gap-2 sm:grid-cols-2">
          <input className="rp-input" name="titularNome" placeholder="Titular" required />
          <input className="rp-input" name="titularDoc" placeholder="CPF/CNPJ" />
          <input
            className="rp-input sm:col-span-2"
            name="finalidade"
            defaultValue="Orçamento e comunicação do pedido"
          />
          <select className="rp-input" name="baseLegal" defaultValue="CONSENTIMENTO">
            <option value="CONSENTIMENTO">Consentimento</option>
            <option value="CONTRATO">Execução de contrato</option>
            <option value="LEGITIMO_INTERESSE">Legítimo interesse</option>
          </select>
          <button className="rp-btn rp-btn-primary" type="submit">
            Registrar
          </button>
        </form>
        <table className="table-erp table-responsive-cards">
          <thead>
            <tr>
              <th>Titular</th>
              <th>Finalidade</th>
              <th>Base</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {consentimentos.map((c) => (
              <tr key={c.id}>
                <td>
                  {c.titularNome}
                  <div className="text-xs text-[var(--muted)]">{c.titularDoc}</div>
                </td>
                <td>{c.finalidade}</td>
                <td>{c.baseLegal}</td>
                <td>{c.status}</td>
                <td className="flex flex-wrap gap-2">
                  {c.status === "ATIVO" ? (
                    <>
                      <form action={revogarConsentimentoAction.bind(null, c.id)}>
                        <button className="text-xs text-[var(--muted)]" type="submit">
                          Revogar
                        </button>
                      </form>
                      <form action={solicitarExclusaoAction.bind(null, c.id)}>
                        <button className="text-xs text-[var(--quartz)]" type="submit">
                          Pedido exclusão
                        </button>
                      </form>
                    </>
                  ) : null}
                  {c.status === "EXCLUSAO_SOLICITADA" ? (
                    <form action={executarExclusaoLgpdAction.bind(null, c.id)}>
                      <button className="text-xs text-red-300" type="submit">
                        Executar exclusão
                      </button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-[var(--muted)]">
          Exclusão anonimiza titular e mantém o registro (retenção). Export completo do titular: TODO.
        </p>
      </section>
    </div>
  );
}
