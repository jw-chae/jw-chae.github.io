"use client";

/** Drawing helpers for the linear-algebra essay figures: a turnable RGB cube, arrows in pixels, the cat drawing laid on a plane
 *  and moved by a 2 x 2 matrix, and small offscreen maps that are redrawn only when their key changes. */

import { INK, MUTED, clamp, disc, seg, tag, textWidth, type FigFrame, type Plane } from "./fig-kit";
import type { Ctx } from "./kit";
import type { M, V } from "./la-essay-math";

export const CH_COL = ["#e0314f", "#0f9d6a", "#2a6fd6"];   // red, green and blue channel axes
export const EYE_COL = "#c27300";                          // the tracked eye cell: always ringed in amber
export const TWIN_COL = "#0f9d6a";

export const rgbCss = (v: V, a = 1) => `rgba(${v.map((x) => Math.round(clamp(x, 0, 1) * 255)).join(",")},${a})`;

/* ---- the colour cube ---- */

/** Last pointer position of a drag. Handles only see positions, so a pause of more than 150 ms counts as a new drag. */
export type Anchor = { lx: number; ly: number; lt: number };
export const anchor = (): Anchor => ({ lx: 0, ly: 0, lt: -1e9 });
export function dragDelta(a: Anchor, px: number, py: number): [number, number] | null {
  const now = typeof performance !== "undefined" ? performance.now() : 0;
  const fresh = now - a.lt > 150, d: [number, number] = [px - a.lx, py - a.ly];
  a.lx = px; a.ly = py; a.lt = now;
  return fresh ? null : d;
}

export type View3 = Anchor & { yaw: number; pitch: number };
export const view3 = (yaw = -0.72, pitch = 0.36): View3 => ({ yaw, pitch, ...anchor() });
export type Cam = (v: V) => [number, number, number];

/** Orthographic camera around the cube centre: red to the right, green into the page, blue up, turned by yaw and tilted by pitch. */
export function cam3(view: View3, cx: number, cy: number, s: number, centre: V = [0.5, 0.5, 0.5]): Cam {
  const c = Math.cos(view.yaw), sn = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
  return (v) => {
    const x = v[0] - centre[0], y = v[1] - centre[1], z = v[2] - centre[2];
    const x1 = x * c - y * sn, y1 = x * sn + y * c;
    return [cx + s * x1, cy - s * (z * cp + y1 * sp), y1 * cp - z * sp];
  };
}

/** Cube edges, the three channel axes from black, and their names. */
export function drawCube(ctx: Ctx, C: Cam, names: string[], o: { gray?: boolean; black?: string; white?: string } = {}) {
  const corners: V[] = [];
  for (let i = 0; i < 8; i++) corners.push([i & 1, (i >> 1) & 1, (i >> 2) & 1]);
  for (let i = 0; i < 8; i++) for (let b = 0; b < 3; b++) {
    const j = i | (1 << b);
    if (j === i) continue;
    const p = C(corners[i]), q = C(corners[j]);
    seg(ctx, p[0], p[1], q[0], q[1], "rgba(15,23,42,0.16)", 1);
  }
  if (o.gray) { const p = C([0, 0, 0]), q = C([1, 1, 1]); seg(ctx, p[0], p[1], q[0], q[1], "rgba(15,23,42,0.28)", 1.2, [4, 4]); }
  const o0 = C([0, 0, 0]);
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((e, i) => {
    const p = C(e), q = C(e.map((v) => v * 1.16));
    seg(ctx, o0[0], o0[1], p[0], p[1], CH_COL[i], 2, undefined, "round");
    tag(ctx, names[i], q[0], q[1], CH_COL[i], 12.5, "center", 700);
  });
  disc(ctx, o0[0], o0[1], 4, "#111111");
  if (o.black) { const q = C([-0.1, -0.1, -0.12]); tag(ctx, o.black, q[0], q[1] + 6, "#111111", 11.5, "center", 600); }
  if (o.white) { const w = C([1, 1, 1]); disc(ctx, w[0], w[1], 4, "#ffffff", "rgba(15,23,42,0.5)", 1.2); const q = C([1.06, 1.06, 1.12]); tag(ctx, o.white, q[0], q[1] - 6, "#6b7280", 11.5, "center", 600); }
}

/** A drag anywhere in the box turns the cube. */
export function turnHandle(f: FigFrame, view: View3, x: number, y: number, w: number, h: number, onTurn?: () => void) {
  f.add({
    id: "turn", x: x + w / 2, y: y + h / 2, w, hh: h,
    move: (px, py) => {
      const d = dragDelta(view, px, py);
      if (!d) return;
      onTurn?.();
      view.yaw += d[0] * 0.011;
      view.pitch = clamp(view.pitch + d[1] * 0.009, -0.25, 1.35);
    },
  });
}

/* ---- arrows in pixels ---- */

export function arrowPx(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lw = 2.5, outline?: string) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 1.5) return;
  const head = Math.min(len * 0.55, Math.max(9, lw * 3.4)), a = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - Math.cos(a) * head * 0.82, by = y2 - Math.sin(a) * head * 0.82;
  const tri = () => {
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(a - 0.42), y2 - head * Math.sin(a - 0.42));
    ctx.lineTo(x2 - head * Math.cos(a + 0.42), y2 - head * Math.sin(a + 0.42));
    ctx.closePath();
  };
  if (outline) {
    seg(ctx, x1, y1, bx, by, outline, lw + 2.4, undefined, "round");
    ctx.save(); tri(); ctx.strokeStyle = outline; ctx.lineWidth = 2.4; ctx.lineJoin = "round"; ctx.stroke(); ctx.restore();
  }
  seg(ctx, x1, y1, bx, by, color, lw, undefined, "round");
  ctx.save(); tri(); ctx.fillStyle = color; ctx.fill(); ctx.restore();
}
export const arrow3 = (ctx: Ctx, C: Cam, from: V, to: V, color: string, lw = 2.5, outline?: string) => {
  const p = C(from), q = C(to);
  arrowPx(ctx, p[0], p[1], q[0], q[1], color, lw, outline);
};

/** Colour swatch with a thin frame. */
export function swatchPx(ctx: Ctx, v: V, x: number, y: number, w: number, h: number, stroke = "rgba(15,23,42,0.25)", lw = 1) {
  ctx.save();
  ctx.fillStyle = rgbCss(v); ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeRect(x + lw / 2, y + lw / 2, w - lw, h - lw);
  ctx.restore();
}

/* ---- the cat drawing laid on a plane ---- */

/** Draw the image so that its square [x0, x1] x [y0, y1] (plane units) is moved by the matrix m. A matrix that flattens the
 *  plane is thickened by `thin` plane units across its line, so the flattened picture stays visible as a strip. */
export function catOn(ctx: Ctx, P: Plane, img: HTMLImageElement | null, m: M, box: number[], alpha = 1, thin = 0.02) {
  if (!img) return;
  let mm = m;
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  if (Math.abs(det) < thin * 0.5) {
    const c1 = [m[0][0], m[1][0]], c2 = [m[0][1], m[1][1]];
    const u = Math.hypot(c1[0], c1[1]) > Math.hypot(c2[0], c2[1]) ? c1 : c2, ul = Math.hypot(u[0], u[1]) || 1;
    const n = [-u[1] / ul, u[0] / ul];
    mm = [[m[0][0], m[0][1] + thin * n[0]], [m[1][0], m[1][1] + thin * n[1]]];
  }
  const [x0, x1, y0, y1] = box, iw = img.naturalWidth || 512, ih = img.naturalHeight || 512;
  const sx = (x1 - x0) / iw, sy = (y1 - y0) / ih, k = P.k, ox = P.X(0), oy = P.Y(0);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.transform(k * mm[0][0] * sx, -k * mm[1][0] * sx, -k * mm[0][1] * sy, k * mm[1][1] * sy,
    ox + k * (mm[0][0] * x0 + mm[0][1] * y1), oy - k * (mm[1][0] * x0 + mm[1][1] * y1));
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, 0, 0, iw, ih);
  ctx.restore();
}

/** Grid lines of the plane after the map f, sampled so bent lines stay bent. */
export function gridAfter(ctx: Ctx, P: Plane, f: (p: V) => V, color: string, lim = 3, step = 0.5, lw = 1) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = lw;
  for (let k = -lim; k <= lim + 1e-9; k += step) for (const vert of [true, false]) {
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const s = -lim + (2 * lim * i) / 60, q = f(vert ? [k, s] : [s, k]);
      if (i === 0) ctx.moveTo(P.X(q[0]), P.Y(q[1])); else ctx.lineTo(P.X(q[0]), P.Y(q[1]));
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Clip to a polygon given in plane units. */
export function clipPoly(ctx: Ctx, P: Plane, pts: V[]) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(P.X(p[0]), P.Y(p[1])) : ctx.moveTo(P.X(p[0]), P.Y(p[1]))));
  ctx.closePath();
  ctx.clip();
}

/* ---- small offscreen maps ---- */

export type MapSlot = { key: string; cv: HTMLCanvasElement | null };
export const mapSlot = (): MapSlot => ({ key: "", cv: null });
/** An n x m picture whose cell (r, c) has colour fill(r, c) = [R, G, B] in 0..1, redrawn only when `key` changes. */
export function liveMap(slot: MapSlot, key: string, n: number, m: number, fill: (r: number, c: number) => V) {
  if (typeof document === "undefined") return null;
  if (slot.cv && slot.key === key) return slot.cv;
  const cv = slot.cv ?? document.createElement("canvas");
  cv.width = m; cv.height = n;
  const c2 = cv.getContext("2d");
  if (!c2) return null;
  const im = c2.createImageData(m, n);
  for (let r = 0; r < n; r++) for (let c = 0; c < m; c++) {
    const v = fill(r, c), o = 4 * (r * m + c);
    im.data[o] = Math.round(clamp(v[0], 0, 1) * 255);
    im.data[o + 1] = Math.round(clamp(v[1], 0, 1) * 255);
    im.data[o + 2] = Math.round(clamp(v[2], 0, 1) * 255);
    im.data[o + 3] = 255;
  }
  c2.putImageData(im, 0, 0);
  slot.cv = cv; slot.key = key;
  return cv;
}
/** Draw an offscreen map into a box with crisp cells and a frame. */
export function blitMap(ctx: Ctx, cv: HTMLCanvasElement | null, x: number, y: number, w: number, h = w) {
  ctx.save();
  ctx.fillStyle = "#f4f4f6"; ctx.fillRect(x, y, w, h);
  if (cv) { ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, x, y, w, h); }
  ctx.strokeStyle = "rgba(15,23,42,0.2)"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.restore();
}
/** Which named stage a progress value s in 0..3 is in: 0 at the start, k while s is in (k - 1, k]. */
export const stageOf = (s: number) => Math.max(0, Math.ceil(s - 1e-6));

/** Stage names along the top of a plane figure, the current one dark. */
export function stages(ctx: Ctx, names: string[], s: number, x: number, y: number, gap: number, size = 12.5) {
  let cx = x;
  names.forEach((n, i) => {
    const on = stageOf(s) === i;
    tag(ctx, n, cx, y, on ? INK : MUTED, size, "left", on ? 800 : 600);
    cx += textWidth(ctx, n, size, on ? 800 : 600) + gap;
    if (i < names.length - 1) tag(ctx, "›", cx - gap / 2 - 3, y, MUTED, size, "center", 600);
  });
}

/** Signed value to a colour on white: positive blue, negative red, |v| / max sets the strength. */
export function signedRgb(v: number, max: number): V {
  const a = clamp(Math.abs(v) / (max || 1), 0, 1), c = v >= 0 ? [42, 111, 214] : [224, 49, 79];
  return c.map((x) => (255 - a * (255 - x)) / 255);
}
