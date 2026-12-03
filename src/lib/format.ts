export function brl(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function diasNaEtapa(desde: Date | string) {
  const d = typeof desde === "string" ? new Date(desde) : desde;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000));
}

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
