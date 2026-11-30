"use client";

import { useMemo, useState } from "react";
import { DEMO_DXF, dxfToSvg, extractClosedPieces, parseDxf } from "@/lib/dxf";

export function DxfViewer({ initialText = DEMO_DXF }: { initialText?: string }) {
  const [text, setText] = useState(initialText);
  const model = useMemo(() => {
    try {
      return parseDxf(text);
    } catch {
      return null;
    }
  }, [text]);
  const svg = model ? dxfToSvg(model) : "";
  const pieces = model ? extractClosedPieces(model) : [];

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <div>
        <div className="font-mono-label mb-2 text-[var(--quartz)]">Viewer DXF (LINE / LWPOLYLINE)</div>
        <div className="overflow-hidden rounded border border-white/10" dangerouslySetInnerHTML={{ __html: svg }} />
        <label className="mt-3 grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">Colar DXF</span>
          <textarea
            className="rp-input font-mono text-xs"
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
      </div>
      <aside className="rp-card self-start p-4">
        <h3 className="font-display text-lg font-black uppercase">Peças detectadas</h3>
        {pieces.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--muted)]">Nenhum contorno fechado.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {pieces.map((p) => (
              <li key={p.id} className="border-b border-white/10 pb-2">
                <b>{p.id}</b> · camada {p.layer}
                <div className="text-[var(--muted)]">
                  {p.width.toFixed(1)}×{p.height.toFixed(1)} · área {p.area.toFixed(1)} · perímetro{" "}
                  {p.perimeter.toFixed(1)}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-[var(--muted)]">
          TODO: snap, camadas interativas, DWG via conversor servidor (ODA/LibreDWG).
        </p>
      </aside>
    </div>
  );
}
