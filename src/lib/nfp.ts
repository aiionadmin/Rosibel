/**
 * Nesting de formas livres — starter (bottom-left + colisão poligonal).
 * Não é NFP geométrico completo; suficiente para L/U/polígonos convexos/côncavos simples.
 */

export type Pt = { x: number; y: number };

export type FreeformPiece = {
  id: string;
  /** polígono local (cm), fechado implicitamente */
  points: Pt[];
  label?: string;
  /** graus permitidos; default 0/90/180/270 */
  rotations?: number[];
};

export type FreeformPlacement = {
  id: string;
  x: number;
  y: number;
  rotation: number;
  points: Pt[];
  label?: string;
  bbox: { x: number; y: number; w: number; h: number };
};

export type FreeformResult = {
  placements: FreeformPlacement[];
  unplaced: FreeformPiece[];
  aproveitamento: number;
  usedArea: number;
};

export function bboxOf(pts: Pt[]) {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

export function polygonArea(pts: Pt[]) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

export function rotatePoints(pts: Pt[], deg: number): Pt[] {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return pts.map((p) => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c }));
}

export function translatePoints(pts: Pt[], dx: number, dy: number): Pt[] {
  return pts.map((p) => ({ x: p.x + dx, y: p.y + dy }));
}

/** Normaliza para min canto em (0,0). */
export function normalizeOrigin(pts: Pt[]): Pt[] {
  const b = bboxOf(pts);
  return translatePoints(pts, -b.x, -b.y);
}

function edges(pts: Pt[]) {
  const out: [Pt, Pt][] = [];
  for (let i = 0; i < pts.length; i++) {
    out.push([pts[i], pts[(i + 1) % pts.length]]);
  }
  return out;
}

function orient(a: Pt, b: Pt, c: Pt) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function onSeg(a: Pt, b: Pt, p: Pt) {
  return (
    Math.min(a.x, b.x) - 1e-9 <= p.x &&
    p.x <= Math.max(a.x, b.x) + 1e-9 &&
    Math.min(a.y, b.y) - 1e-9 <= p.y &&
    p.y <= Math.max(a.y, b.y) + 1e-9
  );
}

function segmentsIntersect(a: Pt, b: Pt, c: Pt, d: Pt) {
  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);
  if (o1 * o2 < 0 && o3 * o4 < 0) return true;
  if (Math.abs(o1) < 1e-9 && onSeg(a, b, c)) return true;
  if (Math.abs(o2) < 1e-9 && onSeg(a, b, d)) return true;
  if (Math.abs(o3) < 1e-9 && onSeg(c, d, a)) return true;
  if (Math.abs(o4) < 1e-9 && onSeg(c, d, b)) return true;
  return false;
}

export function pointInPolygon(pt: Pt, poly: Pt[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const hit =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

export function polygonsOverlap(a: Pt[], b: Pt[]) {
  const ba = bboxOf(a);
  const bb = bboxOf(b);
  if (
    ba.x + ba.w < bb.x ||
    bb.x + bb.w < ba.x ||
    ba.y + ba.h < bb.y ||
    bb.y + bb.h < ba.y
  ) {
    return false;
  }
  for (const [p, q] of edges(a)) {
    for (const [r, s] of edges(b)) {
      if (segmentsIntersect(p, q, r, s)) return true;
    }
  }
  if (pointInPolygon(a[0], b) || pointInPolygon(b[0], a)) return true;
  return false;
}

function inflate(pts: Pt[], gap: number): Pt[] {
  if (gap <= 0) return pts;
  const b = bboxOf(pts);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  return pts.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / len) * gap, y: p.y + (dy / len) * gap };
  });
}

export function rectPolygon(w: number, h: number): Pt[] {
  return [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
}

/** Bancada em L (cm). */
export function LPolygon(a: number, b: number, c: number, d: number): Pt[] {
  // horizontal bar a×b + vertical c×d sharing corner
  return [
    { x: 0, y: 0 },
    { x: a, y: 0 },
    { x: a, y: b },
    { x: d, y: b },
    { x: d, y: c },
    { x: 0, y: c },
  ];
}

/**
 * Bottom-left packing de polígonos com passo de grade.
 * step menor = melhor qualidade / mais CPU.
 */
export function packFreeform(
  pieces: FreeformPiece[],
  sheetW: number,
  sheetH: number,
  gap = 2,
  step = 5,
  defects: { x: number; y: number; w: number; h: number }[] = [],
): FreeformResult {
  const defectPolys = defects.map((d) =>
    translatePoints(rectPolygon(d.w, d.h), d.x, d.y),
  );
  const sorted = [...pieces].sort(
    (a, b) => polygonArea(b.points) - polygonArea(a.points),
  );
  const placements: FreeformPlacement[] = [];
  const unplaced: FreeformPiece[] = [];

  for (const piece of sorted) {
    const rots = piece.rotations ?? [0, 90, 180, 270];
    let placed: FreeformPlacement | null = null;

    outer: for (const rot of rots) {
      const local = normalizeOrigin(rotatePoints(piece.points, rot));
      const bb = bboxOf(local);
      if (bb.w + gap * 2 > sheetW || bb.h + gap * 2 > sheetH) continue;

      for (let y = gap; y + bb.h + gap <= sheetH + 1e-6; y += step) {
        for (let x = gap; x + bb.w + gap <= sheetW + 1e-6; x += step) {
          const world = translatePoints(local, x, y);
          const inflated = inflate(world, gap / 2);
          if (
            world.some(
              (p) =>
                p.x < gap - 1e-6 ||
                p.y < gap - 1e-6 ||
                p.x > sheetW - gap + 1e-6 ||
                p.y > sheetH - gap + 1e-6,
            )
          ) {
            continue;
          }
          let hit = false;
          for (const pl of placements) {
            if (polygonsOverlap(inflated, inflate(pl.points, gap / 2))) {
              hit = true;
              break;
            }
          }
          if (hit) continue;
          for (const d of defectPolys) {
            if (polygonsOverlap(world, d)) {
              hit = true;
              break;
            }
          }
          if (hit) continue;

          placed = {
            id: piece.id,
            x,
            y,
            rotation: rot,
            points: world,
            label: piece.label,
            bbox: { x, y, w: bb.w, h: bb.h },
          };
          break outer;
        }
      }
    }

    if (placed) placements.push(placed);
    else unplaced.push(piece);
  }

  const used = placements.reduce((s, p) => s + polygonArea(p.points), 0);
  const total = sheetW * sheetH;
  return {
    placements,
    unplaced,
    usedArea: used,
    aproveitamento: total ? Math.round((used / total) * 1000) / 10 : 0,
  };
}

/** Hull convexo (monotone chain). */
export function convexHull(pts: Pt[]): Pt[] {
  if (pts.length <= 2) return [...pts];
  const sorted = [...pts].sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Pt[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/**
 * NFP aproximado convexo–convexo via soma de Minkowski:
 * NFP(A,B) ≈ hull(A) ⊕ hull(-B) = { a + (-b) }.
 * Resultado: polígono das posições do referencial de B (min corner) onde B toca A.
 */
export function convexNfp(stationary: Pt[], orbiting: Pt[]): Pt[] {
  const A = convexHull(stationary);
  const B = convexHull(orbiting);
  const negB = B.map((p) => ({ x: -p.x, y: -p.y }));
  const sum: Pt[] = [];
  for (const a of A) {
    for (const b of negB) {
      sum.push({ x: a.x + b.x, y: a.y + b.y });
    }
  }
  return convexHull(sum);
}

/** Candidatos de colocação ao longo da borda do NFP (amostragem). */
export function nfpCandidateOffsets(nfp: Pt[], samplesPerEdge = 4): Pt[] {
  const out: Pt[] = [];
  if (nfp.length < 2) return out;
  for (let i = 0; i < nfp.length; i++) {
    const p = nfp[i];
    const q = nfp[(i + 1) % nfp.length];
    for (let s = 0; s < samplesPerEdge; s++) {
      const t = s / samplesPerEdge;
      out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    }
  }
  return out;
}

/**
 * Packing com NFP: candidatos da borda do NFP + verificação de colisão real.
 * Melhora o grid puro para peças convexas; côncavas usam hull + validação poligonal.
 */
export function packFreeformNfp(
  pieces: FreeformPiece[],
  sheetW: number,
  sheetH: number,
  gap = 2,
  defects: { x: number; y: number; w: number; h: number }[] = [],
): FreeformResult & { algoritmo: string; mmExport: string } {
  const defectPolys = defects.map((d) => translatePoints(rectPolygon(d.w, d.h), d.x, d.y));
  const sorted = [...pieces].sort((a, b) => polygonArea(b.points) - polygonArea(a.points));
  const placements: FreeformPlacement[] = [];
  const unplaced: FreeformPiece[] = [];

  for (const piece of sorted) {
    const rots = piece.rotations ?? [0, 90, 180, 270];
    let best: FreeformPlacement | null = null;
    let bestScore = Infinity;

    for (const rot of rots) {
      const local = normalizeOrigin(rotatePoints(piece.points, rot));
      const bb = bboxOf(local);
      if (bb.w + gap * 2 > sheetW || bb.h + gap * 2 > sheetH) continue;

      const candidates: Pt[] = [{ x: gap, y: gap }];
      // wall / corner starts
      for (let x = gap; x <= sheetW - bb.w - gap; x += Math.max(bb.w / 2, 10)) {
        candidates.push({ x, y: gap });
      }
      for (let y = gap; y <= sheetH - bb.h - gap; y += Math.max(bb.h / 2, 10)) {
        candidates.push({ x: gap, y });
      }

      for (const pl of placements) {
        const nfp = convexNfp(inflate(pl.points, gap), local);
        // NFP is in absolute coords relative to same origin as pl — offsets for local origin
        for (const off of nfpCandidateOffsets(nfp, 5)) {
          candidates.push({ x: off.x, y: off.y });
        }
      }

      for (const c of candidates) {
        const x = Math.max(gap, Math.min(sheetW - bb.w - gap, c.x));
        const y = Math.max(gap, Math.min(sheetH - bb.h - gap, c.y));
        const world = translatePoints(local, x, y);
        if (
          world.some(
            (p) =>
              p.x < gap - 1e-6 ||
              p.y < gap - 1e-6 ||
              p.x > sheetW - gap + 1e-6 ||
              p.y > sheetH - gap + 1e-6,
          )
        ) {
          continue;
        }
        let hit = false;
        for (const pl of placements) {
          if (polygonsOverlap(inflate(world, gap / 2), inflate(pl.points, gap / 2))) {
            hit = true;
            break;
          }
        }
        if (hit) continue;
        for (const d of defectPolys) {
          if (polygonsOverlap(world, d)) {
            hit = true;
            break;
          }
        }
        if (hit) continue;

        const score = y * sheetW + x; // bottom-left preference
        if (score < bestScore) {
          bestScore = score;
          best = {
            id: piece.id,
            x,
            y,
            rotation: rot,
            points: world,
            label: piece.label,
            bbox: { x, y, w: bb.w, h: bb.h },
          };
        }
      }
    }

    if (best) placements.push(best);
    else unplaced.push(piece);
  }

  const used = placements.reduce((s, p) => s + polygonArea(p.points), 0);
  const total = sheetW * sheetH;
  return {
    placements,
    unplaced,
    usedArea: used,
    aproveitamento: total ? Math.round((used / total) * 1000) / 10 : 0,
    algoritmo: "nfp-minkowski-convex-approx",
    mmExport: exportPlacementsMm(placements),
  };
}

/** Export CNC em mm (origem canto inferior esquerdo da chapa). */
export function exportPlacementsMm(placements: FreeformPlacement[], scaleCmToMm = 10): string {
  const lines = ["# Rosibel NFP export mm", `# pieces ${placements.length}`];
  for (const p of placements) {
    lines.push(`PIECE ${p.id} rot=${p.rotation} ${p.label || ""}`.trim());
    for (const pt of p.points) {
      lines.push(`${(pt.x * scaleCmToMm).toFixed(2)} ${(pt.y * scaleCmToMm).toFixed(2)}`);
    }
    lines.push("END");
  }
  return lines.join("\n");
}
