"use client";

/** Small drawing helpers for the causal-inference figures: colours, causal-graph nodes and edges, histograms, smooth toggles. */

import { INK, MUTED, disc, rgba, seg, tag, text } from "./fig-kit";
import type { Ctx } from "./kit";

export const C = {
  A: "#c27300",          // treatment A, open surgery
  B: "#2a6fd6",          // treatment B, percutaneous nephrolithotomy
  ok: "#0f9d6a",         // success
  bad: "#e0314f",        // failure
  large: "#6d28d9",      // large stone, the confounder
  small: "#c4b5fd",      // small stone
  z: "#7c3aed",          // the third variable in a graph
  truth: "#1f2430",
  causal: "#0f9d6a",
  leak: "#e0314f",
  faint: "rgba(31,36,48,0.18)",
};

/** Ease a value toward a target over time; jumps when reduced motion is on or on the first frame. */
export type Tween = { v: number; t: number };
export const tween = (v: number): Tween => ({ v, t: -1 });
export function approach(s: Tween, target: number, t: number, rate = 7, reduce = false) {
  if (reduce || s.t < 0) { s.v = target; s.t = t; return s.v; }
  const dt = Math.min(0.1, Math.max(0, t - s.t));
  s.t = t;
  s.v += (target - s.v) * (1 - Math.exp(-rate * dt));
  if (Math.abs(target - s.v) < 1e-3) s.v = target;
  return s.v;
}

/** Arrow in pixels from (x1, y1) to (x2, y2). */
export function arrow(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lw = 2, dash?: number[]) {
  const a = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return;
  const head = Math.min(len * 0.5, Math.max(8, lw * 3.6));
  seg(ctx, x1, y1, x2 - Math.cos(a) * head * 0.8, y2 - Math.sin(a) * head * 0.8, color, lw, dash, "round");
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

export type GNode = { x: number; y: number; r: number };
/** Arrow between two graph nodes, trimmed to their rims. */
export function edge(ctx: Ctx, a: GNode, b: GNode, color: string, lw = 2.2, dash?: number[]) {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
  arrow(ctx, a.x + ux * (a.r + 3), a.y + uy * (a.r + 3), b.x - ux * (b.r + 4), b.y - uy * (b.r + 4), color, lw, dash);
}
/** A cut mark across the middle of an edge. */
export function cutMark(ctx: Ctx, a: GNode, b: GNode, color: string, alpha = 1) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / d, ny = (b.x - a.x) / d;
  const c = rgba(color, alpha);
  seg(ctx, mx - nx * 11 - ny * 5, my - ny * 11 + nx * 5, mx + nx * 11 + ny * 5, my + ny * 11 - nx * 5, c, 2.4, undefined, "round");
  seg(ctx, mx - nx * 11 + ny * 5, my - ny * 11 - nx * 5, mx + nx * 11 - ny * 5, my + ny * 11 + nx * 5, c, 2.4, undefined, "round");
}
/** A graph node: a circle with a letter; `boxed` draws the square that marks a variable we condition on. */
export function gnode(ctx: Ctx, n: GNode, letter: string, color: string, o: { boxed?: number; fill?: string; size?: number } = {}) {
  const b = o.boxed ?? 0;
  if (b > 0.01) {
    const s = n.r + 6;
    ctx.save();
    ctx.globalAlpha = b;
    ctx.fillStyle = rgba(color, 0.12);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.rect(n.x - s, n.y - s, 2 * s, 2 * s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  disc(ctx, n.x, n.y, n.r, o.fill ?? "#ffffff", color, 2);
  text(ctx, letter, n.x, n.y + 0.5, color, o.size ?? 15, "center", 800);
}

/** Histogram of values in [lo, hi) with `bins` bins; returns the counts. */
export function binCounts(vals: number[], lo: number, hi: number, bins: number) {
  const c = new Array(bins).fill(0);
  for (const v of vals) { const k = Math.floor(((v - lo) / (hi - lo)) * bins); if (k >= 0 && k < bins) c[k]++; }
  return c;
}
/** Draw histogram bars inside a box (x, y top, w, h); bar heights relative to `top` count. */
export function histBars(ctx: Ctx, counts: number[], x: number, y: number, w: number, h: number, top: number, color: string) {
  const bw = w / counts.length;
  ctx.save();
  ctx.fillStyle = color;
  counts.forEach((c, i) => {
    if (!c) return;
    const bh = Math.max(1.5, (c / Math.max(1, top)) * h);
    ctx.fillRect(x + i * bw + 0.5, y + h - bh, Math.max(1, bw - 1), bh);
  });
  ctx.restore();
}

/** Signed percentage points, e.g. "+5.3%p". */
export const pp = (v: number, d = 1) => { const s = (v * 100).toFixed(d); return Number(s) === 0 ? `${(0).toFixed(d)}%p` : v > 0 ? `+${s}%p` : `−${s.slice(1)}%p`; };
/** Percentage with one decimal, e.g. "78.0%". */
export const pc = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;

/** A horizontal axis with ticks in a box. */
export function axisX(ctx: Ctx, x0: number, x1: number, y: number, ticks: { v: number; label: string }[], map: (v: number) => number, size = 11) {
  seg(ctx, x0, y, x1, y, "rgba(15,23,42,0.3)", 1);
  ticks.forEach((tk) => { const x = map(tk.v); seg(ctx, x, y, x, y + 4, "rgba(15,23,42,0.3)", 1); tag(ctx, tk.label, x, y + 13, MUTED, size, "center", 600); });
}

/** Wrap a label into lines that fit `maxW` (Korean has no spaces to rely on, so break by characters when needed). */
export function wrapLines(ctx: Ctx, s: string, maxW: number, size: number, weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", Arial, sans-serif`;
  const words = s.split(" "), lines: string[] = [];
  let cur = "";
  for (const wd of words) {
    const next = cur ? `${cur} ${wd}` : wd;
    if (ctx.measureText(next).width <= maxW || !cur) cur = next;
    else { lines.push(cur); cur = wd; }
  }
  if (cur) lines.push(cur);
  ctx.restore();
  return lines;
}
export function wrapTag(ctx: Ctx, s: string, x: number, y: number, maxW: number, color: string, size = 12, lh = 17, weight = 600, align: CanvasTextAlign = "left") {
  const lines = wrapLines(ctx, s, maxW, size, weight);
  lines.forEach((l, i) => tag(ctx, l, x, y + i * lh, color, size, align, weight));
  return lines.length * lh;
}

export { INK, MUTED };
