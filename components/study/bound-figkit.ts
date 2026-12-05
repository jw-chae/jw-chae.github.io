"use client";

/** Drawing helpers for the generalization chapter: the 매운맛/순한맛 bowl plane, lines across it, and small log/linear charts. */

import { INK, MUTED, disc, rgba, seg, tag, type Plane } from "./fig-kit";
import type { Ctx } from "./kit";
import { MU, SIG, type Line, type P2 } from "./bound-essay-math";

export const C = {
  pos: "#c27300",       // y = +1, 매운맛
  neg: "#2a6fd6",       // y = −1, 순한맛
  bad: "#e0314f",       // a wrong answer, a failed bound
  truth: "#0f9d6a",     // true risk, the best line
  bound: "#7c3aed",     // the bound and its band
  line: INK,
};
export const labelColor = (y: number) => (y > 0 ? C.pos : C.neg);

/** The true distribution, faintly: 1σ and 2σ circles around each class centre. */
export function blobs(ctx: Ctx, P: Plane, alpha = 1) {
  for (const s of [1, -1]) {
    const c: P2 = [s * MU[0], s * MU[1]], col = labelColor(s);
    ctx.save();
    ctx.beginPath(); ctx.arc(P.X(c[0]), P.Y(c[1]), SIG * 2 * P.k, 0, Math.PI * 2);
    ctx.fillStyle = rgba(col, 0.035 * alpha); ctx.fill();
    ctx.beginPath(); ctx.arc(P.X(c[0]), P.Y(c[1]), SIG * P.k, 0, Math.PI * 2);
    ctx.fillStyle = rgba(col, 0.06 * alpha); ctx.fill();
    ctx.setLineDash([3, 4]); ctx.strokeStyle = rgba(col, 0.35 * alpha); ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
    disc(ctx, P.X(c[0]), P.Y(c[1]), 2.2, rgba(col, 0.5 * alpha));
  }
}

/** One labelled bowl: 매운맛 are discs, 순한맛 are squares, so colour is not the only cue. */
export function dot(ctx: Ctx, x: number, y: number, label: number, r = 5.5, alpha = 1, ring: string | null = null) {
  const col = rgba(labelColor(label), alpha);
  ctx.save();
  if (label > 0) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }
  else { ctx.fillStyle = col; ctx.fillRect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76); }
  ctx.strokeStyle = `rgba(255,255,255,${0.9 * alpha})`; ctx.lineWidth = 1.2;
  if (label > 0) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); } else ctx.strokeRect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76);
  ctx.restore();
  if (ring) disc(ctx, x, y, r + 4, null, ring, 1.8);
}

/** The part of the plane's rectangle where w·x + b ≥ 0 (side = 1) or < 0 (side = −1), as a polygon in plane units. */
function halfRect(P: Plane, L: Line, side: number): P2[] {
  const [x0, x1, y0, y1] = P.b, poly: P2[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const f = (p: P2) => side * (L.w[0] * p[0] + L.w[1] * p[1] + L.b);
  const out: P2[] = [];
  for (let i = 0; i < 4; i++) {
    const a = poly[i], b = poly[(i + 1) % 4], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
  }
  return out;
}
/** Tint the 매운맛 side orange and the 순한맛 side blue. */
export function sides(ctx: Ctx, P: Plane, L: Line, alpha = 0.07) {
  for (const s of [1, -1]) {
    const q = halfRect(P, L, s);
    if (q.length < 3) continue;
    ctx.save();
    ctx.beginPath();
    q.forEach((p, i) => (i ? ctx.lineTo(P.X(p[0]), P.Y(p[1])) : ctx.moveTo(P.X(p[0]), P.Y(p[1]))));
    ctx.closePath();
    ctx.fillStyle = rgba(labelColor(s), alpha);
    ctx.fill();
    ctx.restore();
  }
}
/** Endpoints of the line w·x + b = 0 inside the plane's rectangle (null if it misses). */
export function lineEnds(P: Plane, L: Line): [P2, P2] | null {
  const [x0, x1, y0, y1] = P.b, pts: P2[] = [];
  const [a, b] = L.w, c = L.b;
  if (Math.abs(b) > 1e-9) for (const x of [x0, x1]) { const y = -(a * x + c) / b; if (y >= y0 - 1e-9 && y <= y1 + 1e-9) pts.push([x, y]); }
  if (Math.abs(a) > 1e-9) for (const y of [y0, y1]) { const x = -(b * y + c) / a; if (x >= x0 - 1e-9 && x <= x1 + 1e-9) pts.push([x, y]); }
  if (pts.length < 2) return null;
  let best: [P2, P2] = [pts[0], pts[1]], bd = -1;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); if (d > bd) { bd = d; best = [pts[i], pts[j]]; } }
  return best;
}
export function drawLine(ctx: Ctx, P: Plane, L: Line, color: string, lw = 2.4, dash?: number[]) {
  const e = lineEnds(P, L);
  if (e) seg(ctx, P.X(e[0][0]), P.Y(e[0][1]), P.X(e[1][0]), P.Y(e[1][1]), color, lw, dash, "round");
}
/** A thin frame around a plane's rectangle. */
export function frame(ctx: Ctx, P: Plane, color = "rgba(15,23,42,0.16)") {
  const [x0, x1, y0, y1] = P.b;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.strokeRect(P.X(x0), P.Y(y1), (x1 - x0) * P.k, (y1 - y0) * P.k); ctx.restore();
}
/** What the two plane axes mean for a bowl: x₁ along the bottom edge, x₂ along the left edge. */
export function axisNames(ctx: Ctx, P: Plane, x: string, y: string) {
  const [x0, x1, y0, y1] = P.b;
  tag(ctx, x + " →", P.X(x1) - 6, P.Y(y0) - 9, MUTED, 11, "right", 700);
  tag(ctx, "↑ " + y, P.X(x0) + 6, P.Y(y1) + 11, MUTED, 11, "left", 700);
}
/** Red cross, for "no line can do this". */
export function cross(ctx: Ctx, x: number, y: number, r: number, color = C.bad, lw = 2) {
  seg(ctx, x - r, y - r, x + r, y + r, color, lw, undefined, "round");
  seg(ctx, x - r, y + r, x + r, y - r, color, lw, undefined, "round");
}

/* ------------------------------------------------------------------ */
/* charts                                                               */
/* ------------------------------------------------------------------ */

export type Chart = { x: number; y: number; w: number; h: number; x0: number; x1: number; y0: number; y1: number; lx: boolean; ly: boolean; X: (v: number) => number; Y: (v: number) => number; V: (py: number) => number; U: (px: number) => number };
/** A chart box; lx / ly make that axis logarithmic (base 10). Values outside the range are clamped by X/Y. */
export function chart(x: number, y: number, w: number, h: number, x0: number, x1: number, y0: number, y1: number, lx = false, ly = false): Chart {
  const tx = (v: number) => (lx ? Math.log10(v) : v), ty = (v: number) => (ly ? Math.log10(v) : v);
  const a0 = tx(x0), a1 = tx(x1), b0 = ty(y0), b1 = ty(y1);
  const X = (v: number) => x + ((Math.min(Math.max(tx(Math.max(v, lx ? 1e-300 : -Infinity)), Math.min(a0, a1)), Math.max(a0, a1)) - a0) / (a1 - a0)) * w;
  const Y = (v: number) => y + h - ((Math.min(Math.max(ty(Math.max(v, ly ? 1e-300 : -Infinity)), Math.min(b0, b1)), Math.max(b0, b1)) - b0) / (b1 - b0)) * h;
  const U = (px: number) => { const t = a0 + ((px - x) / w) * (a1 - a0); return lx ? 10 ** t : t; };
  const V = (py: number) => { const t = b0 + ((y + h - py) / h) * (b1 - b0); return ly ? 10 ** t : t; };
  return { x, y, w, h, x0, x1, y0, y1, lx, ly, X, Y, U, V };
}
/** Axes with tick labels. xt / yt are tick values; fmtX / fmtY format them. */
export function axes(ctx: Ctx, A: Chart, xt: number[], yt: number[], fmtX: (v: number) => string, fmtY: (v: number) => string, xName = "", yName = "", size = 11.5) {
  ctx.save();
  ctx.strokeStyle = "rgba(15,23,42,0.07)"; ctx.lineWidth = 1;
  ctx.beginPath();
  for (const v of yt) { ctx.moveTo(A.x, A.Y(v)); ctx.lineTo(A.x + A.w, A.Y(v)); }
  for (const v of xt) { ctx.moveTo(A.X(v), A.y); ctx.lineTo(A.X(v), A.y + A.h); }
  ctx.stroke();
  ctx.strokeStyle = "rgba(15,23,42,0.35)";
  ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(A.x, A.y + A.h); ctx.lineTo(A.x + A.w, A.y + A.h); ctx.stroke();
  ctx.restore();
  for (const v of xt) tag(ctx, fmtX(v), A.X(v), A.y + A.h + 12, MUTED, size, "center", 600);
  for (const v of yt) tag(ctx, fmtY(v), A.x - 6, A.Y(v), MUTED, size, "right", 600);
  if (xName) tag(ctx, xName, A.x + A.w, A.y + A.h + 27, MUTED, size, "right", 700);
  if (yName) tag(ctx, yName, A.x + 2, A.y - 11, MUTED, size, "left", 700);
}
export function polyline(ctx: Ctx, A: Chart, xs: number[], ys: number[], color: string, lw = 2, dash?: number[]) {
  ctx.save();
  ctx.beginPath();
  let on = false;
  for (let i = 0; i < xs.length; i++) {
    if (!Number.isFinite(ys[i])) { on = false; continue; }
    const px = A.X(xs[i]), py = A.Y(ys[i]);
    if (on) ctx.lineTo(px, py); else { ctx.moveTo(px, py); on = true; }
  }
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.lineCap = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.stroke();
  ctx.restore();
}
/** Clip to a chart's box (call inside save/restore). */
export function clipChart(ctx: Ctx, A: Chart, pad = 0) {
  ctx.beginPath(); ctx.rect(A.x - pad, A.y - pad, A.w + 2 * pad, A.h + 2 * pad); ctx.clip();
}
/** Superscript-free power-of-ten label: 1, 10, 100, 1천, 1만, … */
export function tenLabel(v: number) {
  if (v >= 1e8) return `10^${Math.round(Math.log10(v))}`.replace("^", "");
  if (v >= 1e4) return `${Math.round(v / 1e4)}만`;
  if (v >= 1e3) return `${Math.round(v / 1e3)}천`;
  return String(Math.round(v));
}
/** Thousands separators. */
export const comma = (v: number) => Math.round(v).toLocaleString("en-US");
/** Text that wraps at maxW; returns the y after the last line. */
export function wrap(ctx: Ctx, s: string, x: number, y: number, maxW: number, color: string, size = 12, lh = 17, weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", Arial, sans-serif`;
  const words = s.split(" ");
  let line = "", yy = y;
  for (const wd of words) {
    const t = line ? `${line} ${wd}` : wd;
    if (ctx.measureText(t).width > maxW && line) { tag(ctx, line, x, yy, color, size, "left", weight); line = wd; yy += lh; }
    else line = t;
  }
  if (line) tag(ctx, line, x, yy, color, size, "left", weight);
  ctx.restore();
  return yy + lh;
}
/** A labelled readout: small name, then a bold value. */
export function readout(ctx: Ctx, x: number, y: number, name: string, value: string, color: string, big = 22) {
  tag(ctx, name, x, y, MUTED, 12, "left", 700);
  tag(ctx, value, x, y + big * 0.5 + 12, color, big, "left", 800);
}
/** A horizontal bar on a 0..max track with the value printed at its end. */
export function bar(ctx: Ctx, x: number, y: number, w: number, h: number, v: number, max: number, color: string, label: string) {
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, Math.max(0, Math.min(1, v / max)) * w, h);
  ctx.restore();
  tag(ctx, label, x + Math.max(0, Math.min(1, v / max)) * w + 6, y + h / 2, color, 12.5, "left", 800);
}
