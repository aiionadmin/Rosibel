/** Empacotamento retangular simples (guilhotina / shelf) — etapa 2 do plano de corte. */

export type NestPiece = {
  id: string;
  w: number;
  h: number;
  label?: string;
  allowRotate?: boolean;
};

export type NestPlacement = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotated: boolean;
  label?: string;
};

export type NestSheet = {
  w: number;
  h: number;
  placements: NestPlacement[];
  usedArea: number;
  wasteArea: number;
  aproveitamento: number;
};

export type NestResult = {
  sheets: NestSheet[];
  unplaced: NestPiece[];
  aproveitamentoMedio: number;
};

function area(w: number, h: number) {
  return w * h;
}

/** Shelf packing: coloca peças em prateleiras horizontais. */
export function packRectangles(
  pieces: NestPiece[],
  sheetW: number,
  sheetH: number,
  gap = 2,
): NestResult {
  const sorted = [...pieces].sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h));
  const sheets: NestSheet[] = [];
  const unplaced: NestPiece[] = [];
  let remaining = [...sorted];

  while (remaining.length) {
    const placements: NestPlacement[] = [];
    let shelfY = gap;
    let shelfH = 0;
    let shelfX = gap;
    const still: NestPiece[] = [];

    for (const p of remaining) {
      const variants =
        p.allowRotate === false
          ? [{ w: p.w, h: p.h, rotated: false }]
          : [
              { w: p.w, h: p.h, rotated: false },
              { w: p.h, h: p.w, rotated: true },
            ];

      let placed = false;
      for (const v of variants) {
        if (v.w + gap * 2 > sheetW || v.h + gap * 2 > sheetH) continue;

        if (shelfX + v.w + gap > sheetW) {
          shelfY += shelfH + gap;
          shelfX = gap;
          shelfH = 0;
        }
        if (shelfY + v.h + gap > sheetH) continue;

        placements.push({
          id: p.id,
          x: shelfX,
          y: shelfY,
          w: v.w,
          h: v.h,
          rotated: v.rotated,
          label: p.label,
        });
        shelfX += v.w + gap;
        shelfH = Math.max(shelfH, v.h);
        placed = true;
        break;
      }
      if (!placed) still.push(p);
    }

    if (!placements.length) {
      // peça que não cabe em nenhuma chapa
      unplaced.push(...still.length ? still : remaining);
      break;
    }

    const used = placements.reduce((s, pl) => s + area(pl.w, pl.h), 0);
    const total = area(sheetW, sheetH);
    sheets.push({
      w: sheetW,
      h: sheetH,
      placements,
      usedArea: used,
      wasteArea: total - used,
      aproveitamento: Math.round((used / total) * 1000) / 10,
    });
    remaining = still;
  }

  const avg =
    sheets.length === 0
      ? 0
      : Math.round(
          (sheets.reduce((s, sh) => s + sh.aproveitamento, 0) / sheets.length) * 10,
        ) / 10;

  return { sheets, unplaced, aproveitamentoMedio: avg };
}
