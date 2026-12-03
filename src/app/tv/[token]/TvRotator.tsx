"use client";

import { useEffect, useState } from "react";

export function TvRotator({
  telas,
  segundos,
  panes,
}: {
  telas: string[];
  segundos: number;
  panes: Record<string, React.ReactNode>;
}) {
  const [idx, setIdx] = useState(0);
  const [now, setNow] = useState(() => new Date().toLocaleTimeString("pt-BR"));
  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % Math.max(telas.length, 1)), segundos * 1000);
    const clock = setInterval(() => setNow(new Date().toLocaleTimeString("pt-BR")), 1000);
    return () => {
      clearInterval(t);
      clearInterval(clock);
    };
  }, [telas.length, segundos]);

  const key = telas[idx] || telas[0];
  return (
    <div className="grid min-h-dvh gap-4 p-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-5xl font-black uppercase">{key}</h1>
          <p className="font-mono-label mt-2 text-[var(--quartz)]">
            Tela {idx + 1}/{telas.length} · {segundos}s
          </p>
        </div>
        <time className="font-mono-label text-[var(--muted)]">{now}</time>
      </header>
      <div key={key} className="opacity-100 transition-opacity duration-300">
        {panes[key] || <p className="text-[var(--muted)]">Tela não configurada: {key}</p>}
      </div>
    </div>
  );
}
