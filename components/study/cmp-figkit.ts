"use client";

/** Small helpers for the compression chapter's essay figures (fig-kit lacks them). */

import { useRef } from "react";
import { COL, INK, MUTED, rgba, seg, tag, text } from "./fig-kit";
import type { Ctx } from "./kit";

/** One colour per role, the same in every figure of the chapter. */
export const ROLE = { label: COL.win, teacher: COL.q, student: COL.b, err: COL.neg };
export const TRACK = "rgba(15,23,42,0.06)";

/** Animation clock that restarts whenever `key` changes. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/** Move a value toward its target a little every frame. */
export const approach = (cur: number, target: number, dt: number, speed = 5) => {
  const d = target - cur;
  return Math.abs(d) < 0.002 ? target : cur + d * Math.min(1, dt * speed);
};

/** Arrow between two pixel points; the head is sized to the line width. */
export function arrowPx(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lw = 2.5) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return;
  const head = Math.min(len * 0.6, Math.max(8, lw * 3.2)), a = Math.atan2(y2 - y1, x2 - x1);
  seg(ctx, x1, y1, x2 - Math.cos(a) * head * 0.8, y2 - Math.sin(a) * head * 0.8, color, lw, undefined, "round");
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45));
  ctx.lineTo(x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A square cell with a number written in it; the fill deepens with |v| up to `full`. */
export function cell(ctx: Ctx, x: number, y: number, s: number, v: number, color: string, o: { full?: number; alpha?: number; d?: number; outline?: string; size?: number } = {}) {
  const a = o.alpha ?? 1, full = o.full ?? 1;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.fillStyle = rgba(color, 0.08 + 0.42 * Math.min(1, Math.abs(v) / full));
  ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
  ctx.strokeStyle = o.outline ?? rgba(color, 0.55);
  ctx.lineWidth = o.outline ? 2 : 1;
  ctx.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
  const d = o.d ?? 2, str = v.toFixed(d).replace("-", "−");
  text(ctx, str, x + s / 2, y + s / 2 + 0.5, INK, o.size ?? (s >= 40 ? 13 : 11.5), "center", 700);
  ctx.restore();
}

/** A labelled track for a 0..1 value with a coloured fill. */
export function bar(ctx: Ctx, x: number, y: number, w: number, h: number, v: number, color: string) {
  ctx.save();
  ctx.fillStyle = TRACK;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, v)) * w, h);
  ctx.restore();
}

/** A dashed outline where a bar used to end, so a change is visible. */
export function ghost(ctx: Ctx, x: number, y: number, w: number, h: number, v: number, color: string) {
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  ctx.strokeRect(x + 0.5, y + 0.5, Math.max(1, v * w) - 1, h - 1);
  ctx.restore();
}

/** Percent with one decimal: 1.3%, 26.5%. */
export const pc1 = (v: number) => `${(v * 100).toFixed(1)}%`;
/** Fixed decimals with a real minus sign and a plus for positives. */
export const sg = (v: number, d = 3) => {
  const s = v.toFixed(d);
  return Number(s) === 0 ? (0).toFixed(d) : v > 0 ? `+${s}` : `−${s.slice(1)}`;
};
export const mn = (v: number, d = 2) => { const s = v.toFixed(d); return s.startsWith("-") ? (Number(s) === 0 ? (0).toFixed(d) : `−${s.slice(1)}`) : s; };

/** A row of small legend entries: coloured swatch and name. */
export function legend(ctx: Ctx, items: [string, string][], x: number, y: number, size = 12, align: "left" | "right" = "left") {
  const ws = items.map(([s]) => s.length * size * 0.62 + 30);
  let cx = align === "left" ? x : x - ws.reduce((a, b) => a + b, 0);
  items.forEach(([s, c], i) => {
    seg(ctx, cx, y, cx + 14, y, c, 4, undefined, "round");
    tag(ctx, s, cx + 20, y, MUTED, size, "left", 600);
    cx += ws[i];
  });
}

/* ---- the 국밥 table photo: photo A is the whole 256 x 256 square, photo B a close crop inside the 뚝배기 (CROP_B) ---- */

let photo: HTMLImageElement | null = null;
/** The table photo, loaded once and shared by the chapter's figures. Null until it has loaded; figures redraw every frame. */
function photoImage(): HTMLImageElement | null {
  if (typeof window === "undefined") return null;
  if (!photo) { photo = new window.Image(); photo.src = "/study/gukbap-table.webp"; }
  return photo.complete && photo.naturalWidth > 0 ? photo : null;
}

/** Photo A (0) or photo B (1) in an s × s box with a thin frame; a grey box while the image is still loading. */
export function drawPhoto(ctx: Ctx, which: 0 | 1, x: number, y: number, s: number, crop: { x: number; y: number; size: number }) {
  const img = photoImage();
  ctx.save();
  if (!img) { ctx.fillStyle = TRACK; ctx.fillRect(x, y, s, s); }
  else {
    const k = img.naturalWidth / 256, [sx, sy, ss] = which === 0 ? [0, 0, 256] : [crop.x, crop.y, crop.size];
    ctx.drawImage(img, sx * k, sy * k, ss * k, ss * k, x, y, s, s);
  }
  ctx.strokeStyle = "rgba(15,23,42,0.25)"; ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
  ctx.restore();
}

/** Photo A small, with the part that photo B keeps outlined by a dashed box. */
export function drawCropMap(ctx: Ctx, x: number, y: number, s: number, crop: { x: number; y: number; size: number }) {
  drawPhoto(ctx, 0, x, y, s, crop);
  const k = s / 256;
  ctx.save(); ctx.setLineDash([3, 2]); ctx.strokeStyle = COL.q; ctx.lineWidth = 1.5;
  ctx.strokeRect(x + crop.x * k, y + crop.y * k, crop.size * k - 1, crop.size * k - 1); ctx.restore();
}
