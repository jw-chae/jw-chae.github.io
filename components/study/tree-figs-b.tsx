"use client";

/** Trees essay figures for 04 (AdaBoost), 05 (gradient boosting: residuals, the gradient, shrinkage) and 06 (XGBoost: leaf weight, split gain). */

import { useMemo, useRef, useState } from "react";
import { Figure } from "./fig-frame";
import { INK, MUTED, clamp, disc, fmt, grip, lerp, plane, rgba, seg, span, tag, vec, type Bounds } from "./fig-kit";
import type { Ctx } from "./kit";
import { treeFig } from "./tree-essay-copy";
import {
  ADA, ADA_T, BASE_LOGIT, DOM, FEAT, GB_NUS, LEAF, LEAF_EXACT, PAIR, TRAIN, XGB_BEST, XGB_LAMBDA, adaScore, askText, boxes, getGbSteps, getShrink,
  leafLoss, valText, xgbSplitAt, type Stump,
} from "./tree-essay-math";
import { C, HI, LO, XT, chart, classCol, dots, minus, poly, row, shade, tableAxes, tablePlane, tint, useStamp, useTreeFig, wrap, type TP } from "./tree-figkit";

const pct1 = (v: number) => `${(v * 100).toFixed(1)}%`;
const sgn = (v: number, d = 2) => (v >= 0 ? `+${fmt(v, d)}` : fmt(v, d));
const stumpText = (s: Stump, rich: string) => `${FEAT[s.f]} ${s.pol > 0 ? ">" : "≤"} ${valText(s.f, s.thr)} → ${rich}`;

/** The stump's line across the plane, with its "busy" side named. */
function stumpLine(ctx: Ctx, P: TP, s: Stump, label: string) {
  if (s.f === 0) {
    const x = P.X(s.thr);
    seg(ctx, x, P.y, x, P.y + P.h, C.gold, 2.8);
    tag(ctx, label, x + (s.pol > 0 ? 6 : -6), P.y + 12, C.rich, 12, s.pol > 0 ? "left" : "right", 800);
  } else {
    const y = P.Y(s.thr);
    seg(ctx, P.x, y, P.x + P.w, y, C.gold, 2.8);
    tag(ctx, label, P.x + P.w - 6, y + (s.pol > 0 ? -11 : 11), C.rich, 12, "right", 800);
  }
}

/* ------------------------------------------------------------------ */
/* 04 · AdaBoost: weights swell on the mistakes                          */
/* ------------------------------------------------------------------ */

const AGX = 63, AGY = 50;

export function AdaFig() {
  const T = treeFig.ada;
  const [r, setR] = useState(1);
  const stamp = useStamp();
  const cache = useRef(new Map<number, Float32Array>());
  const { ref, props } = useTreeFig((ctx, w, h, t, fr) => {
    const wide = w >= 620, rd = ADA[r - 1];
    const el = fr.reduce ? 9 : stamp(String(r), t), e = span(el, 0.05, 0.9);
    const P = wide ? tablePlane(52, 28, w * 0.56 - 64, h - 72) : tablePlane(44, 26, w - 58, 240);
    let grid = cache.current.get(r);
    if (!grid) {
      grid = new Float32Array(AGX * AGY);
      const rounds = ADA.slice(0, r);
      for (let gy = 0; gy < AGY; gy++) for (let gx = 0; gx < AGX; gx++) {
        grid[gy * AGX + gx] = adaScore(rounds, [P.d[0] + ((gx + 0.5) / AGX) * (P.d[1] - P.d[0]), P.d[2] + ((gy + 0.5) / AGY) * (P.d[3] - P.d[2])]);
      }
      cache.current.set(r, grid);
    }
    tableAxes(ctx, P, T.xl, T.yl);
    const cw = P.w / AGX, chh = P.h / AGY;
    for (let gy = 0; gy < AGY; gy++) for (let gx = 0; gx < AGX; gx++) {
      const v = grid[gy * AGX + gx];
      ctx.fillStyle = v >= 0.5 ? tint(C.rich, 0.05 + 0.13 * (v - 0.5) * 2) : tint(C.cheap, 0.05 + 0.13 * (0.5 - v) * 2);
      ctx.fillRect(P.x + gx * cw, P.y + P.h - (gy + 1) * chh, cw + 0.5, chh + 0.5);
    }
    stumpLine(ctx, P, rd.stump, T.richSide);
    // the weights this stump was fitted on, grown from the previous round's
    const prev = r > 1 ? ADA[r - 2].wBefore : rd.wBefore;
    const wt = (i: number) => lerp(prev[i], rd.wBefore[i], e);
    dots(ctx, P, TRAIN.X, TRAIN.y, { r: (i) => 2.5 + 15 * Math.sqrt(wt(i)), ring: (i) => rd.wrong[i] && e > 0.95 });

    // panel
    const x0 = wide ? w * 0.56 + 8 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 36 : P.y + P.h + 46;
    tag(ctx, `${T.round} ${r} / ${ADA_T}`, x0, y, INK, 14, "left", 800);
    tag(ctx, stumpText(rd.stump, T.rich), x0 + pw, y, C.gold, 13, "right", 800);
    y += 28;
    row(ctx, x0, y, pw, T.eps, `${fmt(rd.eps, 3)} (${T.wrongN} ${rd.wrong.filter(Boolean).length}${T.unit})`);
    row(ctx, x0, y + 21, pw, T.beta, fmt(rd.beta, 3));
    row(ctx, x0, y + 42, pw, T.vote, fmt(rd.vote, 3), C.gold);
    row(ctx, x0, y + 63, pw, T.share, `${Math.round(rd.wrongShare * 100)}%`, C.neg);
    y += 96;
    const Ch = chart(ctx, x0 + 30, y, pw - 34, (wide ? h - y - 40 : h - y - 40), { x0: 1, x1: ADA_T, y0: 0, y1: 0.7, xt: [1, 4, 8, 12], yt: [0, 0.2, 0.4, 0.6], xl: T.roundAxis, fy: (v) => fmt(v, 1) });
    poly(ctx, ADA.map((a, i) => [Ch.X(i + 1), Ch.Y(a.bound)] as [number, number]), rgba(INK, 0.55), 1.6, [5, 4]);
    poly(ctx, ADA.map((a, i) => [Ch.X(i + 1), Ch.Y(a.trainErr)] as [number, number]), C.gold, 2.4);
    disc(ctx, Ch.X(r), Ch.Y(rd.trainErr), 5, C.gold, "#ffffff", 1.4);
    disc(ctx, Ch.X(r), Ch.Y(rd.bound), 4, rgba(INK, 0.7));
    tag(ctx, `${T.bound} ${fmt(rd.bound, 3)}`, Ch.X(r) + (r > 8 ? -8 : 8), Ch.Y(rd.bound) - 12, rgba(INK, 0.8), 11.5, r > 8 ? "right" : "left", 700);
    tag(ctx, `${T.trainErr} ${pct1(rd.trainErr)}`, Ch.X(r) + (r > 8 ? -8 : 8), Ch.Y(rd.trainErr) + (rd.trainErr < 0.05 ? -14 : 14), C.gold, 11.5, r > 8 ? "right" : "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={680}>
      <div className="ad-ctl ad-seg">
        <button type="button" className="on" onClick={() => setR((v) => Math.min(ADA_T, v + 1))}>{T.next}</button>
        <button type="button" onClick={() => setR(1)}>{T.reset}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.round} <b>{r}</b></span>
        <input type="range" min={1} max={ADA_T} step={1} value={r} onChange={(ev) => setR(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05a · Fit the residuals: sticks shrink tree by tree                   */
/* ------------------------------------------------------------------ */

export function ResidualFig() {
  const T = treeFig.residual;
  const [m, setM] = useState(0);
  const stamp = useStamp();
  const { ref, props } = useTreeFig((ctx, w, h, t, fr) => {
    const wide = w >= 620, run = getGbSteps()[0], steps = run.steps, MAX = steps.length - 1;
    const el = fr.reduce ? 9 : stamp(String(m), t), e = span(el, 0.05, 0.8);
    const P = wide ? tablePlane(52, 28, w * 0.58 - 64, h - 72) : tablePlane(44, 26, w - 58, 250);
    tableAxes(ctx, P, T.xl, T.yl);
    // the next tree, fitted to the current residuals
    const next = m < MAX ? steps[m + 1].tree : null;
    if (next) {
      const bs = boxes(next);
      shade(ctx, P, bs, (b) => rgba(b.node.value >= 0 ? C.rich : C.cheap, Math.min(0.26, 0.05 + 0.0035 * Math.abs(b.node.value))));
      bs.forEach((b) => {
        const cx = (P.X(Math.max(b.m0, DOM[0] + 0.6)) + P.X(Math.min(b.m1, DOM[1] - 0.6))) / 2, cy = (P.Y(Math.max(b.a0, DOM[2] + 1)) + P.Y(Math.min(b.a1, DOM[3] - 1))) / 2;
        if (Math.abs(P.X(b.m1) - P.X(b.m0)) > 46 && Math.abs(P.Y(b.a0) - P.Y(b.a1)) > 22) tag(ctx, sgn(b.node.value, 1), cx, cy, b.node.value >= 0 ? C.rich : C.cheap, 12.5, "center", 800);
      });
    }
    const Fprev = steps[Math.max(0, m - 1)].F, Fcur = steps[m].F, k = wide ? 0.65 : 0.475;
    ctx.save(); ctx.beginPath(); ctx.rect(P.x, P.y - 2, P.w, P.h + 4); ctx.clip();
    TRAIN.X.forEach((x, i) => {
      const res = TRAIN.sold[i] - lerp(m > 0 ? Fprev[i] : Fcur[i], Fcur[i], e), px = P.X(x[0]), py = P.Y(x[1]);
      seg(ctx, px, py, px, py - res * k, res >= 0 ? C.rich : C.cheap, 3.2, undefined, "round");
      ctx.save(); ctx.fillStyle = "#ffffff"; ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    });
    ctx.restore();
    // panel
    const x0 = wide ? w * 0.58 + 8 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 36 : P.y + P.h + 46;
    tag(ctx, `${T.trees} ${m}`, x0, y, INK, 14, "left", 800);
    tag(ctx, `F₀ = ${fmt(run.F0, 1)}${T.eok}`, x0 + pw, y, MUTED, 12.5, "right", 700);
    y += 26;
    row(ctx, x0, y, pw, T.train, fmt(steps[m].train, 0), INK);
    row(ctx, x0, y + 21, pw, T.test, fmt(steps[m].test, 0), C.gold);
    y += 44;
    y = wrap(ctx, next ? T.nextNote : T.done, x0, y, pw, MUTED, 12, 17, 600) + 26;
    const Ch = chart(ctx, x0 + 30, y, pw - 34, h - y - 40, { x0: 0, x1: MAX, y0: 0, y1: 1900, xt: [0, 4, 8, 12], yt: [0, 500, 1000, 1500], xl: T.treesAxis, yl: "MSE" });
    poly(ctx, steps.map((s, j) => [Ch.X(j), Ch.Y(s.train)] as [number, number]), INK, 2);
    poly(ctx, steps.map((s, j) => [Ch.X(j), Ch.Y(s.test)] as [number, number]), C.gold, 2.4);
    disc(ctx, Ch.X(m), Ch.Y(steps[m].train), 4.5, INK);
    disc(ctx, Ch.X(m), Ch.Y(steps[m].test), 5, C.gold, "#ffffff", 1.4);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={640}>
      <div className="ad-ctl ad-seg">
        <button type="button" className="on" onClick={() => setM((v) => Math.min(12, v + 1))}>{T.add}</button>
        <button type="button" onClick={() => setM(0)}>{T.reset}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.trees} <b>{m}</b></span>
        <input type="range" min={0} max={12} step={1} value={m} onChange={(ev) => setM(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · In prediction space the residual is the negative gradient       */
/* ------------------------------------------------------------------ */

const GB: Bounds = [0, 240, 0, 240];
const GRAD_NU = 0.5, ABS_STEP = 10;

export function GradFig() {
  const T = treeFig.grad;
  const [kind, setKind] = useState(0);
  const F = useRef<number[]>([PAIR.F0, PAIR.F0]);
  const trail = useRef<number[][]>([]);
  const [steps, setSteps] = useState(0);
  const { ref, props } = useTreeFig((ctx, w, h, t, fr) => {
    const wide = w >= 620, Y = PAIR.y;
    const side = wide ? Math.min(h - 64, w * 0.52) : w - 52;
    const P = plane(wide ? 48 : 38, 24, side, side, GB);
    ctx.save(); ctx.beginPath(); ctx.rect(P.X(0), P.Y(240), 240 * P.k, 240 * P.k); ctx.clip();
    ctx.fillStyle = "#ffffff"; ctx.fillRect(P.X(0), P.Y(240), 240 * P.k, 240 * P.k);
    // contours of the loss around the answer
    for (let lv = 1; lv <= 7; lv++) {
      ctx.strokeStyle = "rgba(15,23,42,0.1)"; ctx.lineWidth = 1;
      ctx.beginPath();
      if (kind === 0) { ctx.arc(P.X(Y[0]), P.Y(Y[1]), lv * 26 * P.k, 0, Math.PI * 2); }
      else {
        const d = lv * 32 * P.k;
        ctx.moveTo(P.X(Y[0]) + d, P.Y(Y[1])); ctx.lineTo(P.X(Y[0]), P.Y(Y[1]) - d); ctx.lineTo(P.X(Y[0]) - d, P.Y(Y[1])); ctx.lineTo(P.X(Y[0]), P.Y(Y[1]) + d); ctx.closePath();
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.28)"; ctx.strokeRect(P.X(0), P.Y(240), 240 * P.k, 240 * P.k); ctx.restore();
    [0, 60, 120, 180, 240].forEach((v) => { tag(ctx, String(v), P.X(v), P.Y(0) + 11, MUTED, 11, "center", 600); tag(ctx, String(v), P.X(0) - 6, P.Y(v), MUTED, 11, "right", 600); });
    tag(ctx, T.xl, P.X(240), P.Y(0) + 27, MUTED, 11.5, "right", 600);
    tag(ctx, T.yl, P.X(0) + 2, P.Y(240) - 12, MUTED, 11.5, "left", 600);
    // the answer
    disc(ctx, P.X(Y[0]), P.Y(Y[1]), 7, C.tree, "#ffffff", 2);
    tag(ctx, `${T.answer} (${fmt(Y[0], 0)}, ${fmt(Y[1], 0)})`, P.X(Y[0]) + 12, P.Y(Y[1]) - 12, C.tree, 12, "left", 800);
    // the steps taken so far
    const tr = trail.current;
    if (tr.length) {
      poly(ctx, [...tr, F.current].map((q) => [P.X(q[0]), P.Y(q[1])] as [number, number]), rgba(C.gold, 0.55), 1.6, [4, 3]);
      tr.forEach((q) => disc(ctx, P.X(q[0]), P.Y(q[1]), 3, rgba(INK, 0.45)));
    }
    const f = F.current, r = [Y[0] - f[0], Y[1] - f[1]];
    const ng = kind === 0 ? r : r.map((v) => (Math.abs(v) < 1e-9 ? 0 : Math.sign(v)));
    const g = kind === 0 ? r : ng.map((v) => v * 30);
    vec(ctx, P, f, [f[0] + g[0], f[1] + g[1]], C.gold, 3);
    const fx = P.X(f[0]), fy = P.Y(f[1]);
    grip(ctx, fx, fy, C.gold, t, fr.fresh && !fr.reduce);
    disc(ctx, fx, fy, 4.5, INK);
    tag(ctx, T.pred, fx + (f[0] > 160 ? -12 : 12), fy + 16, INK, 12, f[0] > 160 ? "right" : "left", 700);
    if (fr.fresh) tag(ctx, T.hint, fx + (f[0] > 160 ? -14 : 14), fy + 34, C.gold, 12, f[0] > 160 ? "right" : "left", 700);
    fr.add({ id: "F", x: fx, y: fy, move: (px, py) => { F.current = [clamp(P.U(px), 6, 234), clamp(P.V(py), 6, 234)]; trail.current = []; if (steps) setSteps(0); } });

    // panel
    const x0 = wide ? P.X(240) + 44 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 44 : P.Y(0) + 52;
    tag(ctx, T.lossName[kind], x0, y, INK, 14, "left", 800);
    y += 28;
    row(ctx, x0, y, pw, T.res, `(${sgn(r[0], 1)}, ${sgn(r[1], 1)})`, C.tree);
    row(ctx, x0, y + 22, pw, T.ngrad, kind === 0 ? `(${sgn(ng[0], 1)}, ${sgn(ng[1], 1)})` : `(${sgn(ng[0], 0)}, ${sgn(ng[1], 0)})`, C.gold);
    const loss = kind === 0 ? 0.5 * (r[0] ** 2 + r[1] ** 2) : Math.abs(r[0]) + Math.abs(r[1]);
    row(ctx, x0, y + 44, pw, T.loss, fmt(loss, 0));
    row(ctx, x0, y + 66, pw, T.steps, String(steps), MUTED);
    y += 98;
    wrap(ctx, T.notes[kind], x0, y, pw, MUTED, 12, 17, 600);
  });
  const step = () => {
    const f = F.current, Y = PAIR.y, r = [Y[0] - f[0], Y[1] - f[1]];
    const d = kind === 0 ? r.map((v) => GRAD_NU * v) : r.map((v) => ABS_STEP * Math.sign(v));
    trail.current = [...trail.current, [...f]];
    F.current = [f[0] + d[0], f[1] + d[1]];
    setSteps((v) => v + 1);
  };
  const reset = () => { F.current = [PAIR.F0, PAIR.F0]; trail.current = []; setSteps(0); };
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={600}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.kind}>
        <span>{T.kind}</span>
        {T.kinds.map((nm, i) => <button key={nm} type="button" className={kind === i ? "on" : ""} onClick={() => { setKind(i); reset(); }}>{nm}</button>)}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" className="on" onClick={step}>{T.step}</button>
        <button type="button" onClick={reset}>{T.reset}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05c · Shrinkage: smaller steps, more trees, lower test error          */
/* ------------------------------------------------------------------ */

export function ShrinkFig() {
  const T = treeFig.shrink;
  const [j, setJ] = useState(0);
  const { ref, props } = useTreeFig((ctx, w, h) => {
    const wide = w >= 620, S = getShrink(), cur = S[j];
    const cx = wide ? 60 : 48, cw = wide ? w * 0.66 - 76 : w - 64, ch = wide ? h - 76 : 280;
    const Ch = chart(ctx, cx, 30, cw, ch, { x0: 1, x1: 200, y0: 0, y1: 800, logX: true, xt: [1, 2, 5, 10, 20, 50, 100, 200], yt: [0, 200, 400, 600, 800], xl: T.mAxis, yl: T.yAxis });
    ctx.save(); ctx.beginPath(); ctx.rect(Ch.x, Ch.y - 2, Ch.w, Ch.h + 2); ctx.clip();
    S.forEach((s, i) => {
      if (i === j) return;
      poly(ctx, s.test.slice(1).map((v, m) => [Ch.X(m + 1), Ch.Y(v)] as [number, number]), "rgba(31,36,48,0.18)", 1.3);
    });
    poly(ctx, cur.train.slice(1).map((v, m) => [Ch.X(m + 1), Ch.Y(v)] as [number, number]), rgba(INK, 0.45), 1.4, [4, 4]);
    poly(ctx, cur.test.slice(1).map((v, m) => [Ch.X(m + 1), Ch.Y(v)] as [number, number]), C.gold, 2.8);
    ctx.restore();
    const bx = Ch.X(cur.best), by = Ch.Y(cur.bestTest);
    disc(ctx, bx, by, 6, C.gold, "#ffffff", 1.6);
    tag(ctx, `M = ${cur.best}, ${fmt(cur.bestTest, 0)}`, bx, by + 18, C.gold, 12.5, "center", 800);
    seg(ctx, Ch.x, Ch.Y(100), Ch.x + Ch.w, Ch.Y(100), "rgba(15,23,42,0.3)", 1, [2, 4]);
    tag(ctx, T.floor, Ch.x + Ch.w - 4, Ch.Y(100) + 11, MUTED, 11.5, "right", 600);
    // panel
    const x0 = wide ? w * 0.66 + 4 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 44 : Ch.y + Ch.h + 50;
    tag(ctx, `ν = ${GB_NUS[j]}`, x0, y, C.gold, 18, "left", 800);
    y += 32;
    row(ctx, x0, y, pw, T.bestM, String(cur.best));
    row(ctx, x0, y + 22, pw, T.bestTest, fmt(cur.bestTest, 0), C.gold);
    row(ctx, x0, y + 44, pw, T.at200, fmt(cur.test[200], 0));
    y += 76;
    y = wrap(ctx, T.note, x0, y, pw, MUTED, 12, 17, 600) + 18;
    // the best test error each ν reaches
    tag(ctx, T.bars, x0, y, INK, 12, "left", 700);
    y += 16;
    const bw = (pw - 8) / S.length, top = 420, bh = Math.max(40, (wide ? h - y - 34 : 90));
    S.forEach((s, i) => {
      const hh2 = (s.bestTest / top) * bh, bx = x0 + i * bw;
      ctx.fillStyle = i === j ? C.gold : "rgba(31,36,48,0.2)";
      ctx.fillRect(bx + 4, y + bh - hh2, bw - 8, hh2);
      tag(ctx, fmt(s.bestTest, 0), bx + bw / 2, y + bh - hh2 - 9, i === j ? C.gold : MUTED, 11, "center", 700);
      tag(ctx, String(GB_NUS[i]), bx + bw / 2, y + bh + 11, i === j ? C.gold : MUTED, 11, "center", 700);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={680}>
      <div className="ad-ctl ad-seg" role="group" aria-label="ν">
        <span>{T.nu}</span>
        {GB_NUS.map((nu, i) => <button key={nu} type="button" className={j === i ? "on" : ""} onClick={() => setJ(i)}>{String(nu)}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06a · One leaf: the true loss, its quadratic, and λ                   */
/* ------------------------------------------------------------------ */

export function LeafFig() {
  const T = treeFig.leaf;
  const [kind, setKind] = useState(0);
  const [lam, setLam] = useState(0);
  const { ref, props } = useTreeFig((ctx, w, h) => {
    const wide = w >= 620, k = kind === 0 ? "sq" : "log", GHs = kind === 0 ? LEAF.sq : LEAF.log;
    const L0 = leafLoss(k, 0), q = (v: number, l: number) => L0 + GHs.G * v + 0.5 * (GHs.H + l) * v * v;
    const wlo = kind === 0 ? -8 : -0.4, whi = kind === 0 ? 60 : 3, ylo = kind === 0 ? q(-GHs.G / GHs.H, 0) - 600 : 8, yhi = L0 + (kind === 0 ? 1600 : 1.5);
    const d = kind === 0 ? 1 : 3;
    const cx = wide ? 66 : 50, cw = wide ? w * 0.62 - 82 : w - 66, ch = wide ? h - 76 : 260;
    const Ch = chart(ctx, cx, 30, cw, ch, { x0: wlo, x1: whi, y0: ylo, y1: yhi, xt: kind === 0 ? [0, 20, 40, 60] : [0, 1, 2, 3], yt: kind === 0 ? [6000, 8000, 10000, 12000, 14000] : [8, 10, 12, 14], xl: T.wAxis, yl: T.yAxis });
    ctx.save(); ctx.beginPath(); ctx.rect(Ch.x, Ch.y, Ch.w, Ch.h); ctx.clip();
    const xs = Array.from({ length: 161 }, (_, i) => wlo + ((whi - wlo) * i) / 160);
    poly(ctx, xs.map((v) => [Ch.X(v), Ch.Y(leafLoss(k, v))] as [number, number]), rgba(INK, 0.75), 2.4);
    if (lam > 0) poly(ctx, xs.map((v) => [Ch.X(v), Ch.Y(q(v, 0))] as [number, number]), rgba(C.gold, 0.45), 1.6, [5, 4]);
    poly(ctx, xs.map((v) => [Ch.X(v), Ch.Y(q(v, lam))] as [number, number]), C.gold, 2.4, kind === 0 && lam === 0 ? [7, 5] : undefined);
    ctx.restore();
    const ws = -GHs.G / (GHs.H + lam), ex = kind === 0 ? LEAF_EXACT.sq : LEAF_EXACT.log;
    seg(ctx, Ch.X(ex), Ch.y + Ch.h, Ch.X(ex), Ch.Y(leafLoss(k, ex)), "rgba(31,36,48,0.35)", 1, [3, 3]);
    disc(ctx, Ch.X(ex), Ch.Y(leafLoss(k, ex)), 4, INK);
    tag(ctx, `${T.exact} ${fmt(ex, d)}`, Ch.X(ex) + 6, Ch.y + Ch.h - 12, INK, 11.5, "left", 700);
    seg(ctx, Ch.X(ws), Ch.y + Ch.h, Ch.X(ws), Ch.Y(q(ws, lam)), rgba(C.gold, 0.7), 1.2, [3, 3]);
    disc(ctx, Ch.X(ws), Ch.Y(q(ws, lam)), 6, C.gold, "#ffffff", 1.6);
    tag(ctx, `w* ${fmt(ws, d)}`, Ch.X(ws), Ch.Y(q(ws, lam)) - 18, C.gold, 12.5, "center", 800);
    seg(ctx, Ch.X(0), Ch.y, Ch.X(0), Ch.y + Ch.h, "rgba(15,23,42,0.2)", 1);
    // legend and readout
    const x0 = wide ? w * 0.62 + 4 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 40 : Ch.y + Ch.h + 48;
    tag(ctx, `${T.leafName} (${LEAF_EXACT.n}${T.unit}, ${T.rich} ${LEAF_EXACT.pos})`, x0, y, INK, 12.5, "left", 800);
    y += 24;
    seg(ctx, x0, y, x0 + 22, y, rgba(INK, 0.75), 2.4); tag(ctx, T.trueLoss[kind], x0 + 30, y, MUTED, 12, "left", 600);
    seg(ctx, x0, y + 20, x0 + 22, y + 20, C.gold, 2.4); tag(ctx, T.quad, x0 + 30, y + 20, MUTED, 12, "left", 600);
    y += 50;
    row(ctx, x0, y, pw, "G = Σg", fmt(GHs.G, kind === 0 ? 1 : 2));
    row(ctx, x0, y + 21, pw, "H = Σh", fmt(GHs.H, kind === 0 ? 0 : 2));
    row(ctx, x0, y + 42, pw, "w* = −G/(H+λ)", fmt(ws, d), C.gold);
    y += 72;
    wrap(ctx, kind === 0 ? (lam === 0 ? T.sqNote0 : T.sqNote.split("{l}").join(String(lam))) : T.logNote.split("{b}").join(fmt(BASE_LOGIT, 2)), x0, y, pw, MUTED, 12, 17, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={600}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.kind}>
        <span>{T.kind}</span>
        {T.kinds.map((nm, i) => <button key={nm} type="button" className={kind === i ? "on" : ""} onClick={() => setKind(i)}>{nm}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>λ <b>{fmt(lam, 1)}</b></span>
        <input type="range" min={0} max={20} step={0.5} value={lam} onChange={(ev) => setLam(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06b · Split gain with λ = 1, and the γ gate                           */
/* ------------------------------------------------------------------ */

export function GainFig() {
  const T = treeFig.xgain;
  const [feat, setFeat] = useState(1);
  const [gamma, setGamma] = useState(0);
  const thr = useRef<number[]>([13.5, 3.85]);
  const [, setMoved] = useState(false);
  const curves = useMemo(() => [0, 1].map((f) => {
    const lo = LO[f], hi = HI[f];
    return Array.from({ length: 241 }, (_, k) => { const th = lo + ((hi - lo) * k) / 240; return [th, xgbSplitAt(f, th).gain] as [number, number]; });
  }), []);
  const { ref, props } = useTreeFig((ctx, w, h, t, fr) => {
    const wide = w >= 620;
    const P = wide ? tablePlane(54, 28, w * 0.46 - 66, h - 72) : tablePlane(44, 26, w - 58, 220);
    tableAxes(ctx, P, T.xl, T.yl);
    const th = thr.current[feat], s = xgbSplitAt(feat, th, XGB_LAMBDA, gamma);
    dots(ctx, P, TRAIN.X, TRAIN.y);
    if (wide) {
      const placed: [number, number][] = [];
      TRAIN.X.forEach((x, i) => {
        const lx2 = P.X(x[0]) + 6, ly2 = P.Y(x[1]) - 8;
        if (placed.some(([a, b]) => Math.abs(a - lx2) < 26 && Math.abs(b - ly2) < 12)) return;
        placed.push([lx2, ly2]);
        tag(ctx, String(TRAIN.sold[i]), lx2, ly2, rgba(classCol(TRAIN.y[i]), 0.85), 11, "left", 600);
      });
    }
    const lx = feat === 0 ? P.X(th) : P.x + P.w, ly = feat === 0 ? P.y : P.Y(th);
    if (feat === 0) seg(ctx, P.X(th), P.y, P.X(th), P.y + P.h, C.gold, 2.6);
    else seg(ctx, P.x, P.Y(th), P.x + P.w, P.Y(th), C.gold, 2.6);
    grip(ctx, lx, ly, C.gold, t, fr.fresh && !fr.reduce);
    if (fr.fresh) tag(ctx, T.hint, feat === 0 ? lx + 16 : lx - 16, feat === 0 ? ly + 18 : ly - 20, C.gold, 12, feat === 0 ? "left" : "right", 700);
    const setTh = (v: number) => { thr.current[feat] = clamp(v, LO[feat] + 0.1, HI[feat] - 0.1); setMoved(true); };
    fr.add(feat === 0
      ? { id: "line", x: P.X(th), y: P.y + P.h / 2, w: 30, hh: P.h, move: (px) => setTh(P.U(px)) }
      : { id: "line", x: P.x + P.w / 2, y: P.Y(th), w: P.w, hh: 30, move: (_px, py) => setTh(P.V(py)) });
    // panel
    const x0 = wide ? w * 0.46 + 10 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 34 : P.y + P.h + 44;
    tag(ctx, `${askText(feat, th)} ?`, x0, y, C.gold, 17, "left", 800);
    tag(ctx, `λ = ${XGB_LAMBDA}, γ = ${gamma}`, x0 + pw, y, MUTED, 12.5, "right", 700);
    y += 28;
    row(ctx, x0, y, pw, T.left, `G ${sgn(s.L.G, 0)}, H ${s.L.H}`);
    row(ctx, x0, y + 21, pw, T.right, `G ${sgn(s.R.G, 0)}, H ${s.R.H}`);
    tag(ctx, T.gain, x0, y + 48, INK, 13.5, "left", 800);
    tag(ctx, fmt(s.gain, 0), x0 + pw, y + 48, s.gain > 0 ? C.tree : C.neg, 20, "right", 800);
    y += 72;
    const best = XGB_BEST[feat], top2 = XGB_BEST[0].gain >= XGB_BEST[1].gain ? 0 : 1, all = XGB_BEST[top2];
    const verdict = all.gain - gamma > 0 ? `${T.cut} ${askText(top2, all.thr)} (${fmt(all.gain, 0)})` : T.noCut;
    tag(ctx, verdict, x0, y, all.gain - gamma > 0 ? C.tree : C.neg, 12.5, "left", 800);
    y += 22;
    const lo = LO[feat], hi = HI[feat];
    const Ch = chart(ctx, x0 + 40, y + 10, pw - 44, h - y - 50, { x0: lo, x1: hi, y0: 0, y1: 20000, xt: XT[feat], yt: [0, 10000, 20000], yl: T.curve, fx: minus });
    ctx.save(); ctx.fillStyle = "rgba(224,49,79,0.07)"; ctx.fillRect(Ch.x, Ch.Y(gamma), Ch.w, Ch.y + Ch.h - Ch.Y(gamma)); ctx.restore();
    seg(ctx, Ch.x, Ch.Y(gamma), Ch.x + Ch.w, Ch.Y(gamma), C.neg, 1.6, [5, 4]);
    tag(ctx, `γ ${gamma}`, Ch.x + Ch.w, Ch.Y(gamma) - 10, C.neg, 11.5, "right", 700);
    poly(ctx, curves[feat].map(([a, b]) => [Ch.X(a), Ch.Y(Math.max(0, b))] as [number, number]), rgba(INK, 0.75), 1.6);
    disc(ctx, Ch.X(best.thr), Ch.Y(best.gain), 4, INK);
    seg(ctx, Ch.X(th), Ch.y, Ch.X(th), Ch.y + Ch.h, rgba(C.gold, 0.7), 1.4, [3, 3]);
    disc(ctx, Ch.X(th), Ch.Y(Math.max(0, s.gain + gamma)), 5, C.gold, "#ffffff", 1.5);
    fr.add({ id: "chart", x: Ch.x + Ch.w / 2, y: Ch.y + Ch.h / 2, w: Ch.w, hh: Ch.h, move: (px) => setTh(Ch.U(px)) });
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.featName}>
        <span>{T.featName}</span>
        {[1, 0].map((f) => <button key={f} type="button" className={feat === f ? "on" : ""} onClick={() => setFeat(f)}>{T.feats[f]}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>γ <b>{gamma}</b></span>
        <input type="range" min={0} max={20000} step={500} value={gamma} onChange={(ev) => setGamma(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}
