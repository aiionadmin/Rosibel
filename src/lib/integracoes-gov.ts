/**
 * Stubs de integrações governamentais — contratos in-app + TODOs honestos.
 * Nenhuma chamada de rede: SPED/eSocial/PJe exigem certificados e APIs externas.
 */

export type StubStatus = "stub" | "ready_local" | "needs_external";

export type GovStub = {
  id: string;
  nome: string;
  modulo: "fiscal" | "rh" | "juridico";
  status: StubStatus;
  descricao: string;
  payloadExemplo: Record<string, unknown>;
  todo: string;
};

export const GOV_STUBS: GovStub[] = [
  {
    id: "sped-ecd",
    nome: "SPED ECD / ECF (export contábil)",
    modulo: "fiscal",
    status: "stub",
    descricao: "Gera rascunho local de lançamentos no layout resumido; arquivo oficial SPED exige validador PVA.",
    payloadExemplo: {
      layout: "SPED-DEMO-v1",
      registros: ["|0000|...", "|I200|..."],
    },
    todo: "Certificado A1/A3 + PVA SPED Contábil / integração contador (API externa).",
  },
  {
    id: "nfe",
    nome: "NF-e / NFS-e",
    modulo: "fiscal",
    status: "needs_external",
    descricao: "Fila de faturamento pronta no ERP; emissão via Focus/eNotas/PlugNotas.",
    payloadExemplo: { pedidoId: "PED-…", natureza: "venda", itens: [] },
    todo: "Homologar emissor + webhook de autorização SEFAZ.",
  },
  {
    id: "esocial",
    nome: "eSocial (folha / eventos)",
    modulo: "rh",
    status: "stub",
    descricao: "Monta envelope JSON local a partir de funcionários/ponto/férias; não transmite.",
    payloadExemplo: {
      evento: "S-2200",
      trabalhador: { nome: "…", cpf: "…" },
      admissao: "2023-01-15",
    },
    todo: "Certificado + transmissão eSocial (gov.br) / import relógio de ponto.",
  },
  {
    id: "pje",
    nome: "PJe / tribunal eletrônico",
    modulo: "juridico",
    status: "stub",
    descricao: "Pasta processual interna; petição/protocolo eletrônico não automatizado.",
    payloadExemplo: { processoNumero: "0001234-56.2026.8.13.0024", tipo: "peticao_inicial" },
    todo: "API/MNI do tribunal ou escritório parceiro (credenciais externas).",
  },
];

export function listGovStubs(modulo?: GovStub["modulo"]) {
  return modulo ? GOV_STUBS.filter((s) => s.modulo === modulo) : GOV_STUBS;
}

/** Rascunho SPED a partir de linhas CSV contábeis (não é arquivo oficial). */
export function buildSpedDraft(lines: { data: string; conta: string; historico: string; debito: number; credito: number }[]) {
  const header = [
    "|0000|DEMO|ROSIbEL|0|",
    "|0001|0|",
    "|I001|0|",
    `|I010|${lines.length}|`,
  ];
  const body = lines.map(
    (l, i) =>
      `|I200|${String(i + 1).padStart(6, "0")}|${l.data.replace(/-/g, "")}|${l.conta}|${l.historico.slice(0, 60)}|${l.debito.toFixed(2)}|${l.credito.toFixed(2)}|`,
  );
  const footer = ["|I990|", "|9001|0|", "|9999|"];
  return [...header, ...body, ...footer].join("\n");
}

/** Envelope eSocial local (não assinado). */
export function buildEsocialEnvelope(input: {
  evento: string;
  funcionario: { nome: string; documento?: string | null; admissao?: Date | null };
}) {
  return {
    status: "stub" as const,
    evento: input.evento,
    geradoEm: new Date().toISOString(),
    trabalhador: {
      nome: input.funcionario.nome,
      cpf: input.funcionario.documento || null,
      admissao: input.funcionario.admissao?.toISOString().slice(0, 10) || null,
    },
    todo: "Assinar XML e transmitir ao eSocial — API externa.",
  };
}

/** Stub de protocolo PJe. */
export function buildPjeProtocolStub(processo: {
  numero?: string | null;
  titulo: string;
}) {
  return {
    status: "stub" as const,
    numero: processo.numero || "sem-numero",
    titulo: processo.titulo,
    protocoloLocal: `RPJ-${Date.now().toString(36).toUpperCase()}`,
    todo: "Protocolar no PJe/MNI com certificado — API externa.",
  };
}
