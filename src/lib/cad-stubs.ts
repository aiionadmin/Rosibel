/**
 * Stubs CAD — contratos in-app para formatos que exigem conversão server-side.
 * DWG/STEP/SKP: TODO ODA / OpenCascade (API externa / binário nativo).
 */

export const CAD_FORMATS = ["DXF", "DWG", "STEP", "STP", "SKP", "GLB", "OBJ", "IMG"] as const;
export type CadFormat = (typeof CAD_FORMATS)[number];

export type CadImportRequest = {
  fileName: string;
  mimeType?: string;
  sizeBytes: number;
};

export type CadImportResult =
  | { status: "ready"; format: CadFormat; viewer: "dxf" | "three" | "image" }
  | { status: "stub"; format: CadFormat; message: string }
  | { status: "unsupported"; message: string };

export function detectCadFormat(fileName: string): CadFormat | null {
  const ext = fileName.split(".").pop()?.toUpperCase() || "";
  if (ext === "STP") return "STEP";
  if ((CAD_FORMATS as readonly string[]).includes(ext)) return ext as CadFormat;
  return null;
}

/** Decide o que o ERP faz hoje vs o que fica como TODO honesto. */
export function planCadImport(req: CadImportRequest): CadImportResult {
  const format = detectCadFormat(req.fileName);
  if (!format) {
    return { status: "unsupported", message: `Extensão não reconhecida: ${req.fileName}` };
  }
  if (format === "DXF") {
    return { status: "ready", format, viewer: "dxf" };
  }
  if (format === "GLB" || format === "OBJ") {
    return { status: "ready", format, viewer: "three" };
  }
  if (format === "IMG") {
    return { status: "ready", format, viewer: "image" };
  }
  // DWG / STEP / SKP — sem conversor local
  return {
    status: "stub",
    format,
    message: `${format}: conversão server-side necessária (ODA / OpenCascade). Arquivo registrado; viewer nativo TODO.`,
  };
}

export type ProjetoVersaoStub = {
  id: string;
  versao: number;
  nome: string;
  arquivos: { nome: string; tipo: string }[];
};

/** Diff textual de nomes/tipos entre duas versões (não geométrico). */
export function compareProjetoVersoes(a: ProjetoVersaoStub, b: ProjetoVersaoStub) {
  const key = (f: { nome: string; tipo: string }) => `${f.tipo}:${f.nome}`;
  const setA = new Set(a.arquivos.map(key));
  const setB = new Set(b.arquivos.map(key));
  const onlyA = [...setA].filter((k) => !setB.has(k));
  const onlyB = [...setB].filter((k) => !setA.has(k));
  const common = [...setA].filter((k) => setB.has(k));
  return {
    onlyInA: onlyA,
    onlyInB: onlyB,
    common,
    note: "Comparação de metadados. Diff geométrico DXF multi-versão persistido: parcial no viewer; STEP/SKP: TODO.",
  };
}
