"use client";

import { useMemo, useState } from "react";

export type MesaPeca = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  locked?: boolean;
  polygon?: { x: number; y: number }[];
};

export function PlanoMesa({
  sheetW,
  sheetH,
  initial,
  grainAxis = "x",
  defects = [],
}: {
  sheetW: number;
  sheetH: number;
  initial: MesaPeca[];
  grainAxis?: "x" | "y" | "none";
  defects?: { x: number; y: number; w: number; h: number }[];
}) {
  const [pecas, setPecas] = useState(initial);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dxf, setDxf] = useState<string | null>(null);

  const used = useMemo(
    () => pecas.reduce((s, p) => s + p.w * p.h, 0),
    [pecas],
  );
  const aproveitamento = Math.round((used / (sheetW * sheetH)) * 1000) / 10;

  function overlapsDefect(p: MesaPeca) {
    return defects.some(
      (d) =>
        p.x < d.x + d.w && p.x + p.w > d.x && p.y < d.y + d.h && p.y + p.h > d.y,
    );
  }

  function onPointerDown(id: string, e: React.PointerEvent) {
    const p = pecas.find((x) => x.id === id);
    if (!p || p.locked) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    setDragId(id);
  }

  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!dragId) return;
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const loc = pt.matrixTransform(ctm.inverse());
    setPecas((list) =>
      list.map((p) => {
        if (p.id !== dragId) return p;
        const x = Math.max(0, Math.min(sheetW - p.w, loc.x - p.w / 2));
        const y = Math.max(0, Math.min(sheetH - p.h, loc.y - p.h / 2));
        return { ...p, x, y };
      }),
    );
  }

  function rotate(id: string) {
    setPecas((list) =>
      list.map((p) => {
        if (p.id !== id || p.locked) return p;
        if (grainAxis === "x") {
          // veio horizontal: só 180° — troca w/h não permitida; só flip visual = no-op geom
          return p;
        }
        if (grainAxis === "y") return p;
        return { ...p, w: p.h, h: p.w };
      }),
    );
  }

  function exportDxf() {
    let ents = "";
    for (const p of pecas) {
      const pts = [
        [p.x, p.y],
        [p.x + p.w, p.y],
        [p.x + p.w, p.y + p.h],
        [p.x, p.y + p.h],
      ];
      ents += `0\nLWPOLYLINE\n8\nCORTE\n70\n1\n90\n4\n`;
      for (const [x, y] of pts) {
        ents += `10\n${x}\n20\n${y}\n`;
      }
    }
    const content = `0\nSECTION\n2\nENTITIES\n${ents}0\nENDSEC\n0\nEOF\n`;
    setDxf(content);
    const blob = new Blob([content], { type: "application/dxf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plano-corte.dxf";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2 text-xs text-[var(--muted)]">
        <span className="font-mono-label text-[var(--quartz)]">
          Aproveitamento {aproveitamento}% · veio: {grainAxis}
        </span>
        <button type="button" className="rp-btn rp-btn-ghost px-2 py-1" onClick={exportDxf}>
          Exportar DXF CNC
        </button>
      </div>
      <svg
        viewBox={`0 0 ${sheetW} ${sheetH}`}
        className="w-full max-w-xl touch-none rounded border border-white/10 bg-[rgba(20,26,49,.85)]"
        onPointerMove={onPointerMove}
        onPointerUp={() => setDragId(null)}
        onPointerLeave={() => setDragId(null)}
      >
        <rect x={0} y={0} width={sheetW} height={sheetH} fill="#1e2645" stroke="#bda77d" strokeWidth={2} />
        {/* grain lines */}
        {grainAxis === "x"
          ? Array.from({ length: 8 }).map((_, i) => (
              <line
                key={i}
                x1={0}
                y1={(sheetH / 8) * i}
                x2={sheetW}
                y2={(sheetH / 8) * i}
                stroke="rgba(189,167,125,.15)"
              />
            ))
          : null}
        {defects.map((d, i) => (
          <rect
            key={i}
            x={d.x}
            y={d.y}
            width={d.w}
            height={d.h}
            fill="rgba(200,60,60,.35)"
            stroke="#c44"
          />
        ))}
        {pecas.map((p) => {
          const bad = overlapsDefect(p);
          const fill = bad ? "rgba(200,80,80,.45)" : "rgba(189,167,125,.35)";
          const stroke = bad ? "#c66" : "#bda77d";
          return (
            <g key={p.id}>
              {p.polygon?.length ? (
                <polygon
                  points={p.polygon.map((pt) => `${pt.x},${pt.y}`).join(" ")}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={1}
                  onPointerDown={(e) => onPointerDown(p.id, e)}
                  style={{ cursor: p.locked ? "not-allowed" : "grab" }}
                />
              ) : (
                <rect
                  x={p.x}
                  y={p.y}
                  width={p.w}
                  height={p.h}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={1}
                  onPointerDown={(e) => onPointerDown(p.id, e)}
                  style={{ cursor: p.locked ? "not-allowed" : "grab" }}
                />
              )}
              <text x={p.x + 4} y={p.y + 14} fill="#f6f3ee" fontSize={10}>
                {p.label || `${p.w}×${p.h}`}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-2">
        {pecas.map((p) => (
          <button
            key={p.id}
            type="button"
            className="rp-btn rp-btn-ghost px-2 py-1 text-xs"
            onClick={() => rotate(p.id)}
            title={grainAxis !== "none" ? "Veio restringe rotação 90°" : "Girar 90°"}
          >
            Girar {p.label || p.id}
          </button>
        ))}
      </div>
      {dxf ? (
        <p className="text-xs text-[var(--muted)]">DXF gerado ({dxf.length} bytes) — download iniciado.</p>
      ) : null}
    </div>
  );
}
