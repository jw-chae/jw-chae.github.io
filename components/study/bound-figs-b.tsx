"use client";

/** Generalization figures for 04 (shattering, growth function), 05 (Rademacher: fitting random signs) and 06 (the classical U, bias and variance). */

import { useMemo, useRef, useState } from "react";
import { INK, MUTED, clamp, clipTo, disc, fmt, grip, plane, rgba, seg, tag, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { boundFig } from "./bound-essay-copy";
import {
  DEG_MAX, GRID1, NOISE1, RAD_DRAWS, RAD_NS, TRAIN, TRAIN1, bestLine, bestStump, biasVar, countLabellings, f1, fitSigns, growthLines, massart,
  polyCurve, polyFit, radOne, rng, sauer, separable, type P2,
} from "./bound-essay-math";
import { C, axes, blobs, chart, clipChart, comma, cross, dot, drawLine, frame, polyline, type Chart } from "./bound-figkit";
import { B2 } from "./bound-figs-a";

const F = boundFig;
const SKY = "#0e7fc7";

/* ------------------------------------------------------------------ */
/* 04a · shattering: try every labelling of 3 or 4 points               */
/* ------------------------------------------------------------------ */

const BS: Bounds = [-1.8, 1.8, -1.35, 1.35];
const INIT: Record<number, P2[]> = {
  3: [[-1.05, -0.65], [1.1, -0.55], [0.05, 0.85]],
  4: [[-0.9, -0.75], [0.95, -0.8], [0.9, 0.8], [-0.95, 0.75]],
};
const labelsOf = (i: number, m: number) => Array.from({ length: m }, (_, j) => ((i >> j) & 1 ? 1 : -1));

export function ShatterFig() {
  const T = F.vcShatter;
  const [m, setM] = useState(3);
  const [sel, setSel] = useState(3);
  const pts = useRef<Record<number, P2[]>>({ 3: INIT[3].map((p) => [...p] as P2), 4: INIT[4].map((p) => [...p] as P2) });
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, X = pts.current[m], N = 1 << m;
    const res = Array.from({ length: N }, (_, i) => separable(X, labelsOf(i, m)));
    const ok = res.filter((r) => r.ok).length;
    // layout: big plane, then the grid of labellings
    const cols = 4, rows = N / cols;
    const cell = wide ? Math.min(104, (h - 80) / rows - 8) : Math.min(80, (w - 24) / cols - 6);
    const gw = cols * (cell + 8) - 8;
    const P = wide ? plane(12, 12, w - gw - 60, h - 24, BS) : plane(8, 8, w - 16, h - 24 - rows * (cell + 8) - 64, BS);
    const gx = wide ? w - gw - 16 : (w - gw) / 2, gy = wide ? 60 : P.Y(BS[2]) + 56;
    // the selected labelling, big
    const lab = labelsOf(Math.min(sel, N - 1), m), r = res[Math.min(sel, N - 1)];
    ctx.save(); clipTo(ctx, P);
    if (r.ok) drawLine(ctx, P, r.line, INK, 2.4);
    ctx.restore();
    frame(ctx, P);
    X.forEach((p, i) => {
      const x = P.X(p[0]), y = P.Y(p[1]);
      grip(ctx, x, y, INK, t, f.fresh && !f.reduce && i === 0);
      dot(ctx, x, y, lab[i], 8);
      f.add({ id: `p${i}`, x, y, move: (px, py) => {
        X[i] = [clamp(P.U(px), BS[0] + 0.1, BS[1] - 0.1), clamp(P.V(py), BS[2] + 0.1, BS[3] - 0.1)];
        if (!moved) setMoved(true);
      } });
    });
    if (f.fresh) { const p = X[0]; tag(ctx, T.hint, P.X(p[0]) + 18, P.Y(p[1]) + 22, INK, 12.5, "left", 700); }
    if (!r.ok) tag(ctx, T.impossible, P.X(0), P.Y(BS[3]) + 16, C.bad, 13, "center", 800);
    // readout
    const rx = wide ? gx : 14, ry = wide ? 22 : P.Y(BS[2]) + 20;
    tag(ctx, `${T.labs} ${ok} / ${N}`, rx, ry, INK, 15, "left", 800);
    tag(ctx, ok === N ? T.shattered : T.not, rx, ry + 22, ok === N ? C.truth : C.bad, 12.5, "left", 700);
    // grid
    const [x0, x1, y0, y1] = BS, sx = (cell - 10) / (x1 - x0), sy = (cell - 10) / (y1 - y0), s = Math.min(sx, sy);
    for (let i = 0; i < N; i++) {
      const cx = gx + (i % cols) * (cell + 8), cy = gy + Math.floor(i / cols) * (cell + 8), on = i === sel;
      ctx.save();
      ctx.fillStyle = on ? "rgba(31,36,48,0.07)" : "rgba(255,255,255,0.9)";
      ctx.strokeStyle = on ? INK : "rgba(15,23,42,0.18)"; ctx.lineWidth = on ? 1.8 : 1;
      ctx.fillRect(cx, cy, cell, cell); ctx.strokeRect(cx, cy, cell, cell);
      ctx.restore();
      const mx = cx + cell / 2, my = cy + cell / 2, li = labelsOf(i, m);
      const px = (u: number) => mx + (u - (x0 + x1) / 2) * s, py = (v: number) => my - (v - (y0 + y1) / 2) * s;
      if (res[i].ok) {
        const L = res[i].line, ends: P2[] = [];
        // clip the line to the small box
        const box = (cell - 6) / 2 / s;
        for (const u of [-box, box]) if (Math.abs(L.w[1]) > 1e-9) { const v = -(L.w[0] * u + L.b) / L.w[1]; if (Math.abs(v) <= box) ends.push([u, v]); }
        for (const v of [-box, box]) if (Math.abs(L.w[0]) > 1e-9) { const u = -(L.w[1] * v + L.b) / L.w[0]; if (Math.abs(u) <= box) ends.push([u, v]); }
        if (ends.length >= 2) seg(ctx, px(ends[0][0]), py(ends[0][1]), px(ends[1][0]), py(ends[1][1]), rgba(INK, 0.6), 1.2);
      }
      X.forEach((p, j) => dot(ctx, px(p[0]), py(p[1]), li[j], 3.6, res[i].ok ? 1 : 0.35));
      if (!res[i].ok) cross(ctx, cx + cell - 11, cy + 11, 5, C.bad, 1.8);
      f.add({ id: `c${i}`, x: cx + cell / 2, y: cy + cell / 2, w: cell, hh: cell, tap: () => setSel(i) });
    }
    tag(ctx, T.tap, gx, gy + rows * (cell + 8) + 6, MUTED, 11.5, "left", 600);
  });
  const reset = () => { pts.current[m] = INIT[m].map((p) => [...p] as P2); setMoved(false); };
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.m}>
        <span>{T.m}</span>
        {[3, 4].map((v) => <button key={v} type="button" className={m === v ? "on" : ""} onClick={() => { setM(v); setSel(v === 3 ? 3 : 5); }}>{v}</button>)}
      </div>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={reset}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04b · the growth function: 2ⁿ against n² − n + 2                     */
/* ------------------------------------------------------------------ */

const countCache: Record<number, number> = {};
const countAt = (n: number) => (countCache[n] ??= countLabellings(TRAIN.slice(0, n).map((p) => p.x)));
const sup = (n: number) => String(n).split("").map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)]).join("");

export function GrowthFig() {
  const T = F.vcGrowth;
  const [n, setN] = useState(8);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620;
    const P = wide ? plane(12, 30, w * 0.3, h - 60, B2) : plane(8, 24, w - 16, 150, B2);
    ctx.save(); clipTo(ctx, P); blobs(ctx, P, 0.5); ctx.restore();
    frame(ctx, P);
    TRAIN.forEach((p, i) => { if (i < n) dot(ctx, P.X(p.x[0]), P.Y(p.x[1]), p.y, 5, 1); else dot(ctx, P.X(p.x[0]), P.Y(p.x[1]), p.y, 3, 0.15); });
    tag(ctx, `${T.counted}: ${comma(countAt(n))}`, P.X(B2[0]), P.Y(B2[3]) - 12, INK, 12.5, "left", 700);
    const A = wide ? chart(w * 0.3 + 80, 30, w * 0.7 - 110, h - 76, 1, 20, 1, 2e6, false, true) : chart(56, P.Y(B2[2]) + 40, w - 76, h - P.Y(B2[2]) - 150, 1, 20, 1, 2e6, false, true);
    axes(ctx, A, [1, 5, 10, 15, 20], [1, 10, 100, 1e3, 1e4, 1e5, 1e6], (v) => String(v), (v) => (v >= 1e4 ? `${comma(v / 1e4)}만` : comma(v)), T.x, T.y);
    const ns = Array.from({ length: 20 }, (_, i) => i + 1);
    polyline(ctx, A, ns, ns.map((k) => 2 ** k), C.bad, 2.2);
    polyline(ctx, A, ns, ns.map((k) => sauer(k, 3)), rgba(C.bound, 0.8), 1.6, [5, 4]);
    polyline(ctx, A, ns, ns.map(growthLines), C.truth, 2.6);
    ns.forEach((k) => { ctx.save(); ctx.fillStyle = k === n ? C.bad : rgba(C.bad, 0.5); ctx.beginPath(); ctx.arc(A.X(k), A.Y(2 ** k), k === n ? 4.5 : 2.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = k === n ? C.truth : rgba(C.truth, 0.5); ctx.beginPath(); ctx.arc(A.X(k), A.Y(growthLines(k)), k === n ? 4.5 : 2.4, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
    seg(ctx, A.X(n), A.y, A.X(n), A.y + A.h, rgba(INK, 0.35), 1.2, [4, 4]);
    const rx = wide ? A.x + 12 : 14, ry = wide ? A.y + 10 : A.y + A.h + 46;
    tag(ctx, `${T.all.replace("ⁿ", sup(n))} = ${comma(2 ** n)}`, rx, ry, C.bad, 13, "left", 800);
    tag(ctx, `${T.lines} = ${comma(growthLines(n))}`, rx, ry + 21, C.truth, 13, "left", 800);
    tag(ctx, `${T.sauer} = ${comma(sauer(n, 3))}`, rx, ry + 42, C.bound, 12.5, "left", 700);
    if (wide) tag(ctx, `${T.ratio} ${((100 * growthLines(n)) / 2 ** n).toPrecision(2)}%`, rx, ry + 63, MUTED, 12.5, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={560}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.n} <b>{n}</b></span>
        <input type="range" min={1} max={20} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05a · random signs: how well can each class fit them?               */
/* ------------------------------------------------------------------ */

type SignDraw = { s: number[]; sc: number[] };

export function SignsFig() {
  const T = F.radSigns;
  const [cls, setCls] = useState(1);
  const [count, setCount] = useState(0);
  const store = useRef<{ list: SignDraw[]; r: () => number }>({ list: [], r: rng(31) });
  const xs = useMemo(() => TRAIN.map((p) => p.x), []);
  const add = (k: number) => {
    const st = store.current;
    for (let i = 0; i < k; i++) { const s = xs.map(() => (st.r() < 0.5 ? 1 : -1)); st.list.push({ s, sc: fitSigns(xs, s) }); }
    setCount(st.list.length);
  };
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, L = store.current.list, last = L[L.length - 1];
    const P = wide ? plane(12, 30, w * 0.52 - 12, h - 56, B2) : plane(8, 26, w - 16, Math.round(((w - 16) * 3.8) / 4.8), B2);
    tag(ctx, last ? T.sigma : T.empty, P.X(B2[0]), P.Y(B2[3]) - 12, last ? INK : MUTED, 12.5, "left", 700);
    frame(ctx, P);
    if (last) {
      ctx.save(); clipTo(ctx, P);
      if (cls === 0) {
        const b = bestStump(xs, last.s), v = b.t;
        if (b.axis === 0) seg(ctx, P.X(v), P.Y(B2[3]), P.X(v), P.Y(B2[2]), INK, 2.4); else seg(ctx, P.X(B2[0]), P.Y(v), P.X(B2[1]), P.Y(v), INK, 2.4);
      } else if (cls === 1) drawLine(ctx, P, bestLine(xs, last.s).line, INK, 2.4);
      ctx.restore();
      xs.forEach((x, i) => dot(ctx, P.X(x[0]), P.Y(x[1]), last.s[i], 5.4, 1, cls === 2 ? rgba(INK, 0.55) : null));
      if (cls === 2) tag(ctx, T.memo, P.X(B2[1]) - 6, P.Y(B2[2]) + 14, INK, 12, "right", 700);
    } else xs.forEach((x) => dot(ctx, P.X(x[0]), P.Y(x[1]), 1, 4, 0.2));
    // bars per class: this draw and the running average
    const x0 = wide ? w * 0.52 + 26 : 14, y0 = wide ? 44 : P.Y(B2[2]) + 32, bw = wide ? w - x0 - 80 : w - 96;
    tag(ctx, `${T.corr}`, x0, y0, INK, 13, "left", 800);
    const cols = [SKY, INK, C.bad];
    T.classes.forEach((name, c) => {
      const y = y0 + 22 + c * 40, avg = L.length ? L.reduce((s, d) => s + d.sc[c], 0) / L.length : 0, cur = last ? last.sc[c] : 0;
      tag(ctx, name, x0, y + 6, c === cls ? cols[c] : MUTED, 12.5, "left", c === cls ? 800 : 600);
      const bx = x0 + 58, bwid = bw - 58;
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(bx, y, bwid, 13); ctx.fillStyle = rgba(cols[c], c === cls ? 0.85 : 0.4); ctx.fillRect(bx, y, Math.max(0, cur) * bwid, 13); ctx.restore();
      if (L.length) { seg(ctx, bx + avg * bwid, y - 4, bx + avg * bwid, y + 17, cols[c], 2.4); tag(ctx, fmt(avg, 3), bx + Math.min(avg, 0.85) * bwid + 6, y + 24, cols[c], 12, "left", 800); }
    });
    if (L.length) tag(ctx, `${T.draws} ${L.length}   ${T.avg}`, x0, y0 + 152, MUTED, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={500}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.cls}>
        <span>{T.cls}</span>
        {T.classes.map((c, i) => <button key={c} type="button" className={cls === i ? "on" : ""} onClick={() => setCls(i)}>{c}</button>)}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => add(1)}>{T.draw}</button>
        <button type="button" onClick={() => add(100)}>{T.many}</button>
        {count > 0 ? <button type="button" onClick={() => { store.current = { list: [], r: rng(31) }; setCount(0); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · Rademacher complexity against n, computed a few draws a frame  */
/* ------------------------------------------------------------------ */

export function RadCurveFig() {
  const T = F.radCurve;
  const [ni, setNi] = useState(2);
  const acc = useRef<{ sums: number[][]; done: number[] }>({ sums: RAD_NS.map(() => [0, 0, 0]), done: RAD_NS.map(() => 0) });
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100 || h < 100) return;
    const a = acc.current, t0 = performance.now();
    // fill in draws, a few milliseconds per frame
    for (let j = 0; j < RAD_NS.length && performance.now() - t0 < 7; j++) {
      while (a.done[j] < RAD_DRAWS && performance.now() - t0 < 7) { radOne(j, a.done[j]).forEach((v, c) => { a.sums[j][c] += v; }); a.done[j]++; }
    }
    const wide = w >= 620, all = a.done.every((d) => d >= RAD_DRAWS);
    const A = wide ? chart(64, 30, w * 0.64 - 64, h - 76, 4, 100, 0, 1.15, true) : chart(50, 30, w - 70, h - 200, 4, 100, 0, 1.15, true);
    axes(ctx, A, RAD_NS, [0, 0.2, 0.4, 0.6, 0.8, 1], (v) => String(v), (v) => fmt(v, 1), T.x, T.y);
    const cols = [SKY, INK, C.bad];
    const val = (j: number, c: number) => (a.done[j] ? a.sums[j][c] / a.done[j] : NaN);
    ctx.save(); clipChart(ctx, A, 4);
    const xs = Array.from({ length: 60 }, (_, i) => 4 * 25 ** (i / 59));
    polyline(ctx, A, xs, xs.map((n) => massart(growthLines(Math.round(n)), Math.round(n))), rgba(INK, 0.45), 1.6, [5, 4]);
    [0, 1, 2].forEach((c) => {
      const js = RAD_NS.map((_, j) => j).filter((j) => a.done[j] > 0);
      polyline(ctx, A, js.map((j) => RAD_NS[j]), js.map((j) => val(j, c)), cols[c], c === 1 ? 2.8 : 2.2);
      js.forEach((j) => { ctx.save(); ctx.fillStyle = cols[c]; ctx.beginPath(); ctx.arc(A.X(RAD_NS[j]), A.Y(val(j, c)), j === ni ? 5 : 3, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
    });
    ctx.restore();
    seg(ctx, A.X(RAD_NS[ni]), A.y, A.X(RAD_NS[ni]), A.y + A.h, rgba(INK, 0.3), 1.2, [4, 4]);
    const x0 = wide ? w * 0.64 + 28 : 16, y0 = wide ? 44 : A.y + A.h + 46;
    tag(ctx, `n = ${RAD_NS[ni]}`, x0, y0, INK, 15, "left", 800);
    T.classes.forEach((name, c) => tag(ctx, `${name}  ${Number.isFinite(val(ni, c)) ? fmt(val(ni, c), 3) : "…"}`, x0 + (wide ? 0 : c * 100), y0 + (wide ? 26 + c * 22 : 26), cols[c], 13, "left", 800));
    const my = wide ? y0 + 26 + 3 * 22 + 4 : y0 + 52;
    seg(ctx, x0, my, x0 + 22, my, rgba(INK, 0.45), 1.6, [5, 4]);
    tag(ctx, `${T.massart} ${fmt(massart(growthLines(RAD_NS[ni]), RAD_NS[ni]), 3)}`, x0 + 28, my, MUTED, 12, "left", 700);
    if (!all) tag(ctx, `${T.computing} ${a.done.reduce((s, d) => s + d, 0)} / ${RAD_NS.length * RAD_DRAWS}`, A.x + A.w, A.y + 6, MUTED, 11.5, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.n}>
        <span>{T.n}</span>
        {RAD_NS.map((v, i) => <button key={v} type="button" className={ni === i ? "on" : ""} onClick={() => setNi(i)}>{v}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · the 1-D set: polynomial degree, training vs test error         */
/* ------------------------------------------------------------------ */

let curveCache: ReturnType<typeof polyCurve> | null = null;
const curve = () => (curveCache ??= polyCurve());

/** A 1-D plot box: x from −1 to 1, y from −2.1 to 2.1 (not to scale). */
export const oneD = (x: number, y: number, w: number, h: number) => chart(x, y, w, h, -1.08, 1.08, -2.1, 2.1);
/** Draw a function on a 1-D plot, clipped; returns true when it leaves the box. */
export function fn(ctx: Ctx, A: Chart, g: (x: number) => number, color: string, lw = 2.4, dash?: number[]) {
  let out = false;
  ctx.save(); clipChart(ctx, A);
  ctx.beginPath();
  for (let i = 0; i <= 300; i++) {
    const x = -1 + (2 * i) / 300, y = g(x);
    if (Math.abs(y) > 2.1) out = true;
    const px = A.X(x), py = A.y + A.h - ((clamp(y, -60, 60) + 2.1) / 4.2) * A.h;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.stroke();
  ctx.restore();
  return out;
}
export function oneDFrame(ctx: Ctx, A: Chart) {
  ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.16)"; ctx.lineWidth = 1; ctx.strokeRect(A.x, A.y, A.w, A.h); ctx.restore();
  seg(ctx, A.x, A.Y(0), A.x + A.w, A.Y(0), "rgba(15,23,42,0.12)", 1);
  for (const v of [-1, 0, 1]) tag(ctx, String(v), A.X(v), A.y + A.h + 11, MUTED, 11, "center", 600);
}
export const pt1 = (ctx: Ctx, A: Chart, x: number, y: number, r = 3.6) => disc(ctx, A.X(x), A.Y(y), r, INK, "#ffffff", 1.2);

export function DegreeFig() {
  const T = F.degree;
  const [d, setD] = useState(3);
  const g = useMemo(() => polyFit(TRAIN1, d), [d]);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, cv = curve();
    const P = wide ? oneD(16, 14, w * 0.42 - 16, h - 44) : oneD(10, 10, w - 20, 190);
    oneDFrame(ctx, P);
    fn(ctx, P, f1, rgba(C.truth, 0.8), 1.8, [6, 5]);
    const out = fn(ctx, P, g, C.pos, 2.6);
    TRAIN1.forEach((p) => pt1(ctx, P, p.x, p.y));
    if (out) tag(ctx, T.off, P.x + P.w - 6, P.y + 14, C.bad, 12, "right", 700);
    tag(ctx, T.truth, P.x + 6, P.y + 12, C.truth, 12, "left", 700);
    const A = wide ? chart(w * 0.42 + 70, 30, w * 0.58 - 94, h - 82, 0, DEG_MAX, 0.01, 1000, false, true) : chart(56, P.y + P.h + 52, w - 76, h - P.y - P.h - 132, 0, DEG_MAX, 0.01, 1000, false, true);
    axes(ctx, A, [0, 2, 4, 6, 8, 10, 12, 14], [0.01, 0.1, 1, 10, 100, 1000], (v) => String(v), (v) => (v < 1 ? String(v) : comma(v)), T.x, T.y);
    const ds = cv.map((c) => c.d);
    ctx.save(); clipChart(ctx, A, 3);
    polyline(ctx, A, ds, cv.map((c) => Math.max(c.train, 0.0101)), INK, 2.2);
    polyline(ctx, A, ds, cv.map((c) => c.test), C.truth, 2.6);
    ctx.restore();
    seg(ctx, A.X(d), A.y, A.X(d), A.y + A.h, rgba(INK, 0.3), 1.2, [4, 4]);
    const c = cv[d];
    ctx.save(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(A.X(d), A.Y(Math.max(c.train, 0.0101)), 4.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.truth; ctx.beginPath(); ctx.arc(A.X(d), A.Y(c.test), 4.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    const rx = wide ? A.x + 10 : 14, ry = wide ? A.y + 10 : A.y + A.h + 44;
    tag(ctx, `${T.train} ${c.train < 1e-6 ? "0" : fmt(c.train, 3)}`, rx, ry, INK, 13, "left", 800);
    tag(ctx, `${T.test} ${c.test < 10 ? fmt(c.test, 3) : c.test < 1e4 ? fmt(c.test, 1) : comma(c.test)}`, rx + (wide ? 0 : 150), ry + (wide ? 20 : 0), C.truth, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={520}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.d} <b>{d}</b></span>
        <input type="range" min={0} max={DEG_MAX} step={1} value={d} onChange={(e) => setD(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06b · bias and variance: redraw the noise, refit, look at the spread */
/* ------------------------------------------------------------------ */

type BV = ReturnType<typeof biasVar>;
const bvCache: (BV | undefined)[] = [];

export function BiasVarFig() {
  const T = F.biasVar;
  const [d, setD] = useState(3);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100 || h < 100) return;
    // compute one degree per frame until all are there (the current one first)
    if (!bvCache[d]) bvCache[d] = biasVar(d);
    else { const miss = Array.from({ length: DEG_MAX + 1 }, (_, i) => i).find((i) => !bvCache[i]); if (miss !== undefined) bvCache[miss] = biasVar(miss); }
    const wide = w >= 620, bv = bvCache[d]!;
    const P = wide ? oneD(16, 14, w * 0.42 - 16, h - 44) : oneD(10, 10, w - 20, 190);
    oneDFrame(ctx, P);
    bv.fits.forEach((f) => fn(ctx, P, (x) => f[Math.round(((x + 1) / 2) * (GRID1.length - 1))], rgba(C.pos, 0.22), 1.2));
    fn(ctx, P, f1, rgba(C.truth, 0.9), 1.8, [6, 5]);
    fn(ctx, P, (x) => bv.avg[Math.round(((x + 1) / 2) * (GRID1.length - 1))], C.pos, 2.8);
    tag(ctx, T.fits, P.x + 6, P.y + 12, rgba(C.pos, 0.95), 12, "left", 700);
    const have = Array.from({ length: DEG_MAX + 1 }, (_, i) => i).filter((i) => bvCache[i]);
    const A = wide ? chart(w * 0.42 + 70, 30, w * 0.58 - 94, h - 82, 0, DEG_MAX, 1e-4, 1000, false, true) : chart(56, P.y + P.h + 52, w - 76, h - P.y - P.h - 150, 0, DEG_MAX, 1e-4, 1000, false, true);
    axes(ctx, A, [0, 2, 4, 6, 8, 10, 12, 14], [1e-4, 1e-2, 1, 100], (v) => (v < 1 ? String(v) : comma(v)), (v) => (v < 0.01 ? "0.0001" : v < 1 ? String(v) : comma(v)), T.x, T.y);
    ctx.save(); clipChart(ctx, A, 3);
    polyline(ctx, A, have, have.map((i) => bvCache[i]!.bias2), C.bound, 2.2);
    polyline(ctx, A, have, have.map((i) => bvCache[i]!.var), C.pos, 2.2);
    polyline(ctx, A, have, have.map(() => NOISE1 * NOISE1), rgba(INK, 0.4), 1.4, [3, 4]);
    polyline(ctx, A, have, have.map((i) => bvCache[i]!.bias2 + bvCache[i]!.var + NOISE1 * NOISE1), C.truth, 2.8);
    ctx.restore();
    seg(ctx, A.X(d), A.y, A.X(d), A.y + A.h, rgba(INK, 0.3), 1.2, [4, 4]);
    const rx = wide ? A.x + 10 : 14, ry = wide ? A.y + 10 : A.y + A.h + 44, sum = bv.bias2 + bv.var + bv.noise;
    const v = (x: number) => (x < 5e-4 ? "≈ 0" : x < 10 ? fmt(x, 3) : x < 1e4 ? fmt(x, 1) : comma(x));
    const items: [string, string][] = [[`${T.bias} ${v(bv.bias2)}`, C.bound], [`${T.vr} ${v(bv.var)}`, C.pos], [`${T.noise} ${fmt(bv.noise, 2)}`, MUTED], [`${T.sum} ${v(sum)}`, C.truth]];
    items.forEach(([s, col], i) => tag(ctx, s, rx + (wide ? 0 : (i % 2) * 160), ry + (wide ? i * 19 : Math.floor(i / 2) * 20), col, 12.5, "left", 800));
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={540}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.d} <b>{d}</b></span>
        <input type="range" min={0} max={DEG_MAX} step={1} value={d} onChange={(e) => setD(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

