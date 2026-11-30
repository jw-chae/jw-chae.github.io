"use client";

/** Small helpers for the ResNet-50 essay figures: non-square axes, scientific readouts, an animation stamp, an image loader. */

import { useEffect, useRef } from "react";
import { FAINT, MUTED, fmt, seg, text } from "./fig-kit";
import type { Ctx } from "./kit";

export type Axes = { X: (u: number) => number; Y: (v: number) => number; U: (px: number) => number; V: (py: number) => number; x: number; y: number; w: number; h: number; b: [number, number, number, number] };

/** Map the box [x, x + w] × [y, y + h] to u in [b0, b1] and v in [b2, b3] (v up). */
export function axes(x: number, y: number, w: number, h: number, b: [number, number, number, number]): Axes {
  const kx = w / (b[1] - b[0]), ky = h / (b[3] - b[2]);
  return { X: (u) => x + (u - b[0]) * kx, Y: (v) => y + h - (v - b[2]) * ky, U: (px) => b[0] + (px - x) / kx, V: (py) => b[2] + (y + h - py) / ky, x, y, w, h, b };
}

/** Faint background, grid lines at the given ticks, the zero lines, and tick labels. */
export function drawAxes(ctx: Ctx, A: Axes, xt: number[], yt: number[], xl?: (v: number) => string, yl?: (v: number) => string) {
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.022)";
  ctx.fillRect(A.x, A.y, A.w, A.h);
  ctx.strokeStyle = FAINT;
  ctx.lineWidth = 1;
  ctx.beginPath();
  xt.forEach((u) => { ctx.moveTo(A.X(u), A.y); ctx.lineTo(A.X(u), A.y + A.h); });
  yt.forEach((v) => { ctx.moveTo(A.x, A.Y(v)); ctx.lineTo(A.x + A.w, A.Y(v)); });
  ctx.stroke();
  ctx.restore();
  if (A.b[2] < 0 && A.b[3] > 0) seg(ctx, A.x, A.Y(0), A.x + A.w, A.Y(0), "rgba(15,23,42,0.28)", 1);
  if (A.b[0] < 0 && A.b[1] > 0) seg(ctx, A.X(0), A.y, A.X(0), A.y + A.h, "rgba(15,23,42,0.28)", 1);
  if (xl) xt.forEach((u) => text(ctx, xl(u), A.X(u), A.y + A.h + 12, MUTED, 11, "center", 500));
  if (yl) yt.forEach((v) => text(ctx, yl(v), A.x - 6, A.Y(v), MUTED, 11, "right", 500));
}

const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
export const sup = (n: number) => String(n).split("").map((c) => SUP[c] ?? c).join("");

/** 1.92, 0.087, or 2.0 × 10⁻⁸ for tiny and huge values. */
export function sci(v: number, d = 2) {
  const a = Math.abs(v);
  if (a === 0) return "0";
  if (a >= 0.01 && a < 10000) return fmt(v, a >= 100 ? 0 : a >= 0.1 ? d : 3);
  const e = Math.floor(Math.log10(a)), m = v / Math.pow(10, e);
  return `${fmt(m, 1)} × 10${sup(e)}`;
}

/** 589,824 */
export const grouped = (v: number) => Math.round(v).toLocaleString("en-US");

/** Animation clock that restarts whenever `key` changes. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/** Move a 0..1 value toward a target each frame; returns the stored value. */
export function useGlide(initial = 0) {
  const r = useRef({ v: initial, last: -1 });
  return (target: number, t: number, speed: number, jump: boolean) => {
    const s = r.current, dt = s.last < 0 ? 0 : Math.min(0.1, Math.max(0, t - s.last));
    s.last = t;
    if (jump) s.v = target;
    else s.v += Math.sign(target - s.v) * Math.min(Math.abs(target - s.v), dt * speed);
    return s.v;
  };
}

/** An image that the canvas can draw once it has loaded; the ref stays empty until then. */
export function useImg(src: string) {
  const ref = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    const img = new window.Image();
    img.onload = () => { ref.current = img; };
    img.src = src;
  }, [src]);
  return ref;
}

/** A filled rounded rectangle. */
export function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | null, stroke: string | null = null, lw = 1.4, dash?: number[]) {
  if (!(w > 0 && h > 0)) return;
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { if (dash) ctx.setLineDash(dash); ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}

/** An arrowhead at (x, y) pointing along angle a. */
export function head(ctx: Ctx, x: number, y: number, a: number, color: string, s = 8) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - s * Math.cos(a - 0.45), y - s * Math.sin(a - 0.45));
  ctx.lineTo(x - s * Math.cos(a + 0.45), y - s * Math.sin(a + 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
