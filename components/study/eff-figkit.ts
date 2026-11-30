"use client";

/** Helpers for the efficiency essay figures: eased values, log axes, the roofline, and number formats. */

import { useRef } from "react";
import { COL, INK, MUTED, rgba, seg, tag, text, textWidth } from "./fig-kit";
import type { Ctx } from "./kit";

/** One colour per quantity, kept across the chapter. */
export const C = {
  cmp: COL.b,             // computing, FLOPs, MACs
  mem: COL.q,             // bytes moved, memory I/O
  memW: "#8a5300",        // the weights' share of the bytes
  memIn: "#c27300",       // input feature map
  memOut: "#e3a548",      // output feature map
  par: "#7c3aed",         // parameters
  time: INK,
  post: COL.neg,          // post-processing
  ok: COL.win,
};

export const int = (v: number) => Math.round(v).toLocaleString("en-US");
export const us = (v: number) => (v >= 999.5 ? `${v.toFixed(0)}µs` : `${v.toFixed(1)}µs`);
export const mb = (bytes: number, d = 2) => `${(bytes / 1e6).toFixed(d)}MB`;
/** 4 → "×4", 0.25 → "×1/4", 1 → "×1". */
export const times = (r: number) => {
  if (Math.abs(r - 1) < 1e-6) return "×1";
  if (r >= 1) return `×${r >= 9.95 ? r.toFixed(0) : r.toFixed(2).replace(/\.?0+$/, "")}`;
  const inv = 1 / r;
  return Math.abs(inv - Math.round(inv)) < 0.02 ? `×1/${Math.round(inv)}` : `×${r.toFixed(2)}`;
};
export const signedPct = (r: number, d = 1) => `${r >= 0 ? "+" : "−"}${Math.abs(r * 100).toFixed(d)}%`;

/** A value that eases toward its target each frame; keep one in a useRef. */
export type Tween = { v: number; t: number };
export const tween = (v: number): Tween => ({ v, t: -1 });
export function follow(s: Tween, target: number, t: number, reduce: boolean, rate = 7) {
  if (s.t < 0 || reduce) { s.v = target; s.t = t; return target; }
  const dt = Math.min(0.1, Math.max(0, t - s.t));
  s.t = t;
  s.v += (target - s.v) * (1 - Math.exp(-rate * dt));
  if (Math.abs(target - s.v) < 1e-5 * Math.max(1, Math.abs(target))) s.v = target;
  return s.v;
}

/** Animation clock that restarts whenever `key` changes. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/** Map v in [lo, hi] onto [a, b] in log space. */
export const logMap = (v: number, lo: number, hi: number, a: number, b: number) => a + ((Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * (b - a);
export const logUnmap = (p: number, lo: number, hi: number, a: number, b: number) => Math.exp(Math.log(lo) + ((p - a) / (b - a)) * (Math.log(hi) - Math.log(lo)));

/** Rounded rectangle path. */
export function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Diagonal hatching inside a box, for time spent waiting. */
export function hatch(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  if (w <= 1) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.strokeStyle = color; ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let k = -h; k < w + h; k += 7) { ctx.moveTo(x + k, y + h); ctx.lineTo(x + k + h, y); }
  ctx.stroke();
  ctx.restore();
}

/* ---- roofline ---- */

/** A log-log roofline box: arithmetic intensity (FLOP/byte) across, reachable FLOP/s up. */
export type Roof = { x: number; y: number; w: number; h: number; iLo: number; iHi: number; pLo: number; pHi: number };
export const roofBox = (x: number, y: number, w: number, h: number): Roof => ({ x, y, w, h, iLo: 1, iHi: 2000, pLo: 2e10, pHi: 2.4e13 });
export const RX = (R: Roof, I: number) => logMap(I, R.iLo, R.iHi, R.x, R.x + R.w);
export const RY = (R: Roof, p: number) => logMap(p, R.pLo, R.pHi, R.y + R.h, R.y);
export const RI = (R: Roof, px: number) => logUnmap(px, R.iLo, R.iHi, R.x, R.x + R.w);
export const RP = (R: Roof, py: number) => logUnmap(py, R.pLo, R.pHi, R.y + R.h, R.y);

/** Grid, ticks and axis names. */
export function roofGrid(ctx: Ctx, R: Roof, xName: string, yName: string, small = false) {
  const fs = small ? 11 : 11.5;
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.025)";
  ctx.fillRect(R.x, R.y, R.w, R.h);
  ctx.restore();
  [1, 10, 100, 1000].forEach((I) => {
    if (I < R.iLo || I > R.iHi) return;
    const x = RX(R, I);
    seg(ctx, x, R.y, x, R.y + R.h, "rgba(15,23,42,0.07)", 1);
    text(ctx, String(I), x, R.y + R.h + 11, MUTED, fs, "center", 600);
  });
  [1e11, 1e12].forEach((p) => {
    const y = RY(R, p);
    seg(ctx, R.x, y, R.x + R.w, y, "rgba(15,23,42,0.07)", 1);
    text(ctx, p === 1e12 ? "1T" : "0.1T", R.x - 5, y, MUTED, fs, "right", 600);
  });
  seg(ctx, R.x, R.y + R.h, R.x + R.w, R.y + R.h, "rgba(15,23,42,0.3)", 1);
  seg(ctx, R.x, R.y, R.x, R.y + R.h, "rgba(15,23,42,0.3)", 1);
  text(ctx, xName, R.x + R.w, R.y + R.h + (small ? 26 : 28), MUTED, fs, "right", 600);
  ctx.save();
  ctx.translate(R.x - (small ? 30 : 34), R.y + R.h / 2);
  ctx.rotate(-Math.PI / 2);
  text(ctx, yName, 0, 0, MUTED, fs, "center", 600);
  ctx.restore();
}

/** The roof: a bandwidth slope up to the ridge point, then the flat compute ceiling. */
export function roofLine(ctx: Ctx, R: Roof, peak: number, bw: number, alpha = 1, lw = 3) {
  const ridgeI = peak / bw;
  const i0 = Math.max(R.iLo, R.pLo / bw);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineWidth = lw;
  ctx.strokeStyle = rgba(C.mem, alpha);
  ctx.beginPath(); ctx.moveTo(RX(R, i0), RY(R, bw * i0)); ctx.lineTo(RX(R, Math.min(ridgeI, R.iHi)), RY(R, Math.min(peak, bw * R.iHi))); ctx.stroke();
  if (ridgeI < R.iHi) {
    ctx.strokeStyle = rgba(C.cmp, alpha);
    ctx.beginPath(); ctx.moveTo(RX(R, ridgeI), RY(R, peak)); ctx.lineTo(RX(R, R.iHi), RY(R, peak)); ctx.stroke();
  }
  ctx.restore();
}

/** Dashed drop line at the ridge point with its label at the foot, on the given side. */
export function ridgeMark(ctx: Ctx, R: Roof, peak: number, bw: number, label: string, side: "left" | "right" = "right") {
  const I = peak / bw;
  if (I > R.iHi) return;
  const x = RX(R, I), y = RY(R, peak);
  seg(ctx, x, y, x, R.y + R.h, rgba(INK, 0.35), 1.2, [4, 4]);
  const right = side === "right" && x + 6 + textWidth(ctx, label, 11.5, 700) < R.x + R.w;
  tag(ctx, label, x + (right ? 6 : -6), R.y + R.h - 12, rgba(INK, 0.85), 11.5, right ? "left" : "right", 700);
}

/** What the two pieces of the roof are, in the empty corner above the slope. */
export function roofLegend(ctx: Ctx, R: Roof, roofText: string, slopeText: string) {
  seg(ctx, R.x + 10, R.y + 14, R.x + 26, R.y + 14, C.cmp, 3, undefined, "round");
  tag(ctx, roofText, R.x + 32, R.y + 14, C.cmp, 11.5, "left", 700);
  seg(ctx, R.x + 10, R.y + 33, R.x + 26, R.y + 33, C.mem, 3, undefined, "round");
  tag(ctx, slopeText, R.x + 32, R.y + 33, C.mem, 11.5, "left", 700);
}
