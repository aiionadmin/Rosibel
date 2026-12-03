import { buildLancamentos, lancamentosToCsv } from "./contabil-export";
import { capacidadeProducao, emFerias, bloquearApontamentoPorFerias } from "./ferias-producao";
import { compareProjetoVersoes, planCadImport } from "./cad-stubs";
import { convexHull, convexNfp, packFreeformNfp, LPolygon, rectPolygon, exportPlacementsMm } from "./nfp";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

const hull = convexHull([
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
  { x: 0, y: 10 },
  { x: 5, y: 5 },
]);
assert(hull.length === 4, "hull square");

const nfp = convexNfp(rectPolygon(100, 50), rectPolygon(40, 30));
assert(nfp.length >= 3, "nfp poly");

const packed = packFreeformNfp(
  [
    { id: "a", points: LPolygon(120, 40, 100, 40), rotations: [0, 180] },
    { id: "b", points: rectPolygon(60, 30) },
  ],
  280,
  180,
  2,
);
assert(packed.placements.length >= 1, "nfp pack");
assert(packed.mmExport.includes("PIECE"), "mm export");
assert(exportPlacementsMm(packed.placements).includes("END"), "export end");

const rows = buildLancamentos({
  receber: [
    {
      descricao: "Sinal",
      valor: 1000,
      status: "PAGO",
      pagoEm: new Date("2026-11-01"),
      vencimento: new Date("2026-11-01"),
    },
  ],
  pagar: [
    {
      descricao: "Chapa",
      valor: 400,
      status: "PAGO",
      pagoEm: new Date("2026-11-02"),
      vencimento: new Date("2026-11-02"),
      categoria: "Compras",
    },
  ],
  comissoes: [
    { beneficiario: "Ana", valor: 30, status: "PENDENTE", createdAt: new Date("2026-11-03") },
  ],
  centros: [
    { codigo: "1.1", nome: "Vendas", tipo: "RECEITA" },
    { codigo: "3.1", nome: "Chapas", tipo: "CUSTO" },
    { codigo: "4.1", nome: "Folha", tipo: "DESPESA" },
  ],
});
assert(rows.length >= 4, "lancamentos");
const csv = lancamentosToCsv(rows);
assert(csv.includes("data;conta"), "csv header");

const f = {
  id: "1",
  nome: "José",
  setor: "Produção",
  feriasIni: new Date("2026-12-20"),
  feriasFim: new Date("2027-01-08"),
};
assert(emFerias(f, new Date("2026-12-25")), "em ferias");
assert(!emFerias(f, new Date("2026-11-01")), "fora ferias");
const cap = capacidadeProducao([f, { ...f, id: "2", nome: "Bruno", feriasIni: null, feriasFim: null }], new Date("2026-12-25"));
assert(cap.afastados === 1 && cap.capacidade < 1, "capacidade");
assert(bloquearApontamentoPorFerias(f, new Date("2026-12-25")).bloqueado, "bloqueio");

assert(planCadImport({ fileName: "a.dxf", sizeBytes: 10 }).status === "ready", "dxf ready");
assert(planCadImport({ fileName: "b.step", sizeBytes: 10 }).status === "stub", "step stub");
const diff = compareProjetoVersoes(
  { id: "1", versao: 1, nome: "v1", arquivos: [{ nome: "a.dxf", tipo: "DXF" }] },
  { id: "2", versao: 2, nome: "v2", arquivos: [{ nome: "a.dxf", tipo: "DXF" }, { nome: "b.glb", tipo: "GLB" }] },
);
assert(diff.onlyInB.length === 1, "diff");

console.log("ok nfp-depth + contabil + ferias + cad-stubs");
