"use client";

/** Small canvas helpers shared by the YOLO essay figures: the picture in a square, boxes with legible tags,
 *  cell letters, and a draggable number line. Built on fig-kit; the picture itself comes from yolo-draw. */

import { frame, rbox, type Ctx } from "./kit";
import { INK, MUTED, SANS, clamp, grip, rgba, seg, tag, text, textWidth, type FigFrame } from "./fig-kit";
import { drawGridOver, drawPicture } from "./yolo-draw";
import { GRID, IMG, type Box } from "./yolo-math";

export const C_OUT = "#c27300";     // what the model writes, and the o2m head: amber
export const C_CUP = "#2a6fd6";     // the cup's boxes, and the o2o head: blue
export const C_GT = "#0f9d6a";      // the answer sheet, and a good outcome: green
export const C_BAD = "#e0314f";     // removed, contradicting, a bad outcome: red
export const C_BG = "#8a919c";      // boxes from wall cells
export { INK, MUTED };

export type PicL = { px: number; py: number; s: number };
export const X = (L: PicL, u: number) => L.px + (u * L.s) / IMG;
export const Y = (L: PicL, v: number) => L.py + (v * L.s) / IMG;
export const U = (L: PicL, px: number) => ((px - L.px) * IMG) / L.s;
export const V = (L: PicL, py: number) => ((py - L.py) * IMG) / L.s;

/** The picture with its grid. */
export function pic(ctx: Ctx, L: PicL, o: { two?: boolean; fade?: number; grid?: number; loading?: string } = {}) {
  drawPicture(ctx, L, { two: o.two, fade: o.fade, loading: o.loading });
  if (o.grid !== 0) drawGridOver(ctx, L, { letters: false, alpha: o.grid ?? 0.24 });
}

/** Top-left of cell (r, c) on the canvas and its side. */
export const cellXY = (L: PicL, r: number, c: number) => { const s = L.s / GRID; return { x: L.px + c * s, y: L.py + r * s, s }; };

export function tintCell(ctx: Ctx, L: PicL, r: number, c: number, color: string, a: number) {
  const { x, y, s } = cellXY(L, r, c);
  ctx.save(); ctx.fillStyle = rgba(color, a); ctx.fillRect(x + 1, y + 1, s - 2, s - 2); ctx.restore();
}
export function ringCell(ctx: Ctx, L: PicL, r: number, c: number, color: string, lw = 2.2) {
  const { x, y, s } = cellXY(L, r, c);
  frame(ctx, x + 1.5, y + 1.5, s - 3, s - 3, color, lw);
}

/** A letter on a white pill in a cell's top-left corner. */
export function letter(ctx: Ctx, L: PicL, r: number, c: number, s: string, color: string = INK, size = 11.5) {
  const { x, y } = cellXY(L, r, c), w = Math.max(16, textWidth(ctx, s, size, 700) + 8);
  rbox(ctx, x + 3, y + 3, w, 16, 4, "rgba(255,255,255,0.9)", null);
  text(ctx, s, x + 3 + w / 2, y + 11.5, color, size, "center", 700);
}

/** A number on a white pill in the middle of a cell. */
export function cellPill(ctx: Ctx, L: PicL, r: number, c: number, s: string, color: string, size = 12, dy = 6) {
  const { x, y, s: cs } = cellXY(L, r, c), w = textWidth(ctx, s, size, 700) + 10;
  rbox(ctx, x + cs / 2 - w / 2, y + cs / 2 + dy - 9, w, 18, 5, "rgba(255,255,255,0.92)", null);
  text(ctx, s, x + cs / 2, y + cs / 2 + dy, color, size, "center", 700);
}

type Corner = "tl" | "tr" | "bl" | "br";
type Rect = [number, number, number, number];
const hit = (a: Rect, b: Rect) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
export type TagBox = { box: Box; color: string; lw?: number; dash?: number[]; tag?: string; at?: Corner; alpha?: number };

/** Boxes on the picture: every frame first, then each tag on the first free corner (preferred one first). */
export function boxes(ctx: Ctx, L: PicL, items: TagBox[], size = 11.5) {
  items.forEach((b) => {
    ctx.save(); ctx.globalAlpha = b.alpha ?? 1;
    frame(ctx, X(L, b.box[0]), Y(L, b.box[1]), X(L, b.box[2]) - X(L, b.box[0]), Y(L, b.box[3]) - Y(L, b.box[1]), b.color, b.lw ?? 2, b.dash);
    ctx.restore();
  });
  const placed: Rect[] = [];
  items.forEach((b) => {
    if (!b.tag) return;
    const tw = textWidth(ctx, b.tag, size, 700) + 10, th = 17;
    const x1 = X(L, b.box[0]), y1 = Y(L, b.box[1]), x2 = X(L, b.box[2]), y2 = Y(L, b.box[3]);
    const at = (c: Corner): Rect => {
      const tx = c === "tl" || c === "bl" ? x1 : x2 - tw, ty = c === "tl" || c === "tr" ? y1 - th : y2;
      return [clamp(tx, L.px, L.px + L.s - tw), clamp(ty, L.py - th, L.py + L.s), tw, th];
    };
    const order: Corner[] = [b.at ?? "tl", "tl", "tr", "bl", "br"];
    const r = order.map(at).find((q) => !placed.some((p) => hit(p, q))) ?? at(order[0]);
    placed.push(r);
    ctx.save(); ctx.globalAlpha = b.alpha ?? 1;
    rbox(ctx, r[0], r[1], r[2], r[3], 4, b.color, null);
    text(ctx, b.tag, r[0] + r[2] / 2, r[1] + r[3] / 2 + 0.5, "#ffffff", size, "center", 700);
    ctx.restore();
  });
}

/** Move `cur` toward `to` at `speed` per second; returns the new value (snaps when close). */
export function approach(cur: number, to: number, dt: number, speed = 5) {
  const v = cur + (to - cur) * Math.min(1, dt * speed);
  return Math.abs(v - to) < 1e-3 ? to : v;
}

export type Tick = { v: number; label?: string; color?: string; up?: boolean; strong?: boolean };
/** A horizontal number line from x to x + w for values min..max, with ticks and a draggable value. */
export function track(ctx: Ctx, f: FigFrame, o: {
  id: string; x: number; y: number; w: number; min: number; max: number; value: number; color: string;
  t: number; hint?: string; hintDy?: number; ticks?: Tick[]; fill?: boolean; label?: string; show?: (v: number) => string; size?: number;
  onMove: (v: number) => void;
}) {
  const px = (v: number) => o.x + ((v - o.min) / (o.max - o.min)) * o.w;
  seg(ctx, o.x, o.y, o.x + o.w, o.y, "rgba(15,23,42,0.14)", 4, undefined, "round");
  if (o.fill) seg(ctx, o.x, o.y, px(o.value), o.y, rgba(o.color, 0.55), 4, undefined, "round");
  (o.ticks ?? []).forEach((k) => {
    const x = px(k.v), col = k.color ?? MUTED;
    seg(ctx, x, o.y - 7, x, o.y + 7, col, k.strong ? 2 : 1.3);
    if (k.label) tag(ctx, k.label, x, k.up ? o.y - 17 : o.y + 19, col, o.size ?? 11.5, "center", k.strong ? 700 : 600);
  });
  const gx = px(o.value);
  grip(ctx, gx, o.y, o.color, o.t, f.fresh && !f.reduce);
  if (o.show) tag(ctx, o.show(o.value), gx, o.y - 25, o.color, 13, "center", 800);
  if (o.hint && f.fresh) tag(ctx, o.hint, gx > o.x + o.w * 0.6 ? gx - 16 : gx + 16, o.y + (o.hintDy ?? 30), rgba(o.color, 0.95), 12, gx > o.x + o.w * 0.6 ? "right" : "left", 700);
  if (o.label) tag(ctx, o.label, o.x, o.y - 30, MUTED, 12, "left", 700);
  f.add({ id: o.id, x: gx, y: o.y, r: 22, move: (mx) => o.onMove(clamp(o.min + ((mx - o.x) / o.w) * (o.max - o.min), o.min, o.max)) });
  f.add({ id: o.id + ":bar", x: o.x + o.w / 2, y: o.y, w: o.w + 20, hh: 26, move: (mx) => o.onMove(clamp(o.min + ((mx - o.x) / o.w) * (o.max - o.min), o.min, o.max)) });
}

export { SANS };
