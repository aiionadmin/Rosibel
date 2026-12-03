"use client";

import { useMemo, useState } from "react";
import { calcularBancada, type FormaBancada } from "@/lib/bancada";
import { brl } from "@/lib/format";
import { BancadaPreview3D } from "./BancadaPreview3D";

export function BancadaEditor({
  precoM2 = 890,
  precoLinear = 120,
}: {
  precoM2?: number;
  precoLinear?: number;
}) {
  const [forma, setForma] = useState<FormaBancada>("L");
  const [a, setA] = useState(280);
  const [b, setB] = useState(65);
  const [c, setC] = useState(180);
  const [d, setD] = useState(65);
  const [e, setE] = useState(180);
  const [saia, setSaia] = useState(8);
  const [frontao, setFrontao] = useState(10);
  const [textura, setTextura] = useState("#4a4a4a");
  const [furos, setFuros] = useState(0);
  const [recortes, setRecortes] = useState(0);
  const precoFuro = 45;
  const precoRecorte = 180;

  const geo = useMemo(
    () =>
      calcularBancada({
        forma,
        a,
        b,
        c,
        d,
        e,
        saiaCm: saia,
        frontaoCm: frontao,
      }),
    [forma, a, b, c, d, e, saia, frontao],
  );

  const areaFinal = Math.round(geo.areaM2 * 1.1 * 1000) / 1000;
  const total =
    Math.round(
      (areaFinal * precoM2 +
        (geo.linearBordaM + geo.linearSaiaM + geo.linearFrontaoM) * precoLinear +
        furos * precoFuro +
        recortes * precoRecorte) *
        100,
    ) / 100;

  const maxX = Math.max(...geo.polygons.flatMap((p) => p.map((pt) => pt.x)), 1);
  const maxY = Math.max(...geo.polygons.flatMap((p) => p.map((pt) => pt.y)), 1);
  const scale = Math.min(520 / maxX, 280 / maxY);

  return (
    <section className="rp-card grid gap-4 p-4 lg:grid-cols-2">
      <div className="grid gap-3">
        <h2 className="font-display text-xl font-black uppercase">Editor de bancada 2D/3D</h2>
        <div className="flex flex-wrap gap-2">
          {(["RETA", "L", "U"] as FormaBancada[]).map((f) => (
            <button
              key={f}
              type="button"
              className={`rp-btn px-3 py-1 text-xs ${forma === f ? "rp-btn-primary" : "rp-btn-ghost"}`}
              onClick={() => setForma(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <label className="grid gap-1 text-xs">
            <span className="font-mono-label text-[var(--muted)]">A (cm)</span>
            <input className="rp-input" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} />
          </label>
          <label className="grid gap-1 text-xs">
            <span className="font-mono-label text-[var(--muted)]">B (cm)</span>
            <input className="rp-input" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} />
          </label>
          {forma !== "RETA" ? (
            <>
              <label className="grid gap-1 text-xs">
                <span className="font-mono-label text-[var(--muted)]">C (cm)</span>
                <input className="rp-input" type="number" value={c} onChange={(e) => setC(Number(e.target.value))} />
              </label>
              <label className="grid gap-1 text-xs">
                <span className="font-mono-label text-[var(--muted)]">D (cm)</span>
                <input className="rp-input" type="number" value={d} onChange={(e) => setD(Number(e.target.value))} />
              </label>
            </>
          ) : null}
          {forma === "U" ? (
            <label className="grid gap-1 text-xs">
              <span className="font-mono-label text-[var(--muted)]">E (cm)</span>
              <input className="rp-input" type="number" value={e} onChange={(e) => setE(Number(e.target.value))} />
            </label>
          ) : null}
          <label className="grid gap-1 text-xs">
            <span className="font-mono-label text-[var(--muted)]">Saia (cm)</span>
            <input className="rp-input" type="number" value={saia} onChange={(e) => setSaia(Number(e.target.value))} />
          </label>
          <label className="grid gap-1 text-xs">
            <span className="font-mono-label text-[var(--muted)]">Frontão (cm)</span>
            <input
              className="rp-input"
              type="number"
              value={frontao}
              onChange={(e) => setFrontao(Number(e.target.value))}
            />
          </label>
          <label className="grid gap-1 text-xs">
            <span className="font-mono-label text-[var(--muted)]">Textura</span>
            <input className="rp-input h-10" type="color" value={textura} onChange={(e) => setTextura(e.target.value)} />
          </label>
          <label className="grid gap-1 text-xs">
            <span className="font-mono-label text-[var(--muted)]">Furos</span>
            <input className="rp-input" type="number" min={0} value={furos} onChange={(e) => setFuros(Number(e.target.value))} />
          </label>
          <label className="grid gap-1 text-xs">
            <span className="font-mono-label text-[var(--muted)]">Recortes</span>
            <input
              className="rp-input"
              type="number"
              min={0}
              value={recortes}
              onChange={(e) => setRecortes(Number(e.target.value))}
            />
          </label>
        </div>

        <svg
          viewBox={`0 0 ${maxX * scale + 20} ${maxY * scale + 20}`}
          className="w-full rounded border border-white/10 bg-[rgba(20,26,49,.7)]"
        >
          {geo.polygons.map((poly, i) => (
            <polygon
              key={i}
              points={poly.map((pt) => `${pt.x * scale + 10},${pt.y * scale + 10}`).join(" ")}
              fill={`${textura}99`}
              stroke="#bda77d"
              strokeWidth={2}
            />
          ))}
        </svg>

        <div className="grid gap-1 text-sm text-[var(--muted)]">
          <div>
            Área: <b className="text-[var(--bone)]">{geo.areaM2} m²</b> · c/ perda 10%: {areaFinal} m²
          </div>
          <div>
            Linear borda {geo.linearBordaM} m · saia {geo.linearSaiaM} m · frontão {geo.linearFrontaoM} m
          </div>
          <div className="text-[var(--quartz)]">Estimativa: {brl(total)}</div>
          <p className="text-xs">
            Furos/recortes na estimativa ({furos}×{brl(precoFuro)} / {recortes}×{brl(precoRecorte)}). Posição
            geométrica dos furos no 3D: TODO.
          </p>
        </div>
      </div>
      <BancadaPreview3D
        forma={forma}
        a={a / 100}
        b={b / 100}
        c={c / 100}
        d={d / 100}
        color={textura}
      />
    </section>
  );
}
