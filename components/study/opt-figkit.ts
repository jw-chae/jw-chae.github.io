"use client";

/** Drawing helpers for the optimization figures: the (b, w) map with its contours, the scatter of eight bowls, small charts,
 *  a 3-D surface you can turn, and a play head. Built on fig-kit; nothing here is shared with other chapters. */

import { useRef } from "react";
import { INK, MUTED, SANS, clamp, disc, rgba, seg, tag, type Bounds, type Plane } from "./fig-kit";
import type { Ctx } from "./kit";
import { CUPS, SALT, eig2, type Fit, type V2 } from "./opt-essay-math";

export const C = {
  step: "#c27300",      // the gradient-descent step and path
  up: "#e0314f",        // the gradient itself (uphill), a bound, a failure
  opt: "#0f9d6a",       // the bottom
  mom: "#7c3aed",       // momentum
  adam: "#2a6fd6",      // Adam
  sgd: "#9a6b3f",       // stochastic steps
  soft: "#0e7fc7",      // the soft (valley) direction
  steep: "#c27300",
  ink: INK,
};

/** Bowl i coloured by its broth: small bowls sky blue to big bowls violet. */
export function bowlCol(i: number, a = 1) {
  const t = i / (CUPS.length - 1);
  const c0 = [14, 127, 199], c1 = [124, 58, 237];
  const c = c0.map((v, k) => Math.round(v + (c1[k] - v) * t));
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

/* ------------------------------------------------------------------ */
/* the landscape seen from above                                       */
/* ------------------------------------------------------------------ */

const heatCache = new Map<string, HTMLCanvasElement>();
/** A soft colour wash of a function over a plane (low = blue, high = warm white), cached per key and size. */
export function heat(ctx: Ctx, P: Plane, key: string, fn: (u: number, v: number) => number, lo: number, hi: number) {
  const [x0, x1, y0, y1] = P.b;
  const px = P.X(x0), py = P.Y(y1), pw = P.X(x1) - P.X(x0), ph = P.Y(y0) - P.Y(y1);
  if (pw < 4 || ph < 4) return;
  const cw = Math.max(8, Math.round(pw / 3)), ch = Math.max(8, Math.round(ph / 3));
  const id = `${key}|${cw}x${ch}`;
  let cv = heatCache.get(id);
  if (!cv && typeof document !== "undefined") {
    cv = document.createElement("canvas");
    cv.width = cw; cv.height = ch;
    const c2 = cv.getContext("2d");
    if (c2) {
      const img = c2.createImageData(cw, ch);
      const llo = Math.log(lo), lhi = Math.log(hi);
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
        const u = x0 + ((i + 0.5) / cw) * (x1 - x0), v = y1 - ((j + 0.5) / ch) * (y1 - y0);
        const t = clamp((Math.log(Math.max(lo, fn(u, v))) - llo) / (lhi - llo), 0, 1);
        // blue (214, 230, 247) at the bottom to warm white (251, 246, 238) on the high ground
        const k = (j * cw + i) * 4;
        img.data[k] = 205 + 46 * t; img.data[k + 1] = 225 + 21 * t; img.data[k + 2] = 246 - 8 * t; img.data[k + 3] = 255;
      }
      c2.putImageData(img, 0, 0);
    }
    heatCache.set(id, cv);
    if (heatCache.size > 60) heatCache.delete(heatCache.keys().next().value as string);
  }
  if (!cv) return;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(cv, px, py, pw, ph);
  ctx.restore();
}

/** Contour levels of the salting rule: f* plus a geometric ladder. */
export const levelsOf = (F: Fit, base = 0.064, q = 1.8, n = 11) => Array.from({ length: n }, (_, k) => F.fOpt + base * q ** k);

/** The exact contour ellipses of the quadratic loss of a fit. */
export function ellipses(ctx: Ctx, P: Plane, F: Fit, levels: number[], color = "rgba(31,36,48,0.2)", lw = 1) {
  const e = eig2(F.H[0], F.H[1], F.H[2]);
  ctx.save();
  ctx.beginPath();
  ctx.rect(P.X(P.b[0]), P.Y(P.b[3]), (P.X(P.b[1]) - P.X(P.b[0])), (P.Y(P.b[2]) - P.Y(P.b[3])));
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  for (const c of levels) {
    const d = c - F.fOpt;
    if (d <= 0) continue;
    const r1 = Math.sqrt((2 * d) / e.l1), r2 = Math.sqrt((2 * d) / e.l2);
    ctx.beginPath();
    for (let k = 0; k <= 120; k++) {
      const t = (k / 120) * Math.PI * 2;
      const u = F.opt[0] + r1 * Math.cos(t) * e.v1[0] + r2 * Math.sin(t) * e.v2[0];
      const v = F.opt[1] + r1 * Math.cos(t) * e.v1[1] + r2 * Math.sin(t) * e.v2[1];
      if (k) ctx.lineTo(P.X(u), P.Y(v)); else ctx.moveTo(P.X(u), P.Y(v));
    }
    ctx.stroke();
  }
  ctx.restore();
}
/** One ellipse through a level (for highlighting the contour through a point). */
export function ellipseAt(ctx: Ctx, P: Plane, F: Fit, level: number, color: string, lw = 1.6, dash?: number[]) {
  ctx.save();
  if (dash) ctx.setLineDash(dash);
  ellipses(ctx, P, F, [level], color, lw);
  ctx.restore();
}

const segCache = new Map<string, number[][]>();
/** Contour segments of any function by marching squares on a grid over the bounds, cached by key. */
export function contourSegs(key: string, b: Bounds, fn: (u: number, v: number) => number, levels: number[], nx = 120, ny = 90) {
  const id = `${key}|${levels.join(",")}`;
  const hit = segCache.get(id);
  if (hit) return hit;
  const [x0, x1, y0, y1] = b;
  const U = (i: number) => x0 + (i / nx) * (x1 - x0), Vv = (j: number) => y0 + (j / ny) * (y1 - y0);
  const g: number[][] = [];
  for (let j = 0; j <= ny; j++) { const row: number[] = []; for (let i = 0; i <= nx; i++) row.push(fn(U(i), Vv(j))); g.push(row); }
  const out: number[][] = [];   // [level index, u1, v1, u2, v2]
  levels.forEach((c, li) => {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = g[j][i], bb = g[j][i + 1], cc = g[j + 1][i + 1], d = g[j + 1][i];
      const pts: number[][] = [];
      const edge = (fa: number, fb: number, ua: number, va: number, ub: number, vb: number) => {
        if ((fa < c) !== (fb < c)) { const t = (c - fa) / (fb - fa); pts.push([ua + (ub - ua) * t, va + (vb - va) * t]); }
      };
      edge(a, bb, U(i), Vv(j), U(i + 1), Vv(j));
      edge(bb, cc, U(i + 1), Vv(j), U(i + 1), Vv(j + 1));
      edge(cc, d, U(i + 1), Vv(j + 1), U(i), Vv(j + 1));
      edge(d, a, U(i), Vv(j + 1), U(i), Vv(j));
      if (pts.length >= 2) out.push([li, pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
      if (pts.length === 4) out.push([li, pts[2][0], pts[2][1], pts[3][0], pts[3][1]]);
    }
  });
  segCache.set(id, out);
  return out;
}
export function drawSegs(ctx: Ctx, P: Plane, segs: number[][], color: (li: number) => string, lw = 1) {
  ctx.save();
  ctx.lineWidth = lw;
  let cur = -1;
  for (const s of segs) {
    if (s[0] !== cur) { if (cur >= 0) ctx.stroke(); cur = s[0]; ctx.strokeStyle = color(cur); ctx.beginPath(); }
    ctx.moveTo(P.X(s[1]), P.Y(s[2]));
    ctx.lineTo(P.X(s[3]), P.Y(s[4]));
  }
  if (cur >= 0) ctx.stroke();
  ctx.restore();
}

/** A plane whose two axes get their own scale (only for maps where the shape is not the point). */
export function stretch(x: number, y: number, w: number, h: number, b: Bounds): Plane {
  const kx = w / (b[1] - b[0]), ky = h / (b[3] - b[2]);
  return { X: (u) => x + (u - b[0]) * kx, Y: (v) => y + h - (v - b[2]) * ky, U: (px) => b[0] + (px - x) / kx, V: (py) => b[2] + (y + h - py) / ky, k: Math.min(kx, ky), b };
}

/** Axis names and a few ticks around a parameter map. */
export function mapFrame(ctx: Ctx, P: Plane, nx: string, ny: string, step = 0.5, small = false, ystep = step) {
  const [x0, x1, y0, y1] = P.b;
  ctx.save();
  ctx.strokeStyle = "rgba(15,23,42,0.22)";
  ctx.lineWidth = 1;
  ctx.strokeRect(P.X(x0), P.Y(y1), P.X(x1) - P.X(x0), P.Y(y0) - P.Y(y1));
  ctx.restore();
  const fs = small ? 11 : 11.5;
  for (let u = Math.ceil(x0 / step) * step; u <= x1 + 1e-9; u += step) {
    seg(ctx, P.X(u), P.Y(y0), P.X(u), P.Y(y0) - 4, "rgba(15,23,42,0.35)", 1);
    tag(ctx, fmtTick(u), P.X(u), P.Y(y0) + 10, MUTED, fs, "center", 600);
  }
  for (let v = Math.ceil(y0 / ystep) * ystep; v <= y1 + 1e-9; v += ystep) {
    seg(ctx, P.X(x0), P.Y(v), P.X(x0) + 4, P.Y(v), "rgba(15,23,42,0.35)", 1);
    tag(ctx, fmtTick(v), P.X(x0) - 4, P.Y(v), MUTED, fs, "right", 600);
  }
  tag(ctx, nx, P.X(x1) - 2, P.Y(y0) + 24, MUTED, fs + 0.5, "right", 700);
  tag(ctx, ny, P.X(x0), P.Y(y1) - 11, MUTED, fs + 0.5, "left", 700);
}
const fmtTick = (v: number) => { const s = Math.abs(v) < 1e-9 ? "0" : Number(v.toFixed(3)).toString(); return s.startsWith("-") ? `−${s.slice(1)}` : s; };

/** The bottom of a bowl: a small green star-like disc. */
export function bottom(ctx: Ctx, x: number, y: number, label?: string, small = false) {
  disc(ctx, x, y, 6.5, rgba(C.opt, 0.18), C.opt, 1.6);
  disc(ctx, x, y, 2.6, C.opt, null);
  if (label) tag(ctx, label, x + 10, y + 12, C.opt, small ? 11.5 : 12, "left", 700);
}

/** A polyline of plane points. */
export function pathP(ctx: Ctx, P: Plane, pts: V2[], color: string, lw = 2, dots = 0, dash?: number[]) {
  if (pts.length > 1) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(P.X(q[0]), P.Y(q[1])) : ctx.moveTo(P.X(q[0]), P.Y(q[1]))));
    ctx.stroke();
    ctx.restore();
  }
  if (dots) pts.forEach((q) => disc(ctx, P.X(q[0]), P.Y(q[1]), dots, color, null));
}

/** Arrow in pixel coordinates with a head sized to the line. */
export function arrowPx(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lw = 2.4) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return;
  const head = Math.min(len * 0.6, Math.max(8, lw * 3.4)), a = Math.atan2(y2 - y1, x2 - x1);
  seg(ctx, x1, y1, x2 - Math.cos(a) * head * 0.8, y2 - Math.sin(a) * head * 0.8, color, lw, undefined, "round");
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a - 0.42), y2 - head * Math.sin(a - 0.42));
  ctx.lineTo(x2 - head * Math.cos(a + 0.42), y2 - head * Math.sin(a + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Clip a point to a plane's bounds (for arrows that would leave the map). */
export const inside = (P: Plane, p: V2, pad = 0): V2 => [clamp(p[0], P.b[0] + pad, P.b[1] - pad), clamp(p[1], P.b[2] + pad, P.b[3] - pad)];

/* ------------------------------------------------------------------ */
/* the eight bowls                                                      */
/* ------------------------------------------------------------------ */

export type Box = { x: number; y: number; w: number; h: number };
export const DATA_X: [number, number] = [0, 4.4];
export const DATA_Y: [number, number] = [0, 8.8];
export const dX = (B: Box, a: number) => B.x + ((a - DATA_X[0]) / (DATA_X[1] - DATA_X[0])) * B.w;
export const dY = (B: Box, g: number) => B.y + B.h - ((g - DATA_Y[0]) / (DATA_Y[1] - DATA_Y[0])) * B.h;
export const dSalt = (B: Box, py: number) => DATA_Y[0] + ((B.y + B.h - py) / B.h) * (DATA_Y[1] - DATA_Y[0]);

/** The scatter of the eight bowls (broth against the salt that tasted right) with axes, a rule and its residuals. */
export function bowls(ctx: Ctx, B: Box, line: V2 | null, o: { xName: string; yName: string; resid?: boolean; color?: string; dim?: number[]; hi?: number[]; small?: boolean } = { xName: "", yName: "" }) {
  const fs = o.small ? 11 : 11.5;
  ctx.save();
  ctx.strokeStyle = "rgba(15,23,42,0.22)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(B.x, B.y); ctx.lineTo(B.x, B.y + B.h); ctx.lineTo(B.x + B.w, B.y + B.h);
  ctx.stroke();
  ctx.restore();
  for (let a = 0; a <= 4; a++) { seg(ctx, dX(B, a), B.y + B.h, dX(B, a), B.y + B.h + 4, "rgba(15,23,42,0.35)", 1); tag(ctx, `${a}`, dX(B, a), B.y + B.h + 12, MUTED, fs, "center", 600); }
  for (let k = 0; k <= 8; k += 2) { seg(ctx, B.x - 4, dY(B, k), B.x, dY(B, k), "rgba(15,23,42,0.35)", 1); tag(ctx, `${k}`, B.x - 7, dY(B, k), MUTED, fs, "right", 600); }
  tag(ctx, o.xName, B.x + B.w, B.y + B.h + 27, MUTED, fs + 0.5, "right", 700);
  tag(ctx, o.yName, B.x + 6, B.y + 2, MUTED, fs + 0.5, "left", 700);
  if (line) {
    const [b, w] = line;
    ctx.save();
    ctx.beginPath();
    ctx.rect(B.x, B.y - 4, B.w, B.h + 4);
    ctx.clip();
    if (o.resid) CUPS.forEach((x, i) => seg(ctx, dX(B, x), dY(B, SALT[i]), dX(B, x), dY(B, w * x + b), rgba(C.up, 0.55), 1.4, [3, 3]));
    seg(ctx, dX(B, DATA_X[0]), dY(B, b + w * DATA_X[0]), dX(B, DATA_X[1]), dY(B, b + w * DATA_X[1]), o.color ?? C.step, 2.6, undefined, "round");
    ctx.restore();
  }
  CUPS.forEach((x, i) => {
    const dim = o.dim?.includes(i), hi = o.hi?.includes(i);
    disc(ctx, dX(B, x), dY(B, SALT[i]), hi ? 6 : 4.6, dim ? "rgba(31,36,48,0.18)" : hi ? bowlCol(i) : INK, hi ? "#ffffff" : null, 1.5);
  });
}

/* ------------------------------------------------------------------ */
/* small charts                                                         */
/* ------------------------------------------------------------------ */

export type Chart = Box & { x0: number; x1: number; y0: number; y1: number; logX?: boolean; logY?: boolean };
const tr = (v: number, lg?: boolean) => (lg ? Math.log10(Math.max(v, 1e-300)) : v);
export const cX = (G: Chart, v: number) => G.x + ((tr(v, G.logX) - tr(G.x0, G.logX)) / (tr(G.x1, G.logX) - tr(G.x0, G.logX))) * G.w;
export const cY = (G: Chart, v: number) => G.y + G.h - ((tr(v, G.logY) - tr(G.y0, G.logY)) / (tr(G.y1, G.logY) - tr(G.y0, G.logY))) * G.h;
export const cXinv = (G: Chart, px: number) => {
  const t = (px - G.x) / G.w, a = tr(G.x0, G.logX), b = tr(G.x1, G.logX), v = a + t * (b - a);
  return G.logX ? 10 ** v : v;
};

/** Axes of a chart: an L-shaped frame, names, and ticks given as values with labels. */
export function chartAxes(ctx: Ctx, G: Chart, xName: string, yName: string, xt: [number, string][], yt: [number, string][], small = false) {
  const fs = small ? 11 : 11.5;
  ctx.save();
  ctx.strokeStyle = "rgba(15,23,42,0.22)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(G.x, G.y); ctx.lineTo(G.x, G.y + G.h); ctx.lineTo(G.x + G.w, G.y + G.h);
  ctx.stroke();
  ctx.restore();
  xt.forEach(([v, s]) => { const x = cX(G, v); seg(ctx, x, G.y + G.h, x, G.y + G.h + 4, "rgba(15,23,42,0.35)", 1); tag(ctx, s, x, G.y + G.h + 12, MUTED, fs, "center", 600); });
  yt.forEach(([v, s]) => { const y = cY(G, v); seg(ctx, G.x - 4, y, G.x, y, "rgba(15,23,42,0.35)", 1); tag(ctx, s, G.x - 7, y, MUTED, fs, "right", 600); });
  if (xName) tag(ctx, xName, G.x + G.w, G.y + G.h + 27, MUTED, fs + 0.5, "right", 700);
  if (yName) tag(ctx, yName, G.x + 2, G.y - 11, MUTED, fs + 0.5, "left", 700);
}

/** A curve through chart points, clipped to the chart box. */
export function curve(ctx: Ctx, G: Chart, pts: [number, number][], color: string, lw = 2, dash?: number[]) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(G.x - 1, G.y - 2, G.w + 2, G.h + 4);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  let started = false;
  for (const [a, b] of pts) {
    if (!isFinite(b)) { started = false; continue; }
    const x = cX(G, a), y = clamp(cY(G, b), G.y - 40, G.y + G.h + 40);
    if (started) ctx.lineTo(x, y); else { ctx.moveTo(x, y); started = true; }
  }
  ctx.stroke();
  ctx.restore();
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const supNum = (e: number) => String(e).split("").map((ch) => (ch === "-" ? "⁻" : SUP[Number(ch)])).join("");
/** A power of ten as a tick label: 1000, 1, 0.01, 10⁻⁴. */
export const p10 = (e: number) => (e >= 0 && e <= 4 ? String(10 ** e) : e < 0 && e >= -3 ? (10 ** e).toFixed(-e) : `10${supNum(e)}`);
/** Powers of ten between lo and hi as ticks. */
export const decades = (lo: number, hi: number, every = 1): [number, string][] => {
  const out: [number, string][] = [];
  for (let e = Math.ceil(Math.log10(lo) - 1e-9); e <= Math.floor(Math.log10(hi) + 1e-9); e += every) out.push([10 ** e, p10(e)]);
  return out;
};

/* ------------------------------------------------------------------ */
/* the landscape from the side: a turnable 3-D surface                 */
/* ------------------------------------------------------------------ */

export type View3 = { az: number; el: number };
export type Surf = {
  key: string; b: Bounds; fn: (u: number, v: number) => number; z: (f: number) => number;   // z(f) in 0..1
  n?: number; water?: number | null; flat?: (u: number, v: number) => boolean; fh?: number;
};
/** Project a point (u, v in the bounds, z in 0..1) into a box. */
export function proj3(B: Box, b: Bounds, view: View3, u: number, v: number, z: number, zs = 0.5, fh = 0.4) {
  const cu = (b[0] + b[1]) / 2, cv = (b[2] + b[3]) / 2, half = Math.max(b[1] - b[0], b[3] - b[2]) / 2;
  const x = (u - cu) / half, y = (v - cv) / half, zz = (z - 0.35) * 2 * zs;
  const ca = Math.cos(view.az), sa = Math.sin(view.az), ce = Math.cos(view.el), se = Math.sin(view.el);
  const x1 = x * ca - y * sa, y1 = x * sa + y * ca;
  const S = Math.min(B.w * 0.34, B.h * fh);
  return { X: B.x + B.w / 2 + S * x1, Y: B.y + B.h / 2 - S * (y1 * se + zz * ce) + B.h * 0.04, depth: y1 * ce - zz * se };
}

/** A shaded surface drawn back to front, with the water plane at height `water` (in f) cutting it. */
export function surface(ctx: Ctx, B: Box, view: View3, S: Surf) {
  const n = S.n ?? 30, [x0, x1, y0, y1] = S.b;
  const U = (i: number) => x0 + (i / n) * (x1 - x0), Vv = (j: number) => y0 + (j / n) * (y1 - y0);
  const fz: number[][] = [], zz: number[][] = [];
  for (let j = 0; j <= n; j++) { const fr: number[] = [], zr: number[] = []; for (let i = 0; i <= n; i++) { const fv = S.fn(U(i), Vv(j)); fr.push(fv); zr.push(S.z(fv)); } fz.push(fr); zz.push(zr); }
  type Q = { d: number; pts: { X: number; Y: number }[]; z: number; f: number; shade: number; flat: boolean };
  const quads: Q[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, bb]) => proj3(B, S.b, view, U(a), Vv(bb), zz[bb][a], 0.5, S.fh));
    const zm = (zz[j][i] + zz[j][i + 1] + zz[j + 1][i + 1] + zz[j + 1][i]) / 4;
    const fm = (fz[j][i] + fz[j][i + 1] + fz[j + 1][i + 1] + fz[j + 1][i]) / 4;
    // light from the upper left: slope of z along the two grid directions
    const du = (zz[j][i + 1] + zz[j + 1][i + 1] - zz[j][i] - zz[j + 1][i]) / 2, dv = (zz[j + 1][i] + zz[j + 1][i + 1] - zz[j][i] - zz[j][i + 1]) / 2;
    const shade = clamp(0.5 - 2.6 * (du * Math.cos(view.az + 0.6) - dv * Math.sin(view.az + 0.6)), 0, 1);
    quads.push({ d: c.reduce((s, p) => s + p.depth, 0) / 4, pts: c, z: zm, f: fm, shade, flat: S.flat ? S.flat((U(i) + U(i + 1)) / 2, (Vv(j) + Vv(j + 1)) / 2) : false });
  }
  quads.sort((a, b) => b.d - a.d);
  ctx.save();
  ctx.lineJoin = "round";
  for (const q of quads) {
    ctx.beginPath();
    q.pts.forEach((p, k) => (k ? ctx.lineTo(p.X, p.Y) : ctx.moveTo(p.X, p.Y)));
    ctx.closePath();
    const t = clamp(q.z, 0, 1), s = q.shade;
    const under = S.water != null && q.f < S.water;
    const r = under ? 70 + 40 * s : q.flat ? 205 + 25 * s : 150 + 80 * t + 25 * s;
    const g = under ? 140 + 40 * s : q.flat ? 200 + 25 * s : 170 + 55 * t + 20 * s;
    const bl = under ? 225 + 25 * s : q.flat ? 195 + 25 * s : 215 - 40 * t + 15 * s;
    ctx.fillStyle = `rgb(${Math.round(r)},${Math.round(g)},${Math.round(bl)})`;
    ctx.fill();
    ctx.strokeStyle = "rgba(31,36,48,0.13)";
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  ctx.restore();
}

/** The contour at level c lifted onto the surface (marching squares on the same grid), drawn as one stroke. */
export function surfaceContour(ctx: Ctx, B: Box, view: View3, S: Surf, c: number, color: string, lw = 2.2, atFloor = false) {
  const segs = contourSegs(`surf|${S.key}`, S.b, S.fn, [c], 80, 80);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const s of segs) {
    const z = atFloor ? 0 : S.z(c);
    const a = proj3(B, S.b, view, s[1], s[2], z, 0.5, S.fh), bb = proj3(B, S.b, view, s[3], s[4], z, 0.5, S.fh);
    ctx.moveTo(a.X, a.Y); ctx.lineTo(bb.X, bb.Y);
  }
  ctx.stroke();
  ctx.restore();
}

/** A drag that turns a 3-D view: a box handle whose move() compares with the last pointer position. */
export function useTurn(init: View3) {
  const view = useRef<View3>({ ...init });
  const last = useRef({ x: 0, y: 0, t: 0 });
  const move = (px: number, py: number) => {
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    const L = last.current;
    if (now - L.t < 160) {
      view.current.az -= (px - L.x) * 0.012;
      view.current.el = clamp(view.current.el + (py - L.y) * 0.008, 0.18, Math.PI / 2);
    }
    last.current = { x: px, y: py, t: now };
  };
  const setAz = (az: number) => { view.current.az = az; };
  return { view, move, setAz };
}

/* ------------------------------------------------------------------ */
/* a play head                                                          */
/* ------------------------------------------------------------------ */

export type Clock = { on: boolean; t0: number; s0: number; want: boolean; from: number };
export const newClock = (): Clock => ({ on: false, t0: 0, s0: 0, want: false, from: 0 });
/** Advance a clock inside draw(). Returns the fractional step and whether it just reached the end. */
export function tick(c: Clock, t: number, rate: number, end: number, rest: number): { s: number; ended: boolean } {
  if (c.want && !c.on) { c.on = true; c.t0 = t; c.s0 = c.from; }
  if (!c.want && c.on) c.on = false;
  if (!c.on) return { s: rest, ended: false };
  const s = c.s0 + (t - c.t0) * rate;
  if (s >= end) { c.on = false; c.want = false; return { s: end, ended: true }; }
  return { s, ended: false };
}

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

/** Signed number with a real minus sign and a plus for positives. */
export const sg = (v: number, d = 2) => (Math.abs(v) < 0.5 * 10 ** -d ? (0).toFixed(d) : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(d)}`);
/** Small numbers in plain or scientific form. */
export const sci = (v: number, d = 2) => {
  if (!isFinite(v)) return "∞";
  if (v === 0) return "0";
  const a = Math.abs(v);
  if (a >= 0.01 && a < 1e4) return (v < 0 ? "−" : "") + a.toFixed(a >= 100 ? 0 : a >= 10 ? 1 : d + (a < 0.1 ? 1 : 0));
  const e = Math.floor(Math.log10(a)), m = a / 10 ** e;
  return `${v < 0 ? "−" : ""}${m.toFixed(1)}×10${supNum(e)}`;
};
