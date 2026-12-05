"use client";

/** Small drawing helpers shared by the probability essay figures: the hundred bowls on a 10 × 10 table, the followed bowl's ring,
 *  rows of share bars, axes. */

import { COL, INK, MUTED, clamp, lerp, rgba, seg, tag, text, textWidth, useFig } from "./fig-kit";
import type { Ctx } from "./kit";
import { BOWLS, SIDE, slotRC, type Bowl } from "./prob-math";

/** One colour per kind of bowl: spicy-red, spicy-pale, mild-red, mild-pale. */
export const KCOL = ["#b03a22", "#d39a5c", "#e48a6b", "#dfd3b8"];
/** Text colour per kind: the pale colours are too light for text, so they get darker shades. */
export const KTEXT = ["#8f2d18", "#94602d", "#b5573b", "#75674a"];
/** The two classes the model names: spicy, mild. */
export const CCOL = ["#c0392b", "#cdbb93"];
export const CTEXT = ["#a12d20", "#75674a"];
export const BLUE = "#2a6fd6";
export const AMBER = COL.q;
export const GREEN = COL.win;
export const RED = COL.neg;
export const CHILI = "#3f8f2f";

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

/** Soup colour for a redness 0 (milky) .. 1 (deep red). */
const PALE = [240, 231, 211], DEEP = [184, 55, 28];
export const soupColor = (red: number) => {
  const t = clamp(red, 0, 1);
  return `rgb(${PALE.map((v, i) => Math.round(lerp(v, DEEP[i], t))).join(",")})`;
};

/** One bowl seen from above: the dark 뚝배기, the soup in its colour, a green chili slice when it is spicy. */
export function bowlIcon(ctx: Ctx, cx: number, cy: number, R: number, b: Bowl) {
  ctx.save();
  ctx.fillStyle = "#2e2723";
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = soupColor(b.red);
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.74, 0, Math.PI * 2); ctx.fill();
  if (b.spicy) {
    ctx.fillStyle = CHILI; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(cx + R * 0.26, cy - R * 0.22, Math.max(1.8, R * 0.24), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

export type TableOpts = {
  /** 0 hides a bowl under a white veil, 1 shows it fully. */
  alpha?: (i: number) => number;
  /** A frame colour around a bowl's cell. */
  edge?: (i: number) => string | null;
  /** An extra fill behind a bowl. */
  fill?: (i: number) => string | null;
};

/** Pixel centre of a slot on a table drawn at (x, y) with side S. */
export const slotAt = (x: number, y: number, S: number, slot: number) => {
  const [r, c] = slotRC(slot), k = S / SIDE;
  return [x + (c + 0.5) * k, y + (r + 0.5) * k];
};

/** The hundred bowls on a 10 × 10 table at (x, y), side S, each in the slot it took when it left the kitchen. */
export function table(ctx: Ctx, x: number, y: number, S: number, o: TableOpts = {}) {
  const k = S / SIDE;
  ctx.save();
  ctx.fillStyle = "#f6f1e8"; ctx.fillRect(x, y, S, S);
  ctx.strokeStyle = "rgba(15,23,42,0.18)"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, S - 1, S - 1);
  BOWLS.forEach((b, i) => {
    const [cx, cy] = slotAt(x, y, S, b.slot), a = o.alpha ? clamp(o.alpha(i), 0, 1) : 1;
    const f = o.fill?.(i);
    if (f) { ctx.fillStyle = f; ctx.fillRect(cx - k / 2 + 1, cy - k / 2 + 1, k - 2, k - 2); }
    ctx.globalAlpha = 0.18 + 0.82 * a;
    bowlIcon(ctx, cx, cy, k * 0.4, b);
    ctx.globalAlpha = 1;
    const e = o.edge?.(i);
    if (e) { ctx.strokeStyle = e; ctx.lineWidth = Math.max(1.6, k * 0.08); ctx.strokeRect(cx - k / 2 + 1.2, cy - k / 2 + 1.2, k - 2.4, k - 2.4); }
  });
  ctx.restore();
}

/** The followed bowl: an amber ring and its name. */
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

/** A small colour square before a name. */
export function swatch(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y - s / 2, s, s);
  ctx.strokeStyle = "rgba(20,24,33,0.25)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y - s / 2 + 0.5, s - 1, s - 1);
}

export type RowOpts = {
  names: string[];
  colors: string[];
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

/** One row per kind: swatch and name, a bar on a track, and a readout at the right. */
export function shareRows(ctx: Ctx, x: number, y: number, w: number, rowH: number, vals: number[], o: RowOpts) {
  const bx = x + o.nameW, bw = Math.max(20, w - o.nameW - o.rightW), bh = o.bh ?? Math.min(16, rowH * 0.46), size = o.size ?? 13;
  vals.forEach((v, i) => {
    const cy = y + i * rowH + rowH / 2, dim = o.dim?.(i) ?? false;
    ctx.save();
    ctx.globalAlpha = dim ? 0.35 : 1;
    swatch(ctx, x, cy, 11, o.colors[i]);
    tag(ctx, o.names[i], x + 17, cy, INK, size, "left", 600);
    ctx.fillStyle = "rgba(15,23,42,0.06)";
    ctx.fillRect(bx, cy - bh / 2, bw, bh);
    if (o.under) { ctx.fillStyle = rgba(o.colors[i], 0.35); ctx.fillRect(bx, cy - bh / 2, bw * clamp(o.under[i] / o.max, 0, 1), bh); }
    ctx.fillStyle = o.colors[i];
    ctx.fillRect(bx, cy - bh / 2, bw * clamp(v / o.max, 0, 1), bh);
    ctx.strokeStyle = "rgba(20,24,33,0.18)"; ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, cy - bh / 2 + 0.5, Math.max(0, bw * clamp(v / o.max, 0, 1) - 1), bh - 1);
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
