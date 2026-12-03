/** Export contábil CSV (starter) — lançamentos a partir de títulos + comissões + centros. */

export type LancamentoContabil = {
  data: string; // ISO date
  conta: string;
  historico: string;
  debito: number;
  credito: number;
  centroCusto?: string;
  documento?: string;
};

export function buildLancamentos(input: {
  receber: { descricao: string; valor: number; status: string; pagoEm: Date | null; vencimento: Date }[];
  pagar: { descricao: string; valor: number; status: string; pagoEm: Date | null; vencimento: Date; categoria: string | null }[];
  comissoes: { beneficiario: string; valor: number; status: string; createdAt: Date }[];
  centros: { codigo: string; nome: string; tipo: string }[];
}): LancamentoContabil[] {
  const out: LancamentoContabil[] = [];
  const centroReceita = input.centros.find((c) => c.tipo === "RECEITA")?.codigo || "1.1";
  const centroCusto = input.centros.find((c) => c.tipo === "CUSTO")?.codigo || "3.1";
  const centroDespesa = input.centros.find((c) => c.tipo === "DESPESA")?.codigo || "4.1";

  for (const t of input.receber) {
    if (t.status !== "PAGO" || !t.pagoEm) continue;
    const d = t.pagoEm.toISOString().slice(0, 10);
    out.push({
      data: d,
      conta: "1.1.01 Caixa/Bancos",
      historico: `Recebimento: ${t.descricao}`,
      debito: t.valor,
      credito: 0,
      centroCusto: centroReceita,
      documento: t.descricao,
    });
    out.push({
      data: d,
      conta: "3.1.01 Receita vendas",
      historico: `Receita: ${t.descricao}`,
      debito: 0,
      credito: t.valor,
      centroCusto: centroReceita,
      documento: t.descricao,
    });
  }

  for (const t of input.pagar) {
    if (t.status !== "PAGO" || !t.pagoEm) continue;
    const d = t.pagoEm.toISOString().slice(0, 10);
    const conta = t.categoria === "Compras" ? "2.1.01 Fornecedores" : "2.2.01 Despesas";
    out.push({
      data: d,
      conta,
      historico: `Pagamento: ${t.descricao}`,
      debito: t.valor,
      credito: 0,
      centroCusto: t.categoria === "Compras" ? centroCusto : centroDespesa,
      documento: t.descricao,
    });
    out.push({
      data: d,
      conta: "1.1.01 Caixa/Bancos",
      historico: `Saída: ${t.descricao}`,
      debito: 0,
      credito: t.valor,
      centroCusto: t.categoria === "Compras" ? centroCusto : centroDespesa,
      documento: t.descricao,
    });
  }

  for (const c of input.comissoes) {
    if (c.status === "CANCELADO") continue;
    const d = c.createdAt.toISOString().slice(0, 10);
    out.push({
      data: d,
      conta: "4.2.01 Comissões",
      historico: `Comissão ${c.beneficiario}`,
      debito: c.valor,
      credito: 0,
      centroCusto: centroDespesa,
      documento: c.beneficiario,
    });
    out.push({
      data: d,
      conta: "2.3.01 Comissões a pagar",
      historico: `Provisão comissão ${c.beneficiario}`,
      debito: 0,
      credito: c.valor,
      centroCusto: centroDespesa,
      documento: c.beneficiario,
    });
  }

  return out.sort((a, b) => a.data.localeCompare(b.data) || a.conta.localeCompare(b.conta));
}

export function lancamentosToCsv(rows: LancamentoContabil[]): string {
  const header = "data;conta;historico;debito;credito;centro_custo;documento";
  const body = rows.map((r) =>
    [
      r.data,
      csvEscape(r.conta),
      csvEscape(r.historico),
      r.debito.toFixed(2),
      r.credito.toFixed(2),
      r.centroCusto || "",
      csvEscape(r.documento || ""),
    ].join(";"),
  );
  return [header, ...body].join("\n");
}

function csvEscape(s: string) {
  if (/[;"\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
