"use client";

/** Drawing helpers for the SVM figures: cookies, lines and streets in a plane, heat maps and contours of a score, small charts. */

import { MUTED, SANS, clipTo, disc, seg, tag, useFig, type Bounds, type FigFrame, type Plane } from "./fig-kit";
import type { Ctx } from "./kit";

export const SC = {
  good: "#2a6fd6",     // a good cookie, y = −1
  bad: "#e0314f",      // a defect, y = +1
  sv: "#c27300",       // support vectors, the thing to look at
  perc: "#7c3aed",     // the perceptron's line
  win: "#0f9d6a",
};

type XY = number[];

/** A cookie: good ones are discs, defects are diamonds. `ring` draws the support-vector ring with that line width. */
export function cookie(ctx: Ctx, P: Plane, p: XY, y: number, o: { r?: number; alpha?: number; ring?: number; ringColor?: string } = {}) {
  const x = P.X(p[0]), yy = P.Y(p[1]), r = o.r ?? 6.5;
  if (o.ring) disc(ctx, x, yy, r + 5, null, o.ringColor ?? SC.sv, o.ring);
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  if (y > 0) {
    const s = r * 1.22;
    ctx.beginPath();
    ctx.moveTo(x, yy - s); ctx.lineTo(x + s, yy); ctx.lineTo(x, yy + s); ctx.lineTo(x - s, yy);
    ctx.closePath();
    ctx.fillStyle = SC.bad; ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.2; ctx.stroke();
  } else disc(ctx, x, yy, r, SC.good, "#ffffff", 1.2);
  ctx.restore();
}

/** The line w·x + b = c across the plane, clipped to it. */
export function wline(ctx: Ctx, P: Plane, w: XY, b: number, c: number, color: string, lw = 2, dash?: number[]) {
  const n2 = w[0] * w[0] + w[1] * w[1];
  if (n2 < 1e-12) return;
  const n = Math.sqrt(n2), d = [-w[1] / n, w[0] / n], p0 = [((c - b) * w[0]) / n2, ((c - b) * w[1]) / n2], L = 200;
  ctx.save();
  clipTo(ctx, P);
  seg(ctx, P.X(p0[0] - L * d[0]), P.Y(p0[1] - L * d[1]), P.X(p0[0] + L * d[0]), P.Y(p0[1] + L * d[1]), color, lw, dash);
  ctx.restore();
}

/** The street between w·x + b = −1 and +1, filled. */
export function street(ctx: Ctx, P: Plane, w: XY, b: number, fill = "rgba(15,23,42,0.07)", lo = -1, hi = 1) {
  const n2 = w[0] * w[0] + w[1] * w[1];
  if (n2 < 1e-12) return;
  const n = Math.sqrt(n2), d = [-w[1] / n, w[0] / n], L = 200;
  const p = (c: number, s: number) => [((c - b) * w[0]) / n2 + s * L * d[0], ((c - b) * w[1]) / n2 + s * L * d[1]];
  const q = [p(lo, -1), p(lo, 1), p(hi, 1), p(hi, -1)];
  ctx.save();
  clipTo(ctx, P);
  ctx.beginPath();
  q.forEach((v, i) => (i ? ctx.lineTo(P.X(v[0]), P.Y(v[1])) : ctx.moveTo(P.X(v[0]), P.Y(v[1]))));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

/** Where the line w·x + b = c meets the plane's frame: the point nearest to the frame's right or top edge, for a label. */
export function lineEnd(P: Plane, w: XY, b: number, c: number, pref: "right" | "top" = "right"): XY | null {
  const [x0, x1, y0, y1] = P.b, n2 = w[0] * w[0] + w[1] * w[1];
  if (n2 < 1e-12) return null;
  const pts: XY[] = [];
  if (Math.abs(w[1]) > 1e-9) for (const x of [x0, x1]) { const y = (c - b - w[0] * x) / w[1]; if (y >= y0 - 1e-9 && y <= y1 + 1e-9) pts.push([x, y]); }
  if (Math.abs(w[0]) > 1e-9) for (const y of [y0, y1]) { const x = (c - b - w[1] * y) / w[0]; if (x >= x0 - 1e-9 && x <= x1 + 1e-9) pts.push([x, y]); }
  if (!pts.length) return null;
  return pts.reduce((a, q) => (pref === "right" ? (q[0] > a[0] ? q : a) : (q[1] > a[1] ? q : a)));
}

/* ---- a score sampled on a grid: heat map and contours ---- */

export type Grid = { nx: number; ny: number; v: Float64Array; b: Bounds };
export function sampleGrid(b: Bounds, nx: number, ny: number, f: (x: number, y: number) => number): Grid {
  const v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = f(b[0] + ((b[1] - b[0]) * i) / (nx - 1), b[2] + ((b[3] - b[2]) * j) / (ny - 1));
  return { nx, ny, v, b };
}

/** A small canvas holding the grid's colours (one pixel per sample), drawn stretched and smoothed onto the plane. */
export function heatImage(g: Grid, color: (v: number) => [number, number, number, number]) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = g.nx; c.height = g.ny;
  const x = c.getContext("2d");
  if (!x) return null;
  const img = x.createImageData(g.nx, g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
    const [r, gg, bb, a] = color(g.v[j * g.nx + i]), o = ((g.ny - 1 - j) * g.nx + i) * 4;
    img.data[o] = r; img.data[o + 1] = gg; img.data[o + 2] = bb; img.data[o + 3] = a;
  }
  x.putImageData(img, 0, 0);
  return c;
}
export function drawHeat(ctx: Ctx, P: Plane, img: HTMLCanvasElement | null, g: Grid) {
  if (!img) return;
  const [x0, x1, y0, y1] = g.b, sx = (x1 - x0) / (g.nx - 1), sy = (y1 - y0) / (g.ny - 1);
  ctx.save();
  clipTo(ctx, P);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, P.X(x0 - sx / 2), P.Y(y1 + sy / 2), (x1 - x0 + sx) * P.k, (y1 - y0 + sy) * P.k);
  ctx.restore();
}
/** Red for defect scores, blue for good ones, fading to clear near zero. */
export const scoreColor = (s = 1.4, top = 0.3) => (v: number): [number, number, number, number] => {
  const a = Math.min(1, Math.abs(v) / s) * top * 255;
  return v > 0 ? [224, 49, 79, a] : [42, 111, 214, a];
};

/** The level line of the grid at `level` (marching squares). */
export function contour(ctx: Ctx, P: Plane, g: Grid, level: number, color: string, lw = 2, dash?: number[]) {
  const { nx, ny, v, b } = g, sx = (b[1] - b[0]) / (nx - 1), sy = (b[3] - b[2]) / (ny - 1);
  ctx.save();
  clipTo(ctx, P);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  const at = (i: number, j: number) => v[j * nx + i] - level;
  const px = (i: number) => P.X(b[0] + i * sx), py = (j: number) => P.Y(b[2] + j * sy);
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = at(i, j), c = at(i + 1, j), d = at(i + 1, j + 1), e = at(i, j + 1);
    const pts: number[][] = [];
    if ((a > 0) !== (c > 0)) { const t = a / (a - c); pts.push([px(i + t), py(j)]); }
    if ((c > 0) !== (d > 0)) { const t = c / (c - d); pts.push([px(i + 1), py(j + t)]); }
    if ((d > 0) !== (e > 0)) { const t = d / (d - e); pts.push([px(i + 1 - t), py(j + 1)]); }
    if ((e > 0) !== (a > 0)) { const t = e / (e - a); pts.push([px(i), py(j + 1 - t)]); }
    for (let k = 0; k + 1 < pts.length; k += 2) { ctx.moveTo(pts[k][0], pts[k][1]); ctx.lineTo(pts[k + 1][0], pts[k + 1][1]); }
  }
  ctx.stroke();
  ctx.restore();
}

/* ---- text and boxes ---- */

/** Haloed text wrapped at spaces to a width; returns the y below the last line. */
export function wrapTag(ctx: Ctx, s: string, x: number, y: number, maxW: number, color: string, size = 12.5, lh = 18, weight = 600, align: CanvasTextAlign = "left") {
  ctx.save();
  ctx.font = `${weight} ${size}px ${SANS}`;
  const words = s.split(" "), lines: string[] = [];
  let cur = "";
  for (const wd of words) {
    const next = cur ? `${cur} ${wd}` : wd;
    if (ctx.measureText(next).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = next;
  }
  if (cur) lines.push(cur);
  ctx.restore();
  lines.forEach((ln, i) => tag(ctx, ln, x, y + i * lh, color, size, align, weight));
  return y + lines.length * lh;
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string | null, stroke: string | null, lw = 1.2, r = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}

/** Axis names along the bottom and left edges of a plane. */
export function axisNames(ctx: Ctx, P: Plane, xName: string, yName: string, size = 11.5) {
  const [x0, x1, y0, y1] = P.b;
  tag(ctx, xName, P.X(x1) - 4, P.Y(y0) - 10, MUTED, size, "right", 600);
  tag(ctx, yName, P.X(x0) + 6, P.Y(y1) + 10, MUTED, size, "left", 600);
}

/** Faint frame around a plane. */
export function frame(ctx: Ctx, P: Plane) {
  const [x0, x1, y0, y1] = P.b;
  ctx.save();
  ctx.strokeStyle = "rgba(15,23,42,0.14)";
  ctx.lineWidth = 1;
  ctx.strokeRect(P.X(x0), P.Y(y1), (x1 - x0) * P.k, (y1 - y0) * P.k);
  ctx.restore();
}

/** A small chart box: maps data to pixels and draws a light frame. */
export type Chart = { x: number; y: number; w: number; h: number; X: (u: number) => number; Y: (v: number) => number; U: (px: number) => number };
export function chart(ctx: Ctx, x: number, y: number, w: number, h: number, ux: [number, number], vy: [number, number], gridY: number[] = []): Chart {
  const X = (u: number) => x + ((u - ux[0]) / (ux[1] - ux[0])) * w, Y = (v: number) => y + h - ((v - vy[0]) / (vy[1] - vy[0])) * h;
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.025)";
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  gridY.forEach((v) => seg(ctx, x, Y(v), x + w, Y(v), "rgba(15,23,42,0.08)", 1));
  seg(ctx, x, y + h, x + w, y + h, "rgba(15,23,42,0.3)", 1);
  seg(ctx, x, y, x, y + h, "rgba(15,23,42,0.3)", 1);
  return { x, y, w, h, X, Y, U: (px: number) => ux[0] + ((px - x) / w) * (ux[1] - ux[0]) };
}
export function polyline(ctx: Ctx, pts: number[][], color: string, lw = 2, dash?: number[]) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
  ctx.stroke();
  ctx.restore();
}

/** Thousands separators. */
export const big = (n: number) => Math.round(n).toLocaleString("en-US");
/** Bytes in the largest sensible unit. */
export const bytes = (n: number) => {
  const u = ["B", "KB", "MB", "GB", "TB", "PB"];
  let i = 0, v = n;
  while (v >= 1000 && i < u.length - 1) { v /= 1000; i++; }
  return `${parseFloat(v.toPrecision(3))} ${u[i]}`;
};

/** useFig that skips frames while the canvas has no real size yet. */
export function useSvmFig(draw: (ctx: Ctx, w: number, h: number, t: number, f: FigFrame) => void) {
  return useFig((ctx, w, h, t, f) => {
    if (w < 160 || h < 160) return;
    draw(ctx, w, h, t, f);
  });
}
