"use client";

/** Small drawing helpers shared by the re-parameterization essay figures: number grids, the padded image, vertical value drags. */

import { useRef } from "react";
import { COL, INK, MUTED, rgba, tag, text } from "./fig-kit";
import type { Ctx } from "./kit";
import type { Grid } from "./rep-math";

export const C3 = COL.b;             // the 3×3 branch, and anything conv-shaped
export const C1 = COL.word[1];       // the 1×1 branch
export const CID = "#7a828f";        // the identity branch
export const AMB = COL.q;            // what the reader moves, and the merged result
export const OK = COL.win;
export const BAD = COL.neg;
export const LINE = "rgba(15,23,42,0.16)";

/** Up to `d` decimals, trailing zeros dropped, real minus sign, no negative zero. */
export const num = (v: number, d = 2) => {
  const s = v.toFixed(d).replace(/\.?0+$/, "");
  return s === "-0" || s === "" ? "0" : s.replace("-", "−");
};

export type GridOpt = {
  fill?: (r: number, c: number) => string | null;
  label?: (r: number, c: number) => string;
  color?: (r: number, c: number) => string;
  size?: number;
  frame?: string;
  lw?: number;
  alpha?: (r: number, c: number) => number;
};

/** A small matrix as square cells with a number in each. */
export function grid(ctx: Ctx, m: Grid, x: number, y: number, cell: number, o: GridOpt = {}) {
  m.forEach((row, r) => row.forEach((v, c) => {
    const a = o.alpha?.(r, c) ?? 1;
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.fillStyle = o.fill?.(r, c) ?? "#ffffff";
    ctx.fillRect(x + c * cell, y + r * cell, cell, cell);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + c * cell + 0.5, y + r * cell + 0.5, cell - 1, cell - 1);
    const s = o.label ? o.label(r, c) : num(v);
    const size = o.size ?? Math.max(11, Math.min(15, Math.floor(cell * (s.length <= 2 ? 0.46 : 0.36))));
    text(ctx, s, x + c * cell + cell / 2, y + r * cell + cell / 2 + 0.5, o.color?.(r, c) ?? INK, size, "center", 700);
    ctx.restore();
  }));
  box(ctx, x, y, m[0].length * cell, m.length * cell, o.frame ?? "rgba(31,36,48,0.55)", o.lw ?? 1.4);
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, lw = 1.5, dash?: number[]) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  if (dash) ctx.setLineDash(dash);
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.restore();
}

export function fillBox(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/** The 5×5 image with a ring of zero padding (faint) around it. Cell (r, c) of the image sits at x + (c + 1)·cell. */
export function paddedImage(ctx: Ctx, img: Grid, x: number, y: number, cell: number, hi?: (r: number, c: number) => string | null) {
  for (let r = -1; r <= 5; r++) for (let c = -1; c <= 5; c++) {
    const inside = r >= 0 && c >= 0 && r < 5 && c < 5, px = x + (c + 1) * cell, py = y + (r + 1) * cell;
    fillBox(ctx, px, py, cell, cell, inside ? hi?.(r, c) ?? "#ffffff" : "rgba(15,23,42,0.05)");
    ctx.save();
    ctx.strokeStyle = inside ? LINE : "rgba(15,23,42,0.08)";
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
    ctx.restore();
    text(ctx, inside ? num(img[r][c]) : "0", px + cell / 2, py + cell / 2 + 0.5, inside ? INK : "rgba(107,114,128,0.6)", inside ? Math.min(15, Math.max(11, cell * 0.42)) : 11, "center", inside ? 700 : 500);
  }
  box(ctx, x + cell, y + cell, 5 * cell, 5 * cell, "rgba(31,36,48,0.6)", 1.3);
}

/** Small caption above something, left-aligned. */
export const cap = (ctx: Ctx, s: string, x: number, y: number, color = MUTED, size = 12.5, align: CanvasTextAlign = "left") => tag(ctx, s, x, y, color, size, align, 650);

/** Light tint for a kernel value: blue positive, red negative. */
export const signTint = (v: number) => (Math.abs(v) < 1e-9 ? "#ffffff" : v > 0 ? rgba(C3, Math.min(0.32, 0.08 + Math.abs(v) * 0.07)) : rgba(BAD, Math.min(0.3, 0.08 + Math.abs(v) * 0.07)));

/** Dragging a cell up or down changes its value by one step per `px` pixels. Reset on every pointer down. */
export function useVDrag() {
  const s = useRef<{ id: string; py0: number; v0: number } | null>(null);
  return {
    reset: () => { s.current = null; },
    value: (id: string, py: number, cur: number, px = 18) => {
      if (!s.current || s.current.id !== id) s.current = { id, py0: py, v0: cur };
      return s.current.v0 + Math.round((s.current.py0 - py) / px);
    },
  };
}

/** Two small triangles above and below a cell: "drag me up or down". They breathe until the reader touches the figure. */
export function updown(ctx: Ctx, x: number, y: number, cell: number, color: string, t: number, breathe: boolean) {
  const s = breathe ? 0.5 + 0.5 * Math.sin(t * 3.6) : 0, off = 2 + 2 * s - cell * 0.5 + 6, a = 4.5;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - cell / 2 - off - a); ctx.lineTo(x - a, y - cell / 2 - off); ctx.lineTo(x + a, y - cell / 2 - off); ctx.closePath();
  ctx.moveTo(x, y + cell / 2 + off + a); ctx.lineTo(x - a, y + cell / 2 + off); ctx.lineTo(x + a, y + cell / 2 + off); ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Moves a value toward a target a little each frame; returns the eased value. */
export function useGlide(init: number) {
  const g = useRef({ v: init, last: -1 });
  return (target: number, t: number, speed = 6, jump = false) => {
    const G = g.current, dt = G.last < 0 ? 0 : Math.min(0.1, t - G.last);
    G.last = t;
    G.v = jump ? target : G.v + (target - G.v) * Math.min(1, dt * speed);
    if (Math.abs(G.v - target) < 1e-3) G.v = target;
    return G.v;
  };
}
