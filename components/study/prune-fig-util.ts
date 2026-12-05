"use client";

/** Drawing helpers for the pruning essay figures: the 국밥 photo map, weight grids and small charts, all with fig-kit text. */

import { useRef } from "react";
import { INK, MUTED, clamp, rgba, seg, tag, text } from "./fig-kit";
import type { Ctx } from "./kit";
import { mealImage } from "./prune-kit";

export const WPOS = "#2a6fd6";        // positive weight
export const WNEG = "#e0314f";        // negative weight, and wrong answers
export const AMB = "#c27300";         // the thing the reader moves, magnitude order
export const VIO = "#7c3aed";         // OBD, Wanda: the criterion that looks at more than |w|
export const GRN = "#0f9d6a";         // right answers, kept
export const GREY = "#9aa1ad";
export const LINE = "rgba(15,23,42,0.16)";

/** Animation clock that restarts whenever `key` changes. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}
/** A 0..1 value that eases toward a target each frame (for toggles). */
export function useEaser(start = 0) {
  const r = useRef({ v: start, last: -1 });
  return (target: number, t: number, speed = 4, jump = false) => {
    const dt = r.current.last < 0 ? 0 : clamp(t - r.current.last, 0, 0.1);
    r.current.last = t;
    r.current.v = jump ? target : r.current.v + (target - r.current.v) * Math.min(1, dt * speed);
    if (Math.abs(r.current.v - target) < 0.002) r.current.v = target;
    return r.current.v;
  };
}

/** The 국밥 photo cut into 16 x 16 cells; wrong cells washed red, one cell outlined. */
export function mealMap(ctx: Ctx, x: number, y: number, s: number, o: { wrong?: boolean[]; sel?: number | null; selColor?: string; fade?: number } = {}) {
  const img = mealImage(), k = s / 16;
  ctx.save();
  if (img) ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, x, y, s, s);
  else { ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x, y, s, s); }
  if (o.wrong) {
    o.wrong.forEach((bad, i) => {
      if (!bad) return;
      const r = Math.floor(i / 16), c = i % 16;
      ctx.fillStyle = rgba(WNEG, 0.62 * (o.fade ?? 1));
      ctx.fillRect(x + c * k, y + r * k, k, k);
    });
  }
  ctx.strokeStyle = LINE; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
  if (o.sel !== null && o.sel !== undefined) {
    const r = Math.floor(o.sel / 16), c = o.sel % 16;
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4;
    ctx.strokeRect(x + c * k - 1, y + r * k - 1, k + 2, k + 2);
    ctx.strokeStyle = o.selColor ?? AMB; ctx.lineWidth = 2.2;
    ctx.strokeRect(x + c * k - 1, y + r * k - 1, k + 2, k + 2);
  }
  ctx.restore();
}
/** Cell index under a point of a mealMap drawn at (x, y, s), or -1. */
export const cellAt = (px: number, py: number, x: number, y: number, s: number) => {
  const c = Math.floor(((px - x) / s) * 16), r = Math.floor(((py - y) / s) * 16);
  return c >= 0 && c < 16 && r >= 0 && r < 16 ? r * 16 + c : -1;
};

export type GridOpts = {
  max?: number;
  mask?: number[][];                               // 0 = cut
  numbers?: boolean;
  digits?: number;
  size?: number;
  mark?: (r: number, c: number) => string | null;  // outline colour
  dim?: (r: number, c: number) => number;          // 0..1 extra fade
  gap?: number;
};
/** One box per weight: blue positive, red negative, stronger with |w|; a cut weight is an empty box with a slash. */
export function wGrid(ctx: Ctx, W: number[][], x: number, y: number, cw: number, ch: number, o: GridOpts = {}) {
  const max = o.max ?? Math.max(...W.flat().map(Math.abs), 1e-9), g = o.gap ?? 2, d = o.digits ?? 1;
  W.forEach((row, r) => row.forEach((v, c) => {
    const bx = x + c * cw + g / 2, by = y + r * ch + g / 2, bw = cw - g, bh = ch - g;
    const cut = o.mask ? o.mask[r][c] === 0 : false, dim = o.dim ? o.dim(r, c) : 1;
    ctx.save();
    ctx.globalAlpha *= dim;
    if (cut) {
      ctx.fillStyle = "rgba(15,23,42,0.03)"; ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = "rgba(15,23,42,0.14)"; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
      seg(ctx, bx + 4, by + bh - 4, bx + bw - 4, by + 4, "rgba(15,23,42,0.22)", 1);
    } else {
      const a = clamp(Math.abs(v) / max, 0, 1);
      ctx.fillStyle = rgba(v >= 0 ? WPOS : WNEG, 0.1 + 0.55 * a);
      ctx.fillRect(bx, by, bw, bh);
      if (o.numbers) {
        const s = Math.abs(v) < 0.5 * 10 ** -d ? (0).toFixed(d) : v.toFixed(d).replace("-", "−");
        text(ctx, s, bx + bw / 2, by + bh / 2 + 0.5, a > 0.62 ? "#ffffff" : INK, o.size ?? 11.5, "center", 600);
      }
    }
    ctx.restore();
    const m = o.mark?.(r, c);
    if (m) {
      ctx.save(); ctx.strokeStyle = m; ctx.lineWidth = 2.2; ctx.strokeRect(bx - 0.5, by - 0.5, bw + 1, bh + 1); ctx.restore();
    }
  }));
}

export type Box = { x: number; y: number; w: number; h: number; x0: number; x1: number; y0: number; y1: number };
export const bx = (A: Box, v: number) => A.x + ((v - A.x0) / (A.x1 - A.x0)) * A.w;
export const by = (A: Box, v: number) => A.y + A.h - ((v - A.y0) / (A.y1 - A.y0)) * A.h;
/** Light frame with horizontal guide lines and their labels on the left. */
export function chartFrame(ctx: Ctx, A: Box, yTicks: number[], yFmt: (v: number) => string, xTicks: number[] = [], xFmt: (v: number) => string = String) {
  yTicks.forEach((v) => {
    const yy = by(A, v);
    seg(ctx, A.x, yy, A.x + A.w, yy, "rgba(15,23,42,0.07)", 1);
    text(ctx, yFmt(v), A.x - 6, yy, MUTED, 11, "right", 500);
  });
  xTicks.forEach((v) => text(ctx, xFmt(v), bx(A, v), A.y + A.h + 13, MUTED, 11, "center", 500));
  seg(ctx, A.x, A.y + A.h, A.x + A.w, A.y + A.h, "rgba(15,23,42,0.3)", 1);
  seg(ctx, A.x, A.y, A.x, A.y + A.h, "rgba(15,23,42,0.3)", 1);
}
export function poly(ctx: Ctx, pts: number[][], color: string, lw = 2, dash?: number[]) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.lineCap = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke();
  ctx.restore();
}
/** Readout: a small muted name above a bigger value. */
export function readout(ctx: Ctx, name: string, value: string, x: number, y: number, color = INK, size = 20, align: CanvasTextAlign = "left") {
  tag(ctx, name, x, y, MUTED, 12, align, 600);
  tag(ctx, value, x, y + size * 0.5 + 12, color, size, align, 800);
}
export const pc1 = (v: number) => `${(v * 100).toFixed(1)}%`;
/** Probability with two decimals, 99.99% instead of 100.00% just below one. */
export const pc2 = (v: number) => (v >= 0.99995 && v < 1 ? "99.99%" : `${(v * 100).toFixed(2)}%`);
