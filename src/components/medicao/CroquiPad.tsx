"use client";

import { useEffect, useRef, useState } from "react";

export function CroquiPad({
  name = "croquiDataUrl",
  initial,
}: {
  name?: string;
  initial?: string | null;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [dataUrl, setDataUrl] = useState(initial || "");

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#1e2645";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "rgba(246,243,238,0.15)";
    for (let x = 0; x < c.width; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, c.height);
      ctx.stroke();
    }
    for (let y = 0; y < c.height; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(c.width, y);
      ctx.stroke();
    }
    if (initial) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = initial;
    }
  }, [initial]);

  function pos(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * c.width,
      y: ((e.clientY - r.top) / r.height) * c.height,
    };
  }

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    c.setPointerCapture(e.pointerId);
    setDrawing(true);
    const p = pos(e);
    ctx.strokeStyle = "#bda77d";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  }

  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const p = pos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  function onUp() {
    setDrawing(false);
    const c = ref.current;
    if (c) setDataUrl(c.toDataURL("image/png"));
  }

  function clear() {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.fillStyle = "#1e2645";
    ctx.fillRect(0, 0, c.width, c.height);
    setDataUrl("");
  }

  return (
    <div className="grid gap-2">
      <canvas
        ref={ref}
        width={640}
        height={360}
        className="w-full touch-none rounded border border-white/10"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
      />
      <div className="flex gap-2">
        <button type="button" className="rp-btn rp-btn-ghost px-3 py-1 text-xs" onClick={clear}>
          Limpar croqui
        </button>
      </div>
      <input type="hidden" name={name} value={dataUrl} />
    </div>
  );
}
