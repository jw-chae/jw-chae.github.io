"use client";

/** Small drawing helpers shared by the diffusion essay figures (diff-figs-a, diff-figs-b). */

import { useRef } from "react";
import { disc, rgba, seg, tag, text, textWidth, type Plane } from "./fig-kit";
import type { Ctx } from "./kit";
import type { Mixture, P2 } from "./diff-math";

/** One colour per role, kept across the chapter. */
export const DC = {
  data: "#2a6fd6",     // clean pictures, and the original-value coefficient
  noise: "#0f9d6a",    // the noise that was drawn: the answer key
  guess: "#c27300",    // the network's answer and everything computed from it
  loss: "#e0314f",
  fresh: "#8a919e",    // fresh noise added while sampling
  a: "#2a6fd6", b: "#7c3aed",               // the two candidates of 02
  ring: "#7c3aed", bar: "#0e7fc7", un: "#7a828f",
};

/** A filled diamond with a white rim: where an answer says the clean picture is. */
export function diamond(ctx: Ctx, x: number, y: number, s: number, fill: string, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = fill;
  ctx.fillRect(-s, -s, 2 * s, 2 * s);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-s, -s, 2 * s, 2 * s);
  ctx.restore();
}

/** The training pictures of a mixture as numbered blue dots (numbers only when there are few). */
export function pictures(ctx: Ctx, P: Plane, mix: Mixture, o: { alpha?: number; r?: number; color?: string; num?: boolean; sizes?: number[] } = {}) {
  const few = mix.mu.length <= 8, a = o.alpha ?? 1, col = o.color ?? DC.data;
  mix.mu.forEach((m, i) => {
    const r = o.sizes ? o.sizes[i] : o.r ?? (few ? 9 : 3);
    disc(ctx, P.X(m[0]), P.Y(m[1]), r, rgba(col, a), few ? "#ffffff" : null, 1.4);
    if (few && (o.num ?? true) && r >= 8) text(ctx, String(i + 1), P.X(m[0]), P.Y(m[1]) + 0.5, rgba("#ffffff", Math.min(1, a + 0.2)), 11, "center", 800);
  });
}

/** Stroke y = f(x) between lo and hi, in pixel space given by X and Y. */
export function curve(ctx: Ctx, f: (x: number) => number, lo: number, hi: number, X: (x: number) => number, Y: (y: number) => number, color: string, lw = 2, n = 220) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const x = lo + ((hi - lo) * i) / n;
    if (i === 0) ctx.moveTo(X(x), Y(f(x))); else ctx.lineTo(X(x), Y(f(x)));
  }
  ctx.stroke();
  ctx.restore();
}

/** A number axis with ticks at the given values. */
export function axis(ctx: Ctx, x0: number, x1: number, y: number, ticks: number[], X: (v: number) => number, color = "rgba(15,23,42,0.35)") {
  seg(ctx, x0, y, x1, y, color, 1);
  ticks.forEach((v) => {
    seg(ctx, X(v), y, X(v), y + 5, color, 1);
    text(ctx, v === 0 ? "0" : v > 0 ? `+${v}` : `−${-v}`, X(v), y + 16, "#6b7280", 11, "center", 500);
  });
}

/** Vector readout "[0.98, 0.18]" with real minus signs. */
export const v2 = (p: P2, d = 2) => `[${p.map((v) => { const s = v.toFixed(d); return Number(s) === 0 ? (0).toFixed(d) : s.replace("-", "−"); }).join(", ")}]`;

/** A short time chart: series over t = 0..T with a marker at the current t. Returns the x of t. */
export function tChart(ctx: Ctx, x: number, y: number, w: number, h: number, T: number, top: number, series: { v: (t: number) => number; color: string; name: string }[], now: number, ticks: number[]) {
  const X = (t: number) => x + (t / T) * w, Y = (v: number) => y + h - (Math.min(v, top) / top) * h;
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.035)";
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  seg(ctx, x, y + h, x + w, y + h, "rgba(15,23,42,0.3)", 1);
  ticks.forEach((t) => { seg(ctx, X(t), y + h, X(t), y + h + 4, "rgba(15,23,42,0.3)", 1); text(ctx, String(t), X(t), y + h + 14, "#6b7280", 11, "center", 500); });
  series.forEach((s) => {
    ctx.save();
    ctx.strokeStyle = s.color; ctx.lineWidth = 2.2; ctx.lineJoin = "round"; ctx.beginPath();
    for (let t = 0; t <= T; t++) { const px = X(t), py = Y(s.v(t)); if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.stroke(); ctx.restore();
    disc(ctx, X(now), Y(s.v(now)), 4.5, s.color, "#ffffff", 1.5);
  });
  seg(ctx, X(now), y, X(now), y + h, "rgba(15,23,42,0.35)", 1, [3, 3]);
  return X(now);
}

/** Seconds since `key` last changed. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/** A label that stays inside [pad, w − pad]: flips to the other side when it would run off. */
export function tagIn(ctx: Ctx, s: string, x: number, y: number, w: number, color: string, size = 12.5, weight = 700, pad = 8) {
  const tw = textWidth(ctx, s, size, weight);
  if (x + tw > w - pad) tag(ctx, s, Math.max(pad + tw, x - 18), y, color, size, "right", weight);
  else tag(ctx, s, Math.max(pad, x), y, color, size, "left", weight);
}
