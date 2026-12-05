"use client";

/** Generalization figures for 01 (training vs true error), 02 (Hoeffding for one fixed line) and 03 (choosing among k lines). */

import { useMemo, useRef, useState } from "react";
import { INK, MUTED, clamp, clipTo, disc, fmt, grip, plane, rgba, seg, tag, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { boundFig } from "./bound-essay-copy";
import {
  BAYES, BAYES_RISK, N2, POOL, TRAIN, absDevQuantile, bestOfK, coinLabels, erm, hoeffEps, hoeffN, lineThrough, maxDevIndep, mean, pacN,
  poolErrors, predict, rng, samplePts, testSet, trueRisk, unionDraws, unionEps, type Line, type P2, type Pt,
} from "./bound-essay-math";
import { C, axes, axisNames, bar, blobs, chart, clipChart, comma, dot, drawLine, frame, lineEnds, polyline, sides } from "./bound-figkit";

export const B2: Bounds = [-2.4, 2.4, -1.9, 1.9];
const F = boundFig;

/** Two handle points on a line, 25% and 75% of the way across the plane. */
function handlesFor(L: Line): [P2, P2] {
  const e = lineEnds({ X: (u) => u, Y: (v) => v, U: (u) => u, V: (v) => v, k: 1, b: B2 }, L);
  if (!e) return [[-1.5, 0], [1.5, 0]];
  const at = (t: number): P2 => [e[0][0] + t * (e[1][0] - e[0][0]), e[0][1] + t * (e[1][1] - e[0][1])];
  // keep the 매운맛 (+1) side on the left of a → b
  const a = at(0.22), b = at(0.78), Lab = lineThrough(a, b);
  return Lab.w[0] * L.w[0] + Lab.w[1] * L.w[1] >= 0 ? [a, b] : [b, a];
}

/** Legend: 매운맛 disc, 순한맛 square. */
function legend(ctx: Ctx, x: number, y: number) {
  dot(ctx, x + 5, y, 1, 5);
  tag(ctx, F.spicy, x + 15, y, MUTED, 12, "left", 700);
  dot(ctx, x + 66, y, -1, 5);
  tag(ctx, F.mild, x + 76, y, MUTED, 12, "left", 700);
}

/* ------------------------------------------------------------------ */
/* 01a · drag a line: training error vs true error                     */
/* ------------------------------------------------------------------ */

const START: [P2, P2] = [[-2.0, 0.62], [2.0, -0.55]];

export function GapLineFig() {
  const T = F.gapLine;
  const ends = useRef<[P2, P2]>([[...START[0]], [...START[1]]]);
  const [mode, setMode] = useState(0);
  const set = (m: number) => {
    setMode(m);
    if (m === 0) ends.current = [[...START[0]], [...START[1]]];
    if (m === 1) ends.current = handlesFor(erm(TRAIN).line);
    if (m === 2) ends.current = handlesFor(BAYES);
  };
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620;
    const P = wide ? plane(12, 12, w * 0.6 - 18, h - 24, B2) : plane(8, 8, w - 16, Math.round(((w - 16) * 3.8) / 4.8), B2);
    const L = lineThrough(ends.current[0], ends.current[1]);
    ctx.save(); clipTo(ctx, P); sides(ctx, P, L, 0.08); blobs(ctx, P); ctx.restore();
    frame(ctx, P);
    axisNames(ctx, P, F.axisX, F.axisY);
    drawLine(ctx, P, L, INK, 2.4);
    let wrong = 0;
    TRAIN.forEach((p) => { const bad = predict(L, p.x) !== p.y; if (bad) wrong++; dot(ctx, P.X(p.x[0]), P.Y(p.x[1]), p.y, 5.5, 1, bad ? C.bad : null); });
    ends.current.forEach((e, i) => {
      const x = P.X(e[0]), y = P.Y(e[1]);
      grip(ctx, x, y, INK, t, f.fresh && !f.reduce);
      f.add({ id: `e${i}`, x, y, move: (px, py) => {
        const u = clamp(P.U(px), B2[0] + 0.05, B2[1] - 0.05), v = clamp(P.V(py), B2[2] + 0.05, B2[3] - 0.05);
        const other = ends.current[1 - i];
        if (Math.hypot(u - other[0], v - other[1]) > 0.3) { ends.current[i] = [u, v]; if (mode !== 3) setMode(3); }
      } });
    });
    if (f.fresh) { const e = ends.current[0]; tag(ctx, T.hint, P.X(e[0]) + 4, P.Y(e[1]) - 26, INK, 12.5, "left", 700); }
    const R = trueRisk(L), tr = wrong / N2;
    const x0 = wide ? w * 0.6 + 8 : 14, y0 = wide ? 40 : P.Y(B2[2]) + 30, bw = wide ? w - x0 - 70 : w - 96;
    tag(ctx, `${T.train}  ${wrong}/${N2}`, x0, y0, INK, 13.5, "left", 800);
    bar(ctx, x0, y0 + 14, bw, 14, tr, 0.6, INK, fmt(tr, 2));
    tag(ctx, T.truth, x0, y0 + 50, C.truth, 13.5, "left", 800);
    bar(ctx, x0, y0 + 64, bw, 14, R, 0.6, C.truth, fmt(R, 3));
    tag(ctx, `${T.gap} = ${fmt(R - tr, 3)}`, x0, y0 + 102, R - tr > 0 ? C.bad : MUTED, wide ? 15 : 13.5, "left", 800);
    if (wide) {
      dot(ctx, x0 + 5, y0 + 140, 1, 5, 1, C.bad);
      tag(ctx, T.wrong, x0 + 18, y0 + 140, MUTED, 12, "left", 700);
      legend(ctx, x0, y0 + 168);
      tag(ctx, T.note, x0, h - 22, MUTED, 12, "left", 600);
    } else legend(ctx, x0, y0 + 128);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={472}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.show}>
        <span>{T.show}</span>
        {T.btn.map((b, i) => <button key={b} type="button" className={mode === i ? "on" : ""} onClick={() => set(i)}>{b}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b · redraw the training set: ERM's training error is optimistic    */
/* ------------------------------------------------------------------ */

type Draw = { tr: number; R: number; S: Pt[]; L: Line };
const drawSet = (k: number): Draw => { const S = samplePts(N2, 1000 + k), e = erm(S); return { tr: e.errors / N2, R: trueRisk(e.line), S, L: e.line }; };

export function GapRedrawFig() {
  const T = F.gapRedraw;
  const list = useRef<Draw[]>([]);
  const [count, setCount] = useState(0);
  const add = (m: number) => { for (let i = 0; i < m; i++) list.current.push(drawSet(list.current.length)); setCount(list.current.length); };
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, D = list.current, last = D[D.length - 1];
    const P = wide ? plane(12, 30, w * 0.36, h - 60, B2) : plane(8, 26, w - 16, 190, B2);
    tag(ctx, last ? T.erm : T.empty, P.X(B2[0]), P.Y(B2[3]) - 12, last ? INK : MUTED, 12.5, "left", 700);
    ctx.save(); clipTo(ctx, P); blobs(ctx, P, 0.7); if (last) { drawLine(ctx, P, BAYES, C.truth, 1.6, [6, 5]); drawLine(ctx, P, last.L, INK, 2.2); } ctx.restore();
    frame(ctx, P);
    if (last) last.S.forEach((p) => dot(ctx, P.X(p.x[0]), P.Y(p.x[1]), p.y, 4.5, 1, predict(last.L, p.x) !== p.y ? C.bad : null));
    if (last && wide) tag(ctx, T.best, P.X(B2[1]) - 4, P.Y(B2[2]) + 14, C.truth, 12, "right", 700);
    const A = wide ? chart(w * 0.36 + 70, 30, w * 0.64 - 100, h - 74, 0, 0.35, 0, 0.5) : chart(46, P.Y(B2[2]) + 40, w - 64, h - P.Y(B2[2]) - 108, 0, 0.35, 0, 0.5);
    axes(ctx, A, [0, 0.1, 0.2, 0.3], [0, 0.1, 0.2, 0.3, 0.4, 0.5], (v) => fmt(v, 1), (v) => fmt(v, 1), T.x, T.y);
    seg(ctx, A.X(0), A.Y(0), A.X(0.35), A.Y(0.35), "rgba(15,23,42,0.35)", 1.2, [5, 4]);
    tag(ctx, T.diag, A.X(0.35), A.Y(0.35) - 12, MUTED, 11.5, "right", 700);
    seg(ctx, A.X(0), A.Y(BAYES_RISK), A.X(0.35), A.Y(BAYES_RISK), rgba(C.truth, 0.5), 1, [2, 4]);
    D.forEach((d, i) => { const lastOne = i === D.length - 1; ctx.save(); ctx.globalAlpha = lastOne ? 1 : 0.45; dot(ctx, A.X(d.tr + ((i * 37) % 11 - 5) * 0.0012), A.Y(d.R), 1, lastOne ? 5.5 : 3.4, 1, lastOne ? INK : null); ctx.restore(); });
    if (D.length) {
      const mt = mean(D.map((d) => d.tr)), mr = mean(D.map((d) => d.R)), up = D.filter((d) => d.R > d.tr).length;
      const rx = A.x + A.w - 4, ry = A.Y(0.115);
      tag(ctx, `${T.count} ${D.length}`, rx, ry, INK, 12.5, "right", 800);
      tag(ctx, `${T.meanTr} ${fmt(mt, 3)}   ${T.meanR} ${fmt(mr, 3)}`, rx, ry + 20, INK, 12.5, "right", 700);
      tag(ctx, `${T.above} ${up}/${D.length}`, rx, ry + 40, C.bad, 12.5, "right", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={530}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => add(1)}>{T.draw}</button>
        <button type="button" onClick={() => add(50)}>{T.many}</button>
        {count > 0 ? <button type="button" onClick={() => { list.current = []; setCount(0); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02a · one fixed line, many test sets: the spread and the band        */
/* ------------------------------------------------------------------ */

const HN = [20, 100, 1000];

export function HoeffDrawFig() {
  const T = F.hoeffDraw;
  const [ni, setNi] = useState(1);
  const [count, setCount] = useState(0);
  const store = useRef<{ rates: number[]; last: Pt[]; r: () => number }>({ rates: [], last: [], r: rng(501) });
  const n = HN[ni];
  const exact = useMemo(() => absDevQuantile(n, BAYES_RISK, 0.95), [n]);
  const add = (m: number) => {
    const s = store.current;
    for (let i = 0; i < m; i++) { const ts = testSet(BAYES, n, s.r); s.rates.push(ts.rate); if (i === m - 1) s.last = ts.pts.slice(0, 200); }
    setCount(s.rates.length);
  };
  const setN = (i: number) => { setNi(i); store.current = { rates: [], last: [], r: rng(501 + i) }; setCount(0); };
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, s = store.current, eps = hoeffEps(n, 0.05), R = BAYES_RISK;
    const P = wide ? plane(12, 30, w * 0.34, h - 56, B2) : plane(8, 26, w - 16, 170, B2);
    tag(ctx, T.fixed, P.X(B2[0]), P.Y(B2[3]) - 12, C.truth, 12.5, "left", 700);
    ctx.save(); clipTo(ctx, P); sides(ctx, P, BAYES, 0.06); drawLine(ctx, P, BAYES, C.truth, 2.2); ctx.restore();
    frame(ctx, P);
    ctx.save(); clipTo(ctx, P);
    s.last.forEach((p) => dot(ctx, P.X(p.x[0]), P.Y(p.x[1]), p.y, n > 100 ? 2.6 : 3.8, 0.9, predict(BAYES, p.x) !== p.y ? C.bad : null));
    ctx.restore();
    if (n > 200 && s.last.length) tag(ctx, T.shown, P.X(B2[1]) - 4, P.Y(B2[2]) + 13, MUTED, 11.5, "right", 600);
    // histogram of R̂
    const A = wide ? chart(w * 0.34 + 50, 54, w * 0.66 - 76, h - 132, 0, 0.5, 0, 1) : chart(20, P.Y(B2[2]) + 64, w - 40, h - P.Y(B2[2]) - 140, 0, 0.5, 0, 1);
    tag(ctx, T.hist, A.x, A.y - 30, INK, 13, "left", 800);
    ctx.save(); ctx.fillStyle = rgba(C.bound, 0.1); ctx.fillRect(A.X(R - eps), A.y, A.X(R + eps) - A.X(R - eps), A.h); ctx.restore();
    seg(ctx, A.X(R - eps), A.y, A.X(R - eps), A.y + A.h, rgba(C.bound, 0.7), 1.4);
    seg(ctx, A.X(R + eps), A.y, A.X(R + eps), A.y + A.h, rgba(C.bound, 0.7), 1.4);
    tag(ctx, `${T.band} ±${fmt(eps, 3)}`, A.X(R + eps) + 5, A.y + 10, C.bound, 12, "left", 700);
    seg(ctx, A.X(R - exact), A.y + A.h * 0.35, A.X(R - exact), A.y + A.h, rgba(C.truth, 0.9), 1.4, [4, 3]);
    seg(ctx, A.X(R + exact), A.y + A.h * 0.35, A.X(R + exact), A.y + A.h, rgba(C.truth, 0.9), 1.4, [4, 3]);
    tag(ctx, `${T.exact} ±${fmt(exact, 3)}`, A.X(R + exact) + 5, A.y + A.h * 0.35 + 8, C.truth, 12, "left", 700);
    const bw = Math.max(1 / n, 0.01), nb = Math.round(0.5 / bw), cnt = new Array<number>(nb + 1).fill(0);
    s.rates.forEach((v) => { cnt[Math.min(nb, Math.round(v / bw))]++; });
    const mx = Math.max(1, ...cnt);
    ctx.save();
    cnt.forEach((c, i) => { if (!c) return; const x = A.X(i * bw), hh = (c / mx) * A.h * 0.62; ctx.fillStyle = rgba(INK, 0.55); ctx.fillRect(x - Math.max(1.5, (A.w * bw) / 0.5 / 2 - 1), A.y + A.h - hh, Math.max(3, (A.w * bw) / 0.5 - 2), hh); });
    ctx.restore();
    seg(ctx, A.X(R), A.y + 22, A.X(R), A.y + A.h, C.truth, 2);
    tag(ctx, `${T.R} = ${fmt(R, 3)}`, A.X(R) - 5, A.y + 26, C.truth, 12.5, "right", 800);
    axes(ctx, A, [0, 0.1, 0.2, 0.3, 0.4, 0.5], [], (v) => fmt(v, 1), () => "", T.axis);
    if (s.rates.length) {
      const out = s.rates.filter((v) => Math.abs(v - R) > eps + 1e-12).length, lastR = s.rates[s.rates.length - 1];
      const ty = A.y + A.h + 46;
      tag(ctx, `${T.count} ${s.rates.length}   ${T.outside} ${out}   ${T.rate} ${fmt(lastR, 3)}`, A.x, ty, INK, 12.5, "left", 700);
    } else tag(ctx, T.empty, A.x + A.w / 2, A.y + A.h * 0.55, MUTED, 12.5, "center", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.n}>
        <span>{T.n}</span>
        {HN.map((v, i) => <button key={v} type="button" className={ni === i ? "on" : ""} onClick={() => setN(i)}>{v}</button>)}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => add(1)}>{T.draw}</button>
        <button type="button" onClick={() => add(200)}>{T.many}</button>
        {count > 0 ? <button type="button" onClick={() => setN(ni)}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02b · how ε falls with n, and how little δ costs                     */
/* ------------------------------------------------------------------ */

const RATE_NS = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
let exactCache: number[] | null = null;
const exactSpread = () => (exactCache ??= RATE_NS.map((n) => absDevQuantile(n, BAYES_RISK, 0.95)));

export function HoeffRateFig() {
  const T = F.hoeffRate;
  const [le, setLe] = useState(Math.log10(0.05));
  const target = useRef(0.05);
  const [moved, setMoved] = useState(false);
  const delta = 10 ** le;
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, ex = exactSpread();
    const A = wide ? chart(54, 30, w * 0.64 - 54, h - 76, 10, 1e5, 0, 0.6, true) : chart(46, 30, w - 66, h - 196, 10, 1e5, 0, 0.6, true);
    axes(ctx, A, [10, 100, 1000, 1e4, 1e5], [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6], (v) => (v >= 1e4 ? `${comma(v / 1e4)}만` : comma(v)), (v) => fmt(v, 1), T.x, T.y);
    const xs = Array.from({ length: 121 }, (_, i) => 10 ** (1 + (4 * i) / 120));
    ctx.save(); clipChart(ctx, A);
    if (Math.abs(le - Math.log10(0.05)) > 0.02) polyline(ctx, A, xs, xs.map((n) => hoeffEps(n, 0.05)), rgba(C.bound, 0.4), 1.6, [5, 4]);
    polyline(ctx, A, xs, xs.map((n) => hoeffEps(n, delta)), C.bound, 2.6);
    RATE_NS.forEach((n, i) => disc(ctx, A.X(n), A.Y(ex[i]), 3.6, C.truth));
    ctx.restore();
    // target ε line
    const e = target.current, ty = A.Y(e), need = hoeffN(e, delta), need05 = hoeffN(e, 0.05);
    seg(ctx, A.x, ty, A.x + A.w, ty, rgba(INK, 0.55), 1.3, [4, 4]);
    if (need <= 1e5) seg(ctx, A.X(need), ty, A.X(need), A.y + A.h, rgba(C.bound, 0.6), 1.2, [3, 3]);
    const hx = A.x + A.w - 12;
    grip(ctx, hx, ty, INK, t, f.fresh && !f.reduce);
    f.add({ id: "eps", x: hx, y: ty, w: 60, hh: 26, move: (_px, py) => { target.current = clamp(A.V(py), 0.01, 0.55); if (!moved) setMoved(true); } });
    if (f.fresh) tag(ctx, T.hint, hx - 20, ty - 20, INK, 12, "right", 700);
    const x0 = wide ? w * 0.64 + 24 : 16, y0 = wide ? 44 : A.y + A.h + 50;
    tag(ctx, `ε = ${fmt(e, 3)}`, x0, y0, INK, 15, "left", 800);
    tag(ctx, `${T.cur} ${delta < 0.001 ? delta.toExponential(0) : fmt(delta, 3)}:  ${T.need} ${comma(need)}`, x0, y0 + 28, C.bound, 13, "left", 800);
    tag(ctx, `${T.ref}:  ${T.need} ${comma(need05)}`, x0, y0 + 52, rgba(C.bound, 0.75), 12.5, "left", 700);
    disc(ctx, x0 + 5, y0 + 84, 4, C.truth);
    tag(ctx, T.exact, x0 + 16, y0 + 84, MUTED, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={470}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.delta} <b>{delta < 0.001 ? delta.toExponential(0) : fmt(delta, 3)}</b></span>
        <input type="range" min={-6} max={-0.3} step={0.05} value={le} onChange={(e) => setLe(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03a · coin labels: the best of k lines looks good on training data   */
/* ------------------------------------------------------------------ */

const UK = [1, 10, 100, 1000];
let unionCache: number[][] | null = null;
const unionHist = () => (unionCache ??= unionDraws(300, UK));

export function UnionPickFig() {
  const T = F.unionPick;
  const [ki, setKi] = useState(2);
  const [seed, setSeed] = useState(1);
  const labels = useMemo(() => coinLabels(seed), [seed]);
  const errs = useMemo(() => poolErrors(labels), [labels]);
  const k = UK[ki];
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, best = bestOfK(errs, k), L = POOL[best.at];
    const P = wide ? plane(12, 30, w * 0.5 - 12, h - 56, B2) : plane(8, 26, w - 16, Math.round(((w - 16) * 3.8) / 4.8), B2);
    tag(ctx, T.coinNote, P.X(B2[0]), P.Y(B2[3]) - 12, MUTED, 12, "left", 700);
    ctx.save(); clipTo(ctx, P);
    sides(ctx, P, L, 0.07);
    const shown = Math.min(k, 160);
    for (let i = 0; i < shown; i++) drawLine(ctx, P, POOL[i], rgba(INK, k === 1 ? 0.5 : 0.1), 1);
    drawLine(ctx, P, L, INK, 2.6);
    ctx.restore();
    frame(ctx, P);
    TRAIN.forEach((p, i) => dot(ctx, P.X(p.x[0]), P.Y(p.x[1]), labels[i], 5.2, 1, predict(L, p.x) !== labels[i] ? C.bad : null));
    // readouts and the histogram of best-of-k over 300 coin draws
    const x0 = wide ? w * 0.5 + 22 : 14, y0 = wide ? 40 : P.Y(B2[2]) + 30, bw = wide ? w - x0 - 70 : w - 90;
    tag(ctx, T.trainBest, x0, y0, INK, 13, "left", 800);
    bar(ctx, x0, y0 + 13, bw, 13, best.err, 0.6, INK, fmt(best.err, 2));
    tag(ctx, T.truth, x0, y0 + 46, C.truth, 13, "left", 800);
    bar(ctx, x0, y0 + 59, bw, 13, 0.5, 0.6, C.truth, "0.50");
    const H = unionHist()[ki], A = chart(x0, y0 + 122, bw + 30, wide ? h - y0 - 170 : h - y0 - 172, 0, 0.6, 0, 1);
    tag(ctx, T.hist, A.x, A.y - 14, INK, 12.5, "left", 700);
    const cnt = new Array<number>(13).fill(0);
    H.forEach((v) => { cnt[Math.round(v * 20)]++; });
    const mx = Math.max(...cnt);
    ctx.save();
    cnt.forEach((c, i) => { if (!c) return; const hh = (c / mx) * A.h * 0.85; ctx.fillStyle = rgba(INK, 0.5); ctx.fillRect(A.X(i / 20) - 6, A.y + A.h - hh, 12, hh); });
    ctx.restore();
    seg(ctx, A.X(0.5), A.y, A.X(0.5), A.y + A.h, C.truth, 2);
    const edge = 0.5 - unionEps(k, N2, 0.05);
    seg(ctx, A.X(Math.max(0, edge)), A.y, A.X(Math.max(0, edge)), A.y + A.h, C.bound, 1.8, [4, 3]);
    tag(ctx, `${T.edge} ${edge > 0 ? fmt(edge, 3) : T.below0}`, A.X(Math.max(0, edge)) + 5, A.y + 8, C.bound, 11.5, "left", 700);
    tag(ctx, `${T.mean} ${fmt(mean(H), 3)}`, A.X(mean(H)), A.y + A.h + 26, INK, 12, "center", 700);
    axes(ctx, A, [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6], [], (v) => fmt(v, 1), () => "");
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={620}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.k}>
        <span>{T.k}</span>
        {UK.map((v, i) => <button key={v} type="button" className={ki === i ? "on" : ""} onClick={() => setKi(i)}>{comma(v)}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => setSeed((s) => s + 1)}>{T.coin}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03b · the price of choosing: ε grows like √(log k)                  */
/* ------------------------------------------------------------------ */

const PN = [20, 100, 1000];
const PK = [1, 3, 10, 30, 100, 300, 1000, 3000, 1e4, 3e4, 1e5, 3e5, 1e6];
const priceCache: Record<number, number[]> = {};
const exactMax = (n: number) => (priceCache[n] ??= PK.map((k) => maxDevIndep(k, n)));

export function UnionPriceFig() {
  const T = F.unionPrice;
  const [ni, setNi] = useState(0);
  const [lk, setLk] = useState(3);
  const n = PN[ni], k = Math.round(10 ** lk);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, ex = exactMax(n);
    const A = wide ? chart(54, 30, w * 0.64 - 54, h - 76, 1, 1e6, 0, 0.7, true) : chart(46, 30, w - 66, h - 190, 1, 1e6, 0, 0.7, true);
    axes(ctx, A, [1, 10, 100, 1000, 1e4, 1e5, 1e6], [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7], (v) => (v >= 1e4 ? `${comma(v / 1e4)}만` : comma(v)), (v) => fmt(v, 1), T.x, T.y);
    const xs = Array.from({ length: 121 }, (_, i) => 10 ** ((6 * i) / 120));
    ctx.save(); clipChart(ctx, A);
    polyline(ctx, A, xs, xs.map((kk) => unionEps(kk, n, 0.05)), C.bound, 2.6);
    PK.forEach((kk, i) => disc(ctx, A.X(kk), A.Y(ex[i]), 3.8, C.truth));
    ctx.restore();
    const e = unionEps(k, n, 0.05);
    seg(ctx, A.X(k), A.y, A.X(k), A.y + A.h, rgba(INK, 0.4), 1.2, [4, 4]);
    ctx.save(); ctx.fillStyle = C.bound; ctx.beginPath(); ctx.arc(A.X(k), A.Y(e), 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    const x0 = wide ? w * 0.64 + 24 : 16, y0 = wide ? 44 : A.y + A.h + 50;
    tag(ctx, `k = ${comma(k)},  n = ${n}`, x0, y0, INK, 14, "left", 800);
    tag(ctx, `${T.bound} ${fmt(e, 3)}`, x0, y0 + 26, C.bound, 13.5, "left", 800);
    tag(ctx, `${T.need}: ${comma(pacN(k, 0.05, 0.05))}`, x0, y0 + 50, INK, 12.5, "left", 700);
    disc(ctx, x0 + 5, y0 + 82, 4, C.truth);
    tag(ctx, T.exact, x0 + 16, y0 + 82, MUTED, 11.5, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.n}>
        <span>{T.n}</span>
        {PN.map((v, i) => <button key={v} type="button" className={ni === i ? "on" : ""} onClick={() => setNi(i)}>{comma(v)}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.k} <b>{comma(k)}</b></span>
        <input type="range" min={0} max={6} step={0.05} value={lk} onChange={(e) => setLk(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

