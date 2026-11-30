"use client";

/** Probability 06-08 as an essay: a bell you reshape by its top and its shoulder, the same bell under a darker or flatter picture,
 *  the likelihood found by sliding μ, squared gaps as squares, −log q as a curve, and a model distribution you reshape by hand. */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, rgba, seg, tag, text } from "./fig-kit";
import { Figure } from "./fig-frame";
import { gray } from "./kit";
import { probFig } from "./prob-essay-copy";
import {
  BODY_X, CELLS, MU_BODY, N, P_DARK, PARTS, Q_HAND, Q_SURE, ROW8, SD_BODY, SIG7, TRACK_X,
  crossEntropy, entropy, gaussPdf, histo, kl, lik, logLik, meanOf, setShare, sqSum, surprise,
} from "./prob-math";
import { AMBER, BLUE, GREEN, PCOL, PTEXT, axisX, pc1, tick, toward, useProbFig } from "./prob-figkit";

const F = probFig;
const NAMES = F.parts;
const BODY = PCOL[1];
const BODY_DARK = PTEXT[1];

/** Percent of the peak, readable from 100% down to millionths. */
const relPct = (v: number) => { const p = v * 100; return `${p >= 10 ? p.toFixed(0) : p >= 1 ? p.toFixed(1) : p >= 0.01 ? p.toFixed(2) : p.toPrecision(1)}%`; };

/** A smooth curve y(x) between lo and hi, in pixels, clipped to the top of the plot. */
function curve(ctx: CanvasRenderingContext2D, X: (v: number) => number, Y: (d: number) => number, f: (v: number) => number, lo: number, hi: number, top: number, color: string, lw = 2.6, fill: string | null = null, base = 0) {
  const pts: number[][] = [];
  for (let v = lo; v <= hi + 1e-9; v += (hi - lo) / 300) pts.push([X(v), Math.max(top, Y(f(v)))]);
  if (fill) {
    ctx.save(); ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(pts[0][0], base);
    pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(pts[pts.length - 1][0], base); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
}

/** Density bars of a histogram. */
function bars(ctx: CanvasRenderingContext2D, X: (v: number) => number, Y: (d: number) => number, xs: number[], lo: number, hi: number, step: number, base: number, color: string) {
  const c = histo(xs, lo, hi, step);
  c.forEach((n, i) => {
    if (!n) return;
    const d = n / (xs.length * step), x = X(lo + i * step) + 1, bw = X(lo + step) - X(lo) - 2;
    ctx.fillStyle = color; ctx.fillRect(x, Y(d), bw, base - Y(d));
  });
}

/** z ticks under the axis: where μ + kσ falls. */
function zRuler(ctx: CanvasRenderingContext2D, X: (v: number) => number, x0: number, x1: number, y: number, mu: number, sd: number, lo: number, hi: number, label: string) {
  seg(ctx, x0, y, x1, y, rgba(BLUE, 0.4), 1);
  text(ctx, label, x0 - 6, y, BLUE, 12, "right", 800);
  for (let k = -8; k <= 8; k++) {
    const v = mu + k * sd;
    if (v < lo - 1e-9 || v > hi + 1e-9) continue;
    seg(ctx, X(v), y - 4, X(v), y + 4, BLUE, k === 0 ? 2 : 1.2);
    if (Math.abs(k) <= 5 && (sd * (X(1) - X(0)) > 14 || k % 2 === 0)) text(ctx, k === 0 ? "0" : k < 0 ? `−${-k}` : `${k}`, X(v), y + 14, BLUE, 11, "center", 700);
  }
}

/* ------------------------------------------------------------------ */
/* 06 · the bell: drag its top for μ, its shoulder for σ                 */
/* ------------------------------------------------------------------ */

const G_LO = 0.2, G_HI = 1.05, G_Y = 9.4;
const START = { mu: 0.6, sd: 0.15 };

export function BellFig() {
  const T = F.bell;
  const g = useRef({ mu: START.mu, sd: START.sd, tmu: START.mu, tsd: START.sd, last: 0 });
  const [moved, setMoved] = useState(false);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const G = g.current, dt = tick(G, t), wide = w >= 620;
    G.mu = f.reduce ? G.tmu : toward(G.mu, G.tmu, dt, 5);
    G.sd = f.reduce ? G.tsd : toward(G.sd, G.tsd, dt, 5);
    const x0 = wide ? 52 : 26, x1 = w - (wide ? 230 : 16), top = wide ? 30 : 74, base = h - (wide ? 76 : 70);
    const X = (v: number) => x0 + ((v - G_LO) / (G_HI - G_LO)) * (x1 - x0), U = (px: number) => G_LO + ((px - x0) / (x1 - x0)) * (G_HI - G_LO);
    const Y = (d: number) => base - (d / G_Y) * (base - top);
    bars(ctx, X, Y, BODY_X, G_LO, G_HI, 0.025, base, rgba(BODY, 0.6));
    curve(ctx, X, Y, (v) => gaussPdf(v, G.mu, G.sd), G_LO, G_HI, top, AMBER, 2.8, rgba(AMBER, 0.1), base);
    axisX(ctx, x0, x1, base, G_LO, G_HI, 0.1, 1);
    zRuler(ctx, X, x0, x1, base + 36, G.mu, G.sd, G_LO, G_HI, "z");
    // our cell
    const tx = X(TRACK_X), z = (TRACK_X - G.mu) / G.sd, rel = Math.exp(-(z * z) / 2);
    seg(ctx, tx, top, tx, base, AMBER, 1.6, [4, 3]);
    tag(ctx, `${F.track} ${fmt(TRACK_X, 2)}`, tx + 6, top + 6, AMBER, 12, "left", 700);
    // handles: the top moves μ, the shoulder sets σ
    const pk = gaussPdf(G.mu, G.mu, G.sd), hx = X(G.mu), hy = Y(pk), sx = X(G.mu + G.sd), sy = Y(pk * Math.exp(-0.5));
    seg(ctx, hx, sy, sx, sy, rgba(AMBER, 0.8), 1.4, [3, 3]);
    tag(ctx, "σ", (hx + sx) / 2, sy - 11, AMBER, 13, "center", 800);
    grip(ctx, hx, hy, AMBER, t, f.fresh && !f.reduce);
    grip(ctx, sx, sy, AMBER, t, false);
    tag(ctx, "μ", hx - 18, hy - 2, AMBER, 14, "right", 800);
    if (f.fresh) tag(ctx, T.hint, sx + 18, sy, AMBER, 12, "left", 700);
    f.add({ id: "mu", x: hx, y: hy, r: 22, move: (px) => { G.tmu = G.mu = clamp(Math.round(U(px) * 1000) / 1000, 0.3, 0.98); if (!moved) setMoved(true); } });
    f.add({ id: "sd", x: sx, y: sy, r: 22, move: (px) => { G.tsd = G.sd = clamp(Math.round(Math.abs(U(px) - G.mu) * 1000) / 1000, 0.045, 0.3); if (!moved) setMoved(true); } });
    // readouts
    const fitted = Math.abs(G.mu - MU_BODY) < 0.002 && Math.abs(G.sd - SD_BODY) < 0.002;
    const rows: [string, string, string][] = [
      ["μ", fmt(G.mu, 3), AMBER], ["σ", fmt(G.sd, 3), AMBER], [T.area, "1", MUTED], [T.zOf, fmt(z, 2), BLUE], [T.height, relPct(rel), INK],
    ];
    if (wide) {
      const rx = w - 200;
      rows.forEach(([a, b, c], i) => { tag(ctx, a, rx, 34 + i * 52, MUTED, 12.5, "left", 600); tag(ctx, b, rx, 57 + i * 52, c, i >= 3 ? 20 : 17, "left", 800); });
      if (fitted) tag(ctx, T.fitted, rx, 34 + 5 * 52, BODY_DARK, 12, "left", 700);
    } else {
      tag(ctx, `μ ${fmt(G.mu, 3)} · σ ${fmt(G.sd, 3)}`, 16, 16, AMBER, 13, "left", 800);
      tag(ctx, `${T.zOf} ${fmt(z, 2)}`, 16, 38, BLUE, 13, "left", 800);
      tag(ctx, `${T.height} ${relPct(rel)}`, w - 16, 38, INK, 12, "right", 700);
      if (fitted) tag(ctx, T.fitted, w - 16, 16, BODY_DARK, 11.5, "right", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={420}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { g.current.tmu = MU_BODY; g.current.tsd = SD_BODY; setMoved(true); }}>{T.fit}</button>
        {moved ? <button type="button" onClick={() => { g.current.tmu = START.mu; g.current.tsd = START.sd; setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · darken or flatten the whole picture: everything moves, z stays   */
/* ------------------------------------------------------------------ */

const H_LO = 0, H_HI = 1.1, H_Y = 13;
const BODY_BINS = histo(BODY_X, G_LO, G_HI, 0.025);

export function ShiftFig() {
  const T = F.shift;
  const [b, setB] = useState(0);
  const [a, setA] = useState(1);
  const { ref, props } = useProbFig((ctx, w, h) => {
    const wide = w >= 620, mu = a * MU_BODY + b, sd = a * SD_BODY, tx0 = a * TRACK_X + b, z = (tx0 - mu) / sd;
    const thumb = wide ? 120 : 78;
    const x0 = wide ? 52 : 26, x1 = w - (wide ? 200 : 16), top = wide ? 30 : thumb + 26, base = h - (wide ? 74 : 70);
    const X = (v: number) => x0 + ((v - H_LO) / (H_HI - H_LO)) * (x1 - x0), Y = (d: number) => base - (d / H_Y) * (base - top);
    BODY_BINS.forEach((n, i) => {
      if (!n) return;
      const l = a * (G_LO + i * 0.025) + b, d = n / (BODY_X.length * 0.025 * a), bw = X(l + 0.025 * a) - X(l) - 2;
      ctx.fillStyle = rgba(BODY, 0.6); ctx.fillRect(X(l) + 1, Y(d), bw, base - Y(d));
    });
    curve(ctx, X, Y, (v) => gaussPdf(v, mu, sd), H_LO, H_HI, top, AMBER, 2.6, rgba(AMBER, 0.1), base);
    axisX(ctx, x0, x1, base, H_LO, H_HI, 0.1, 1);
    zRuler(ctx, X, x0, x1, base + 36, mu, sd, H_LO, H_HI, "z");
    const tx = X(tx0);
    seg(ctx, tx, top, tx, base + 36, AMBER, 1.6, [4, 3]);
    tag(ctx, F.track, tx + 6, top + 6, AMBER, 12, "left", 700);
    // the picture as the model would get it
    const px = wide ? w - thumb - 40 : w - thumb - 16, py = wide ? 34 : 12, c = thumb / N;
    CELLS.forEach((k) => { ctx.fillStyle = gray(a * k.x + b); ctx.fillRect(px + k.c * c, py + k.r * c, c, c); });
    ctx.strokeStyle = "rgba(15,23,42,0.2)"; ctx.lineWidth = 1; ctx.strokeRect(px + 0.5, py + 0.5, thumb - 1, thumb - 1);
    const ry = wide ? py + thumb + 30 : 18, rx = wide ? px : 16;
    tag(ctx, `μ ${fmt(mu, 3)}`, rx, ry, AMBER, 13, "left", 700);
    tag(ctx, `σ ${fmt(sd, 3)}`, rx, ry + 22, AMBER, 13, "left", 700);
    tag(ctx, `${T.zOf} ${fmt(z, 2)}`, rx, ry + (wide ? 52 : 46), BLUE, wide ? 18 : 15, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={380}>
      <label className="ad-ctl" style={{ flex: "1 1 180px" }}>
        <span>{T.add} <b>{b >= 0 ? `+${b.toFixed(2)}` : `−${(-b).toFixed(2)}`}</b></span>
        <input type="range" min={-0.2} max={0.1} step={0.01} value={b} onChange={(e) => setB(Number(e.target.value))} />
      </label>
      <label className="ad-ctl" style={{ flex: "1 1 180px" }}>
        <span>{T.mul} <b>×{a.toFixed(2)}</b></span>
        <input type="range" min={0.7} max={1.1} step={0.01} value={a} onChange={(e) => setA(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { setA(1); setB(0); }}>{T.same}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · slide μ: five heights, their product, the likelihood curve       */
/* ------------------------------------------------------------------ */

const L_LO = 0.5, L_HI = 1.2;
const MEAN8 = meanOf(ROW8);
const bigNum = (v: number) => (v >= 100 ? v.toFixed(0) : v >= 1 ? v.toPrecision(3) : v >= 0.01 ? v.toFixed(2) : "≈ 0");

export function LikFig() {
  const T = F.lik;
  const mu = useRef(0.7);
  const [logv, setLogv] = useState(false);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const wide = w >= 620, M = mu.current;
    const x0 = wide ? 60 : 36, x1 = w - (wide ? 210 : 16);
    const X = (v: number) => x0 + ((v - L_LO) / (L_HI - L_LO)) * (x1 - x0), U = (px: number) => L_LO + ((px - x0) / (x1 - x0)) * (L_HI - L_LO);
    // top: the bell at μ and the five heights
    const tTop = wide ? 46 : 64, tBase = wide ? 190 : 200, Yt = (d: number) => tBase - (d / 4.4) * (tBase - tTop);
    curve(ctx, X, Yt, (v) => gaussPdf(v, M, SIG7), L_LO, L_HI, tTop, AMBER, 2.6, rgba(AMBER, 0.08), tBase);
    axisX(ctx, x0, x1, tBase, L_LO, L_HI, 0.1, 1);
    ROW8.forEach((x, i) => {
      const hgt = gaussPdf(x, M, SIG7), px = X(x) + (i === 4 ? 4 : i === 0 ? -4 : 0);
      seg(ctx, px, tBase, px, Yt(hgt), AMBER, 3.2, undefined, "round");
      disc(ctx, px, tBase, 5, BODY, "#ffffff", 1.6);
    });
    tag(ctx, T.top, x0, wide ? 16 : 40, INK, 12.5, "left", 700);
    const hx = X(M), hy = Yt(gaussPdf(M, M, SIG7));
    grip(ctx, hx, hy, AMBER, t, f.fresh && !f.reduce);
    tag(ctx, "μ", hx + 16, hy - 4, AMBER, 14, "left", 800);
    if (f.fresh) tag(ctx, T.hint, hx - 18, hy, AMBER, 12, "right", 700);
    f.add({ id: "mu", x: hx, y: hy, r: 24, move: (px) => { mu.current = clamp(Math.round(U(px) * 500) / 500, 0.56, 1.14); } });
    // bottom: likelihood (or its log) as a function of μ
    const bTop = tBase + (wide ? 50 : 52), bBase = h - (wide ? 32 : 30);
    const val = (m: number) => (logv ? logLik(ROW8, m) : lik(ROW8, m)), lo = logv ? -20 : 0, hi = logv ? 9 : 950;
    const Yb = (v: number) => bBase - ((clamp(v, lo, hi) - lo) / (hi - lo)) * (bBase - bTop);
    seg(ctx, x0, bBase, x1, bBase, "rgba(15,23,42,0.35)", 1);
    if (logv) seg(ctx, x0, Yb(0), x1, Yb(0), "rgba(15,23,42,0.18)", 1, [3, 3]);
    curve(ctx, X, Yb, val, L_LO, L_HI, bTop, BLUE, 2.6);
    seg(ctx, X(MEAN8), bTop - 4, X(MEAN8), bBase, rgba(GREEN, 0.8), 1.4, [4, 3]);
    tag(ctx, `${T.peak} ${fmt(MEAN8, 3)} = ${T.mean}`, X(MEAN8) + 6, bTop + 2, GREEN, 12, "left", 700);
    seg(ctx, hx, tBase + 18, hx, Yb(val(M)), rgba(AMBER, 0.5), 1.2, [2, 3]);
    disc(ctx, hx, Yb(val(M)), 6, AMBER, "#ffffff", 2);
    tag(ctx, logv ? T.logName : T.likName, x0, bTop - 14, BLUE, 12.5, "left", 700);
    if (wide) text(ctx, "μ", x1 + 10, bBase, MUTED, 12, "left", 700);
    else text(ctx, "μ", x1, bBase - 12, MUTED, 12, "right", 700);
    // readouts
    const L1 = lik(ROW8, M), L2 = logLik(ROW8, M);
    if (wide) {
      const rx = w - 186;
      tag(ctx, "μ", rx, 40, MUTED, 12.5, "left", 600); tag(ctx, fmt(M, 3), rx, 62, AMBER, 20, "left", 800);
      tag(ctx, T.likName, rx, 104, MUTED, 12.5, "left", 600); tag(ctx, bigNum(L1), rx, 126, logv ? MUTED : BLUE, logv ? 16 : 20, "left", 800);
      tag(ctx, T.logName, rx, 168, MUTED, 12.5, "left", 600); tag(ctx, fmt(L2, 2), rx, 190, logv ? BLUE : MUTED, logv ? 20 : 16, "left", 800);
    } else {
      tag(ctx, `μ ${fmt(M, 3)}`, 16, 16, AMBER, 13.5, "left", 800);
      tag(ctx, `L ${bigNum(L1)} · log L ${fmt(L2, 2)}`, w - 16, 16, BLUE, 12.5, "right", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={500}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.view}>
        <span>{T.view}</span>
        <button type="button" className={!logv ? "on" : ""} onClick={() => setLogv(false)}>{T.product}</button>
        <button type="button" className={logv ? "on" : ""} onClick={() => setLogv(true)}>{T.log}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · squared gaps as squares; one bad cell drags the mean             */
/* ------------------------------------------------------------------ */

const Q_LO = 0.3, Q_HI = 1.0, SWAP_AT = 3, HOME = ROW8[SWAP_AT];

export function SquaresFig() {
  const T = F.sq;
  const st = useRef({ xs: [...ROW8], x3: HOME, mu: 0.8, lo: 0.7, last: 0 });
  const [swapped, setSwapped] = useState(false);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t), wide = w >= 620;
    S0.xs[SWAP_AT] = f.reduce ? S0.x3 : toward(S0.xs[SWAP_AT], S0.x3, dt, 4);
    const loT = swapped ? Q_LO : 0.7;
    S0.lo = f.reduce ? loT : toward(S0.lo, loT, dt, 4);
    const xs = S0.xs, mean = meanOf(xs), M = S0.mu, LO = S0.lo;
    const x0 = wide ? 40 : 18, x1 = w - (wide ? 40 : 18), base = h - (wide ? 60 : 56), top = wide ? 64 : 92;
    const X = (v: number) => x0 + ((v - LO) / (Q_HI - LO)) * (x1 - x0), U = (px: number) => LO + ((px - x0) / (x1 - x0)) * (Q_HI - LO);
    const k = (base - top) / 0.45;
    // squares on the axis, side proportional to the gap
    xs.forEach((x, i) => {
      const side = Math.abs(x - M) * k, left = x < M ? X(x) : X(x) - side;
      ctx.fillStyle = rgba(i === SWAP_AT && Math.abs(x - HOME) > 0.01 ? AMBER : BODY, 0.28); ctx.fillRect(left, base - side, side, side);
      ctx.strokeStyle = i === SWAP_AT && Math.abs(x - HOME) > 0.01 ? AMBER : BODY_DARK; ctx.lineWidth = 1.4; ctx.strokeRect(left + 0.5, base - side + 0.5, side - 1, side - 1);
    });
    axisX(ctx, x0, x1, base, LO, Q_HI, LO > 0.6 ? 0.05 : 0.1, LO > 0.6 ? 2 : 1);
    // the mean, where the total is smallest
    seg(ctx, X(mean), top - 26, X(mean), base, rgba(GREEN, 0.85), 1.6, [5, 4]);
    tag(ctx, `${T.mean} ${fmt(mean, 3)}`, X(mean) + (X(mean) > x1 - 90 ? -6 : 6), top - 30, GREEN, 12.5, X(mean) > x1 - 90 ? "right" : "left", 800);
    // μ handle
    const mx = X(M);
    seg(ctx, mx, top - 4, mx, base, AMBER, 2.2);
    grip(ctx, mx, top - 4, AMBER, t, f.fresh && !f.reduce);
    tag(ctx, "μ", mx - 16, top - 6, AMBER, 14, "right", 800);
    if (f.fresh) tag(ctx, T.hint, mx + 20, top + 14, AMBER, 12, "left", 700);
    f.add({ id: "mu", x: mx, y: top - 4, r: 24, move: (px) => { let v = clamp(Math.round(U(px) * 1000) / 1000, loT + 0.02, 0.98); if (Math.abs(v - meanOf(st.current.xs)) < 0.005) v = meanOf(st.current.xs); S0.mu = v; } });
    // the five cells; the fourth can be dragged
    xs.forEach((x, i) => {
      const odd = i === SWAP_AT && Math.abs(x - HOME) > 0.01;
      disc(ctx, X(x), base, i === SWAP_AT ? 7 : 5.5, odd ? AMBER : BODY, "#ffffff", 1.8);
      if (i === SWAP_AT) f.add({ id: "x3", x: X(x), y: base, r: 18, move: (px) => { const v = clamp(Math.round(U(px) * 100) / 100, loT + 0.01, Q_HI); S0.x3 = v; S0.xs[SWAP_AT] = v; } });
    });
    // readout
    const ss = sqSum(xs, M), best = sqSum(xs, mean);
    tag(ctx, `Σ(x − μ)² = ${fmt(ss, 4)}`, x0, 22, INK, wide ? 16 : 14, "left", 800);
    tag(ctx, `${T.min} ${fmt(best, 4)}`, wide ? x0 + 220 : x0, wide ? 22 : 46, GREEN, 12.5, "left", 700);
    tag(ctx, `μ ${fmt(M, 3)}`, x1, 22, AMBER, 14, "right", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={380}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={swapped ? "on" : ""} onClick={() => { const s0 = st.current; s0.x3 = swapped ? HOME : TRACK_X; if (swapped) s0.mu = Math.max(s0.mu, 0.72); setSwapped(!swapped); }}>{swapped ? T.restore : T.swap}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · surprisal: −log q                                                */
/* ------------------------------------------------------------------ */

const S_MAX = 5.5;

export function SurpriseFig() {
  const T = F.surp;
  const q = useRef(0.5);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const wide = w >= 620, Q = q.current;
    const x0 = wide ? 56 : 40, x1 = w - (wide ? 230 : 18), top = wide ? 40 : 72, base = h - 40;
    const X = (v: number) => x0 + v * (x1 - x0), U = (px: number) => (px - x0) / (x1 - x0), Y = (s: number) => base - (s / S_MAX) * (base - top);
    for (let s = 0; s <= 5; s++) { seg(ctx, x0, Y(s), x1, Y(s), s === 0 ? "rgba(15,23,42,0.35)" : "rgba(15,23,42,0.07)", 1); text(ctx, `${s}`, x0 - 8, Y(s), MUTED, 11.5, "right", 500); }
    for (let v = 0; v <= 1.0001; v += 0.2) text(ctx, `${Math.round(v * 100)}%`, X(v), base + 14, MUTED, 11.5, "center", 500);
    text(ctx, T.qAxis, x1, base + 30, MUTED, 11.5, "right", 600);
    tag(ctx, T.sAxis, x0 - 8, wide ? 16 : 46, INK, 12.5, "left", 700);
    curve(ctx, X, Y, (v) => surprise(v), Math.exp(-S_MAX), 1, top, AMBER, 2.8);
    tag(ctx, T.edge, X(0.02) + 8, top + 10, MUTED, 11.5, "left", 600);
    [[2, Q_HAND[2]], [4, Q_HAND[4]]].forEach(([i, v]) => {
      disc(ctx, X(v), Y(surprise(v)), 5.5, PCOL[i], "#ffffff", 1.6);
      tag(ctx, `${NAMES[i]} ${pc1(v)}: ${fmt(surprise(v))}`, X(v) + 10, Y(surprise(v)) - 12, PTEXT[i], 12, "left", 700);
    });
    const hx = X(Q), hy = Y(surprise(Q));
    seg(ctx, hx, hy, hx, base, rgba(AMBER, 0.5), 1.2, [3, 3]);
    grip(ctx, hx, hy, AMBER, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, hx + 18, hy - 18, AMBER, 12, "left", 700);
    f.add({ id: "q", x: hx, y: hy, r: 24, move: (px) => { q.current = clamp(Math.round(U(px) * 1000) / 1000, 0.005, 1); } });
    if (wide) {
      const rx = w - 200;
      tag(ctx, "q", rx, 44, MUTED, 12.5, "left", 600); tag(ctx, pc1(Q), rx, 68, INK, 20, "left", 800);
      tag(ctx, T.sName, rx, 112, MUTED, 12.5, "left", 600); tag(ctx, fmt(surprise(Q)), rx, 140, AMBER, 28, "left", 800);
    } else {
      tag(ctx, `q ${pc1(Q)}`, 16, 18, INK, 14, "left", 800);
      tag(ctx, `${T.sName} ${fmt(surprise(Q))}`, w - 16, 18, AMBER, 15, "right", 800);
    }
  });
  return <Figure canvasRef={ref} props={props} h={340} hm={380} />;
}

/* ------------------------------------------------------------------ */
/* 08 · reshape the model's shares; the 28 dark cells score it          */
/* ------------------------------------------------------------------ */

const DARK_PARTS = CELLS.filter((k) => k.x < 0.55).map((k) => PARTS.indexOf(k.part)).sort((a, b) => a - b);
const H_P = entropy(P_DARK);
const PRESETS = [Q_HAND, P_DARK, Q_SURE];
const STICK_MAX = 4.5;

export function ReshapeFig() {
  const T = F.reshape;
  const st = useRef({ q: [...Q_HAND], target: null as number[] | null, last: 0 });
  const [preset, setPreset] = useState<number | null>(0);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t), wide = w >= 620;
    if (S0.target) {
      const tg = S0.target;
      S0.q = f.reduce ? [...tg] : S0.q.map((v, i) => toward(v, tg[i], dt, 5));
      if (S0.q.every((v, i) => Math.abs(v - tg[i]) < 1e-4)) { S0.q = [...tg]; S0.target = null; }
    }
    const q = S0.q, ce = crossEntropy(P_DARK, q), kv = kl(P_DARK, q);
    // left: the counted p (green tick) and the model's q (bar you can drag)
    const lx0 = 16, lx1 = wide ? w * 0.46 : w - 16, top = wide ? 44 : 52, base = wide ? h - 58 : 240, ph = base - top;
    const colW = (lx1 - lx0) / 6;
    tag(ctx, T.left, lx0, 18, INK, 12.5, "left", 700);
    q.forEach((v, i) => {
      const x = lx0 + colW * (i + 0.5), bw = Math.min(40, colW * 0.56), bh = ph * v, py = base - ph * P_DARK[i];
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x - bw / 2, top, bw, ph);
      ctx.fillStyle = rgba(AMBER, 0.85); ctx.fillRect(x - bw / 2, base - bh, bw, bh);
      seg(ctx, x - bw / 2 - 5, py, x + bw / 2 + 5, py, GREEN, 3);
      tag(ctx, pc1(v), x, base - bh - 22, AMBER, wide ? 12 : 11, "center", 800);
      tag(ctx, NAMES[i], x, base + 14, PTEXT[i], wide ? 12.5 : 11.5, "center", 700);
      tag(ctx, pc1(P_DARK[i]), x, base + 30, GREEN, 11, "center", 700);
      const hy = base - bh;
      if (i === 4 && bh > 16) grip(ctx, x, hy, AMBER, t, f.fresh && !f.reduce);
      f.add({ id: `q${i}`, x, y: hy, r: 18, move: (_px, my) => { S0.target = null; S0.q = setShare(S0.q, i, (base - my) / ph); if (preset !== null) setPreset(null); } });
    });
    if (f.fresh) tag(ctx, T.hint, lx0 + colW * 4.5, top + 14, AMBER, 12, "center", 700);
    if (wide) tag(ctx, T.pq, lx1, 18, MUTED, 11.5, "right", 600);
    else tag(ctx, T.pq, lx0, 34, MUTED, 11.5, "left", 600);
    // right: one stick per dark cell, height = its surprisal under q
    const rx0 = wide ? w * 0.46 + 40 : 16, rx1 = w - 16, rTop = wide ? 92 : base + 122, rBase = h - (wide ? 40 : 30);
    const groups = PARTS.map((_, i) => DARK_PARTS.filter((p) => p === i).length).filter((n) => n > 0).length;
    const gap = 6, sw = (rx1 - rx0 - (groups - 1) * gap) / DARK_PARTS.length, Ys = (s: number) => rBase - (Math.min(s, STICK_MAX) / STICK_MAX) * (rBase - rTop);
    let x = rx0, prev = -1, legX = rx0;
    DARK_PARTS.forEach((p) => {
      if (prev !== -1 && p !== prev) x += gap;
      if (p === 2 && prev !== 2) legX = x;
      const s = surprise(q[p]), y = Ys(s);
      ctx.fillStyle = PCOL[p]; ctx.fillRect(x + 0.5, y, Math.max(1, sw - 1.5), rBase - y);
      if (s > STICK_MAX && (prev !== p)) tag(ctx, fmt(s), x + sw / 2, rTop - 10, PTEXT[p], 11, "left", 700);
      prev = p; x += sw;
    });
    seg(ctx, rx0, rBase, rx1, rBase, "rgba(15,23,42,0.35)", 1);
    seg(ctx, rx0, Ys(H_P), rx1, Ys(H_P), GREEN, 2);
    seg(ctx, rx0, Ys(ce), rx1, Ys(ce), AMBER, 2, [6, 4]);
    const above = ce >= H_P;
    tag(ctx, `${T.ce} ${fmt(ce)}`, legX + 4, above ? Ys(ce) - 12 : Ys(ce) + 12, AMBER, 12, "left", 800);
    tag(ctx, `${T.floor} ${fmt(H_P)}`, legX + 4, above ? Ys(H_P) + 13 : Ys(H_P) - 13, GREEN, 12, "left", 700);
    tag(ctx, T.sticks, rx0, rTop - (wide ? 30 : 24), INK, 12.5, "left", 700);
    // the three numbers
    const ny = wide ? 30 : base + 60;
    const cells: [string, string, string][] = [[T.ceShort, fmt(ce), AMBER], [T.hShort, fmt(H_P), GREEN], [T.klShort, fmt(kv, 3), INK]];
    cells.forEach(([a, b, c], i) => {
      const cx = rx0 + i * ((rx1 - rx0) / 3);
      tag(ctx, a, cx, ny - 12, MUTED, 11.5, "left", 600);
      tag(ctx, b, cx, ny + 8, c, wide ? 18 : 16, "left", 800);
    });
  });
  const pick = (i: number) => { st.current.target = [...PRESETS[i]]; setPreset(i); };
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.model}>
        <span>{T.model}</span>
        {T.presets.map((m, i) => <button key={m} type="button" className={preset === i ? "on" : ""} onClick={() => pick(i)}>{m}</button>)}
      </div>
    </Figure>
  );
}
