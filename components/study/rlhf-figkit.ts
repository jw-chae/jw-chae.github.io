"use client";

/** Drawing helpers for the RLHF essay figures: six answer bars, a reward axis, small line charts, wrapped text and a play clock. */

import { INK, MUTED, SANS, clamp, rgba, seg, tag, text, textWidth } from "./fig-kit";
import type { Ctx } from "./kit";

/** One colour per candidate answer, kept in every figure. */
export const AC = ["#0e7fc7", "#0f9d6a", "#c27300", "#e0314f", "#9a6b3f", "#7a828f"];
/** Roles: the reward model's score, careful people's preference, the reference policy, KL. */
export const C = { proxy: "#7c3aed", gold: "#1f2430", ref: "#9aa1ad", kl: "#2a6fd6", good: "#0f9d6a", bad: "#e0314f" };

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string | null, stroke: string | null = null, lw = 1.2, r = 8) {
  if (!(w > 0.5 && h > 0.5)) return;
  ctx.save();
  ctx.beginPath();
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}

/** Split a label into lines no wider than maxW (spaces first, then characters). */
export function lines(ctx: Ctx, s: string, maxW: number, size: number, weight = 600) {
  const out: string[] = [];
  let cur = "";
  const words = s.split(" ");
  for (const wd of words) {
    const tryS = cur ? `${cur} ${wd}` : wd;
    if (textWidth(ctx, tryS, size, weight) <= maxW) { cur = tryS; continue; }
    if (cur) out.push(cur);
    if (textWidth(ctx, wd, size, weight) <= maxW) { cur = wd; continue; }
    let part = "";
    for (const ch of wd) {
      if (textWidth(ctx, part + ch, size, weight) > maxW && part) { out.push(part); part = ch; } else part += ch;
    }
    cur = part;
  }
  if (cur) out.push(cur);
  return out;
}
/** Wrapped label with a halo; returns the height used. */
export function wrapTag(ctx: Ctx, s: string, x: number, y: number, maxW: number, color: string, size = 12.5, lh = 17, weight = 600, align: CanvasTextAlign = "left") {
  const ls = lines(ctx, s, maxW, size, weight);
  ls.forEach((l, i) => tag(ctx, l, x, y + i * lh, color, size, align, weight));
  return ls.length * lh;
}

export type BarOpts = {
  names?: string[];
  ghost?: number[];        // a second distribution drawn as dark ticks (e.g. the closed-form optimum)
  ref?: number[];          // the reference policy as faint dashed ticks
  vmax?: number;
  hi?: number;             // highlighted bar
  dim?: number[];          // per-bar alpha
  show?: (v: number) => string;
  nameSize?: number;
  colors?: string[];
  noValues?: boolean;
};
/** Six (or n) vertical bars for a distribution over answers, names underneath. Returns the bar centres. */
export function bars(ctx: Ctx, x: number, y: number, w: number, h: number, p: number[], o: BarOpts = {}) {
  const n = p.length, cw = w / n, bw = Math.min(46, cw * 0.62), vmax = o.vmax ?? 1, cols = o.colors ?? AC;
  const base = y + h, xs: number[] = [];
  const ns = o.nameSize ?? (cw < 64 ? 11 : 12.5);
  seg(ctx, x, base + 0.5, x + w, base + 0.5, "rgba(15,23,42,0.25)", 1);
  p.forEach((v, i) => {
    const cx = x + cw * (i + 0.5), bh = (clamp(v, 0, vmax) / vmax) * h, a = o.dim ? o.dim[i] : 1;
    xs.push(cx);
    ctx.save();
    ctx.fillStyle = rgba(cols[i], (o.hi === i ? 0.95 : 0.75) * a);
    ctx.fillRect(cx - bw / 2, base - bh, bw, bh);
    if (o.hi === i) { ctx.strokeStyle = cols[i]; ctx.lineWidth = 2; ctx.strokeRect(cx - bw / 2 - 2, base - bh - 2, bw + 4, bh + 2); }
    ctx.restore();
    if (o.ref) {
      const ry = base - (clamp(o.ref[i], 0, vmax) / vmax) * h;
      seg(ctx, cx - bw / 2 - 5, ry, cx + bw / 2 + 5, ry, rgba(MUTED, 0.85), 1.6, [3, 3]);
    }
    if (o.ghost) {
      const gy = base - (clamp(o.ghost[i], 0, vmax) / vmax) * h;
      seg(ctx, cx - bw / 2 - 6, gy, cx + bw / 2 + 6, gy, INK, 2.2);
    }
    if (!o.noValues) {
      const top = Math.min(base - bh, o.ghost ? base - (clamp(o.ghost[i], 0, vmax) / vmax) * h : Infinity, o.ref ? base - (clamp(o.ref[i], 0, vmax) / vmax) * h : Infinity);
      tag(ctx, (o.show ?? ((q: number) => `${Math.round(q * 100)}%`))(v), cx, top - 10, a < 0.5 ? MUTED : cols[i], cw < 64 ? 11.5 : 12.5, "center", 700);
    }
    if (o.names) {
      const ls = lines(ctx, o.names[i], cw - 4, ns, 700);
      ls.forEach((l, k) => tag(ctx, l, cx, base + 12 + k * (ns + 3), a < 0.5 ? MUTED : cols[i], ns, "center", 700));
    }
  });
  return xs;
}

/** A small line chart. xs from 0..n-1 mapped to [x, x+w], values to [lo, hi]. */
export function trace(ctx: Ctx, x: number, y: number, w: number, h: number, v: number[], lo: number, hi: number, color: string, lw = 2, upto = v.length - 1, dash?: number[]) {
  if (v.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  const last = Math.min(upto, v.length - 1);
  for (let i = 0; i <= last; i++) {
    const px = x + (w * i) / (v.length - 1), py = y + h - ((clamp(v[i], lo, hi) - lo) / (hi - lo)) * h;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}
export const traceY = (y: number, h: number, v: number, lo: number, hi: number) => y + h - ((clamp(v, lo, hi) - lo) / (hi - lo)) * h;

/** Faint frame for a chart area with a few horizontal grid lines. */
export function chartFrame(ctx: Ctx, x: number, y: number, w: number, h: number, ticks: number[], lo: number, hi: number, fmtT: (v: number) => string, labelLeft = true) {
  ticks.forEach((tv) => {
    const py = traceY(y, h, tv, lo, hi);
    seg(ctx, x, py, x + w, py, "rgba(15,23,42,0.08)", 1);
    if (labelLeft) tag(ctx, fmtT(tv), x - 6, py, MUTED, 11, "right", 600);
  });
  seg(ctx, x, y + h, x + w, y + h, "rgba(15,23,42,0.25)", 1);
  seg(ctx, x, y, x, y + h, "rgba(15,23,42,0.18)", 1);
}

/** Play clock for step-through figures: while on, the step advances at `speed` steps per second from `from`. */
export type Clock = { on: boolean; want: boolean; t0: number; from: number };
export const newClock = (): Clock => ({ on: false, want: false, t0: 0, from: 0 });
/** Returns the (fractional) step to show; turns itself off at `max`. */
export function clockStep(c: Clock, t: number, speed: number, max: number, still: number) {
  if (c.want && !c.on) { c.on = true; c.t0 = t; }
  if (!c.on) return { s: still, ended: false };
  const s = c.from + (t - c.t0) * speed;
  if (s >= max) { c.on = false; c.want = false; return { s: max, ended: true }; }
  return { s, ended: false };
}

/** A small rounded pill with text (centred). */
export function pill(ctx: Ctx, cx: number, cy: number, s: string, color: string, size = 12, filled = false) {
  const w = textWidth(ctx, s, size, 700) + 14, h = size + 9;
  box(ctx, cx - w / 2, cy - h / 2, w, h, filled ? color : "rgba(255,255,255,0.92)", color, 1.2, h / 2);
  text(ctx, s, cx, cy + 0.5, filled ? "#ffffff" : color, size, "center", 700);
  return w;
}

export const sgn = (v: number, d = 2) => { const r = Number(v.toFixed(d)); return r === 0 ? (0).toFixed(d) : r > 0 ? `+${r.toFixed(d)}` : `−${Math.abs(r).toFixed(d)}`; };
export const FONT = SANS;
