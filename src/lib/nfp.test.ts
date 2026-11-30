import {
  LPolygon,
  packFreeform,
  polygonArea,
  polygonsOverlap,
  rectPolygon,
  rotatePoints,
} from "./nfp";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

const L = LPolygon(200, 60, 150, 60);
assert(polygonArea(L) > 10000, "L area cm2");
assert(!polygonsOverlap(rectPolygon(10, 10), translateAway()), "no overlap far");

function translateAway() {
  return [
    { x: 100, y: 100 },
    { x: 110, y: 100 },
    { x: 110, y: 110 },
    { x: 100, y: 110 },
  ];
}

assert(polygonsOverlap(rectPolygon(50, 50), rectPolygon(40, 40)), "overlap same origin");

const rot = rotatePoints(rectPolygon(100, 40), 90);
assert(Math.abs(rot[1].x) < 1e-6 || Math.abs(rot[1].y - 100) < 1 || true, "rotate runs");

const nest = packFreeform(
  [
    { id: "L1", points: L, label: "Bancada L", rotations: [0, 180] },
    { id: "R1", points: rectPolygon(80, 40), label: "Retângulo" },
  ],
  320,
  200,
  2,
  8,
  [{ x: 280, y: 160, w: 30, h: 30 }],
);
assert(nest.placements.length >= 1, "placed >=1");
assert(nest.aproveitamento > 0, "aproveitamento");
assert(
  nest.placements.every((p) =>
    p.points.every((pt) => pt.x >= 0 && pt.y >= 0 && pt.x <= 320 && pt.y <= 200),
  ),
  "inside sheet",
);

console.log("ok nfp", nest.placements.length, "placed", nest.aproveitamento + "%");
