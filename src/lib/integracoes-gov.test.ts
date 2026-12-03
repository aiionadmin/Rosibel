import {
  buildEsocialEnvelope,
  buildPjeProtocolStub,
  buildSpedDraft,
  listGovStubs,
} from "./integracoes-gov";
import {
  decomposeConcave,
  isConvexPolygon,
  LPolygon,
  packFreeformConcave,
  rectPolygon,
} from "./nfp";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

assert(listGovStubs("fiscal").length >= 1, "fiscal stubs");
assert(listGovStubs("rh").some((s) => s.id === "esocial"), "esocial");
assert(listGovStubs("juridico").some((s) => s.id === "pje"), "pje");

const sped = buildSpedDraft([
  { data: "2026-11-01", conta: "1.1.01", historico: "Teste", debito: 10, credito: 0 },
]);
assert(sped.includes("|0000|"), "sped header");
assert(sped.includes("|I200|"), "sped body");

const eso = buildEsocialEnvelope({
  evento: "S-2200",
  funcionario: { nome: "José", documento: "123", admissao: new Date("2023-01-15") },
});
assert(eso.status === "stub" && eso.trabalhador.nome === "José", "esocial");

const pje = buildPjeProtocolStub({ numero: "1", titulo: "Demo" });
assert(pje.protocoloLocal.startsWith("RPJ-"), "pje");

assert(isConvexPolygon(rectPolygon(10, 10)), "rect convex");
const L = LPolygon(100, 40, 80, 40);
assert(!isConvexPolygon(L), "L concave");
const parts = decomposeConcave(L);
assert(parts.length >= 2, "L decomposed");
assert(parts.every((p) => isConvexPolygon(p) || p.length === 3), "parts convexish");

const packed = packFreeformConcave(
  [
    { id: "L", points: L, rotations: [0, 180] },
    { id: "R", points: rectPolygon(50, 30) },
  ],
  260,
  160,
  2,
);
assert(packed.placements.length >= 1, "concave pack");
assert(packed.algoritmo.includes("concave"), "algo name");

console.log("ok integracoes-gov + nfp-concave");
