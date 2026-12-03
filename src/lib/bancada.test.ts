import { calcularBancada } from "./bancada";
import { packRectangles } from "./nesting";
import { parseDxf, extractClosedPieces, DEMO_DXF } from "./dxf";
import { areaM2, calcularPeca, precoMinimoM2 } from "./orcamento-calc";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

const reta = calcularBancada({ forma: "RETA", a: 200, b: 60 });
assert(Math.abs(reta.areaM2 - 1.2) < 0.01, "reta area");
assert(reta.polygons.length === 1, "reta poly");

const L = calcularBancada({ forma: "L", a: 280, b: 65, c: 180, d: 65 });
assert(L.areaM2 > 1.5, "L area");

const nest = packRectangles(
  [
    { id: "1", w: 100, h: 40 },
    { id: "2", w: 80, h: 40 },
  ],
  200,
  100,
);
assert(nest.sheets[0].placements.length === 2, "nest 2");
assert(
  nest.sheets[0].placements.every((p) => p.x + p.w <= 200 && p.y + p.h <= 100),
  "bounds",
);

const dxf = parseDxf(DEMO_DXF);
assert(dxf.polylines.length >= 2, "dxf lines");
assert(extractClosedPieces(dxf).length >= 1, "closed pieces");

const peca = calcularPeca({
  comprimentoCm: 200,
  larguraCm: 60,
  precoM2: 500,
  linearBordaM: 5,
  precoLinear: 80,
});
assert(peca.total > 0, "peca total");
assert(Math.abs(areaM2(200, 60, 0) - 1.2) < 0.001, "area");

const min = precoMinimoM2({
  custoChapaM2: 200,
  perdaPct: 10,
  despesasFixasM2: 40,
  impostosPct: 12,
  comissaoPct: 3,
  taxaCartaoPct: 2,
  margemPct: 25,
});
assert(min != null && min > 200, "preco minimo");

console.log("ok bancada + nesting + dxf + orcamento");
