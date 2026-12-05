"use client";

/** Drawing helpers shared by the U-Net essay figures: the scallion crop of the 국밥 photo, per-cell maps, and the (quarter mean, own greenness) plane. */

import { useEffect, useRef } from "react";
import { COL, INK, MUTED, clamp, disc, rgba, tag, text } from "./fig-kit";
import type { Ctx } from "./kit";
import { CROP, PHOTO8, TRACKED, TRUTH8, UP8, WN, type Map2 } from "./unet-walk-math";

/** One colour per role, kept across the chapter. */
export const C = {
  cat: COL.win,            // a 파 cell, a right answer
  bg: "#9aa1ad",           // a soup (국물) cell
  up: COL.q,               // what comes up from below (the decoder side)
  skip: "#7c3aed",         // what crosses the skip connection
  fp: COL.neg,             // called 파, is soup
  fn: "#2a6fd6",           // is 파, was missed
  track: "rgba(15,23,42,0.07)",
  frame: "rgba(15,23,42,0.22)",
};

export const f2 = (v: number) => (Math.round(v * 100 + 1e-9) / 100).toFixed(2);
export const pc = (v: number) => { const x = v * 100; return x >= 99 || x < 1 ? `${x.toFixed(1)}%` : `${Math.round(x)}%`; };
/** A greenness value as a colour: plain soup (0) to dark scallion green (1). */
export const greenOf = (v: number) => {
  const t = clamp(v, 0, 1), mix = (a: number, b: number) => Math.round(a + (b - a) * t);
  return `rgb(${mix(239, 46)},${mix(232, 120)},${mix(218, 38)})`;
};
/** Ink that reads on top of greenOf(v). */
export const inkOn = (v: number) => (v > 0.5 ? "#ffffff" : INK);
export const PHOTO_SRC = "/study/gukbap-table.webp";

/** Loads an image once; the ref stays null until it has arrived (the canvas repaints every frame). */
export function useImage(src: string = PHOTO_SRC) {
  const ref = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    const img = new window.Image();
    img.onload = () => { ref.current = img; };
    img.src = src;
  }, [src]);
  return ref;
}

/** A map of cells, `fill(r, c)` per cell, with a hairline gap. */
export function cellsOf(ctx: Ctx, n: number, x: number, y: number, S: number, fill: (r: number, c: number) => string, gap = 1) {
  const c = S / n;
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
    ctx.fillStyle = fill(r, k);
    ctx.fillRect(x + k * c + gap / 2, y + r * c + gap / 2, c - gap, c - gap);
  }
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, lw = 1, dash?: number[]) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = lw;
  if (dash) ctx.setLineDash(dash);
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

/** The 8×8 crop as the photo itself (the measured greenness until the photo loads), with the cell grid on top. */
export function drawCrop(ctx: Ctx, img: HTMLImageElement | null, x: number, y: number, S: number, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  if (img) {
    const k = img.naturalWidth / CROP.src;
    ctx.drawImage(img, CROP.x * k, CROP.y * k, CROP.size * k, CROP.size * k, x, y, S, S);
  } else {
    cellsOf(ctx, WN, x, y, S, (r, c) => greenOf(PHOTO8.d[r * WN + c]), 0);
  }
  ctx.strokeStyle = "rgba(20,24,33,0.16)"; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < WN; i++) { ctx.moveTo(x + (i * S) / WN, y); ctx.lineTo(x + (i * S) / WN, y + S); ctx.moveTo(x, y + (i * S) / WN); ctx.lineTo(x + S, y + (i * S) / WN); }
  ctx.stroke();
  ctx.restore();
  box(ctx, x, y, S, S, C.frame);
}

/** Numbered disc on tracked cell i (0, 1, 2 for ①②③) of an 8×8 map drawn at (x, y, S). */
export function marker(ctx: Ctx, x: number, y: number, S: number, i: number, rad?: number) {
  const c = S / WN, [r, k] = TRACKED[i], cx = x + (k + 0.5) * c, cy = y + (r + 0.5) * c;
  pin(ctx, cx, cy, i, rad ?? Math.max(6, Math.min(9, c / 2 - 2)));
}
/** The numbered disc itself: ① amber, ② and ③ white. */
export function pin(ctx: Ctx, cx: number, cy: number, i: number, rad = 8) {
  disc(ctx, cx, cy, rad, i === 0 ? C.up : "#ffffff", INK, 1.2);
  text(ctx, String(i + 1), cx, cy + 0.5, i === 0 ? "#ffffff" : INK, rad < 7.5 ? 10 : 11.5, "center", 800);
}

/** A yes/no answer per cell against the truth: green right 파, faint right soup, red called-파-but-soup, blue missed 파. */
export function answerCells(ctx: Ctx, m: Map2 | { n: number; d: number[] }, truth: { n: number; d: number[] }, x: number, y: number, S: number, gap = 1) {
  cellsOf(ctx, m.n, x, y, S, (r, c) => {
    const v = m.d[r * m.n + c], t = truth.d[r * m.n + c];
    if (v && !t) return C.fp;
    if (!v && t) return C.fn;
    return v ? rgba(C.cat, 0.8) : C.track;
  }, gap);
  box(ctx, x, y, S, S, C.frame);
}

/** A 파 probability per cell (green, stronger = higher); a red frame marks a cell whose answer is wrong. */
export function probCells(ctx: Ctx, p: number[], x: number, y: number, S: number, truth = TRUTH8) {
  const n = truth.n, c = S / n;
  cellsOf(ctx, n, x, y, S, (r, k) => rgba(C.cat, 0.05 + 0.85 * p[r * n + k]));
  p.forEach((v, i) => {
    if ((v > 0.5 ? 1 : 0) !== truth.d[i]) box(ctx, x + (i % n) * c + 2, y + Math.floor(i / n) * c + 2, c - 4, c - 4, C.fp, 2);
  });
  box(ctx, x, y, S, S, C.frame);
}

/** Outline of a binary mask along cell borders. */
export function outline(ctx: Ctx, m: { n: number; d: number[] }, x: number, y: number, S: number, color: string, lw = 2) {
  const n = m.n, c = S / n, on = (r: number, k: number) => r >= 0 && k >= 0 && r < n && k < n && m.d[r * n + k] > 0;
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = "square";
  ctx.beginPath();
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
    if (!on(r, k)) continue;
    const x0 = x + k * c, y0 = y + r * c;
    if (!on(r - 1, k)) { ctx.moveTo(x0, y0); ctx.lineTo(x0 + c, y0); }
    if (!on(r + 1, k)) { ctx.moveTo(x0, y0 + c); ctx.lineTo(x0 + c, y0 + c); }
    if (!on(r, k - 1)) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + c); }
    if (!on(r, k + 1)) { ctx.moveTo(x0 + c, y0); ctx.lineTo(x0 + c, y0 + c); }
  }
  ctx.stroke();
  ctx.restore();
}

/* ---- the plane of two numbers per cell: x = quarter mean (comes up from below), y = own greenness (crosses the skip) ---- */

export const UB: [number, number, number, number] = [0.05, 0.62, 0.0, 0.9];
export type UVPlane = { x: number; y: number; w: number; h: number; X: (u: number) => number; Y: (s: number) => number; U: (px: number) => number; S: (py: number) => number };
export function uvPlane(x: number, y: number, w: number, h: number): UVPlane {
  const [u0, u1, s0, s1] = UB;
  return {
    x, y, w, h,
    X: (u) => x + ((u - u0) / (u1 - u0)) * w, Y: (s) => y + h - ((s - s0) / (s1 - s0)) * h,
    U: (px) => u0 + ((px - x) / w) * (u1 - u0), S: (py) => s0 + ((y + h - py) / h) * (s1 - s0),
  };
}
/** Axes with ticks and names. */
export function uvAxes(ctx: Ctx, P: UVPlane, xName: string, yName: string, xCol: string = C.up, yCol: string = C.skip) {
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.025)"; ctx.fillRect(P.x, P.y, P.w, P.h);
  ctx.strokeStyle = "rgba(15,23,42,0.07)"; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let u = 0.1; u <= UB[1] + 1e-9; u += 0.1) { ctx.moveTo(P.X(u), P.y); ctx.lineTo(P.X(u), P.y + P.h); }
  for (let s = 0; s <= UB[3] + 1e-9; s += 0.2) { ctx.moveTo(P.x, P.Y(s)); ctx.lineTo(P.x + P.w, P.Y(s)); }
  ctx.stroke();
  ctx.strokeStyle = "rgba(15,23,42,0.35)";
  ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(P.x, P.y + P.h); ctx.lineTo(P.x + P.w, P.y + P.h); ctx.stroke();
  ctx.restore();
  for (let u = 0.1; u <= UB[1] + 1e-9; u += 0.1) text(ctx, u.toFixed(1), P.X(u), P.y + P.h + 11, MUTED, 10.5, "center", 500);
  for (let s = 0; s <= UB[3] + 1e-9; s += 0.2) text(ctx, s.toFixed(1), P.x - 6, P.Y(s), MUTED, 10.5, "right", 500);
  tag(ctx, xName, P.x + P.w, P.y + P.h + 27, xCol, 12, "right", 700);
  ctx.save();
  ctx.translate(P.x - 30, P.y + P.h / 2);
  ctx.rotate(-Math.PI / 2);
  tag(ctx, yName, 0, 0, yCol, 12, "center", 700);
  ctx.restore();
}

/** A fixed small jitter per pixel so piles of equal values stay visible. */
export const JIT: [number, number][] = Array.from({ length: 64 }, (_, i) => {
  const a = Math.sin(i * 12.9898 + 4.1) * 43758.5453, b = Math.sin(i * 78.233 + 1.7) * 12345.6789;
  return [2 * (a - Math.floor(a)) - 1, 2 * (b - Math.floor(b)) - 1];
});
export const TRACK_IDX = TRACKED.map(([r, c]) => r * WN + c);
export const U_OF = (i: number) => UP8.d[i];
export const S_OF = (i: number) => PHOTO8.d[i];

/** The line a·u + b·s + c = 0 clipped to the plane, or null when it misses it. */
export function clipLine(P: UVPlane, a: number, b: number, c: number): [number, number, number, number] | null {
  const [u0, u1, s0, s1] = UB, pts: [number, number][] = [];
  if (Math.abs(b) > 1e-9) [u0, u1].forEach((u) => { const s = -(a * u + c) / b; if (s >= s0 - 1e-9 && s <= s1 + 1e-9) pts.push([u, s]); });
  if (Math.abs(a) > 1e-9) [s0, s1].forEach((s) => { const u = -(b * s + c) / a; if (u >= u0 - 1e-9 && u <= u1 + 1e-9) pts.push([u, s]); });
  if (pts.length < 2) return null;
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const A = pts[0], B = pts[pts.length - 1];
  return [P.X(A[0]), P.Y(A[1]), P.X(B[0]), P.Y(B[1])];
}

/** Tint the side of the plane where a·u + b·s + c > 0 (the 파 side). */
export function tintCatSide(ctx: Ctx, P: UVPlane, a: number, b: number, c: number, color: string) {
  const n = 48;
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const px = P.x + ((i + 0.5) / n) * P.w, py = P.y + ((j + 0.5) / n) * P.h;
    if (a * P.U(px) + b * P.S(py) + c > 0) ctx.fillRect(P.x + (i / n) * P.w, P.y + (j / n) * P.h, P.w / n + 0.5, P.h / n + 0.5);
  }
  ctx.restore();
}
