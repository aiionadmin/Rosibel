"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/** Leitura de QR via BarcodeDetector (Chrome) — fallback: campo manual. */
export function QrScanner({ posto }: { posto: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState<string | null>(null);
  const [active, setActive] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!active) return;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let cancelled = false;

    (async () => {
      try {
        const BD = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect: (s: CanvasImageSource) => Promise<{ rawValue?: string }[]> } }).BarcodeDetector;
        if (typeof window === "undefined" || !BD) {
          setErr("Câmera QR não suportada neste browser — use o campo manual.");
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled || !videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        const detector = new BD({ formats: ["qr_code"] });
        timer = setInterval(async () => {
          if (!videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const raw = codes[0]?.rawValue;
            if (raw) {
              router.push(
                `/auth/app/chao-fabrica?posto=${encodeURIComponent(posto)}&qr=${encodeURIComponent(raw)}`,
              );
              setActive(false);
            }
          } catch {
            /* frame skip */
          }
        }, 500);
      } catch {
        setErr("Sem permissão de câmera — use o campo manual.");
      }
    })();

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active, posto, router]);

  return (
    <div className="grid gap-2">
      <button
        type="button"
        className="rp-btn rp-btn-ghost text-xs"
        onClick={() => {
          setErr(null);
          setActive((v) => !v);
        }}
      >
        {active ? "Parar câmera" : "Ler QR com câmera"}
      </button>
      {active ? (
        <video ref={videoRef} className="max-h-48 w-full max-w-sm rounded border border-white/10" muted playsInline />
      ) : null}
      {err ? <p className="text-xs text-[var(--muted)]">{err}</p> : null}
    </div>
  );
}
