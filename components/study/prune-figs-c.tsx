"use client";

/** Pruning essay figures for 05 (C-SGD, ResRep), 06 (Wanda, refitting) and 07 (what each method shrinks). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, lerp, paper, plane, rgba, seg, tag, text, textWidth, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import { pruneFig } from "./prune-essay-copy";
import { AMB, GREY, GRN, VIO, WNEG, WPOS, bx, by, chartFrame, pc1, pc2, readout, useEaser, wGrid, type Box } from "./prune-fig-util";
import {
  CELL_LABEL, CSGD, CSGD_MERGED_ACC, CSGD_XY, DENSE, DENSE_CHECK, H_NORMS, L1_ORDER, LLM_SCORES, NET_Q4, NET_Q8, RARE, RECON, RESREP,
  RESREP_MERGED_ACC, RESCALE_UNIT, TOY_BITS, TRACK_CELL, VARIANTS, W1MAX, W2MAX, classCount, magMask, mask24, pruneAtScale, rowGap,
} from "./prune-math";

const PARTS = pruneFig.parts;
const CL_COL = [AMB, WPOS, VIO, GRN];
const clusterOf = (j: number) => CSGD.clusters.findIndex((c) => c.includes(j));
const NRARE = classCount[RARE];
/** The neuron L1 drops third (it collapses the table when dropped). */
const L1_THIRD = L1_ORDER[2];

/** A row of snapshot ticks the reader can scrub; returns nothing, registers the handle. */
function timeline(ctx: CanvasRenderingContext2D, f: { add: (h: { id: string; x: number; y: number; w?: number; hh?: number; move?: (px: number, py: number) => void }) => void; fresh: boolean; reduce: boolean },
  t: number, x: number, y: number, w: number, labels: string[], i: number, set: (i: number) => void, hint: string, title: string) {
  const n = labels.length, X = (j: number) => x + (j / (n - 1)) * w;
  tag(ctx, title, x + w, y - 22, MUTED, 12, "right", 600);
  seg(ctx, x, y, x + w, y, "rgba(15,23,42,0.18)", 3, undefined, "round");
  seg(ctx, x, y, X(i), y, rgba(AMB, 0.8), 3, undefined, "round");
  labels.forEach((s, j) => {
    disc(ctx, X(j), y, 3.2, j <= i ? AMB : "#ffffff", j <= i ? null : "rgba(15,23,42,0.3)", 1.2);
    if (n <= 9 && (w / (n - 1) > 34 || j % 2 === 0 || j === n - 1)) text(ctx, s, X(j), y + 16, j === i ? INK : MUTED, 11, "center", j === i ? 800 : 500);
  });
  grip(ctx, X(i), y, AMB, t, f.fresh && !f.reduce);
  if (f.fresh && i === 0) { const left = X(i) + 16 + textWidth(ctx, hint, 12, 700) > x + w + 8; tag(ctx, hint, left ? X(i) - 16 : X(i) + 16, y - 20, AMB, 12, left ? "right" : "left", 700); }
  f.add({ id: "tl", x: x + w / 2, y, w: w + 30, hh: 36, move: (px) => { const j = clamp(Math.round(((px - x) / w) * (n - 1)), 0, n - 1); if (j !== i) set(j); } });
}

/* ------------------------------------------------------------------ */
/* 05 · C-SGD pulls each cluster to one point, then merges it            */
/* ------------------------------------------------------------------ */

const C_BOUNDS: Bounds = (() => {
  const xs = CSGD_XY.flat().map((p) => p[0]), ys = CSGD_XY.flat().map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), px = (x1 - x0) * 0.12 + 0.8, py = (y1 - y0) * 0.12 + 0.8;
  return [x0 - px, x1 + px, y0 - py, y1 + py];
})();
const CS_LAST = CSGD.snaps.length - 1;

export function CsgdFig() {
  const T = pruneFig.csgd;
  const [si, setSi] = useState(0);
  const [merged, setMerged] = useState(false);
  const pos = useRef<number[][]>(CSGD_XY[0].map((p) => [...p]));
  const last = useRef(-1);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, target = CSGD_XY[si], dt = last.current < 0 ? 1 : clamp(t - last.current, 0, 0.1);
    last.current = t;
    pos.current = pos.current.map((p, j) => (f.reduce ? [...target[j]] : [lerp(p[0], target[j][0], Math.min(1, dt * 6)), lerp(p[1], target[j][1], Math.min(1, dt * 6))]));
    const P = wide ? plane(14, 14, w * 0.5 - 14, h - 28, C_BOUNDS) : plane(10, 10, w - 20, h - 214, C_BOUNDS);
    ctx.save(); paper(ctx, P, 2); ctx.restore();
    const showMerged = merged && si === CS_LAST;
    CSGD.clusters.forEach((cl, ci) => {
      const cx = cl.reduce((s, j) => s + pos.current[j][0], 0) / cl.length, cy = cl.reduce((s, j) => s + pos.current[j][1], 0) / cl.length;
      cl.forEach((j) => seg(ctx, P.X(pos.current[j][0]), P.Y(pos.current[j][1]), P.X(cx), P.Y(cy), rgba(CL_COL[ci], 0.45), 2, [4, 3]));
      if (cl.length > 1) { seg(ctx, P.X(cx) - 5, P.Y(cy), P.X(cx) + 5, P.Y(cy), CL_COL[ci], 1.6); seg(ctx, P.X(cx), P.Y(cy) - 5, P.X(cx), P.Y(cy) + 5, CL_COL[ci], 1.6); }
      if (showMerged) {
        disc(ctx, P.X(cx), P.Y(cy), 15, CL_COL[ci], "#ffffff", 2);
        tag(ctx, cl.map((j) => j + 1).join("+"), P.X(cx), P.Y(cy) - 25, CL_COL[ci], 13, "center", 800);
      }
    });
    if (!showMerged) pos.current.forEach((p, j) => {
      const ci = clusterOf(j), x = P.X(p[0]), y = P.Y(p[1]);
      disc(ctx, x, y, 11, "#ffffff", CL_COL[ci], 2.2);
      text(ctx, `${j + 1}`, x, y + 0.5, CL_COL[ci], 12, "center", 800);
    });
    tag(ctx, T.plane, P.X(C_BOUNDS[0]) + 6, P.Y(C_BOUNDS[2]) - 12, MUTED, 11.5, "left", 600);

    // readouts and the step scrubber
    const s = CSGD.snaps[si], rx = wide ? w * 0.5 + 24 : 14, rw = wide ? w - rx - 28 : w - 28, ry = wide ? 40 : P.Y(C_BOUNDS[2]) + 26;
    const lh = wide ? 58 : 48;
    readout(ctx, T.spread, fmt(s.spread, 2), rx, ry, s.spread < 0.01 ? GRN : INK, wide ? 22 : 18);
    readout(ctx, T.acc, pc1(showMerged ? CSGD_MERGED_ACC : s.acc), rx + rw / 2, ry, INK, wide ? 22 : 18);
    readout(ctx, T.units, showMerged ? `${CSGD.clusters.length}` : "8", rx, ry + lh, showMerged ? GRN : INK, wide ? 22 : 18);
    readout(ctx, T.rareP, pc2(s.rareProb), rx + rw / 2, ry + lh, INK, wide ? 22 : 18);
    const note = showMerged ? T.mergedNote : si === CS_LAST ? T.ready : T.pulling;
    tag(ctx, note, rx, ry + 2 * lh + 4, showMerged ? GRN : MUTED, 12, "left", 700);
    timeline(ctx, f, t, rx + 8, wide ? ry + 2 * lh + 86 : h - 30, rw - 16, CSGD.snaps.map((q) => `${q.step}`), si, (j) => { setSi(j); if (j !== CS_LAST) setMerged(false); }, T.hint, T.step);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={560}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={merged && si === CS_LAST ? "on" : ""} onClick={() => { setSi(CS_LAST); setMerged((m) => !(m && si === CS_LAST)); }}>{T.merge}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · ResRep: the chosen compactor rows sink to zero, then fold        */
/* ------------------------------------------------------------------ */

const RR_LAST = RESREP.snaps.length - 1;
const L1_DROP4 = L1_ORDER.slice(0, 4);

export function ResRepFig() {
  const T = pruneFig.resrep;
  const [si, setSi] = useState(0);
  const [folded, setFolded] = useState(false);
  const hts = useRef<number[]>(RESREP.snaps[0].norms.map((v) => v));
  const last = useRef(-1);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, s = RESREP.snaps[si], dt = last.current < 0 ? 1 : clamp(t - last.current, 0, 0.1);
    last.current = t;
    hts.current = hts.current.map((v, j) => (f.reduce ? s.norms[j] : lerp(v, s.norms[j], Math.min(1, dt * 7))));
    const A: Box = wide ? { x: 64, y: 40, w: w * 0.55 - 64, h: 200, x0: 0, x1: 8, y0: 0, y1: 1.5 } : { x: 44, y: 40, w: w - 58, h: 170, x0: 0, x1: 8, y0: 0, y1: 1.5 };
    tag(ctx, T.norms, A.x - 30, 18, INK, 13, "left", 800);
    chartFrame(ctx, A, [0, 0.5, 1, 1.5], (v) => fmt(v, 1));
    const bw = (A.w / 8) * 0.62;
    for (let j = 0; j < 8; j++) {
      const cx = bx(A, j + 0.5), forget = s.mask[j] === 0, col = forget ? WNEG : WPOS;
      ctx.save(); ctx.fillStyle = rgba(col, forget ? 0.75 : 0.6);
      const top = by(A, Math.min(1.5, hts.current[j]));
      ctx.fillRect(cx - bw / 2, top, bw, A.y + A.h - top);
      ctx.restore();
      text(ctx, `${j + 1}`, cx, A.y + A.h + 13, j === L1_THIRD ? AMB : INK, 12, "center", 800);
      if (forget) tag(ctx, fmt(hts.current[j], 2), cx, top - 10, WNEG, 11, "center", 700);
    }
    // which four survive, ResRep against L1
    const ly = A.y + A.h + 36;
    const rowsK: { name: string; kept: (j: number) => boolean; show: boolean; col: string }[] = [
      { name: T.keptRR, kept: (j) => RESREP.kept.includes(j), show: si === RR_LAST, col: WPOS },
      { name: T.keptL1, kept: (j) => !L1_DROP4.includes(j), show: true, col: GREY },
    ];
    rowsK.forEach((q, r) => {
      if (!q.show) return;
      const y = ly + r * 38;
      tag(ctx, q.name, A.x - 30, y, MUTED, 11.5, "left", 600);
      for (let j = 0; j < 8; j++) {
        const on = q.kept(j);
        disc(ctx, bx(A, j + 0.5), y + 18, 5, on ? q.col : "#ffffff", on ? null : "rgba(15,23,42,0.35)", 1.2);
      }
    });
    // readouts
    const rx = wide ? w * 0.55 + 36 : 14, ry = wide ? 40 : ly + 86, rw = wide ? w - rx - 24 : w - 28;
    readout(ctx, T.acc, pc1(folded && si === RR_LAST ? RESREP_MERGED_ACC : s.acc), rx, ry, INK, wide ? 22 : 18);
    readout(ctx, T.rareP, s.rareProb >= 0.99995 ? ">99.99%" : pc2(s.rareProb), rx + rw / 2, ry, INK, wide ? 22 : 18);
    const fy = ry + (wide ? 66 : 56);
    if (folded && si === RR_LAST) {
      tag(ctx, T.foldTitle, rx, fy, GRN, 12.5, "left", 800);
      const cw = wide ? 52 : 46, ch = 26;
      ["R", "G", "B"].forEach((c, j) => text(ctx, c, rx + 34 + j * cw + cw / 2, fy + 22, MUTED, 11.5, "center", 700));
      RESREP.kept.forEach((j, i) => text(ctx, `${j + 1}`, rx + 22, fy + 32 + i * ch + ch / 2, INK, 11.5, "center", 800));
      wGrid(ctx, RESREP.merged.W1, rx + 34, fy + 32, cw, ch, { numbers: true, max: Math.max(...RESREP.merged.W1.flat().map(Math.abs)) });
      tag(ctx, `${T.foldNote} ${RESREP.kept.map((j) => j + 1).join(", ")}${T.unitSuffix}`, rx, fy + 32 + 4 * ch + 18, MUTED, 11.5, "left", 600);
    } else {
      const lines = si === RR_LAST ? [T.ready] : [T.forgetting, T.remembering];
      lines.forEach((s2, i) => tag(ctx, s2, rx, fy + i * 22, i === 0 && si !== RR_LAST ? WNEG : i === 1 ? WPOS : MUTED, 12, "left", 700));
    }
    timeline(ctx, f, t, rx + 8, h - (wide ? 40 : 28), rw - 16, RESREP.snaps.map((q) => `${q.step}`), si, (j) => { setSi(j); if (j !== RR_LAST) setFolded(false); }, T.hint, T.step);
  });
  return (
    <Figure canvasRef={ref} props={props} h={390} hm={630}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={folded && si === RR_LAST ? "on" : ""} onClick={() => { setSi(RR_LAST); setFolded((v) => !(v && si === RR_LAST)); }}>{T.fold}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · write unit 1 bigger or smaller: |W| changes its mind, Wanda not */
/* ------------------------------------------------------------------ */

type Meth = "mag" | "wanda";
const CACHE = new Map<string, ReturnType<typeof pruneAtScale>>();
const atScale = (m: Meth, lc: number) => {
  const q = Math.round(lc * 40) / 40, key = `${m}${q}`;
  if (!CACHE.has(key)) CACHE.set(key, pruneAtScale(m, 10 ** q));
  return CACHE.get(key)!;
};

export function WandaFig() {
  const T = pruneFig.wanda;
  const [lc, setLc] = useState(0);
  const [m, setM] = useState<Meth>("mag");
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, R = atScale(m, lc), Rm = atScale("mag", lc), Rw = atScale("wanda", lc), c = 10 ** lc;
    // the eight input lengths, log scale
    const A: Box = wide ? { x: 76, y: 44, w: 360, h: 150, x0: 0, x1: 8, y0: 0, y1: 3 } : { x: 54, y: 40, w: w - 68, h: 130, x0: 0, x1: 8, y0: 0, y1: 3 };
    tag(ctx, T.norms, A.x - 50, 18, INK, 13, "left", 800);
    chartFrame(ctx, A, [0, 1, 2, 3], (v) => `${10 ** v}`);
    const bw = (A.w / 8) * 0.6;
    for (let j = 0; j < 8; j++) {
      const v = j === RESCALE_UNIT ? H_NORMS[j] * c : H_NORMS[j], cx = bx(A, j + 0.5), top = by(A, clamp(Math.log10(v), 0, 3));
      ctx.save(); ctx.fillStyle = rgba(j === RESCALE_UNIT ? AMB : GREY, 0.75); ctx.fillRect(cx - bw / 2, top, bw, A.y + A.h - top); ctx.restore();
      text(ctx, `${j + 1}`, cx, A.y + A.h + 13, j === RESCALE_UNIT ? AMB : INK, 12, "center", 800);
      if (j === RESCALE_UNIT) {
        tag(ctx, fmt(v, v < 10 ? 1 : 0), cx + bw / 2 + 6, top + 2, AMB, 12, "left", 800);
        grip(ctx, cx, top, AMB, t, f.fresh && !f.reduce);
        if (f.fresh) tag(ctx, T.hint, cx + bw / 2 + 8, top + 22, AMB, 12, "left", 700);
        f.add({ id: "c", x: cx, y: top, r: 24, move: (_, py) => {
          const lv = clamp((A.y + A.h - py) / A.h * 3, 0.1, 2.99), nl = clamp(lv - Math.log10(H_NORMS[RESCALE_UNIT]), -1, 1);
          setLc(Math.round(nl * 40) / 40);
        } });
      }
    }
    // W2 written with this c, and the mask of the chosen rule
    const g = wide ? { x: 96, y: 272, cw: 42, ch: 28 } : { x: 62, y: 236, cw: (w - 74) / 8, ch: 25 };
    tag(ctx, T.table, wide ? 24 : 12, g.y - 26, INK, 12.5, "left", 800);
    for (let j = 0; j < 8; j++) text(ctx, `${j + 1}`, g.x + j * g.cw + g.cw / 2, g.y - 9, j === RESCALE_UNIT ? AMB : MUTED, 11.5, "center", 700);
    PARTS.forEach((p, r) => tag(ctx, p, g.x - 8, g.y + r * g.ch + g.ch / 2, MUTED, 11.5, "right", 600));
    wGrid(ctx, R.W2, g.x, g.y, g.cw, g.ch, { mask: R.mask, numbers: true, max: W2MAX, mark: (_, cc) => (cc === RESCALE_UNIT ? rgba(AMB, 0.55) : null) });

    // readouts
    const rx = wide ? 520 : 12, ry = wide ? 40 : g.y + 5 * g.ch + 30, half = wide ? (w - rx - 30) / 2 : (w - 24) / 2;
    readout(ctx, T.scale, `c = ${fmt(c, c < 1 ? 2 : 1)}`, rx, ry, AMB, wide ? 22 : 18);
    readout(ctx, T.denseAcc, pc1(DENSE_CHECK.acc), rx + half, ry, INK, wide ? 22 : 18);
    const lh = wide ? 64 : 52;
    readout(ctx, T.magAcc, pc1(Rm.correct / 256), rx, ry + lh, m === "mag" ? (Rm.correct < 150 ? WNEG : INK) : MUTED, wide ? 22 : 18);
    readout(ctx, T.wandaAcc, pc1(Rw.correct / 256), rx + half, ry + lh, m === "wanda" ? VIO : MUTED, wide ? 22 : 18);
    readout(ctx, T.col1, `${R.col1} / 5`, rx, ry + 2 * lh, R.col1 >= 4 ? WNEG : INK, wide ? 22 : 18);
    readout(ctx, pruneFig.rareOf, `${R.rare} / ${NRARE}`, rx + half, ry + 2 * lh, R.rare === 0 ? WNEG : INK, wide ? 22 : 18);
    tag(ctx, m === "mag" ? T.magRule : T.wandaRule, rx, ry + 3 * lh + 4, m === "mag" ? AMB : VIO, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={590}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.scale} <b>c = {fmt(10 ** lc, 10 ** lc < 1 ? 2 : 1)}</b></span>
        <input type="range" min={-1} max={1} step={0.025} value={lc} onChange={(e) => setLc(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.rule}>
        <span>{T.rule}</span>
        {(["mag", "wanda"] as Meth[]).map((k) => <button key={k} type="button" className={m === k ? "on" : ""} onClick={() => setM(k)}>{k === "mag" ? T.magBtn : T.wandaBtn}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · SparseGPT's step: refit the kept weights, the cloud snaps on     */
/* ------------------------------------------------------------------ */

export function ReconFig() {
  const T = pruneFig.recon;
  const [row, setRow] = useState(4);
  const [refit, setRefit] = useState(false);
  const ease = useEaser(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, e = ease(refit ? 1 : 0, t, 3, f.reduce);
    const xs = RECON.orig.map((z) => z[row]), ya = RECON.wanda.map((z) => z[row]), yb = RECON.refit.map((z) => z[row]);
    const all = [...xs, ...ya, ...yb], lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.06;
    const side = wide ? h - 70 : w - 64;
    const A: Box = { x: wide ? 70 : 48, y: 30, w: side, h: side, x0: lo - pad, x1: hi + pad, y0: lo - pad, y1: hi + pad };
    const step = Math.max(5, Math.round((hi - lo) / 4 / 5) * 5), ticks: number[] = [];
    for (let v = Math.ceil((lo - pad) / step) * step; v <= hi + pad; v += step) ticks.push(v);
    chartFrame(ctx, A, ticks, (v) => fmt(v, 0), ticks, (v) => fmt(v, 0));
    tag(ctx, `${PARTS[row]} ${T.yName}`, A.x - 40, 14, INK, 12.5, "left", 800);
    tag(ctx, T.xName, A.x + A.w, A.y + A.h + 30, MUTED, 11.5, "right", 600);
    seg(ctx, bx(A, lo - pad), by(A, lo - pad), bx(A, hi + pad), by(A, hi + pad), rgba(GRN, 0.7), 1.6, [5, 4]);
    xs.forEach((x, c) => {
      if (CELL_LABEL[c] === RARE) return;
      disc(ctx, bx(A, x), by(A, lerp(ya[c], yb[c], e)), 2.6, rgba(AMB, 0.5));
    });
    xs.forEach((x, c) => {
      if (CELL_LABEL[c] !== RARE) return;
      disc(ctx, bx(A, x), by(A, lerp(ya[c], yb[c], e)), c === TRACK_CELL ? 6 : 4, WPOS, "#ffffff", 1.2);
    });
    // readouts
    const rx = wide ? A.x + A.w + 50 : 14, ry = wide ? 40 : A.y + A.h + 56, rw = wide ? w - rx - 24 : w - 28;
    const gA = rowGap("wanda", row), gB = rowGap("refit", row), lh = wide ? 64 : 52;
    readout(ctx, T.gap, fmt(lerp(gA, gB, e), 2), rx, ry, refit ? GRN : WNEG, wide ? 24 : 20);
    readout(ctx, T.acc, pc1(lerp(LLM_SCORES.wanda.correct, LLM_SCORES.refit.correct, e) / 256), rx + rw / 2, ry, INK, wide ? 24 : 20);
    readout(ctx, pruneFig.rareOf, `${refit ? LLM_SCORES.refit.rare : LLM_SCORES.wanda.rare} / ${NRARE}`, rx, ry + lh, INK, wide ? 24 : 20);
    readout(ctx, T.dense, pc1(DENSE_CHECK.acc), rx + rw / 2, ry + lh, MUTED, wide ? 24 : 20);
    const ly = ry + 2 * lh + 10;
    disc(ctx, rx + 5, ly, 4, WPOS, "#ffffff", 1.2); tag(ctx, T.rareDots, rx + 16, ly, INK, 12, "left", 600);
    disc(ctx, rx + 5, ly + 22, 3, rgba(AMB, 0.6)); tag(ctx, T.otherDots, rx + 16, ly + 22, INK, 12, "left", 600);
    seg(ctx, rx, ly + 44, rx + 12, ly + 44, rgba(GRN, 0.8), 1.6, [4, 3]); tag(ctx, T.diag, rx + 16, ly + 44, INK, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <button type="button" className={!refit ? "on" : ""} onClick={() => setRefit(false)}>{T.asIs}</button>
        <button type="button" className={refit ? "on" : ""} onClick={() => setRefit(true)}>{T.refit}</button>
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.row}>
        <span>{T.row}</span>
        {PARTS.map((p, i) => <button key={p} type="button" className={row === i ? "on" : ""} onClick={() => setRow(i)}>{p}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · what each method shrinks: one box per weight, area = its bits   */
/* ------------------------------------------------------------------ */

type VKey = "dense" | "csr50" | "w24" | "units4" | "q8" | "q4" | "kd";
const VK: VKey[] = ["dense", "csr50", "w24", "units4", "q8", "q4", "kd"];
const W1T = DENSE.W1[0].map((_, r) => DENSE.W1.map((row) => row[r]));
const KEEP4 = [0, 1, 2, 3, 4, 5, 6, 7].filter((j) => !L1_ORDER.slice(0, 4).includes(j));
const M1T = (() => { const m = magMask(DENSE.W1, 0.5); return m[0].map((_, r) => m.map((row) => row[r])); })();
const M2 = magMask(DENSE.W2, 0.5), M24 = mask24(DENSE.W2);
const Q8T = NET_Q8.W1[0].map((_, r) => NET_Q8.W1.map((row) => row[r])), Q4T = NET_Q4.W1[0].map((_, r) => NET_Q4.W1.map((row) => row[r]));
/** Bits of the weight at row r (0..2 = W1ᵀ, 3..7 = W2) and column j under a variant, 0 if not stored. */
function cellBits(k: VKey, r: number, j: number): number {
  const w1 = r < 3;
  if (k === "csr50") return (w1 ? M1T[r][j] : M2[r - 3][j]) ? 16 : 0;
  if (k === "w24") return w1 || M24[r - 3][j] ? 16 : 0;
  if (k === "units4" || k === "kd") return KEEP4.includes(j) ? 16 : 0;
  if (k === "q8") return 8;
  if (k === "q4") return 4;
  return 16;
}
const cellValue = (k: VKey, r: number, j: number) => (k === "q8" ? (r < 3 ? Q8T[r][j] : NET_Q8.W2[r - 3][j]) : k === "q4" ? (r < 3 ? Q4T[r][j] : NET_Q4.W2[r - 3][j]) : r < 3 ? W1T[r][j] : DENSE.W2[r - 3][j]);
/** The stored bits split into values, index, row pointers and scales. */
const SEGS: Record<VKey, number[]> = {
  dense: [1024, 0, 0, 0], csr50: [512, 512, 240, 0], w24: [704, 40, 0, 0], units4: [512, 0, 0, 0], q8: [512, 0, 0, 208], q4: [256, 0, 0, 208], kd: [512, 0, 0, 0],
};
const SEG_COL = [rgba(WPOS, 0.6), rgba(GREY, 0.8), rgba(INK, 0.55), rgba(VIO, 0.6)];

export function AreaFig() {
  const T = pruneFig.area;
  const [k, setK] = useState<VKey>("dense");
  const sides = useRef<number[]>(Array.from({ length: 64 }, () => 1));
  const xs = useRef<number[]>(Array.from({ length: 8 }, (_, j) => j));
  const last = useRef(-1);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, dt = last.current < 0 ? 1 : clamp(t - last.current, 0, 0.1), sp = f.reduce ? 1 : Math.min(1, dt * 5);
    last.current = t;
    const narrow = k === "units4" || k === "kd";
    xs.current = xs.current.map((x, j) => lerp(x, narrow && KEEP4.includes(j) ? KEEP4.indexOf(j) : j, sp));
    const S = wide ? 38 : (w - 74) / 8, gx = wide ? 84 : 62, gy = wide ? 44 : 40, gap = 18;
    const rowY = (r: number) => gy + r * S + (r >= 3 ? gap : 0);
    tag(ctx, T.w1t, 12, gy - 18, INK, 12, "left", 800);
    tag(ctx, T.w2, 12, rowY(3) - 9, INK, 12, "left", 800);
    ["R", "G", "B"].forEach((s, r) => tag(ctx, s, gx - 8, rowY(r) + S / 2, MUTED, 11.5, "right", 700));
    PARTS.forEach((s, r) => tag(ctx, s, gx - 8, rowY(3 + r) + S / 2, MUTED, 11.5, "right", 600));
    for (let j = 0; j < 8; j++) for (let r = 0; r < 8; r++) {
      const id = r * 8 + j, target = Math.sqrt(cellBits(k, r, j) / 16);
      sides.current[id] = lerp(sides.current[id], target, sp);
      const sd = sides.current[id] * (S - 6), cx = gx + xs.current[j] * S + S / 2, cy = rowY(r) + S / 2;
      ctx.save();
      ctx.strokeStyle = "rgba(15,23,42,0.08)"; ctx.lineWidth = 1; ctx.strokeRect(gx + j * S + 0.5, rowY(r) + 0.5, S - 1, S - 1);
      if (sd > 0.8) {
        const v = cellValue(k, r, j);
        ctx.fillStyle = k === "kd" ? rgba(GREY, 0.55) : rgba(v >= 0 ? WPOS : WNEG, 0.2 + 0.5 * Math.min(1, Math.abs(v) / Math.max(W1MAX, W2MAX)));
        ctx.fillRect(cx - sd / 2, cy - sd / 2, sd, sd);
        // index tags: a 16-bit column number for CSR, 2 bits of position for 2:4
        const tagW = k === "csr50" ? sd * 0.5 : k === "w24" && r >= 3 ? sd * 0.125 : 0;
        if (tagW > 0 && sd > S * 0.5) { ctx.fillStyle = k === "csr50" ? rgba(GREY, 0.9) : rgba(AMB, 0.9); ctx.fillRect(cx + sd / 2 - tagW, cy + sd / 2 - 7, tagW, 7); }
      }
      ctx.restore();
    }
    if (k === "q8" || k === "q4") for (let r = 0; r < 8; r++) { disc(ctx, gx + 8 * S + 10, rowY(r) + S / 2, 4, rgba(VIO, 0.8)); }
    if (k === "q8" || k === "q4") tag(ctx, T.scale, gx + 8 * S + 14, rowY(7) + S + 14, VIO, 11.5, "right", 700);

    // the storage bar and the readouts
    const rx = wide ? 470 : 12, ry = wide ? 44 : rowY(7) + S + 34, rw = wide ? w - rx - 26 : w - 24;
    const total = SEGS[k].reduce((a, b) => a + b, 0), full = rw - 70, sc = full / (1.3 * TOY_BITS.dense);
    tag(ctx, T.bits, rx, ry, MUTED, 12, "left", 600);
    let cx = rx;
    SEGS[k].forEach((b, i) => { if (b > 0) { ctx.save(); ctx.fillStyle = SEG_COL[i]; ctx.fillRect(cx, ry + 14, b * sc, 18); ctx.restore(); cx += b * sc; } });
    seg(ctx, rx + TOY_BITS.dense * sc, ry + 8, rx + TOY_BITS.dense * sc, ry + 38, rgba(INK, 0.55), 1.2, [3, 3]);
    tag(ctx, pc1(total / TOY_BITS.dense).replace(".0%", "%"), cx + 8, ry + 23, total > TOY_BITS.dense ? WNEG : INK, 14, "left", 800);
    let lx = rx;
    const segNames = [T.sv, T.si, T.sp, T.ss];
    SEGS[k].forEach((b, i) => { if (b > 0) { seg(ctx, lx, ry + 50, lx + 12, ry + 50, SEG_COL[i], 6); tag(ctx, segNames[i], lx + 16, ry + 50, MUTED, 11.5, "left", 600); lx += 34 + textWidth(ctx, segNames[i], 11.5, 600); } });
    const V = VARIANTS[VK.indexOf(k)], lh = wide ? 58 : 50;
    readout(ctx, T.acc, pc1(V.acc), rx, ry + 76, V.acc < 0.9 ? WNEG : INK, wide ? 22 : 18);
    readout(ctx, pruneFig.rareOf, `${V.rare} / ${NRARE}`, rx + rw / 2, ry + 76, V.rare < NRARE - 2 ? WNEG : INK, wide ? 22 : 18);
    const info = T.rows[VK.indexOf(k)];
    [T.reduces, T.needs, T.faster].forEach((name, i) => {
      const y = ry + 76 + lh + 8 + i * (wide ? 40 : 38);
      tag(ctx, name, rx, y, MUTED, 11.5, "left", 600);
      tag(ctx, info[i], rx, y + 18, INK, wide ? 13 : 12, "left", 700);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.method}>
        {VK.map((v, i) => <button key={v} type="button" className={k === v ? "on" : ""} onClick={() => setK(v)}>{T.names[i]}</button>)}
      </div>
    </Figure>
  );
}
