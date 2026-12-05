"use client";

/** Small helpers shared by the token-reduction essay figures: a draggable track, an easing clock, the patch plane and crop-cell geometry. */

import { useRef } from "react";
import { INK, MUTED, clamp, disc, grip, paper, rgba, seg, tag, textWidth, type Bounds, type FigFrame, type Plane } from "./fig-kit";
import type { Ctx } from "./kit";
import type { Kind } from "./tok-math";

/** Colours of the kinds of patch, from the photo's own colours (darkened where needed to show on white). */
export const KCOL: Record<Kind, string> = { table: "#b3a593", bowl: "#3b3431", soup: "#c39352", plate: "#7f8b99", kkak: "#e0522a", bare: "#a89a8f" };
/** Layer colours (KV cache and PrefixKV). */
export const LCOL = ["#c27300", "#7c3aed", "#0e7fc7", "#0f9d6a"];
export const BLUE = "#2a6fd6";
export const AMBER = "#c27300";
export const RED = "#e0314f";
export const GREEN = "#0f9d6a";
export const GRAY = "#8a919c";

/** The brightness-redness plane of the patch vectors: wide enough for every patch and every merged token of the crop. */
export const PB: Bounds = [-2.4, 1.6, -1.2, 3.6];

/** Graph paper and axis names for the patch plane. */
export function patchPaper(ctx: Ctx, P: Plane, ax: string, ay: string) {
  paper(ctx, P, 0.5);
  tag(ctx, ax, P.X(PB[1]) - 4, P.Y(0) + 12, MUTED, 11.5, "right", 600);
  tag(ctx, ay, P.X(0) + 6, P.Y(PB[3]) + 10, MUTED, 11.5, "left", 600);
}

/** Names of the five kinds beside their clusters. */
export function kindNames(ctx: Ctx, P: Plane, names: Record<string, string>, alpha = 1) {
  const spots: [string, number[]][] = [[names.table, [0.95, -1.0]], [names.bowl, [-1.75, -0.75]], [names.soup, [-1.05, 1.2]], [names.plate, [0.75, 0.85]], [names.kkak, [-1.45, 3.19]]];
  spots.forEach(([n, v]) => tag(ctx, n, P.X(v[0]), P.Y(v[1]), rgba(MUTED, alpha), 11.5, "center", 600));
}

/** Top-left corner and size of cell i of the 4 × 4 crop drawn at (x, y) with side S. */
export const cell = (i: number, x: number, y: number, S: number) => {
  const c = S / 4;
  return { x: x + (i % 4) * c, y: y + Math.floor(i / 4) * c, c, cx: x + (i % 4) * c + c / 2, cy: y + Math.floor(i / 4) * c + c / 2 };
};

/** Thin grid over the crop. */
export function cropGrid(ctx: Ctx, x: number, y: number, S: number) {
  const c = S / 4;
  for (let k = 1; k < 4; k++) {
    seg(ctx, x + k * c, y, x + k * c, y + S, "rgba(20,24,33,0.35)", 1);
    seg(ctx, x, y + k * c, x + S, y + k * c, "rgba(20,24,33,0.35)", 1);
  }
  ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.3)"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, S - 1, S - 1); ctx.restore();
}

/** Grey veil with hatching over a dropped cell. */
export function veil(ctx: Ctx, x: number, y: number, w: number, h: number, a = 1) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = "rgba(246,246,248,0.78)"; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(20,24,33,0.32)"; ctx.lineWidth = 1;
  for (let k = -h; k < w; k += 7) { ctx.beginPath(); ctx.moveTo(x + k, y + h); ctx.lineTo(x + k + h, y); ctx.stroke(); }
  ctx.restore();
}

/** A coloured frame inside a cell. */
export function cellRing(ctx: Ctx, x: number, y: number, c: number, color: string, lw = 2.5) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.strokeRect(x + lw / 2 + 1, y + lw / 2 + 1, c - lw - 2, c - lw - 2); ctx.restore();
}

/** Easing clock: the share of the way to move toward a target this frame (1 under reduced motion). */
export function useTween(rate = 9) {
  const r = useRef({ last: -1 });
  return (t: number, reduce: boolean) => {
    const dt = r.current.last < 0 ? 10 : Math.min(0.1, t - r.current.last);
    r.current.last = t;
    return reduce ? 1 : 1 - Math.exp(-dt * rate);
  };
}

/** Animation clock that restarts whenever `key` changes. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

export type TrackOpts = {
  id: string; x: number; y: number; w: number; v: number; min: number; max: number; step?: number;
  color: string; label: string; value: string; hint?: string; ticks?: { v: number; s: string }[];
  onMove: (v: number) => void;
};
/** A horizontal track with a knob: drag anywhere on it. The label sits above on the left, the value above on the right. */
export function track(ctx: Ctx, F: FigFrame, t: number, o: TrackOpts) {
  const X = (v: number) => o.x + ((v - o.min) / (o.max - o.min)) * o.w;
  seg(ctx, o.x, o.y, o.x + o.w, o.y, "rgba(15,23,42,0.13)", 5, undefined, "round");
  seg(ctx, o.x, o.y, X(o.v), o.y, rgba(o.color, 0.6), 5, undefined, "round");
  o.ticks?.forEach((k) => {
    seg(ctx, X(k.v), o.y + 7, X(k.v), o.y + 12, MUTED, 1.2);
    tag(ctx, k.s, X(k.v), o.y + 21, MUTED, 11, "center", 600);
  });
  const kx = X(o.v);
  grip(ctx, kx, o.y, o.color, t, F.fresh && !F.reduce);
  disc(ctx, kx, o.y, 5, o.color);
  tag(ctx, o.label, o.x, o.y - 20, MUTED, 12, "left", 600);
  tag(ctx, o.value, o.x + o.w, o.y - 20, INK, 13, "right", 800);
  if (o.hint && F.fresh) {
    // between the label and the value, above the track
    const tw = textWidth(ctx, o.hint, 12, 700), lw = textWidth(ctx, o.label, 12), vw = textWidth(ctx, o.value, 13, 800);
    const hx = clamp(o.x + o.w / 2 - tw / 2, o.x + lw + 12, o.x + o.w - vw - 12 - tw);
    tag(ctx, o.hint, hx, o.y - 20, rgba(AMBER, 0.95), 12, "left", 700);
  }
  F.add({
    id: o.id, x: o.x + o.w / 2, y: o.y, w: o.w + 30, hh: 36,
    move: (px) => {
      let v = o.min + ((px - o.x) / o.w) * (o.max - o.min);
      v = clamp(v, o.min, o.max);
      if (o.step) v = Math.round(v / o.step) * o.step;
      o.onMove(v);
    },
  });
}
