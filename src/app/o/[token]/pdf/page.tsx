import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { brl } from "@/lib/format";
import { PrintButton } from "@/components/orcamento/PrintButton";

/** Página otimizada para “Salvar como PDF” no navegador (sem API externa). */
export default async function OrcamentoPdfPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const orc = await prisma.orcamento.findFirst({
    where: { tokenPublico: token, deletedAt: null },
    include: { pecas: true, empresa: true, negocio: { include: { contato: true } } },
  });
  if (!orc) notFound();

  return (
    <div className="min-h-dvh bg-white p-8 text-black">
      <div className="mb-4 print:hidden">
        <PrintButton label="Imprimir / salvar PDF" />
      </div>
      <h1 className="font-display text-3xl font-black uppercase">Rosibel Pedras</h1>
      <p className="mt-1 text-sm">
        Orçamento {orc.numero} v{orc.versao} · {orc.empresa.nome}
      </p>
      {orc.negocio?.contato ? <p className="text-sm">Cliente: {orc.negocio.contato.nome}</p> : null}
      <table className="mt-6 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-neutral-300 text-left">
            <th className="py-2">Descrição</th>
            <th>m²</th>
            <th>Valor</th>
          </tr>
        </thead>
        <tbody>
          {orc.pecas.map((p) => (
            <tr key={p.id} className="border-b border-neutral-200">
              <td className="py-2">
                {p.ambiente} · {p.tipoPeca} · {p.material}
                <div className="text-xs text-neutral-600">
                  {p.comprimentoCm}×{p.larguraCm} cm
                </div>
              </td>
              <td>{p.areaM2}</td>
              <td>{brl(p.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-6 space-y-1 text-sm">
        <div>Subtotal: {brl(orc.subtotal)}</div>
        <div>Frete: {brl(orc.frete)}</div>
        <div>Instalação: {brl(orc.instalacao)}</div>
        <div className="text-lg font-bold">Total: {brl(orc.total)}</div>
        <div className="text-neutral-600">{orc.condicoesPag}</div>
      </div>
    </div>
  );
}
