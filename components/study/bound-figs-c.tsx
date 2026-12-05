"use client";

/** Generalization figures for 07 (memorising coin labels, double descent, the minimum-norm fit), 08 (margin, PAC-Bayes) and 09 (reading four bounds). */

import { useMemo, useRef, useState } from "react";
import { INK, MUTED, clamp, clipTo, fmt, grip, plane, rgba, seg, tag, textWidth, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { boundFig } from "./bound-essay-copy";
import {
  BAYES_TH, DD_PMAX, MEMO_COIN_SEED, N1, N2, PRIOR_S, R_MAX, READ_SETS, READ_TEST, SET1, TRAIN, TRAIN1, angErr, angRisk, coinLabels, confTerm, ddCurve, erm,
  marginLoss, marginN, marginTerm, margins, memoNet, mnFit, pacBayes, radLines20, readPacBayes, readSets, samplePts, testBound, vcN, vcTerm, type Line,
} from "./bound-essay-math";
import { C, axes, axisNames, bar, blobs, chart, clipChart, comma, dot, drawLine, frame, polyline } from "./bound-figkit";
import { B2 } from "./bound-figs-a";
import { fn, oneD, oneDFrame, pt1 } from "./bound-figs-b";

const F = boundFig;

/* ------------------------------------------------------------------ */
/* 07a · the same wide net on true labels and on coin labels            */
/* ------------------------------------------------------------------ */

const memoCache: Record<number, { net: ReturnType<typeof memoNet>; img: HTMLCanvasElement | null }> = {};
function memoFor(mode: number) {
  if (!memoCache[mode]) memoCache[mode] = { net: memoNet(mode === 0 ? TRAIN.map((p) => p.y) : coinLabels(MEMO_COIN_SEED)), img: null };
  return memoCache[mode];
}
/** The net's answer over the plane, painted once into a small offscreen image. */
function regionImage(mode: number) {
  const m = memoFor(mode);
  if (m.img) return m.img;
  const W = 120, H = 95, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  if (!x) return null;
  const im = x.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = B2[0] + ((i + 0.5) / W) * (B2[1] - B2[0]), v = B2[3] - ((j + 0.5) / H) * (B2[3] - B2[2]);
    const pos = m.net.f([u, v]) >= 0, k = 4 * (j * W + i);
    im.data[k] = pos ? 194 : 42; im.data[k + 1] = pos ? 115 : 111; im.data[k + 2] = pos ? 0 : 214; im.data[k + 3] = 40;
  }
  x.putImageData(im, 0, 0);
  m.img = c;
  return c;
}

export function MemoFig() {
  const T = F.memo;
  const [mode, setMode] = useState(0);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, m = memoFor(mode), labels = mode === 0 ? TRAIN.map((p) => p.y) : coinLabels(MEMO_COIN_SEED);
    const P = wide ? plane(12, 30, w * 0.56 - 12, h - 56, B2) : plane(8, 26, w - 16, Math.round(((w - 16) * 3.8) / 4.8), B2);
    tag(ctx, T.net, P.X(B2[0]), P.Y(B2[3]) - 12, INK, 12.5, "left", 700);
    const img = regionImage(mode);
    if (img) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(img, P.X(B2[0]), P.Y(B2[3]), (B2[1] - B2[0]) * P.k, (B2[3] - B2[2]) * P.k); ctx.restore(); }
    ctx.save(); clipTo(ctx, P); blobs(ctx, P, 0.6); ctx.restore();
    frame(ctx, P);
    axisNames(ctx, P, F.axisX, F.axisY);
    TRAIN.forEach((p, i) => dot(ctx, P.X(p.x[0]), P.Y(p.x[1]), labels[i], 5.4, 1, labels[i] !== p.y ? rgba(INK, 0.7) : null));
    const x0 = wide ? w * 0.56 + 24 : 14, y0 = wide ? 44 : P.Y(B2[2]) + 30, bw = wide ? w - x0 - 70 : w - 90;
    tag(ctx, `${T.train}  ${Math.round(m.net.trainE * N2)}/${N2}`, x0, y0, INK, 13.5, "left", 800);
    bar(ctx, x0, y0 + 14, bw, 14, m.net.trainE, 0.6, INK, fmt(m.net.trainE, 2));
    tag(ctx, T.test, x0, y0 + 52, C.truth, 13.5, "left", 800);
    bar(ctx, x0, y0 + 66, bw, 14, m.net.testE, 0.6, C.truth, fmt(m.net.testE, 3));
    tag(ctx, T.graded, x0, y0 + 96, MUTED, 12, "left", 600);
    if (mode === 1) { dot(ctx, x0 + 5, y0 + 124, 1, 5, 1, rgba(INK, 0.7)); tag(ctx, T.flipped, x0 + 18, y0 + 124, MUTED, 12, "left", 700); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.labels}>
        <span>{T.labels}</span>
        {T.modes.map((s, i) => <button key={s} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07b · keep growing p past n: double descent                         */
/* ------------------------------------------------------------------ */

const ddCache: Record<string, ReturnType<typeof ddCurve>> = {};
const dd = (n: number, s = 1) => (ddCache[`${n}:${s}`] ??= ddCurve(n === N1 ? TRAIN1 : SET1, s));
const YMAX = 1e4;

/** A small triangle at the top of a chart for values above its range. */
function offTop(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x - 5, y + 3); ctx.lineTo(x + 5, y + 3); ctx.closePath(); ctx.fill(); ctx.restore();
}

export function DdCurveFig() {
  const T = F.ddCurve;
  const [p, setP] = useState(8);
  const [n, setN] = useState(N1);
  const pts = n === N1 ? TRAIN1 : SET1;
  const g = useMemo(() => mnFit(n === N1 ? TRAIN1 : SET1, p).g, [p, n]);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, cv = dd(n);
    const P = wide ? oneD(16, 14, w * 0.38 - 16, h - 44) : oneD(10, 10, w - 20, 190);
    oneDFrame(ctx, P);
    const out = fn(ctx, P, g, C.pos, 2.6);
    pts.forEach((q) => pt1(ctx, P, q.x, q.y, n > 20 ? 3 : 3.6));
    if (out) tag(ctx, F.degree.off, P.x + P.w - 6, P.y + 14, C.bad, 12, "right", 700);
    tag(ctx, T.fit, P.x + 6, P.y + 12, C.pos, 12, "left", 700);
    const A = wide ? chart(w * 0.38 + 70, 30, w * 0.62 - 94, h - 82, 1, DD_PMAX, 0.01, YMAX, true, true) : chart(56, P.y + P.h + 52, w - 76, h - P.y - P.h - 132, 1, DD_PMAX, 0.01, YMAX, true, true);
    ctx.save(); ctx.fillStyle = "rgba(124,58,237,0.05)"; ctx.fillRect(A.X(n), A.y, A.x + A.w - A.X(n), A.h); ctx.restore();
    axes(ctx, A, [1, 3, 10, 30, 100], [0.01, 0.1, 1, 10, 100, 1000, 1e4], (v) => String(v), (v) => (v < 1 ? String(v) : comma(v)), T.x, T.y);
    const ps = cv.map((c) => c.p);
    ctx.save(); clipChart(ctx, A, 3);
    polyline(ctx, A, ps, cv.map((c) => Math.max(c.train, 0.0101)), INK, 2.2);
    polyline(ctx, A, ps, cv.map((c) => c.test), C.truth, 2.6);
    ctx.restore();
    cv.forEach((c) => { if (c.test > YMAX) offTop(ctx, A.X(c.p), A.y + 2, C.truth); });
    seg(ctx, A.X(n), A.y, A.X(n), A.y + A.h, C.bound, 1.6, [5, 4]);
    tag(ctx, T.thresh, A.X(n) + 5, A.y + A.h - 12, C.bound, 12, "left", 800);
    if (wide) { tag(ctx, T.classic, A.X(Math.sqrt(n)), A.y + 12, MUTED, 11.5, "center", 700); tag(ctx, T.modern, (A.X(n) + A.x + A.w) / 2, A.y + 12, C.bound, 11.5, "center", 700); }
    seg(ctx, A.X(p), A.y, A.X(p), A.y + A.h, rgba(INK, 0.35), 1.2, [3, 4]);
    const c = cv[p - 1];
    const rx = wide ? A.x + 10 : 14, ry = wide ? A.y + 34 : A.y + A.h + 44;
    tag(ctx, `p = ${p}   ${T.train} ${c.train < 1e-6 ? "0" : fmt(c.train, 3)}`, rx, ry, INK, 13, "left", 800);
    tag(ctx, `${T.test} ${c.test < 10 ? fmt(c.test, 3) : c.test < 1e4 ? fmt(c.test, 1) : comma(c.test)}`, rx, ry + 20, C.truth, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={520}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.p} <b>{p}</b></span>
        <input type="range" min={1} max={DD_PMAX} step={1} value={p} onChange={(e) => setP(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.n}>
        <span>{T.n}</span>
        {[N1, 30].map((v) => <button key={v} type="button" className={n === v ? "on" : ""} onClick={() => setN(v)}>{v}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07c · which interpolant? the smallest norm, and what "small" means   */
/* ------------------------------------------------------------------ */

export function DdNormFig() {
  const T = F.ddNorm;
  const [p, setP] = useState(40);
  const [s, setS] = useState(1);
  const g = useMemo(() => mnFit(TRAIN1, p, s).g, [p, s]);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, cv = dd(N1, s), other = dd(N1, 1 - s);
    const P = wide ? oneD(16, 14, w * 0.38 - 16, h - 44) : oneD(10, 10, w - 20, 190);
    oneDFrame(ctx, P);
    const out = fn(ctx, P, g, C.pos, 2.6);
    TRAIN1.forEach((q) => pt1(ctx, P, q.x, q.y));
    if (out) tag(ctx, F.degree.off, P.x + P.w - 6, P.y + 14, C.bad, 12, "right", 700);
    tag(ctx, T.fit, P.x + 6, P.y + 12, C.pos, 12, "left", 700);
    const A = wide ? chart(w * 0.38 + 70, 30, w * 0.62 - 94, h - 82, 1, DD_PMAX, 0.1, 1000, true, true) : chart(56, P.y + P.h + 52, w - 76, h - P.y - P.h - 132, 1, DD_PMAX, 0.1, 1000, true, true);
    axes(ctx, A, [1, 3, 10, 30, 100], [0.1, 1, 10, 100, 1000], (v) => String(v), (v) => (v < 1 ? String(v) : comma(v)), T.x, T.y);
    const ps = cv.map((c) => c.p);
    ctx.save(); clipChart(ctx, A, 3);
    polyline(ctx, A, ps, other.map((c) => c.norm), rgba(C.pos, 0.25), 1.6, [4, 4]);
    polyline(ctx, A, ps, cv.map((c) => c.norm), C.pos, 2.6);
    ctx.restore();
    seg(ctx, A.X(N1), A.y, A.X(N1), A.y + A.h, C.bound, 1.6, [5, 4]);
    tag(ctx, "p = n", A.X(N1) + 5, A.y + A.h - 12, C.bound, 12, "left", 800);
    seg(ctx, A.X(p), A.y, A.X(p), A.y + A.h, rgba(INK, 0.35), 1.2, [3, 4]);
    const c = cv[p - 1];
    const rx = wide ? A.x + 10 : 14, ry = wide ? A.y + 10 : A.y + A.h + 44;
    tag(ctx, `p = ${p}   ${T.norm} ${c.norm < 100 ? fmt(c.norm, 2) : comma(c.norm)}`, rx, ry, C.pos, 13, "left", 800);
    tag(ctx, `${T.test} ${c.test < 100 ? fmt(c.test, 3) : comma(c.test)}`, rx, ry + 20, C.truth, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={520}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.p} <b>{p}</b></span>
        <input type="range" min={1} max={DD_PMAX} step={1} value={p} onChange={(e) => setP(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.w}>
        <span>{T.w}</span>
        {T.ws.map((v, i) => <button key={v} type="button" className={s === 1 - i ? "on" : ""} onClick={() => setS(1 - i)}>{v}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08a · margin: a band around a line through the origin               */
/* ------------------------------------------------------------------ */

const DS = [2, 1000, 1e6];
const dName = (d: number) => (d >= 1e6 ? "100만" : comma(d));

export function MarginFig() {
  const T = F.margin;
  const th = useRef(BAYES_TH + 0.55);
  const [g, setG] = useState(0.2);
  const [di, setDi] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, a = th.current, wv = [Math.cos(a), Math.sin(a)];
    const P = wide ? plane(12, 12, w * 0.52 - 12, h - 24, B2) : plane(8, 8, w - 16, Math.round(((w - 16) * 3.8) / 4.8), B2);
    const L: Line = { w: [wv[0], wv[1]], b: 0 };
    ctx.save(); clipTo(ctx, P);
    // the band |w·x| < γ
    const d = [-wv[1], wv[0]];
    ctx.beginPath();
    ctx.moveTo(P.X(-4 * d[0] + g * wv[0]), P.Y(-4 * d[1] + g * wv[1])); ctx.lineTo(P.X(4 * d[0] + g * wv[0]), P.Y(4 * d[1] + g * wv[1]));
    ctx.lineTo(P.X(4 * d[0] - g * wv[0]), P.Y(4 * d[1] - g * wv[1])); ctx.lineTo(P.X(-4 * d[0] - g * wv[0]), P.Y(-4 * d[1] - g * wv[1])); ctx.closePath();
    ctx.fillStyle = rgba(C.bound, 0.1); ctx.fill();
    drawLine(ctx, P, { w: L.w, b: -g }, rgba(C.bound, 0.6), 1.2, [4, 3]);
    drawLine(ctx, P, { w: L.w, b: g }, rgba(C.bound, 0.6), 1.2, [4, 3]);
    ctx.beginPath(); ctx.arc(P.X(0), P.Y(0), R_MAX * P.k, 0, Math.PI * 2); ctx.setLineDash([2, 4]); ctx.strokeStyle = rgba(INK, 0.3); ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
    drawLine(ctx, P, L, INK, 2.4);
    ctx.restore();
    frame(ctx, P);
    tag(ctx, `ρ = ${fmt(R_MAX, 2)}`, P.X(R_MAX * 0.72), P.Y(-R_MAX * 0.72) + 4, MUTED, 11.5, "left", 700);
    const mg = margins(a);
    TRAIN.forEach((p, i) => dot(ctx, P.X(p.x[0]), P.Y(p.x[1]), p.y, 5.2, 1, mg[i] < 0 ? C.bad : mg[i] < g ? C.bound : null));
    // handle on the normal, 1.3 from the origin
    const hx = P.X(1.3 * wv[0]), hy = P.Y(1.3 * wv[1]);
    seg(ctx, P.X(0), P.Y(0), hx, hy, rgba(C.pos, 0.6), 1.6);
    grip(ctx, hx, hy, C.pos, t, f.fresh && !f.reduce);
    f.add({ id: "th", x: hx, y: hy, move: (px, py) => { const u = P.U(px), v = P.V(py); if (Math.hypot(u, v) > 0.3) th.current = Math.atan2(v, u); } });
    if (f.fresh) { const right = hx + 16 + textWidth(ctx, T.hint, 12.5, 700) < w - 6; tag(ctx, T.hint, right ? hx + 16 : hx - 16, hy - 16, INK, 12.5, right ? "left" : "right", 700); }
    // readouts
    const D = DS[di], lossG = marginLoss(a, g), term = marginTerm(g, N2), nM = marginN(g, 0.1), nV = vcN(D, 0.1);
    const x0 = wide ? w * 0.52 + 24 : 14, y0 = wide ? 40 : P.Y(B2[2]) + 30;
    dot(ctx, x0 + 6, y0, 1, 4.5, 1, C.bound);
    tag(ctx, `${T.lossG}  ${Math.round(lossG * N2)}/${N2}`, x0 + 20, y0, INK, 14, "left", 800);
    tag(ctx, `${T.term}`, x0, y0 + 28, MUTED, 12, "left", 700);
    tag(ctx, `${T.at20} ${fmt(term, 2)}`, x0, y0 + 48, C.bound, 13.5, "left", 800);
    tag(ctx, T.needHead, x0, y0 + 80, INK, 12.5, "left", 800);
    tag(ctx, `${T.needM}: n = ${comma(nM)}`, x0, y0 + 102, C.bound, 13, "left", 800);
    tag(ctx, `${T.needV} (D = ${dName(D)}): n = ${comma(nV)}`, x0, y0 + 124, MUTED, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={450}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.gamma} <b>{fmt(g, 2)}</b></span>
        <input type="range" min={0.05} max={0.8} step={0.01} value={g} onChange={(e) => setG(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.D}>
        <span>{T.D}</span>
        {DS.map((v, i) => <button key={v} type="button" className={di === i ? "on" : ""} onClick={() => setDi(i)}>{dName(v)}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08b · PAC-Bayes: a posterior bump over the line's angle             */
/* ------------------------------------------------------------------ */

const DEG = Math.PI / 180;
const ANG0 = -60, ANG1 = 140;
let landCache: { a: number[]; e: number[]; r: number[] } | null = null;
const land = () => {
  if (landCache) return landCache;
  const a: number[] = [], e: number[] = [], r: number[] = [];
  for (let x = ANG0; x <= ANG1; x += 0.25) { a.push(x); e.push(angErr(x * DEG)); r.push(angRisk(x * DEG)); }
  return (landCache = { a, e, r });
};

export function PacBayesFig() {
  const T = F.pacBayes;
  const ctr = useRef(45 * DEG);
  const [ls, setLs] = useState(Math.log10(0.15));
  const s = 10 ** ls;
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100 || h < 100) return;
    const wide = w >= 620, L = land(), c = ctr.current, r = pacBayes(c, s);
    const A = wide ? chart(56, 36, w * 0.66 - 56, h - 84, ANG0, ANG1, 0, 0.8) : chart(46, 36, w - 62, h - 214, ANG0, ANG1, 0, 0.8);
    axes(ctx, A, [-60, -30, 0, 30, 60, 90, 120], [0, 0.2, 0.4, 0.6, 0.8], (v) => `${v}°`, (v) => fmt(v, 1), T.x, "");
    // prior and posterior bumps (heights scaled to the chart)
    const bump = (mu: number, sd: number, col: string, fill: boolean, dash?: number[]) => {
      ctx.save(); clipChart(ctx, A);
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) { const x = ANG0 + ((ANG1 - ANG0) * i) / 200, z = (x * DEG - mu) / sd, y = 0.55 * Math.exp(-0.5 * z * z); if (i) ctx.lineTo(A.X(x), A.Y(y)); else ctx.moveTo(A.X(x), A.Y(y)); }
      if (fill) { ctx.lineTo(A.X(ANG1), A.Y(0)); ctx.lineTo(A.X(ANG0), A.Y(0)); ctx.closePath(); ctx.fillStyle = rgba(col, 0.14); ctx.fill(); }
      else { ctx.strokeStyle = col; ctx.lineWidth = 1.4; if (dash) ctx.setLineDash(dash); ctx.stroke(); }
      ctx.restore();
    };
    bump(0, PRIOR_S, rgba(MUTED, 0.8), false, [4, 4]);
    tag(ctx, T.prior, A.X(0), A.Y(0.55) - 10, MUTED, 11.5, "center", 700);
    bump(c, s, C.bound, true);
    polyline(ctx, A, L.a, L.r, C.truth, 2.2);
    polyline(ctx, A, L.a, L.e, INK, 1.8);
    const hx = A.X(c / DEG), hy = A.Y(0.55);
    seg(ctx, hx, hy, hx, A.y + A.h, rgba(C.bound, 0.5), 1.2, [3, 3]);
    grip(ctx, hx, hy, C.bound, t, f.fresh && !f.reduce);
    tag(ctx, T.post, hx + 14, hy - 12, C.bound, 12, "left", 800);
    f.add({ id: "c", x: hx, y: hy, w: 40, hh: 40, move: (px) => { ctr.current = clamp(A.U(px), ANG0 + 5, ANG1 - 5) * DEG; } });
    if (f.fresh) tag(ctx, T.hint, hx + 14, hy + 14, INK, 12, "left", 700);
    const x0 = wide ? w * 0.66 + 26 : 16, y0 = wide ? 50 : A.y + A.h + 46, step = wide ? 30 : 24;
    const rows: [string, string, string][] = [[T.emp, fmt(r.emp, 3), INK], [T.kl, fmt(r.kl, 2), MUTED], [T.bound, fmt(r.bound, 3), C.bound], [T.risk, fmt(r.risk, 3), C.truth]];
    rows.forEach(([k, v, col], i) => {
      const y = y0 + i * step;
      tag(ctx, k, x0, y, MUTED, 12, "left", 700);
      tag(ctx, v, x0 + 124, y, col, wide ? 15 : 13.5, "left", 800);
    });
    const ly = y0 + 4 * step + 10;
    seg(ctx, x0, ly, x0 + 22, ly, INK, 1.8);
    tag(ctx, T.trainErr, x0 + 28, ly, MUTED, 11.5, "left", 700);
    seg(ctx, x0 + (wide ? 0 : 170), ly + (wide ? 20 : 0), x0 + (wide ? 22 : 192), ly + (wide ? 20 : 0), C.truth, 2.2);
    tag(ctx, T.trueRisk, x0 + (wide ? 28 : 198), ly + (wide ? 20 : 0), MUTED, 11.5, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={470}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.s} <b>{fmt(s / DEG, 1)}°</b></span>
        <input type="range" min={-2} max={Math.log10(0.8)} step={0.01} value={ls} onChange={(e) => setLs(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09 · four bounds on forty training sets                              */
/* ------------------------------------------------------------------ */

type ReadSet = ReturnType<typeof readSets>[number];
let setsCache: ReadSet[] | null = null;
let radCache: number | null = null;
const pbCache: Record<string, ReturnType<typeof readPacBayes>[]> = {};

export function ReadFig() {
  const T = F.read;
  const [which, setWhich] = useState(0);
  const [ld, setLd] = useState(Math.log10(0.05));
  const [sel, setSel] = useState(0);
  const delta = 10 ** ld;
  const { ref, props } = useFig((ctx, w, h, _t, f) => {
    if (w < 100 || h < 100) return;
    const S = (setsCache ??= readSets()), rad = (radCache ??= radLines20());
    const key = delta.toFixed(4);
    const pb = which === 2 ? (pbCache[key] ??= S.map((s) => readPacBayes(s, delta))) : null;
    const rows = S.map((s, i) => {
      if (which === 0) return { lo: s.train, B: s.train + vcTerm(3, N2) + confTerm(N2, delta), R: s.R };
      if (which === 1) return { lo: s.train, B: s.train + rad + confTerm(N2, delta), R: s.R };
      if (which === 2) return { lo: pb![i].emp, B: pb![i].bound, R: pb![i].risk };
      return { lo: s.test, B: testBound(s.test, READ_TEST, delta), R: s.R };
    });
    const wide = w >= 620;
    const A = wide ? chart(50, 34, w * 0.68 - 60, h - 80, 0.5, READ_SETS + 0.5, 0, 2) : chart(40, 34, w - 54, 240, 0.5, READ_SETS + 0.5, 0, 2);
    axes(ctx, A, [1, 10, 20, 30, 40], [0, 0.5, 1, 1.5, 2], (v) => String(v), (v) => fmt(v, 1), T.setName, "");
    seg(ctx, A.x, A.Y(1), A.x + A.w, A.Y(1), C.bad, 1.6, [6, 4]);
    tag(ctx, T.one, A.x + A.w, A.Y(1) - 11, C.bad, 11.5, "right", 700);
    const cw = A.w / READ_SETS;
    let fails = 0, vac = 0, sum = 0;
    rows.forEach((r, i) => {
      const x = A.X(i + 1), on = i === sel, bad = r.R > r.B;
      if (bad) fails++;
      if (r.B >= 1) vac++;
      sum += r.B;
      ctx.save(); ctx.fillStyle = rgba(C.bound, on ? 0.45 : 0.22); ctx.fillRect(x - cw * 0.32, A.Y(Math.min(r.B, 2)), cw * 0.64, A.Y(r.lo) - A.Y(Math.min(r.B, 2))); ctx.restore();
      seg(ctx, x - cw * 0.36, A.Y(Math.min(r.B, 2)), x + cw * 0.36, A.Y(Math.min(r.B, 2)), C.bound, 2);
      seg(ctx, x - cw * 0.3, A.Y(r.lo), x + cw * 0.3, A.Y(r.lo), INK, 1.4);
      ctx.save(); ctx.fillStyle = bad ? C.bad : C.truth; ctx.beginPath(); ctx.arc(x, A.Y(r.R), Math.max(2.2, Math.min(4, cw * 0.28)), 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (on) { ctx.save(); ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 1; ctx.strokeRect(x - cw * 0.48, A.y, cw * 0.96, A.h); ctx.restore(); }
      f.add({ id: `c${i}`, x, y: A.y + A.h / 2, w: cw, hh: A.h, tap: () => setSel(i) });
    });
    // legend + readouts
    const x0 = wide ? w * 0.68 + 10 : 14, y0 = wide ? 40 : A.y + A.h + 42;
    tag(ctx, `${T.fail} ${fails}/${READ_SETS}`, x0, y0, fails ? C.bad : INK, 13.5, "left", 800);
    tag(ctx, `${T.vac} ${vac}/${READ_SETS}`, x0 + (wide ? 0 : 160), y0 + (wide ? 22 : 0), vac ? C.bad : INK, 13.5, "left", 800);
    tag(ctx, `${T.avg} ${fmt(sum / READ_SETS, 3)}`, x0, y0 + (wide ? 44 : 22), C.bound, 13.5, "left", 800);
    const ly = y0 + (wide ? 76 : 46);
    ctx.save(); ctx.fillStyle = C.truth; ctx.beginPath(); ctx.arc(x0 + 5, ly, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    tag(ctx, which === 2 ? T.gibbs : T.truth, x0 + 15, ly, MUTED, 11.5, "left", 700);
    seg(ctx, x0, ly + 20, x0 + 12, ly + 20, INK, 1.4);
    tag(ctx, which === 3 ? T.held : T.train, x0 + 15, ly + 20, MUTED, 11.5, "left", 700);
    // the selected training set, small
    const s = S[sel], r = rows[sel], P = plane(x0, ly + 56, w - x0 - 14, h - ly - 66, B2);
    const pts = samplePts(N2, 2000 + sel), L: Line = which === 2 ? { w: [Math.cos(s.thHat), Math.sin(s.thHat)], b: 0 } : erm(pts).line;
    ctx.save(); clipTo(ctx, P); blobs(ctx, P, 0.5); drawLine(ctx, P, L, INK, 1.8);
    pts.forEach((q) => dot(ctx, P.X(q.x[0]), P.Y(q.x[1]), q.y, 3.4));
    ctx.restore();
    frame(ctx, P);
    tag(ctx, `${T.setName} ${sel + 1}: ${which === 3 ? T.testShort : T.train} ${fmt(r.lo, 2)}, ${T.truth} ${fmt(r.R, 3)}`, x0, ly + 44, INK, 11.5, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={F.read.which}>
        <span>{F.read.which}</span>
        {F.read.ws.map((v, i) => <button key={v} type="button" className={which === i ? "on" : ""} onClick={() => setWhich(i)}>{v}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{F.read.delta} <b>{fmt(delta, 3)}</b></span>
        <input type="range" min={-2} max={Math.log10(0.5)} step={0.01} value={ld} onChange={(e) => setLd(Number(e.target.value))} />
      </label>
      <label className="ad-ctl" style={{ flex: "1 1 160px" }}>
        <span>{F.read.setName} <b>{sel + 1}</b></span>
        <input type="range" min={0} max={READ_SETS - 1} step={1} value={sel} onChange={(e) => setSel(Number(e.target.value))} />
      </label>
    </Figure>
  );
}
