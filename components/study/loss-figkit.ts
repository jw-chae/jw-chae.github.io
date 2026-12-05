"use client";

/** Small helpers for the loss essay figures: plot axes in the essay style, curves, and the 국밥 photo with boxes. */

import { frame } from "./kit";
import { MUTED, clamp, seg, tag, text } from "./fig-kit";
import type { Ctx } from "./kit";
import { IMG, type Box } from "./loss-math";

/** The table photo, loaded once for every figure; null until it has arrived (the canvases repaint every frame). */
let PHOTO: HTMLImageElement | null = null;
function photo() {
  if (typeof window === "undefined") return null;
  if (!PHOTO) { PHOTO = new window.Image(); PHOTO.src = "/study/gukbap-table.webp"; }
  return PHOTO.complete && PHOTO.naturalWidth > 0 ? PHOTO : null;
}
/** The 256 × 256 photo at (L.px, L.py) with side L.s; a plain square with a note until it has loaded. */
export function drawPhoto(ctx: Ctx, L: { px: number; py: number; s: number }, loading?: string) {
  const img = photo();
  ctx.save();
  if (img) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.drawImage(img, L.px, L.py, L.s, L.s); }
  else {
    ctx.fillStyle = "#f1ede6"; ctx.fillRect(L.px, L.py, L.s, L.s);
    if (loading) text(ctx, loading, L.px + L.s / 2, L.py + L.s / 2, MUTED, 11, "center", 600);
  }
  ctx.restore();
  frame(ctx, L.px, L.py, L.s, L.s, "rgba(15,23,42,0.18)", 1);
}
/** One region of the photo drawn into the rectangle (x, y, w, h), keeping its aspect (centred), with a frame;
 *  night darkens it as if the same dish were photographed under dim light. */
export function cropPhoto(ctx: Ctx, region: Box, x: number, y: number, w: number, h: number, color: string, night = false) {
  const rw = region[2] - region[0], rh = region[3] - region[1], k = Math.min(w / rw, h / rh);
  const dw = rw * k, dh = rh * k, ox = x + (w - dw) / 2, oy = y + (h - dh) / 2;
  ctx.save();
  ctx.beginPath(); ctx.rect(ox, oy, dw, dh); ctx.clip();
  // a crop is too small for the loading note: it stays a plain square until the photo arrives
  drawPhoto(ctx, { px: ox - region[0] * k, py: oy - region[1] * k, s: IMG * k });
  if (night) { ctx.fillStyle = "rgba(18,24,58,0.55)"; ctx.fillRect(ox, oy, dw, dh); }
  ctx.restore();
  frame(ctx, ox, oy, dw, dh, color, 1.5);
}

/** A plot rectangle mapping data (u, v) to pixels, with inverses for dragging. */
export type Ax = {
  x: number; y: number; w: number; h: number; u0: number; u1: number; v0: number; v1: number;
  X: (u: number) => number; Y: (v: number) => number; U: (px: number) => number; V: (py: number) => number;
};
export function axes(x: number, y: number, w: number, h: number, u: [number, number], v: [number, number]): Ax {
  return {
    x, y, w, h, u0: u[0], u1: u[1], v0: v[0], v1: v[1],
    X: (q) => x + ((q - u[0]) / (u[1] - u[0])) * w,
    Y: (q) => y + h - ((q - v[0]) / (v[1] - v[0])) * h,
    U: (px) => u[0] + ((px - x) / w) * (u[1] - u[0]),
    V: (py) => v[0] + ((y + h - py) / h) * (v[1] - v[0]),
  };
}
/** Faint frame, horizontal guide lines at `vs`, tick labels under `us` and left of `vs`. */
export function drawAxes(ctx: Ctx, A: Ax, us: number[], vs: number[], fu: (u: number) => string = String, fv: (v: number) => string = String, size = 11) {
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillRect(A.x, A.y, A.w, A.h);
  ctx.restore();
  vs.forEach((v) => {
    seg(ctx, A.x, A.Y(v), A.x + A.w, A.Y(v), "rgba(15,23,42,0.07)", 1);
    text(ctx, fv(v), A.x - 6, A.Y(v), MUTED, size, "right", 500);
  });
  us.forEach((u) => {
    seg(ctx, A.X(u), A.y + A.h, A.X(u), A.y + A.h + 4, "rgba(15,23,42,0.3)", 1);
    text(ctx, fu(u), A.X(u), A.y + A.h + 14, MUTED, size, "center", 500);
  });
  seg(ctx, A.x, A.y + A.h, A.x + A.w, A.y + A.h, "rgba(15,23,42,0.3)", 1);
  seg(ctx, A.x, A.y, A.x, A.y + A.h, "rgba(15,23,42,0.18)", 1);
}
/** f over the plot's u range, clipped to the plot (values far outside are pinned so lines leave cleanly). */
export function plotCurve(ctx: Ctx, A: Ax, f: (u: number) => number, color: string, lw = 2, dash?: number[], n = 260, from = A.u0, to = A.u1) {
  const span = A.v1 - A.v0;
  ctx.save();
  ctx.beginPath(); ctx.rect(A.x, A.y - 1, A.w, A.h + 2); ctx.clip();
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const u = from + ((to - from) * i) / n, v = clamp(f(u), A.v0 - span, A.v1 + span);
    if (i === 0) ctx.moveTo(A.X(u), A.Y(v)); else ctx.lineTo(A.X(u), A.Y(v));
  }
  ctx.stroke();
  ctx.restore();
}
/** Tag clamped to stay inside [x0, x1] horizontally. */
export function tagIn(ctx: Ctx, s: string, x: number, y: number, color: string, size: number, x0: number, x1: number, weight = 700, width = 0) {
  const half = width / 2;
  tag(ctx, s, clamp(x, x0 + half, x1 - half), y, color, size, "center", weight);
}

/** Where the photo sits on the canvas: top-left (px, py) and side s. */
export type Pic = { px: number; py: number; s: number };
export const picAt = (px: number, py: number, s: number): Pic => ({ px, py, s });
export const bx = (L: Pic, u: number) => L.px + (u * L.s) / IMG;
export const by = (L: Pic, v: number) => L.py + (v * L.s) / IMG;
/** A box in picture pixels on the canvas. */
export function boxOn(ctx: Ctx, L: Pic, b: Box, color: string, lw = 2, dash?: number[]) {
  frame(ctx, bx(L, b[0]), by(L, b[1]), bx(L, b[2]) - bx(L, b[0]), by(L, b[3]) - by(L, b[1]), color, lw, dash);
}
/** The photo, with a white veil so boxes and labels drawn on top read clearly. */
export function pictureOn(ctx: Ctx, L: Pic, loading: string, veil = 0) {
  drawPhoto(ctx, L, loading);
  if (veil > 0) { ctx.save(); ctx.fillStyle = `rgba(255,255,255,${veil})`; ctx.fillRect(L.px, L.py, L.s, L.s); ctx.restore(); }
}
/** A region of the photo zoomed into the rectangle (x, y, w, h), centred; returns the placement for boxOn. */
export function zoomPic(ctx: Ctx, region: Box, x: number, y: number, w: number, h: number, loading: string): Pic {
  const rw = region[2] - region[0], rh = region[3] - region[1], k = Math.min(w / rw, h / rh);
  const dw = rw * k, dh = rh * k, ox = x + (w - dw) / 2, oy = y + (h - dh) / 2;
  const L = { px: ox - region[0] * k, py: oy - region[1] * k, s: IMG * k };
  ctx.save();
  ctx.beginPath(); ctx.rect(ox, oy, dw, dh); ctx.clip();
  drawPhoto(ctx, L, loading);
  ctx.restore();
  frame(ctx, ox, oy, dw, dh, "rgba(15,23,42,0.18)", 1);
  return L;
}

/** A horizontal arrow on a row, from x1 to x2 (pixels), with a head; nothing when too short. */
export function harrow(ctx: Ctx, x1: number, x2: number, y: number, color: string, lw = 3) {
  const len = Math.abs(x2 - x1);
  if (len < 2) return;
  const dir = Math.sign(x2 - x1), head = Math.min(len, Math.max(8, lw * 3));
  seg(ctx, x1, y, x2 - dir * head * 0.8, y, color, lw, undefined, "round");
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y); ctx.lineTo(x2 - dir * head, y - head * 0.5); ctx.lineTo(x2 - dir * head, y + head * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
/** Signed number with a real minus sign and up to d decimals, trailing zeros kept. */
export const sgn = (v: number, d = 2) => (v < 0 && Math.abs(v) >= 0.5 * 10 ** -d ? `−${Math.abs(v).toFixed(d)}` : Math.abs(v).toFixed(d));
