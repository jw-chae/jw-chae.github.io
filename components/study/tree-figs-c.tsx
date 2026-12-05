"use client";

/** Trees essay figures for 07 (LightGBM: histogram bins, GOSS, leaf-wise growth) and 08 (trees against a smooth, rotation-invariant learner). */

import { useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { Figure } from "./fig-frame";
import { INK, MUTED, clamp, disc, fmt, rgba, seg, tag, text } from "./fig-kit";
import { treeFig } from "./tree-essay-copy";
import {
  DOM, GOSS_A, GOSS_BS, KNN, LEAVES_MAX, NEAR, NOISE_K, ROT_DEG, SLICE_T, SLICE_GRID, SMOOTH_LS, TAB_PROBE, argmaxGain, fmtT, getBig, getGossBase,
  getGrowth, getJumpData, getRotKern, getTabData, gossLoss, jumpReady, jumpRow, noiseNear, noiseReady, noiseRow, rotEdge, rotReady, rotRow,
  sampleRows, varGainBinned, varGainExact, varGainWeighted, boxes,
} from "./tree-essay-math";
import { C, axes, bar, chart, classCol, cuts, minus, pending, poly, row, shade, tableAxes, tablePlane, useTreeFig, wrap } from "./tree-figkit";

const pct1 = (v: number) => `${(v * 100).toFixed(1)}%`;
/** A rain threshold as the largest 0.1 mm value on its yes side. */
const mmAt = (v: number) => (Math.floor(v * 10 + 1e-6) / 10).toFixed(1);

/* ------------------------------------------------------------------ */
/* 07a · Histogram bins: fewer thresholds, nearly the same split         */
/* ------------------------------------------------------------------ */

const BINS = [4, 8, 16, 32, 64, 255];

export function HistFig() {
  const T = treeFig.hist;
  const [bi, setBi] = useState(1);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.05);
  const ex = useRef<{ thr: number; gain: number }[] | null>(null);
  const { ref, props } = useTreeFig((ctx, w, h) => {
    if (!inView) { pending(ctx, w, h, T.wait); return; }
    const wide = w >= 620, { d, g0 } = getBig();
    if (!ex.current) ex.current = varGainExact(d.X, g0, 0);
    const exact = ex.current, best = argmaxGain(exact), B = BINS[bi], bin = varGainBinned(d.X, g0, 0, B), bb = argmaxGain(bin.out);
    const cx = wide ? 60 : 46, cw = wide ? w * 0.66 - 76 : w - 62, ch = wide ? h * 0.56 : 200;
    const Ch = chart(ctx, cx, 30, cw, ch, { x0: -0.5, x1: 19.5, y0: 0, y1: 580, xt: [0, 5, 10, 15], yt: [0, 200, 400], xl: T.xl, yl: T.yl });
    // bins as alternating bands
    const edges = [-0.5, ...bin.edges, 19.5];
    ctx.save(); ctx.beginPath(); ctx.rect(Ch.x, Ch.y, Ch.w, Ch.h); ctx.clip();
    for (let k = 0; k + 1 < edges.length; k++) if (k % 2 === 0) { ctx.fillStyle = "rgba(194,115,0,0.06)"; ctx.fillRect(Ch.X(edges[k]), Ch.y, Ch.X(edges[k + 1]) - Ch.X(edges[k]), Ch.h); }
    ctx.restore();
    poly(ctx, exact.map((e) => [Ch.X(e.thr), Ch.Y(e.gain)] as [number, number]), rgba(INK, 0.55), 1.3);
    bin.out.forEach((e) => disc(ctx, Ch.X(e.thr), Ch.Y(e.gain), B > 64 ? 1.8 : 3.6, C.gold));
    seg(ctx, Ch.X(best.thr), Ch.y, Ch.X(best.thr), Ch.y + Ch.h, "rgba(31,36,48,0.35)", 1, [3, 3]);
    tag(ctx, `${T.exactBest} ≤ ${mmAt(best.thr)}${T.min}`, Ch.X(best.thr) + 6, Ch.y + 10, INK, 11.5, "left", 700);
    disc(ctx, Ch.X(bb.thr), Ch.Y(bb.gain), 6.5, null, C.gold, 2.2);
    // the histogram itself: rows and gradient sums per bin
    const hy = Ch.y + Ch.h + (wide ? 54 : 76), hh = wide ? h - hy - 30 : 90;
    wrap(ctx, T.histHead, Ch.x, hy - (wide ? 8 : 30), wide ? Ch.w : w - Ch.x - 10, MUTED, 11.5, 15, 700);
    const maxN = Math.max(...bin.cnt);
    for (let k = 0; k + 1 < edges.length; k++) {
      const x0 = Ch.X(edges[k]) + 0.5, x1 = Ch.X(edges[k + 1]) - 0.5, bh = (bin.cnt[k] / maxN) * (hh - 6), mg = bin.cnt[k] ? -bin.sum[k] / bin.cnt[k] : 0;
      ctx.fillStyle = mg >= 0 ? rgba(C.rich, Math.min(0.75, 0.15 + 0.02 * mg)) : rgba(C.cheap, Math.min(0.75, 0.15 - 0.02 * mg));
      ctx.fillRect(x0, hy + hh - bh, Math.max(1, x1 - x0), bh);
    }
    // readout
    const x0 = wide ? w * 0.66 + 4 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 44 : hy + hh + 34;
    tag(ctx, `${B} ${T.binsUnit}`, x0, y, C.gold, 18, "left", 800);
    y += 30;
    row(ctx, x0, y, pw, T.cands, `${exact.length} → ${bin.out.length}`);
    row(ctx, x0, y + 22, pw, T.binBest, `≤ ${mmAt(bb.thr)}${T.min}`, C.gold);
    row(ctx, x0, y + 44, pw, T.ratio, `${Math.round((100 * bb.gain) / best.gain)}%`, bb.gain / best.gain > 0.995 ? C.tree : C.gold);
    y += 76;
    if (wide) wrap(ctx, T.note, x0, y, pw, MUTED, 12, 17, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={560} wrapRef={wrapRef}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.bins} <b>{BINS[bi]}</b></span>
        <input type="range" min={0} max={BINS.length - 1} step={1} value={bi} onChange={(e) => setBi(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07b · GOSS: keep the large gradients, sample the rest                 */
/* ------------------------------------------------------------------ */

export function GossFig() {
  const T = treeFig.goss;
  const [goss, setGoss] = useState(0);
  const [bi, setBi] = useState(1);
  const [seed, setSeed] = useState(0);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.05);
  const { ref, props } = useTreeFig((ctx, w, h) => {
    if (!inView) { pending(ctx, w, h, T.wait); return; }
    const wide = w >= 620, base = getGossBase(), b = GOSS_BS[bi], n = base.g.length;
    const wts = sampleRows(GOSS_A, b, 5000 + seed, goss === 0), est = varGainWeighted(wts);
    const best = base.best, pick = est.reduce((bi2, v, j) => (v.gain > est[bi2].gain ? j : bi2), 0), lost = (best.gain - base.exact[pick].gain) / best.gain;
    // rows sorted by |g|
    const sx = wide ? 60 : 46, sw = wide ? w * 0.66 - 76 : w - 62, sy = 34, sh = 54;
    tag(ctx, T.strip, sx, sy - 14, MUTED, 11.5, "left", 700);
    const gmax = Math.abs(base.g[base.byG[0]]);
    ctx.save();
    base.byG.forEach((i, r) => {
      const x = sx + (r / n) * sw, v = Math.sqrt(Math.abs(base.g[i]) / gmax) * sh, wv = wts[i];
      ctx.fillStyle = wv === 0 ? "rgba(31,36,48,0.12)" : goss === 0 && r < GOSS_A * n ? C.gold : goss === 0 ? C.cheap : C.kern;
      ctx.fillRect(x, sy + sh - v, Math.max(0.6, sw / n), Math.max(v, wv > 0 ? 2 : 0.5));
    });
    ctx.restore();
    if (goss === 0) {
      seg(ctx, sx + GOSS_A * sw, sy - 4, sx + GOSS_A * sw, sy + sh, rgba(C.gold, 0.8), 1.2, [3, 3]);
      tag(ctx, T.top, sx + GOSS_A * sw + 4, sy + 2, C.gold, 11.5, "left", 700);
    }
    // gain along area, as a share of the exact best
    const cy = sy + sh + 44, ch = wide ? h - cy - 44 : 190;
    const Ch = chart(ctx, sx, cy, sw, ch, { x0: -5, x1: 22, y0: 0, y1: 2.5, xt: [-5, 0, 5, 10, 15, 20], yt: [0, 1, 2], xl: T.xl, yl: T.yl, fx: minus, fy: (v) => `${Math.round(v * 100)}%` });
    ctx.save(); ctx.beginPath(); ctx.rect(Ch.x, Ch.y, Ch.w, Ch.h); ctx.clip();
    poly(ctx, base.exact.map((e) => [Ch.X(e.thr), Ch.Y(e.gain / best.gain)] as [number, number]), rgba(INK, 0.7), 1.4);
    poly(ctx, est.map((e) => [Ch.X(e.thr), Ch.Y(e.gain / best.gain)] as [number, number]), goss === 0 ? C.gold : C.kern, 1.8);
    ctx.restore();
    disc(ctx, Ch.X(best.thr), Ch.Y(1), 4.5, INK);
    const flipB = Ch.X(best.thr) + 130 > Ch.x + Ch.w;
    tag(ctx, `${T.allBest} ${fmtT(best.thr)}°C`, Ch.X(best.thr) + (flipB ? -7 : 7), Ch.Y(1) - 10, INK, 11.5, flipB ? "right" : "left", 700);
    const pe = est[pick];
    disc(ctx, Ch.X(pe.thr), Ch.Y(Math.min(2.48, pe.gain / best.gain)), 5.5, goss === 0 ? C.gold : C.kern, "#ffffff", 1.5);
    // readout
    const x0 = wide ? w * 0.66 + 4 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 40 : Ch.y + Ch.h + 46;
    tag(ctx, T.methods[goss], x0, y, goss === 0 ? C.gold : C.kern, 15, "left", 800);
    y += 26;
    row(ctx, x0, y, pw, T.used, `${Math.round((GOSS_A + b) * n)} / ${n}`);
    row(ctx, x0, y + 22, pw, T.picked, `${T.area} ≤ ${fmtT(pe.thr)}°C`, goss === 0 ? C.gold : C.kern);
    row(ctx, x0, y + 44, pw, T.lost, pct1(lost), goss === 0 ? C.gold : C.kern);
    y += 82;
    const avg = gossLoss(b);
    tag(ctx, T.avgHead, x0, y, INK, 12.5, "left", 700);
    y += 26;
    const vmax = Math.max(avg.goss, avg.uni, 0.05) * 1.15;
    bar(ctx, x0, y, pw, 9, avg.goss, vmax, C.gold, T.methods[0], pct1(avg.goss));
    bar(ctx, x0, y + 34, pw, 9, avg.uni, vmax, C.kern, T.methods[1], pct1(avg.uni));
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={600} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.method}>
        <span>{T.method}</span>
        {T.methods.map((nm, i) => <button key={nm} type="button" className={goss === i ? "on" : ""} onClick={() => setGoss(i)}>{nm}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>b <b>{GOSS_BS[bi]}</b> ({T.aIs})</span>
        <input type="range" min={0} max={GOSS_BS.length - 1} step={1} value={bi} onChange={(e) => setBi(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => setSeed((s) => s + 1)}>{T.again}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07c · Level-wise against leaf-wise at the same leaf count             */
/* ------------------------------------------------------------------ */

export function LeafWiseFig() {
  const T = treeFig.leafwise;
  const [L, setL] = useState(4);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.05);
  const rates = useRef(new Map<string, number>());
  const { ref, props } = useTreeFig((ctx, w, h) => {
    if (!inView) { pending(ctx, w, h, T.wait); return; }
    const wide = w >= 620, G = getGrowth(), { d } = getBig();
    const gap = wide ? 40 : 34, pwid = (w - (wide ? 70 : 52) - gap) / 2, ph = wide ? h - 150 : Math.min(240, pwid * 1.35);
    [G.level, G.leaf].forEach((hist, s) => {
      const P = tablePlane((wide ? 50 : 38) + s * (pwid + gap), 46, pwid, ph);
      const st = hist[Math.min(L, hist.length) - 1], prev = hist[Math.max(0, Math.min(L, hist.length) - 2)];
      axes(ctx, P, { xt: [0, 10, 20], yt: [0, 10, 20], size: 11, xl: T.xl, yl: T.yl });
      st.leaves.forEach((lf) => {
        const key = lf.box.join(",");
        let rate = rates.current.get(key);
        if (rate === undefined) {
          let nn = 0, pos = 0;
          d.X.forEach((x, i) => { if (x[0] > lf.box[0] && x[0] <= lf.box[1] && x[1] > lf.box[2] && x[1] <= lf.box[3]) { nn++; pos += d.y[i]; } });
          rate = nn ? pos / nn : 0;
          rates.current.set(key, rate);
        }
        const x0 = P.X(Math.max(lf.box[0], P.d[0])), x1 = P.X(Math.min(lf.box[1], P.d[1])), y0 = P.Y(Math.min(lf.box[3], P.d[3])), y1 = P.Y(Math.max(lf.box[2], P.d[2]));
        ctx.fillStyle = rate >= 0.5 ? rgba(C.rich, 0.08 + 0.3 * (rate - 0.5)) : rgba(C.cheap, 0.08 + 0.3 * (0.5 - rate));
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.save(); ctx.strokeStyle = C.line; ctx.lineWidth = 1.3; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
        if (x1 - x0 > 30 && y1 - y0 > 18) text(ctx, `${Math.round(rate * 100)}%`, (x0 + x1) / 2, (y0 + y1) / 2, classCol(rate >= 0.5 ? 1 : 0), 11, "center", 700);
      });
      // the newest split in gold
      const fresh = st.leaves.filter((lf) => !prev.leaves.some((p) => p.box.join(",") === lf.box.join(",")));
      if (L > 1 && fresh.length === 2) {
        const [a, bx] = fresh, vertical = a.box[1] === bx.box[0] || bx.box[1] === a.box[0];
        if (vertical) { const xv = a.box[1] === bx.box[0] ? a.box[1] : bx.box[1]; seg(ctx, P.X(xv), P.Y(Math.min(a.box[3], DOM[3])), P.X(xv), P.Y(Math.max(a.box[2], DOM[2])), C.gold, 2.6); }
        else { const yv = a.box[3] === bx.box[2] ? a.box[3] : bx.box[3]; seg(ctx, P.X(Math.max(a.box[0], DOM[0])), P.Y(yv), P.X(Math.min(a.box[1], DOM[1])), P.Y(yv), C.gold, 2.6); }
      }
      const depth = Math.max(...st.leaves.map((lf) => lf.depth)), share = (s === 0 ? G.levelShare : G.leafShare)[Math.min(L, hist.length) - 1];
      tag(ctx, T.names[s], P.x, 22, INK, 13.5, "left", 800);
      tag(ctx, `${T.depth} ${depth}`, P.x + P.w, 22, MUTED, 12, "right", 700);
      tag(ctx, `${T.explained} ${Math.round(share * 100)}%`, P.x, P.y + P.h + 30, s === 0 ? INK : C.gold, 13, "left", 800);
    });
    if (wide) wrap(ctx, T.note, 50, h - 40, w - 100, MUTED, 12, 17, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={320} wrapRef={wrapRef}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.leaves} <b>{L}</b></span>
        <input type="range" min={2} max={LEAVES_MAX} step={1} value={L} onChange={(e) => setL(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08a · Smooth the target first: the trees lose their edge              */
/* ------------------------------------------------------------------ */

export function JumpFig() {
  const T = treeFig.jump;
  const [j, setJ] = useState(0);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.05);
  const last = useRef(0);
  const { ref, props } = useTreeFig((ctx, w, h, t) => {
    if (!inView) { pending(ctx, w, h, T.wait); return; }
    const wide = w >= 620, D = getJumpData(), R = jumpRow(j);
    // fill the other smoothing levels one at a time
    if (t - last.current > 0.25) { const miss = SMOOTH_LS.findIndex((_, q) => !jumpReady(q)); if (miss >= 0) { jumpRow(miss); last.current = t; } }
    const cx = wide ? 60 : 46, cw = wide ? w * 0.64 - 76 : w - 62, ch = wide ? h - 76 : 250;
    const Ch = chart(ctx, cx, 30, cw, ch, { x0: -0.5, x1: 19.5, y0: 84, y1: 192, xt: [0, 5, 10, 15], yt: [100, 120, 140, 160, 180], xl: T.xl, yl: T.yl });
    ctx.save(); ctx.beginPath(); ctx.rect(Ch.x, Ch.y, Ch.w, Ch.h); ctx.clip();
    D.x.forEach((xv, i) => disc(ctx, Ch.X(xv), Ch.Y(D.y[i]), 2.6, j > 0 ? "rgba(31,36,48,0.18)" : "rgba(31,36,48,0.45)"));
    if (j > 0) D.x.forEach((xv, i) => disc(ctx, Ch.X(xv), Ch.Y(R.ys[i]), 2.6, rgba(INK, 0.75)));
    ctx.restore();
    poly(ctx, SLICE_GRID.map((m, k) => [Ch.X(m), Ch.Y(D.truth[k])] as [number, number]), "rgba(31,36,48,0.6)", 1.4, [5, 4]);
    poly(ctx, SLICE_GRID.map((m, k) => [Ch.X(m), Ch.Y(R.kern[k])] as [number, number]), C.kern, 2.6);
    poly(ctx, SLICE_GRID.map((m, k) => [Ch.X(m), Ch.Y(R.tree[k])] as [number, number]), C.tree, 2.6);
    seg(ctx, Ch.X(NEAR - 0.05), Ch.y, Ch.X(NEAR - 0.05), Ch.y + Ch.h, "rgba(15,23,42,0.15)", 1, [2, 4]);
    tag(ctx, T.station, Ch.X(NEAR) + 4, Ch.y + 10, MUTED, 11.5, "left", 700);
    // readout
    const x0 = wide ? w * 0.64 + 4 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 40 : Ch.y + Ch.h + 46;
    tag(ctx, `ℓ = ${fmt(SMOOTH_LS[j], 1)}${T.min}`, x0, y, INK, 16, "left", 800);
    tag(ctx, `${T.slice} ${SLICE_T}°C`, x0 + pw, y, MUTED, 12, "right", 700);
    y += 34;
    const vmax = 48;
    bar(ctx, x0, y, pw, 9, R.treeErr, vmax, C.tree, T.tree, fmt(R.treeErr, 1));
    bar(ctx, x0, y + 36, pw, 9, R.kernErr, vmax, C.kern, T.kern, fmt(R.kernErr, 1));
    y += 62;
    seg(ctx, x0, y, x0 + 22, y, "rgba(31,36,48,0.6)", 1.4, [5, 4]);
    tag(ctx, T.truth, x0 + 30, y, MUTED, 11.5, "left", 600);
    y += 24;
    tag(ctx, T.mseHead, x0, y, MUTED, 11.5, "left", 700);
    const M2 = chart(ctx, x0 + 30, y + 16, pw - 34, wide ? h - y - 60 : 110, { x0: 0, x1: 3, y0: 0, y1: 48, xt: [0, 1, 2, 3], yt: [0, 20, 40], xl: "ℓ" });
    [C.tree, C.kern].forEach((col, s) => {
      const pts: [number, number][] = [];
      SMOOTH_LS.forEach((ls, q) => { if (jumpReady(q)) { const rr = jumpRow(q); pts.push([M2.X(ls), M2.Y(s === 0 ? rr.treeErr : rr.kernErr)]); } });
      poly(ctx, pts, col, 2);
      pts.forEach(([a, bb]) => disc(ctx, a, bb, 2.4, col));
    });
    seg(ctx, M2.X(SMOOTH_LS[j]), M2.y, M2.X(SMOOTH_LS[j]), M2.y + M2.h, "rgba(15,23,42,0.3)", 1, [3, 3]);
  });
  return (
    <Figure canvasRef={ref} props={props} h={390} hm={640} wrapRef={wrapRef}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.smooth} <b>{fmt(SMOOTH_LS[j], 1)}</b></span>
        <input type="range" min={0} max={SMOOTH_LS.length - 1} step={1} value={j} onChange={(e) => setJ(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08b · Noise columns: the neighbours scatter, the trees do not care    */
/* ------------------------------------------------------------------ */

export function NoiseFig() {
  const T = treeFig.noise;
  const [j, setJ] = useState(0);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.05);
  const last = useRef(0);
  const nearMemo = useRef(new Map<number, number[]>());
  const { ref, props } = useTreeFig((ctx, w, h, t) => {
    if (!inView) { pending(ctx, w, h, T.wait); return; }
    const wide = w >= 620, D = getTabData(), k = NOISE_K[j], R = noiseRow(j);
    if (t - last.current > 0.3) { const miss = NOISE_K.findIndex((_, q) => !noiseReady(q)); if (miss >= 0) { noiseRow(miss); last.current = t; } }
    let near = nearMemo.current.get(k);
    if (!near) { near = noiseNear(k); nearMemo.current.set(k, near); }
    // the table's columns
    const tx = wide ? 52 : 44;
    const P = wide ? tablePlane(52, 58, w * 0.54 - 64, h - 102) : tablePlane(44, 54, w - 58, 230);
    let cxp = tx;
    [T.cols[0], T.cols[1]].forEach((c) => { tag(ctx, c, cxp, 22, INK, 12, "left", 800); cxp += c.length * 12 + 18; });
    const cellW = Math.max(3, Math.min(9, (P.x + P.w - cxp) / 21 - 1.5));
    for (let q = 0; q < k; q++) { ctx.fillStyle = "rgba(31,36,48,0.28)"; ctx.fillRect(cxp + q * (cellW + 1.5), 16, cellW, 12); }
    if (k) tag(ctx, `+${k} ${T.noiseCols}`, cxp + k * (cellW + 1.5) + 6, 22, MUTED, 11.5, "left", 700);
    tableAxes(ctx, P, T.xl, T.yl);
    D.tr.X.forEach((x, i) => disc(ctx, P.X(x[0]), P.Y(x[1]), 2.4, rgba(classCol(D.tr.y[i]), 0.55)));
    const p = D.tr.X[TAB_PROBE];
    near.forEach((i) => { const q = D.tr.X[i]; seg(ctx, P.X(p[0]), P.Y(p[1]), P.X(q[0]), P.Y(q[1]), rgba(C.kern, 0.75), 1.6); disc(ctx, P.X(q[0]), P.Y(q[1]), 4.5, C.kern, "#ffffff", 1.3); });
    disc(ctx, P.X(p[0]), P.Y(p[1]), 7, C.gold, "#ffffff", 2);
    tag(ctx, T.probe, P.X(p[0]) - 10, P.Y(p[1]) - 14, C.gold, 12, "right", 800);
    // readout
    const x0 = wide ? w * 0.54 + 8 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 46 : P.y + P.h + 46;
    tag(ctx, `${T.near} ${KNN}${T.unit} ${T.nearUnit}`, x0, y, C.kern, 12.5, "left", 800);
    tag(ctx, near.map((i) => `${fmt(D.tr.X[i][0], 1)}·${fmtT(D.tr.X[i][1])}`).join("  "), x0, y + 20, MUTED, 11, "left", 600);
    y += 52;
    const vmax = 0.2;
    bar(ctx, x0, y, pw, 9, R.treeErr, vmax, C.tree, T.tree, pct1(R.treeErr));
    bar(ctx, x0, y + 36, pw, 9, R.kernErr, vmax, C.kern, T.kern, pct1(R.kernErr));
    y += 62;
    tag(ctx, `${T.noiseSplit} ${R.noiseSplits}/${R.splits} · ${T.gainShare} ${Math.round(R.noiseGain * 100)}%`, x0, y, MUTED, 11.5, "left", 700);
    y += 24;
    const M2 = chart(ctx, x0 + 30, y + 10, pw - 34, wide ? h - y - 50 : 110, { x0: 0, x1: 20, y0: 0, y1: 0.2, xt: [0, 5, 10, 15, 20], yt: [0, 0.1, 0.2], xl: T.kAxis, fy: (v) => `${Math.round(v * 100)}%` });
    [C.tree, C.kern].forEach((col, s) => {
      const pts: [number, number][] = [];
      NOISE_K.forEach((kk, q) => { if (noiseReady(q)) { const rr = noiseRow(q); pts.push([M2.X(kk), M2.Y(s === 0 ? rr.treeErr : rr.kernErr)]); } });
      poly(ctx, pts, col, 2);
      pts.forEach(([a, bb]) => disc(ctx, a, bb, 2.4, col));
    });
    seg(ctx, M2.X(k), M2.y, M2.X(k), M2.y + M2.h, "rgba(15,23,42,0.3)", 1, [3, 3]);
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={650} wrapRef={wrapRef}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.k} <b>{NOISE_K[j]}</b></span>
        <input type="range" min={0} max={NOISE_K.length - 1} step={1} value={j} onChange={(e) => setJ(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08c · Rotate a real column into a noise column                        */
/* ------------------------------------------------------------------ */

const RB = 2.6;

export function RotateFig() {
  const T = treeFig.rotate;
  const [j, setJ] = useState(0);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.05);
  const last = useRef(0);
  const { ref, props } = useTreeFig((ctx, w, h, t) => {
    if (!inView) { pending(ctx, w, h, T.wait); return; }
    const wide = w >= 620, R = rotRow(j), kern = getRotKern(), edge = rotEdge(), deg = ROT_DEG[j], th = (deg * Math.PI) / 180;
    if (t - last.current > 0.2) { const miss = ROT_DEG.findIndex((_, q) => !rotReady(q)); if (miss >= 0) { rotRow(miss); last.current = t; } }
    const side = wide ? Math.min(h - 80, w * 0.5 - 70) : Math.min(w - 60, 280);
    const P = tablePlane(wide ? 56 : 44, 34, side, side, [-RB, RB, -RB, RB]);
    axes(ctx, P, { xt: [-2, -1, 0, 1, 2], yt: [-2, -1, 0, 1, 2], xl: T.xl, yl: T.yl, size: 11, fx: minus, fy: minus });
    shade(ctx, P, boxes(R.cart, [-RB, RB, -RB, RB]), (b) => rgba(classCol(b.node.value >= 0.5 ? 1 : 0), 0.1));
    cuts(ctx, P, R.cart, C.line, 1.4, [-RB, RB, -RB, RB]);
    // the true boundary "area = edge", turned by θ: points (c·e − s·u, s·e + c·u)
    const c = Math.cos(th), s = Math.sin(th);
    const p1 = [c * edge - s * -4, s * edge + c * -4], p2 = [c * edge - s * 4, s * edge + c * 4];
    ctx.save(); ctx.beginPath(); ctx.rect(P.x, P.y, P.w, P.h); ctx.clip();
    seg(ctx, P.X(p1[0]), P.Y(p1[1]), P.X(p2[0]), P.Y(p2[1]), C.gold, 2.4, [6, 4]);
    ctx.restore();
    R.pts.forEach((q, i) => disc(ctx, P.X(clamp(q[0], -RB, RB)), P.Y(clamp(q[1], -RB, RB)), 3.6, R.y[i] ? rgba(C.rich, 0.9) : "#ffffff", R.y[i] ? "#ffffff" : C.cheap, 1.6));
    tag(ctx, T.boundary, P.X(c * edge - s * 2.1) + 6, P.Y(s * edge + c * 2.1), C.gold, 11.5, "left", 700);
    // readout
    const x0 = wide ? P.x + P.w + 40 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 46 : P.y + P.h + 48;
    tag(ctx, `θ = ${deg}°`, x0, y, INK, 18, "left", 800);
    y += 32;
    const vmax = 0.2;
    bar(ctx, x0, y, pw, 9, R.treeErr, vmax, C.tree, T.tree, pct1(R.treeErr));
    bar(ctx, x0, y + 36, pw, 9, kern, vmax, C.kern, T.kern, pct1(kern));
    y += 62;
    const M2 = chart(ctx, x0 + 30, y + 12, pw - 34, wide ? h - y - 56 : 120, { x0: 0, x1: 45, y0: 0, y1: 0.2, xt: [0, 15, 30, 45], yt: [0, 0.1, 0.2], xl: "θ (°)", fy: (v) => `${Math.round(v * 100)}%` });
    const pts: [number, number][] = [];
    ROT_DEG.forEach((dg, q) => { if (rotReady(q)) pts.push([M2.X(dg), M2.Y(rotRow(q).treeErr)]); });
    poly(ctx, pts, C.tree, 2);
    pts.forEach(([a, bb]) => disc(ctx, a, bb, 2.4, C.tree));
    seg(ctx, M2.X(0), M2.Y(kern), M2.X(45), M2.Y(kern), C.kern, 2);
    seg(ctx, M2.X(deg), M2.y, M2.X(deg), M2.y + M2.h, "rgba(15,23,42,0.3)", 1, [3, 3]);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={650} wrapRef={wrapRef}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>θ <b>{ROT_DEG[j]}°</b></span>
        <input type="range" min={0} max={ROT_DEG.length - 1} step={1} value={j} onChange={(e) => setJ(Number(e.target.value))} />
      </label>
    </Figure>
  );
}
