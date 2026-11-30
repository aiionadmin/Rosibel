"use client";

import { useState } from "react";
import { planCadImport, type CadImportResult } from "@/lib/cad-stubs";

export function CadImportStub({
  onRegister,
}: {
  onRegister?: (fileName: string, result: CadImportResult) => void;
}) {
  const [result, setResult] = useState<CadImportResult | null>(null);
  const [name, setName] = useState<string | null>(null);

  return (
    <div className="grid gap-3">
      <h3 className="font-display text-lg font-black uppercase">Import CAD</h3>
      <p className="text-xs text-[var(--muted)]">
        DXF/GLB/OBJ: viewers no browser. DWG/STEP/SKP: stub — conversão ODA/OpenCascade TODO.
      </p>
      <input
        type="file"
        accept=".dxf,.dwg,.step,.stp,.skp,.glb,.obj,.png,.jpg"
        className="text-sm text-[var(--muted)]"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setName(f.name);
          const plan = planCadImport({ fileName: f.name, sizeBytes: f.size, mimeType: f.type });
          setResult(plan);
          onRegister?.(f.name, plan);
        }}
      />
      {name && result ? (
        <div className="rounded border border-white/10 p-3 text-sm">
          <div className="font-mono-label text-[var(--quartz)]">{name}</div>
          <p className="mt-1 text-[var(--muted)]">
            {result.status === "ready"
              ? `Pronto para viewer (${result.viewer}).`
              : result.status === "stub"
                ? result.message
                : result.message}
          </p>
        </div>
      ) : null}
    </div>
  );
}
