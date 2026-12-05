"use client";

/** Drawing helpers for the RL essay figures: the 5 × 5 국밥집 floor seen from above, the serving robot, value heat,
 *  policy arrows, Q triangles, and small line charts. */

import { useRef } from "react";
import { INK, MUTED, SANS, clamp, disc, fmt, rgba, seg, tag, text, useFig, type FigFrame } from "./fig-kit";
import type { Ctx } from "./kit";
import { COLS, DC, DOCK, DR, LIVE, PIT, ROWS, START, isWall, rc } from "./rl-essay-math";

export const C = {
  agent: "#c27300",   // the robot, its choices, the policy
  good: "#0f9d6a",    // the customer's table, positive values, the right direction
  bad: "#e0314f",     // the stock pot, negative values
  base: "#2a6fd6",    // baselines, critics, a second method
  env: "#7c3aed",     // the environment, sampled data
  wall: "#8b93a1",
  pen: "#0e7490",    // a freshly mopped, wet cell
};

/* ------------------------------------------------------------------ */
/* The floor                                                           */
/* ------------------------------------------------------------------ */

export type GL = { x: number; y: number; k: number; size: number; cx: (c: number) => number; cy: (r: number) => number; sx: (s: number) => number; sy: (s: number) => number; hit: (px: number, py: number) => number };
/** The 5 × 5 floor fitted into a box, square cells, centred. */
export function gridIn(bx: number, by: number, bw: number, bh: number): GL {
  const k = Math.max(4, Math.min(bw / COLS, bh / ROWS)), size = k * COLS;
  const x = bx + (bw - size) / 2, y = by + (bh - k * ROWS) / 2;
  const cx = (c: number) => x + (c + 0.5) * k, cy = (r: number) => y + (r + 0.5) * k;
  return {
    x, y, k, size, cx, cy,
    sx: (s) => cx(s % COLS), sy: (s) => cy(Math.floor(s / COLS)),
    hit: (px, py) => {
      const c = Math.floor((px - x) / k), r = Math.floor((py - y) / k);
      return c < 0 || c >= COLS || r < 0 || r >= ROWS ? -1 : r * COLS + c;
    },
  };
}

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** The customer's table seen from above, centred at x, y: a square top with two stools and a spoon waiting by the place. */
function table(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.fillStyle = rgba(color, 0.18); ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.4, s * 0.06);
  rr(ctx, x - 0.42 * s, y - 0.3 * s, 0.84 * s, 0.6 * s, 0.08 * s); ctx.fill(); ctx.stroke();
  [-0.24, 0.24].forEach((dx) => { ctx.beginPath(); ctx.arc(x + dx * s, y + 0.46 * s, 0.1 * s, 0, Math.PI * 2); ctx.fillStyle = rgba(color, 0.55); ctx.fill(); });
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.2, s * 0.045); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x + 0.2 * s, y - 0.16 * s); ctx.lineTo(x + 0.2 * s, y + 0.14 * s); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x + 0.2 * s, y - 0.18 * s, 0.05 * s, 0.07 * s, 0, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
  ctx.beginPath(); ctx.arc(x - 0.1 * s, y, 0.14 * s, 0, Math.PI * 2); ctx.strokeStyle = rgba(color, 0.75); ctx.lineWidth = Math.max(1.2, s * 0.04); ctx.stroke();
  ctx.restore();
}

/** The boiling stock pot seen from above, centred at x, y: a round rim with two handles and steam. */
function pot(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.fillStyle = rgba(color, 0.85);
  [-1, 1].forEach((d) => { rr(ctx, x + d * 0.36 * s - 0.07 * s, y + 0.06 * s - 0.05 * s, 0.14 * s, 0.1 * s, 0.03 * s); ctx.fill(); });
  ctx.beginPath(); ctx.arc(x, y + 0.06 * s, 0.3 * s, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.6, s * 0.06); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y + 0.06 * s, 0.2 * s, 0, Math.PI * 2); ctx.fillStyle = rgba(color, 0.32); ctx.fill();
  ctx.strokeStyle = rgba(color, 0.7); ctx.lineWidth = Math.max(1.2, s * 0.035); ctx.lineCap = "round";
  [-0.12, 0, 0.12].forEach((dx) => {
    ctx.beginPath(); ctx.moveTo(x + dx * s, y - 0.06 * s);
    ctx.bezierCurveTo(x + (dx - 0.06) * s, y - 0.16 * s, x + (dx + 0.06) * s, y - 0.22 * s, x + dx * s, y - 0.34 * s);
    ctx.stroke();
  });
  ctx.restore();
}

export type FloorOpts = { names?: { dock: string; pit: string; start: string; pen?: string }; pen?: number | null; heat?: number[] | null; heatMax?: number; nums?: boolean; numD?: number; dim?: number; skipStart?: boolean };

/** Diverging fill for a value: green above 0, red below. */
export const heatColor = (v: number, max = 1, a = 0.55) => (v >= 0 ? rgba(C.good, a * clamp(v / max, 0, 1)) : rgba(C.bad, a * clamp(-v / max, 0, 1)));

/** Floor cells, the other tables, the customer's table, the stock pot, the start, an optional wet cell; optional value heat with numbers. */
export function drawFloor(ctx: Ctx, G: GL, o: FloorOpts = {}) {
  const k = G.k, pad = Math.max(1, k * 0.03);
  for (let s = 0; s < ROWS * COLS; s++) {
    const [r, c] = rc(s), x = G.x + c * k + pad, y = G.y + r * k + pad, w = k - 2 * pad;
    if (isWall(s)) {
      ctx.save();
      rr(ctx, x, y, w, w, Math.min(8, k * 0.12));
      ctx.fillStyle = "rgba(107,114,128,0.32)"; ctx.fill();
      ctx.clip();
      ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 1.2;
      for (let d = -w; d < w * 2; d += Math.max(6, k * 0.14)) { ctx.beginPath(); ctx.moveTo(x + d, y); ctx.lineTo(x + d - w, y + w); ctx.stroke(); }
      ctx.restore();
      continue;
    }
    ctx.save();
    rr(ctx, x, y, w, w, Math.min(8, k * 0.12));
    ctx.fillStyle = s === DOCK ? "rgba(15,157,106,0.13)" : s === PIT ? "rgba(224,49,79,0.12)" : "rgba(15,23,42,0.035)";
    ctx.fill();
    if (o.heat && !(s === DOCK || s === PIT)) { ctx.fillStyle = heatColor(o.heat[s], o.heatMax ?? 1); ctx.fill(); }
    if (s === o.pen) { ctx.fillStyle = "rgba(14,116,144,0.16)"; ctx.fill(); }
    ctx.strokeStyle = s === DOCK ? rgba(C.good, 0.7) : s === PIT ? rgba(C.bad, 0.6) : "rgba(15,23,42,0.1)";
    ctx.lineWidth = s === DOCK || s === PIT ? 1.6 : 1;
    ctx.stroke();
    ctx.restore();
    const mx = G.cx(c), my = G.cy(r);
    if (s === DOCK) table(ctx, mx, my - k * 0.06, k * 0.62, rgba(C.good, o.dim ?? 0.9));
    if (s === PIT) pot(ctx, mx, my - k * 0.08, k * 0.62, C.bad);
    if (s === o.pen) {
      // a puddle and two drops
      ctx.save(); ctx.fillStyle = rgba(C.pen, 0.3); ctx.strokeStyle = rgba(C.pen, 0.8); ctx.lineWidth = Math.max(1.2, k * 0.025);
      ctx.beginPath(); ctx.ellipse(mx - k * 0.04, my + k * 0.2, k * 0.24, k * 0.08, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      [[0.22, 0.04], [0.3, 0.16]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(mx + k * dx, my + k * dy, k * 0.03, 0, Math.PI * 2); ctx.fillStyle = rgba(C.pen, 0.8); ctx.fill(); });
      ctx.restore();
    }
    if (o.heat && o.nums && !(s === DOCK || s === PIT)) {
      const v = o.heat[s];
      text(ctx, Math.abs(v) < 1e-12 ? "0" : fmt(v, o.numD ?? 2), mx, my + (s === o.pen ? -k * 0.1 : 0), Math.abs(v) < 1e-12 ? MUTED : INK, clamp(k * 0.19, 10.5, 14), "center", 700);
    }
  }
  if (o.names) {
    const fs = k < 60 ? 11 : 12;
    if (!o.heat || !o.nums) tag(ctx, o.names.dock, G.cx(4), G.cy(2) + k * 0.36, C.good, fs, "center", 700);
    // small floors: "육수 솥" would spill into the next cell, so keep its last word
    tag(ctx, k < 60 ? o.names.pit.split(" ").pop() ?? o.names.pit : o.names.pit, G.cx(3), G.cy(2) + k * 0.36, C.bad, fs, "center", 700);
    if (!o.skipStart) tag(ctx, o.names.start, G.cx(0), G.cy(2) - k * 0.36, MUTED, fs, "center", 700);
    if (o.pen != null && o.names.pen) { const [pr, pc] = rc(o.pen); tag(ctx, o.names.pen, G.cx(pc), G.cy(pr) - k * 0.34, C.pen, fs, "center", 700); }
  }
}

/** Values written in the cells with a halo, at a vertical offset (fraction of a cell), so routes and arrows can pass through the centres. */
export function cellNums(ctx: Ctx, G: GL, V: number[], d = 2, yFrac = 0.28, size?: number, skip: number[] = []) {
  for (const s of LIVE) {
    if (skip.includes(s)) continue;
    const v = V[s];
    tag(ctx, Math.abs(v) < 1e-12 ? "0" : fmt(v, d), G.sx(s), G.sy(s) + G.k * yFrac, Math.abs(v) < 1e-12 ? MUTED : INK, size ?? clamp(G.k * 0.17, 10.5, 13), "center", 700);
  }
}

/** The serving robot seen from above: a round body carrying a bowl of 국밥, with a front notch facing `dir` (0 up, 1 right, 2 down, 3 left). */
export function robot(ctx: Ctx, x: number, y: number, k: number, dir = 1, alpha = 1, color = C.agent) {
  const r = k * 0.27;
  ctx.save();
  ctx.globalAlpha *= alpha;
  disc(ctx, x, y + 1.5, r, "rgba(15,23,42,0.12)", null);
  disc(ctx, x, y, r, "#ffffff", color, Math.max(2, k * 0.045));
  // the bowl on its tray: a white rim and red broth
  disc(ctx, x, y, r * 0.5, "#ffffff", rgba(color, 0.9), Math.max(1.2, k * 0.025));
  disc(ctx, x, y, r * 0.34, "rgba(194,65,12,0.82)", null);
  const a = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][dir];
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, k * 0.05); ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(x, y, r * 0.78, a - 0.6, a + 0.6); ctx.stroke();
  ctx.restore();
}

/** Arrow in pixels with a head sized to the line. */
export function arrowPx(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lw = 2.4, head?: number) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return;
  const h = head ?? Math.min(len * 0.6, Math.max(7, lw * 3.2)), a = Math.atan2(y2 - y1, x2 - x1);
  seg(ctx, x1, y1, x2 - Math.cos(a) * h * 0.8, y2 - Math.sin(a) * h * 0.8, color, lw, undefined, "round");
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - h * Math.cos(a - 0.42), y2 - h * Math.sin(a - 0.42));
  ctx.lineTo(x2 - h * Math.cos(a + 0.42), y2 - h * Math.sin(a + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Four arrows per live cell, length and weight by the probability of each move. */
export function policyArrows(ctx: Ctx, G: GL, pi: number[][], color = C.agent, cells: number[] = LIVE, minP = 0.04) {
  for (const s of cells) {
    const x = G.sx(s), y = G.sy(s);
    for (let a = 0; a < 4; a++) {
      const p = pi[s][a];
      if (p < minP) continue;
      const L = G.k * (0.1 + 0.32 * p);
      arrowPx(ctx, x, y, x + DC[a] * L, y + DR[a] * L, rgba(color, 0.25 + 0.75 * p), 1 + 2.6 * p, Math.max(5, G.k * (0.06 + 0.08 * p)));
    }
  }
}
/** One arrow per live cell for a deterministic policy. */
export function greedyArrows(ctx: Ctx, G: GL, pol: number[], color = C.agent, alpha = 0.75, yFrac = 0, scale = 1) {
  for (const s of LIVE) {
    const a = pol[s];
    if (a < 0) continue;
    const x = G.sx(s), y = G.sy(s) + G.k * yFrac, L = G.k * 0.3 * scale;
    arrowPx(ctx, x - DC[a] * L * 0.45, y - DR[a] * L * 0.45, x + DC[a] * L, y + DR[a] * L, rgba(color, alpha), Math.max(1.6, G.k * 0.035), Math.max(6, G.k * 0.11));
  }
}
/** Each cell split into four triangles (up, right, down, left), filled by Q. */
export function qTriangles(ctx: Ctx, G: GL, Q: number[][], nums = false, max = 1, hi?: { s: number; a: number }) {
  for (const s of LIVE) {
    const [r, c] = rc(s), x0 = G.x + c * G.k, y0 = G.y + r * G.k, k = G.k, mx = x0 + k / 2, my = y0 + k / 2;
    const corners = [[x0, y0], [x0 + k, y0], [x0 + k, y0 + k], [x0, y0 + k]];
    for (let a = 0; a < 4; a++) {
      const p1 = corners[a], p2 = corners[(a + 1) % 4];
      ctx.save();
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.closePath();
      ctx.fillStyle = heatColor(Q[s][a], max, 0.62); ctx.fill();
      const on = hi && hi.s === s && hi.a === a;
      ctx.strokeStyle = on ? C.agent : "rgba(15,23,42,0.1)"; ctx.lineWidth = on ? 2.4 : 0.8; ctx.stroke();
      ctx.restore();
      if (nums && Math.abs(Q[s][a]) > 1e-9) {
        const tx = mx + DC[a] * k * 0.3, ty = my + DR[a] * k * 0.3;
        text(ctx, fmt(Q[s][a], 2), tx, ty, INK, clamp(k * 0.13, 9.5, 11.5), "center", 600);
      }
    }
  }
}
/** A route through cell centres. */
export function route(ctx: Ctx, G: GL, path: number[], color: string, lw = 3, dash?: number[], alpha = 1) {
  if (path.length < 2) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.lineCap = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  path.forEach((s, i) => (i ? ctx.lineTo(G.sx(s), G.sy(s)) : ctx.moveTo(G.sx(s), G.sy(s))));
  ctx.stroke();
  ctx.restore();
}
export const startXY = (G: GL) => [G.sx(START), G.sy(START)];

/* ------------------------------------------------------------------ */
/* Charts                                                              */
/* ------------------------------------------------------------------ */

export type Chart = { x: number; y: number; w: number; h: number; X: (u: number) => number; Y: (v: number) => number; U: (px: number) => number };
/** A plain chart box: faint frame, horizontal grid lines at yTicks, labels. xLog draws a log10 axis. */
export function chart(ctx: Ctx, x: number, y: number, w: number, h: number, xr: [number, number], yr: [number, number],
  o: { yTicks?: number[]; xTicks?: number[]; xLog?: boolean; xFmt?: (v: number) => string; yFmt?: (v: number) => string; xLabel?: string; yLabel?: string; size?: number } = {}): Chart {
  const lx = (u: number) => (o.xLog ? Math.log10(Math.max(u, 1e-12)) : u);
  const x0 = lx(xr[0]), x1 = lx(xr[1]);
  const X = (u: number) => x + ((lx(u) - x0) / (x1 - x0)) * w;
  const Y = (v: number) => y + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
  const U = (px: number) => { const t = x0 + ((px - x) / w) * (x1 - x0); return o.xLog ? Math.pow(10, t) : t; };
  const fs = o.size ?? 11.5;
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.025)"; ctx.fillRect(x, y, w, h);
  ctx.restore();
  for (const v of o.yTicks ?? []) {
    seg(ctx, x, Y(v), x + w, Y(v), Math.abs(v) < 1e-9 ? "rgba(15,23,42,0.3)" : "rgba(15,23,42,0.08)", 1);
    tag(ctx, o.yFmt ? o.yFmt(v) : fmt(v, 1), x - 6, Y(v), MUTED, fs, "right", 600);
  }
  for (const u of o.xTicks ?? []) {
    seg(ctx, X(u), y + h, X(u), y + h + 4, "rgba(15,23,42,0.3)", 1);
    tag(ctx, o.xFmt ? o.xFmt(u) : String(u), X(u), y + h + 14, MUTED, fs, "center", 600);
  }
  seg(ctx, x, y + h, x + w, y + h, "rgba(15,23,42,0.3)", 1);
  if (o.xLabel) tag(ctx, o.xLabel, x + w, y + h + 30, MUTED, fs, "right", 600);
  if (o.yLabel) tag(ctx, o.yLabel, x, y - 12, MUTED, fs, "left", 600);
  return { x, y, w, h, X, Y, U };
}
/** A polyline through (xs[i], ys[i]) in a chart. */
export function plot(ctx: Ctx, Ch: Chart, xs: number[], ys: number[], color: string, lw = 2, dash?: number[], upto = Infinity) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.lineCap = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < xs.length && i <= upto; i++) {
    const px = Ch.X(xs[i]), py = Ch.Y(ys[i]);
    if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Small things                                                        */
/* ------------------------------------------------------------------ */

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string | null, stroke: string | null, lw = 1.3, r = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}
/** Haloed text wrapped at spaces to a width; returns the y below the last line. */
export function wrapTag(ctx: Ctx, s: string, x: number, y: number, maxW: number, color: string, size = 12.5, lh = 18, weight = 600, align: CanvasTextAlign = "left") {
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
/** Signed number with a real minus sign and a plus for positives. */
export const sg = (v: number, d = 2) => (Math.abs(v) < 0.5 * 10 ** -d ? (0).toFixed(d) : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(d)}`);

/** useFig that skips frames while the canvas has no real size yet. */
export function useRlFig(draw: (ctx: Ctx, w: number, h: number, t: number, f: FigFrame) => void) {
  return useFig((ctx, w, h, t, f) => {
    if (w < 160 || h < 160) return;
    draw(ctx, w, h, t, f);
  });
}
/** Animation clock that restarts whenever `key` changes. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}
/** A play head kept in a ref: set want/from in a click handler, read the fractional position each frame with tick(). */
export type Clock = { on: boolean; t0: number; s0: number; want: boolean; from: number };
export const newClock = (): Clock => ({ on: false, t0: 0, s0: 0, want: false, from: 0 });
export function tick(c: Clock, t: number, rate: number, end: number, rest: number): { s: number; ended: boolean } {
  if (c.want && !c.on) { c.on = true; c.t0 = t; c.s0 = c.from; }
  if (!c.want && c.on) c.on = false;
  if (!c.on) return { s: rest, ended: false };
  const s = c.s0 + (t - c.t0) * rate;
  if (s >= end) { c.on = false; c.want = false; return { s: end, ended: true }; }
  return { s, ended: false };
}
