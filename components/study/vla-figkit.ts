"use client";

/** Drawing helpers for the VLA essay figures: the tabletop seen from above, its objects, the gripper, paths, and a play clock. */

import { useRef } from "react";
import { INK, MUTED, SANS, disc, rgba, seg, tag, useFig, type FigFrame } from "./fig-kit";
import type { Ctx } from "./kit";
import { BOWL_R, CLEAR, LEFT, POT, RIGHT, TABLE, TRAY, TRAY_H, TRAY_W, type P } from "./vla-math";

export const C = {
  out: "#c27300",      // what the model outputs
  gt: "#0f9d6a",       // the demonstrator's answer
  bad: "#e0314f",      // touching the 뚝배기, an error
  cam: "#7c3aed",      // a picture the model reads
  left: "#d9304b",     // the empty bowl the instruction names
  right: "#2f62d0",    // the other empty bowl
  pot: "#3b302b",
};

/** The table fitted into a box (cm to px), y up as on the page of a notebook seen from above. */
export type TL = { x: number; y: number; w: number; h: number; k: number; X: (u: number) => number; Y: (v: number) => number; U: (px: number) => number; V: (py: number) => number };
export function tableIn(bx: number, by: number, bw: number, bh: number, view: [number, number, number, number] = [0, TABLE.w, 0, TABLE.h]): TL {
  const [u0, u1, v0, v1] = view;
  const k = Math.max(0.05, Math.min(bw / (u1 - u0), bh / (v1 - v0))), w = (u1 - u0) * k, h = (v1 - v0) * k;
  const x = bx + (bw - w) / 2, y = by + (bh - h) / 2;
  return { x, y, w, h, k, X: (u) => x + (u - u0) * k, Y: (v) => y + h - (v - v0) * k, U: (px) => (px - x) / k + u0, V: (py) => (y + h - py) / k + v0 };
}

export type Names = { pot: string; tray: string; left: string; right: string };
export type TableOpts = { left?: P | null; right?: P | null; clear?: number; names?: Names; leftAlpha?: number; tray?: boolean };

/** An empty bowl seen from above: a pale inside, a coloured rim, the ring of the foot. */
export function bowlAt(ctx: Ctx, L: TL, p: P, color: string, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  disc(ctx, L.X(p[0]), L.Y(p[1]), BOWL_R * L.k, "#f5f6f8", color, 2.2);
  disc(ctx, L.X(p[0]), L.Y(p[1]), BOWL_R * L.k * 0.55, null, "rgba(15,23,42,0.16)", 1);
  ctx.restore();
}

/** Scallion slices floating on the soup, as offsets in units of the pot's radius (hand-placed). */
const SCALLION: [number, number][] = [[-0.35, 0.3], [0.1, 0.45], [0.38, 0.12], [-0.1, -0.05], [0.25, -0.35], [-0.42, -0.25], [0.05, -0.55]];

/** The tabletop, the tray, the hot 뚝배기 (with its no-touch ring when `clear` > 0) and the two empty bowls. */
export function drawTable(ctx: Ctx, L: TL, o: TableOpts = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(L.x - 1, L.y - 1, L.w + 2, L.h + 2);
  ctx.clip();
  ctx.fillStyle = "rgba(194,115,0,0.045)";
  ctx.strokeStyle = "rgba(15,23,42,0.18)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(L.X(0), L.Y(TABLE.h), TABLE.w * L.k, TABLE.h * L.k, 10);
  ctx.fill();
  ctx.stroke();
  // the tray for cleared dishes
  if (o.tray !== false) {
    ctx.fillStyle = "rgba(176,128,72,0.16)";
    ctx.strokeStyle = "rgba(122,84,40,0.45)";
    ctx.beginPath();
    ctx.roundRect(L.X(TRAY[0] - TRAY_W / 2), L.Y(TRAY[1] + TRAY_H / 2), TRAY_W * L.k, TRAY_H * L.k, 3 * L.k);
    ctx.fill();
    ctx.stroke();
  }
  // the 뚝배기: dark clay rim, pale soup, a few scallions
  if (o.clear) disc(ctx, L.X(POT.x), L.Y(POT.y), CLEAR * L.k, rgba(C.bad, 0.04 * o.clear), rgba(C.bad, 0.4 * o.clear), 1.1);
  disc(ctx, L.X(POT.x), L.Y(POT.y), POT.r * L.k, C.pot, null);
  disc(ctx, L.X(POT.x), L.Y(POT.y), POT.r * L.k * 0.8, "#efe5d2", null);
  SCALLION.forEach(([u, v]) => disc(ctx, L.X(POT.x + u * POT.r), L.Y(POT.y + v * POT.r), Math.max(1.4, 0.45 * L.k), "#5aa34a", null));
  const left = o.left === undefined ? LEFT : o.left, right = o.right === undefined ? RIGHT : o.right;
  if (right) bowlAt(ctx, L, right, C.right);
  if (left) bowlAt(ctx, L, left, C.left, o.leftAlpha ?? 1);
  ctx.restore();
  if (!o.names) return;
  const fs = L.w < 330 ? 11 : 12;
  tag(ctx, o.names.pot, L.X(POT.x), L.Y(POT.y), "#5b4a3f", fs, "center", 700);
  tag(ctx, o.names.tray, L.X(TRAY[0] + TRAY_W / 2) + 6, L.Y(TRAY[1]), MUTED, fs, "left", 600);
  if (left && o.names.left) tag(ctx, o.names.left, L.X(left[0] - BOWL_R), L.Y(left[1]) + BOWL_R * L.k + 11, C.left, fs, "left", 700);
  if (right && o.names.right) tag(ctx, o.names.right, L.X(right[0]) - BOWL_R * L.k - 6, L.Y(right[1]), C.right, fs, "right", 700);
}

/** The two-finger gripper seen from above: fingers apart when open (g = 0), together when closed. */
export function gripper(ctx: Ctx, L: TL, p: P, g: number, color = INK, alpha = 1) {
  const x = L.X(p[0]), y = L.Y(p[1]), s = Math.max(L.k, 5.2);
  const gap = (1.0 + 1.6 * (1 - g)) * s, fl = 2.4 * s, fw = Math.max(2.2, 0.7 * s);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.fillRect(x - gap - fw, y - fl / 2, fw, fl);
  ctx.fillRect(x + gap, y - fl / 2, fw, fl);
  ctx.fillRect(x - gap - fw, y - fl / 2 - fw, 2 * (gap + fw), fw);
  ctx.beginPath();
  ctx.arc(x, y, Math.max(1.8, 0.35 * s), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A path of positions in cm, with an optional dot at every point. */
export function path(ctx: Ctx, L: TL, pts: P[], color: string, lw = 2, dash?: number[], dots = 0) {
  if (pts.length > 1) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(L.X(q[0]), L.Y(q[1])) : ctx.moveTo(L.X(q[0]), L.Y(q[1]))));
    ctx.stroke();
    ctx.restore();
  }
  if (dots) pts.forEach((q) => disc(ctx, L.X(q[0]), L.Y(q[1]), dots, color, null));
}

export function xMark(ctx: Ctx, x: number, y: number, s = 6, color = C.bad) {
  seg(ctx, x - s, y - s, x + s, y + s, color, 2.6, undefined, "round");
  seg(ctx, x - s, y + s, x + s, y - s, color, 2.6, undefined, "round");
}

/** A point along a polyline at a fractional index. */
export function along(pts: P[], s: number): P {
  const i = Math.max(0, Math.min(pts.length - 1, Math.floor(s))), j = Math.min(pts.length - 1, i + 1), f = Math.max(0, Math.min(1, s - i));
  return [pts[i][0] + (pts[j][0] - pts[i][0]) * f, pts[i][1] + (pts[j][1] - pts[i][1]) * f];
}

/** Camera frame around the table: a dashed rectangle that flashes when a new picture is taken. */
export function cameraFrame(ctx: Ctx, L: TL, flash: number, label?: string) {
  ctx.save();
  ctx.strokeStyle = rgba(C.cam, 0.55 + 0.45 * flash);
  ctx.lineWidth = 1.3 + 2 * flash;
  ctx.setLineDash([6, 5]);
  ctx.strokeRect(L.x - 5, L.y - 5, L.w + 10, L.h + 10);
  ctx.restore();
  if (label) tag(ctx, label, L.x - 2, L.y - 15, C.cam, 12, "left", 700);
}

/** Animation clock that restarts whenever `key` changes. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/** A play head kept in a plain useRef: set want/from in a click handler, read the fractional step each frame with tick(). */
export type Clock = { on: boolean; t0: number; s0: number; want: boolean; from: number };
export const newClock = (): Clock => ({ on: false, t0: 0, s0: 0, want: false, from: 0 });
/** Advance a clock inside draw(). Returns the fractional step and whether it just reached the end. */
export function tick(c: Clock, t: number, rate: number, end: number, rest: number): { s: number; ended: boolean } {
  if (c.want && !c.on) { c.on = true; c.t0 = t; c.s0 = c.from; }
  if (!c.want && c.on) c.on = false;
  if (!c.on) return { s: rest, ended: false };
  const s = c.s0 + (t - c.t0) * rate;
  if (s >= end) { c.on = false; c.want = false; return { s: end, ended: true }; }
  return { s, ended: false };
}

/** Arrow in pixel coordinates with a head sized to the line. */
export function arrowPx(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lw = 2.4) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return;
  const head = Math.min(len * 0.6, Math.max(8, lw * 3.4)), a = Math.atan2(y2 - y1, x2 - x1);
  seg(ctx, x1, y1, x2 - Math.cos(a) * head * 0.8, y2 - Math.sin(a) * head * 0.8, color, lw, undefined, "round");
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

/** A rounded box. */
export function box(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string | null, stroke: string | null, lw = 1.3, r = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}

/** useFig that skips frames while the canvas has no real size yet (a 1 px canvas would give negative radii). */
export function useTableFig(draw: (ctx: Ctx, w: number, h: number, t: number, f: FigFrame) => void) {
  return useFig((ctx, w, h, t, f) => {
    if (w < 160 || h < 160) return;
    draw(ctx, w, h, t, f);
  });
}
