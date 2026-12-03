/** Parser DXF mínimo: LINE e LWPOLYLINE → polilinhas para SVG. */

export type DxfPolyline = {
  points: { x: number; y: number }[];
  closed: boolean;
  layer: string;
};

export type DxfModel = {
  polylines: DxfPolyline[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
  layers: string[];
};

function parseGroupCodes(text: string): Array<{ code: number; value: string }> {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const groups: Array<{ code: number; value: string }> = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number(lines[i].trim());
    if (Number.isNaN(code)) continue;
    groups.push({ code, value: lines[i + 1] });
  }
  return groups;
}

export function parseDxf(text: string): DxfModel {
  const groups = parseGroupCodes(text);
  const polylines: DxfPolyline[] = [];
  const layers = new Set<string>();

  let i = 0;
  while (i < groups.length) {
    const g = groups[i];
    if (g.code === 0 && g.value.trim() === "LINE") {
      let x1 = 0,
        y1 = 0,
        x2 = 0,
        y2 = 0,
        layer = "0";
      i++;
      while (i < groups.length && groups[i].code !== 0) {
        const c = groups[i];
        if (c.code === 8) layer = c.value.trim();
        if (c.code === 10) x1 = Number(c.value);
        if (c.code === 20) y1 = Number(c.value);
        if (c.code === 11) x2 = Number(c.value);
        if (c.code === 21) y2 = Number(c.value);
        i++;
      }
      layers.add(layer);
      polylines.push({
        points: [
          { x: x1, y: y1 },
          { x: x2, y: y2 },
        ],
        closed: false,
        layer,
      });
      continue;
    }

    if (g.code === 0 && g.value.trim() === "LWPOLYLINE") {
      let layer = "0";
      let closed = false;
      const xs: number[] = [];
      const ys: number[] = [];
      i++;
      while (i < groups.length && groups[i].code !== 0) {
        const c = groups[i];
        if (c.code === 8) layer = c.value.trim();
        if (c.code === 70) closed = (Number(c.value) & 1) === 1;
        if (c.code === 10) xs.push(Number(c.value));
        if (c.code === 20) ys.push(Number(c.value));
        i++;
      }
      const points = xs.map((x, idx) => ({ x, y: ys[idx] ?? 0 }));
      if (points.length) {
        layers.add(layer);
        polylines.push({ points, closed, layer });
      }
      continue;
    }

    i++;
  }

  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const pl of polylines) {
    for (const p of pl.points) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 100;
    maxY = 100;
  }

  return {
    polylines,
    bounds: { minX, minY, maxX, maxY },
    layers: [...layers],
  };
}

export function dxfToSvg(model: DxfModel, width = 640, height = 400): string {
  const { minX, minY, maxX, maxY } = model.bounds;
  const bw = Math.max(1, maxX - minX);
  const bh = Math.max(1, maxY - minY);
  const pad = 16;
  const sx = (width - pad * 2) / bw;
  const sy = (height - pad * 2) / bh;
  const s = Math.min(sx, sy);
  const tx = (x: number) => pad + (x - minX) * s;
  // DXF Y up → SVG Y down
  const ty = (y: number) => height - pad - (y - minY) * s;

  const paths = model.polylines
    .map((pl) => {
      const d = pl.points
        .map((p, idx) => `${idx === 0 ? "M" : "L"}${tx(p.x).toFixed(1)},${ty(p.y).toFixed(1)}`)
        .join(" ");
      return `<path d="${d}${pl.closed ? " Z" : ""}" fill="none" stroke="#bda77d" stroke-width="1.5" data-layer="${pl.layer}" />`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" style="background:#141a31;border:1px solid rgba(246,243,238,.12)">${paths}</svg>`;
}

/** Área e perímetro aproximados de contornos fechados. */
export function extractClosedPieces(model: DxfModel) {
  return model.polylines
    .filter((p) => p.closed && p.points.length >= 3)
    .map((pl, idx) => {
      // shoelace
      let a = 0;
      let peri = 0;
      for (let i = 0; i < pl.points.length; i++) {
        const p = pl.points[i];
        const q = pl.points[(i + 1) % pl.points.length];
        a += p.x * q.y - q.x * p.y;
        peri += Math.hypot(q.x - p.x, q.y - p.y);
      }
      const area = Math.abs(a) / 2;
      const xs = pl.points.map((p) => p.x);
      const ys = pl.points.map((p) => p.y);
      return {
        id: `p${idx + 1}`,
        layer: pl.layer,
        area,
        perimeter: peri,
        width: Math.max(...xs) - Math.min(...xs),
        height: Math.max(...ys) - Math.min(...ys),
      };
    });
}

export const DEMO_DXF = `0
SECTION
2
ENTITIES
0
LWPOLYLINE
8
PECAS
70
1
90
4
10
0
20
0
10
220
20
0
10
220
20
65
10
0
20
65
0
LWPOLYLINE
8
PECAS
70
1
90
4
10
0
20
80
10
220
20
80
10
220
20
92
10
0
20
92
0
LINE
8
COTAS
10
0
20
-10
11
220
21
-10
0
ENDSEC
0
EOF
`;
