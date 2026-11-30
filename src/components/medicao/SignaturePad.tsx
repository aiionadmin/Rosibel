"use client";

import { useEffect, useRef, useState } from "react";

export function SignaturePad({ name = "assinaturaDataUrl" }: { name?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [dataUrl, setDataUrl] = useState("");

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.fillStyle = "#f6f3ee";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "#141a31";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
  }, []);

  function pos(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * c.width,
      y: ((e.clientY - r.top) / r.height) * c.height,
    };
  }

  return (
    <div className="grid gap-1">
      <canvas
        ref={ref}
        width={480}
        height={140}
        className="w-full touch-none rounded border border-white/15 bg-[#f6f3ee]"
        onPointerDown={(e) => {
          const ctx = ref.current?.getContext("2d");
          if (!ctx) return;
          setDrawing(true);
          const p = pos(e);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
        }}
        onPointerMove={(e) => {
          if (!drawing) return;
          const ctx = ref.current?.getContext("2d");
          if (!ctx) return;
          const p = pos(e);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }}
        onPointerUp={() => {
          setDrawing(false);
          const c = ref.current;
          if (c) setDataUrl(c.toDataURL("image/png"));
        }}
      />
      <button
        type="button"
        className="justify-self-start text-xs text-[var(--muted)]"
        onClick={() => {
          const c = ref.current;
          const ctx = c?.getContext("2d");
          if (!c || !ctx) return;
          ctx.fillStyle = "#f6f3ee";
          ctx.fillRect(0, 0, c.width, c.height);
          setDataUrl("");
        }}
      >
        Limpar assinatura
      </button>
      <input type="hidden" name={name} value={dataUrl} />
    </div>
  );
}
