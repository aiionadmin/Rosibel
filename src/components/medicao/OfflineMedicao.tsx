"use client";

import { useEffect, useState } from "react";
import {
  enqueueMedicao,
  listQueuedMedicoes,
  removeQueuedMedicao,
  type QueuedMedicao,
} from "@/lib/offline-db";

export function OfflineMedicaoBar({ formId }: { formId: string }) {
  const [online, setOnline] = useState(true);
  const [queue, setQueue] = useState<QueuedMedicao[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  async function refresh() {
    try {
      setQueue(await listQueuedMedicoes());
    } catch {
      /* SSR / private mode */
    }
  }

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    void refresh();
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    if (!online || queue.length === 0) return;
    let cancelled = false;
    (async () => {
      for (const item of queue) {
        if (cancelled) break;
        const fd = new FormData();
        for (const [k, v] of Object.entries(item.payload)) fd.set(k, v);
        const res = await fetch("/auth/app/medicao/sync", {
          method: "POST",
          body: fd,
        });
        if (res.ok) {
          await removeQueuedMedicao(item.id);
        }
      }
      await refresh();
      setMsg("Fila offline sincronizada.");
    })().catch(() => setMsg("Falha ao sincronizar fila."));
    return () => {
      cancelled = true;
    };
    // queue.length is enough; full queue identity changes after each sync refresh
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [online, queue.length]);

  async function saveOffline() {
    const form = document.getElementById(formId) as HTMLFormElement | null;
    if (!form) return;
    const fd = new FormData(form);
    const payload: Record<string, string> = {};
    fd.forEach((v, k) => {
      payload[k] = String(v);
    });
    await enqueueMedicao(payload);
    await refresh();
    setMsg("Medição guardada offline (IndexedDB).");
  }

  return (
    <div className="rp-card flex flex-wrap items-center gap-3 p-3 text-sm">
      <span
        className={`rounded-full px-2 py-0.5 font-mono-label ${
          online ? "text-[#9ed9a6]" : "text-[var(--quartz)]"
        }`}
      >
        {online ? "Online" : "Offline"}
      </span>
      <span className="text-[var(--muted)]">Fila: {queue.length}</span>
      <button type="button" className="rp-btn rp-btn-ghost px-3 py-1 text-xs" onClick={() => void saveOffline()}>
        Salvar offline
      </button>
      {msg ? <span className="text-xs text-[var(--muted)]">{msg}</span> : null}
    </div>
  );
}
