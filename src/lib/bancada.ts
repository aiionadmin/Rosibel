/** Geometria simples de bancada reta / L / U para editor 2D→cálculo. */

export type FormaBancada = "RETA" | "L" | "U";

export type BancadaParams = {
  forma: FormaBancada;
  /** cm */
  a: number; // comprimento principal
  b: number; // profundidade / asa
  c?: number; // segunda asa (L/U)
  d?: number; // profundidade da segunda asa
  e?: number; // terceira asa (U)
  saiaCm?: number;
  frontaoCm?: number;
};

export type BancadaResult = {
  areaM2: number;
  periimetroM: number;
  linearBordaM: number;
  linearSaiaM: number;
  linearFrontaoM: number;
  /** polígonos em cm para desenho 2D (lista de anéis) */
  polygons: { x: number; y: number }[][];
};

function rect(x: number, y: number, w: number, h: number) {
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];
}

export function calcularBancada(p: BancadaParams): BancadaResult {
  const saia = (p.saiaCm ?? 0) / 100;
  const frontao = (p.frontaoCm ?? 0) / 100;
  let areaCm2 = 0;
  let periCm = 0;
  const polygons: { x: number; y: number }[][] = [];

  if (p.forma === "RETA") {
    areaCm2 = p.a * p.b;
    periCm = 2 * (p.a + p.b);
    polygons.push(rect(0, 0, p.a, p.b));
  } else if (p.forma === "L") {
    const c = p.c ?? p.a * 0.5;
    const d = p.d ?? p.b;
    // horizontal + vertical overlapping corner counted once
    areaCm2 = p.a * p.b + (c - p.b) * d;
    if (areaCm2 <= 0) areaCm2 = p.a * p.b + c * d - p.b * d;
    periCm = 2 * (p.a + c);
    polygons.push(rect(0, 0, p.a, p.b));
    polygons.push(rect(0, 0, d, c));
  } else {
    // U: base + two legs
    const c = p.c ?? 80;
    const d = p.d ?? p.b;
    const e = p.e ?? c;
    areaCm2 = p.a * p.b + c * d + e * d;
    periCm = 2 * (p.a + c + e);
    polygons.push(rect(0, 0, p.a, p.b));
    polygons.push(rect(0, 0, d, c));
    polygons.push(rect(p.a - d, 0, d, e));
  }

  const areaM2 = Math.round((areaCm2 / 10000) * 1000) / 1000;
  const periimetroM = Math.round((periCm / 100) * 1000) / 1000;
  // borda ≈ perímetro externo aproximado; saia/frontão ao longo do comprimento principal
  const linearBordaM = periimetroM;
  const linearSaiaM = Math.round(saia * (p.a / 100) * 1000) / 1000;
  const linearFrontaoM = Math.round(frontao * (p.a / 100) * 1000) / 1000;

  return { areaM2, periimetroM, linearBordaM, linearSaiaM, linearFrontaoM, polygons };
}
