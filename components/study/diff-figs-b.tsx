"use client";

/** Diffusion 04-06 as essay figures: one training problem, why its best answer is an average, the answer as an arrow
 *  field over the plane, one point walking back, a crowd walking back, and guidance bending the walk. */

import { useEffect, useMemo, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import {
  INK, MUTED, chip, clamp, clipTo, disc, ease, fmt, grip, hbar, lerp, paper, pct, plane, rgba, seg, span, tag, text, useFig, vec, type Bounds,
} from "./fig-kit";
import { Figure } from "./fig-frame";
import { diffFig } from "./diff-essay-copy";
import {
  FACE, GUIDE_T, GUIDE_X, SIX, SIX_PLUS3, SPIRAL, TOY, TRACK, TRAIN_EPS, TRAIN_T, TWO_CLASSES,
  bestLossCurve, denoise, guideAt, guidedStats, guidedWalk, landing, meanNearest, mulberry, normal, reverseTrace, trainStep, walkBack,
  type Mixture, type P2, type Walker,
} from "./diff-math";
import { DC, diamond, pictures, tChart, tagIn, useStamp, v2 } from "./diff-fig-util";
import type { Ctx } from "./kit";

const SIX_MID: P2 = [SIX.mu.reduce((a, m) => a + m[0], 0) / 6, SIX.mu.reduce((a, m) => a + m[1], 0) / 6];

/** A note next to each of the six pictures, on its outer side so the middle stays clear. */
function sixNotes(ctx: Ctx, X: (u: number) => number, Y: (v: number) => number, note: (j: number) => string | null, color: (j: number) => string, size = 12.5) {
  SIX.mu.forEach((m, j) => {
    const s = note(j);
    if (s === null) return;
    const dx = m[0] - SIX_MID[0], dy = m[1] - SIX_MID[1], d = Math.hypot(dx, dy);
    tag(ctx, s, X(m[0]) + (dx / d) * 30, Y(m[1]) - (dy / d) * 24, color(j), size, "center", 700);
  });
}

const mid = (a: P2, b: P2, k: number): P2 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
/** A share in percent, with tiny shares shown as 0%. */
const share = (v: number) => (v < 0.005 ? "0%" : pct(v));

/* ------------------------------------------------------------------ */
/* 04 · Making one training problem, and grading the answer             */
/* ------------------------------------------------------------------ */

const MK_B: Bounds = [-0.95, 1.4, -0.9, 0.98];

export function MakeFig() {
  const T = diffFig.make;
  const [stage, setStage] = useState(0);
  const [seed, setSeed] = useState(0);
  const s = useMemo(() => {
    let eps: P2 = TRAIN_EPS;
    if (seed > 0) { const r = mulberry(seed * 31 + 7); eps = [normal(r), normal(r)]; }
    return { eps, ...trainStep(SIX, TOY, TRACK, eps, TRAIN_T) };
  }, [seed]);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const el = f.reduce ? 9 : stamp(`${stage}:${seed}`, t), g = span(el, 0.05, 0.85);
    const wide = w >= 620;
    const P = wide ? plane(10, 10, w * 0.56 - 10, h - 20, MK_B) : plane(8, 8, w - 16, h - 160, MK_B);
    const hide = stage === 3 || stage === 4;
    const x0 = s.x0, sh = s.shrunk, xt = s.xt, xh = s.x0Hat, shH: P2 = [s.ra * xh[0], s.ra * xh[1]];
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    pictures(ctx, P, SIX, { alpha: hide ? 0.16 : 0.85 });
    if (!hide) disc(ctx, P.X(x0[0]), P.Y(x0[1]), 15, null, rgba(DC.data, stage === 0 ? 0.5 + 0.3 * Math.sin(t * 4) : 0.5), 2);
    // shrink and noise, from the maker's side
    if (stage >= 1 && !hide) {
      const k = stage === 1 ? g : 1;
      vec(ctx, P, x0, mid(x0, sh, k), rgba(DC.data, 0.9), 2.2);
      disc(ctx, P.X(lerp(x0[0], sh[0], k)), P.Y(lerp(x0[1], sh[1], k)), 4, "#ffffff", DC.data, 1.6);
    }
    if (stage >= 2 && !hide) vec(ctx, P, sh, xt, DC.noise, 3, stage === 2 ? g : 1);
    // the network's side
    if (stage >= 4) {
      const k = stage === 4 ? g : 1;
      vec(ctx, P, shH, xt, DC.guess, 3, k);
      if (k > 0.6) diamond(ctx, P.X(xh[0]), P.Y(xh[1]), 7, DC.guess, span(k, 0.6, 1));
    }
    if (stage === 5) seg(ctx, P.X(sh[0]), P.Y(sh[1]), P.X(shH[0]), P.Y(shH[1]), DC.loss, 3.2, undefined, "round");
    const shown = stage >= 3 || (stage === 2 && g > 0.9);
    if (shown) disc(ctx, P.X(xt[0]), P.Y(xt[1]), 6.5, INK, "#ffffff", 1.8);
    ctx.restore();
    // labels on the plane
    if (stage <= 2 || stage === 5) tag(ctx, T.clean, P.X(x0[0]) - 18, P.Y(x0[1]) - 20, DC.data, 12.5, "right", 700);
    // on a phone the grading step has no room for the noise label next to the gap label; the green arrow stays
    if (stage >= 2 && !hide && g > 0.5 && (wide || stage !== 5)) tagIn(ctx, `${T.noiseArrow} ${fmt(s.rn)}`, P.X((sh[0] + xt[0]) / 2) + 14, P.Y((sh[1] + xt[1]) / 2) - 12, wide ? w * 0.56 : w, DC.noise, 12.5, 700);
    if (shown) {
      tagIn(ctx, T.noisy, P.X(xt[0]) + 12, P.Y(xt[1]) + 18, wide ? w * 0.56 : w, INK, 12.5, 800);
      if (hide) chip(ctx, P.X(xt[0]) + 40, P.Y(xt[1]) - 16, 54, 22, `t = ${TRAIN_T}`, { size: 12, stroke: rgba(INK, 0.4) });
    }
    if (stage >= 4 && g > 0.6) tag(ctx, T.guess, P.X(xh[0]) - 12, P.Y(xh[1]) + 18, DC.guess, 12.5, "right", 700);
    if (stage === 5) tag(ctx, T.gap, P.X((sh[0] + shH[0]) / 2) - 10, P.Y((sh[1] + shH[1]) / 2), DC.loss, 12.5, "right", 700);
    // the six steps, the current one in full
    const rows: string[][] = [
      [`x₀ = ${v2(x0)}`],
      [`× ${T.signal} ${fmt(s.ra)}`],
      [`+ ${fmt(s.rn)} × ε ${v2(s.eps)}`, `= x_t ${v2(xt)}`],
      [`${T.input} x_t, t = ${TRAIN_T}`],
      [`${T.guessNoise} ${v2(s.epsHat)}`],
      [`loss ${fmt(s.loss)}`],
    ];
    const rowCol = (i: number) => (i === 2 ? DC.noise : i === 4 ? DC.guess : i === 5 ? DC.loss : i === 1 ? DC.data : INK);
    if (wide) {
      const lx = w * 0.56 + 18, ly = 30, lh = 54;
      T.steps.forEach((nm, i) => {
        const y = ly + i * lh, on = i === stage, past = i < stage, col = on ? INK : past ? rgba(INK, 0.6) : rgba(INK, 0.35);
        disc(ctx, lx + 10, y, 10, on ? INK : "#ffffff", rgba(INK, on ? 1 : 0.3), 1.4);
        text(ctx, String(i + 1), lx + 10, y + 0.5, on ? "#ffffff" : col, 11, "center", 800);
        text(ctx, nm, lx + 28, y, col, 13.5, "left", on ? 800 : 600);
        tag(ctx, rows[i].join(" "), lx + 28, y + 20, on || past ? rowCol(i) : rgba(INK, 0.3), 12.5, "left", on ? 700 : 600);
        f.add({ id: `s${i}`, x: lx + 150, y: y + 10, w: 320, hh: lh - 4, tap: () => setStage(i) });
      });
    } else {
      // phone: six tappable chips in two rows, then the current step written out
      const cw = (w - 28 - 16) / 3, top = h - 128;
      T.steps.forEach((nm, i) => {
        const cx = 14 + cw / 2 + (i % 3) * (cw + 8), cy = top + Math.floor(i / 3) * 38, on = i === stage, past = i < stage;
        chip(ctx, cx, cy, cw, 30, "", { fill: on ? INK : "#ffffff", stroke: rgba(INK, on ? 1 : 0.25) });
        text(ctx, `${i + 1} ${nm}`, cx, cy + 0.5, on ? "#ffffff" : past ? rgba(INK, 0.75) : rgba(INK, 0.45), 12, "center", on ? 800 : 600);
        f.add({ id: `s${i}`, x: cx, y: cy, w: cw, hh: 32, tap: () => setStage(i) });
      });
      rows[stage].forEach((line, j) => tag(ctx, line, 16, top + 76 + j * 22, rowCol(stage), 13, "left", 700));
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={450}>
      <div className="ad-ctl ad-seg">
        <button type="button" className="on" onClick={() => setStage((v) => (v + 1) % 6)}>{stage === 5 ? T.restart : T.next}</button>
        <button type="button" onClick={() => setSeed((v) => v + 1)}>{T.again}</button>
        {seed > 0 ? <button type="button" onClick={() => setSeed(0)}>{T.first}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · Drag the noisy point: which picture it came from, and the average */
/* ------------------------------------------------------------------ */

const WY_B: Bounds = [-1.15, 1.5, -1.0, 1.05];
const BASE = trainStep(SIX, TOY, TRACK, TRAIN_EPS, TRAIN_T);

export function WhyFig() {
  const T = diffFig.why;
  const x = useRef<P2>([...BASE.xt]);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, ab = TOY.abar[TRAIN_T], ra = Math.sqrt(ab), rn = Math.sqrt(1 - ab);
    const P = wide ? plane(10, 10, w * 0.6 - 10, h - 20, WY_B) : plane(8, 8, w - 16, h - 200, WY_B);
    const X = x.current, d = denoise(X, ab, SIX), top = Math.max(...d.w);
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    // what each picture would have needed as noise to land here
    SIX.mu.forEach((m, k) => {
      const a = 0.12 + 0.88 * (d.w[k] / top);
      vec(ctx, P, [ra * m[0], ra * m[1]], X, rgba(DC.data, a * 0.75), 1.2 + 6 * d.w[k]);
    });
    pictures(ctx, P, SIX, { sizes: d.w.map((v) => 8 + 6 * v) });
    vec(ctx, P, [ra * d.x0[0], ra * d.x0[1]], X, DC.guess, 3.2);
    diamond(ctx, P.X(d.x0[0]), P.Y(d.x0[1]), 7, DC.guess);
    ctx.restore();
    sixNotes(ctx, P.X, P.Y, (j) => share(d.w[j]), (j) => (d.w[j] > 0.05 ? DC.data : rgba(DC.data, 0.45)));
    const px = P.X(X[0]), py = P.Y(X[1]);
    disc(ctx, px, py, 6.5, INK, "#ffffff", 1.8);
    grip(ctx, px, py, INK, t, f.fresh && !f.reduce);
    if (f.fresh) tagIn(ctx, T.hint, px + 18, py + 24, wide ? w * 0.6 : w, rgba(INK, 0.8), 12, 600);
    f.add({ id: "x", x: px, y: py, move: (qx, qy) => { x.current = [clamp(P.U(qx), WY_B[0] + 0.05, WY_B[1] - 0.05), clamp(P.V(qy), WY_B[2] + 0.05, WY_B[3] - 0.05)]; if (!moved) setMoved(true); } });
    // shares and the answer
    const rx = wide ? w * 0.6 + 24 : 14, ry = wide ? 40 : h - 164, rw = wide ? w - rx - 70 : (w - 28) / 2 - 64;
    tag(ctx, `${T.shares} (t = ${TRAIN_T})`, rx, ry - 12, INK, 12.5, "left", 700);
    SIX.mu.forEach((_, k) => {
      const col = wide ? 0 : k % 2, row = wide ? k : Math.floor(k / 2);
      const bx = rx + col * ((w - 28) / 2 + 6), by = ry + 12 + row * (wide ? 26 : 24);
      text(ctx, `${k + 1}`, bx + 6, by + 6, DC.data, 12.5, "center", 800);
      hbar(ctx, bx + 18, by, rw, 12, d.w[k], DC.data);
      text(ctx, share(d.w[k]), bx + 24 + rw, by + 6, INK, 12, "left", 700);
    });
    const ay = wide ? ry + 12 + 6 * 26 + 18 : ry + 12 + 3 * 24 + 20;
    tag(ctx, `${T.answer} ${v2(d.eps)}`, rx, ay, DC.guess, wide ? 13 : 12, "left", 800);
    tag(ctx, `${T.x0} ${v2(d.x0)}`, rx, ay + 22, DC.guess, 12, "left", 600);
    if (wide) tag(ctx, `${T.noisy} ${v2(X)} · ${T.scale} ${fmt(rn)}`, rx, ay + 44, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={470}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { x.current = [...BASE.xt]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · The best answer everywhere: an arrow field that changes with t  */
/* ------------------------------------------------------------------ */

const FD_B: Bounds = [-1.6, 1.6, -1.25, 1.25];

export function FieldFig() {
  const T = diffFig.field;
  const [step, setStep] = useState(2);
  const [playing, setPlaying] = useState(false);
  const A = useRef({ pos: 2, last: 0 });
  const loss = useMemo(() => bestLossCurve(SIX, TOY, 600, 5), []);
  const { ref, props } = useFig((ctx, w, h, tt, f) => {
    const dt = clamp(tt - A.current.last, 0, 0.1);
    A.current.last = tt;
    if (playing) {
      A.current.pos = Math.min(40, A.current.pos + (f.reduce ? 40 : dt * 6));
      const s = Math.round(A.current.pos);
      if (s !== step) setStep(s);
      if (A.current.pos >= 40) setPlaying(false);
    } else A.current.pos = step;
    const pos = playing ? A.current.pos : step, lo = Math.max(1, Math.floor(pos)), hi = Math.min(40, lo + 1);
    const ab = TOY.abar[lo] + (TOY.abar[hi] - TOY.abar[lo]) * (pos - Math.floor(pos));
    const wide = w >= 620;
    const P = wide ? plane(10, 10, w * 0.62 - 10, h - 20, FD_B) : plane(8, 8, w - 16, h - 200, FD_B);
    const sp = wide ? 0.16 : 0.22, cap = sp * 0.92;
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    for (let u = FD_B[0] + sp / 2; u < FD_B[1]; u += sp) {
      for (let v = FD_B[2] + sp / 2; v < FD_B[3]; v += sp) {
        const d = denoise([u, v], ab, SIX), dx = d.x0[0] - u, dy = d.x0[1] - v, len = Math.hypot(dx, dy);
        if (len < 1e-3) continue;
        const L = Math.min(0.42 * len, cap);
        vec(ctx, P, [u, v], [u + (dx / len) * L, v + (dy / len) * L], rgba(DC.guess, 0.35 + 0.5 * (L / cap)), 1.5);
      }
    }
    pictures(ctx, P, SIX);
    const cx = P.X(SIX_MID[0]), cy = P.Y(SIX_MID[1]);
    seg(ctx, cx - 6, cy - 6, cx + 6, cy + 6, INK, 2); seg(ctx, cx - 6, cy + 6, cx + 6, cy - 6, INK, 2);
    ctx.restore();
    tag(ctx, T.mid, cx + 10, cy + 16, INK, 12, "left", 700);
    // the smallest loss, per t
    const rx = wide ? w * 0.62 + 26 : 16, rw = wide ? w - rx - 22 : w - 32, ry = wide ? 70 : h - 150, rh = wide ? 150 : 96;
    tag(ctx, `t = ${Math.round(pos)} / 40`, rx, wide ? 26 : ry - 42, INK, 15, "left", 800);
    tag(ctx, T.chart, rx, ry - 14, INK, 12.5, "left", 700);
    const now = Math.round(pos);
    tChart(ctx, rx, ry, rw, rh, 40, 1.2, [{ v: (s) => loss[s], color: DC.loss, name: T.chart }], now, [0, 10, 20, 30, 40]);
    tagIn(ctx, `${fmt(loss[now])}`, rx + (now / 40) * rw + 8, ry + rh - (Math.min(loss[now], 1.2) / 1.2) * rh - 14, rx + rw, DC.loss, 12.5, 800);
    if (wide) {
      tag(ctx, T.note1, rx, ry + rh + 44, MUTED, 12, "left", 600);
      tag(ctx, T.note2, rx, ry + rh + 64, MUTED, 12, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={480}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (step >= 40) { setStep(1); A.current.pos = 1; } setPlaying((p) => !p); }}>{playing ? T.pause : T.play}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.step} <b>{step}</b> / 40</span>
        <input type="range" min={1} max={40} step={1} value={step} onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · One point walks back from noise, with every step drawn          */
/* ------------------------------------------------------------------ */

const WK_B: Bounds = [-1.75, 1.75, -1.5, 1.4];
const WALK_SEED = 352;
const SPEED = 3.2;    // steps per second

export function WalkFig() {
  const T = diffFig.walk;
  const [seed, setSeed] = useState(WALK_SEED);
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);
  const trace = useMemo(() => reverseTrace(SIX, TOY, seed), [seed]);
  const A = useRef({ pos: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, tt, f) => {
    const dt = clamp(tt - A.current.last, 0, 0.1);
    A.current.last = tt;
    if (playing) {
      A.current.pos = Math.min(40, A.current.pos + (f.reduce ? 40 : dt * SPEED));
      const s = Math.floor(A.current.pos);
      if (s !== k) setK(s);
      if (A.current.pos >= 40) setPlaying(false);
    } else A.current.pos = k;
    const pos = playing ? A.current.pos : k, i = Math.min(40, Math.floor(pos)), fr = pos - i;
    const last = trace[trace.length - 1], st = i < 40 ? trace[i] : null;
    let cur: P2 = st ? st.x : last.next;
    if (st && fr > 0) cur = fr < 0.5 ? mid(st.x, st.mean, ease(fr * 2)) : mid(st.mean, st.next, ease((fr - 0.5) * 2));
    const x0 = st ? (i < 39 ? mid(st.x0, trace[i + 1].x0, fr) : st.x0) : last.x0;
    const wts = st ? st.w : last.w;
    const wide = w >= 620;
    const P = wide ? plane(10, 10, w * 0.62 - 10, h - 20, WK_B) : plane(8, 8, w - 16, h - 168, WK_B);
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    pictures(ctx, P, SIX, { sizes: wts.map((v) => 8.5 + 8 * v) });
    // the path so far
    ctx.save(); ctx.strokeStyle = rgba(INK, 0.2); ctx.lineWidth = 1.3; ctx.lineJoin = "round"; ctx.beginPath();
    for (let j = 0; j <= i && j < 40; j++) { const p = trace[j].x; if (j === 0) ctx.moveTo(P.X(p[0]), P.Y(p[1])); else ctx.lineTo(P.X(p[0]), P.Y(p[1])); }
    ctx.lineTo(P.X(cur[0]), P.Y(cur[1])); ctx.stroke(); ctx.restore();
    disc(ctx, P.X(trace[0].x[0]), P.Y(trace[0].x[1]), 4, null, rgba(INK, 0.5), 1.4);
    // where all the noise would go, and the step actually taken
    seg(ctx, P.X(cur[0]), P.Y(cur[1]), P.X(x0[0]), P.Y(x0[1]), rgba(DC.guess, 0.5), 1.2, [4, 4]);
    diamond(ctx, P.X(x0[0]), P.Y(x0[1]), 7, DC.guess);
    if (st && !playing) {
      vec(ctx, P, st.x, st.mean, DC.guess, 2.8);
      if (st.sigma > 0) vec(ctx, P, st.mean, st.next, DC.fresh, 2.4);
      disc(ctx, P.X(st.next[0]), P.Y(st.next[1]), 6, "#ffffff", INK, 1.6);
    }
    disc(ctx, P.X(cur[0]), P.Y(cur[1]), 6.5, INK, "#ffffff", 1.8);
    ctx.restore();
    if (st && !playing) {
      const lim = wide ? w * 0.62 : w, m = st.mean, nx = st.next;
      const len = (a: P2, b: P2) => Math.hypot(P.X(a[0]) - P.X(b[0]), P.Y(a[1]) - P.Y(b[1]));
      if (len(st.x, m) > 26) tagIn(ctx, T.partArrow, P.X((st.x[0] + m[0]) / 2) + 12, P.Y((st.x[1] + m[1]) / 2) + 2, lim, DC.guess, 12, 700);
      if (st.sigma > 0 && len(m, nx) > 40) tagIn(ctx, T.freshArrow, P.X((m[0] + nx[0]) / 2) + 12, P.Y((m[1] + nx[1]) / 2), lim, DC.fresh, 12, 700);
    }
    sixNotes(ctx, P.X, P.Y, (j) => pct(wts[j]), (j) => (wts[j] > 0.3 ? DC.data : rgba(DC.data, 0.55)), 12);
    if (!st) {
      // the share note sits on the outer side of the landed picture, so the arrival note goes on the inner side
      const j = SIX.mu.findIndex((m) => Math.hypot(m[0] - cur[0], m[1] - cur[1]) < 0.05), m = SIX.mu[Math.max(0, j)];
      const dx = m[0] - SIX_MID[0], dy = m[1] - SIX_MID[1], d = Math.hypot(dx, dy) || 1;
      tag(ctx, `${j + 1}${T.landed}`, P.X(cur[0]) - (dx / d) * 34, P.Y(cur[1]) + (dy / d) * 30, INK, 12.5, "center", 800);
    }
    else tagIn(ctx, T.allOff, P.X(x0[0]) + 12, P.Y(x0[1]) - 14, wide ? w * 0.62 : w, DC.guess, 12, 700);
    // the numbers of this step
    const tNow = st ? st.t : 0, rx = wide ? w * 0.62 + 26 : 14, ry = wide ? 34 : h - 150;
    tag(ctx, `t = ${tNow}`, rx, ry, INK, 17, "left", 800);
    tag(ctx, `${T.calls} ${Math.min(40, i)} / 40`, wide ? rx : rx + 110, wide ? ry + 26 : ry, MUTED, 12.5, "left", 600);
    if (st) {
      const rows: [string, string][] = [
        [`${T.cut} ${fmt(st.cut, 3)}`, DC.guess],
        [`${T.grow} ${fmt(st.grow, 3)}`, DC.guess],
        [st.sigma > 0 ? `${T.fresh} ${fmt(st.sigma)}` : T.noFresh, DC.fresh],
      ];
      rows.forEach(([s, c], j) => tag(ctx, s, rx, (wide ? ry + 64 : ry + 26) + j * (wide ? 26 : 22), c, wide ? 13 : 12, "left", 700));
      if (wide) {
        tag(ctx, `${T.now} ${v2(st.x)}`, rx, ry + 160, INK, 12.5, "left", 600);
        tag(ctx, `${T.next} ${v2(st.next)}`, rx, ry + 182, INK, 12.5, "left", 600);
      }
    }
  });
  const stepOnce = () => { setPlaying(false); setK((v) => Math.min(40, v + 1)); };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={470}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (k >= 40) { setK(0); A.current.pos = 0; } setPlaying((p) => !p); }}>{playing ? T.pause : T.play}</button>
        <button type="button" onClick={stepOnce}>{T.one}</button>
        <button type="button" onClick={() => { setPlaying(false); setK(0); setSeed((v) => (v === WALK_SEED ? 1 : v + 1)); }}>{T.again}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.step} <b>{40 - k}</b></span>
        <input type="range" min={0} max={40} step={1} value={k} onChange={(e) => { setPlaying(false); setK(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · A crowd of 240 points walking back, three ways                  */
/* ------------------------------------------------------------------ */

const CW_B: Bounds = [-2.4, 2.4, -1.95, 1.95];
const CW_DATA: Mixture[] = [SIX, SIX_PLUS3, SPIRAL, FACE];
const WALKERS: Walker[] = ["ddpm", "bare", "ddim"];
const RUN = 5.5;     // seconds for the 40 steps

export function CrowdFig() {
  const T = diffFig.crowd;
  const [data, setData] = useState(0);
  const [how, setHow] = useState<Walker>("ddpm");
  const [run, setRun] = useState(0);
  const mix = CW_DATA[data], six = data <= 1;
  const frames = useMemo(() => walkBack(mix, TOY, 240, WALK_SEED, how), [mix, how]);
  const counts = useMemo(() => landing(frames[TOY.T], SIX), [frames]);
  const dist = useMemo(() => [meanNearest(frames[0], mix), meanNearest(frames[TOY.T], mix)], [frames, mix]);
  const stamp = useStamp();
  const go = useRef(false);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.35);
  useEffect(() => { if (inView) go.current = true; }, [inView]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const el = f.reduce ? 99 : go.current ? stamp(`${data}:${how}:${run}`, t) : 0;
    const pos = clamp(((el - 0.4) / RUN) * 40, 0, 40), i = Math.floor(pos), fr = pos - i;
    const wide = w >= 620;
    const P = wide ? plane(10, 10, w * 0.66 - 10, h - 20, CW_B) : plane(8, 8, w - 16, h - 120, CW_B);
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    if (six) pictures(ctx, P, SIX, { alpha: 0.85 });
    else pictures(ctx, P, mix, { r: 2.6, alpha: 0.55 });
    // short tails: the last few steps of each point
    const tail = how === "ddim" ? 40 : wide ? 6 : 4;
    ctx.save(); ctx.strokeStyle = rgba(INK, how === "ddim" ? 0.09 : wide ? 0.16 : 0.12); ctx.lineWidth = 1; ctx.lineJoin = "round";
    for (let n = 0; n < 240; n++) {
      ctx.beginPath();
      for (let j = Math.max(0, i - tail); j <= i && j <= 40; j++) { const p = frames[j][n]; if (j === Math.max(0, i - tail)) ctx.moveTo(P.X(p[0]), P.Y(p[1])); else ctx.lineTo(P.X(p[0]), P.Y(p[1])); }
      if (i < 40) { const a = frames[i][n], b = frames[i + 1][n]; ctx.lineTo(P.X(lerp(a[0], b[0], fr)), P.Y(lerp(a[1], b[1], fr))); }
      ctx.stroke();
    }
    ctx.restore();
    for (let n = 0; n < 240; n++) {
      const a = frames[i][n], b = frames[Math.min(40, i + 1)][n];
      disc(ctx, P.X(lerp(a[0], b[0], fr)), P.Y(lerp(a[1], b[1], fr)), 2.3, rgba(INK, 0.78));
    }
    ctx.restore();
    const done = span(pos, 39, 40);
    if (six && done > 0) {
      ctx.save(); ctx.globalAlpha = done;
      sixNotes(ctx, P.X, P.Y, (j) => String(counts[j]), (j) => (counts[j] < 10 ? DC.loss : DC.data), 14);
      ctx.restore();
    }
    if (data === 1) tag(ctx, T.twice, P.X(SIX.mu[TRACK][0]) + 14, P.Y(SIX.mu[TRACK][1]) + 22, DC.data, 12, "left", 700);
    // readouts
    const rx = wide ? w * 0.66 + 26 : 14, ry = wide ? 40 : h - 100;
    tag(ctx, `t = ${40 - Math.min(40, i)}`, rx, ry, INK, 16, "left", 800);
    tag(ctx, T.walkers[WALKERS.indexOf(how)], wide ? rx : rx + 76, wide ? ry + 26 : ry, MUTED, 12.5, "left", 700);
    const dy = wide ? ry + 66 : ry + 28;
    if (six) {
      tag(ctx, wide ? T.counts : T.countsShort, rx, dy, INK, 12.5, "left", 700);
      const s = counts.map((c, j) => `${j + 1}번 ${c}`);
      if (wide && done > 0.5) s.forEach((str, j) => tag(ctx, str, rx + (j % 2) * 110, dy + 26 + Math.floor(j / 2) * 22, counts[j] < 10 ? DC.loss : INK, 13, "left", 700));
      else if (wide) tag(ctx, T.wait, rx, dy + 26, MUTED, 12.5, "left", 600);
      else if (!wide) tag(ctx, done > 0.5 ? counts.join(" · ") : T.wait, rx, dy + 22, INK, 12.5, "left", 700);
    } else {
      tag(ctx, T.dist, rx, dy, INK, 12.5, "left", 700);
      tag(ctx, `${fmt(dist[0])} → ${done > 0.5 ? fmt(dist[1]) : "…"}`, rx, dy + 24, INK, 14, "left", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={420} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.how}>
        <span>{T.how}</span>
        {WALKERS.map((wk, j) => <button key={wk} type="button" className={how === wk ? "on" : ""} onClick={() => setHow(wk)}>{T.walkers[j]}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.data}>
        <span>{T.data}</span>
        {T.datas.map((nm, j) => <button key={nm} type="button" className={data === j ? "on" : ""} onClick={() => setData(j)}>{nm}</button>)}
        <button type="button" onClick={() => setRun((v) => v + 1)}>{T.replay}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · At one point: two predictions, and w mixing them                */
/* ------------------------------------------------------------------ */

const GM_B: Bounds = [-2.25, 2.05, -1.3, 1.45];
const CLS_COL = [DC.ring, DC.bar];

function classes(ctx: Ctx, P: ReturnType<typeof plane>, cls: number, faint = 0.28) {
  TWO_CLASSES.mu.forEach((m, i) => {
    const c = TWO_CLASSES.cls![i];
    disc(ctx, P.X(m[0]), P.Y(m[1]), 3.4, rgba(CLS_COL[c], c === cls ? 0.9 : faint));
  });
}

export function GuideMixFig() {
  const T = diffFig.gmix;
  const x = useRef<P2>([...GUIDE_X]);
  const [w, setW] = useState(0);
  const [cls, setCls] = useState(0);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, wd, h, t, f) => {
    const wide = wd >= 620, X = x.current, g = guideAt(X, GUIDE_T, cls, w);
    const P = wide ? plane(10, 10, wd * 0.6 - 10, h - 20, GM_B) : plane(8, 8, wd - 16, h - 176, GM_B);
    const along = (k: number): P2 => [g.x0u[0] + k * (g.x0c[0] - g.x0u[0]), g.x0u[1] + k * (g.x0c[1] - g.x0u[1])];
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    classes(ctx, P, cls);
    const e4 = along(4);
    seg(ctx, P.X(g.x0u[0]), P.Y(g.x0u[1]), P.X(e4[0]), P.Y(e4[1]), rgba(INK, 0.28), 1.4, [5, 5]);
    [0, 1, 2, 3, 4].forEach((k) => { const q = along(k); disc(ctx, P.X(q[0]), P.Y(q[1]), 2.6, rgba(INK, 0.4)); });
    seg(ctx, P.X(X[0]), P.Y(X[1]), P.X(g.x0g[0]), P.Y(g.x0g[1]), rgba(DC.guess, 0.45), 1.2, [3, 4]);
    diamond(ctx, P.X(g.x0u[0]), P.Y(g.x0u[1]), 6.5, DC.un);
    diamond(ctx, P.X(g.x0c[0]), P.Y(g.x0c[1]), 6.5, CLS_COL[cls]);
    diamond(ctx, P.X(g.x0g[0]), P.Y(g.x0g[1]), 8, DC.guess);
    ctx.restore();
    // screen-space normal to the line, pointing away from the current point
    const dx = P.X(g.x0c[0]) - P.X(g.x0u[0]), dy = P.Y(g.x0c[1]) - P.Y(g.x0u[1]), dl = Math.hypot(dx, dy) || 1;
    let nx = -dy / dl, ny = dx / dl;
    if (nx * (P.X(X[0]) - P.X(g.x0u[0])) + ny * (P.Y(X[1]) - P.Y(g.x0u[1])) > 0) { nx = -nx; ny = -ny; }
    const side = (q: P2, s: string, col: string, off: number, size = 12, wt = 700) => {
      const ax = P.X(q[0]) + nx * off, ay = P.Y(q[1]) + ny * off;
      tag(ctx, s, ax, ay, col, size, nx > 0.3 ? "left" : nx < -0.3 ? "right" : "center", wt);
    };
    [2, 3, 4].forEach((k) => { if (Math.abs(k - w) > 0.35) side(along(k), `w=${k}`, MUTED, -16, 11, 600); });
    const nearU = Math.abs(w) < 0.35, nearC = Math.abs(w - 1) < 0.35;
    side(g.x0u, T.unMark, DC.un, 18);
    // the conditional estimate sits inside its group of points: write its name outside the group, away from the point and the w marks
    const cxp = P.X(g.x0c[0]), cyp = P.Y(g.x0c[1]), coName = `${T.coMark} ${T.req[cls]}`;
    if (cyp > P.Y(X[1])) tag(ctx, coName, cxp, cyp + 0.3 * P.k + 16, CLS_COL[cls], 12, "center", 700);
    else tag(ctx, coName, cxp - 0.3 * P.k - 8, cyp + 4, CLS_COL[cls], 12, "right", 700);
    side(g.x0g, `${T.finalMark} (w = ${fmt(w, 1)})`, DC.guess, nearU || nearC ? 40 : 18, 12.5, 800);
    const lim = wide ? wd * 0.6 : wd;
    const px = P.X(X[0]), py = P.Y(X[1]);
    disc(ctx, px, py, 6.5, INK, "#ffffff", 1.8);
    grip(ctx, px, py, INK, t, f.fresh && !f.reduce);
    if (f.fresh) tagIn(ctx, T.hint, px - nx * 22, py - ny * 22 + 4, lim, rgba(INK, 0.8), 12, 600);
    f.add({ id: "x", x: px, y: py, move: (qx, qy) => { x.current = [clamp(P.U(qx), -1.1, 1.1), clamp(P.V(qy), -1.0, 1.0)]; if (!moved) setMoved(true); } });
    // the arithmetic
    const rx = wide ? wd * 0.6 + 24 : 14, ry = wide ? 44 : h - 150, lh = wide ? 30 : 24, sz = wide ? 13 : 12;
    const rows: [string, string, string | null][] = [
      [`${T.point} ${v2(X)}, t = ${GUIDE_T}`, INK, null],
      [`ε_u ${v2(g.eu)}`, DC.un, T.same],
      [`ε_c ${v2(g.ec)}`, CLS_COL[cls], T.same],
      [`ε_c − ε_u ${v2(g.diff)}`, INK, null],
      [`${T.finalMark} = ε_u + ${fmt(w, 1)} × (ε_c − ε_u)`, DC.guess, null],
      [`   = ${v2(g.e)}`, DC.guess, null],
    ];
    rows.forEach(([s, c, note], j) => {
      tag(ctx, s, rx, ry + j * lh, c, sz, "left", 700);
      if (note) tag(ctx, note, wd - 16, ry + j * lh, MUTED, 11.5, "right", 600);
    });
    if (wide) tag(ctx, `${T.calls}`, rx, ry + 6 * lh + 8, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={440}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.w} <b>{fmt(w, 1)}</b></span>
        <input type="range" min={0} max={4} step={0.1} value={w} onChange={(e) => setW(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.ask}>
        <span>{T.ask}</span>
        {T.req.map((nm, j) => <button key={nm} type="button" className={cls === j ? "on" : ""} onClick={() => setCls(j)}>{nm}</button>)}
        {moved ? <button type="button" onClick={() => { x.current = [...GUIDE_X]; setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · The same 160 starts, their whole walks bent by w                */
/* ------------------------------------------------------------------ */

const GB_B: Bounds = [-2.1, 2.1, -1.8, 1.8];
const GB_N = 160, GB_SEED = 4, LOOP = 6.5, MOVE = 4.6;

export function GuideBendFig() {
  const T = diffFig.gbend;
  const [w, setW] = useState(0);
  const [cls, setCls] = useState(0);
  const frames = useMemo(() => guidedWalk(TWO_CLASSES, TOY, GB_N, GB_SEED, cls, w), [cls, w]);
  const ends = useMemo(() => frames[TOY.T].map((x) => {
    let best = Infinity, bc = -1;
    TWO_CLASSES.mu.forEach((m, i) => { const d = Math.hypot(x[0] - m[0], x[1] - m[1]); if (d < best) { best = d; bc = TWO_CLASSES.cls![i]; } });
    return best < 0.2 ? bc : -1;
  }), [frames]);
  const hit = useMemo(() => guidedStats(frames[TOY.T], TWO_CLASSES, cls).hit, [frames, cls]);
  const { ref, props } = useFig((ctx, wd, h, t, f) => {
    const wide = wd >= 620;
    const P = wide ? plane(10, 10, wd * 0.64 - 10, h - 20, GB_B) : plane(8, 8, wd - 16, h - 112, GB_B);
    const ph = f.reduce ? MOVE : t % LOOP, pos = clamp((ph / MOVE) * 40, 0, 40), i = Math.floor(pos), fr = pos - i;
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    // whole paths, coloured by where they end
    for (let n = 0; n < GB_N; n++) {
      const c = ends[n] < 0 ? DC.loss : CLS_COL[ends[n]];
      ctx.save(); ctx.strokeStyle = rgba(c, ends[n] < 0 ? 0.22 : 0.16); ctx.lineWidth = 1.1; ctx.lineJoin = "round"; ctx.beginPath();
      for (let j = 0; j <= 40; j++) { const p = frames[j][n]; if (j === 0) ctx.moveTo(P.X(p[0]), P.Y(p[1])); else ctx.lineTo(P.X(p[0]), P.Y(p[1])); }
      ctx.stroke(); ctx.restore();
    }
    classes(ctx, P, cls, 0.45);
    for (let n = 0; n < GB_N; n++) {
      const a = frames[i][n], b = frames[Math.min(40, i + 1)][n];
      disc(ctx, P.X(lerp(a[0], b[0], fr)), P.Y(lerp(a[1], b[1], fr)), 2.4, rgba(INK, 0.8));
    }
    ctx.restore();
    // readouts
    const rx = wide ? wd * 0.64 + 26 : 14, ry = wide ? 44 : h - 96;
    const regime = w < 0.75 ? T.ignore : w <= 1.25 ? T.exact : w <= 3.25 ? T.strong : T.broken;
    tag(ctx, `w = ${fmt(w, 2)}`, rx, ry, INK, 16, "left", 800);
    tag(ctx, regime, wide ? rx : rx + 96, wide ? ry + 26 : ry, w > 3.25 ? DC.loss : MUTED, 13, "left", 700);
    tag(ctx, `${T.req[cls]}${T.hit}`, rx, wide ? ry + 72 : ry + 30, INK, 12.5, "left", 700);
    tag(ctx, pct(hit), wide ? rx : wd - 16, wide ? ry + 104 : ry + 30, hit > 0.9 ? CLS_COL[cls] : DC.loss, wide ? 28 : 16, wide ? "left" : "right", 800);
    if (wide) {
      tag(ctx, T.leg1, rx, ry + 150, CLS_COL[cls], 12, "left", 700);
      tag(ctx, T.leg2, rx, ry + 172, DC.loss, 12, "left", 700);
    } else tag(ctx, `${T.leg1} · ${T.leg2}`, rx, ry + 54, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={420}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.w} <b>{fmt(w, 2)}</b></span>
        <input type="range" min={0} max={6} step={0.25} value={w} onChange={(e) => setW(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.ask}>
        <span>{T.ask}</span>
        {T.req.map((nm, j) => <button key={nm} type="button" className={cls === j ? "on" : ""} onClick={() => setCls(j)}>{nm}</button>)}
      </div>
    </Figure>
  );
}
