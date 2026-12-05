"use client";

/** Drawing helpers for the GNN essay figures: the 34-place broth network, places coloured by side, small graphs and boxes. */

import { INK, MUTED, clamp, disc, rgba, seg, tag, text, textWidth } from "./fig-kit";
import type { Ctx } from "./kit";
import { EDGES, LAYOUT, N, type V2 } from "./gnn-essay-math";

/** The 본점 side, the 공장 side, a wrong answer, nothing known yet. (Keys keep the names of the source data's two leaders.) */
export const C = {
  hi: "#2a6fd6",
  john: "#c27300",
  wrong: "#e0314f",
  none: "#c3c8d0",
  edge: "rgba(31,36,48,0.16)",
  sel: "#7c3aed",
  ok: "#0f9d6a",
};

export type Box = { x: number; y: number; w: number; h: number };
/** Pixel position of a 0..1 layout point (y up) inside a box, with a margin for node radius. */
export const at = (b: Box, p: V2, m = 12): V2 => [b.x + m + p[0] * (b.w - 2 * m), b.y + m + (1 - p[1]) * (b.h - 2 * m)];
export const karatePts = (b: Box, m = 12) => LAYOUT.map((p) => at(b, p, m));

const mix = (a: string, b: string, t: number) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};
/** Colour for a share of the 공장 evidence: blue at 0, grey at 0.5, amber at 1. `known` false gives the empty grey. */
export function sideColor(p: number, known = true) {
  if (!known) return "#e3e6eb";
  const t = clamp(Math.abs(p - 0.5) * 2, 0, 1), s = Math.pow(t, 0.55);
  return p < 0.5 ? mix("#cfd4dc", C.hi, s) : mix("#cfd4dc", C.john, s);
}

export function edgesOf(ctx: Ctx, pts: V2[], edges: [number, number][] = EDGES, color = C.edge, lw = 1.1) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  edges.forEach(([u, v]) => { ctx.moveTo(pts[u][0], pts[u][1]); ctx.lineTo(pts[v][0], pts[v][1]); });
  ctx.stroke();
  ctx.restore();
}

/** One member: a filled circle, an optional ring, the member number (1-based) when there is room. */
export function member(ctx: Ctx, p: V2, r: number, fill: string, o: { ring?: string; ringW?: number; label?: string | null; dim?: boolean; labelColor?: string } = {}) {
  ctx.save();
  if (o.dim) ctx.globalAlpha = 0.3;
  disc(ctx, p[0], p[1], r, fill, o.ring ?? "rgba(255,255,255,0.95)", o.ring ? o.ringW ?? 2.4 : 1.4);
  if (o.label && r >= 8) text(ctx, o.label, p[0], p[1] + 0.5, o.labelColor ?? (isDark(fill) ? "#ffffff" : INK), r >= 10 ? 11 : 10, "center", 700);
  ctx.restore();
}
const isDark = (c: string) => {
  const m = c.match(/\d+/g);
  if (c.startsWith("#")) { const n = parseInt(c.slice(1), 16); return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 150; }
  if (m && m.length >= 3) return 0.299 * +m[0] + 0.587 * +m[1] + 0.114 * +m[2] < 150;
  return false;
};

/** A small cross marking a wrong answer, drawn at the upper right of a member. */
export function wrongMark(ctx: Ctx, p: V2, r: number) {
  const x = p[0] + r * 0.85, y = p[1] - r * 0.85, s = Math.max(3, r * 0.42);
  disc(ctx, x, y, s + 2.5, "#ffffff", C.wrong, 1.4);
  seg(ctx, x - s * 0.6, y - s * 0.6, x + s * 0.6, y + s * 0.6, C.wrong, 1.8, undefined, "round");
  seg(ctx, x - s * 0.6, y + s * 0.6, x + s * 0.6, y - s * 0.6, C.wrong, 1.8, undefined, "round");
}

/** Node radius that fits the box. */
export const nodeR = (b: Box) => clamp(Math.min(b.w, b.h * 1.8) / 52, 6, 11);

/** The whole club in a box: edges, then members filled by `fill(i)`. Returns the pixel positions. */
export function drawClub(ctx: Ctx, b: Box, fill: (i: number) => string, o: { label?: (i: number) => string | null; ring?: (i: number) => string | undefined; dim?: (i: number) => boolean; r?: number; edgeColor?: string; edges?: [number, number][] } = {}) {
  const r = o.r ?? nodeR(b), pts = karatePts(b, r + 3);
  edgesOf(ctx, pts, o.edges ?? EDGES, o.edgeColor ?? C.edge);
  for (let i = 0; i < N; i++) member(ctx, pts[i], r, fill(i), { ring: o.ring?.(i), label: o.label ? o.label(i) : String(i + 1), dim: o.dim?.(i) });
  return { pts, r };
}

/** Rounded box. */
export function rbox(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string | null, stroke: string | null, lw = 1.2, r = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}

/** Arrow between two pixel points with a small head, stopping `gap` px short of the end. */
export function arrowPx(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lw = 1.6, gap = 0) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1);
  if (L < gap + 4) return;
  const ex = x1 + Math.cos(a) * (L - gap), ey = y1 + Math.sin(a) * (L - gap), hd = Math.max(6, lw * 3.2);
  seg(ctx, x1, y1, ex - Math.cos(a) * hd * 0.7, ey - Math.sin(a) * hd * 0.7, color, lw, undefined, "round");
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - hd * Math.cos(a - 0.42), ey - hd * Math.sin(a - 0.42));
  ctx.lineTo(ex - hd * Math.cos(a + 0.42), ey - hd * Math.sin(a + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Wrap a label into lines no wider than w; returns the y after the last line. */
export function wrap(ctx: Ctx, s: string, x: number, y: number, w: number, color: string, size = 12.5, lh = 17, weight = 600, align: CanvasTextAlign = "left") {
  const words = s.split(" ");
  let line = "", yy = y;
  words.forEach((wd) => {
    const test = line ? `${line} ${wd}` : wd;
    if (textWidth(ctx, test, size, weight) > w && line) { tag(ctx, line, x, yy, color, size, align, weight); line = wd; yy += lh; }
    else line = test;
  });
  if (line) tag(ctx, line, x, yy, color, size, align, weight);
  return yy + lh;
}

/** A labelled readout: small muted name, then a value in colour. */
export function readout(ctx: Ctx, x: number, y: number, name: string, value: string, color: string, size = 22) {
  tag(ctx, name, x, y, MUTED, 12, "left", 600);
  tag(ctx, value, x, y + size * 0.5 + 12, color, size, "left", 800);
}

/** Legend chip: a coloured dot and a word. Returns the x after it. */
export function legend(ctx: Ctx, x: number, y: number, color: string, s: string, size = 12) {
  disc(ctx, x + 5, y, 5, color, null);
  tag(ctx, s, x + 14, y, MUTED, size, "left", 600);
  return x + 14 + textWidth(ctx, s, size, 600) + 14;
}

export const faint = (c: string, a = 0.35) => (c.startsWith("#") ? rgba(c, a) : c);
