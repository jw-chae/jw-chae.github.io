"use client";

/** Helpers shared by the ViT essay figures: the 국밥 photo cut 2 × 2, patch colours, weighted V chains. */

import { useEffect, useRef } from "react";
import { INK, MUTED, disc, fmt, rgba, seg, tag, text, textWidth, vec, type Plane } from "./fig-kit";
import type { Ctx } from "./kit";

/** ① the 뚝배기's upper half, ② the 깍두기 plate and spoon head, ③ the 뚝배기's lower half, ④ the rice bowl and spoon handle: one colour each. */
export const P_COL = ["#db2777", "#7c3aed", "#0e7fc7", "#8b5e3c"];
export const CLS_COL = "#0f766e";
export const MARKS = ["①", "②", "③", "④"];
/** The plain table colour, used to paint a patch empty. */
export const BG_RGB = "rgb(235,230,224)";
export const PHOTO_SRC = "/study/gukbap-table.webp";

export const vfmt = (v: number[], d = 2) => `[${v.map((x) => fmt(x, d)).join(", ")}]`;

/** The image at `src`; the ref stays empty until it has loaded (figures repaint every frame). */
export function useImg(src: string = PHOTO_SRC) {
  const ref = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    const img = new window.Image();
    img.onload = () => { ref.current = img; };
    img.src = src;
  }, [src]);
  return ref;
}

/** Quarter q of the photo (0 top left … 3 bottom right) into a box; q < 0 is plain table. `fade` mixes in the table colour. */
export function quarter(ctx: Ctx, img: HTMLImageElement | null, q: number, x: number, y: number, s: number, fade = 0) {
  if (q >= 0 && img) {
    const n = img.naturalWidth / 2;
    ctx.drawImage(img, (q % 2) * n, Math.floor(q / 2) * n, n, n, x, y, s, s);
  } else {
    ctx.fillStyle = q < 0 ? BG_RGB : "rgba(15,23,42,0.08)";
    ctx.fillRect(x, y, s, s);
  }
  if (fade > 0) {
    ctx.save(); ctx.globalAlpha = Math.min(1, fade); ctx.fillStyle = BG_RGB; ctx.fillRect(x, y, s, s); ctx.restore();
  }
}

/** The photo cut 2 × 2. `slots[i]` is the quarter shown in slot i; grid lines and slot badges on top. */
export function photo4(ctx: Ctx, img: HTMLImageElement | null, x: number, y: number, S: number, slots: number[] = [0, 1, 2, 3], opts: { fade?: number[]; badges?: boolean } = {}) {
  const c = S / 2;
  slots.forEach((q, i) => quarter(ctx, img, q, x + (i % 2) * c, y + Math.floor(i / 2) * c, c, opts.fade?.[i] ?? 0));
  seg(ctx, x + c, y, x + c, y + S, "rgba(255,255,255,0.9)", 2);
  seg(ctx, x, y + c, x + S, y + c, "rgba(255,255,255,0.9)", 2);
  ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.22)"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, S - 1, S - 1); ctx.restore();
  if (opts.badges !== false) slots.forEach((q, i) => badge(ctx, x + (i % 2) * c + 15, y + Math.floor(i / 2) * c + 15, q));
}

/** A round badge with the patch's mark, in its colour. */
export function badge(ctx: Ctx, x: number, y: number, q: number, r = 11) {
  disc(ctx, x, y, r, q >= 0 ? P_COL[q] : "rgba(255,255,255,0.9)", "#ffffff", 1.5);
  text(ctx, q >= 0 ? String(q + 1) : "·", x, y + 0.5, q >= 0 ? "#ffffff" : MUTED, 12, "center", 800);
}

/** A rectangle outline. */
export function box(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, lw = 2, dash?: number[]) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.strokeRect(x, y, w, h); ctx.restore();
}

/** Weighted V's laid tip to tail from `start`; returns the end point. `grow` (0..1) animates each piece. */
export function chain(ctx: Ctx, P: Plane, start: number[], vals: number[][], w: number[], colors: string[], grow: (i: number) => number = () => 1, lw = 3) {
  let at = [...start];
  vals.forEach((v, i) => {
    const g = grow(i), next = [at[0] + v[0] * w[i], at[1] + v[1] * w[i]];
    if (g > 0.01) vec(ctx, P, at, [at[0] + (next[0] - at[0]) * g, at[1] + (next[1] - at[1]) * g], colors[i], lw);
    at = next;
  });
  return at;
}

/** A ring at a plane point, with a label beside it. */
export function ringAt(ctx: Ctx, P: Plane, v: number[], color: string, label?: string, side: "left" | "right" = "right", a = 1) {
  const x = P.X(v[0]), y = P.Y(v[1]);
  disc(ctx, x, y, 7, a < 1 ? null : "#ffffff", rgba(color.startsWith("#") ? color : "#1f2430", a), 2.4);
  if (label) tag(ctx, label, x + (side === "right" ? 12 : -12), y - 12, a < 1 ? rgba(color, a) : color, 13, side === "right" ? "left" : "right", 800);
}

/** Tween: returns 0..1 since `key` last changed (instant under reduced motion). */
export function useTween() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number, dur: number, reduce: boolean) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    if (reduce) return 1;
    return Math.max(0, Math.min(1, (t - r.current.t0) / dur));
  };
}

/** A smoothly followed value: each frame moves toward `target` (instant under reduced motion). */
export function useFollow(init: number[]) {
  const r = useRef({ v: [...init], last: -1 });
  return (target: number[], t: number, speed: number, reduce: boolean) => {
    const S = r.current, dt = S.last < 0 ? 0 : Math.min(0.1, t - S.last);
    S.last = t;
    S.v = S.v.map((v, i) => (reduce ? target[i] : v + (target[i] - v) * Math.min(1, dt * speed)));
    return S.v;
  };
}

/** A 100% bar of shares; a label goes inside a segment only when it fits, so narrow segments stay clean. */
export function wbar(ctx: Ctx, x: number, y: number, w: number, h: number, shares: number[], colors: string[], names: string[], fill = 1) {
  ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x, y, w, h); ctx.restore();
  let cx = x;
  shares.forEach((s, i) => {
    const sw = w * s * fill;
    ctx.fillStyle = colors[i]; ctx.fillRect(cx, y, Math.max(0, sw - 1.5), h);
    const full = `${names[i]} ${Math.round(s * 100)}%`, short = `${Math.round(s * 100)}%`;
    if (fill > 0.95) {
      if (textWidth(ctx, full, 12) + 10 < sw) text(ctx, full, cx + sw / 2, y + h / 2, "#ffffff", 12, "center", 700);
      else if (textWidth(ctx, short, 11) + 6 < sw) text(ctx, short, cx + sw / 2, y + h / 2, "#ffffff", 11, "center", 700);
    }
    cx += sw;
  });
}

/** Small "title: value" readout pair, title muted and value bold below it. */
export function readout(ctx: Ctx, title: string, value: string, x: number, y: number, color = INK, size = 22, align: CanvasTextAlign = "left") {
  tag(ctx, title, x, y, MUTED, 12.5, align, 600);
  tag(ctx, value, x, y + size * 0.5 + 14, color, size, align, 800);
}
