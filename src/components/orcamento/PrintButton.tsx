"use client";

export function PrintButton({ label = "Imprimir" }: { label?: string }) {
  return (
    <button type="button" className="rp-btn rp-btn-primary" onClick={() => window.print()}>
      {label}
    </button>
  );
}
