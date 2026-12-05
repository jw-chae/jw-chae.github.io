"use client";

/** Probability 06-08 as an essay: a bell you reshape by its top and its shoulder, the same bell under a scale that reads wrong,
 *  the likelihood of ten orders found by sliding p, squared gaps as squares, −ln q as a curve, and a model you reshape by hand. */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, rgba, seg, tag, text } from "./fig-kit";
import { Figure } from "./fig-frame";
import { probFig } from "./prob-essay-copy";
import {
  BOWLS, FIVE, LADLES, MU_L, ODD, ORDERS, P_HAT, P_RED, Q_HAND, Q_SURE, SD_L, SWAP_AT,
  bernLik, bernLogLik, crossEntropy, entropy, gaussPdf, histo, kl, meanOf, setShare, sqSum, surprise,
} from "./prob-math";
import { AMBER, BLUE, CCOL, CTEXT, GREEN, axisX, pc1, tick, toward, useProbFig } from "./prob-figkit";

const F = probFig;
const LADLE = "#8a6d4b";
const LADLE_DARK = "#5f4a31";

/** Percent of the peak, readable from 100% down to millionths. */
const pcq = (v: number) => (v > 0.995 && v < 1 ? `${(v * 100).toFixed(2)}%` : pc1(v));
const relPct = (v: number) => { const p = v * 100; return `${p >= 10 ? p.toFixed(0) : p >= 1 ? p.toFixed(1) : p >= 0.01 ? p.toFixed(2) : p.toPrecision(2)}%`; };
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** Small positive numbers: three significant digits, or a × 10⁻ⁿ below a thousandth. */
const small = (v: number) => {
  if (v >= 0.001) return v.toPrecision(3);
  const e = Math.floor(Math.log10(v)), m = v / 10 ** e;
  return `${m.toFixed(2)} × 10⁻${String(-e).split("").map((d) => SUP[Number(d)]).join("")}`;
};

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

/** z ticks under the axis: where μ + kσ falls. */
function zRuler(ctx: CanvasRenderingContext2D, X: (v: number) => number, x0: number, x1: number, y: number, mu: number, sd: number, lo: number, hi: number, label: string) {
  seg(ctx, x0, y, x1, y, rgba(BLUE, 0.4), 1);
  text(ctx, label, x0 - 6, y, BLUE, 12, "right", 800);
  for (let k = -9; k <= 9; k++) {
    const v = mu + k * sd;
    if (v < lo - 1e-9 || v > hi + 1e-9) continue;
    seg(ctx, X(v), y - 4, X(v), y + 4, BLUE, k === 0 ? 2 : 1.2);
    if (Math.abs(k) <= 6 && (sd * (X(1) - X(0)) > 14 || k % 2 === 0)) text(ctx, k === 0 ? "0" : k < 0 ? `−${-k}` : `${k}`, X(v), y + 14, BLUE, 11, "center", 700);
  }
}

/* ------------------------------------------------------------------ */
/* 06 · the bell: drag its top for μ, its shoulder for σ                 */
/* ------------------------------------------------------------------ */

const G_LO = 86, G_HI = 106, G_Y = 0.34;
const START = { mu: 96, sd: 4 };
const BINS = histo(LADLES, G_LO - 0.5, G_HI + 0.5, 1);

/** Density bars of the forty ladles, one gram per bar, centred on the gram. */
function ladleBars(ctx: CanvasRenderingContext2D, X: (v: number) => number, Y: (d: number) => number, base: number, a = 1, b = 0) {
  BINS.forEach((n, i) => {
    if (!n) return;
    const g = G_LO + i, l = a * (g - 0.5) + b, d = n / (LADLES.length * a), bw = X(l + a) - X(l) - 2;
    ctx.fillStyle = rgba(LADLE, 0.55); ctx.fillRect(X(l) + 1, Y(d), bw, base - Y(d));
  });
}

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
    ladleBars(ctx, X, Y, base);
    curve(ctx, X, Y, (v) => gaussPdf(v, G.mu, G.sd), G_LO, G_HI, top, AMBER, 2.8, rgba(AMBER, 0.1), base);
    axisX(ctx, x0, x1, base, G_LO, G_HI, wide ? 2 : 4, 0);
    text(ctx, T.unit, x1, base + 28, MUTED, 11.5, "right", 600);
    zRuler(ctx, X, x0, x1, base + 40, G.mu, G.sd, G_LO, G_HI, "z");
    // the new ladle
    const tx = X(ODD), z = (ODD - G.mu) / G.sd, rel = Math.exp(-(z * z) / 2);
    seg(ctx, tx, top, tx, base, AMBER, 1.6, [4, 3]);
    tag(ctx, T.odd, tx + 6, top + 6, AMBER, 12, "left", 700);
    // handles: the top moves μ, the shoulder sets σ
    const pk = gaussPdf(G.mu, G.mu, G.sd), hx = X(G.mu), hy = Y(pk), sx = X(G.mu + G.sd), sy = Y(pk * Math.exp(-0.5));
    seg(ctx, hx, sy, sx, sy, rgba(AMBER, 0.8), 1.4, [3, 3]);
    tag(ctx, "σ", (hx + sx) / 2, sy - 11, AMBER, 13, "center", 800);
    grip(ctx, hx, hy, AMBER, t, f.fresh && !f.reduce);
    grip(ctx, sx, sy, AMBER, t, false);
    tag(ctx, "μ", hx - 18, hy - 2, AMBER, 14, "right", 800);
    if (f.fresh) tag(ctx, T.hint, sx + 18, sy, AMBER, 12, "left", 700);
    f.add({ id: "mu", x: hx, y: hy, r: 22, move: (px) => { G.tmu = G.mu = clamp(Math.round(U(px) * 10) / 10, 88, 104); if (!moved) setMoved(true); } });
    f.add({ id: "sd", x: sx, y: sy, r: 22, move: (px) => { G.tsd = G.sd = clamp(Math.round(Math.abs(U(px) - G.mu) * 10) / 10, 1.2, 6); if (!moved) setMoved(true); } });
    // readouts
    const fitted = Math.abs(G.mu - MU_L) < 0.05 && Math.abs(G.sd - SD_L) < 0.05;
    const rows: [string, string, string][] = [
      ["μ", `${fmt(G.mu, 1)}${T.unit}`, AMBER], ["σ", `${fmt(G.sd, 1)}${T.unit}`, AMBER], [T.area, "1", MUTED], [T.zOf, fmt(z, 2), BLUE], [T.height, relPct(rel), INK],
    ];
    if (wide) {
      const rx = w - 200;
      rows.forEach(([a, b, c], i) => { tag(ctx, a, rx, 34 + i * 52, MUTED, 12.5, "left", 600); tag(ctx, b, rx, 57 + i * 52, c, i >= 3 ? 20 : 17, "left", 800); });
      if (fitted) tag(ctx, T.fitted, rx, 34 + 5 * 52, LADLE_DARK, 12, "left", 700);
    } else {
      tag(ctx, `μ ${fmt(G.mu, 1)} · σ ${fmt(G.sd, 1)}`, 16, 16, AMBER, 13, "left", 800);
      tag(ctx, `${T.zOf} ${fmt(z, 2)}`, 16, 38, BLUE, 13, "left", 800);
      tag(ctx, `${T.height} ${relPct(rel)}`, w - 16, 38, INK, 12, "right", 700);
      if (fitted) tag(ctx, T.fitted, w - 16, 16, LADLE_DARK, 11.5, "right", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={420}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { g.current.tmu = MU_L; g.current.tsd = SD_L; setMoved(true); }}>{T.fit}</button>
        {moved ? <button type="button" onClick={() => { g.current.tmu = START.mu; g.current.tsd = START.sd; setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · a scale that reads wrong: everything moves, z stays               */
/* ------------------------------------------------------------------ */

const H_LO = 70, H_HI = 120, H_Y = 0.3;

export function ShiftFig() {
  const T = F.shift;
  const [b, setB] = useState(0);
  const [a, setA] = useState(1);
  const { ref, props } = useProbFig((ctx, w, h) => {
    const wide = w >= 620, mu = a * MU_L + b, sd = a * SD_L, tx0 = a * ODD + b, z = (tx0 - mu) / sd;
    const x0 = wide ? 52 : 26, x1 = w - (wide ? 200 : 16), top = wide ? 30 : 104, base = h - (wide ? 74 : 70);
    const X = (v: number) => x0 + ((v - H_LO) / (H_HI - H_LO)) * (x1 - x0), Y = (d: number) => base - (d / H_Y) * (base - top);
    ladleBars(ctx, X, Y, base, a, b);
    curve(ctx, X, Y, (v) => gaussPdf(v, mu, sd), H_LO, H_HI, top, AMBER, 2.6, rgba(AMBER, 0.1), base);
    axisX(ctx, x0, x1, base, H_LO, H_HI, 10, 0);
    zRuler(ctx, X, x0, x1, base + 36, mu, sd, H_LO, H_HI, "z");
    const tx = X(tx0);
    seg(ctx, tx, top, tx, base + 36, AMBER, 1.6, [4, 3]);
    tag(ctx, F.bell.odd, tx + 6, top + 6, AMBER, 12, "left", 700);
    // the scale's display for the new ladle
    const sw = wide ? 150 : 128, sh = wide ? 64 : 52, sx = wide ? w - sw - 30 : w - sw - 16, sy = wide ? 34 : 12;
    ctx.save();
    ctx.fillStyle = "#3b4150"; ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = "#cfe3c8"; ctx.fillRect(sx + 8, sy + 8, sw - 16, sh - 26);
    ctx.restore();
    text(ctx, `${fmt(tx0, 1)} g`, sx + sw - 16, sy + 8 + (sh - 26) / 2, "#1f2a1c", wide ? 20 : 17, "right", 800);
    text(ctx, T.scale, sx + sw / 2, sy + sh - 9, "#e5e7eb", 11, "center", 600);
    const ry = wide ? sy + sh + 34 : 18, rx = wide ? sx : 16;
    tag(ctx, `μ ${fmt(mu, 1)} g`, rx, ry, AMBER, 13, "left", 700);
    tag(ctx, `σ ${fmt(sd, 2)} g`, rx, ry + 22, AMBER, 13, "left", 700);
    tag(ctx, `${T.zOf} ${fmt(z, 2)}`, rx, ry + (wide ? 52 : 48), BLUE, wide ? 18 : 15, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={400}>
      <label className="ad-ctl" style={{ flex: "1 1 180px" }}>
        <span>{T.add} <b>{b >= 0 ? `+${b.toFixed(1)}` : `−${(-b).toFixed(1)}`} g</b></span>
        <input type="range" min={-8} max={5} step={0.5} value={b} onChange={(e) => setB(Number(e.target.value))} />
      </label>
      <label className="ad-ctl" style={{ flex: "1 1 180px" }}>
        <span>{T.mul} <b>×{a.toFixed(2)}</b></span>
        <input type="range" min={0.9} max={1.1} step={0.01} value={a} onChange={(e) => setA(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { setA(1); setB(0); }}>{T.same}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · slide p: ten factors, their product, the likelihood curve        */
/* ------------------------------------------------------------------ */

const BIG = AMBER, NORMAL = "#5b7fa6";

export function LikFig() {
  const T = F.lik;
  const pv = useRef(0.5);
  const [logv, setLogv] = useState(false);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const wide = w >= 620, P = pv.current;
    // top: the ten orders, each standing as tall as the chance it gets under p
    const x0 = wide ? 60 : 36, x1 = w - (wide ? 210 : 16);
    const tTop = wide ? 54 : 70, tBase = wide ? 170 : 172, th = tBase - tTop;
    tag(ctx, T.orders, x0, wide ? 18 : 16, INK, 12.5, "left", 700);
    tag(ctx, `${T.top}: ${T.dist}`, x0, wide ? 36 : 36, MUTED, 11.5, "left", 600);
    const colW = (x1 - x0) / ORDERS.length;
    seg(ctx, x0, tBase, x1, tBase, "rgba(15,23,42,0.35)", 1);
    seg(ctx, x0, tTop, x1, tTop, "rgba(15,23,42,0.08)", 1, [3, 3]);
    text(ctx, "1", x0 - 6, tTop, MUTED, 11, "right", 600);
    text(ctx, "0", x0 - 6, tBase, MUTED, 11, "right", 600);
    ORDERS.forEach((o, i) => {
      const cx = x0 + colW * (i + 0.5), v = o ? P : 1 - P, bw = Math.min(30, colW * 0.6);
      ctx.fillStyle = o ? BIG : NORMAL; ctx.fillRect(cx - bw / 2, tBase - th * v, bw, th * v);
      text(ctx, o ? T.big : T.normal, cx, tBase + 14, o ? BIG : NORMAL, 12, "center", 800);
      if (wide) text(ctx, fmt(v, 2), cx, tBase - th * v - 10, MUTED, 11, "center", 600);
    });
    // bottom: likelihood (or its log) as a function of p
    const bTop = tBase + (wide ? 54 : 76), bBase = h - (wide ? 44 : 40);
    const X = (v: number) => x0 + v * (x1 - x0), U = (px: number) => (px - x0) / (x1 - x0);
    const val = (p: number) => (logv ? bernLogLik(p) : bernLik(p)), lo = logv ? -24 : 0, hi = logv ? 0 : 0.0075;
    const Yb = (v: number) => bBase - ((clamp(v, lo, hi) - lo) / (hi - lo)) * (bBase - bTop);
    seg(ctx, x0, bBase, x1, bBase, "rgba(15,23,42,0.35)", 1);
    [0, 0.2, 0.4, 0.6, 0.8, 1].forEach((v) => text(ctx, fmt(v, 1), X(v), bBase + 14, MUTED, 11, "center", 500));
    curve(ctx, X, Yb, val, 0.005, 0.995, bTop, BLUE, 2.6);
    seg(ctx, X(P_HAT), bTop - 4, X(P_HAT), bBase, rgba(GREEN, 0.8), 1.4, [4, 3]);
    tag(ctx, `${T.peak} ${fmt(P_HAT, 1)} = 8/10`, X(P_HAT) - 6, bTop + 2, GREEN, 12, "right", 700);
    const hx = X(P), hy = Yb(val(P));
    seg(ctx, hx, tBase + 20, hx, hy, rgba(AMBER, 0.5), 1.2, [2, 3]);
    disc(ctx, hx, hy, 6.5, AMBER, "#ffffff", 2);
    grip(ctx, hx, hy, AMBER, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, hx + 18, hy - 8, AMBER, 12, "left", 700);
    f.add({ id: "p", x: hx, y: hy, r: 24, move: (px) => { pv.current = clamp(Math.round(U(px) * 100) / 100, 0.02, 0.98); } });
    f.add({ id: "p2", x: (x0 + x1) / 2, y: (bTop + bBase) / 2, w: x1 - x0, hh: bBase - bTop, move: (px) => { pv.current = clamp(Math.round(U(px) * 100) / 100, 0.02, 0.98); } });
    tag(ctx, logv ? T.logName : T.likName, x0, bTop - 14, BLUE, 12.5, "left", 700);
    text(ctx, "p", x1, bBase + 28, MUTED, 12, "right", 700);
    // readouts
    const L1 = bernLik(P), L2 = bernLogLik(P);
    if (wide) {
      const rx = w - 186;
      tag(ctx, "p", rx, 40, MUTED, 12.5, "left", 600); tag(ctx, fmt(P, 2), rx, 62, AMBER, 20, "left", 800);
      tag(ctx, "p⁸ (1 − p)²", rx, 98, MUTED, 12, "left", 600);
      tag(ctx, T.likName, rx, 126, MUTED, 12.5, "left", 600); tag(ctx, small(L1), rx, 148, logv ? MUTED : BLUE, logv ? 15 : 18, "left", 800);
      tag(ctx, T.logName, rx, 190, MUTED, 12.5, "left", 600); tag(ctx, fmt(L2, 2), rx, 212, logv ? BLUE : MUTED, logv ? 20 : 16, "left", 800);
    } else {
      tag(ctx, `p ${fmt(P, 2)}`, x0, tBase + 36, AMBER, 13.5, "left", 800);
      tag(ctx, `L ${small(L1)} · log L ${fmt(L2, 2)}`, x1, tBase + 36, BLUE, 12, "right", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={520}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.view}>
        <span>{T.view}</span>
        <button type="button" className={!logv ? "on" : ""} onClick={() => setLogv(false)}>{T.product}</button>
        <button type="button" className={logv ? "on" : ""} onClick={() => setLogv(true)}>{T.log}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · squared gaps as squares; one wrong ladle drags the mean          */
/* ------------------------------------------------------------------ */

const Q_HI = 105, HOME = FIVE[SWAP_AT];

export function SquaresFig() {
  const T = F.sq;
  const st = useRef({ xs: [...FIVE], x3: HOME, mu: 98.5, lo: 95, k: 5, last: 0 });
  const [swapped, setSwapped] = useState(false);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t), wide = w >= 620;
    S0.xs[SWAP_AT] = f.reduce ? S0.x3 : toward(S0.xs[SWAP_AT], S0.x3, dt, 4);
    const loT = swapped ? 86 : 95, kT = swapped ? 13 : 5;
    S0.lo = f.reduce ? loT : toward(S0.lo, loT, dt, 4);
    S0.k = f.reduce ? kT : toward(S0.k, kT, dt, 4);
    const xs = S0.xs, mean = meanOf(xs), M = S0.mu, LO = S0.lo;
    const x0 = wide ? 40 : 18, x1 = w - (wide ? 40 : 18), base = h - (wide ? 60 : 56), top = wide ? 64 : 92;
    const X = (v: number) => x0 + ((v - LO) / (Q_HI - LO)) * (x1 - x0), U = (px: number) => LO + ((px - x0) / (x1 - x0)) * (Q_HI - LO);
    const k = (base - top) / S0.k, sc = (X(1) - X(0));
    // squares on the axis: the side is the gap in grams, drawn on the vertical scale k and the horizontal scale sc
    xs.forEach((x, i) => {
      const gap = Math.abs(x - M), side = Math.min(gap * k, gap * sc), left = x < M ? X(x) : X(x) - side;
      const odd = i === SWAP_AT && Math.abs(x - HOME) > 0.1;
      ctx.fillStyle = rgba(odd ? AMBER : LADLE, 0.28); ctx.fillRect(left, base - side, side, side);
      ctx.strokeStyle = odd ? AMBER : LADLE_DARK; ctx.lineWidth = 1.4; ctx.strokeRect(left + 0.5, base - side + 0.5, side - 1, side - 1);
    });
    axisX(ctx, x0, x1, base, Math.ceil(LO), Q_HI, LO > 92 ? 1 : 2, 0);
    // the mean, where the total is smallest
    seg(ctx, X(mean), top - 26, X(mean), base, rgba(GREEN, 0.85), 1.6, [5, 4]);
    tag(ctx, `${T.mean} ${fmt(mean, 1)}g`, X(mean) + (X(mean) > x1 - 90 ? -6 : 6), top - 30, GREEN, 12.5, X(mean) > x1 - 90 ? "right" : "left", 800);
    // μ handle
    const mx = X(M);
    seg(ctx, mx, top - 4, mx, base, AMBER, 2.2);
    grip(ctx, mx, top - 4, AMBER, t, f.fresh && !f.reduce);
    tag(ctx, "μ", mx - 16, top - 6, AMBER, 14, "right", 800);
    if (f.fresh) tag(ctx, T.hint, mx + 20, top + 14, AMBER, 12, "left", 700);
    f.add({ id: "mu", x: mx, y: top - 4, r: 24, move: (px) => { let v = clamp(Math.round(U(px) * 10) / 10, loT + 0.5, Q_HI - 0.5); if (Math.abs(v - meanOf(st.current.xs)) < 0.15) v = meanOf(st.current.xs); S0.mu = v; } });
    // the five ladles
    xs.forEach((x, i) => {
      const odd = i === SWAP_AT && Math.abs(x - HOME) > 0.1;
      disc(ctx, X(x), base, i === SWAP_AT ? 7 : 5.5, odd ? AMBER : LADLE, "#ffffff", 1.8);
    });
    // readout
    const ss = sqSum(xs, M), best = sqSum(xs, mean);
    tag(ctx, `Σ(x − μ)² = ${fmt(ss, 1)}`, x0, 22, INK, wide ? 16 : 14, "left", 800);
    tag(ctx, `${T.min} ${fmt(best, 1)}`, wide ? x0 + 220 : x0, wide ? 22 : 46, GREEN, 12.5, "left", 700);
    tag(ctx, `μ ${fmt(M, 1)}g`, x1, 22, AMBER, 14, "right", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={380}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={swapped ? "on" : ""} onClick={() => { const s0 = st.current; s0.x3 = swapped ? HOME : ODD; if (swapped) s0.mu = Math.max(s0.mu, 96); setSwapped(!swapped); }}>{swapped ? T.restore : T.swap}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · surprisal: −ln q                                                 */
/* ------------------------------------------------------------------ */

const S_MAX = 5.5;

export function SurpriseFig() {
  const T = F.surp;
  const q = useRef(0.15);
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
    [0, 1].forEach((i) => {
      const v = Q_HAND[i];
      disc(ctx, X(v), Y(surprise(v)), 5.5, CCOL[i], "#ffffff", 1.6);
      tag(ctx, `${F.classes[i]} ${pc1(v)}: ${fmt(surprise(v))}`, X(v) + (i === 0 ? -10 : 10), Y(surprise(v)) - 14, CTEXT[i], 12, i === 0 ? "right" : "left", 700);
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
/* 08 · reshape the model's shares; the 26 red bowls score it           */
/* ------------------------------------------------------------------ */

const RED_CLASSES = BOWLS.filter((b) => b.red >= 0.5).map((b) => (b.spicy ? 0 : 1)).sort((a, b) => a - b);
const H_P = entropy(P_RED);
const PRESETS = [Q_HAND, P_RED, Q_SURE];
const STICK_MAX = 3;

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
    const q = S0.q, ce = crossEntropy(P_RED, q), kv = kl(P_RED, q);
    // left: the counted p (green tick) and the model's q (bar you can drag)
    const lx0 = 16, lx1 = wide ? w * 0.4 : w - 16, top = wide ? 44 : 52, base = wide ? h - 58 : 240, ph = base - top;
    const colW = (lx1 - lx0) / 2;
    tag(ctx, T.left, lx0, 18, INK, 12.5, "left", 700);
    q.forEach((v, i) => {
      const x = lx0 + colW * (i + 0.5), bw = Math.min(56, colW * 0.5), bh = ph * v, py = base - ph * P_RED[i];
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x - bw / 2, top, bw, ph);
      ctx.fillStyle = rgba(AMBER, 0.85); ctx.fillRect(x - bw / 2, base - bh, bw, bh);
      seg(ctx, x - bw / 2 - 6, py, x + bw / 2 + 6, py, GREEN, 3);
      tag(ctx, pcq(v), x, Math.max(top + 12, base - bh - 24), AMBER, wide ? 12.5 : 12, "center", 800);
      tag(ctx, F.classes[i], x, base + 14, CTEXT[i], 12.5, "center", 700);
      tag(ctx, pc1(P_RED[i]), x, base + 31, GREEN, 11.5, "center", 700);
      const hy = base - bh;
      if (i === 0 && bh > 16) grip(ctx, x, hy, AMBER, t, f.fresh && !f.reduce);
      f.add({ id: `q${i}`, x, y: hy, r: 20, move: (_px, my) => { S0.target = null; S0.q = setShare(S0.q, i, (base - my) / ph); if (preset !== null) setPreset(null); } });
    });
    if (f.fresh) tag(ctx, T.hint, lx0 + colW * 0.5 + 34, top + 14, AMBER, 12, "left", 700);
    if (wide) tag(ctx, T.pq, lx1, 18, MUTED, 11.5, "right", 600);
    else tag(ctx, T.pq, lx0, 34, MUTED, 11.5, "left", 600);
    // right: one stick per red bowl, height = its surprisal under q
    const rx0 = wide ? w * 0.4 + 44 : 16, rx1 = w - 16, rTop = wide ? 92 : base + 112, rBase = h - (wide ? 40 : 30);
    const gap = 8, sw = (rx1 - rx0 - gap) / RED_CLASSES.length, Ys = (s: number) => rBase - (Math.min(s, STICK_MAX) / STICK_MAX) * (rBase - rTop);
    let x = rx0, prev = -1, legX = rx0;
    const ends = [rx0, rx0];
    RED_CLASSES.forEach((c) => {
      if (prev !== -1 && c !== prev) x += gap;
      if (c === 1 && prev !== 1) legX = x;
      const s = surprise(q[c]), y = Ys(s);
      ctx.fillStyle = CCOL[c]; ctx.fillRect(x + 0.5, y, Math.max(1, sw - 1.5), rBase - y);
      prev = c; x += sw; ends[c] = x;
    });
    [0, 1].forEach((c) => { const s = surprise(q[c]); if (s > STICK_MAX) tag(ctx, fmt(s), ends[c] - 2, rTop + 12, CTEXT[c], 11.5, "right", 800); });
    seg(ctx, rx0, rBase, rx1, rBase, "rgba(15,23,42,0.35)", 1);
    seg(ctx, rx0, Ys(H_P), rx1, Ys(H_P), GREEN, 2);
    seg(ctx, rx0, Ys(ce), rx1, Ys(ce), AMBER, 2, [6, 4]);
    const above = ce >= H_P;
    tag(ctx, `${T.ce} ${fmt(ce, 3)}`, legX + 4, above ? (ce > STICK_MAX ? Ys(ce) + 30 : Ys(ce) - 12) : Ys(ce) + 12, AMBER, 12, "left", 800);
    tag(ctx, `${T.floor} ${fmt(H_P, 3)}`, legX + 4, above ? Ys(H_P) + 13 : Ys(H_P) - 13, GREEN, 12, "left", 700);
    tag(ctx, T.sticks, rx0, rTop - (wide ? 30 : 24), INK, 12.5, "left", 700);
    // the three numbers
    const ny = wide ? 30 : base + 62;
    const cells: [string, string, string][] = [[T.ceShort, fmt(ce, 3), AMBER], [T.hShort, fmt(H_P, 3), GREEN], [T.klShort, fmt(kv, 3), INK]];
    cells.forEach(([a, b, c], i) => {
      const cx = rx0 + i * ((rx1 - rx0) / 3);
      tag(ctx, a, cx, ny - 12, MUTED, 11.5, "left", 600);
      tag(ctx, b, cx, ny + 8, c, wide ? 18 : 16, "left", 800);
    });
  });
  const pick = (i: number) => { st.current.target = [...PRESETS[i]]; setPreset(i); };
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.model}>
        <span>{T.model}</span>
        {T.presets.map((m, i) => <button key={m} type="button" className={preset === i ? "on" : ""} onClick={() => pick(i)}>{m}</button>)}
      </div>
    </Figure>
  );
}

