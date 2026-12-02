"use client";

/** Small chart helpers for the stochastic-process figures: charts with their own x and y scales,
 *  histograms (upright and sideways), curves, and a play clock. */

import { INK, MUTED, SANS, rgba, seg, tag, useFig, type FigFrame } from "./fig-kit";
import type { Ctx } from "./kit";

/** One colour per role, kept across the chapter. */
export const C = {
  ink: INK,
  muted: MUTED,
  part: "#4f6a9a",        // particles and their histogram
  drift: "#c27300",       // the rule that pushes (drift)
  noise: "#2a6fd6",       // the random kick (diffusion)
  left: "#7c3aed",        // the bump at −1
  right: "#0f9d6a",       // the bump at +1
  mid: "#8a919e",         // the middle spot
  red: "#e0314f",
};
export const SPOT_COL = [C.left, C.mid, C.right];

export type Chart = {
  x: number; y: number; w: number; h: number;
  xr: [number, number]; yr: [number, number];
  X: (u: number) => number; Y: (v: number) => number; U: (px: number) => number; V: (py: number) => number;
};
export function chart(x: number, y: number, w: number, h: number, xr: [number, number], yr: [number, number]): Chart {
  const kx = w / (xr[1] - xr[0]), ky = h / (yr[1] - yr[0]);
  return {
    x, y, w, h, xr, yr,
    X: (u) => x + (u - xr[0]) * kx, Y: (v) => y + h - (v - yr[0]) * ky,
    U: (px) => xr[0] + (px - x) / kx, V: (py) => yr[0] + (y + h - py) / ky,
  };
}

/** Faint frame, grid lines at the ticks, and tick labels. */
export function axes(ctx: Ctx, ch: Chart, o: { xt?: number[]; yt?: number[]; xf?: (v: number) => string; yf?: (v: number) => string; xl?: string; yl?: string; zero?: boolean; size?: number }) {
  const sz = o.size ?? 11;
  ctx.save();
  ctx.strokeStyle = "rgba(15,23,42,0.07)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  (o.xt ?? []).forEach((u) => { ctx.moveTo(ch.X(u), ch.y); ctx.lineTo(ch.X(u), ch.y + ch.h); });
  (o.yt ?? []).forEach((v) => { ctx.moveTo(ch.x, ch.Y(v)); ctx.lineTo(ch.x + ch.w, ch.Y(v)); });
  ctx.stroke();
  ctx.strokeStyle = "rgba(15,23,42,0.22)";
  ctx.strokeRect(ch.x, ch.y, ch.w, ch.h);
  ctx.restore();
  if (o.zero && ch.yr[0] < 0 && ch.yr[1] > 0) seg(ctx, ch.x, ch.Y(0), ch.x + ch.w, ch.Y(0), "rgba(15,23,42,0.3)", 1);
  if (o.xf) (o.xt ?? []).forEach((u) => tag(ctx, o.xf!(u), ch.X(u), ch.y + ch.h + 11, MUTED, sz, "center", 600));
  if (o.yf) (o.yt ?? []).forEach((v) => tag(ctx, o.yf!(v), ch.x - 5, ch.Y(v), MUTED, sz, "right", 600));
  if (o.xl) tag(ctx, o.xl, ch.x + ch.w, ch.y + ch.h + 26, MUTED, sz + 0.5, "right", 600);
  if (o.yl) tag(ctx, o.yl, ch.x + 4, ch.y - 9, MUTED, sz + 0.5, "left", 600);
}

export function clip(ctx: Ctx, ch: Chart) {
  ctx.beginPath();
  ctx.rect(ch.x, ch.y, ch.w, ch.h);
  ctx.clip();
}

/** Plot a function of the chart's x. */
export function fnLine(ctx: Ctx, ch: Chart, f: (u: number) => number, color: string, lw = 2, dash?: number[], n = 240) {
  ctx.save();
  clip(ctx, ch);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const u = ch.xr[0] + ((ch.xr[1] - ch.xr[0]) * i) / n, px = ch.X(u), py = ch.Y(f(u));
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

/** Fill between a function and y = base. */
export function fnFill(ctx: Ctx, ch: Chart, f: (u: number) => number, color: string, base = 0, n = 240) {
  ctx.save();
  clip(ctx, ch);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(ch.X(ch.xr[0]), ch.Y(base));
  for (let i = 0; i <= n; i++) { const u = ch.xr[0] + ((ch.xr[1] - ch.xr[0]) * i) / n; ctx.lineTo(ch.X(u), ch.Y(f(u))); }
  ctx.lineTo(ch.X(ch.xr[1]), ch.Y(base));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A polyline through points i = 0..n−1 given in chart units. */
export function poly(ctx: Ctx, ch: Chart, n: number, ux: (i: number) => number, uy: (i: number) => number, color: string, lw = 1.2, dash?: number[]) {
  if (n < 2) return;
  ctx.save();
  clip(ctx, ch);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  for (let i = 0; i < n; i++) { const px = ch.X(ux(i)), py = ch.Y(uy(i)); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
  ctx.stroke();
  ctx.restore();
}

/** Upright histogram: bins over [lo, hi] with heights in chart y units. */
export function bars(ctx: Ctx, ch: Chart, lo: number, hi: number, hs: ArrayLike<number>, fill: string, gap = 1) {
  const n = hs.length, bw = (hi - lo) / n;
  ctx.save();
  clip(ctx, ch);
  ctx.fillStyle = fill;
  for (let i = 0; i < n; i++) {
    if (hs[i] <= 0) continue;
    const x0 = ch.X(lo + i * bw), x1 = ch.X(lo + (i + 1) * bw), y = ch.Y(hs[i]);
    ctx.fillRect(x0 + gap / 2, y, Math.max(0.5, x1 - x0 - gap), ch.Y(ch.yr[0] < 0 ? 0 : ch.yr[0]) - y);
  }
  ctx.restore();
}

/** Sideways histogram beside a (t, x) chart: bins over x in [lo, hi], bar length = density × k pixels, starting at x0. */
export function sideBars(ctx: Ctx, Y: (v: number) => number, x0: number, lo: number, hi: number, dens: ArrayLike<number>, k: number, fill: string, maxLen = 1e9) {
  const n = dens.length, bw = (hi - lo) / n;
  ctx.save();
  ctx.fillStyle = fill;
  for (let i = 0; i < n; i++) {
    if (dens[i] <= 0) continue;
    const y0 = Y(lo + (i + 1) * bw), y1 = Y(lo + i * bw);
    ctx.fillRect(x0, y0 + 0.5, Math.min(maxLen, dens[i] * k), Math.max(0.5, y1 - y0 - 1));
  }
  ctx.restore();
}
/** Sideways density curve: x from lo to hi along Y, length f(x) × k from x0. */
export function sideCurve(ctx: Ctx, Y: (v: number) => number, x0: number, lo: number, hi: number, f: (v: number) => number, k: number, color: string, lw = 2, dash?: number[], maxLen = 1e9) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  for (let i = 0; i <= 200; i++) {
    const v = lo + ((hi - lo) * i) / 200, px = x0 + Math.min(maxLen, f(v) * k), py = Y(v);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

/** Text wrapped to a width; returns the y after the last line. */
export function wrap(ctx: Ctx, s: string, x: number, y: number, maxW: number, color: string, size = 12, lh = 17, weight = 600, align: CanvasTextAlign = "left") {
  ctx.save();
  ctx.font = `${weight} ${size}px ${SANS}`;
  const words = s.split(" ");
  let line = "", yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { tag(ctx, line, x, yy, color, size, align, weight); line = w; yy += lh; }
    else line = test;
  }
  if (line) tag(ctx, line, x, yy, color, size, align, weight);
  ctx.restore();
  return yy + lh;
}

/** A small legend swatch line and its label. */
export function key(ctx: Ctx, x: number, y: number, color: string, label: string, dash?: number[], size = 12, box = false) {
  if (box) { ctx.save(); ctx.fillStyle = color; ctx.fillRect(x, y - 5, 16, 10); ctx.restore(); }
  else seg(ctx, x, y, x + 18, y, color, 2.4, dash, "round");
  tag(ctx, label, x + 24, y, MUTED, size, "left", 600);
}

/** A play head kept in a useRef: set want/from in a click handler, read the value each frame with tick(). */
export type Clock = { on: boolean; t0: number; s0: number; want: boolean; from: number };
export const newClock = (): Clock => ({ on: false, t0: 0, s0: 0, want: false, from: 0 });
export function tick(c: Clock, t: number, rate: number, end: number, rest: number): { s: number; ended: boolean } {
  if (c.want && !c.on) { c.on = true; c.t0 = t; c.s0 = c.from; }
  if (!c.want && c.on) c.on = false;
  if (!c.on) return { s: rest, ended: false };
  const s = c.s0 + (t - c.t0) * rate;
  if (s >= end) { c.on = false; c.want = false; return { s: end, ended: true }; }
  return { s, ended: false };
}

/** useFig that skips frames while the canvas is still tiny (first layout). */
export function useStoFig(draw: (ctx: Ctx, w: number, h: number, t: number, f: FigFrame) => void) {
  return useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 160) return;
    draw(ctx, w, h, t, f);
  });
}

/** A light rounded panel. */
export function panel(ctx: Ctx, x: number, y: number, w: number, h: number, fill = "rgba(15,23,42,0.035)", stroke = "rgba(15,23,42,0.12)") {
  ctx.save();
  ctx.beginPath();
  const r = 8;
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export const fade = (hex: string, a: number) => rgba(hex, a);
export const sgn = (v: number, d = 2) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(d)}`;
