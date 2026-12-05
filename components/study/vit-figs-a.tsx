"use client";

/** ViT essay figures for 01 (patches and patch embedding), 02 (one patch reads the others) and 03 (change a neighbour). */

import { useRef, useState } from "react";
import grids from "./meal-grids.json";
import mealParts from "./meal-parts.json";
import {
  COL, INK, MUTED, clamp, clipTo, disc, fmt, grip, paper, pct, plane, rgba, ruler, seg, tag, text, textWidth, tipLabel, unit, useFig, vec,
  type Bounds, type Plane,
} from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { vitFig } from "./vit-essay-copy";
import { E, IMG, SIDES, cellWeights, embed, layer, pairs, quarter as quarterPx, readBy, ringMass, tokens } from "./vit-essay-math";
import { MARKS, P_COL, badge, box, chain, photo4, ringAt, useFollow, useImg, vfmt, wbar } from "./vit-figs-kit";

const Q_COL = COL.q;
const gray = (v: number) => { const g = Math.round(clamp(v, 0, 1) * 255); return `rgb(${g},${g},${g})`; };

/** The 국밥 photo as 32 × 32 cells: part labels (meal-parts.json) and mean colours (meal-grids.json). */
export const N32 = 32;
export const PARTS32 = mealParts.parts32 as number[][];
export const RGB32 = grids.rgb32 as number[][][];
export const PART_NAMES = mealParts.parts as string[];
/** The cell the attention figures start from: the lower part of the spoon's handle. */
export const SPOON_Q: [number, number] = [24, 29];

/* ------------------------------------------------------------------ */
/* 01 · Cut the photo: the patch side sets the token count and the pairs */
/* ------------------------------------------------------------------ */

const START = SIDES.indexOf(56);
const sup = (n: number) => String(n).split("").map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]).join("");

export function GridFig() {
  const T = vitFig.grid;
  const [si, setSi] = useState(START);
  const img = useImg();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, P = SIDES[si], G = IMG / P, N = tokens(P), NN = pairs(P);
    const S = wide ? h - 40 : w - 24, ix = wide ? 20 : 12, iy = 20, k = S / IMG, cell = P * k;
    const im = img.current;
    if (im) ctx.drawImage(im, ix, iy, S, S); else { ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(ix, iy, S, S); }
    // the patch over the spoon's head and its comparisons with every patch
    const er = Math.floor(G * 0.31), ec = Math.floor(G * 0.92), ex = ix + (ec + 0.5) * cell, ey = iy + (er + 0.5) * cell;
    ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, S, S); ctx.clip();
    if (N <= 4000) {
      ctx.strokeStyle = rgba(Q_COL, clamp(3.2 / Math.sqrt(N), 0.05, 0.6)); ctx.lineWidth = N > 300 ? 0.6 : 1.1;
      ctx.beginPath();
      for (let r = 0; r < G; r++) for (let c = 0; c < G; c++) { ctx.moveTo(ex, ey); ctx.lineTo(ix + (c + 0.5) * cell, iy + (r + 0.5) * cell); }
      ctx.stroke();
    } else {
      ctx.fillStyle = rgba(Q_COL, 0.28); ctx.fillRect(ix, iy, S, S);
    }
    if (cell >= 3) {
      ctx.strokeStyle = `rgba(255,255,255,${cell > 12 ? 0.85 : 0.55})`; ctx.lineWidth = cell > 12 ? 1.2 : 0.7;
      ctx.beginPath();
      for (let i = 1; i < G; i++) { ctx.moveTo(ix + i * cell, iy); ctx.lineTo(ix + i * cell, iy + S); ctx.moveTo(ix, iy + i * cell); ctx.lineTo(ix + S, iy + i * cell); }
      ctx.stroke();
    }
    ctx.restore();
    box(ctx, ix + ec * cell, iy + er * cell, Math.max(cell, 2), Math.max(cell, 2), "#ffffff", 3.5);
    box(ctx, ix + ec * cell, iy + er * cell, Math.max(cell, 2), Math.max(cell, 2), P_COL[1], 2);
    if (N > 4000) tag(ctx, T.wash, ix + S / 2, iy + S - 16, INK, 12, "center", 600);
    // the handle: the corner of the first patch
    box(ctx, ix, iy, Math.max(cell, 2), Math.max(cell, 2), INK, 1.6, [4, 3]);
    const hx = ix + Math.max(cell, 2), hy = iy + Math.max(cell, 2);
    grip(ctx, hx, hy, Q_COL, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, hx + 18, hy + 4, Q_COL, 12.5, "left", 700);
    f.add({ id: "side", x: hx, y: hy, move: (px, py) => {
      const raw = clamp(Math.max(px - ix, py - iy) / k, 1, IMG / 2);
      let best = 0;
      SIDES.forEach((s, i) => { if (Math.abs(Math.log(s / raw)) < Math.abs(Math.log(SIDES[best] / raw))) best = i; });
      if (best !== si) setSi(best);
    } });

    // readouts
    const x0 = wide ? ix + S + 44 : 14, y0 = wide ? 36 : iy + S + 30, bw = wide ? w - x0 - 30 : w - 28;
    const col2 = wide ? x0 : w / 2 + 4;
    tag(ctx, T.side, x0, y0, MUTED, 12.5);
    tag(ctx, `${P} px`, x0, y0 + 26, INK, wide ? 26 : 21, "left", 800);
    tag(ctx, T.tokens, col2, wide ? y0 + 66 : y0, MUTED, 12.5);
    tag(ctx, `${G} × ${G} = ${N.toLocaleString()}`, col2, (wide ? y0 + 66 : y0) + 26, P_COL[1], wide ? 26 : 19, "left", 800);
    const py0 = wide ? y0 + 132 : y0 + 66;
    tag(ctx, T.pairs, x0, py0, MUTED, 12.5);
    tag(ctx, NN.toLocaleString(), x0, py0 + 27, Q_COL, wide ? 28 : 22, "left", 800);
    // both on one log axis: the pairs bar runs twice as fast
    const by = wide ? py0 + 74 : py0 + 66, top = 11, X = (v: number) => x0 + (Math.log10(Math.max(v, 1)) / top) * bw;
    tag(ctx, T.axis, x0, by - 8, MUTED, 11.5);
    [[N, P_COL[1], T.tokBar], [NN, Q_COL, T.pairBar]].forEach(([v, c, name], i) => {
      const y = by + 6 + i * 22;
      ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x0, y, bw, 12);
      ctx.fillStyle = c as string; ctx.fillRect(x0, y, X(v as number) - x0, 12);
      const lx = X(v as number) + 6, fits = lx + textWidth(ctx, name as string, 11.5) < x0 + bw;
      tag(ctx, name as string, fits ? lx : X(v as number) - 6, y + 6, c as string, 11.5, fits ? "left" : "right", 700);
    });
    [0, 3, 6, 9].forEach((e) => {
      const x = X(10 ** e);
      seg(ctx, x, by + 50, x, by + 55, MUTED, 1);
      text(ctx, e === 0 ? "1" : `10${sup(e)}`, x, by + 64, MUTED, 11, "center", 500);
    });
    if (wide) tag(ctx, T.rule, x0, by + 96, MUTED, 12);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={600}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{vitFig.grid.side} <b>{SIDES[si]} px</b></span>
        <input type="range" min={0} max={SIDES.length - 1} step={1} value={si} onChange={(e) => setSi(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg">
        <button type="button" className={SIDES[si] === 14 ? "on" : ""} onClick={() => setSi(SIDES.indexOf(14))}>{vitFig.grid.dino}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · Four brightness values times the two rows of E: one arrow       */
/* ------------------------------------------------------------------ */

const EMB_B: Bounds = [-1.25, 1.05, -0.95, 1.15];
const SIGN = (v: number) => (v > 0 ? "+" : "−");

export function EmbedFig() {
  const T = vitFig.embed;
  const px = useRef<number[][]>([0, 1, 2, 3].map(quarterPx));
  const [sel, setSel] = useState(0);
  const [edited, setEdited] = useState(false);
  const img = useImg();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, im = img.current, pxs = px.current, z = pxs.map(embed);
    // A · the photo (pick a patch) and its four brightness values
    const th = wide ? 104 : 92, tx = wide ? 16 : 12, ty = 34;
    tag(ctx, T.pick, tx, 16, INK, 13, "left", 700);
    photo4(ctx, im, tx, ty, th, [0, 1, 2, 3], { badges: false });
    [0, 1, 2, 3].forEach((q) => {
      const c = th / 2, x = tx + (q % 2) * c, y = ty + Math.floor(q / 2) * c;
      badge(ctx, x + 11, y + 11, q, 9);
      f.add({ id: `pick${q}`, x: x + c / 2, y: y + c / 2, w: c, hh: c, tap: () => setSel(q) });
    });
    box(ctx, tx + (sel % 2) * (th / 2), ty + Math.floor(sel / 2) * (th / 2), th / 2, th / 2, P_COL[sel], 3);
    const cs = wide ? 52 : 46, cx0 = wide ? tx : tx + th + 22, cy0 = wide ? ty + th + 40 : ty;
    if (wide) tag(ctx, `${MARKS[sel]} ${T.pixels}`, cx0, cy0 - 14, P_COL[sel], 12.5, "left", 700);
    else tag(ctx, `${MARKS[sel]} ${T.pixelsShort}`, cx0, 16, P_COL[sel], 12.5, "left", 700);
    pxs[sel].forEach((v, i) => {
      const x = cx0 + (i % 2) * cs, y = cy0 + Math.floor(i / 2) * cs;
      ctx.fillStyle = gray(v); ctx.fillRect(x, y, cs - 2, cs - 2);
      const ly = y + (1 - v) * (cs - 2);
      seg(ctx, x + 4, ly, x + cs - 6, ly, v > 0.5 ? "rgba(20,24,33,0.55)" : "rgba(255,255,255,0.75)", 1.5);
      text(ctx, v.toFixed(2), x + (cs - 2) / 2, y + (cs - 2) / 2 + (v < 0.5 ? -9 : 9), v > 0.55 ? INK : "#ffffff", 12.5, "center", 700);
      if (f.fresh && i === 1) grip(ctx, x + (cs - 2) / 2, ly, Q_COL, t, !f.reduce);
      f.add({ id: `px${i}`, x: x + (cs - 2) / 2, y: ly, w: cs - 2, hh: 26, move: (_mx, my) => {
        const nv = Math.round(clamp(1 - (my - y) / (cs - 2), 0, 1) * 100) / 100;
        if (nv !== px.current[sel][i]) { px.current[sel] = px.current[sel].map((o, j) => (j === i ? nv : o)); if (!edited) setEdited(true); }
      } });
    });
    if (f.fresh) tag(ctx, T.hint, wide ? cx0 + 2 * cs + 8 : cx0, wide ? cy0 + 12 : cy0 + 2 * cs + 12, Q_COL, 12, "left", 700);

    // B · the two rows of E
    const bx = wide ? 290 : 12, by0 = wide ? 52 : cy0 + 2 * cs + 40, st = wide ? 18 : 14, rowGap = wide ? 74 : 50;
    tag(ctx, T.rows, bx, by0 - (wide ? 26 : 14), INK, 13, "left", 700);
    E.forEach((row, d) => {
      const y = by0 + d * rowGap;
      row.forEach((s, i) => {
        const x = bx + (i % 2) * st, yy = y + Math.floor(i / 2) * st;
        ctx.fillStyle = s > 0 ? rgba(COL.b, 0.85) : rgba(COL.neg, 0.85); ctx.fillRect(x, yy, st - 1.5, st - 1.5);
        text(ctx, SIGN(s), x + (st - 1.5) / 2, yy + (st - 1.5) / 2, "#ffffff", st > 15 ? 13 : 11, "center", 800);
      });
      const v = pxs[sel], expr = `${v[0].toFixed(2)} ${SIGN(row[1])} ${v[1].toFixed(2)} ${SIGN(row[2])} ${v[2].toFixed(2)} ${SIGN(row[3])} ${v[3].toFixed(2)}`;
      const ex = bx + 2 * st + 12, size = wide ? 13.5 : 12;
      tag(ctx, `${T.row[d]}`, ex, y + st - (wide ? 12 : 9), MUTED, 11.5, "left", 600);
      tag(ctx, `${expr} = `, ex, y + st + (wide ? 8 : 6), INK, size, "left", 600);
      tag(ctx, fmt(z[sel][d]), ex + textWidth(ctx, `${expr} = `, size, 600), y + st + (wide ? 8 : 6), P_COL[sel], size + 1.5, "left", 800);
    });
    if (wide) tag(ctx, T.same, bx, by0 + 2 * rowGap + 4, MUTED, 12);

    // C · the four tokens as arrows
    const P = wide ? plane(w * 0.64, 14, w * 0.36 - 14, h - 28, EMB_B) : plane(10, by0 + 2 * rowGap - 6, w - 20, h - (by0 + 2 * rowGap) - 4, EMB_B);
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    if (edited) {
      const z0 = embed(quarterPx(sel));
      disc(ctx, P.X(z0[0]), P.Y(z0[1]), 6, null, rgba(P_COL[sel], 0.55), 1.6);
    }
    z.forEach((v, q) => { if (q !== sel) vec(ctx, P, [0, 0], v, rgba(P_COL[q], 0.38), 2); });
    vec(ctx, P, [0, 0], z[sel], P_COL[sel], 3.4);
    ctx.restore();
    z.forEach((v, q) => tipLabel(ctx, P, v, q === sel ? `${MARKS[q]} ${vfmt(v)}` : MARKS[q], rgba(P_COL[q], q === sel ? 1 : 0.6), q === sel ? 13 : 12, 13));
    tag(ctx, T.plane, P.X(EMB_B[0]) + 6, P.Y(EMB_B[3]) + 12, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={560}>
      {edited ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { px.current = [0, 1, 2, 3].map(quarterPx); setEdited(false); }}>{vitFig.embed.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · One patch reads the four: Q·K on one plane, Σ weight × V on another */
/* ------------------------------------------------------------------ */

const QK_B: Bounds = [-1.4, 1.4, -1.15, 1.35];
const V_B: Bounds = [-0.7, 0.6, -0.65, 0.95];

/** Weights painted on the 2 × 2 photo: a veil on cells that are read little, the share in the middle. */
function paintWeights(ctx: Ctx, x: number, y: number, S: number, w: number[], owner: number) {
  const c = S / 2, top = Math.max(...w);
  w.forEach((v, i) => {
    const cx = x + (i % 2) * c, cy = y + Math.floor(i / 2) * c;
    ctx.fillStyle = `rgba(255,255,255,${0.62 * (1 - v / top)})`; ctx.fillRect(cx, cy, c, c);
    tag(ctx, pct(v), cx + c / 2, cy + c / 2 + 4, i === owner ? Q_COL : INK, c > 90 ? 22 : 17, "center", 800);
  });
}

function drawQK(ctx: Ctx, P: Plane, q: number[], keys: number[][], w: number[], scores: number[], title: string, cw: number) {
  ctx.save(); clipTo(ctx, P); paper(ctx, P);
  ruler(ctx, P, unit(q), rgba(Q_COL, 0.45));
  const qh = unit(q), top = Math.max(...w);
  keys.forEach((k, i) => {
    const pr = k[0] * qh[0] + k[1] * qh[1];
    seg(ctx, P.X(k[0]), P.Y(k[1]), P.X(pr * qh[0]), P.Y(pr * qh[1]), rgba(P_COL[i], 0.55), 1, [2, 3]);
  });
  keys.forEach((k, i) => vec(ctx, P, [0, 0], k, rgba(P_COL[i], 0.3 + 0.7 * (w[i] / top)), 1.6 + 5 * w[i]));
  vec(ctx, P, [0, 0], q, Q_COL, 3.6);
  ctx.restore();
  keys.forEach((k, i) => {
    const u = unit(k), x = P.X(k[0]) + u[0] * 14, y = P.Y(k[1]) - u[1] * 14, s2 = `K${MARKS[i]} ${fmt(scores[i])}`;
    const right = u[0] >= -0.35, over = right && x + 4 + textWidth(ctx, s2, 12, 700) > cw - 4;
    tag(ctx, s2, over ? P.X(k[0]) - 2 : x + (right ? 4 : -4), over ? P.Y(k[1]) + 16 : y, rgba(P_COL[i], 0.45 + 0.55 * (w[i] / top)), 12, right && !over ? "left" : "right", 700);
  });
  // Q's name sits on the far side of the tip from the key it lines up with
  const qx = P.X(q[0]), qy = P.Y(q[1]), qu = unit(q);
  tag(ctx, "Q", qx + (qu[0] <= 0 ? -14 : 14), qy + 2, Q_COL, 15, qu[0] <= 0 ? "right" : "left", 800);
  tag(ctx, title, P.X(P.b[1]) - 6, P.Y(P.b[3]) + 12, INK, 12.5, "right", 700);
}

export function ReadFig() {
  const T = vitFig.read;
  const [owner, setOwner] = useState(0);
  const img = useImg();
  const follow = useFollow([...readBy(0, layer(0)).w, ...readBy(0, layer(0)).q]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, xs = layer(0), R = readBy(owner, xs);
    const sm = follow([...R.w, ...R.q], t, 7, f.reduce), wt = sm.slice(0, 4), q = sm.slice(4);
    // photo
    const S = wide ? 196 : 150, px = wide ? 16 : 12, py = 40;
    tag(ctx, `${T.owner} ${MARKS[owner]}`, px, 18, Q_COL, 13.5, "left", 800);
    photo4(ctx, img.current, px, py, S);
    paintWeights(ctx, px, py, S, wt, owner);
    box(ctx, px + (owner % 2) * (S / 2), py + Math.floor(owner / 2) * (S / 2), S / 2, S / 2, Q_COL, 3.5);
    [0, 1, 2, 3].forEach((i) => f.add({ id: `c${i}`, x: px + ((i % 2) + 0.5) * (S / 2), y: py + (Math.floor(i / 2) + 0.5) * (S / 2), w: S / 2, hh: S / 2, tap: () => setOwner(i) }));
    if (f.fresh) grip(ctx, px + S - 22, py + S / 2 - 22, Q_COL, t, !f.reduce);
    const sb = py + S + 18;
    tag(ctx, T.sum, px, sb, MUTED, 11.5, "left", 600);
    if (f.fresh) tag(ctx, T.hint, px, sb + 20, Q_COL, 12, "left", 700);
    // planes
    const P1 = wide ? plane(px + S + 24, 14, (w - px - S - 40) / 2, h - 28, QK_B) : plane(10, sb + 34, w - 20, (h - sb - 50) / 2, QK_B);
    const P2 = wide ? plane(px + S + 40 + (w - px - S - 40) / 2, 14, (w - px - S - 40) / 2 - 10, h - 28, V_B) : plane(10, sb + 44 + (h - sb - 50) / 2, w - 20, (h - sb - 50) / 2, V_B);
    drawQK(ctx, P1, q, R.keys, wt, R.scores, T.qk, w);
    ctx.save(); clipTo(ctx, P2); paper(ctx, P2);
    R.vals.forEach((v, i) => vec(ctx, P2, [0, 0], v, rgba(P_COL[i], 0.2), 1.8));
    const z = xs[owner];
    vec(ctx, P2, [0, 0], z, P_COL[owner], 3);
    const end = chain(ctx, P2, z, R.vals, wt, P_COL, () => 1, 2.8);
    seg(ctx, P2.X(0), P2.Y(0), P2.X(end[0]), P2.Y(end[1]), rgba(Q_COL, 0.5), 1.4, [5, 4]);
    ctx.restore();
    tipLabel(ctx, P2, z, `z${MARKS[owner]}`, P_COL[owner], 13, 12);
    ringAt(ctx, P2, end, Q_COL, `z${MARKS[owner]}′`, end[0] > 0.45 ? "left" : "right");
    tag(ctx, T.v, P2.X(V_B[0]) + 6, P2.Y(V_B[3]) + 12, INK, 12.5, "left", 700);
    tag(ctx, `${T.out} ${vfmt(R.r)}`, P2.X(V_B[0]) + 6, P2.Y(V_B[2]) - 12, MUTED, 11.5, "left", 600);
  });
  return <Figure canvasRef={ref} props={props} h={340} hm={700} />;
}

/* ------------------------------------------------------------------ */
/* 02 · 32 × 32 patches: the query's weights spread over the picture    */
/* ------------------------------------------------------------------ */

const PART_NAME = (p: number) => PART_NAMES[p] ?? String(p);

/** The photo with a veil over cells that get little weight from the query cell. */
export function spotlight(ctx: Ctx, im: HTMLImageElement | null, x: number, y: number, S: number, w: number[], q: number[], strong = 0.72) {
  if (im) ctx.drawImage(im, x, y, S, S); else { ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x, y, S, S); }
  const n = Math.round(Math.sqrt(w.length)), c = S / n, top = Math.max(...w);
  for (let i = 0; i < n * n; i++) {
    const a = strong * (1 - Math.pow(w[i] / top, 0.6));
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.fillRect(x + (i % n) * c, y + Math.floor(i / n) * c, c, c);
  }
  for (let i = 0; i < n * n; i++) if (w[i] > 0.35 * top) box(ctx, x + (i % n) * c + 1, y + Math.floor(i / n) * c + 1, c - 2, c - 2, rgba(Q_COL, 0.35 + 0.6 * (w[i] / top)), c > 10 ? 1.6 : 1.1);
  box(ctx, x + q[1] * c, y + q[0] * c, c, c, "#ffffff", 4);
  box(ctx, x + q[1] * c, y + q[0] * c, c, c, Q_COL, 2.4);
}

/** Weight mass by ring distance, with the 3 × 3 window's range shaded. */
export function ringChart(ctx: Ctx, x: number, y: number, cw: number, ch: number, ring: number[], T: { rings: string; near: string; window: string }) {
  const n = 20, bw = cw / n, top = Math.max(0.15, ...ring.slice(0, n));
  ctx.fillStyle = rgba(COL.b, 0.1); ctx.fillRect(x, y, bw * 2, ch);
  tag(ctx, T.window, x + 2, y + 10, COL.b, 11, "left", 700);
  ring.slice(0, n).forEach((v, i) => {
    const bh = (v / top) * (ch - 22);
    ctx.fillStyle = rgba(Q_COL, 0.85); ctx.fillRect(x + i * bw + 2, y + ch - bh, bw - 4, bh);
    if (i % 2 === 0 || bw > 18) text(ctx, String(i), x + (i + 0.5) * bw, y + ch + 11, MUTED, 11, "center", 500);
  });
  seg(ctx, x, y + ch, x + cw, y + ch, "rgba(15,23,42,0.25)", 1);
  tag(ctx, T.rings, x + cw, y + ch + 27, MUTED, 11.5, "right", 600);
  tag(ctx, `${T.near} ${pct(ring[0] + ring[1])}`, x, y + ch + 27, COL.b, 12, "left", 700);
}

export function MapFig() {
  const T = vitFig.map;
  const q = useRef<number[]>([...SPOON_Q]);
  const [moved, setMoved] = useState(false);
  const img = useImg();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, Q = q.current, wt = cellWeights(PARTS32, RGB32, Q[0], Q[1]);
    const S = wide ? h - 36 : w - 24, x0 = wide ? 20 : 12, y0 = wide ? 18 : 14, c = S / N32;
    spotlight(ctx, img.current, x0, y0, S, wt, Q);
    const gx = x0 + (Q[1] + 0.5) * c, gy = y0 + (Q[0] + 0.5) * c;
    grip(ctx, gx, gy, Q_COL, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, gx - 16, gy + 30, Q_COL, 12.5, "right", 700);
    f.add({ id: "q", x: gx, y: gy, r: 24, move: (mx, my) => {
      const r = clamp(Math.floor((my - y0) / c), 0, N32 - 1), cc = clamp(Math.floor((mx - x0) / c), 0, N32 - 1);
      if (r !== Q[0] || cc !== Q[1]) { q.current = [r, cc]; if (!moved) setMoved(true); }
    } });
    const part = PARTS32[Q[0]][Q[1]], ring = ringMass(wt, N32, Q[0], Q[1]);
    let same = 0;
    wt.forEach((v, i) => { if (PARTS32[Math.floor(i / N32)][i % N32] === part) same += v; });
    const rx = wide ? x0 + S + 40 : 14, ry = wide ? 40 : y0 + S + 26, rw = wide ? w - rx - 30 : w - 28;
    tag(ctx, T.query, rx, ry, MUTED, 12.5);
    tag(ctx, `${PART_NAME(part)} (${Q[0] + 1}${T.row} ${Q[1] + 1}${T.col})`, rx, ry + 24, Q_COL, wide ? 20 : 17, "left", 800);
    tag(ctx, `${T.same} ${pct(same)}`, rx, ry + (wide ? 60 : 52), INK, 13, "left", 700);
    ringChart(ctx, rx, ry + (wide ? 92 : 74), rw, wide ? 150 : 96, ring, T);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={600}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { q.current = [...SPOON_Q]; setMoved(false); }}>{vitFig.map.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · Paint ③ plain table: ①'s own token stays, its output moves    */
/* ------------------------------------------------------------------ */

const SW_B: Bounds = [-0.6, 0.6, -0.55, 0.95];

export function SwapFig() {
  const T = vitFig.swap;
  const [bg, setBg] = useState(0);
  const img = useImg();
  const follow = useFollow([0]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, b = follow([bg], t, 6, f.reduce)[0], xs = layer(b), R = readBy(0, xs), R0 = readBy(0, layer(0));
    const S = wide ? 190 : 150, px = wide ? 16 : 12, py = 36;
    tag(ctx, T.photo, px, 16, INK, 13, "left", 700);
    photo4(ctx, img.current, px, py, S, [0, 1, 2, 3], { fade: [0, 0, b, 0] });
    box(ctx, px, py, S / 2, S / 2, Q_COL, 3.2);
    if (b > 0.05) tag(ctx, T.painted, px + S * 0.25, py + S * 0.75, INK, 12, "center", 700);
    const sb = py + S + 30;
    tag(ctx, T.bar, px, sb - 12, MUTED, 11.5, "left", 600);
    wbar(ctx, px, sb, S, 22, R.w, P_COL, MARKS);
    // the plane
    const P = wide ? plane(px + S + 30, 14, w * 0.5, h - 28, SW_B) : plane(10, sb + 54, w - 20, h - sb - 170, SW_B);
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    R.vals.forEach((v, i) => vec(ctx, P, [0, 0], v, rgba(P_COL[i], 0.22), 1.8));
    vec(ctx, P, [0, 0], xs[0], P_COL[0], 3.2);
    const end = chain(ctx, P, xs[0], R.vals, R.w, P_COL, () => 1, 2.8);
    ctx.restore();
    if (b > 0.03) ringAt(ctx, P, R0.out, Q_COL, T.before, "right", 0.45);
    ringAt(ctx, P, end, Q_COL, b > 0.03 ? T.now : "z①′", "left");
    tag(ctx, `z① ${T.kept}`, P.X(xs[0][0]) - 12, P.Y(xs[0][1]) - 4, P_COL[0], 12.5, "right", 700);
    // readouts
    const rx = wide ? P.X(SW_B[1]) + 26 : 14, ry = wide ? 44 : h - 104, gap = wide ? 64 : 34;
    const rows: [string, string, string][] = [
      [T.zIn, vfmt(xs[0]), INK],
      [T.w13, `${pct(R0.w[2])} → ${pct(R.w[2])}`, P_COL[2]],
      [T.zOut, vfmt(R.out), Q_COL],
    ];
    rows.forEach(([a, v, c], i) => {
      const y = ry + i * gap;
      if (wide) { tag(ctx, a, rx, y, MUTED, 12.5); tag(ctx, v, rx, y + 24, c, 18, "left", 800); }
      else { tag(ctx, a, rx, y, MUTED, 12); tag(ctx, v, w - 14, y, c, 14, "right", 800); }
    });
    if (wide && b > 0.5) tag(ctx, T.empty, rx, ry + 3 * gap + 4, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={640}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{vitFig.swap.slider} <b>{bg < 0.01 ? vitFig.swap.eye : bg > 0.99 ? vitFig.swap.bg : pct(bg)}</b></span>
        <input type="range" min={0} max={1} step={0.01} value={bg} onChange={(e) => setBg(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg">
        <button type="button" className={bg === 0 ? "on" : ""} onClick={() => setBg(0)}>{vitFig.swap.eye}</button>
        <button type="button" className={bg === 1 ? "on" : ""} onClick={() => setBg(1)}>{vitFig.swap.bg}</button>
      </div>
    </Figure>
  );
}
