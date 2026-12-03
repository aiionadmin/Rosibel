/** Cálculos de orçamento sob medida (m², linear, recortes, cubas). */

export type PecaInput = {
  comprimentoCm: number;
  larguraCm: number;
  linearBordaM?: number;
  linearSaiaM?: number;
  linearFrontaoM?: number;
  qtdRecortes?: number;
  qtdCubas?: number;
  precoM2: number;
  precoLinear?: number;
  precoRecorte?: number;
  precoCuba?: number;
  perdaPct?: number;
};

export function areaM2(comprimentoCm: number, larguraCm: number, perdaPct = 10): number {
  const base = (comprimentoCm / 100) * (larguraCm / 100);
  return Math.round(base * (1 + perdaPct / 100) * 1000) / 1000;
}

export function periimetroLinearM(comprimentoCm: number, larguraCm: number): number {
  return Math.round(((2 * (comprimentoCm + larguraCm)) / 100) * 1000) / 1000;
}

export function calcularPeca(p: PecaInput) {
  const area = areaM2(p.comprimentoCm, p.larguraCm, p.perdaPct ?? 10);
  const linear =
    (p.linearBordaM ?? 0) + (p.linearSaiaM ?? 0) + (p.linearFrontaoM ?? 0);
  const totalArea = area * p.precoM2;
  const totalLinear = linear * (p.precoLinear ?? 0);
  const totalRecortes = (p.qtdRecortes ?? 0) * (p.precoRecorte ?? 0);
  const totalCubas = (p.qtdCubas ?? 0) * (p.precoCuba ?? 0);
  const total = Math.round((totalArea + totalLinear + totalRecortes + totalCubas) * 100) / 100;
  return { areaM2: area, linearTotalM: linear, total };
}

export function calcularOrcamento(
  pecas: { total: number }[],
  opts: { descontoPct?: number; frete?: number; instalacao?: number } = {},
) {
  const subtotal = pecas.reduce((s, p) => s + p.total, 0);
  const desconto = subtotal * ((opts.descontoPct ?? 0) / 100);
  const total =
    Math.round((subtotal - desconto + (opts.frete ?? 0) + (opts.instalacao ?? 0)) * 100) /
    100;
  return { subtotal: Math.round(subtotal * 100) / 100, total };
}

/** Simulador de preço mínimo do m² */
export function precoMinimoM2(input: {
  custoChapaM2: number;
  perdaPct: number;
  despesasFixasM2: number;
  impostosPct: number;
  comissaoPct: number;
  taxaCartaoPct: number;
  margemPct: number;
}) {
  const custoComPerda = input.custoChapaM2 * (1 + input.perdaPct / 100);
  const base = custoComPerda + input.despesasFixasM2;
  const carga =
    1 -
    (input.impostosPct + input.comissaoPct + input.taxaCartaoPct + input.margemPct) / 100;
  if (carga <= 0) return null;
  return Math.round((base / carga) * 100) / 100;
}
