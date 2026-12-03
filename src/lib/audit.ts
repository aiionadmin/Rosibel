import { prisma } from "./prisma";

export async function audit(params: {
  empresaId: string;
  usuarioId?: string | null;
  acao: string;
  entidade: string;
  entidadeId?: string;
  detalhe?: string;
}) {
  await prisma.auditoria.create({
    data: {
      empresaId: params.empresaId,
      usuarioId: params.usuarioId || null,
      acao: params.acao,
      entidade: params.entidade,
      entidadeId: params.entidadeId,
      detalhe: params.detalhe,
    },
  });
}
