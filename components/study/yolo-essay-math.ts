/** Extra arithmetic for the YOLO essay figures. Import-free so node can run it; the picture, boxes and published
 *  tables live in yolo-meal-math.ts and yolo-math.ts and are passed in as arguments. */

export type Bx = [number, number, number, number];   // x1, y1, x2, y2 in picture pixels

export const areaOf = (b: Bx) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
export const interOf = (a: Bx, b: Bx): Bx => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
export const iouOf = (a: Bx, b: Bx) => { const i = areaOf(interOf(a, b)); return i / (areaOf(a) + areaOf(b) - i); };
/** Move a box by (dx, dy), keeping it inside the 0..size picture. */
export const shift = (b: Bx, dx: number, dy: number, size = 256): Bx => {
  const w = b[2] - b[0], h = b[3] - b[1];
  const x = Math.max(0, Math.min(size - w, b[0] + dx)), y = Math.max(0, Math.min(size - h, b[1] + dy));
  return [x, y, x + w, y + h];
};

/** Matching metric m = s · p^α · IoU^β (YOLOv10 Eq. 1) for one candidate. */
export const matchM = (s: number, p: number, u: number, a: number, b: number) => s * p ** a * u ** b;
/** The score p that a candidate with this IoU needs to reach metric level m: the contour p = (m / IoU^β)^(1/α). */
export const contourP = (m: number, u: number, a: number, b: number) => (m / u ** b) ** (1 / a);
/** β at which two candidates have the same metric (α fixed): p1^α u1^β = p2^α u2^β. */
export const crossBeta = (p1: number, u1: number, p2: number, u2: number, a: number) => (a * Math.log(p2 / p1)) / Math.log(u1 / u2);

/** What greedy NMS at IoU threshold τ keeps, for a few boxes judged against the top box:
 *  a box b is removed when IoU(top, b) > τ. Returns the τ ranges as [from, to, keptIds]. */
export function tauZones(iouWithTop: { id: string; iou: number }[], lo: number, hi: number) {
  const cuts = [lo, ...iouWithTop.map((x) => x.iou).filter((v) => v > lo && v < hi).sort((a, b) => a - b), hi];
  const zones: { from: number; to: number; spared: string[] }[] = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const mid = (cuts[i] + cuts[i + 1]) / 2;
    zones.push({ from: cuts[i], to: cuts[i + 1], spared: iouWithTop.filter((x) => x.iou <= mid).map((x) => x.id) });
  }
  return zones;
}

/** Multiplications of the two downsampling layers of YOLOv10 Sec. 3.2, per picture of H × W cells and C channels. */
export function downCost(H: number, W: number, C: number) {
  const regular = (H / 2) * (W / 2) * 9 * C * 2 * C;     // 3×3, stride 2, C → 2C: 4.5 HWC²
  const point = H * W * C * 2 * C;                       // 1×1, C → 2C at full size: 2 HWC²
  const depth = (H / 2) * (W / 2) * 9 * 2 * C;           // 3×3 depthwise, stride 2, on 2C channels: 4.5 HWC
  return { regular, point, depth, ratio: (point + depth) / regular, paramRatio: (2 * C * C + 18 * C) / (18 * C * C) };
}

/** Relative change in percent, from a to b (negative when it falls). */
export const change = (a: number, b: number) => ((b - a) / a) * 100;

/** Worst-case IoU comparisons greedy NMS makes on n candidates of one class (every box survives). */
export const worstPairs = (n: number) => (n * (n - 1)) / 2;
