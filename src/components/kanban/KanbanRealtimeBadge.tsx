"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function KanbanRealtimeBadge() {
  const router = useRouter();
  const [live, setLive] = useState(false);
  const [at, setAt] = useState<string | null>(null);

  useEffect(() => {
    const es = new EventSource("/api/kanban/stream");
    let lastFingerprint = "";

    es.onopen = () => setLive(true);
    es.onerror = () => setLive(false);
    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data) as {
          at: string;
          negocios: { id: string; updatedAt: string }[];
        };
        setAt(data.at);
        const fp = data.negocios.map((n) => `${n.id}:${n.updatedAt}`).join("|");
        if (lastFingerprint && fp !== lastFingerprint) {
          router.refresh();
        }
        lastFingerprint = fp;
      } catch {
        /* ignore */
      }
    };

    return () => es.close();
  }, [router]);

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[rgba(189,167,125,.45)] px-3 py-1 font-mono-label text-[var(--quartz)]">
      <i
        className={`block h-1.5 w-1.5 rounded-full ${live ? "bg-[#7fd08a]" : "bg-[var(--muted)]"}`}
      />
      {live ? "SSE ao vivo" : "reconectando…"}
      {at ? (
        <span className="text-[var(--muted)]">
          {new Date(at).toLocaleTimeString("pt-BR")}
        </span>
      ) : null}
    </span>
  );
}
