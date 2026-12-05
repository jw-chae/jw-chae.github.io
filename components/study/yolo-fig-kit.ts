"use client";

/** Small canvas helpers shared by the YOLO essay figures (and the DETR ones, which reuse the picture): the 국밥 table photo
 *  in a square, with an optional second plate tucked under the first; boxes with legible tags; cell letters; and a
 *  draggable number line. Built on fig-kit. */

import { frame, rbox, type Ctx } from "./kit";
import { INK, MUTED, SANS, clamp, grip, rgba, seg, tag, text, textWidth, type FigFrame } from "./fig-kit";
import { GRID, IMG, PLATE2_SHIFT, type Box } from "./yolo-meal-math";

export const C_OUT = "#c27300";     // what the model writes, the 뚝배기's boxes, and the o2m head: amber
export const C_CUP = "#2a6fd6";     // the plate's boxes, and the o2o head: blue
export const C_GT = "#0f9d6a";      // the answer sheet, and a good outcome: green
export const C_BAD = "#e0314f";     // removed, contradicting, a bad outcome: red
export const C_BG = "#8a919c";      // boxes from cells over bare table
/** Which corner of its box each followed cell's tag sits on, chosen so the tags stay off each other on the photo. */
export const TAG_AT = { A: "tl", B: "bl", C: "tl", D: "br", E: "tr", F: "tl", G: "bl", H: "br", J: "tr" } as const;
/** One colour per dish: 뚝배기, 접시, 밥공기, 숟가락. */
export const DISH_COL = [C_OUT, C_CUP, "#c0267a", "#5b6475"];
export { INK, MUTED };

export type PicL = { px: number; py: number; s: number };
export const X = (L: PicL, u: number) => L.px + (u * L.s) / IMG;
export const Y = (L: PicL, v: number) => L.py + (v * L.s) / IMG;
export const U = (L: PicL, px: number) => ((px - L.px) * IMG) / L.s;
export const V = (L: PicL, py: number) => ((py - L.py) * IMG) / L.s;

/* ---- the picture: the 국밥 photo, and the same photo with a second 깍두기 접시 under the first ---- */

const PHOTO = "/study/gukbap-table.webp", RES = 2, TABLE = "#ece8e2";
/** The plate's outline in photo pixels (scripts/prep_meal_parts.py uses 176, 70, 40, 41; one pixel more for the rim). */
const PLATE_EL = { cx: 176.5, cy: 70.5, rx: 41.5, ry: 42.5 };
let photo: HTMLImageElement | null = null;
const composed: { one?: HTMLCanvasElement; two?: HTMLCanvasElement } = {};

/** The photo once it has loaded (starts loading on first call), else null. */
function photoImage(): HTMLImageElement | null {
  if (typeof window === "undefined") return null;
  if (!photo) { photo = new window.Image(); photo.src = PHOTO; }
  return photo.complete && photo.naturalWidth > 0 ? photo : null;
}
function ellipse(c: Ctx, e: typeof PLATE_EL, dx = 0, dy = 0) {
  c.beginPath(); c.ellipse(e.cx + dx, e.cy + dy, e.rx, e.ry, 0, 0, Math.PI * 2);
}
/** The photo at RES × 256 pixels; with `two`, a copy of the plate shifted by PLATE2_SHIFT is drawn first, a little darker,
 *  and the real plate is drawn back over it, so only the second plate's rim shows. */
function compose(img: HTMLImageElement, two: boolean): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = cv.height = IMG * RES;
  const c = cv.getContext("2d");
  if (!c) return cv;
  c.scale(RES, RES);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  c.drawImage(img, 0, 0, IMG, IMG);
  if (two) {
    const { dx, dy } = PLATE2_SHIFT;
    c.save(); ellipse(c, PLATE_EL, dx + 1.5, dy + 2); c.fillStyle = "rgba(60,40,20,0.12)"; c.fill(); c.restore();   // its shadow
    c.save(); ellipse(c, PLATE_EL, dx, dy); c.clip(); c.drawImage(img, dx, dy, IMG, IMG); c.fillStyle = "rgba(40,22,10,0.07)"; c.fillRect(0, 0, IMG, IMG); c.restore();
    c.save(); ellipse(c, PLATE_EL, 1.2, 1.6); c.fillStyle = "rgba(60,40,20,0.10)"; c.fill(); c.restore();          // the top plate's shadow on it
    c.save(); ellipse(c, PLATE_EL); c.clip(); c.drawImage(img, 0, 0, IMG, IMG); c.restore();
  }
  return cv;
}
function picture(two: boolean): HTMLCanvasElement | null {
  const img = photoImage();
  if (!img) return null;
  const key = two ? "two" : "one";
  if (!composed[key]) composed[key] = compose(img, two);
  return composed[key] ?? null;
}

/** The 국밥 photo (with `two`, a second plate under the first) drawn into the square L, framed. */
export function drawMeal(ctx: Ctx, L: PicL, o: { two?: boolean; fade?: number; loading?: string } = {}) {
  const p = picture(!!o.two);
  ctx.save();
  ctx.globalAlpha = o.fade ?? 1;
  if (p) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(p, L.px, L.py, L.s, L.s);
  } else {
    ctx.fillStyle = TABLE; ctx.fillRect(L.px, L.py, L.s, L.s);
    if (o.loading) text(ctx, o.loading, L.px + L.s / 2, L.py + L.s / 2, MUTED, 11, "center", 600);
  }
  ctx.restore();
  frame(ctx, L.px, L.py, L.s, L.s, "rgba(20,24,33,0.35)", 1);
}

/** Grid lines over the picture. */
export function gridOver(ctx: Ctx, L: PicL, alpha = 0.24) {
  const c = L.s / GRID;
  ctx.save();
  ctx.strokeStyle = `rgba(20,24,33,${alpha})`; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < GRID; i++) {
    ctx.moveTo(L.px + i * c, L.py); ctx.lineTo(L.px + i * c, L.py + L.s);
    ctx.moveTo(L.px, L.py + i * c); ctx.lineTo(L.px + L.s, L.py + i * c);
  }
  ctx.stroke();
  ctx.restore();
}

/** The picture with its grid. */
export function pic(ctx: Ctx, L: PicL, o: { two?: boolean; fade?: number; grid?: number; loading?: string } = {}) {
  drawMeal(ctx, L, { two: o.two, fade: o.fade, loading: o.loading });
  if (o.grid !== 0) gridOver(ctx, L, o.grid ?? 0.24);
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
