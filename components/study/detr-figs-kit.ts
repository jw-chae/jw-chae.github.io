"use client";

/** Helpers for the DETR essay figures: the YOLO chapter's picture with a token grid, boxes in picture pixels, the three-way
 *  probability bar, and the picture-plus-panel layout. */

import { COL, INK, MUTED, rgba, seg, tag, text, textWidth } from "./fig-kit";
import type { Ctx } from "./kit";
import { drawPicture } from "./yolo-draw";
import { IMG, type Box } from "./detr-math";

export const CAT = COL.q;            // the cat class: amber
export const CUP = COL.b;            // the cup class: blue
export const NONE = "#9aa1ad";       // no object: grey
export const GTC = COL.win;          // the answer sheet: green
export const ATT = "#7c3aed";        // attention weights: violet
export const BAD = COL.neg;          // removed, wrong: red
export const clsCol = (k: number) => (k === 0 ? CAT : k === 1 ? CUP : NONE);

export type Pic = { px: number; py: number; s: number };
export type Split = { wide: boolean; L: Pic; x: number; y: number; pw: number };

/** Picture on the left and a panel on the right (wide), or the picture on top and the panel below (phone). */
export function split(w: number, h: number, o: { share?: number; phone?: number; top?: number } = {}): Split {
  const wide = w >= 620, top = o.top ?? 16;
  if (wide) {
    const s = Math.min(h - 2 * top, w * (o.share ?? 0.4));
    const px = 18;
    return { wide, L: { px, py: Math.round((h - s) / 2), s }, x: px + s + 34, y: top, pw: w - (px + s + 34) - 18 };
  }
  const s = Math.min(w - 28, o.phone ?? 300);
  return { wide, L: { px: Math.round((w - s) / 2), py: top, s }, x: 14, y: top + s + 20, pw: w - 28 };
}

/** Picture pixels to canvas pixels. */
export const X = (L: Pic, u: number) => L.px + (u * L.s) / IMG;
export const Y = (L: Pic, v: number) => L.py + (v * L.s) / IMG;
export const U = (L: Pic, x: number) => ((x - L.px) * IMG) / L.s;
export const V = (L: Pic, y: number) => ((y - L.py) * IMG) / L.s;

export function pic(ctx: Ctx, L: Pic, o: { two?: boolean; fade?: number; fog?: number; loading?: string } = {}) {
  drawPicture(ctx, L, { two: o.two, fade: o.fade, loading: o.loading });
  if (o.fog) { ctx.save(); ctx.fillStyle = `rgba(236,240,244,${o.fog})`; ctx.fillRect(L.px, L.py, L.s, L.s); ctx.restore(); }
}

/** An n × n token grid over the picture. */
export function grid(ctx: Ctx, L: Pic, n: number, color = "rgba(20,24,33,0.32)") {
  const c = L.s / n;
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < n; i++) {
    ctx.moveTo(L.px + i * c, L.py); ctx.lineTo(L.px + i * c, L.py + L.s);
    ctx.moveTo(L.px, L.py + i * c); ctx.lineTo(L.px + L.s, L.py + i * c);
  }
  ctx.stroke();
  ctx.restore();
}

/** Canvas rectangle of token (r, c) on an n × n grid. */
export const cell = (L: Pic, n: number, r: number, c: number) => { const s = L.s / n; return { x: L.px + c * s, y: L.py + r * s, s }; };
export function fillCell(ctx: Ctx, L: Pic, n: number, r: number, c: number, color: string) {
  const q = cell(L, n, r, c);
  ctx.save(); ctx.fillStyle = color; ctx.fillRect(q.x + 0.5, q.y + 0.5, q.s - 1, q.s - 1); ctx.restore();
}
export function outlineCell(ctx: Ctx, L: Pic, n: number, r: number, c: number, color: string, lw = 2.2) {
  const q = cell(L, n, r, c);
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.strokeRect(q.x + lw / 2 + 0.5, q.y + lw / 2 + 0.5, q.s - lw - 1, q.s - lw - 1); ctx.restore();
}
/** A short number in the middle of a cell on a white pill, only if it fits. */
export function cellText(ctx: Ctx, L: Pic, n: number, r: number, c: number, s: string, color: string = INK, size = 11.5, low = false) {
  const q = cell(L, n, r, c), tw = textWidth(ctx, s, size, 700) + 8;
  if (tw > q.s - 2) return;
  const x = q.x + q.s / 2, y = low ? q.y + q.s - 12 : q.y + q.s / 2;
  ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.84)"; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 8, tw, 16, 4); ctx.fill(); ctx.restore();
  text(ctx, s, x, y + 0.5, color, size, "center", 700);
}

/** A box given in picture pixels. */
export function box(ctx: Ctx, L: Pic, b: Box, color: string, lw = 2.2, dash?: number[]) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = lw;
  if (dash) ctx.setLineDash(dash);
  ctx.strokeRect(X(L, b[0]), Y(L, b[1]), X(L, b[2]) - X(L, b[0]), Y(L, b[3]) - Y(L, b[1]));
  ctx.restore();
}
type Corner = "tl" | "tr" | "bl" | "br";
/** A filled tag on one corner of a box (outside the box, kept inside the picture). */
export function boxTag(ctx: Ctx, L: Pic, b: Box, s: string, color: string, at: Corner = "tl", size = 11.5) {
  const tw = textWidth(ctx, s, size, 700) + 10, th = size + 5;
  let x = at === "tl" || at === "bl" ? X(L, b[0]) : X(L, b[2]) - tw;
  let y = at === "tl" || at === "tr" ? Y(L, b[1]) - th : Y(L, b[3]);
  x = Math.max(L.px, Math.min(L.px + L.s - tw, x));
  y = Math.max(L.py, Math.min(L.py + L.s - th, y));
  ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, tw, th, 3); ctx.fill(); ctx.restore();
  text(ctx, s, x + tw / 2, y + th / 2 + 0.5, "#ffffff", size, "center", 700);
}
/** A small × at a picture point. */
export function cross(ctx: Ctx, L: Pic, u: number, v: number, color: string, r = 6, lw = 2.4) {
  const x = X(L, u), y = Y(L, v);
  seg(ctx, x - r, y - r, x + r, y + r, "#ffffff", lw + 3, undefined, "round");
  seg(ctx, x + r, y - r, x - r, y + r, "#ffffff", lw + 3, undefined, "round");
  seg(ctx, x - r, y - r, x + r, y + r, color, lw, undefined, "round");
  seg(ctx, x + r, y - r, x - r, y + r, color, lw, undefined, "round");
}

/** The three class probabilities of one slot as one 100% bar. Labels go inside a share only where they fit. With
 *  `legend`, the inside labels are names only and a line under the bar gives all three values to three decimals. */
export function probBar(ctx: Ctx, x: number, y: number, w: number, h: number, p: number[], names: string[], fade = 1, legend = false) {
  const cols = [rgba(CAT, 0.9), rgba(CUP, 0.85), NONE];
  ctx.save(); ctx.globalAlpha *= fade;
  ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x, y, w, h);
  let cx = x;
  p.forEach((v, k) => {
    const sw = w * v;
    ctx.fillStyle = cols[k]; ctx.fillRect(cx, y, Math.max(0, sw - 1.5), h);
    const full = legend ? names[k] : `${names[k]} ${v.toFixed(2)}`, short = legend ? "" : v.toFixed(2);
    if (textWidth(ctx, full, 12.5, 700) + 12 < sw) text(ctx, full, cx + sw / 2, y + h / 2 + 0.5, "#ffffff", 12.5, "center", 700);
    else if (short && textWidth(ctx, short, 12, 700) + 8 < sw) text(ctx, short, cx + sw / 2, y + h / 2 + 0.5, "#ffffff", 12, "center", 700);
    cx += sw;
  });
  ctx.restore();
  if (!legend) return y + h;
  let lx = x;
  const ly = y + h + 13;
  p.forEach((v, k) => {
    const s2 = `${names[k]} ${v.toFixed(3)}`;
    tag(ctx, s2, lx, ly, k === 2 ? MUTED : [CAT, CUP][k], 12.5, "left", 700);
    lx += textWidth(ctx, s2, 12.5, 700) + 16;
  });
  return ly + 10;
}

/** A heading in the panel. */
export const head = (ctx: Ctx, s: string, x: number, y: number, size = 13.5) => tag(ctx, s, x, y, INK, size, "left", 800);
export const note = (ctx: Ctx, s: string, x: number, y: number, color: string = MUTED, size = 12.5, align: CanvasTextAlign = "left") => tag(ctx, s, x, y, color, size, align, 600);

/** A note that wraps at spaces onto as many lines as it needs within maxW. Returns the y after it. */
export function wrap(ctx: Ctx, s: string, x: number, y: number, maxW: number, color: string = MUTED, size = 12.5, dy = 18, weight = 600) {
  const words = s.split(" ");
  let line = "";
  words.forEach((wd) => {
    const t = line ? `${line} ${wd}` : wd;
    if (textWidth(ctx, t, size, weight) > maxW && line) { tag(ctx, line, x, y, color, size, "left", weight); y += dy; line = wd; }
    else line = t;
  });
  if (line) { tag(ctx, line, x, y, color, size, "left", weight); y += dy; }
  return y;
}

/** Animation clock that restarts whenever `key` changes. */
export function stamp(r: { key: string; t0: number }, key: string, t: number) {
  if (r.key !== key) { r.key = key; r.t0 = t; }
  return t - r.t0;
}
