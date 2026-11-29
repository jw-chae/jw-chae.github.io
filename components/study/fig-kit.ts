"use client";

/** Helpers for the full-width essay figures: a 2-number plane with arrows, legible labels, and dragging. */

import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { useCanvas } from "@/components/anomaly/lib";
import type { Ctx } from "./kit";

export const SANS = '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", Arial, sans-serif';
export const INK = "#1f2430";
export const MUTED = "#6b7280";
export const FAINT = "rgba(15,23,42,0.07)";

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const ease = (v: number) => { const x = clamp(v, 0, 1); return x * x * (3 - 2 * x); };
export const span = (p: number, a: number, b: number) => ease((p - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const pct = (v: number) => (v > 0 && v < 0.01 ? `${(v * 100).toFixed(1)}%` : `${Math.round(v * 100)}%`);
export const fmt = (v: number, d = 2) => { const s = v.toFixed(d); return s.startsWith("-") ? (Number(s) === 0 ? (0).toFixed(d) : `−${s.slice(1)}`) : s; };

/** Colours shared by the essay figures: one colour per role, kept across figures. */
export const COL = {
  q: "#c27300",          // the query, and whatever the decoder writes
  b: "#2a6fd6",          // a generic second vector
  word: ["#7a828f", "#7c3aed", "#0e7fc7"],   // I, love/verb, cats/dogs
  extra: "#a3a9b4",      // other words
  win: "#0f9d6a",        // the chosen candidate, a correct answer
  pos: "#0f9d6a",
  neg: "#e0314f",
  rnn: "#9a6b3f",
};

export const unit = (v: number[]) => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
export const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Text with a white halo, so it stays readable where it crosses lines. */
export function tag(ctx: Ctx, text: string, x: number, y: number, color: string, size = 13, align: CanvasTextAlign = "left", weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${SANS}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255,255,255,0.94)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function textWidth(ctx: Ctx, text: string, size = 13, weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${SANS}`;
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

export type Bounds = [number, number, number, number];
export type Plane = { X: (u: number) => number; Y: (v: number) => number; U: (px: number) => number; V: (py: number) => number; k: number; b: Bounds };
/** Fit the bounds [xmin, xmax, ymin, ymax] into a box, same scale on both axes, centred. */
export function plane(x: number, y: number, w: number, h: number, b: Bounds): Plane {
  const k = Math.min(w / (b[1] - b[0]), h / (b[3] - b[2]));
  const ox = x + (w - k * (b[1] - b[0])) / 2 - k * b[0], oy = y + (h - k * (b[3] - b[2])) / 2 + k * b[3];
  return { X: (u) => ox + k * u, Y: (v) => oy - k * v, U: (px) => (px - ox) / k, V: (py) => (oy - py) / k, k, b };
}

/** Faint graph paper every `step` units, and the two axes through the origin. */
export function paper(ctx: Ctx, P: Plane, step = 0.5) {
  const [x0, x1, y0, y1] = P.b;
  ctx.save();
  ctx.strokeStyle = FAINT;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let u = Math.ceil(x0 / step) * step; u <= x1 + 1e-9; u += step) { ctx.moveTo(P.X(u), P.Y(y0)); ctx.lineTo(P.X(u), P.Y(y1)); }
  for (let v = Math.ceil(y0 / step) * step; v <= y1 + 1e-9; v += step) { ctx.moveTo(P.X(x0), P.Y(v)); ctx.lineTo(P.X(x1), P.Y(v)); }
  ctx.stroke();
  ctx.strokeStyle = "rgba(15,23,42,0.2)";
  ctx.beginPath();
  ctx.moveTo(P.X(x0), P.Y(0)); ctx.lineTo(P.X(x1), P.Y(0));
  ctx.moveTo(P.X(0), P.Y(y0)); ctx.lineTo(P.X(0), P.Y(y1));
  ctx.stroke();
  ctx.restore();
}

export function seg(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lw = 1, dash?: number[], cap: CanvasLineCap = "butt") {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = cap;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function disc(ctx: Ctx, x: number, y: number, r: number, fill: string | null, stroke: string | null = null, lw = 1.5) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}

/** Arrow between two plane points with a head sized to the line; drawn up to `frac` of its length. */
export function vec(ctx: Ctx, P: Plane, from: number[], to: number[], color: string, lw = 2.5, frac = 1) {
  if (frac <= 0.005) return;
  const x1 = P.X(from[0]), y1 = P.Y(from[1]);
  const x2 = P.X(from[0] + (to[0] - from[0]) * frac), y2 = P.Y(from[1] + (to[1] - from[1]) * frac);
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 1.5) return;
  const head = Math.min(len * 0.55, Math.max(9, lw * 3.4)), a = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - Math.cos(a) * head * 0.82, by = y2 - Math.sin(a) * head * 0.82;
  seg(ctx, x1, y1, bx, by, color, lw, undefined, "round");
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

/** Ring that marks something you can drag; it breathes until the reader has used it. */
export function grip(ctx: Ctx, x: number, y: number, color: string, t: number, breathe: boolean) {
  const s = breathe ? 0.5 + 0.5 * Math.sin(t * 3.6) : 0;
  disc(ctx, x, y, 11 + 3 * s, "rgba(255,255,255,0.55)", color, 1.6 + 0.6 * s);
  if (breathe) disc(ctx, x, y, 17 + 6 * s, null, `rgba(194,115,0,${0.25 * (1 - s)})`, 1.2);
}

/** A 100% bar split into coloured shares with labels inside where they fit. */
export function shareBar(ctx: Ctx, x: number, y: number, w: number, h: number, shares: number[], colors: string[], names: string[], fill = 1, show: (v: number) => string = pct) {
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.06)";
  ctx.fillRect(x, y, w, h);
  let cx = x;
  shares.forEach((s, i) => {
    const sw = w * s * fill;
    ctx.fillStyle = colors[i];
    ctx.fillRect(cx, y, Math.max(0, sw - 1.5), h);
    const full = `${names[i]} ${show(s)}`, short = show(s);
    if (fill > 0.95) {
      if (textWidth(ctx, full, 12.5) + 12 < sw) text(ctx, full, cx + sw / 2, y + h / 2, "#ffffff", 12.5, "center", 700);
      else if (textWidth(ctx, short, 12) + 8 < sw) text(ctx, short, cx + sw / 2, y + h / 2, "#ffffff", 12, "center", 700);
      else tag(ctx, full, Math.max(x, cx + sw / 2 - 4), y + h + 11, colors[i], 11.5, "left", 700);
    }
    cx += sw;
  });
  ctx.restore();
}

/** Plain text (no halo), for text drawn on coloured fills. */
export function text(ctx: Ctx, s: string, x: number, y: number, color: string, size = 13, align: CanvasTextAlign = "left", weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${SANS}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
  ctx.restore();
}

/** Something on the canvas the reader can drag (`move`) or tap (`tap`). Hit area: a circle of radius r, or a w × hh box. */
export type Handle = { id: string; x: number; y: number; r?: number; w?: number; hh?: number; move?: (px: number, py: number) => void; tap?: () => void };
export type DragStore = { list: Handle[] };

/* A figure keeps a useRef<DragStore>; its draw() sets list = [] each frame and pushes the handles it drew. */

function pickHandle(list: Handle[], x: number, y: number) {
  let best: Handle | null = null, bd = Infinity;
  for (const h of list) {
    const d = Math.hypot(x - h.x, y - h.y);
    const hit = h.w ? Math.abs(x - h.x) < h.w / 2 && Math.abs(y - h.y) < (h.hh ?? h.w) / 2 : d < (h.r ?? 26);
    if (hit && d < bd) { best = h; bd = d; }
  }
  return best;
}
const localXY = (c: HTMLCanvasElement, cx: number, cy: number) => {
  const r = c.getBoundingClientRect();
  return [cx - r.left, cy - r.top];
};

/** Pointer props for a canvas with handles. Touch only blocks page scrolling when it lands on a handle. */
export function useDragProps(canvasRef: RefObject<HTMLCanvasElement | null>, store: RefObject<DragStore>, onFirstUse?: () => void) {
  const firstUse = useRef(onFirstUse);
  const active = useRef<string | null>(null);
  useEffect(() => { firstUse.current = onFirstUse; });
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const onTouch = (ev: TouchEvent) => {
      const tt = ev.touches[0];
      if (!tt) return;
      const [x, y] = localXY(c, tt.clientX, tt.clientY);
      if (pickHandle(store.current.list, x, y)) ev.preventDefault();
    };
    c.addEventListener("touchstart", onTouch, { passive: false });
    return () => c.removeEventListener("touchstart", onTouch);
  }, [canvasRef, store]);
  const end = (e: ReactPointerEvent<HTMLCanvasElement>) => { active.current = null; e.currentTarget.style.cursor = ""; };
  return {
    onPointerDown: (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const [x, y] = localXY(e.currentTarget, e.clientX, e.clientY);
      const h = pickHandle(store.current.list, x, y);
      if (!h) return;
      firstUse.current?.();
      if (h.tap) { h.tap(); return; }
      active.current = h.id;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.cursor = "grabbing";
    },
    onPointerMove: (e: ReactPointerEvent<HTMLCanvasElement>) => {
      const [x, y] = localXY(e.currentTarget, e.clientX, e.clientY);
      const list = store.current.list;
      if (active.current === null) { const h = pickHandle(list, x, y); e.currentTarget.style.cursor = h ? (h.tap ? "pointer" : "grab") : ""; return; }
      list.find((h) => h.id === active.current)?.move?.(x, y);
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}

/** Clip drawing to a plane's bounds (call between save and restore). */
export function clipTo(ctx: Ctx, P: Plane) {
  const [x0, x1, y0, y1] = P.b;
  ctx.beginPath();
  ctx.rect(P.X(x0), P.Y(y1), (x1 - x0) * P.k, (y1 - y0) * P.k);
  ctx.clip();
}

/** A dashed line through the origin along `dir`, across the whole plane. */
export function ruler(ctx: Ctx, P: Plane, dir: number[], color: string) {
  const r = 30;
  seg(ctx, P.X(-r * dir[0]), P.Y(-r * dir[1]), P.X(r * dir[0]), P.Y(r * dir[1]), color, 1.2, [5, 5]);
}

/** Name next to an arrow tip, pushed outward from the origin. */
export function tipLabel(ctx: Ctx, P: Plane, v: number[], s: string, color: string, size = 13, push = 15) {
  const u = unit(v), x = P.X(v[0]) + u[0] * push, y = P.Y(v[1]) - u[1] * push;
  tag(ctx, s, x, y, color, size, u[0] > 0.35 ? "left" : u[0] < -0.35 ? "right" : "center", 700);
}

/** A rounded chip with a centred word, e.g. a token. */
export function chip(ctx: Ctx, x: number, y: number, w: number, h: number, s: string, o: { fill?: string; stroke?: string; color?: string; size?: number; lw?: number; dash?: number[] } = {}) {
  const r = Math.min(10, h / 2);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + r, y - h / 2);
  ctx.arcTo(x + w / 2, y - h / 2, x + w / 2, y + h / 2, r);
  ctx.arcTo(x + w / 2, y + h / 2, x - w / 2, y + h / 2, r);
  ctx.arcTo(x - w / 2, y + h / 2, x - w / 2, y - h / 2, r);
  ctx.arcTo(x - w / 2, y - h / 2, x + w / 2, y - h / 2, r);
  ctx.closePath();
  ctx.fillStyle = o.fill ?? "#ffffff";
  ctx.fill();
  if (o.dash) ctx.setLineDash(o.dash);
  ctx.strokeStyle = o.stroke ?? "rgba(15,23,42,0.25)";
  ctx.lineWidth = o.lw ?? 1.4;
  ctx.stroke();
  ctx.restore();
  if (s) text(ctx, s, x, y + 0.5, o.color ?? INK, o.size ?? 15, "center", 700);
}

/** Horizontal bar from x with value v in [0, 1] of width w. */
export function hbar(ctx: Ctx, x: number, y: number, w: number, h: number, v: number, color: string) {
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.06)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, v)) * w, h);
  ctx.restore();
}

export type FigFrame = { add: (h: Handle) => void; fresh: boolean; reduce: boolean };
/** Canvas + handles for an essay figure: draw() gets `add` for handles, `fresh` until the reader first touches it, and reduced motion. */
export function useFig(draw: (ctx: Ctx, w: number, h: number, t: number, f: FigFrame) => void) {
  const store = useRef<DragStore>({ list: [] });
  const used = useRef(false);
  const reduce = useRef<boolean | null>(null);
  const ref = useCanvas((ctx, w, h, t) => {
    if (reduce.current === null) reduce.current = reducedMotion();
    store.current.list = [];
    ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h, t, { add: (hd) => { store.current.list.push(hd); }, fresh: !used.current, reduce: reduce.current });
  });
  const props = useDragProps(ref, store, () => { used.current = true; });
  return { ref, props };
}
