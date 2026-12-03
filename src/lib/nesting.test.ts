import { packRectangles } from "./nesting";
import { areaM2, calcularPeca } from "./orcamento-calc";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

const nest = packRectangles(
  [
    { id: "a", w: 100, h: 50 },
    { id: "b", w: 80, h: 40 },
    { id: "c", w: 60, h: 60 },
  ],
  200,
  100,
  2,
);
assert(nest.sheets.length >= 1, "deve caber em pelo menos 1 chapa");
assert(nest.aproveitamentoMedio > 0, "aproveitamento > 0");
assert(nest.sheets[0].placements.every((p) => p.x + p.w <= 200 && p.y + p.h <= 100), "dentro da chapa");

const peca = calcularPeca({
  comprimentoCm: 200,
  larguraCm: 60,
  linearBordaM: 5,
  precoM2: 500,
  precoLinear: 80,
  qtdCubas: 1,
  precoCuba: 400,
});
assert(Math.abs(areaM2(200, 60, 0) - 1.2) < 0.001, "área base");
assert(peca.total > 0, "total peça");

console.log("ok nesting + orcamento-calc");
