"use client";

/** Pruning essay figures for 03 (what zeros cost to store, 2:4) and 04 (whole neurons, choosing them by L1). */

import { useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, lerp, rgba, seg, span, tag, text, textWidth, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { pruneFig } from "./prune-essay-copy";
import { useInView } from "@/components/anomaly/lib";
import { AMB, GREY, GRN, WNEG, WPOS, mealMap, pc1, pc2, readout, useEaser, useStamp, wGrid } from "./prune-fig-util";
import {
  ACT_ORDER, BIG, DENSE, H_NORMS, L1_ORDER, L1_UNITS, M24_W2, MB, MU50_W2, RARE, RETRAIN, ROWS_24_DIFFER, STRUCTURED, TRACK_CELL, TRACK_H, W1MAX, W2MAX,
  bits24, classCount, csrBits, denseBits, dropBy, rareCorrect, magMask, magMaskK, prob, accuracy, wrongCells,
} from "./prune-math";

const PARTS = pruneFig.parts;
const transpose = (M: number[][]) => M[0].map((_, j) => M.map((r) => r[j]));

/* ------------------------------------------------------------------ */
/* 03 · CSR: values, column index, row pointer, against dense           */
/* ------------------------------------------------------------------ */

/** A strip of 16-bit boxes; segments of [count, colour]; returns the x where it ends. */
function strip(ctx: CanvasRenderingContext2D, x: number, y: number, bw: number, hh: number, segs: [number, string][]) {
  let cx = x;
  segs.forEach(([n, col]) => {
    ctx.save();
    ctx.fillStyle = col;
    ctx.fillRect(cx, y, n * bw, hh);
    if (bw >= 5) {
      ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1;
      for (let i = 1; i < n; i++) { ctx.beginPath(); ctx.moveTo(cx + i * bw + 0.5, y); ctx.lineTo(cx + i * bw + 0.5, y + hh); ctx.stroke(); }
    }
    ctx.restore();
    cx += n * bw;
  });
  return cx;
}

export function CsrFig() {
  const T = pruneFig.csr;
  const [k, setK] = useState(20);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, nnz = 40 - k, mask = magMaskK(DENSE.W2, k);
    // the matrix
    const g = wide ? { x: 86, y: 44, cw: 40, ch: 30 } : { x: 64, y: 40, cw: (w - 76) / 8, ch: 26 };
    tag(ctx, T.table, wide ? 24 : 12, wide ? 20 : 18, INK, 13, "left", 800);
    PARTS.forEach((p, r) => tag(ctx, p, g.x - 8, g.y + r * g.ch + g.ch / 2, MUTED, 11.5, "right", 600));
    wGrid(ctx, DENSE.W2, g.x, g.y, g.cw, g.ch, { mask, numbers: true, max: W2MAX });

    // the stored strips
    const sx = wide ? 120 : 12, sw = w - sx - (wide ? 140 : 12), bw = sw / 86;
    const sy = wide ? 236 : 210, gap = wide ? 64 : 62;
    const dB = denseBits(5, 8), cB = csrBits(5, nnz);
    tag(ctx, T.dense, wide ? 24 : sx, wide ? sy + 9 : sy - 12, INK, 12.5, "left", 800);
    const dEnd = strip(ctx, sx, sy, bw, 18, [[40, rgba(WPOS, 0.55)]]);
    tag(ctx, `${dB} ${T.bits}`, dEnd + 8, sy + 9, INK, 12.5, "left", 800);
    tag(ctx, T.csr, wide ? 24 : sx, wide ? sy + gap + 9 : sy + gap - 12, INK, 12.5, "left", 800);
    const cEnd = strip(ctx, sx, sy + gap, bw, 18, [[nnz, rgba(WPOS, 0.55)], [nnz, rgba(GREY, 0.75)], [6, rgba(INK, 0.55)]]);
    const longer = cB > dB, bigLonger = csrBits(BIG, Math.round(BIG * BIG * (1 - k / 40))) >= denseBits(BIG, BIG);
    tag(ctx, `${cB} ${T.bits}`, cEnd + 8, sy + gap + 9, longer ? WNEG : GRN, 12.5, "left", 800);
    seg(ctx, dEnd, sy - 6, dEnd, sy + gap + 26, rgba(INK, 0.45), 1.2, [3, 3]);
    // legend for the CSR strip
    const ny = sy + gap + 36;
    let nx = sx;
    ([[T.values, rgba(WPOS, 0.55)], [T.cols, rgba(GREY, 0.75)], [T.ptr, rgba(INK, 0.55)]] as [string, string][]).forEach(([s0, col]) => {
      ctx.save(); ctx.fillStyle = col; ctx.fillRect(nx, ny - 5, 12, 10); ctx.restore();
      tag(ctx, s0, nx + 17, ny, MUTED, 11.5, "left", 600);
      nx += 34 + textWidth(ctx, s0, 11.5, 600);
    });
    // the same rule on a 4096 x 4096 layer
    const s = k / 40, bigD = denseBits(BIG, BIG), bigC = csrBits(BIG, Math.round(BIG * BIG * (1 - s))), big24 = bits24(BIG, BIG);
    const bx0 = wide ? 470 : 12, bwid = wide ? w - bx0 - 100 : w - 100, by0 = wide ? 48 : h - 128;
    tag(ctx, T.big, bx0, by0 - 22, INK, 13, "left", 800);
    const rows: [string, number, string][] = [[T.dense, bigD, rgba(WPOS, 0.55)], [T.csr, bigC, bigLonger ? rgba(WNEG, 0.6) : rgba(GRN, 0.6)], [T.b24, big24, rgba(AMB, 0.6)]];
    const top = 2.05 * bigD;
    rows.forEach(([name, b, col], i) => {
      const y = by0 + i * (wide ? 40 : 30);
      text(ctx, name, bx0, y + 7, MUTED, 11.5, "left", 600);
      const x1 = bx0 + 70;
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x1, y, bwid - 70, 14); ctx.fillStyle = col; ctx.fillRect(x1, y, ((bwid - 70) * b) / top, 14); ctx.restore();
      tag(ctx, `${MB(b).toFixed(1)}MB`, x1 + ((bwid - 70) * b) / top + 6, y + 7, INK, 12, "left", 700);
    });
    const dx = bx0 + 70 + ((bwid - 70) * bigD) / top;
    seg(ctx, dx, by0 - 6, dx, by0 + 2 * (wide ? 40 : 30) + 20, rgba(INK, 0.4), 1.2, [3, 3]);

    // drag the share cut along the dense strip
    const hx = sx + (k / 40) * 40 * bw;
    grip(ctx, hx, sy + 9, AMB, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, hx, sy - 18, AMB, 12, "center", 700);
    f.add({ id: "k", x: hx, y: sy + 9, r: 22, move: (px) => { const nk = clamp(Math.round((px - sx) / bw), 0, 36); if (nk !== k) setK(nk); } });
    tag(ctx, `${T.cutShare} ${Math.round(s * 100)}%`, wide ? 24 : 12, wide ? h - 20 : sy + gap + 70, AMB, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={390} hm={530}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.cutShare} <b>{Math.round((k / 40) * 100)}%</b></span>
        <input type="range" min={0} max={36} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · 2:4 snaps the zeros into place and the table folds to half      */
/* ------------------------------------------------------------------ */

type Fmt = "u" | "24";
const DIFF = M24_W2.map((r, i) => r.map((v, j) => v !== MU50_W2[i][j]));
const rankInRow = (m: number[][]) => m.map((r) => { let n = 0; return r.map((v) => (v ? n++ : -1)); });
const RANK = { u: rankInRow(MU50_W2), "24": rankInRow(M24_W2) };
/** The widest row once the unstructured 50% mask folds: the row pointers are drawn just right of it. */
const WIDEST_U = Math.max(...MU50_W2.map((r) => r.reduce((s, v) => s + v, 0)));

export function SnapFig() {
  const T = pruneFig.snap;
  const [fm, setFm] = useState<Fmt>("u");
  const [play, setPlay] = useState(0);
  const ease = useEaser(0);
  const stamp = useStamp();
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.4);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, is24 = fm === "24";
    const e = ease(is24 ? 1 : 0, t, 3.5, f.reduce);
    const since = stamp(`${fm}${play}${inView}`, t), fold = f.reduce ? 1 : inView ? span(since, 0.9, 1.9) : 0;
    const mask = is24 ? M24_W2 : MU50_W2, rank = RANK[fm];
    const g = wide ? { x: 80, y: 46, cw: 44, ch: 30 } : { x: 62, y: 40, cw: (w - 74) / 8, ch: 26 };
    const pitch = g.ch + lerp(0, wide ? 24 : 22, fold);
    tag(ctx, T.table, wide ? 24 : 12, wide ? 20 : 18, INK, 13, "left", 800);
    PARTS.forEach((p, r) => tag(ctx, p, g.x - 8, g.y + r * pitch + g.ch / 2, MUTED, 11.5, "right", 600));
    // group frames for 2:4
    if (e > 0.02) {
      ctx.save(); ctx.globalAlpha = e * (1 - fold);
      for (let r = 0; r < 5; r++) for (let gi = 0; gi < 2; gi++) {
        ctx.setLineDash([4, 3]); ctx.strokeStyle = rgba(AMB, 0.8); ctx.lineWidth = 1.4;
        ctx.strokeRect(g.x + gi * 4 * g.cw + 1, g.y + r * pitch + 1, 4 * g.cw - 2, g.ch - 2);
      }
      ctx.restore();
    }
    for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) {
      const keep = mask[r][c] === 1, v = DENSE.W2[r][c];
      const x0 = g.x + c * g.cw, y = g.y + r * pitch;
      if (!keep) {
        ctx.save(); ctx.globalAlpha = 1 - fold;
        wGrid(ctx, [[v]], x0, y, g.cw, g.ch, { mask: [[0]] });
        ctx.restore();
        continue;
      }
      const x = lerp(x0, g.x + rank[r][c] * g.cw, fold);
      wGrid(ctx, [[v]], x, y, g.cw, g.ch, { numbers: true, max: W2MAX, size: wide ? 11.5 : 11, mark: () => (DIFF[r][c] && fold < 0.5 ? rgba(AMB, 0.9) : null) });
      if (fold > 0.05) {
        // the index stored with this value: a 16-bit column number, or 2 bits of position inside the group
        const ih = is24 ? 7 : g.ch * 0.62, iy = y + g.ch + 2;
        ctx.save(); ctx.globalAlpha = fold;
        ctx.fillStyle = is24 ? rgba(AMB, 0.75) : rgba(GREY, 0.7);
        ctx.fillRect(x + 1, iy, is24 ? g.cw * 0.125 * 2 : g.cw - 2, ih);
        text(ctx, is24 ? `${c % 4}` : `${c}`, is24 ? x + g.cw * 0.25 + 8 : x + g.cw / 2, is24 ? iy + 4 : iy + ih / 2, is24 ? AMB : INK, 11, is24 ? "left" : "center", 700);
        ctx.restore();
      }
    }
    if (!is24 && fold > 0.05) {
      // the row pointers CSR also needs
      const px = g.x + WIDEST_U * g.cw + 14;
      ctx.save(); ctx.globalAlpha = fold;
      tag(ctx, T.ptr, px, g.y - 10, MUTED, 11.5, "left", 600);
      for (let i = 0; i < 6; i++) { ctx.fillStyle = rgba(INK, 0.45); ctx.fillRect(px, g.y + i * (pitch * 0.82) , g.cw * 0.8, g.ch * 0.6); }
      ctx.restore();
    }
    if (fold > 0.5) tag(ctx, is24 ? T.idx24 : T.idxU, g.x, g.y + 5 * pitch + 6, is24 ? AMB : MUTED, 12, "left", 700);

    // readouts: storage, multiplies, peak throughput
    const rx = wide ? 520 : 12, ry = wide ? 40 : g.y + 5 * (g.ch + 22) + 34, rw = wide ? w - rx - 26 : w - 24;
    const bars: [string, number, number, string, string][] = [
      [T.store, is24 ? bits24(5, 8) : csrBits(5, 20), denseBits(5, 8), `${is24 ? bits24(5, 8) : csrBits(5, 20)} / ${denseBits(5, 8)} ${T.bits}`, is24 ? GRN : WNEG],
      [T.mults, is24 ? 20 : 40, 40, `${is24 ? 20 : 40} / 40`, is24 ? GRN : WNEG],
      [T.peak, is24 ? 624 : 312, 312, `${is24 ? 624 : 312} TFLOPS`, is24 ? GRN : MUTED],
    ];
    bars.forEach(([name, v, ref0, s, col], i) => {
      const y = ry + i * (wide ? 70 : 56);
      tag(ctx, name, rx, y, MUTED, 12, "left", 600);
      const full = rw - 130, scale = full / (2 * ref0);
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(rx, y + 14, full, 14); ctx.fillStyle = rgba(col, 0.6); ctx.fillRect(rx, y + 14, v * scale, 14); ctx.restore();
      seg(ctx, rx + ref0 * scale, y + 10, rx + ref0 * scale, y + 32, rgba(INK, 0.5), 1.2, [3, 3]);
      tag(ctx, s, rx + full + 8, y + 21, col, 13, "left", 800);
    });
    tag(ctx, T.refLine, rx, ry + 3 * (wide ? 70 : 56) - 6, MUTED, 11.5, "left", 600);
    tag(ctx, `${T.differ} ${ROWS_24_DIFFER} / 5`, rx, ry + 3 * (wide ? 70 : 56) + 16, AMB, 12.5, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={520} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.fmt}>
        <span>{T.fmt}</span>
        {(["u", "24"] as Fmt[]).map((m) => <button key={m} type="button" className={fm === m ? "on" : ""} onClick={() => setFm(m)}>{m === "u" ? T.u : T.b24}</button>)}
        <button type="button" onClick={() => setPlay((p) => p + 1)}>{T.replay}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · scattered zeros against whole neurons, the same 32 weights       */
/* ------------------------------------------------------------------ */

type Cut = "scatter" | "whole";
const DROP4 = L1_ORDER.slice(0, 4);
const KEEP4 = [0, 1, 2, 3, 4, 5, 6, 7].filter((j) => !DROP4.includes(j));
const SC1 = transpose(magMask(DENSE.W1, 0.5)), SC2 = magMask(DENSE.W2, 0.5);
const W1T = transpose(DENSE.W1);

export function WholeFig() {
  const T = pruneFig.whole;
  const [cut, setCut] = useState<Cut>("scatter");
  const ease = useEaser(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, e = ease(cut === "whole" ? 1 : 0, t, 2.6, f.reduce), slide = span(e, 0.45, 1);
    const g = wide ? { x: 84, y: 40, cw: 42, ch: 28, nr: 40 } : { x: 62, y: 36, cw: (w - 74) / 8, ch: 25, nr: 34 };
    const colX = (j: number) => {
      const k = KEEP4.indexOf(j);
      return g.x + lerp(j, k >= 0 ? k : j, k >= 0 ? slide : 0) * g.cw;
    };
    const colA = (j: number) => (KEEP4.includes(j) ? 1 : 1 - span(e, 0, 0.45));
    const rowsY = [0, 1, 2].map((r) => g.y + r * g.ch).concat([0, 1, 2, 3, 4].map((r) => g.y + 3 * g.ch + g.nr + r * g.ch));
    tag(ctx, T.w1t, 12, rowsY[0] - 14, INK, 12, "left", 800);
    ["R", "G", "B"].forEach((s, r) => tag(ctx, s, g.x - 8, rowsY[r] + g.ch / 2, MUTED, 11.5, "right", 700));
    PARTS.forEach((s, r) => tag(ctx, s, g.x - 8, rowsY[3 + r] + g.ch / 2, MUTED, 11.5, "right", 600));
    tag(ctx, T.w2, 12, rowsY[3] - 8 - 0, INK, 12, "left", 800);
    for (let j = 0; j < 8; j++) {
      const x = colX(j), a = colA(j);
      if (a < 0.01) continue;
      ctx.save(); ctx.globalAlpha = a;
      for (let r = 0; r < 8; r++) {
        const v = r < 3 ? W1T[r][j] : DENSE.W2[r - 3][j], scatterKeep = r < 3 ? SC1[r][j] : SC2[r - 3][j];
        const keep = lerp(scatterKeep, KEEP4.includes(j) ? 1 : scatterKeep, e);
        if (keep < 0.99) { ctx.save(); ctx.globalAlpha *= 1 - keep; wGrid(ctx, [[v]], x, rowsY[r], g.cw, g.ch, { mask: [[0]] }); ctx.restore(); }
        if (keep > 0.01) { ctx.save(); ctx.globalAlpha *= keep; wGrid(ctx, [[v]], x, rowsY[r], g.cw, g.ch, { max: Math.max(W1MAX, W2MAX) }); ctx.restore(); }
      }
      // the neuron itself
      const cy = g.y + 3 * g.ch + g.nr / 2;
      disc(ctx, x + g.cw / 2, cy, clamp(g.cw * 0.36, 4, 13), "#ffffff", rgba(AMB, 0.9), 1.6);
      text(ctx, `${j + 1}`, x + g.cw / 2, cy + 0.5, INK, 12, "center", 800);
      ctx.restore();
    }
    // readouts
    const whole = cut === "whole";
    const rx = wide ? 470 : 12, ry = wide ? 40 : rowsY[7] + g.ch + 40, lh = wide ? 62 : 50;
    const items: [string, string, string][] = [
      [T.kept, "32 / 64", INK],
      [T.shape, whole ? "4 × 3 · 5 × 4" : "8 × 3 · 5 × 8", whole ? GRN : INK],
      [T.mults, whole ? "32" : "64", whole ? GRN : WNEG],
      [T.acc, pc1(whole ? STRUCTURED[4].retrain : RETRAIN[5].retrain), INK],
    ];
    items.forEach(([a, b, col], i) => {
      const x = wide ? rx : rx + (i % 2) * (w / 2 - 6), y = wide ? ry + i * lh : ry + Math.floor(i / 2) * lh;
      readout(ctx, a, b, x, y, col, wide ? 22 : 18);
    });
    tag(ctx, whole ? T.noteWhole : T.noteScatter, rx, wide ? ry + 4 * lh + 4 : ry + 2 * lh + 6, whole ? GRN : WNEG, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={450}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        {(["scatter", "whole"] as Cut[]).map((m) => <button key={m} type="button" className={cut === m ? "on" : ""} onClick={() => setCut(m)}>{m === "scatter" ? T.scatter : T.wholeBtn}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · which neuron goes first: L1 of the incoming weights or output   */
/* ------------------------------------------------------------------ */

type Crit = "l1" | "act";
const CRIT_ORDER: Record<Crit, number[]> = { l1: L1_ORDER, act: ACT_ORDER };
const CRIT_SCORE: Record<Crit, number[]> = { l1: L1_UNITS, act: H_NORMS };
const stats = (n: ReturnType<typeof dropBy>) => ({ acc: accuracy(n), rareP: prob(n, TRACK_CELL, RARE), rare: rareCorrect(n), wrong: wrongCells(n) });
const DROP_STATS: Record<Crit, { acc: number; rareP: number; rare: number; wrong: boolean[] }[]> = {
  l1: Array.from({ length: 7 }, (_, k) => stats(dropBy(L1_ORDER, k))),
  act: Array.from({ length: 7 }, (_, k) => stats(dropBy(ACT_ORDER, k))),
};
const TRACK_MAX = Math.max(...TRACK_H);
/** The neuron L1 drops third, the one that collapses the table. */
export const L1_THIRD = L1_ORDER[2];
const NRARE = classCount[RARE];

export function L1Fig() {
  const T = pruneFig.l1;
  const [k, setK] = useState(0);
  const [crit, setCrit] = useState<Crit>("l1");
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, order = CRIT_ORDER[crit], score = CRIT_SCORE[crit], st = DROP_STATS[crit][k], gone = order.slice(0, k);
    const smax = Math.max(...score);
    const top = wide ? 58 : 50, rh = wide ? 34 : 30;
    const c1 = wide ? 70 : 52, c1w = wide ? 230 : 120, c2 = wide ? 380 : 212, c2w = wide ? 120 : 80;
    tag(ctx, crit === "l1" ? T.l1 : T.act, c1, top - 26, INK, 12.5, "left", 800);
    tag(ctx, T.rareVal, c2, top - 26, INK, 12.5, "left", 800);
    for (let j = 0; j < 8; j++) {
      const y = top + j * rh, out = gone.includes(j), rk = order.indexOf(j) + 1, a = out ? 0.28 : 1;
      ctx.save(); ctx.globalAlpha = a;
      tag(ctx, `${j + 1}${T.unit}`, 14, y + rh / 2 - 2, j === L1_THIRD ? AMB : INK, 12.5, "left", 800);
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(c1, y + 6, c1w, rh - 16);
      ctx.fillStyle = rgba(crit === "l1" ? GREY : WPOS, 0.75); ctx.fillRect(c1, y + 6, (c1w * score[j]) / smax, rh - 16);
      text(ctx, fmt(score[j], 1), c1 + c1w + 6, y + rh / 2 - 2, INK, 11.5, "left", 700);
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(c2, y + 6, c2w, rh - 16);
      ctx.fillStyle = rgba(AMB, 0.75); ctx.fillRect(c2, y + 6, (c2w * TRACK_H[j]) / TRACK_MAX, rh - 16);
      text(ctx, fmt(TRACK_H[j]), c2 + c2w + 6, y + rh / 2 - 2, INK, 11.5, "left", 700);
      ctx.restore();
      if (out) seg(ctx, 12, y + rh / 2 - 2, c2 + c2w + 40, y + rh / 2 - 2, rgba(WNEG, 0.7), 1.6);
      if (wide && out) tag(ctx, `${T.cut} ${rk}`, c2 + c2w + 50, y + rh / 2 - 2, WNEG, 11.5, "left", 800);
      else if (wide && rk === k + 1) tag(ctx, T.nextUp, c2 + c2w + 50, y + rh / 2 - 2, MUTED, 11.5, "left", 700);
    }
    // the picture after dropping, used as is
    // drag how many neurons go, on a track under the rows
    const tx0 = 96, tw = (wide ? c2 + c2w : w - 40) - tx0, ty = top + 8 * rh + (wide ? 18 : 16), X = (i: number) => tx0 + (i / 6) * tw;
    tag(ctx, T.k, 14, ty, MUTED, 11.5, "left", 600);
    seg(ctx, tx0, ty, tx0 + tw, ty, "rgba(15,23,42,0.18)", 3, undefined, "round");
    seg(ctx, tx0, ty, X(k), ty, rgba(WNEG, 0.7), 3, undefined, "round");
    for (let i = 0; i <= 6; i++) { disc(ctx, X(i), ty, 3, i <= k ? WNEG : "#ffffff", i <= k ? null : "rgba(15,23,42,0.3)", 1.2); text(ctx, `${i}`, X(i), ty + 15, i === k ? INK : MUTED, 11, "center", i === k ? 800 : 500); }
    grip(ctx, X(k), ty, WNEG, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, X(k) + 16, ty - 14, WNEG, 12, "left", 700);
    f.add({ id: "k", x: tx0 + tw / 2, y: ty, w: tw + 30, hh: 34, move: (px) => { const nk = clamp(Math.round(((px - tx0) / tw) * 6), 0, 6); if (nk !== k) setK(nk); } });
    const m = wide ? { x: w - 250, y: 40, s: 210 } : { x: 12, y: ty + 34, s: 150 };
    mealMap(ctx, m.x, m.y, m.s, { wrong: st.wrong, sel: TRACK_CELL, selColor: WPOS });
    const rx = wide ? m.x : m.x + m.s + 16, ry = wide ? m.y + m.s + 20 : m.y + 4;
    readout(ctx, T.acc, pc1(st.acc), rx, ry, st.acc < 0.8 ? WNEG : INK, wide ? 20 : 18);
    readout(ctx, T.rareP, pc2(st.rareP), wide ? rx + 110 : rx, wide ? ry : ry + 52, st.rareP < 0.5 ? WNEG : INK, wide ? 20 : 18);
    if (!wide) readout(ctx, pruneFig.rareOf, `${st.rare} / ${NRARE}`, rx, ry + 104, st.rare < 6 ? WNEG : INK, 18);
    else readout(ctx, pruneFig.rareOf, `${st.rare} / ${NRARE}`, rx, ry + 56, st.rare < 6 ? WNEG : INK, 20);
  });
  return (
    <Figure canvasRef={ref} props={props} h={384} hm={530}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.k} <b>{k}</b> / 8</span>
        <input type="range" min={0} max={6} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.crit}>
        <span>{T.crit}</span>
        {(["l1", "act"] as Crit[]).map((c) => <button key={c} type="button" className={crit === c ? "on" : ""} onClick={() => setCrit(c)}>{c === "l1" ? T.l1Btn : T.actBtn}</button>)}
      </div>
    </Figure>
  );
}

