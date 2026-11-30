"use client";

/** Small helpers shared by the generative-model essay figures: gray pictures, 4×4 patches, the five-cluster plane, controls. */

import { useRef } from "react";
import { INK, MUTED, clamp, disc, rgba, seg, tag, text, type Plane } from "./fig-kit";
import type { Ctx } from "./kit";
import { BLOBS, type Img, type P2 } from "./gen-math";

export const ORANGE = "#c27300";   // the followed patch, the writer, the aim
export const AVG = "#9a6b3f";      // plain averaging, the DDPM road
export const LEARN = "#2a6fd6";    // learned weights, the straight road
export const BAD = "#e0314f";
export const GOOD = "#0f9d6a";
/** One colour per cluster of the plane, kept across 03, 04 and 07. */
export const CL = ["#2a6fd6", "#7c3aed", "#0891b2", "#a16207", "#db2777"];

const g8 = (v: number) => Math.round(28 + clamp(v, 0, 1) * 210);
export const grayCss = (v: number) => { const g = g8(v); return `rgb(${g},${g},${g + 4})`; };
/** Signed weight as colour: blue positive, red negative. */
export const signedCss = (v: number, max = 1) => {
  const a = clamp(Math.abs(v) / max, 0, 1);
  return a < 0.02 ? "rgba(15,23,42,0.06)" : v >= 0 ? `rgba(42,111,214,${0.12 + 0.88 * a})` : `rgba(224,49,79,${0.12 + 0.88 * a})`;
};
export const nf = (n: number) => Math.round(n).toLocaleString("en-US");
/** Big counts the Korean way: 억 and 조 above 10^8, commas below. */
export function koBig(n: number, u: { eok: string; jo: string }): string {
  if (n >= 1e12) return `${(n / 1e12).toFixed(1)}${u.jo}`;
  if (n >= 1e9) return `${nf(n / 1e8)}${u.eok}`;
  if (n >= 1e8) return `${(n / 1e8).toFixed(1)}${u.eok}`;
  return nf(n);
}

/* ---- gray pictures ---- */

const bitmaps = new WeakMap<Img, HTMLCanvasElement>();
let scratch: HTMLCanvasElement | null = null;
function fill(c: HTMLCanvasElement, img: Img) {
  const g = c.getContext("2d");
  if (!g) return;
  const W = img[0].length, H = img.length, d = g.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = g8(img[y][x]), i = 4 * (y * W + x);
    d.data[i] = q; d.data[i + 1] = q; d.data[i + 2] = q + 4; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
}
/** A gray picture scaled into a box with hard pixel edges. Fixed pictures are cached; pass `live` for ones rebuilt each frame. */
export function paintImg(ctx: Ctx, img: Img, x: number, y: number, w: number, h = w, live = false) {
  let c: HTMLCanvasElement | null | undefined = live ? null : bitmaps.get(img);
  if (!c) {
    if (live) {
      if (!scratch) scratch = document.createElement("canvas");
      c = scratch;
    } else c = document.createElement("canvas");
    c.width = img[0].length; c.height = img.length;
    fill(c, img);
    if (!live) bitmaps.set(img, c);
  }
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, x, y, w, h); ctx.restore();
  ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.18)"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.restore();
}

/** A 4×4 patch as gray cells; optional numbers inside, red boxes on `bad` cells, and a frame colour. */
export function patch4(ctx: Ctx, p: number[], x: number, y: number, cell: number, o: { numbers?: boolean; bad?: (i: number) => boolean; frame?: string; lw?: number; alpha?: number } = {}) {
  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  p.forEach((v, i) => {
    const cx = x + (i % 4) * cell, cy = y + Math.floor(i / 4) * cell;
    ctx.fillStyle = grayCss(v); ctx.fillRect(cx, cy, cell + 0.4, cell + 0.4);
    if (o.numbers) text(ctx, v.toFixed(2).replace("-", "−"), cx + cell / 2, cy + cell / 2 + 0.5, v > 0.5 ? INK : "#ffffff", cell >= 30 ? 12 : 11, "center", 600);
  });
  ctx.strokeStyle = o.frame ?? "rgba(15,23,42,0.25)"; ctx.lineWidth = o.lw ?? 1;
  ctx.strokeRect(x, y, 4 * cell, 4 * cell);
  if (o.bad) p.forEach((_, i) => {
    if (!o.bad?.(i)) return;
    ctx.strokeStyle = BAD; ctx.lineWidth = 2;
    ctx.strokeRect(x + (i % 4) * cell + 1.5, y + Math.floor(i / 4) * cell + 1.5, cell - 3, cell - 3);
  });
  ctx.restore();
}

/** Signed weights of one 4×4 pattern as a small tile. */
export function tile4(ctx: Ctx, wts: number[], x: number, y: number, cell: number, max: number, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.fillStyle = "#ffffff"; ctx.fillRect(x, y, 4 * cell, 4 * cell);
  wts.forEach((v, i) => { ctx.fillStyle = signedCss(v, max); ctx.fillRect(x + (i % 4) * cell, y + Math.floor(i / 4) * cell, cell + 0.3, cell + 0.3); });
  ctx.strokeStyle = "rgba(15,23,42,0.25)"; ctx.lineWidth = 1; ctx.strokeRect(x, y, 4 * cell, 4 * cell);
  ctx.restore();
}

/** Rectangle outline. */
export function box(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, lw = 2, dash?: number[]) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.strokeRect(x, y, w, h); ctx.restore();
}

/** A horizontal arrow with a word above it. */
export function hArrow(ctx: Ctx, x1: number, x2: number, y: number, word: string, color = MUTED) {
  seg(ctx, x1, y, x2 - 6, y, color, 1.6);
  ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - 9, y - 5); ctx.lineTo(x2 - 9, y + 5); ctx.closePath(); ctx.fill(); ctx.restore();
  if (word) tag(ctx, word, (x1 + x2) / 2, y - 13, color, 12, "center", 600);
}

/* ---- the five-cluster plane of 03, 04 and 07 ---- */

/** Fixed sample dots inside each cluster, drawn as the "pictures" that live there. */
const SAMPLES: P2[][] = (() => {
  let a = 12345;
  const r = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  const gs = () => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-9))) * Math.cos(2 * Math.PI * r());
  return BLOBS.mu.map((m) => Array.from({ length: 22 }, (): P2 => [m[0] + BLOBS.s * gs(), m[1] + BLOBS.s * gs()]));
})();
export function blobs(ctx: Ctx, P: Plane, colors: string | string[], alpha = 1) {
  if (!(P.k > 0)) return;   // the canvas has no size yet
  BLOBS.mu.forEach((m, k) => {
    const c = typeof colors === "string" ? colors : colors[k];
    disc(ctx, P.X(m[0]), P.Y(m[1]), P.k * 0.36, rgba(c, 0.1 * alpha), rgba(c, 0.35 * alpha), 1);
    SAMPLES[k].forEach((s) => disc(ctx, P.X(s[0]), P.Y(s[1]), 1.8, rgba(c, 0.75 * alpha)));
  });
}
/** A label just outside a cluster, pushed away from the centre of the plane. */
export function blobLabel(ctx: Ctx, P: Plane, k: number, s: string, color: string, size = 13) {
  const m = BLOBS.mu[k], n = Math.hypot(m[0], m[1]) || 1, u = [m[0] / n, m[1] / n];
  const x = P.X(m[0]) + u[0] * (P.k * 0.36 + 16), y = P.Y(m[1]) - u[1] * (P.k * 0.36 + 14);
  tag(ctx, s, x, y, color, size, u[0] > 0.3 ? "left" : u[0] < -0.3 ? "right" : "center", 700);
}
/** A walk drawn up to `frac` of its steps, with a node at every step. */
export function walkPath(ctx: Ctx, P: Plane, pts: P2[], color: string, lw: number, frac = 1, nodes = true) {
  const n = pts.length - 1, upto = frac * n;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.beginPath();
  ctx.moveTo(P.X(pts[0][0]), P.Y(pts[0][1]));
  for (let i = 1; i <= n; i++) {
    if (i - 1 >= upto) break;
    const s = Math.min(1, upto - (i - 1)), a = pts[i - 1], b = pts[i];
    ctx.lineTo(P.X(a[0] + (b[0] - a[0]) * s), P.Y(a[1] + (b[1] - a[1]) * s));
  }
  ctx.stroke(); ctx.restore();
  if (nodes) for (let i = 1; i <= Math.min(n, Math.floor(upto + 1e-6)); i++) disc(ctx, P.X(pts[i][0]), P.Y(pts[i][1]), Math.max(2, lw * 0.9), "#ffffff", color, 1.4);
}
/** Where a walk is after `frac` of its steps. */
export function walkAt(pts: P2[], frac: number): P2 {
  const n = pts.length - 1, u = clamp(frac, 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), s = u - i;
  return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * s, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * s];
}

/** A horizontal 100% bar; a share is named inside only when it has room, tiny shares stay unlabelled. */
export function stackBar(ctx: Ctx, x: number, y: number, w: number, h: number, shares: number[], colors: string[], names: string[]) {
  let cx = x;
  shares.forEach((s, i) => {
    const sw = w * s;
    ctx.save(); ctx.fillStyle = colors[i]; ctx.fillRect(cx, y, Math.max(0, sw - 1), h); ctx.restore();
    const label = `${names[i]} ${Math.round(s * 100)}%`;
    if (sw > label.length * 7 + 10) text(ctx, label, cx + sw / 2, y + h / 2, "#ffffff", 12, "center", 700);
    else if (sw > 22) text(ctx, names[i], cx + sw / 2, y + h / 2, "#ffffff", 11.5, "center", 700);
    cx += sw;
  });
}

/* ---- timing ---- */

/** Animation clock that restarts whenever `key` changes. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/* ---- controls ---- */

export function Seg<T extends string | number>({ name, opts, value, pick }: { name?: string; opts: { v: T; label: string }[]; value: T; pick: (v: T) => void }) {
  return (
    <div className="ad-ctl ad-seg">
      {name ? <span>{name}</span> : null}
      {opts.map((o) => <button type="button" key={String(o.v)} className={o.v === value ? "on" : ""} onClick={() => pick(o.v)}>{o.label}</button>)}
    </div>
  );
}

export function Range({ name, shown, min, max, step = 1, value, set, flex = "1 1 220px" }: { name: string; shown: string; min: number; max: number; step?: number; value: number; set: (v: number) => void; flex?: string }) {
  return (
    <label className="ad-ctl" style={{ flex }}>
      <span>{name} <b>{shown}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} />
    </label>
  );
}
