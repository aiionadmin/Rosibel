/** Helpers de configuração do monitor TV (testáveis sem DOM). */

export const TELAS_VALIDAS = ["operacao", "producao", "metas"] as const;
export type TelaTv = (typeof TELAS_VALIDAS)[number];

export function parseTelas(raw: string | unknown): TelaTv[] {
  let list: unknown[] = [];
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
      else list = raw.split(",").map((s) => s.trim());
    } catch {
      list = raw.split(",").map((s) => s.trim());
    }
  } else if (Array.isArray(raw)) {
    list = raw;
  }
  const out = list
    .map((s) => String(s).trim().toLowerCase())
    .filter((s): s is TelaTv => (TELAS_VALIDAS as readonly string[]).includes(s));
  return out.length ? out : ["operacao"];
}

export function nextTelaIndex(current: number, total: number): number {
  if (total <= 0) return 0;
  return (current + 1) % total;
}

export function validateMonitorConfig(input: {
  nome?: string;
  telas: string[];
  segundosPorTela: number;
}) {
  const errors: string[] = [];
  if (!input.nome?.trim()) errors.push("nome");
  if (!input.telas.length) errors.push("telas");
  if (!(input.segundosPorTela >= 3 && input.segundosPorTela <= 120)) {
    errors.push("segundos");
  }
  return { ok: errors.length === 0, errors };
}
