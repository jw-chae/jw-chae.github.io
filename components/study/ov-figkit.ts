"use client";

/** Drawing helpers shared by the open-vocabulary essay figures: the 국밥 photo with a per-cell heat map, name colours,
 *  an embedding plane with cell dots and a name ray, small curves. */

import { useRef } from "react";
import { palette } from "@/components/anomaly/lib";
import { frame, rbox, type Ctx } from "./kit";
import { INK, MUTED, clamp, clipTo, disc, pct, rgba, seg, tag, text, textWidth, type Plane } from "./fig-kit";
import { GRID, IMG, RC, degOf, idAt, type CellId, type Name, type V } from "./ov-essay-math";

/** One colour per name, kept across figures; amber is what the model outputs (scores). */
export const NCOL: Record<Name, string> = { gukbap: "#7c3aed", deulkkae: "#db2777", kkak: "#0e7fc7", soju: "#a16207" };
export const AMBER = "#c27300";
export const GREEN = "#0f9d6a";
export const RED = "#e0314f";
export const GRAY = "#8b93a1";
/** Cell dots: the 뚝배기's cells violet, the 깍두기 접시's sky, the rest gray. */
export const cellCol = (i: number) => ([4, 5, 8, 9].includes(i) ? NCOL.gukbap : [2, 6].includes(i) ? NCOL.kkak : GRAY);

export type Pic = { px: number; py: number; s: number };

/* ---- the 국밥 photo, loaded once per page; canvases repaint every frame, so it shows up as soon as it arrives ---- */

const PHOTO_SRC = "/study/gukbap-table.webp";
let photo: HTMLImageElement | null = null;
function photoImg() {
  if (typeof window === "undefined") return null;
  if (!photo) { photo = new window.Image(); photo.src = PHOTO_SRC; }
  return photo.complete && photo.naturalWidth > 0 ? photo : null;
}

/** The photo (256 × 256 photo pixels) drawn into the square L, faded by `fade`. */
export function drawPicture(ctx: Ctx, L: Pic, o: { fade?: number; loading?: string } = {}) {
  const img = photoImg();
  ctx.save();
  ctx.globalAlpha = o.fade ?? 1;
  if (img) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, L.px, L.py, L.s, L.s);
  } else {
    ctx.fillStyle = "#f1efea"; ctx.fillRect(L.px, L.py, L.s, L.s);
    if (o.loading) text(ctx, o.loading, L.px + L.s / 2, L.py + L.s / 2, MUTED, 11, "center", 600);
  }
  ctx.restore();
  frame(ctx, L.px, L.py, L.s, L.s, palette.frame, 1);
}
/** Photo pixels to canvas pixels for a picture drawn at L. */
export const photoK = (L: Pic) => L.s / IMG;
export const cellXY = (L: Pic, i: number) => { const c = L.s / GRID; return [L.px + (i % GRID) * c, L.py + Math.floor(i / GRID) * c, c] as const; };

/** The picture, faded, with every cell tinted by its value in [0, 1] (amber by default). */
export function heatPic(ctx: Ctx, L: Pic, vals: number[] | null, o: { color?: string; fade?: number; nums?: boolean; digits?: number; lines?: boolean; loading?: string } = {}) {
  drawPicture(ctx, L, { fade: o.fade ?? 0.72, loading: o.loading });
  const col = o.color ?? AMBER;
  if (vals) vals.forEach((v, i) => {
    const [x, y, c] = cellXY(L, i);
    ctx.fillStyle = rgba(col, 0.04 + 0.62 * clamp(v, 0, 1));
    ctx.fillRect(x + 1, y + 1, c - 2, c - 2);
  });
  if (o.lines !== false) gridLines(ctx, L);
  if (vals && o.nums !== false) vals.forEach((v, i) => cellVal(ctx, L, i, v.toFixed(o.digits ?? 2), v > 0.5 ? INK : MUTED));
}

export function gridLines(ctx: Ctx, L: Pic, a = 0.22) {
  const c = L.s / GRID;
  ctx.save();
  ctx.strokeStyle = `rgba(20,24,33,${a})`; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 1; k < GRID; k++) {
    ctx.moveTo(L.px + k * c, L.py); ctx.lineTo(L.px + k * c, L.py + L.s);
    ctx.moveTo(L.px, L.py + k * c); ctx.lineTo(L.px + L.s, L.py + k * c);
  }
  ctx.stroke();
  ctx.restore();
}

/** A value in the lower middle of a cell, on a small white pill so it reads over the photo. */
export function cellVal(ctx: Ctx, L: Pic, i: number, s: string, color: string, size?: number) {
  const [x, y, c] = cellXY(L, i), fs = size ?? (c < 52 ? 11 : 12), w = textWidth(ctx, s, fs, 700) + 8;
  rbox(ctx, x + c / 2 - w / 2, y + c * 0.62 - 8, w, 16, 4, "rgba(255,255,255,0.86)", null);
  text(ctx, s, x + c / 2, y + c * 0.62, color, fs, "center", 700);
}

/** The letter of a followed cell in its top-left corner. */
export function cellLetter(ctx: Ctx, L: Pic, id: CellId, color: string = INK) {
  const c = L.s / GRID, [r, cc] = RC[id], x = L.px + cc * c + 3, y = L.py + r * c + 3;
  rbox(ctx, x, y, 16, 15, 4, "rgba(255,255,255,0.9)", null);
  text(ctx, id, x + 8, y + 8, color, 11, "center", 800);
}
export const letters = (ctx: Ctx, L: Pic, ids: CellId[] = ["A", "B", "C", "D", "E"], color: string = INK) => ids.forEach((id) => cellLetter(ctx, L, id, color));

export function outline(ctx: Ctx, L: Pic, i: number, color: string, lw = 2.4, dash?: number[]) {
  const [x, y, c] = cellXY(L, i);
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = lw;
  if (dash) ctx.setLineDash(dash);
  ctx.strokeRect(x + lw / 2 + 0.5, y + lw / 2 + 0.5, c - lw - 1, c - lw - 1);
  ctx.restore();
}

/** Cell embeddings as dots in a plane; the followed cells get their letter. */
export function cellDots(ctx: Ctx, P: Plane, emb: V[], o: { alpha?: (i: number) => number; r?: number; labels?: boolean } = {}) {
  emb.forEach((v, i) => {
    const a = o.alpha?.(i) ?? 1, x = P.X(v[0]), y = P.Y(v[1]);
    disc(ctx, x, y, o.r ?? 5, rgba(cellCol(i), 0.85 * a), "#ffffff", 1.2);
  });
  if (o.labels === false) return;
  emb.forEach((v, i) => {
    const id = idAt(i);
    if (!id) return;
    const a = o.alpha?.(i) ?? 1;
    tag(ctx, id, P.X(v[0]) + 8, P.Y(v[1]) - 9, rgba(INK, Math.max(0.35, a)), 12, "left", 800);
  });
}

/** A direction drawn as a dashed line through the origin across the plane, plus a solid arrow to radius r. */
export function nameRay(ctx: Ctx, P: Plane, dir: V, r: number, color: string, lw = 3) {
  const R = 40;
  ctx.save();
  clipTo(ctx, P);
  seg(ctx, P.X(-R * dir[0]), P.Y(-R * dir[1]), P.X(R * dir[0]), P.Y(R * dir[1]), rgba(color, 0.35), 1.2, [5, 5]);
  ctx.restore();
  arrowPx(ctx, P.X(0), P.Y(0), P.X(r * dir[0]), P.Y(r * dir[1]), color, lw);
}

/** How far from the origin a ray along dir stays inside the plane's bounds, minus a margin (plane units). */
export function edgeR(P: Plane, dir: V, margin = 0.5) {
  const [x0, x1, y0, y1] = P.b;
  const rx = dir[0] > 1e-6 ? x1 / dir[0] : dir[0] < -1e-6 ? x0 / dir[0] : Infinity;
  const ry = dir[1] > 1e-6 ? y1 / dir[1] : dir[1] < -1e-6 ? y0 / dir[1] : Infinity;
  return Math.max(0.5, Math.min(rx, ry) - margin);
}

/** A 100% bar split into shares, with a legend underneath that always fits (small shares never overflow). */
export function triBar(ctx: Ctx, x: number, y: number, w: number, h: number, shares: number[], colors: string[], names: string[], show: (v: number) => string = pct) {
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.06)";
  ctx.fillRect(x, y, w, h);
  let cx = x;
  shares.forEach((v, i) => {
    const sw = w * v;
    ctx.fillStyle = colors[i];
    ctx.fillRect(cx, y, Math.max(0, sw - 1.5), h);
    if (textWidth(ctx, show(v), 12, 700) + 10 < sw) text(ctx, show(v), cx + sw / 2, y + h / 2 + 0.5, "#ffffff", 12, "center", 700);
    cx += sw;
  });
  ctx.restore();
  let lx = x;
  const fs = w < 300 ? 11 : 12;
  names.forEach((n, i) => {
    const s = n + " " + show(shares[i]);
    tag(ctx, s, lx, y + h + 13, colors[i], fs, "left", 700);
    lx += textWidth(ctx, s, fs, 700) + 14;
  });
}

/** Arrow in pixel coordinates. */
export function arrowPx(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lw = 2.5, dash?: number[]) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return;
  const head = Math.min(len * 0.5, Math.max(9, lw * 3.3)), a = Math.atan2(y2 - y1, x2 - x1);
  seg(ctx, x1, y1, x2 - Math.cos(a) * head * 0.8, y2 - Math.sin(a) * head * 0.8, color, lw, dash, "round");
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a - 0.42), y2 - head * Math.sin(a - 0.42));
  ctx.lineTo(x2 - head * Math.cos(a + 0.42), y2 - head * Math.sin(a + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Perpendicular foot of each dot on the line along dir: a short tick and a faint connector. */
export function feet(ctx: Ctx, P: Plane, emb: V[], dir: V, pick: (i: number) => boolean) {
  emb.forEach((v, i) => {
    if (!pick(i)) return;
    const p = v[0] * dir[0] + v[1] * dir[1], f = [p * dir[0], p * dir[1]];
    seg(ctx, P.X(v[0]), P.Y(v[1]), P.X(f[0]), P.Y(f[1]), rgba(cellCol(i), 0.45), 1, [2, 3]);
    disc(ctx, P.X(f[0]), P.Y(f[1]), 2.6, rgba(cellCol(i), 0.9));
  });
}

/** A small line chart of a series (values, x from 0..n), with an optional dashed reference level. */
export function sparkline(ctx: Ctx, x: number, y: number, w: number, h: number, ys: number[], upto: number, ymax: number, color: string, ref?: { v: number; label: string }) {
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.035)"; ctx.fillRect(x, y, w, h);
  seg(ctx, x, y + h, x + w, y + h, "rgba(15,23,42,0.25)", 1);
  seg(ctx, x, y, x, y + h, "rgba(15,23,42,0.25)", 1);
  if (ref) {
    const ry = y + h - (ref.v / ymax) * h;
    seg(ctx, x, ry, x + w, ry, rgba(MUTED, 0.6), 1, [4, 4]);
    tag(ctx, ref.label, x + w - 2, ry - 9, MUTED, 11, "right", 600);
  }
  const n = ys.length - 1, k = Math.min(n, Math.floor(upto));
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= k; i++) { const px = x + (i / n) * w, py = y + h - (Math.min(ys[i], ymax) / ymax) * h; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
  ctx.stroke();
  ctx.restore();
  const px = x + (k / n) * w, py = y + h - (Math.min(ys[k], ymax) / ymax) * h;
  disc(ctx, px, py, 4, color, "#ffffff", 1.4);
}

/** Angle difference in degrees, wrapped to [−180, 180). */
export const dAng = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180;
export const angOf = (v: V) => degOf(v);

/** A clock for "play" figures: progress in [0, 1] over `dur` seconds, eased so the first steps (where most happens) are slow. */
export function usePlay(dur: number, power = 2) {
  const r = useRef({ on: false, t0: 0, from: 0, at: 0, last: 0 });
  return {
    get: (t: number) => {
      const s = r.current;
      s.last = t;
      if (s.on) {
        const u = clamp((t - s.t0) / dur + s.from, 0, 1);
        s.at = u;
        if (u >= 1) s.on = false;
      }
      return { u: Math.pow(s.at, power), on: s.on };
    },
    play: () => { const s = r.current; if (s.at >= 1) s.at = 0; s.from = s.at; s.t0 = s.last; s.on = true; },
    pause: () => { r.current.on = false; },
    reset: () => { const s = r.current; s.on = false; s.at = 0; },
    end: () => { const s = r.current; s.on = false; s.at = 1; },
    /** Set progress so that u (after the power curve) equals v. */
    seek: (v: number) => { const s = r.current; s.on = false; s.at = Math.pow(clamp(v, 0, 1), 1 / power); },
    isOn: () => r.current.on,
    peek: () => Math.pow(r.current.at, power),
  };
}

