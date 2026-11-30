"use client";

/** Small drawing helpers shared by the probability essay figures: the 16 × 16 cat, the followed cell's ring, rows of part bars, axes. */

import { COL, INK, MUTED, clamp, rgba, seg, tag, text, textWidth, useFig } from "./fig-kit";
import { gray, type Ctx } from "./kit";
import { CELLS, N, PARTS } from "./prob-math";
import { PART_COLOR } from "./prob-draw";

export { useCatImage } from "./prob-draw";

export const PCOL = PARTS.map((p) => PART_COLOR[p]);
/** Text colour per part: the pale background and body colours are too light for text, so they get darker shades. */
export const PTEXT = ["#8a7462", "#a8692a", "#4f3022", "#7d4c33", "#b0566a", "#2f78bd"];
export const BLUE = "#2a6fd6";
export const AMBER = COL.q;
export const GREEN = COL.win;
export const RED = COL.neg;

/** Seconds since the previous frame, from a ref the figure keeps. */
export function tick(st: { last: number }, t: number) {
  const dt = clamp(t - st.last, 0, 0.1);
  st.last = t;
  return dt;
}
/** Move v toward target by a share of the gap each frame. */
export const toward = (v: number, target: number, dt: number, rate = 6) => {
  const n = v + (target - v) * Math.min(1, dt * rate);
  return Math.abs(n - target) < 1e-4 ? target : n;
};

export type CellOpts = {
  /** Part colours over the drawing, or each cell in its measured gray. */
  tint: boolean;
  /** 0 hides a cell under a white veil, 1 shows it fully. */
  alpha?: (i: number) => number;
  /** An inner frame colour for a cell. */
  edge?: (i: number) => string | null;
  /** An extra fill on top of a cell. */
  fill?: (i: number) => string | null;
};

/** The 16 × 16 picture at (x, y), side S. */
export function catCells(ctx: Ctx, img: HTMLImageElement | null, x: number, y: number, S: number, o: CellOpts) {
  const c = S / N;
  ctx.save();
  if (o.tint) {
    ctx.fillStyle = "#fdece2";
    ctx.fillRect(x, y, S, S);
    if (img) ctx.drawImage(img, 0, 0, 512, 512, x, y, S, S);
    CELLS.forEach((k) => {
      ctx.fillStyle = PART_COLOR[k.part];
      ctx.globalAlpha = k.part === "bg" ? 0.35 : 0.62;
      ctx.fillRect(x + k.c * c, y + k.r * c, c, c);
    });
    ctx.globalAlpha = 1;
  } else {
    CELLS.forEach((k) => { ctx.fillStyle = gray(k.x); ctx.fillRect(x + k.c * c, y + k.r * c, c, c); });
  }
  ctx.strokeStyle = "rgba(20,24,33,0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < N; i++) {
    ctx.moveTo(x + i * c + 0.5, y); ctx.lineTo(x + i * c + 0.5, y + S);
    ctx.moveTo(x, y + i * c + 0.5); ctx.lineTo(x + S, y + i * c + 0.5);
  }
  ctx.stroke();
  CELLS.forEach((k, i) => {
    const cx = x + k.c * c, cy = y + k.r * c, a = o.alpha ? clamp(o.alpha(i), 0, 1) : 1;
    if (a < 1) { ctx.fillStyle = `rgba(250,250,252,${0.82 * (1 - a)})`; ctx.fillRect(cx, cy, c, c); }
    ctx.globalAlpha = 0.25 + 0.75 * a;
    const f = o.fill?.(i);
    if (f) { ctx.fillStyle = f; ctx.fillRect(cx, cy, c, c); }
    const e = o.edge?.(i);
    if (e) { ctx.strokeStyle = e; ctx.lineWidth = Math.max(1.5, c * 0.1); ctx.strokeRect(cx + 1.5, cy + 1.5, c - 3, c - 3); }
    ctx.globalAlpha = 1;
  });
  ctx.strokeStyle = "rgba(15,23,42,0.2)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, S - 1, S - 1);
  ctx.restore();
}

/** Pixel centre of cell (r, c) in a picture drawn at (x, y) with side S. */
export const cellAt = (x: number, y: number, S: number, r: number, c: number) => [x + (c + 0.5) * (S / N), y + (r + 0.5) * (S / N)];

/** The followed cell: an amber ring and its name. */
export function ring(ctx: Ctx, cx: number, cy: number, rr: number, name: string | null, side: "left" | "right" = "left") {
  const r = Math.max(1, rr);
  ctx.save();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  if (name) tag(ctx, name, side === "left" ? cx - r - 5 : cx + r + 5, cy - r * 0.9, AMBER, 12, side === "left" ? "right" : "left", 700);
}

/** A small colour square before a part name. */
export function swatch(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y - s / 2, s, s);
  ctx.strokeStyle = "rgba(20,24,33,0.25)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y - s / 2 + 0.5, s - 1, s - 1);
}

export type RowOpts = {
  names: string[];
  /** Value at the full bar width. */
  max: number;
  nameW: number;
  rightW: number;
  /** Bar height inside the row. */
  bh?: number;
  /** A thin dark tick per row (e.g. the true share). */
  ghost?: (number | null)[];
  /** A pale fill behind the bar (e.g. the true share the counted bar chases). */
  under?: number[];
  right?: (i: number) => string;
  rightColor?: (i: number) => string;
  dim?: (i: number) => boolean;
  size?: number;
};

/** Six rows: swatch and part name, a bar on a track, and a readout at the right. */
export function partRows(ctx: Ctx, x: number, y: number, w: number, rowH: number, vals: number[], o: RowOpts) {
  const bx = x + o.nameW, bw = Math.max(20, w - o.nameW - o.rightW), bh = o.bh ?? Math.min(16, rowH * 0.46), size = o.size ?? 13;
  vals.forEach((v, i) => {
    const cy = y + i * rowH + rowH / 2, dim = o.dim?.(i) ?? false;
    ctx.save();
    ctx.globalAlpha = dim ? 0.35 : 1;
    swatch(ctx, x, cy, 11, PCOL[i]);
    tag(ctx, o.names[i], x + 17, cy, INK, size, "left", 600);
    ctx.fillStyle = "rgba(15,23,42,0.06)";
    ctx.fillRect(bx, cy - bh / 2, bw, bh);
    if (o.under) { ctx.fillStyle = rgba(PCOL[i], 0.35); ctx.fillRect(bx, cy - bh / 2, bw * clamp(o.under[i] / o.max, 0, 1), bh); }
    ctx.fillStyle = PCOL[i];
    ctx.fillRect(bx, cy - bh / 2, bw * clamp(v / o.max, 0, 1), bh);
    if (i === 0 || i === 1) { ctx.strokeStyle = "rgba(20,24,33,0.18)"; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, cy - bh / 2 + 0.5, Math.max(0, bw * clamp(v / o.max, 0, 1) - 1), bh - 1); }
    const g = o.ghost?.[i];
    if (g !== undefined && g !== null) { const gx = bx + bw * clamp(g / o.max, 0, 1); seg(ctx, gx, cy - bh / 2 - 4, gx, cy + bh / 2 + 4, INK, 2); }
    if (o.right) tag(ctx, o.right(i), bx + bw + 10, cy, o.rightColor?.(i) ?? INK, size, "left", 700);
    ctx.restore();
  });
  return { bx, bw };
}

/** A number axis from lo to hi at height y with ticks every step; returns the value-to-pixel map. */
export function axisX(ctx: Ctx, x0: number, x1: number, y: number, lo: number, hi: number, step: number, digits = 1, size = 11.5) {
  const X = (v: number) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
  seg(ctx, x0, y + 0.5, x1, y + 0.5, "rgba(15,23,42,0.35)", 1);
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) {
    const px = X(v);
    seg(ctx, px + 0.5, y, px + 0.5, y + 4, "rgba(15,23,42,0.35)", 1);
    text(ctx, v.toFixed(digits), px, y + 14, MUTED, size, "center", 500);
  }
  return X;
}

/** A word that fits: the long form if it fits in w, else the short form. */
export const fit = (ctx: Ctx, long: string, short: string, w: number, size = 13, weight = 600) => (textWidth(ctx, long, size, weight) <= w ? long : short);

/** Percent with one decimal, and with two below 1%. */
export const pc1 = (v: number) => (v > 0 && v < 0.01 ? `${(v * 100).toFixed(2)}%` : `${(v * 100).toFixed(1)}%`);

/** useFig that skips frames while the canvas has no size yet (the first frame can be 1 × 1). */
export function useProbFig(draw: Parameters<typeof useFig>[0]) {
  return useFig((ctx, w, h, t, f) => { if (w >= 80 && h >= 80) draw(ctx, w, h, t, f); });
}
