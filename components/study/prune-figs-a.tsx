"use client";

/** Pruning essay figures for 01 (magnitude, margin, OBD) and 02 (retraining, the lottery ticket). */

import { useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, lerp, rgba, seg, span, tag, text, textWidth, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { ORDINAL, pruneFig } from "./prune-essay-copy";
import {
  AMB, GREY, GRN, VIO, WNEG, WPOS, bx, by, chartFrame, mealMap, pc1, poly, readout, useEaser, useStamp, wGrid, type Box,
} from "./prune-fig-util";
import {
  CELL_LABEL, CELL_RGB, CUT_MAX, CUT_NETS, CUT_STATS, DENSE, DL_W1, HESS_W1, ITERATIVE, MAG_ORDER_W1, MARGIN_MAG, OBD_ORDER_W1, RETRAIN,
  SAL_W1, TABLE_CELL, TICKET_ROWS, TRACK_CELL, W1MAX, W1_FLAT, W2MAX, classCount, colourOf, magMask, pass, unitOf,
} from "./prune-math";

type Ord = "mag" | "obd";
const ORDERS: Record<Ord, number[]> = { mag: MAG_ORDER_W1, obd: OBD_ORDER_W1 };
const ORD_COL: Record<Ord, string> = { mag: AMB, obd: VIO };
const RGB = ["R", "G", "B"];
export const wname = (f: number) => `${unitOf(f) + 1}${RGB[colourOf(f)]}`;
const N8 = 8;
const transpose = (M: number[][]) => M[0].map((_, j) => M.map((r) => r[j]));
const W1T = transpose(DENSE.W1);
const NRARE = classCount[4];

/** The 8 x 3 first layer, rows = units (wide) or transposed with columns = units (phone). */
function drawW1(ctx: CanvasRenderingContext2D, x: number, y: number, cw: number, ch: number, flipped: boolean, mask: number[][], mark: (f: number) => string | null, numbers = true) {
  if (!flipped) {
    RGB.forEach((c, j) => text(ctx, c, x + j * cw + cw / 2, y - 10, MUTED, 11.5, "center", 700));
    for (let i = 0; i < N8; i++) text(ctx, `${i + 1}`, x - 12, y + i * ch + ch / 2, MUTED, 11.5, "center", 700);
    wGrid(ctx, DENSE.W1, x, y, cw, ch, { mask, numbers, max: W1MAX, mark: (r, c) => mark(r * 3 + c) });
  } else {
    for (let i = 0; i < N8; i++) text(ctx, `${i + 1}`, x + i * cw + cw / 2, y - 10, MUTED, 11.5, "center", 700);
    RGB.forEach((c, j) => text(ctx, c, x - 12, y + j * ch + ch / 2, MUTED, 11.5, "center", 700));
    wGrid(ctx, W1T, x, y, cw, ch, { mask: transpose(mask), numbers, max: W1MAX, mark: (r, c) => mark(c * 3 + r) });
  }
}

/* ------------------------------------------------------------------ */
/* 01 · cut the smallest weights one by one and watch the picture       */
/* ------------------------------------------------------------------ */

export function CutFig() {
  const T = pruneFig.cut;
  const [k, setK] = useState(0);
  const [ord, setOrd] = useState<Ord>("mag");
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, order = ORDERS[ord], st = CUT_STATS[ord][k];
    const cut = new Set(order.slice(0, k)), last = k > 0 ? order[k - 1] : -1, next = k < CUT_MAX ? order[k] : -1;
    const fade = f.reduce ? 1 : 0.35 + 0.65 * span(stamp(`${ord}${k}`, t), 0, 0.45);
    const mask = DENSE.W1.map((r, i) => r.map((_, j) => (cut.has(i * 3 + j) ? 0 : 1)));
    const mark = (fl: number) => (fl === last ? WNEG : fl === next ? rgba(ORD_COL[ord], 0.9) : null);

    // layout
    const g = wide ? { x: 46, y: 54, cw: 46, ch: 33 } : { x: 30, y: 232, cw: (w - 42) / 8, ch: 29 };
    const m = wide ? { x: 214, y: 54, s: 264 } : { x: 12, y: 36, s: 154 };
    const rx = wide ? 516 : 184;
    tag(ctx, wide ? T.w1 : T.w1t, wide ? 24 : 12, wide ? 22 : 206, INK, 13, "left", 800);
    drawW1(ctx, g.x, g.y, g.cw, g.ch, !wide, mask, mark);
    const gy1 = wide ? g.y + 8 * g.ch : g.y + 3 * g.ch;
    const lastS = last < 0 ? T.none : `${wname(last)}  ${fmt(W1_FLAT[last])}`, nextS = next < 0 ? "" : `${wname(next)}  ${fmt(W1_FLAT[next])}`;
    tag(ctx, `${T.last}  ${lastS}`, wide ? 24 : 12, gy1 + 18, last < 0 ? MUTED : WNEG, 12, "left", 700);
    if (nextS) tag(ctx, `${T.next}  ${nextS}`, wide ? 24 : w / 2 + 6, wide ? gy1 + 38 : gy1 + 18, ORD_COL[ord], 12, "left", 700);

    tag(ctx, T.map, m.x, wide ? 22 : 20, INK, 13, "left", 800);
    mealMap(ctx, m.x, m.y, m.s, { wrong: st.wrong, fade });

    // readouts
    const ry = wide ? 40 : 44;
    readout(ctx, T.right, `${st.correct} / 256`, rx, ry, st.correct < 200 ? WNEG : INK, wide ? 24 : 20);
    readout(ctx, T.loss, fmt(st.loss, 3), wide ? rx + 170 : rx, wide ? ry : ry + 58, st.loss > 0.5 ? WNEG : INK, wide ? 24 : 20);
    if (wide) readout(ctx, pruneFig.rareOf, `${st.rare} / ${NRARE}`, rx + 300, ry, INK, 24);
    else readout(ctx, pruneFig.rareOf, `${st.rare} / ${NRARE}`, rx, ry + 116, INK, 20);

    // accuracy against the number cut, both orders
    const A: Box = wide ? { x: rx + 34, y: 136, w: w - rx - 60, h: 170, x0: 0, x1: CUT_MAX, y0: 0.2, y1: 1 } : { x: 44, y: 388, w: w - 60, h: h - 388 - 38, x0: 0, x1: CUT_MAX, y0: 0.2, y1: 1 };
    chartFrame(ctx, A, [0.25, 0.5, 0.75, 1], (v) => `${Math.round(v * 100)}%`, [0, 4, 8, 12]);
    tag(ctx, T.axisX, A.x + A.w, A.y + A.h + 30, MUTED, 11.5, "right", 600);
    (["obd", "mag"] as Ord[]).sort((a) => (a === ord ? 1 : -1)).forEach((o) => {
      const on = o === ord, pts = CUT_STATS[o].map((s, i) => [bx(A, i), by(A, s.correct / 256)]);
      poly(ctx, pts, rgba(ORD_COL[o], on ? 0.95 : 0.3), on ? 2.6 : 1.6);
      pts.forEach(([px, py]) => disc(ctx, px, py, on ? 3 : 2, rgba(ORD_COL[o], on ? 1 : 0.35)));
    });
    // legend
    let lx = A.x;
    (["mag", "obd"] as Ord[]).forEach((o) => {
      const s = o === "mag" ? T.mag : T.obd, on = o === ord;
      seg(ctx, lx, A.y - 16, lx + 18, A.y - 16, rgba(ORD_COL[o], on ? 1 : 0.4), 3, undefined, "round");
      tag(ctx, s, lx + 24, A.y - 16, on ? ORD_COL[o] : MUTED, 12, "left", on ? 800 : 600);
      lx += 34 + textWidth(ctx, s, 12, 800);
    });
    const kx = bx(A, k), ky = by(A, st.correct / 256);
    seg(ctx, kx, A.y, kx, A.y + A.h, rgba(INK, 0.25), 1, [3, 4]);
    grip(ctx, kx, ky, ORD_COL[ord], t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, kx + 18, ky + 20, ORD_COL[ord], 12, "left", 700);
    f.add({
      id: "k", x: A.x + A.w / 2, y: A.y + A.h / 2, w: A.w + 30, hh: A.h + 30,
      move: (px) => { const nk = clamp(Math.round(((px - A.x) / A.w) * CUT_MAX), 0, CUT_MAX); if (nk !== k) setK(nk); },
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={384} hm={580}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.k} <b>{k}</b> / 24</span>
        <input type="range" min={0} max={CUT_MAX} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.order}>
        <span>{T.order}</span>
        {(["mag", "obd"] as Ord[]).map((o) => <button key={o} type="button" className={ord === o ? "on" : ""} onClick={() => setOrd(o)}>{o === "mag" ? T.mag : T.obd}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · one cell's margin, cut by cut                                   */
/* ------------------------------------------------------------------ */

/** The cut that flips the table cell: the first k at which its margin goes below zero (k = 9, 5G). */
export const FLIP_K = MARGIN_MAG[TABLE_CELL].findIndex((v) => v < 0);
const FLIP = MAG_ORDER_W1[FLIP_K - 1];
const UF = unitOf(FLIP);

export function MarginFig() {
  const T = pruneFig.margin;
  const [sel, setSel] = useState(TABLE_CELL);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const m = wide ? { x: 24, y: 50, s: 260 } : { x: 12, y: 40, s: 168 };
    tag(ctx, T.pick, m.x, wide ? 22 : 20, INK, 13, "left", 800);
    mealMap(ctx, m.x, m.y, m.s, { sel, selColor: AMB });
    const kk = m.s / 16;
    for (let i = 0; i < 256; i++) {
      const r = Math.floor(i / 16), c = i % 16;
      f.add({ id: `c${i}`, x: m.x + c * kk + kk / 2, y: m.y + r * kk + kk / 2, w: kk, hh: kk, tap: () => setSel(i) });
    }
    // the chosen cell's facts
    const truth = CELL_LABEL[sel], ms = MARGIN_MAG[sel];
    const rx = wide ? 330 : 194;
    tag(ctx, `${T.truth}  ${pruneFig.parts[truth]}`, rx, wide ? 22 : 50, INK, 13, "left", 800);
    if (!wide) {
      readout(ctx, T.m0, fmt(ms[0]), rx, 80, INK, 18);
      readout(ctx, `${ORDINAL[FLIP_K]} ${T.after}`, fmt(ms[FLIP_K]), rx, 132, ms[FLIP_K] < 0 ? WNEG : INK, 18);
    }

    // staircase of the margin over the twelve cuts
    const lo = Math.min(0, ...ms), hi = Math.max(0, ...ms), pad = (hi - lo) * 0.12 + 0.5;
    const A: Box = wide ? { x: rx + 30, y: 56, w: w - rx - 58, h: 196, x0: 0, x1: CUT_MAX, y0: lo - pad, y1: hi + pad } : { x: 40, y: 252, w: w - 54, h: 170, x0: 0, x1: CUT_MAX, y0: lo - pad, y1: hi + pad };
    const z0 = by(A, 0);
    ctx.save();
    ctx.fillStyle = rgba(WNEG, 0.07);
    ctx.fillRect(A.x, z0, A.w, A.y + A.h - z0);
    ctx.restore();
    const step = Math.max(1, Math.ceil((hi - lo) / 4)), ticks: number[] = [];
    for (let v = Math.ceil((lo - pad) / step) * step; v <= hi + pad; v += step) ticks.push(v);
    chartFrame(ctx, A, ticks, (v) => fmt(v, 0));
    seg(ctx, A.x, z0, A.x + A.w, z0, rgba(WNEG, 0.7), 1.4);
    tag(ctx, T.below, A.x + 6, Math.min(A.y + A.h - 10, z0 + 12), WNEG, 11.5, "left", 700);
    // which weight each step cuts
    for (let i = 1; i <= CUT_MAX; i++) {
      const fl = MAG_ORDER_W1[i - 1], s = wname(fl);
      text(ctx, s, bx(A, i), A.y + A.h + 13, fl === FLIP ? WNEG : MUTED, 11, "center", fl === FLIP ? 800 : 500);
    }
    tag(ctx, T.axisX, A.x + A.w, A.y + A.h + 32, MUTED, 11.5, "right", 600);
    const grow = f.reduce ? 1 : span(stamp(`${sel}`, t), 0, 0.7);
    const n = Math.max(1, Math.round(grow * CUT_MAX));
    const pts: number[][] = [];
    for (let i = 0; i <= n; i++) { if (i > 0) pts.push([bx(A, i), by(A, ms[i - 1])]); pts.push([bx(A, i), by(A, ms[i])]); }
    poly(ctx, pts, AMB, 2.6);
    for (let i = 0; i <= n; i++) disc(ctx, bx(A, i), by(A, ms[i]), 3, ms[i] < 0 ? WNEG : AMB);
    // the flipping step, drawn out
    if (n >= FLIP_K) {
      const xf = bx(A, FLIP_K), d = ms[FLIP_K] - ms[FLIP_K - 1];
      seg(ctx, xf, by(A, ms[FLIP_K - 1]), xf, by(A, ms[FLIP_K]), Math.abs(d) > 0.3 ? WNEG : MUTED, 3.2, undefined, "round");
      tag(ctx, `${d >= 0 ? "+" : ""}${fmt(d)}`, xf + 6, Math.max(by(A, ms[FLIP_K - 1]), by(A, ms[FLIP_K])) + 15, Math.abs(d) > 0.3 ? WNEG : MUTED, 12.5, "left", 800);
    }

    // the flipping unit in this cell, before and after the flipping cut
    const a4 = pass(CUT_NETS.mag[FLIP_K - 1], CELL_RGB[sel]).a[UF], a5 = pass(CUT_NETS.mag[FLIP_K], CELL_RGB[sel]).a[UF];
    const on4 = a4 > 0, on5 = a5 > 0;
    const sy = wide ? h - 50 : h - 58, sx = wide ? rx : 12;
    const sumName = `${T.sum[0]}${UF + 1}${T.sum[1]}${wname(FLIP)}${T.sum[2]}`;
    tag(ctx, sumName, sx, sy, INK, 12.5, "left", 800);
    const s1 = `${fmt(a4)} (${on4 ? T.on : T.off})  →  ${fmt(a5)} (${on5 ? T.on : T.off})`;
    tag(ctx, s1, wide ? sx + textWidth(ctx, sumName, 12.5, 800) + 12 : sx, wide ? sy : sy + 22, on5 ? WPOS : MUTED, 13, "left", 800);
    tag(ctx, on4 || on5 ? T.passes : T.blocked, sx, wide ? sy + 24 : sy + 44, MUTED, 12, "left", 600);
    if (f.fresh) tag(ctx, T.hint, m.x + m.s / 2, m.y + m.s + 16, AMB, 12, "center", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pick}>
        <button type="button" className={sel === TABLE_CELL ? "on" : ""} onClick={() => setSel(TABLE_CELL)}>{T.table}</button>
        <button type="button" className={sel === TRACK_CELL ? "on" : ""} onClick={() => setSel(TRACK_CELL)}>{T.rare}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · OBD: size against saliency, predicted against real             */
/* ------------------------------------------------------------------ */

const LG = (v: number) => Math.log10(Math.max(v, 4e-4));
const OBD_X1 = Math.ceil(W1MAX + 0.4), OBD_Y1 = Math.ceil(Math.log10(Math.max(...SAL_W1.flat(), ...DL_W1)) * 5 + 0.5) / 5;
const SAL_FLAT = SAL_W1.flat();
/** Named on the plot: the cut that flips the table (5G); 7R and 4R, about the same size with very different curvature; 6R, the largest. */
const SEVEN_R = 6 * 3, FOUR_R = 3 * 3, SIX_R = 5 * 3;
const NAMED = [FLIP, SEVEN_R, FOUR_R, SIX_R];

export function ObdFig() {
  const T = pruneFig.obd;
  const [real, setReal] = useState(false);
  const [sel, setSel] = useState(FLIP);
  const ease = useEaser(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, e = ease(real ? 1 : 0, t, 3.2, f.reduce);
    const A: Box = wide ? { x: 70, y: 34, w: w - 70 - 290, h: h - 34 - 56, x0: 0, x1: OBD_X1, y0: -3.4, y1: OBD_Y1 } : { x: 50, y: 34, w: w - 64, h: 236, x0: 0, x1: OBD_X1, y0: -3.4, y1: OBD_Y1 };
    tag(ctx, real ? T.yReal : T.yPred, A.x - 40, 16, INK, 13, "left", 800);
    chartFrame(ctx, A, [-3, -2, -1, 0, 1, 2], (v) => (v >= 0 ? `${10 ** v}` : `${(10 ** v).toFixed(-v)}`), [0, 2, 4, 6, 8]);
    tag(ctx, T.x, A.x + A.w, A.y + A.h + 30, MUTED, 11.5, "right", 600);
    W1_FLAT.forEach((wv, fl) => {
      const px = bx(A, Math.abs(wv)), yp = by(A, LG(SAL_FLAT[fl])), yr = by(A, LG(DL_W1[fl])), py = lerp(yp, yr, e);
      if (e > 0.02) seg(ctx, px, yp, px, py, rgba(VIO, 0.35), 1.2, [2, 3]);
      const on = fl === sel, named = NAMED.includes(fl);
      disc(ctx, px, py, on ? 7 : named ? 5 : 4, on ? AMB : rgba(VIO, named ? 0.9 : 0.55), "#ffffff", 1.4);
      f.add({ id: `p${fl}`, x: px, y: py, r: 12, tap: () => setSel(fl) });
    });
    W1_FLAT.forEach((wv, fl) => {
      if (!NAMED.includes(fl) && fl !== sel) return;
      const px = bx(A, Math.abs(wv)), py = lerp(by(A, LG(SAL_FLAT[fl])), by(A, LG(DL_W1[fl])), e);
      tag(ctx, wname(fl), px + 9, py - 9, fl === sel ? AMB : VIO, 12, "left", 800);
    });
    // what the selected weight is made of
    const u = unitOf(sel), c = colourOf(sel), rk = (o: number[]) => o.indexOf(sel) + 1;
    const rows: [string, string, string][] = [
      [T.size, fmt(Math.abs(W1_FLAT[sel])), INK],
      [T.curv, fmt(HESS_W1[u][c], 3), INK],
      [T.pred, fmt(SAL_FLAT[sel], 3), real ? MUTED : VIO],
      [T.real, fmt(DL_W1[sel], 3), real ? VIO : MUTED],
      [T.rank, `${T.byMag} ${rk(MAG_ORDER_W1)} · ${T.byObd} ${rk(OBD_ORDER_W1)}`, INK],
    ];
    const px0 = wide ? w - 262 : 14, py0 = wide ? 44 : A.y + A.h + 56;
    tag(ctx, wname(sel), px0, py0, AMB, 15, "left", 800);
    tag(ctx, `${u + 1}${T.of} ${RGB[c]}${T.of2}`, px0 + 30, py0, MUTED, 12, "left", 600);
    rows.forEach(([a, b, col], i) => {
      if (wide) {
        const y = py0 + 32 + i * 30;
        tag(ctx, a, px0, y, MUTED, 12, "left", 600);
        tag(ctx, b, px0 + 112, y, col, 13.5, "left", 800);
      } else if (i < 4) {
        const cx = px0 + (i % 2) * (w / 2 - 6), cy = py0 + 28 + Math.floor(i / 2) * 26;
        tag(ctx, a, cx, cy, MUTED, 12, "left", 600);
        tag(ctx, b, cx + 96, cy, col, 13.5, "left", 800);
      } else tag(ctx, `${a}  ${b}`, px0, py0 + 80, INK, 12.5, "left", 700);
    });
    if (f.fresh) tag(ctx, T.hint, A.x + 12, A.y + 10, AMB, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={430}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.axis}>
        <span>{T.axis}</span>
        <button type="button" className={!real ? "on" : ""} onClick={() => setReal(false)}>{T.predBtn}</button>
        <button type="button" className={real ? "on" : ""} onClick={() => setReal(true)}>{T.realBtn}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · retrain after cutting: three curves, two masks                  */
/* ------------------------------------------------------------------ */

const MASKS = RETRAIN.map((r) => ({ m1: magMask(DENSE.W1, r.s), m2: magMask(DENSE.W2, r.s) }));

export function RetrainFig() {
  const T = pruneFig.retrain;
  const [i, setI] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, r = RETRAIN[i], M = MASKS[i];
    // masks
    if (wide) {
      tag(ctx, T.w1, 30, 22, INK, 12.5, "left", 800);
      wGrid(ctx, DENSE.W1, 30, 38, 22, 22, { mask: M.m1, max: W1MAX });
      tag(ctx, T.w2, 118, 22, INK, 12.5, "left", 800);
      wGrid(ctx, DENSE.W2, 118, 38, 26, 26, { mask: M.m2, max: W2MAX });
    } else {
      const cw = (w - 28) / 8;
      tag(ctx, T.w1t, 14, 18, INK, 12.5, "left", 800);
      wGrid(ctx, W1T, 14, 30, cw, 20, { mask: transpose(M.m1), max: W1MAX });
      tag(ctx, T.w2, 14, 106, INK, 12.5, "left", 800);
      wGrid(ctx, DENSE.W2, 14, 118, cw, 20, { mask: M.m2, max: W2MAX });
    }
    // readouts
    const ry = wide ? 236 : 236, cols = wide ? [30, 180] : [14, w / 2 + 4];
    readout(ctx, T.kept, `${r.kept} / 64`, cols[0], ry, INK, 20);
    readout(ctx, T.rare, `${r.rare} / ${NRARE}`, cols[1], ry, r.rare < NRARE - 2 ? WNEG : INK, 20);
    readout(ctx, T.once, pc1(r.oneshot), cols[0], ry + 56, GREY, 20);
    readout(ctx, T.re, pc1(r.retrain), cols[1], ry + 56, AMB, 20);
    const lost = pruneFig.parts.filter((_, c) => r.byClass[c] === 0);
    tag(ctx, T.lost, cols[0], ry + 112, MUTED, 12, "left", 600);
    tag(ctx, lost.length ? lost.join(", ") : T.none, cols[0], ry + 132, lost.length ? WNEG : INK, 14, "left", 800);

    // curves
    const A: Box = wide ? { x: 400, y: 30, w: w - 430, h: h - 90, x0: 0, x1: 0.9, y0: 0, y1: 1 } : { x: 44, y: 400, w: w - 60, h: h - 460, x0: 0, x1: 0.9, y0: 0, y1: 1 };
    chartFrame(ctx, A, [0, 0.5, 1], (v) => `${Math.round(v * 100)}%`, [0, 0.2, 0.4, 0.6, 0.8], (v) => `${Math.round(v * 100)}%`);
    tag(ctx, T.axisX, A.x + A.w, A.y + A.h + 30, MUTED, 11.5, "right", 600);
    const once = RETRAIN.map((q) => [bx(A, q.s), by(A, q.oneshot)]), re = RETRAIN.map((q) => [bx(A, q.s), by(A, q.retrain)]);
    const it = ITERATIVE.map((q) => [bx(A, 1 - q.kept / 64), by(A, q.acc)]);
    poly(ctx, once, rgba(GREY, 0.9), 2);
    once.forEach(([x, y]) => disc(ctx, x, y, 2.6, GREY));
    poly(ctx, it, rgba(GRN, 0.55), 1.6, [4, 4]);
    it.forEach(([x, y]) => disc(ctx, x, y, 3, GRN, "#ffffff", 1));
    poly(ctx, re, AMB, 2.6);
    re.forEach(([x, y]) => disc(ctx, x, y, 3.2, AMB));
    // legend
    let lx = wide ? A.x + 8 : 14;
    const ly = A.y + A.h + (wide ? 48 : 46);
    ([[T.once, GREY], [T.re, AMB], [T.iter, GRN]] as [string, string][]).forEach(([s, col]) => {
      seg(ctx, lx, ly, lx + 16, ly, col, 3, undefined, "round");
      tag(ctx, s, lx + 22, ly, col, 12, "left", 700);
      lx += (wide ? 40 : 30) + textWidth(ctx, s, 12, 700);
    });
    const sx = bx(A, r.s);
    seg(ctx, sx, A.y, sx, A.y + A.h, rgba(INK, 0.3), 1, [3, 4]);
    seg(ctx, sx, by(A, r.oneshot), sx, by(A, r.retrain), rgba(AMB, 0.35), 6, undefined, "round");
    grip(ctx, sx, by(A, r.retrain), AMB, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, sx + 18, by(A, r.retrain) + 22, AMB, 12, "left", 700);
    f.add({
      id: "s", x: A.x + A.w / 2, y: A.y + A.h / 2, w: A.w + 30, hh: A.h + 30,
      move: (px) => {
        const s = clamp(((px - A.x) / A.w) * 0.9, 0, 0.9);
        let best = 0;
        RETRAIN.forEach((q, j) => { if (Math.abs(q.s - s) < Math.abs(RETRAIN[best].s - s)) best = j; });
        if (best !== i) setI(best);
      },
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={640}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.s} <b>{Math.round(RETRAIN[i].s * 100)}%</b></span>
        <input type="range" min={0} max={RETRAIN.length - 1} step={1} value={i} onChange={(e) => setI(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · the lottery ticket: does the mask or the starting point matter  */
/* ------------------------------------------------------------------ */

export function TicketFig() {
  const T = pruneFig.ticket;
  const [i, setI] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, r = TICKET_ROWS[i];
    const A: Box = wide ? { x: 64, y: 30, w: w * 0.6 - 64, h: h - 86, x0: -0.3, x1: 9.3, y0: 0.4, y1: 1 } : { x: 46, y: 30, w: w - 62, h: 230, x0: -0.3, x1: 9.3, y0: 0.4, y1: 1 };
    chartFrame(ctx, A, [0.5, 0.7, 0.9], (v) => `${Math.round(v * 100)}%`, TICKET_ROWS.map((_, j) => j), (j) => `${TICKET_ROWS[j].kept}`);
    tag(ctx, T.axisX, A.x + A.w, A.y + A.h + 30, MUTED, 11.5, "right", 600);
    // band of the five fresh starts
    ctx.save();
    ctx.beginPath();
    TICKET_ROWS.forEach((q, j) => (j ? ctx.lineTo(bx(A, j), by(A, q.reinitMax)) : ctx.moveTo(bx(A, j), by(A, q.reinitMax))));
    TICKET_ROWS.map((q, j) => [j, q.reinitMin]).reverse().forEach(([j, v]) => ctx.lineTo(bx(A, j), by(A, v)));
    ctx.closePath();
    ctx.fillStyle = rgba(WPOS, 0.12);
    ctx.fill();
    ctx.restore();
    TICKET_ROWS.forEach((q, j) => q.randMask.forEach((v) => disc(ctx, bx(A, j), by(A, v), 2.4, rgba(GREY, 0.7))));
    poly(ctx, TICKET_ROWS.map((q, j) => [bx(A, j), by(A, q.randMean)]), GREY, 2, [5, 4]);
    poly(ctx, TICKET_ROWS.map((q, j) => [bx(A, j), by(A, q.reinitMean)]), WPOS, 2.2);
    poly(ctx, TICKET_ROWS.map((q, j) => [bx(A, j), by(A, q.ticket)]), AMB, 2.8);
    TICKET_ROWS.forEach((q, j) => disc(ctx, bx(A, j), by(A, q.ticket), 3, AMB));
    const sx = bx(A, i);
    seg(ctx, sx, A.y, sx, A.y + A.h, rgba(INK, 0.3), 1, [3, 4]);
    grip(ctx, sx, by(A, r.ticket), AMB, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, sx + 18, by(A, r.ticket) + 22, AMB, 12, "left", 700);
    f.add({
      id: "r", x: A.x + A.w / 2, y: A.y + A.h / 2, w: A.w + 30, hh: A.h + 30,
      move: (px) => {
        let best = 0;
        TICKET_ROWS.forEach((_, j) => { if (Math.abs(bx(A, j) - px) < Math.abs(bx(A, best) - px)) best = j; });
        if (best !== i) setI(best);
      },
    });
    // readouts at this size
    const x0 = wide ? w * 0.6 + 30 : 14, y0 = wide ? 40 : A.y + A.h + 56;
    readout(ctx, T.kept, `${r.kept} / 64`, x0, y0, INK, 20);
    const rows: [string, string, string][] = [
      [T.ticket, pc1(r.ticket), AMB],
      [T.reinit, pc1(r.reinitMean), WPOS],
      [T.rand, pc1(r.randMean), GREY],
    ];
    rows.forEach(([a, b, col], j) => {
      const y = y0 + (wide ? 76 : 62) + j * (wide ? 44 : 34);
      seg(ctx, x0, y, x0 + 16, y, col, 3.4, undefined, "round");
      tag(ctx, a, x0 + 24, y, INK, 12.5, "left", 700);
      tag(ctx, b, wide ? w - 24 : w - 14, y, col, 15, "right", 800);
      if (wide && j > 0) tag(ctx, T.mean, x0 + 24, y + 18, MUTED, 11, "left", 500);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={470}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.kept} <b>{TICKET_ROWS[i].kept}</b></span>
        <input type="range" min={0} max={TICKET_ROWS.length - 1} step={1} value={i} onChange={(e) => setI(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

