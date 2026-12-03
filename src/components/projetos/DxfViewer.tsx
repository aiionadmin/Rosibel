"use client";

import { useMemo, useState } from "react";
import { DEMO_DXF, dxfToSvg, extractClosedPieces, parseDxf } from "@/lib/dxf";

export function DxfViewer({ initialText = DEMO_DXF }: { initialText?: string }) {
  const [text, setText] = useState(initialText);
  const [textB, setTextB] = useState("");
  const [hiddenLayers, setHiddenLayers] = useState<Record<string, boolean>>({});
  const [measure, setMeasure] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(
    null,
  );
  const [pick, setPick] = useState<{ x: number; y: number } | null>(null);

  const model = useMemo(() => {
    try {
      return parseDxf(text);
    } catch {
      return null;
    }
  }, [text]);

  const modelB = useMemo(() => {
    if (!textB.trim()) return null;
    try {
      return parseDxf(textB);
    } catch {
      return null;
    }
  }, [textB]);

  const filtered = useMemo(() => {
    if (!model) return null;
    return {
      ...model,
      polylines: model.polylines.filter((p) => !hiddenLayers[p.layer]),
    };
  }, [model, hiddenLayers]);

  const svg = filtered ? dxfToSvg(filtered) : "";
  const pieces = filtered ? extractClosedPieces(filtered) : [];

  const dist =
    measure != null
      ? Math.hypot(measure.x2 - measure.x1, measure.y2 - measure.y1)
      : null;

  function onSvgClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!model) return;
    const el = e.currentTarget.querySelector("svg");
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const { minX, minY, maxX, maxY } = model.bounds;
    const bw = Math.max(1, maxX - minX);
    const bh = Math.max(1, maxY - minY);
    const pad = 16;
    const width = 640;
    const height = 400;
    const s = Math.min((width - pad * 2) / bw, (height - pad * 2) / bh);
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const x = minX + (nx * width - pad) / s;
    const y = minY + ((1 - ny) * height - pad) / s;
    // snap to nearest vertex
    let best = { x, y };
    let bestD = Infinity;
    for (const pl of model.polylines) {
      for (const p of pl.points) {
        const dd = Math.hypot(p.x - x, p.y - y);
        if (dd < bestD) {
          bestD = dd;
          best = p;
        }
      }
    }
    if (!pick) {
      setPick(best);
      setMeasure(null);
    } else {
      setMeasure({ x1: pick.x, y1: pick.y, x2: best.x, y2: best.y });
      setPick(null);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <div>
        <div className="font-mono-label mb-2 text-[var(--quartz)]">
          Viewer DXF · camadas · snap · medição
        </div>
        <div
          className="cursor-crosshair overflow-hidden rounded border border-white/10"
          onClick={onSvgClick}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        {dist != null ? (
          <p className="mt-2 text-sm text-[var(--quartz)]">
            Distância (snap): {dist.toFixed(2)} (unid. do arquivo)
          </p>
        ) : (
          <p className="mt-2 text-xs text-[var(--muted)]">Clique dois pontos (snap em vértices) para medir.</p>
        )}
        <label className="mt-3 grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">DXF A</span>
          <textarea
            className="rp-input font-mono text-xs"
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <label className="mt-2 grid gap-1">
          <span className="font-mono-label text-[var(--muted)]">DXF B (comparar versões)</span>
          <textarea
            className="rp-input font-mono text-xs"
            rows={4}
            value={textB}
            onChange={(e) => setTextB(e.target.value)}
            placeholder="Cole outra versão para comparar contagens de peças…"
          />
        </label>
      </div>
      <aside className="rp-card self-start p-4">
        <h3 className="font-display text-lg font-black uppercase">Camadas</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {(model?.layers || []).map((layer) => (
            <button
              key={layer}
              type="button"
              className={`rounded border px-2 py-1 text-xs ${
                hiddenLayers[layer]
                  ? "border-white/10 text-[var(--muted)]"
                  : "border-[var(--quartz)] text-[var(--quartz)]"
              }`}
              onClick={() =>
                setHiddenLayers((h) => ({ ...h, [layer]: !h[layer] }))
              }
            >
              {layer}
            </button>
          ))}
        </div>
        <h3 className="font-display mt-4 text-lg font-black uppercase">Peças</h3>
        {pieces.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--muted)]">Nenhum contorno fechado.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {pieces.map((p) => (
              <li key={p.id} className="border-b border-white/10 pb-2">
                <b>{p.id}</b> · {p.layer}
                <div className="text-[var(--muted)]">
                  {p.width.toFixed(1)}×{p.height.toFixed(1)} · área {p.area.toFixed(1)} · perímetro{" "}
                  {p.perimeter.toFixed(1)}
                </div>
              </li>
            ))}
          </ul>
        )}
        {modelB ? (
          <div className="mt-4 rounded border border-white/10 p-3 text-sm">
            <div className="font-mono-label text-[var(--quartz)]">Diff versões</div>
            <p className="mt-1 text-[var(--muted)]">
              A: {extractClosedPieces(model!).length} peças · B: {extractClosedPieces(modelB).length}{" "}
              peças
            </p>
            <p className="text-xs text-[var(--muted)]">
              Diff geométrico visual completo: TODO (highlight).
            </p>
          </div>
        ) : null}
        <p className="mt-3 text-xs text-[var(--muted)]">
          TODO: DWG via conversor servidor (ODA/LibreDWG).
        </p>
      </aside>
    </div>
  );
}
