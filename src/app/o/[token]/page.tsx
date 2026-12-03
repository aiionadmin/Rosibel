import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { brl } from "@/lib/format";
import { publicAcceptOrcamentoAction } from "./actions";
import { PrintButton } from "@/components/orcamento/PrintButton";

export default async function PublicOrcamentoPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const orc = await prisma.orcamento.findFirst({
    where: { tokenPublico: token, deletedAt: null },
    include: { pecas: true, empresa: true, negocio: { include: { contato: true } } },
  });
  if (!orc) notFound();

  const aceito = orc.status === "ACEITO" || sp.ok === "1";

  return (
    <div className="min-h-dvh bg-[var(--slate-900)] text-[var(--bone)]">
      <div className="mx-auto max-w-3xl px-4 py-10 print:max-w-none print:px-0">
        <header className="mb-8 border-b border-white/10 pb-6 print:border-black/20">
          <p className="font-display text-4xl font-black uppercase tracking-wide">Rosibel Pedras</p>
          <p className="font-mono-label mt-2 text-[var(--quartz)]">Orçamento {orc.numero} · v{orc.versao}</p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {orc.empresa.nome}
            {orc.empresa.cnpj ? ` · ${orc.empresa.cnpj}` : ""}
          </p>
          {orc.negocio?.contato ? (
            <p className="mt-1 text-sm">Cliente: {orc.negocio.contato.nome}</p>
          ) : null}
        </header>

        {aceito ? (
          <div className="mb-6 rounded border border-[rgba(127,208,138,.45)] bg-[rgba(127,208,138,.08)] p-4 text-[#9ed9a6]">
            Orçamento aceito{orc.aceitoNome ? ` por ${orc.aceitoNome}` : ""}.
            {orc.aceitoEm ? ` em ${orc.aceitoEm.toLocaleString("pt-BR")}` : ""}
          </div>
        ) : null}

        <section className="rp-card overflow-x-auto p-4 print:border-black/20 print:bg-white print:text-black">
          <table className="table-erp table-responsive-cards">
            <thead>
              <tr>
                <th>Ambiente</th>
                <th>Peça</th>
                <th>Material</th>
                <th>m²</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {orc.pecas.map((p) => (
                <tr key={p.id}>
                  <td>{p.ambiente}</td>
                  <td>
                    {p.tipoPeca}
                    <div className="text-xs text-[var(--muted)] print:text-neutral-600">
                      {p.comprimentoCm}×{p.larguraCm} cm · borda {p.linearBordaM}m · recortes{" "}
                      {p.qtdRecortes} · cubas {p.qtdCubas}
                    </div>
                  </td>
                  <td>{p.material}</td>
                  <td>{p.areaM2}</td>
                  <td>{brl(p.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 grid gap-1 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Subtotal</span>
              <span>{brl(orc.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Frete</span>
              <span>{brl(orc.frete)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Instalação</span>
              <span>{brl(orc.instalacao)}</span>
            </div>
            <div className="flex justify-between text-lg font-semibold text-[var(--quartz)] print:text-black">
              <span>Total</span>
              <span>{brl(orc.total)}</span>
            </div>
            <p className="mt-2 text-[var(--muted)] print:text-neutral-600">
              {orc.condicoesPag}
              {orc.validadeAte
                ? ` · válido até ${orc.validadeAte.toLocaleDateString("pt-BR")}`
                : ""}
            </p>
          </div>
        </section>

        <div className="mt-6 flex flex-wrap gap-3 print:hidden">
          <PrintButton />
          <Link href={`/o/${token}/pdf`} className="rp-btn rp-btn-ghost">
            Versão impressão / PDF
          </Link>
        </div>

        {!aceito && orc.status !== "RECUSADO" ? (
          <form action={publicAcceptOrcamentoAction.bind(null, token)} className="rp-card mt-6 grid max-w-md gap-3 p-4 print:hidden">
            <h2 className="font-display text-xl font-black uppercase">Aceitar orçamento</h2>
            <label className="grid gap-1">
              <span className="font-mono-label text-[var(--muted)]">Seu nome</span>
              <input className="rp-input" name="nome" required placeholder="Nome completo" />
            </label>
            <button className="rp-btn rp-btn-primary" type="submit">
              Aceitar e gerar pedido
            </button>
            <p className="text-xs text-[var(--muted)]">
              O aceite registra data, nome e IP (trilha de auditoria). Assinatura eletrônica
              certificada: TODO (Clicksign/ZapSign).
            </p>
          </form>
        ) : null}
      </div>
    </div>
  );
}
