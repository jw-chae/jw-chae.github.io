/** Arithmetic behind the essay figures of the linear-algebra chapter. Import-free so node can run it; the measured cat grids
 *  (la-cat.ts) and the cell helpers (la-math.ts) are passed in by the callers. Every number the essay quotes comes from here
 *  or from la-math.ts and is checked by a node script. */

export type V = number[];
export type M = number[][];

const dot = (a: V, b: V) => a.reduce((s, v, i) => s + v * b[i], 0);
const norm = (a: V) => Math.sqrt(dot(a, a));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ---- 02 · every compared cell laid out by its length and its angle to the eye ---- */

/** A compared cell b seen from the eye a: its length, its angle to a (radians), and the point (len cos, len sin).
 *  Lengths, the angle, the dot product a·b = |a| x and the distance to any multiple c·a are exactly those of 3-D. */
export type Polar = { len: number; ang: number; x: number; y: number; dot: number; cos: number };
export function polar(a: V, b: V): Polar {
  const la = norm(a), lb = norm(b), c = clamp(dot(a, b) / (la * lb), -1, 1), ang = Math.acos(c);
  return { len: lb, ang, x: lb * Math.cos(ang), y: lb * Math.sin(ang), dot: dot(a, b), cos: c };
}
/** Distance from the shaded eye (c·a, on the axis at c·|a|) to a compared cell, optionally after both are scaled to length 1. */
export function polarDist(aLen: number, shade: number, p: Polar, toUnit: boolean) {
  const ex = toUnit ? 1 : shade * aLen, r = toUnit ? 1 : p.len;
  return Math.hypot(r * Math.cos(p.ang) - ex, r * Math.sin(p.ang));
}
/** Index of the nearest compared cell by distance for a shade. */
export const nearest = (aLen: number, shade: number, ps: Polar[], toUnit: boolean) =>
  ps.reduce((bi, p, i) => (polarDist(aLen, shade, p, toUnit) < polarDist(aLen, shade, ps[bi], toUnit) ? i : bi), 0);
/** The shades (scanning from 1 down to 0.05 in steps of 0.001) at which the nearest cell changes. */
export function flips(aLen: number, ps: Polar[]): { shade: number; idx: number }[] {
  const out: { shade: number; idx: number }[] = [];
  let prev = -1;
  for (let k = 1000; k >= 50; k--) {
    const s = k / 1000, i = nearest(aLen, s, ps, false);
    if (i !== prev) { out.push({ shade: s, idx: i }); prev = i; }
  }
  return out;
}

/* ---- 2 x 2 matrices: the plane figures of 03, 04, 05 and 06 ---- */

export const I2: M = [[1, 0], [0, 1]];
export const mul2 = (m: M, v: V): V => [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]];
export const mm2 = (a: M, b: M): M => [
  [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
  [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]],
];
export const det2 = (m: M) => m[0][0] * m[1][1] - m[0][1] * m[1][0];
export const inv2 = (m: M): M => { const d = det2(m); return [[m[1][1] / d, -m[0][1] / d], [-m[1][0] / d, m[0][0] / d]]; };
export const lerpM = (a: M, b: M, t: number): M => a.map((r, i) => r.map((v, j) => v + (b[i][j] - v) * t));
export const rot = (th: number): M => [[Math.cos(th), -Math.sin(th)], [Math.sin(th), Math.cos(th)]];
/** Matrix from its two columns: where (1, 0) and (0, 1) land. */
export const fromCols = (c1: V, c2: V): M => [[c1[0], c2[0]], [c1[1], c2[1]]];

/** Closed-form SVD of a 2 x 2 matrix as rotate, stretch, rotate: m = rot(phi) · diag(s1, s2) · rot(theta).
 *  s1 >= |s2|; s2 is negative when the matrix flips the plane (det < 0). */
export function svd2(m: M) {
  const [[a, b], [c, d]] = m;
  const E = (a + d) / 2, F = (a - d) / 2, G = (c + b) / 2, H = (c - b) / 2;
  const Q = Math.hypot(E, H), R = Math.hypot(F, G);
  const a1 = Math.atan2(G, F), a2 = Math.atan2(H, E);
  return { s1: Q + R, s2: Q - R, theta: (a2 - a1) / 2, phi: (a2 + a1) / 2 };
}
/** The matrix part-way through rotate (s in 0..1), stretch (1..2), rotate (2..3). */
export function svdStage(m: M, s: number): M {
  const { s1, s2, theta, phi } = svd2(m);
  const a1 = clamp(s, 0, 1), a2 = clamp(s - 1, 0, 1), a3 = clamp(s - 2, 0, 1);
  const S: M = [[1 + (s1 - 1) * a2, 0], [0, 1 + (s2 - 1) * a2]];
  return mm2(rot(phi * a3), mm2(S, rot(theta * a1)));
}

/** Two layers W then D with an optional ReLU between, part-way through: s in 0..1 applies W, 1..2 the ReLU, 2..3 D. */
export function foldAt(W: M, D: M, s: number, relu: boolean, p: V): V {
  const q = mul2(lerpM(I2, W, clamp(s, 0, 1)), p);
  const r = relu ? clamp(s - 1, 0, 1) : 0;
  const z = [q[0] < 0 ? q[0] * (1 - r) : q[0], q[1] < 0 ? q[1] * (1 - r) : q[1]];
  return mul2(lerpM(I2, D, clamp(s - 2, 0, 1)), z);
}

/* ---- 03 · a row of a layer scores every cell ---- */

/** The dot product of one row with every cell of an n x n colour grid. */
export const scoreGrid = (rgb: number[][][], row: V): M => rgb.map((r) => r.map((v) => dot(row, v)));

/* ---- 05 · what a layer cannot tell apart, drawn back in the colour cube ---- */

/** Where a colour lands once only the layer's outputs are kept, drawn as a colour again:
 *  "y": slide inside the plane of equal brightness onto the gray line (Y, Y, Y);
 *  "cc": slide along the gray direction (1, 1, 1) until the brightness is `level`;
 *  "ycc", "ycc4": nothing is lost, the colour stays. In every case the step taken lies in the layer's null space. */
export function seenAs(key: "y" | "cc" | "ycc" | "ycc4", yRow: V, x: V, level = 0.6): V {
  const y = dot(yRow, x);
  if (key === "y") return [y, y, y];
  if (key === "cc") return x.map((v) => v + (level - y));
  return [...x];
}
/** Corners of the polygon where the plane n·x = d cuts the unit cube, in order around the plane. */
export function cubeSlice(n: V, d: number): V[] {
  const pts: V[] = [];
  const corners = [0, 1];
  for (const ax of [0, 1, 2]) for (const u of corners) for (const v of corners) {
    const o = [0, 0, 0], i1 = (ax + 1) % 3, i2 = (ax + 2) % 3;
    o[i1] = u; o[i2] = v;
    const rest = d - n[i1] * u - n[i2] * v;
    if (Math.abs(n[ax]) < 1e-12) continue;
    const t = rest / n[ax];
    if (t >= -1e-9 && t <= 1 + 1e-9) { o[ax] = t; pts.push(o); }
  }
  if (pts.length < 3) return pts;
  const c = [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length);
  // two axes inside the plane to sort the corners by angle
  const nn = norm(n), nh = n.map((v) => v / nn);
  const t0 = Math.abs(nh[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const e1 = [t0[1] * nh[2] - t0[2] * nh[1], t0[2] * nh[0] - t0[0] * nh[2], t0[0] * nh[1] - t0[1] * nh[0]];
  const e2 = [nh[1] * e1[2] - nh[2] * e1[1], nh[2] * e1[0] - nh[0] * e1[2], nh[0] * e1[1] - nh[1] * e1[0]];
  const key = (p: V) => { const q = p.map((v, i) => v - c[i]); return Math.atan2(dot(q, e2), dot(q, e1)); };
  const uniq = pts.filter((p, i) => pts.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-7) === i);
  return uniq.sort((p, q) => key(p) - key(q));
}

/* ---- 07 · spread along a direction inside the plane of the first two principal directions ---- */

/** Variance of the points' coordinates along the line at angle phi from the first direction: λ1 cos² + λ2 sin². */
export const spreadAt = (l1: number, l2: number, phi: number) => l1 * Math.cos(phi) ** 2 + l2 * Math.sin(phi) ** 2;
/** Variance of the projections of 2-D points (already centred) on the unit direction at angle phi, computed point by point. */
export function spreadOf(pts: V[], phi: number) {
  const u = [Math.cos(phi), Math.sin(phi)];
  return pts.reduce((s, p) => s + dot(p, u) ** 2, 0) / pts.length;
}
