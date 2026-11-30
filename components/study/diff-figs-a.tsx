"use client";

/** Diffusion 01-03 as essay figures: rain from a distribution, two kicks of noise, the detective's shares,
 *  the best single answer, a photo dissolving, and a cloud of points dissolving. */

import { useEffect, useMemo, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import {
  INK, MUTED, clamp, clipTo, disc, ease, fmt, grip, paper, pct, plane, rgba, seg, shareBar, tag, text, useFig, vec, type Bounds,
} from "./fig-kit";
import { Figure } from "./fig-frame";
import { diffFig } from "./diff-essay-copy";
import {
  BUMPS, DDPM, FACE, PHOTO_CELL, PHOTO_N, PHOTO_SEED, SIX, SPIRAL, TOY, TRACK, TWO_BUMPS,
  drawSamples, forwardCloud, histogram, kick, mseOf, mulberry, noised, normalPdf, oneKickPdf, pixelNoise, posterior, twoKicks, type Mixture,
} from "./diff-math";
import { DC, axis, curve, diamond, pictures, tChart, tagIn, useStamp } from "./diff-fig-util";

/* ------------------------------------------------------------------ */
/* 01 · Rain from the two-bump distribution, or every drop on the mean  */
/* ------------------------------------------------------------------ */

const RAIN_N = 300, R_LO = -2.5, R_HI = 2.5, R_BW = 0.1, R_BINS = 50;
const LAUNCH = 0.016, FALL = 0.55;

export function RainFig() {
  const T = diffFig.rain;
  const [mode, setMode] = useState<"sample" | "mean">("sample");
  const [seed, setSeed] = useState(16);
  const drops = useMemo(() => (mode === "mean" ? new Array<number>(RAIN_N).fill(BUMPS.mean) : drawSamples(TWO_BUMPS, RAIN_N, seed)), [mode, seed]);
  const stamp = useStamp();
  const go = useRef(false);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.35);
  useEffect(() => { if (inView) go.current = true; }, [inView]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, started = go.current;
    const el = f.reduce ? 99 : started ? stamp(`${mode}:${seed}`, t) : 0;
    const x0 = wide ? 28 : 14, x1 = w - (wide ? 28 : 14), yt = wide ? 62 : 108, yb = h - 40, top = 1.05;
    const X = (v: number) => x0 + ((v - R_LO) / (R_HI - R_LO)) * (x1 - x0), Y = (d: number) => yb - (Math.min(d, top) / top) * (yb - yt);
    const bw = (x1 - x0) / R_BINS, unitH = (yb - yt) / top / (RAIN_N * R_BW);   // one drop's height in a bin
    // drops that have landed, binned
    const count = new Array<number>(R_BINS).fill(0);
    let landed = 0;
    drops.forEach((v, i) => {
      if (el < i * LAUNCH + FALL) return;
      const b = Math.floor((v - R_LO) / R_BW);
      if (b >= 0 && b < R_BINS) count[b]++;
      landed++;
    });
    // stacks
    count.forEach((c, b) => {
      if (!c) return;
      const hgt = Math.min(c * unitH, yb - yt + 6);
      ctx.fillStyle = rgba(DC.guess, 0.55);
      ctx.fillRect(x0 + b * bw + 1, yb - hgt, bw - 2, hgt);
    });
    // the curve and the mean
    curve(ctx, TWO_BUMPS.pdf, R_LO, R_HI, X, Y, DC.data, 2.6);
    axis(ctx, x0, x1, yb, [-2, -1, 0, 1, 2], X);
    seg(ctx, X(BUMPS.mean), yt - 6, X(BUMPS.mean), yb, rgba(INK, 0.55), 1.2, [4, 4]);
    tag(ctx, `${T.mean} ${fmt(BUMPS.mean)}`, X(BUMPS.mean) + 6, yt - 12, INK, 12, "left", 700);
    // falling drops
    drops.forEach((v, i) => {
      const p = (el - i * LAUNCH) / FALL;
      if (p <= 0 || p >= 1) return;
      const b = clamp(Math.floor((v - R_LO) / R_BW), 0, R_BINS - 1), land = yb - Math.min(count[b] * unitH, yb - yt);
      disc(ctx, X(v), yt - 30 + (land - yt + 30) * p * p, 3, DC.guess);
    });
    if (mode === "mean" && landed > RAIN_N * 0.5) tag(ctx, `${T.all} ${landed}${T.unit}`, X(BUMPS.mean) + 10, yt + 22, DC.guess, 12.5, "left", 700);
    // readouts
    const hy = wide ? 22 : 18;
    tag(ctx, `${T.drops} ${landed} / ${RAIN_N}`, x0, hy, DC.guess, 13, "left", 700);
    tag(ctx, T.truth, x0, hy + 22, DC.data, 12, "left", 600);
    const hr = `${T.height} ${T.peak} ${fmt(BUMPS.peak)} · ${T.atMean} ${fmt(BUMPS.atMean)}`;
    if (wide) tag(ctx, hr, x1, hy, MUTED, 12.5, "right", 600);
    else tag(ctx, hr, x0, hy + 44, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={360} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.how}>
        <span>{T.how}</span>
        <button type="button" className={mode === "sample" ? "on" : ""} onClick={() => setMode("sample")}>{T.sample}</button>
        <button type="button" className={mode === "mean" ? "on" : ""} onClick={() => setMode("mean")}>{T.meanOut}</button>
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { setMode("sample"); setSeed((s) => s + 1); }}>{T.again}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · Two kicks of noise against one kick with the variances added    */
/* ------------------------------------------------------------------ */

const K_LO = -1.5, K_HI = 3.5, K_BINS = 50;

export function KickFig() {
  const T = diffFig.kick;
  const [s1, setS1] = useState(0.3);
  const [s2, setS2] = useState(0.4);
  const [shape, setShape] = useState<"gauss" | "flat">("gauss");
  const [seed, setSeed] = useState(2);
  const calc = useMemo(() => {
    const xs = twoKicks(1, s1, s2, shape, 8000, 3), hist = histogram(xs, K_LO, K_HI, K_BINS), sc = Math.hypot(s1, s2), bw = (K_HI - K_LO) / K_BINS;
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length, sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
    let l1 = 0;
    hist.forEach((v, i) => { l1 += Math.abs(v - oneKickPdf(K_LO + (i + 0.5) * bw, 1, sc, shape)) * bw; });
    return { hist, sc, sd, overlap: 1 - l1 / 2 };
  }, [s1, s2, shape]);
  const one = useMemo(() => { const r = mulberry(seed * 7 + 1); return [kick(r, shape), kick(r, shape)]; }, [seed, shape]);
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, x0 = wide ? 28 : 14, x1 = w - (wide ? 28 : 14);
    const X = (v: number) => x0 + ((v - K_LO) / (K_HI - K_LO)) * (x1 - x0);
    const ty = wide ? 52 : 112, yt = ty + 54, yb = h - 40;
    const peak = oneKickPdf(1, 1, calc.sc, shape), top = Math.max(peak, ...calc.hist) * 1.12;
    const Y = (d: number) => yb - (Math.min(d, top) / top) * (yb - yt);
    // one followed draw: two kicks laid tip to tail on a track
    const a = 1 + s1 * one[0], b = a + s2 * one[1];
    seg(ctx, x0, ty, x1, ty, "rgba(15,23,42,0.12)", 1);
    seg(ctx, X(1), ty, X(a), ty, DC.noise, 3, undefined, "round");
    seg(ctx, X(a), ty + 16, X(b), ty + 16, rgba(DC.noise, 0.6), 3, undefined, "round");
    seg(ctx, X(a), ty, X(a), ty + 16, rgba(DC.noise, 0.4), 1, [2, 3]);
    disc(ctx, X(1), ty, 6, DC.data, "#ffffff", 1.5);
    disc(ctx, X(b), ty + 16, 5, "#ffffff", INK, 2);
    tag(ctx, "σ₁ε₁", (X(1) + X(a)) / 2, ty - 13, DC.noise, 12, "center", 700);
    tag(ctx, "σ₂ε₂", (X(a) + X(b)) / 2, ty + 31, rgba(DC.noise, 0.9), 12, "center", 700);
    tag(ctx, T.start, X(1), ty - 28, DC.data, 12, "center", 700);
    // histogram of many draws, and the one-kick curve
    const bw = (x1 - x0) / K_BINS;
    calc.hist.forEach((v, i) => { const y = Y(v); ctx.fillStyle = rgba(DC.guess, 0.45); ctx.fillRect(x0 + i * bw + 0.5, y, bw - 1, yb - y); });
    curve(ctx, (v) => oneKickPdf(v, 1, calc.sc, shape), K_LO, K_HI, X, Y, DC.data, 2.6, 500);
    axis(ctx, x0, x1, yb, [-1, 0, 1, 2, 3], X);
    // readouts
    const rows = [
      [`${T.twoSd} ${fmt(calc.sd)}`, DC.guess],
      [`${T.oneSd} √(${fmt(s1)}² + ${fmt(s2)}²) = ${fmt(calc.sc)}`, DC.data],
      [`${T.overlap} ${pct(calc.overlap)}`, calc.overlap > 0.95 ? DC.noise : DC.loss],
    ] as const;
    rows.forEach(([s, c], i) => {
      if (wide) tag(ctx, s, x1, 22 + i * 22, c, 12.5, "right", 700);
      else tag(ctx, s, x0, 16 + i * 20, c, 12, "left", 700);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={390}>
      <label className="ad-ctl" style={{ flex: "1 1 150px" }}>
        <span>{T.s1} <b>{fmt(s1)}</b></span>
        <input type="range" min={0.1} max={0.6} step={0.05} value={s1} onChange={(e) => setS1(Number(e.target.value))} />
      </label>
      <label className="ad-ctl" style={{ flex: "1 1 150px" }}>
        <span>{T.s2} <b>{fmt(s2)}</b></span>
        <input type="range" min={0.1} max={0.6} step={0.05} value={s2} onChange={(e) => setS2(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.shape}>
        <span>{T.shape}</span>
        <button type="button" className={shape === "gauss" ? "on" : ""} onClick={() => setShape("gauss")}>{T.gauss}</button>
        <button type="button" className={shape === "flat" ? "on" : ""} onClick={() => setShape("flat")}>{T.flat}</button>
        <button type="button" onClick={() => setSeed((s) => s + 1)}>{T.again}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Drag the observation: the shares of A and B, and their average */
/* ------------------------------------------------------------------ */

const B_LO = -3.6, B_HI = 3.6;

export function PostFig() {
  const T = diffFig.post;
  const xr = useRef(0.5);
  const [sigma, setSigma] = useState(1);
  const [prior, setPrior] = useState(0.5);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, x = xr.current, p = posterior(x, sigma, prior);
    const x0 = wide ? 24 : 14, x1 = wide ? w * 0.62 : w - 14, yt = 56, yb = wide ? h - 100 : h - 222;
    const fa = (v: number) => prior * normalPdf(v, -1, sigma), fb = (v: number) => (1 - prior) * normalPdf(v, 1, sigma);
    const top = Math.max(fa(-1), fb(1)) * 1.12;
    const X = (v: number) => x0 + ((v - B_LO) / (B_HI - B_LO)) * (x1 - x0), Y = (d: number) => yb - (d / top) * (yb - yt);
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, yt - 30, x1 - x0, yb - yt + 30); ctx.clip();
    const pair: [(v: number) => number, string][] = [[fa, DC.a], [fb, DC.b]];
    pair.forEach(([g, col]) => {
      ctx.beginPath(); ctx.moveTo(X(B_LO), yb);
      for (let i = 0; i <= 160; i++) { const v = B_LO + ((B_HI - B_LO) * i) / 160; ctx.lineTo(X(v), Y(g(v))); }
      ctx.lineTo(X(B_HI), yb); ctx.closePath(); ctx.fillStyle = rgba(col, 0.08); ctx.fill();
      curve(ctx, g, B_LO, B_HI, X, Y, col, 2.6, 160);
    });
    ctx.restore();
    axis(ctx, x0, x1, yb, [-3, -2, -1, 0, 1, 2, 3], X);
    tag(ctx, T.a, X(-1), Y(fa(-1)) - 14, DC.a, 12.5, "center", 700);
    tag(ctx, T.b, X(1), Y(fb(1)) - 14, DC.b, 12.5, "center", 700);
    // the observation
    const ox = X(x), hy = yt - 30;
    seg(ctx, ox, hy, ox, yb, INK, 1.4, [4, 4]);
    disc(ctx, ox, Y(fa(x)), 5.5, DC.a, "#ffffff", 1.5);
    disc(ctx, ox, Y(fb(x)), 5.5, DC.b, "#ffffff", 1.5);
    diamond(ctx, X(p.mean), yb, 7, DC.guess);
    disc(ctx, ox, hy, 6, INK, "#ffffff", 1.6);
    grip(ctx, ox, hy, INK, t, f.fresh && !f.reduce);
    tagIn(ctx, `${T.x} ${fmt(x)}`, ox + 18, hy, x1, INK, 12.5, 700);
    if (f.fresh) tagIn(ctx, T.hint, ox + 18, hy + 20, x1, rgba(INK, 0.75), 12, 600);
    f.add({ id: "x", x: ox, y: hy, r: 30, move: (px) => { xr.current = Math.round(clamp(B_LO + ((px - x0) / (x1 - x0)) * (B_HI - B_LO), -3, 3) * 20) / 20; if (!moved) setMoved(true); } });
    // shares
    const sy = yb + 52, sx = x0, sw = x1 - x0;
    tag(ctx, T.shares, sx, sy - 12, INK, 12.5, "left", 700);
    shareBar(ctx, sx, sy, sw, 24, [p.pA, p.pB], [DC.a, DC.b], ["A", "B"]);
    // readouts
    const rx = wide ? w * 0.62 + 34 : x0, ry = wide ? 52 : sy + 56, lh = wide ? 26 : 22;
    const rows: [string, string, number, number][] = [
      [T.rule, MUTED, 12, 600],
      [`A  ${fmt(prior)} × ${fmt(p.likeA)} = ${fmt(prior * p.likeA, 3)}`, DC.a, 13, 700],
      [`B  ${fmt(1 - prior)} × ${fmt(p.likeB)} = ${fmt((1 - prior) * p.likeB, 3)}`, DC.b, 13, 700],
      [`${T.shareA} ${pct(p.pA)}`, INK, 13, 700],
      [`${T.answer} ${fmt(p.pA)} × (−1) + ${fmt(p.pB)} × (+1) = ${fmt(p.mean)}`, DC.guess, wide ? 12.5 : 12, 700],
    ];
    rows.forEach(([s, c, sz, wt], i) => tag(ctx, s, rx, ry + i * lh + (i >= 3 ? lh * 0.4 : 0), c, sz, "left", wt));
  });
  const reset = () => { xr.current = 0.5; setSigma(1); setPrior(0.5); setMoved(false); };
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={520}>
      <label className="ad-ctl" style={{ flex: "1 1 160px" }}>
        <span>{T.sigma} <b>{fmt(sigma, 1)}</b></span>
        <input type="range" min={0.3} max={2} step={0.1} value={sigma} onChange={(e) => { setSigma(Number(e.target.value)); setMoved(true); }} />
      </label>
      <label className="ad-ctl" style={{ flex: "1 1 160px" }}>
        <span>{T.prior} <b>{pct(prior)}</b></span>
        <input type="range" min={0.1} max={0.9} step={0.1} value={prior} onChange={(e) => { setPrior(Number(e.target.value)); setMoved(true); }} />
      </label>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={reset}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · One number for an answer: the mean squared error of each choice */
/* ------------------------------------------------------------------ */

const M_LO = -1.6, M_HI = 1.6;
const PA = posterior(0.5, 1, 0.5).pA;
const BEST = PA * -1 + (1 - PA) * 1;

export function MseFig() {
  const T = diffFig.mse;
  const g = useRef(1);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, x0 = wide ? 40 : 18, x1 = w - (wide ? 40 : 18), G = g.current;
    const X = (v: number) => x0 + ((v - M_LO) / (M_HI - M_LO)) * (x1 - x0);
    // top strip: the two truths and the answer
    const ly = wide ? 88 : 96;
    seg(ctx, x0, ly, x1, ly, "rgba(15,23,42,0.3)", 1);
    const truths: [number, number, string, string][] = [[-1, PA, DC.a, "A −1"], [1, 1 - PA, DC.b, "B +1"]];
    truths.forEach(([v, s, col, nm], k) => {
      const vx = X(v), lw = 2 + 10 * s;
      seg(ctx, X(G), ly - 12 - 12 * k, vx, ly - 12 - 12 * k, rgba(col, 0.55), lw, undefined, "round");
      disc(ctx, vx, ly, 8, col, "#ffffff", 1.5);
      tag(ctx, `${nm} · ${pct(s)}`, vx, ly + 24, col, 12.5, "center", 700);
    });
    const gx = X(G);
    diamond(ctx, gx, ly, 8, DC.guess);
    grip(ctx, gx, ly, DC.guess, t, f.fresh && !f.reduce);
    tagIn(ctx, `${T.ans} ${fmt(G)}`, gx + 16, ly - 40, w, DC.guess, 13, 800);
    if (f.fresh) tagIn(ctx, T.hint, gx + 16, ly + 46, w, rgba(DC.guess, 0.9), 12, 600);
    f.add({ id: "g", x: gx, y: ly, r: 30, move: (px) => { g.current = Math.round(clamp(M_LO + ((px - x0) / (x1 - x0)) * (M_HI - M_LO), -1.5, 1.5) * 100) / 100; } });
    // bottom: the bowl
    const yt = ly + 70, yb = h - 34, top = 3.3, Y = (v: number) => yb - (v / top) * (yb - yt);
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.03)"; ctx.fillRect(x0, yt, x1 - x0, yb - yt);
    ctx.beginPath(); ctx.rect(x0, yt, x1 - x0, yb - yt); ctx.clip();
    curve(ctx, (v) => mseOf(v, PA), M_LO, M_HI, X, Y, rgba(INK, 0.7), 2.2);
    ctx.restore();
    axis(ctx, x0, x1, yb, [-1, 0, 1], X);
    tag(ctx, T.bowl, x0 + 8, yt + 14, MUTED, 12, "left", 600);
    const m1 = mseOf(1, PA), mb = mseOf(BEST, PA), mg = mseOf(G, PA);
    seg(ctx, X(BEST), Y(mb), X(BEST), yb, rgba(DC.guess, 0.5), 1, [3, 3]);
    disc(ctx, X(1), Y(m1), 4, rgba(DC.b, 0.9));
    tagIn(ctx, `${T.pickB} ${fmt(m1)}`, X(1) + 8, Y(m1) - 14, w, DC.b, 12, 700);
    disc(ctx, X(BEST), Y(mb), 4, DC.guess);
    tag(ctx, `${T.min} ${fmt(BEST)} · ${fmt(mb)}`, X(BEST) - 8, Y(mb) + 18, DC.guess, 12, "right", 700);
    disc(ctx, gx, Y(mg), 6.5, "#ffffff", DC.guess, 2.5);
    const eq = `MSE = ${fmt(PA)} × ${fmt((G + 1) ** 2)} + ${fmt(1 - PA)} × ${fmt((G - 1) ** 2)} = ${fmt(mg)}`;
    tag(ctx, eq, x0, 22, INK, wide ? 13 : 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={380}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { g.current = 1; }}>{T.toB}</button>
        <button type="button" onClick={() => { g.current = Math.round(BEST * 100) / 100; }}>{T.toBest}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · A photo dissolving, its two coefficients, and all its numbers   */
/* ------------------------------------------------------------------ */

const IMG_SRC = ["/anomaly/hazelnut-good.webp", "/anomaly/leather-good.webp"];
const PIX_NOISE = pixelNoise(PHOTO_N, PHOTO_SEED);
const CELL = (PHOTO_CELL[0] * PHOTO_N + PHOTO_CELL[1]) * 3;

export function PhotoFig() {
  const T = diffFig.photo;
  const [step, setStep] = useState(0);
  const [which, setWhich] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clean = useRef<(Float32Array | null)[]>([null, null]);
  const buf = useRef<{ key: string; canvas: HTMLCanvasElement | null; hist: number[] }>({ key: "", canvas: null, hist: [] });
  const A = useRef({ pos: 0, last: 0 });
  useEffect(() => {
    IMG_SRC.forEach((src, i) => {
      const img = new window.Image();
      img.src = src;
      img.onload = () => {
        const off = document.createElement("canvas");
        off.width = PHOTO_N; off.height = PHOTO_N;
        const c = off.getContext("2d");
        if (!c) return;
        c.drawImage(img, 0, 0, PHOTO_N, PHOTO_N);
        const d = c.getImageData(0, 0, PHOTO_N, PHOTO_N).data, a = new Float32Array(PHOTO_N * PHOTO_N * 3);
        for (let p = 0; p < PHOTO_N * PHOTO_N; p++) for (let ch = 0; ch < 3; ch++) a[p * 3 + ch] = d[p * 4 + ch] / 127.5 - 1;
        clean.current[i] = a;
      };
    });
  }, []);
  const { ref, props } = useFig((ctx, w, h, tt, f) => {
    const dt = clamp(tt - A.current.last, 0, 0.1);
    A.current.last = tt;
    if (playing) {
      A.current.pos = Math.min(1000, A.current.pos + (f.reduce ? 1000 : dt * 170));
      const s = Math.round(A.current.pos / 10) * 10;
      if (s !== step) setStep(s);
      if (A.current.pos >= 1000) setPlaying(false);
    } else A.current.pos = step;
    const t = step, ab = DDPM.abar[t], sa = Math.sqrt(ab), sn = Math.sqrt(1 - ab);
    const wide = w >= 620, S = wide ? Math.min(h - 100, w * 0.36) : Math.min(w - 150, 190);
    const ix = wide ? 20 : (w - S) / 2, iy = 34;
    tag(ctx, `t = ${t}`, ix, 18, INK, 13.5, "left", 800);
    const src = clean.current[which];
    if (!src) {
      ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(ix, iy, S, S);
      tag(ctx, T.loading, ix + S / 2, iy + S / 2, MUTED, 12, "center");
      return;
    }
    const key = `${which}:${t}`;
    if (buf.current.key !== key) {
      const off = buf.current.canvas ?? document.createElement("canvas");
      off.width = PHOTO_N; off.height = PHOTO_N;
      const c = off.getContext("2d");
      if (!c) return;
      const im = c.createImageData(PHOTO_N, PHOTO_N), vals: number[] = [];
      for (let p = 0; p < PHOTO_N * PHOTO_N; p++) {
        for (let ch = 0; ch < 3; ch++) {
          const v = sa * src[p * 3 + ch] + sn * PIX_NOISE[p * 3 + ch];
          vals.push(v);
          im.data[p * 4 + ch] = clamp((v + 1) * 127.5, 0, 255);
        }
        im.data[p * 4 + 3] = 255;
      }
      c.putImageData(im, 0, 0);
      buf.current = { key, canvas: off, hist: histogram(vals, -3, 3, 36) };
    }
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(buf.current.canvas!, ix, iy, S, S); ctx.restore();
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.2)"; ctx.strokeRect(ix + 0.5, iy + 0.5, S - 1, S - 1); ctx.restore();
    const mx = ix + ((PHOTO_CELL[1] + 0.5) * S) / PHOTO_N, my = iy + ((PHOTO_CELL[0] + 0.5) * S) / PHOTO_N;
    disc(ctx, mx, my, 8, null, "#ffffff", 3.5);
    disc(ctx, mx, my, 8, null, INK, 1.5);
    // the followed number, written out
    const v0 = src[CELL], e = PIX_NOISE[CELL], vt = sa * v0 + sn * e, par = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));
    const ly = iy + S + 22;
    const eq = `${fmt(sa)} × ${par(v0)} + ${fmt(sn)} × ${par(e)} = ${fmt(vt)}`;
    if (wide) { tag(ctx, T.cell, ix, ly, MUTED, 12, "left", 600); tag(ctx, eq, ix, ly + 20, INK, 12.5, "left", 700); }
    else { tag(ctx, T.cell, w / 2, ly - 4, MUTED, 11.5, "center", 600); tag(ctx, eq, w / 2, ly + 15, INK, 12, "center", 700); }
    // the two coefficients over t
    const rx = wide ? ix + S + 40 : 16, rw = wide ? w - rx - 24 : w - 32;
    const cy = wide ? 44 : ly + 62, ch = wide ? (h - 130) / 2 - 6 : 86;
    tag(ctx, T.coefs, rx, cy - 18, INK, 12.5, "left", 700);
    tChart(ctx, rx, cy, rw, ch, 1000, 1.05, [
      { v: (s) => Math.sqrt(DDPM.abar[s]), color: DC.data, name: T.signal },
      { v: (s) => Math.sqrt(1 - DDPM.abar[s]), color: DC.noise, name: T.noise },
    ], t, [0, 250, 500, 750, 1000]);
    tag(ctx, `${T.signal} ${fmt(sa)}`, rx + rw - 6, cy + ch * 0.42, DC.data, 12.5, "right", 700);
    tag(ctx, `${T.noise} ${fmt(sn)}`, rx + rw - 6, cy + ch * 0.42 + 20, DC.noise, 12.5, "right", 700);
    // every number of the picture, counted
    const hy0 = cy + ch + 52, hy1 = wide ? h - 30 : h - 26, top = 0.8, X = (v: number) => rx + ((v + 3) / 6) * rw, Y = (v: number) => hy1 - (Math.min(v, top) / top) * (hy1 - hy0);
    tag(ctx, T.pixels, rx, hy0 - 16, INK, 12.5, "left", 700);
    const bw = rw / 36;
    buf.current.hist.forEach((v, i) => { ctx.fillStyle = rgba(DC.guess, 0.55); ctx.fillRect(rx + i * bw + 0.5, Y(v), Math.max(1, bw - 1), hy1 - Y(v)); });
    curve(ctx, (v) => normalPdf(v, 0, 1), -3, 3, X, Y, DC.noise, 2.2);
    seg(ctx, rx, hy1, rx + rw, hy1, "rgba(15,23,42,0.3)", 1);
    [-2, 0, 2].forEach((v) => text(ctx, v === 0 ? "0" : v > 0 ? `+${v}` : `−${-v}`, X(v), hy1 + 12, MUTED, 11, "center", 500));
    tagIn(ctx, T.bell, X(1.1), Y(normalPdf(1.1)) - 12, rx + rw, DC.noise, 12, 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={600}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (step >= 1000) { setStep(0); A.current.pos = 0; } setPlaying((p) => !p); }}>{playing ? T.pause : T.play}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.step} <b>{step}</b> / 1000</span>
        <input type="range" min={0} max={1000} step={10} value={step} onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)); }} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.image}>
        <button type="button" className={which === 0 ? "on" : ""} onClick={() => setWhich(0)}>{T.hazelnut}</button>
        <button type="button" className={which === 1 ? "on" : ""} onClick={() => setWhich(1)}>{T.leather}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · A cloud of two-number pictures dissolving into one Gaussian     */
/* ------------------------------------------------------------------ */

const C_BOUNDS: Bounds = [-2.7, 2.7, -2.25, 2.25];
const C_DATA: Mixture[] = [SIX, SPIRAL, FACE];
const C_N = 300;

export function CloudFig() {
  const T = diffFig.cloud;
  const [step, setStep] = useState(0);
  const [data, setData] = useState(0);
  const [playing, setPlaying] = useState(false);
  const A = useRef({ pos: 0, last: 0 });
  const cloud = useMemo(() => forwardCloud(C_DATA[data], C_N, 21), [data]);
  const follow = useMemo(() => {
    if (data !== 0) return 0;
    const i = cloud.x0.findIndex((p) => p[0] === SIX.mu[TRACK][0] && p[1] === SIX.mu[TRACK][1]);
    return Math.max(0, i);
  }, [cloud, data]);
  const { ref, props } = useFig((ctx, w, h, tt, f) => {
    const dt = clamp(tt - A.current.last, 0, 0.1);
    A.current.last = tt;
    if (playing) {
      A.current.pos = Math.min(40, A.current.pos + (f.reduce ? 40 : dt * 9));
      const s = Math.round(A.current.pos);
      if (s !== step) setStep(s);
      if (A.current.pos >= 40) setPlaying(false);
    } else A.current.pos = step;
    const pos = playing ? A.current.pos : step;
    const lo = Math.floor(pos), hi = Math.min(40, lo + 1), fr = pos - lo;
    const ab = TOY.abar[lo] + (TOY.abar[hi] - TOY.abar[lo]) * fr, sa = Math.sqrt(ab), sn = Math.sqrt(1 - ab);
    const wide = w >= 620;
    const P = wide ? plane(10, 10, w * 0.66 - 10, h - 20, C_BOUNDS) : plane(8, 8, w - 16, h - 112, C_BOUNDS);
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    // where a standard Gaussian puts most of its points
    const gA = 0.15 + 0.5 * ease(sn);
    [1, 2].forEach((r) => { ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = rgba(DC.noise, gA); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(P.X(0), P.Y(0), Math.max(1, r * P.k), 0, Math.PI * 2); ctx.stroke(); ctx.restore(); });
    const col = rgba(INK, 0.55), moving = sn > 0.02;
    if (moving || data !== 0) cloud.x0.forEach((x0, i) => {
      if (i === follow && data === 0) return;
      const p = noised(x0, cloud.eps[i], ab);
      disc(ctx, P.X(p[0]), P.Y(p[1]), 2.3, moving ? col : rgba(DC.data, 0.9));
    });
    pictures(ctx, P, C_DATA[data], { alpha: 0.25 + 0.6 * (1 - sn), r: data === 0 ? 9 : 2.5, num: data === 0 });
    // the followed point: shrink, then add its noise
    const x0 = cloud.x0[follow], e = cloud.eps[follow], s: number[] = [sa * x0[0], sa * x0[1]], xt = noised(x0, e, ab);
    if (data === 0) {
      if (moving) {
        vec(ctx, P, x0, s, rgba(DC.data, 0.9), 2.2);
        vec(ctx, P, s, xt, DC.noise, 2.6);
        disc(ctx, P.X(xt[0]), P.Y(xt[1]), 5.5, INK, "#ffffff", 1.6);
      } else disc(ctx, P.X(xt[0]), P.Y(xt[1]), 14, null, INK, 1.8);
    }
    ctx.restore();
    if (sn > 0.25) tag(ctx, T.ring, P.X(0) + 2.0 * P.k * 0.72, P.Y(0) - 2.0 * P.k * 0.72 - 4, rgba(DC.noise, 0.9), 12, "left", 700);
    if (data === 0) tagIn(ctx, T.follow, P.X(xt[0]) + (moving ? 12 : 18), P.Y(xt[1]) + (moving ? -14 : 24), wide ? w * 0.66 : w, INK, 12, 700);
    // readouts
    const rx = wide ? w * 0.66 + 26 : 16, ry = wide ? 44 : h - 92;
    const rows: [string, string, number][] = [
      [`t = ${Math.round(pos)} / 40`, INK, 15],
      [`${T.signal} ${fmt(sa)}`, DC.data, 13],
      [`${T.noise} ${fmt(sn)}`, DC.noise, 13],
    ];
    if (wide) {
      rows.forEach(([str, c, sz], i) => tag(ctx, str, rx, ry + i * 30, c, sz, "left", 800));
      tag(ctx, T.note1, rx, ry + 110, MUTED, 12, "left", 600);
      tag(ctx, T.note2, rx, ry + 130, MUTED, 12, "left", 600);
      tag(ctx, T.note3, rx, ry + 150, MUTED, 12, "left", 600);
    } else {
      tag(ctx, rows[0][0], rx, ry, INK, 14, "left", 800);
      tag(ctx, rows[1][0], rx, ry + 24, DC.data, 12.5, "left", 700);
      tag(ctx, rows[2][0], w / 2 + 4, ry + 24, DC.noise, 12.5, "left", 700);
      tag(ctx, T.note1, rx, ry + 50, MUTED, 11.5, "left", 600);
      tag(ctx, `${T.note2} ${T.note3}`, rx, ry + 70, MUTED, 11.5, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={415}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (step >= 40) { setStep(0); A.current.pos = 0; } setPlaying((p) => !p); }}>{playing ? T.pause : T.play}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.step} <b>{step}</b> / 40</span>
        <input type="range" min={0} max={40} step={1} value={step} onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)); }} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.data}>
        <span>{T.data}</span>
        {T.datas.map((nm, i) => <button key={nm} type="button" className={data === i ? "on" : ""} onClick={() => setData(i)}>{nm}</button>)}
      </div>
    </Figure>
  );
}
