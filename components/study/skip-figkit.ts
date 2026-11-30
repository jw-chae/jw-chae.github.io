"use client";

/** Small helpers shared by the skip essay figures: expert colours, the router's map as polygons, number formats. */

import { rgba, tag, text, textWidth, type Bounds, type Plane } from "./fig-kit";
import type { Ctx } from "./kit";
import type { Vec } from "./skip-math";

/** One colour per expert, kept across every MoE figure. */
export const EXP = ["#7c3aed", "#0e7fc7", "#0f9d6a", "#9a6b3f"];
export const TOKEN = "#c27300";   // the token, and whatever the reader drags
export const RED = "#e0314f";     // dropped tokens, reuse error
export const BLUE = "#2a6fd6";
export const GREY = "#9aa1ad";
export const A_COL = "#2a6fd6";   // cluster A
export const B_COL = "#7c3aed";   // cluster B

/** Up to d decimals with trailing zeros dropped and a real minus sign. */
export const num = (v: number, d = 2) => {
  if (!Number.isFinite(v)) return v > 0 ? "∞" : "−∞";
  const s = v.toFixed(d), t = s.includes(".") ? s.replace(/\.?0+$/, "") : s;
  return t === "-0" ? "0" : t.replace("-", "−");
};
export const vfmt = (a: Vec, d = 2) => `[${a.map((v) => num(v, d)).join(", ")}]`;
export const pct1 = (v: number) => `${(100 * v).toFixed(1)}%`;

/** Keep the part of a convex polygon where a·p + c ≥ 0. */
function halfClip(poly: Vec[], a: Vec, c: number): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const fp = a[0] * p[0] + a[1] * p[1] + c, fq = a[0] * q[0] + a[1] * q[1] + c;
    if (fp >= 0) out.push(p);
    if ((fp >= 0) !== (fq >= 0)) { const s = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]); }
  }
  return out;
}

export type Region = { e: number; poly: Vec[] };
/** Where in the plane each visible expert has the highest score rows[e]·x + bias[e]: one convex polygon per expert. */
export function regions(rows: Vec[], bias: number[], visible: number[], b: Bounds): Region[] {
  const rect: Vec[] = [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]];
  return visible
    .map((i) => {
      let poly = rect;
      for (const j of visible) if (j !== i) poly = halfClip(poly, [rows[i][0] - rows[j][0], rows[i][1] - rows[j][1]], bias[i] - bias[j]);
      return { e: i, poly };
    })
    .filter((r) => r.poly.length >= 3);
}

export function drawRegions(ctx: Ctx, P: Plane, regs: Region[], alpha = 0.11) {
  regs.forEach(({ e, poly }) => {
    ctx.save();
    ctx.beginPath();
    poly.forEach((p, k) => (k ? ctx.lineTo(P.X(p[0]), P.Y(p[1])) : ctx.moveTo(P.X(p[0]), P.Y(p[1]))));
    ctx.closePath();
    ctx.fillStyle = rgba(EXP[e], alpha);
    ctx.fill();
    ctx.strokeStyle = rgba(EXP[e], 0.35);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  });
}

export function diamond(ctx: Ctx, x: number, y: number, r: number, fill: string | null, stroke: string | null = null, lw = 1.6) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}

export function polyline(ctx: Ctx, pts: [number, number][], color: string, lw = 2, dash?: number[]) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string | null, stroke: string | null = "rgba(15,23,42,0.18)", lw = 1, r = 6) {
  if (w <= 0 || h <= 0) return;
  r = Math.max(0, Math.min(r, w / 2, h / 2));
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

/** Move a value toward a target at a rate per second (jumps under reduced motion). */
export const approach = (v: number, target: number, dt: number, reduce: boolean, rate = 7) => (reduce ? target : v + (target - v) * Math.min(1, dt * rate));


/** A bar split into shares. Labels sit inside when they fit, otherwise under the bar, kept inside the bar's span. */
export function splitBar(ctx: Ctx, x: number, y: number, w: number, h: number, shares: number[], colors: string[], names: string[]) {
  let cx = x;
  shares.forEach((s, i) => {
    const sw = w * s, label = `${names[i]} ${Math.round(s * 100)}%`;
    ctx.save();
    ctx.fillStyle = colors[i];
    ctx.fillRect(cx, y, Math.max(0, sw - 1.5), h);
    ctx.restore();
    if (textWidth(ctx, label, 12.5, 700) + 12 < sw) text(ctx, label, cx + sw / 2, y + h / 2, "#ffffff", 12.5, "center", 700);
    else {
      const right = cx + sw / 2 > x + w / 2;
      tag(ctx, label, right ? Math.min(x + w, cx + sw) : Math.max(x, cx), y + h + 11, colors[i], 11.5, right ? "right" : "left", 700);
    }
    cx += sw;
  });
}
