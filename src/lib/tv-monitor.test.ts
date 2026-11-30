import { nextTelaIndex, parseTelas, validateMonitorConfig } from "./tv-monitor";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

assert(parseTelas('["operacao","metas"]').join(",") === "operacao,metas", "json");
assert(parseTelas("producao, foobar, metas").join(",") === "producao,metas", "csv filter");
assert(parseTelas("").join(",") === "operacao", "default");
assert(nextTelaIndex(2, 3) === 0, "wrap");
assert(validateMonitorConfig({ nome: "Fábrica", telas: ["operacao"], segundosPorTela: 10 }).ok, "ok cfg");
assert(!validateMonitorConfig({ nome: "", telas: [], segundosPorTela: 1 }).ok, "bad cfg");

console.log("ok tv-monitor");
