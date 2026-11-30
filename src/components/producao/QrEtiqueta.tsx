"use client";

import { useEffect, useState } from "react";
import { qrDataUrl } from "@/lib/qr";

export function QrEtiqueta({ value, label }: { value: string; label?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    void qrDataUrl(value, 140).then(setSrc);
  }, [value]);
  return (
    <div className="inline-flex flex-col items-center gap-1 rounded border border-white/10 bg-[#f6f3ee] p-2 text-[#141a31]">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={label || value} width={140} height={140} />
      ) : (
        <div className="h-[140px] w-[140px] animate-pulse bg-neutral-200" />
      )}
      <span className="max-w-[140px] truncate font-mono text-[0.65rem]">{label || value}</span>
    </div>
  );
}
