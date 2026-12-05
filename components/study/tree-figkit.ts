/** Drawing helpers for the trees chapter: the (rain, temperature) ledger plane, leaf boxes, small charts, a tree diagram. */

import { useRef } from "react";
import { INK, MUTED, SANS, disc, rgba, seg, tag, text, useFig, type FigFrame } from "./fig-kit";
import type { Ctx } from "./kit";
import { DOM, type Box, type TNode } from "./tree-essay-math";

/** One colour per role, kept across the chapter's figures. */
export const C = {
  rich: "#d9480f",       // a busy day (140그릇 이상)
  cheap: "#2a6fd6",      // a slow day
  tree: "#0f9d6a",       // the tree side (boosted trees)
  kern: "#7c3aed",       // the smooth, rotation-invariant side (kernel regression)
  gold: "#c27300",       // the thing the reader moves
  neg: "#e0314f",        // a warning, a zero gain
  line: "rgba(31,36,48,0.78)",
};
export const classCol = (y: number) => (y ? C.rich : C.cheap);

export type TP = {
  x: number; y: number; w: number; h: number; d: [number, number, number, number];
  X: (u: number) => number; Y: (v: number) => number; U: (px: number) => number; V: (py: number) => number;
};
/** A plane with independent scales on the two axes (mm and °C do not share a unit). */
export function tablePlane(x: number, y: number, w: number, h: number, d: [number, number, number, number] = DOM): TP {
  const kx = w / (d[1] - d[0]), ky = h / (d[3] - d[2]);
  return { x, y, w, h, d, X: (u) => x + (u - d[0]) * kx, Y: (v) => y + h - (v - d[2]) * ky, U: (px) => d[0] + (px - x) / kx, V: (py) => d[2] + (y + h - py) / ky };
}

/** Frame, faint grid lines at the ticks, tick labels and axis names. */
export function axes(ctx: Ctx, P: TP, o: { xt: number[]; yt: number[]; xl?: string; yl?: string; fx?: (v: number) => string; fy?: (v: number) => string; size?: number }) {
  const size = o.size ?? 11.5;
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(P.x, P.y, P.w, P.h);
  ctx.strokeStyle = "rgba(15,23,42,0.07)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  o.xt.forEach((v) => { ctx.moveTo(P.X(v), P.y); ctx.lineTo(P.X(v), P.y + P.h); });
  o.yt.forEach((v) => { ctx.moveTo(P.x, P.Y(v)); ctx.lineTo(P.x + P.w, P.Y(v)); });
  ctx.stroke();
  ctx.strokeStyle = "rgba(15,23,42,0.28)";
  ctx.strokeRect(P.x, P.y, P.w, P.h);
  ctx.restore();
  o.xt.forEach((v) => text(ctx, o.fx ? o.fx(v) : String(v), P.X(v), P.y + P.h + 10, MUTED, size, "center", 600));
  o.yt.forEach((v) => text(ctx, o.fy ? o.fy(v) : String(v), P.x - 5, P.Y(v), MUTED, size, "right", 600));
  if (o.xl) text(ctx, o.xl, P.x + P.w, P.y + P.h + 25, MUTED, size, "right", 600);
  if (o.yl) text(ctx, o.yl, P.x + 2, P.y - 10, MUTED, size, "left", 600);
}

/** Where a split line can sit on each column (a little past the ledger's values), and the ticks of a threshold axis. */
export const LO = [-0.5, -5.5], HI = [19.5, 22.5], XT = [[0, 5, 10, 15], [-5, 5, 15]];
/** Minus signs on tick labels. */
export const minus = (v: number) => (v < 0 ? `−${-v}` : String(v));
/** The ledger's own axes: rain in mm, and temperature in °C. */
export function tableAxes(ctx: Ctx, P: TP, xl: string, yl: string, compact = false) {
  axes(ctx, P, { xt: compact ? [0, 10, 20] : [0, 5, 10, 15, 20], yt: compact ? [0, 10, 20] : [-5, 0, 5, 10, 15, 20], xl, yl, fy: minus });
}

/** Days as dots: filled when busy, outlined when slow (colour carries the class twice). */
export function dots(ctx: Ctx, P: TP, X: number[][], y: number[], o: { r?: (i: number) => number; alpha?: (i: number) => number; ring?: (i: number) => boolean } = {}) {
  X.forEach((x, i) => {
    const r = o.r ? o.r(i) : 4.6, a = o.alpha ? o.alpha(i) : 1, cx = P.X(x[0]), cy = P.Y(x[1]);
    if (r <= 0) return;
    if (y[i]) disc(ctx, cx, cy, r, rgba(C.rich, 0.92 * a), rgba("#ffffff", a), 1.2);
    else disc(ctx, cx, cy, r, rgba("#ffffff", a), rgba(C.cheap, 0.95 * a), 1.8);
    if (o.ring?.(i)) disc(ctx, cx, cy, r + 4, null, "rgba(224,49,79,0.9)", 1.8);
  });
}

/** Leaf rectangles filled by a colour function, clipped to the plane. */
export function shade(ctx: Ctx, P: TP, bs: Box[], fill: (b: Box) => string | null) {
  ctx.save();
  ctx.beginPath(); ctx.rect(P.x, P.y, P.w, P.h); ctx.clip();
  bs.forEach((b) => {
    const f = fill(b);
    if (!f) return;
    ctx.fillStyle = f;
    const x0 = P.X(b.m0), x1 = P.X(b.m1), y0 = P.Y(b.a1), y1 = P.Y(b.a0);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  });
  ctx.restore();
}

/** Every split of a tree drawn as a segment inside the box it cuts. */
export function cuts(ctx: Ctx, P: TP, t: TNode, color = C.line, lw = 1.6, b: [number, number, number, number] = P.d, dash?: number[]) {
  if (!t.l || !t.r) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(P.x, P.y, P.w, P.h); ctx.clip();
  if (t.feat === 0) seg(ctx, P.X(t.thr), P.Y(b[2]), P.X(t.thr), P.Y(b[3]), color, lw, dash);
  else seg(ctx, P.X(b[0]), P.Y(t.thr), P.X(b[1]), P.Y(t.thr), color, lw, dash);
  ctx.restore();
  const L: [number, number, number, number] = [...b], R: [number, number, number, number] = [...b];
  if (t.feat === 0) { L[1] = t.thr; R[0] = t.thr; } else { L[3] = t.thr; R[2] = t.thr; }
  cuts(ctx, P, t.l, color, lw, L, dash);
  cuts(ctx, P, t.r, color, lw, R, dash);
}

/** A small chart frame with numeric axes; returns the mapping. */
export type CP = { x: number; y: number; w: number; h: number; X: (v: number) => number; Y: (v: number) => number; U: (px: number) => number };
export function chart(ctx: Ctx, x: number, y: number, w: number, h: number, o: {
  x0: number; x1: number; y0: number; y1: number; xt?: number[]; yt?: number[]; xl?: string; yl?: string; logX?: boolean;
  fx?: (v: number) => string; fy?: (v: number) => string; size?: number;
}): CP {
  const lx = (v: number) => (o.logX ? Math.log(v) : v);
  const X = (v: number) => x + ((lx(v) - lx(o.x0)) / (lx(o.x1) - lx(o.x0))) * w;
  const U = (px: number) => { const t = (px - x) / w; return o.logX ? Math.exp(lx(o.x0) + t * (lx(o.x1) - lx(o.x0))) : o.x0 + t * (o.x1 - o.x0); };
  const Y = (v: number) => y + h - ((v - o.y0) / (o.y1 - o.y0)) * h;
  const size = o.size ?? 11.5;
  ctx.save();
  ctx.strokeStyle = "rgba(15,23,42,0.07)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  (o.yt ?? []).forEach((v) => { ctx.moveTo(x, Y(v)); ctx.lineTo(x + w, Y(v)); });
  ctx.stroke();
  ctx.strokeStyle = "rgba(15,23,42,0.3)";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.stroke();
  ctx.restore();
  (o.xt ?? []).forEach((v) => text(ctx, o.fx ? o.fx(v) : String(v), X(v), y + h + 10, MUTED, size, "center", 600));
  (o.yt ?? []).forEach((v) => text(ctx, o.fy ? o.fy(v) : String(v), x - 5, Y(v), MUTED, size, "right", 600));
  if (o.xl) text(ctx, o.xl, x + w, y + h + 25, MUTED, size, "right", 600);
  if (o.yl) text(ctx, o.yl, x, y - 11, MUTED, size, "left", 600);
  return { x, y, w, h, X, Y, U };
}

export function poly(ctx: Ctx, pts: [number, number][], color: string, lw = 2, dash?: number[]) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.lineCap = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
  ctx.stroke();
  ctx.restore();
}

/** Text wrapped at spaces (Korean words stay whole), with a white halo. Returns the y after the last line. */
export function wrap(ctx: Ctx, s: string, x: number, y: number, maxW: number, color: string, size = 12, lh = 17, weight = 600, align: CanvasTextAlign = "left") {
  ctx.save();
  ctx.font = `${weight} ${size}px ${SANS}`;
  const words = s.split(" "), lines: string[] = [];
  let cur = "";
  for (const wd of words) {
    const next = cur ? `${cur} ${wd}` : wd;
    if (ctx.measureText(next).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = next;
  }
  if (cur) lines.push(cur);
  ctx.restore();
  lines.forEach((ln, i) => tag(ctx, ln, x, y + i * lh, color, size, align, weight));
  return y + lines.length * lh;
}

/** Leaf order layout of the full tree, keyed by path ("" root, then "L"/"R" per step), so a pruned or shallower copy keeps its places. */
export function layout(t: TNode) {
  const pos = new Map<string, { x: number; d: number }>();
  let k = 0;
  const leaves = (n: TNode): number => (n.l && n.r ? leaves(n.l) + leaves(n.r) : 1);
  const total = leaves(t);
  const go = (n: TNode, path: string): number => {
    if (!n.l || !n.r) { const x = (k + 0.5) / total; k++; pos.set(path, { x, d: path.length }); return x; }
    const a = go(n.l, path + "L"), b = go(n.r, path + "R"), x = (a + b) / 2;
    pos.set(path, { x, d: path.length });
    return x;
  };
  go(t, "");
  return pos;
}

/** A node-link tree: questions in the inner nodes, the leaf's counts in coloured chips. Collapsed nodes (cut) become leaves.
 *  Places come from `ghost` (the full tree) when given, which is also drawn faintly behind. */
export function drawTree(ctx: Ctx, t: TNode, x: number, y: number, w: number, h: number, o: {
  ask: (n: TNode) => string; leaf: (n: TNode) => string; cut?: Set<number>; ghost?: TNode; fade?: (n: TNode) => boolean;
  size?: number; maxDepth?: number; note?: (n: TNode) => string | null; yn?: [string, string]; ynDepth?: number;
}) {
  const size = o.size ?? 11.5;
  const full = o.ghost ?? t;
  const pos = layout(full);
  const depth = (n: TNode): number => (n.l && n.r ? 1 + Math.max(depth(n.l), depth(n.r)) : 0);
  const D = Math.max(1, o.maxDepth ?? depth(full));
  const PX = (p: { x: number; d: number }) => x + p.x * w, PY = (p: { x: number; d: number }) => y + 12 + (p.d / D) * (h - 30);
  // faint ghost of the full tree behind
  if (o.ghost) {
    const walk = (n: TNode, path: string) => {
      const p = pos.get(path)!;
      if (n.l && n.r) [n.l, n.r].forEach((c, k) => { const cp = path + (k ? "R" : "L"), q = pos.get(cp)!; seg(ctx, PX(p), PY(p), PX(q), PY(q), "rgba(15,23,42,0.1)", 1.2, [3, 3]); walk(c, cp); });
      else disc(ctx, PX(p), PY(p), 3, "rgba(15,23,42,0.12)");
    };
    walk(full, "");
  }
  const walk = (n: TNode, path: string) => {
    const p = pos.get(path);
    if (!p) return;
    const isLeaf = !n.l || !n.r || o.cut?.has(n.id);
    const note = isLeaf ? null : o.note?.(n) ?? null;
    if (!isLeaf) [n.l!, n.r!].forEach((c, k) => {
      const cp = path + (k ? "R" : "L"), q = pos.get(cp)!;
      const y0 = PY(p) + (note ? size + 8 : size * 0.75), y1 = PY(q) - size * 0.8;
      const x0 = PX(p) + (PX(q) - PX(p)) * ((y0 - PY(p)) / Math.max(1, PY(q) - PY(p)));
      seg(ctx, x0, y0, PX(q), y1, "rgba(31,36,48,0.45)", 1.4);
      const mx = (x0 + PX(q)) / 2, my = (y0 + y1) / 2;
      if (o.yn && w > 300 && path.length <= (o.ynDepth ?? 99)) tag(ctx, o.yn[k], mx + (k === 0 ? -5 : 5), my, MUTED, 11, k === 0 ? "right" : "left", 600);
      walk(c, cp);
    });
    const faded = o.fade?.(n) ?? false;
    if (isLeaf) {
      const s = o.leaf(n), col = n.value >= 0.5 ? C.rich : C.cheap;
      ctx.save(); ctx.font = `700 ${size}px ${SANS}`; const tw = ctx.measureText(s).width; ctx.restore();
      const bw = tw + 10, bh = size + 8;
      ctx.save();
      ctx.globalAlpha = faded ? 0.35 : 1;
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.roundRect(PX(p) - bw / 2, PY(p) - bh / 2, bw, bh, 5); ctx.fill();
      ctx.fillStyle = rgba(col, 0.14); ctx.strokeStyle = rgba(col, 0.8); ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.roundRect(PX(p) - bw / 2, PY(p) - bh / 2, bw, bh, 5); ctx.fill(); ctx.stroke();
      ctx.restore();
      text(ctx, s, PX(p), PY(p) + 0.5, faded ? rgba(col, 0.5) : col, size, "center", 700);
    } else {
      tag(ctx, o.ask(n), PX(p), PY(p), faded ? "rgba(31,36,48,0.4)" : INK, size, "center", 700);
      if (note) tag(ctx, note, PX(p), PY(p) + size + 1, C.gold, size - 0.5, "center", 700);
    }
  };
  walk(t, "");
  return { PX, PY, pos };
}

/** Seconds since `key` last changed: drives a short animation after each step. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/** A labelled value row: name on the left, value on the right. */
export function row(ctx: Ctx, x: number, y: number, w: number, name: string, value: string, color = INK, size = 12.5) {
  tag(ctx, name, x, y, MUTED, size, "left", 600);
  tag(ctx, value, x + w, y, color, size, "right", 800);
}

/** A horizontal bar with a value label, for comparing two learners. */
export function bar(ctx: Ctx, x: number, y: number, w: number, h: number, v: number, vmax: number, color: string, label: string, value: string) {
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, Math.max(0, Math.min(1, v / vmax)) * w, h);
  ctx.restore();
  tag(ctx, label, x, y - 9, color, 12, "left", 700);
  tag(ctx, value, x + w, y - 9, color, 12, "right", 800);
}

/** What a figure shows before it has scrolled into view (its numbers are computed on first sight). */
export function pending(ctx: Ctx, w: number, h: number, msg: string) {
  text(ctx, msg, w / 2, h / 2, MUTED, 13, "center", 600);
}

/** useFig that skips frames before the canvas has a real size (plane maths would go negative). */
export function useTreeFig(draw: (ctx: Ctx, w: number, h: number, t: number, f: FigFrame) => void) {
  return useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 200) return;
    draw(ctx, w, h, t, f);
  });
}

/** A colour blended onto white, opaque: neighbouring cells can overlap without darker seams. */
export function tint(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16), k = Math.max(0, Math.min(1, a));
  const ch = (v: number) => Math.round(255 + (v - 255) * k);
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}
