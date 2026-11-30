"use client";

/** Small helpers shared by the CNN essay figures (cnn-figs-a/b/c.tsx): grids of cells, signed colours, clocks. */

import { useRef } from "react";
import { clamp, rgba, tag, text } from "./fig-kit";
import type { Ctx } from "./kit";
import type { Grid } from "./cnn-math";

export const BLUE = "#2a6fd6";
export const RED = "#e0314f";
export const ORANGE = "#c27300";
export const GREEN = "#0f9d6a";
export const LINE = "rgba(15,23,42,0.16)";

/** Brightness 0..1 as a gray, like a real photo. */
export const grayOf = (v: number) => {
  const g = Math.round(18 + clamp(v, 0, 1) * 226);
  return `rgb(${g},${g},${Math.min(255, g + 3)})`;
};

/** Signed value as colour: blue positive, red negative, white near zero; saturates at |v| = s. */
export const signedOf = (v: number, s: number) => {
  const a = s > 0 ? clamp(Math.abs(v) / s, 0, 1) : 0;
  const [r, g, b] = v >= 0 ? [42, 111, 214] : [224, 49, 79];
  const m = (c: number) => Math.round(255 + (c - 255) * a);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
};

/** Non-negative activation as amber on white. */
export const heatOf = (v: number, s = 1) => {
  const a = clamp(v / s, 0, 1);
  const m = (c: number) => Math.round(255 + (c - 255) * a);
  return `rgb(${m(194)},${m(115)},${m(0)})`;
};

/** Draw a grid's cells as squares of side `cell`; `gap` leaves a thin seam between cells. */
export function gridCells(ctx: Ctx, x: number, y: number, cell: number, g: Grid, color: (v: number, i: number) => string, gap = 0) {
  for (let r = 0; r < g.n; r++) for (let c = 0; c < g.n; c++) {
    const i = r * g.n + c;
    ctx.fillStyle = color(g.d[i], i);
    ctx.fillRect(x + c * cell + gap / 2, y + r * cell + gap / 2, cell - gap + (gap ? 0 : 0.5), cell - gap + (gap ? 0 : 0.5));
  }
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, lw = 2, dash?: number[]) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  if (dash) ctx.setLineDash(dash);
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

export function fillBox(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** A 3×3 (or n×n) block of weights: coloured squares with the number written inside. */
export function weightCells(ctx: Ctx, x: number, y: number, cell: number, k: number[], scale: number, digits = 2, size?: number) {
  const n = Math.round(Math.sqrt(k.length));
  k.forEach((v, i) => {
    const cx = x + (i % n) * cell, cy = y + Math.floor(i / n) * cell;
    ctx.fillStyle = signedOf(v, scale);
    ctx.fillRect(cx + 1, cy + 1, cell - 2, cell - 2);
    const strong = Math.abs(v) / scale > 0.55;
    const s = Math.abs(v) < 0.005 ? "0" : fmtW(v, digits);
    text(ctx, s, cx + cell / 2, cy + cell / 2 + 0.5, strong ? "#ffffff" : "#1f2430", size ?? clamp(cell * 0.3, 10.5, 15), "center", 700);
  });
  box(ctx, x, y, cell * n, cell * n, "rgba(15,23,42,0.35)", 1.2);
}

/** Weight with a real minus sign, trailing zeros dropped ("−1", "0.11", "5"). */
export const fmtW = (v: number, d = 2) => {
  const s = Number(v.toFixed(d)).toString();
  return s.startsWith("-") ? `−${s.slice(1)}` : s;
};

/** A labelled horizontal probability bar. */
export function probBar(ctx: Ctx, x: number, y: number, w: number, h: number, p: number, color: string, label: string, value: string, size = 13) {
  ctx.fillStyle = "rgba(15,23,42,0.07)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamp(p, 0, 1), h);
  tag(ctx, label, x, y - 11, "#1f2430", size, "left", 700);
  tag(ctx, value, x + w, y - 11, color, size + 1, "right", 800);
}

/** Animation clock that restarts whenever `key` changes. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/** Faint orange lines from one rectangle's corners to another's: the magnifier look. */
export function lensLines(ctx: Ctx, a: [number, number, number, number], b: [number, number, number, number], alpha = 0.35) {
  ctx.save();
  ctx.strokeStyle = rgba(ORANGE, alpha);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(a[0] + a[2], a[1]); ctx.lineTo(b[0], b[1]);
  ctx.moveTo(a[0] + a[2], a[1] + a[3]); ctx.lineTo(b[0], b[1] + b[3]);
  ctx.stroke();
  ctx.restore();
}
