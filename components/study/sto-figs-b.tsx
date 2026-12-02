"use client";

/** Stochastic-process figures for 04 (Euler–Maruyama and Ornstein–Uhlenbeck, the forward process of diffusion),
 *  05 (Itô: where the extra term comes from, and that it is real) and 06 (Fokker–Planck: two terms, one balance). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, fmt, grip, rgba, seg, tag } from "./fig-kit";
import { Figure } from "./fig-frame";
import { stoFig } from "./sto-essay-copy";
import {
  FWD_DT, FWD_T, ITO_FS, ITO_STEPS, ITO_T, OU_DT, OU_T, STAT_HI, STAT_LO, STAT_N, TAYLOR_NS,
  bumps, column, flows, fpComps, fpPaths, fpTerms, fwdComps, fwdPaths, gpdf, histDensity, itoAverage, itoWalk, massBelow, meanStd, mixPdf, ouMoments, ouPaths, tempered, tvDensity,
  type Comp, type FpMode,
} from "./sto-essay-math";
import { C, axes, chart, fnFill, fnLine, key, newClock, poly, sideBars, sideCurve, sgn, tick, useStoFig, wrap } from "./sto-figkit";

const pc1 = (v: number) => `${(v * 100).toFixed(1)}%`;

/* ------------------------------------------------------------------ */
/* 04a · Ornstein–Uhlenbeck: a pull toward 0 plus kicks                 */
/* ------------------------------------------------------------------ */

const OU_N = 300;
type OuCache = { key: string; Z: Float32Array };

export function OuFig() {
  const T = stoFig.ou;
  const [theta, setTheta] = useState(1);
  const [g, setG] = useState(Math.SQRT2);
  const x0 = useRef(2);
  const cache = useRef<OuCache>({ key: "", Z: new Float32Array(0) });
  const { ref, props } = useStoFig((ctx, w, h, t, f) => {
    const wide = w >= 620, n = Math.round(OU_T / OU_DT), key0 = `${theta}-${g}`;
    if (cache.current.key !== key0) cache.current = { key: key0, Z: ouPaths(OU_N, 0, theta, g, 13) };
    const Z = cache.current.Z, a = 1 - theta * OU_DT, X0 = x0.current;
    const sideW = wide ? 150 : 84;
    const ch = chart(wide ? 44 : 34, 24, w - (wide ? 44 : 34) - sideW - 12, h - (wide ? 108 : 150), [0, OU_T], [-3.2, 3.2]);
    axes(ctx, ch, { xt: [0, 1, 2, 3, 4], yt: [-3, -2, -1, 0, 1, 2, 3], xf: (v) => `${v}`, yf: (v) => `${v}`, xl: "t", zero: true });
    // exact mean and ±2σ band
    const mom = (s: number) => ouMoments(X0, theta, g, s);
    ctx.save(); ctx.fillStyle = rgba(C.noise, 0.1); ctx.beginPath();
    for (let i = 0; i <= 100; i++) { const s = (i / 100) * OU_T, m = mom(s); const px = ch.X(s), py = ch.Y(m.mean + 2 * Math.sqrt(m.v)); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    for (let i = 100; i >= 0; i--) { const s = (i / 100) * OU_T, m = mom(s); ctx.lineTo(ch.X(s), ch.Y(m.mean - 2 * Math.sqrt(m.v))); }
    ctx.closePath(); ctx.fill(); ctx.restore();
    const pw = new Float64Array(n + 1); pw[0] = 1;
    for (let j = 1; j <= n; j++) pw[j] = pw[j - 1] * a;
    for (let k = 0; k < 30; k++) { const o = k * (n + 1); poly(ctx, ch, (n >> 1) + 1, (j) => 2 * j * OU_DT, (j) => X0 * pw[2 * j] + Z[o + 2 * j], rgba(C.part, k === 0 ? 0.85 : 0.2), k === 0 ? 1.5 : 1); }
    poly(ctx, ch, 101, (i) => (i / 100) * OU_T, (i) => mom((i / 100) * OU_T).mean, C.drift, 2.6);
    // start handle
    const sx = ch.X(0), sy = ch.Y(X0);
    grip(ctx, sx, sy, C.drift, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, sx + 18, sy - 16, C.drift, 11.5, "left", 600);
    f.add({ id: "x0", x: sx, y: sy, r: 22, move: (_, py) => { x0.current = clamp(ch.V(py), -3, 3); } });
    // the end of the run, sideways
    const ends = new Float64Array(OU_N);
    for (let k = 0; k < OU_N; k++) ends[k] = X0 * pw[n] + Z[k * (n + 1) + n];
    const xs0 = ch.x + ch.w + 6, kx = wide ? 120 : 62, end = mom(OU_T);
    sideBars(ctx, ch.Y, xs0, -3.2, 3.2, histDensity(ends, -3.2, 3.2, 32), kx, rgba(C.part, 0.45), sideW - 8);
    sideCurve(ctx, ch.Y, xs0, -3.2, 3.2, (v) => gpdf(v, end.mean, end.v), kx, C.noise, 1.8, undefined, sideW - 8);
    tag(ctx, T.atEnd, xs0, ch.y - 10, MUTED, 11.5, "left", 600);
    // readouts
    const ms = meanStd(ends), ry = ch.y + ch.h + (wide ? 40 : 38);
    const stat = theta > 0.001 ? fmt(g / Math.sqrt(2 * theta), 2) : "∞";
    const stepD = -theta * X0 * OU_DT, stepN = g * Math.sqrt(OU_DT);
    if (wide) {
      tag(ctx, `${T.step} ${T.driftPart} ${sgn(stepD, 3)} · ${T.noisePart} ${fmt(stepN, 3)}`, ch.x, ry, INK, 12.5, "left", 700);
      tag(ctx, `${T.stat} g/√(2θ) = ${stat} · ${T.sim} ${fmt(ms.std, 2)}`, ch.x, ry + 24, C.noise, 12.5, "left", 700);
      tag(ctx, `${T.mean} ${fmt(end.mean, 2)}`, ch.x + ch.w, ry + 24, C.drift, 12.5, "right", 700);
    } else {
      tag(ctx, T.step, ch.x - 20, ry, INK, 12, "left", 700);
      tag(ctx, `${T.driftPart} ${sgn(stepD, 3)} · ${T.noisePart} ${fmt(stepN, 3)}`, ch.x - 20, ry + 20, INK, 12, "left", 600);
      tag(ctx, `${T.stat} ${stat} · ${T.sim} ${fmt(ms.std, 2)}`, ch.x - 20, ry + 44, C.noise, 12, "left", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={450}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.theta} <b>{fmt(theta, 1)}</b></span>
        <input type="range" min={0} max={3} step={0.1} value={theta} onChange={(e) => setTheta(Number(e.target.value))} />
      </label>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.g} <b>{fmt(g, 2)}</b></span>
        <input type="range" min={0.2} max={2.4} step={0.05} value={g} onChange={(e) => setG(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04b · The two bumps run through OU: data becomes N(0, 1)             */
/* ------------------------------------------------------------------ */

const FWD_N = 600;
const WEIGHTS = [0.3, 0.7];
const fwdCache = new Map<number, Float32Array>();
const fwdData = (wl: number) => { let a = fwdCache.get(wl); if (!a) { a = fwdPaths(FWD_N, bumps(1, 0.3, wl), 17); fwdCache.set(wl, a); } return a; };

export function FwdFig() {
  const T = stoFig.fwd;
  const [wi, setWi] = useState(0);
  const [tt, setTt] = useState(0);
  const [play, setPlay] = useState(false);
  const clock = useRef(newClock());
  const tRef = useRef(0);
  const { ref, props } = useStoFig((ctx, w, h, t, f) => {
    const { s, ended } = tick(clock.current, t, 0.6, FWD_T, tRef.current);
    if (clock.current.on || ended) { tRef.current = s; setTt(Math.round(s * 100) / 100); }
    if (ended) setPlay(false);
    const wide = w >= 620, wl = WEIGHTS[wi], A = fwdData(wl), n = Math.round(FWD_T / FWD_DT), cur = tRef.current, j = Math.round(cur / FWD_DT);
    const sideW = wide ? 160 : 88;
    const ch = chart(wide ? 44 : 34, 24, w - (wide ? 44 : 34) - sideW - 12, h - (wide ? 92 : 120), [0, FWD_T], [-3.2, 3.2]);
    axes(ctx, ch, { xt: [0, 1, 2, 3], yt: [-3, -2, -1, 0, 1, 2, 3], xf: (v) => `${v}`, yf: (v) => `${v}`, xl: "t", zero: true });
    for (let k = 0; k < 44; k++) { const o = k * (n + 1), cl = A[o] < 0 ? C.left : C.right; poly(ctx, ch, (n >> 1) + 1, (i) => 2 * i * FWD_DT, (i) => A[o + 2 * i], rgba(cl, 0.07), 1); poly(ctx, ch, j + 1, (i) => i * FWD_DT, (i) => A[o + i], rgba(cl, 0.45), 1); }
    const sx = ch.X(cur);
    seg(ctx, sx, ch.y, sx, ch.y + ch.h, INK, 1.4);
    grip(ctx, sx, ch.y + 14, INK, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, sx + 16, ch.y + 14, INK, 11.5, "left", 600);
    f.add({ id: "t", x: ch.x + ch.w / 2, y: ch.y + ch.h / 2, w: ch.w + 16, hh: ch.h, move: (px) => { clock.current.want = false; setPlay(false); const v = Math.round(clamp(ch.U(px), 0, FWD_T) * 100) / 100; tRef.current = v; setTt(v); } });
    const col = column(A, FWD_N, n, j), comps = fwdComps(cur, bumps(1, 0.3, wl));
    const xs0 = ch.x + ch.w + 6, kx = wide ? 110 : 60, mx = sideW - 8;
    sideBars(ctx, ch.Y, xs0, -3.2, 3.2, histDensity(col, -3.2, 3.2, 32), kx, rgba(C.part, 0.45), mx);
    sideCurve(ctx, ch.Y, xs0, -3.2, 3.2, (v) => gpdf(v, 0, 1), kx, "rgba(31,36,48,0.55)", 1.3, [4, 3], mx);
    sideCurve(ctx, ch.Y, xs0, -3.2, 3.2, (v) => mixPdf(v, comps), kx, C.noise, 1.8, undefined, mx);
    tag(ctx, `t = ${fmt(cur, 2)}`, xs0, ch.y - 10, INK, 12, "left", 800);
    const below = massBelow(0, comps);
    const tv = tvDensity((x) => mixPdf(x, comps), (x) => gpdf(x, 0, 1));
    let neg = 0; col.forEach((v) => { if (v < 0) neg++; });
    const ry = ch.y + ch.h + (wide ? 40 : 36);
    if (wide) {
      tag(ctx, `${T.neg} ${pc1(neg / FWD_N)} (${T.exact} ${pc1(below)})`, ch.x, ry, C.part, 12.5, "left", 700);
      tag(ctx, `${T.tv} ${fmt(tv, 3)}`, ch.x + ch.w * 0.45, ry, C.noise, 12.5, "left", 700);
      key(ctx, xs0, ry, "rgba(31,36,48,0.55)", "N(0, 1)", [4, 3], 11.5);
    } else {
      tag(ctx, `${T.neg} ${pc1(neg / FWD_N)} (${T.exact} ${pc1(below)})`, ch.x - 20, ry, C.part, 12, "left", 700);
      tag(ctx, `${T.tv} ${fmt(tv, 3)}`, ch.x - 20, ry + 22, C.noise, 12, "left", 700);
      key(ctx, ch.x + 150, ry + 22, "rgba(31,36,48,0.55)", "N(0, 1)", [4, 3], 11.5);
    }
  });
  const toggle = () => {
    const c = clock.current;
    if (play) { c.want = false; setPlay(false); return; }
    c.from = tRef.current >= FWD_T - 0.01 ? 0 : tRef.current; c.want = true; c.on = false;
    setPlay(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={400}>
      <div className="ad-ctl ad-seg"><button type="button" className={play ? "on" : ""} onClick={toggle}>{play ? T.pause : T.play}</button></div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.data}>
        <span>{T.data}</span>
        {T.datas.map((d, i) => <button key={d} type="button" className={wi === i ? "on" : ""} onClick={() => setWi(i)}>{d}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 160px" }}>
        <span>t <b>{fmt(tt, 2)}</b></span>
        <input type="range" min={0} max={FWD_T} step={0.01} value={tt} onChange={(e) => { clock.current.want = false; setPlay(false); tRef.current = Number(e.target.value); setTt(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05a · f(X) = X²: the tangent part cancels, the curvature part piles  */
/* ------------------------------------------------------------------ */

export function TaylorFig() {
  const T = stoFig.taylor;
  const [lv, setLv] = useState(2);
  const [brown, setBrown] = useState(true);
  const [seed, setSeed] = useState(1);
  const { ref, props } = useStoFig((ctx, w, h) => {
    const wide = w >= 620, n = TAYLOR_NS[lv], dt = 1 / n, { X, lin, curv } = itoWalk(n, brown, 100 + seed);
    // one step at the start: the two parts as bars on one scale
    const dx = brown ? Math.sqrt(dt) : 0.9 * dt, partL = 2 * X[0] * dx, partC = dx * dx;
    const bx = wide ? 22 : 16, by = wide ? 44 : 30, bw = wide ? w * 0.3 - 30 : w - 32;
    tag(ctx, T.one, bx, by, INK, 13, "left", 800);
    tag(ctx, `ΔX = ${brown ? "±√Δt" : "0.9Δt"} = ${brown ? "±" : ""}${fmt(dx, 3)}`, bx, by + 22, MUTED, 12, "left", 600);
    const sc = (bw * (wide ? 0.42 : 0.3)) / Math.max(1e-9, Math.abs(partL)), mid = bx + bw * 0.5;
    const rows = [{ v: partL, c: C.noise, l: T.lin, sym: brown }, { v: partC, c: C.drift, l: T.curv, sym: false }];
    rows.forEach((r, i) => {
      const y = by + 52 + i * 52;
      tag(ctx, r.l, bx, y, r.c, 12.5, "left", 700);
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(bx, y + 10, bw, 14); ctx.restore();
      seg(ctx, mid, y + 6, mid, y + 28, "rgba(15,23,42,0.35)", 1);
      ctx.save(); ctx.fillStyle = r.c;
      if (r.sym) { ctx.globalAlpha = 0.55; ctx.fillRect(mid - Math.abs(r.v) * sc, y + 10, Math.abs(r.v) * sc, 14); ctx.globalAlpha = 1; }
      ctx.fillRect(mid, y + 10, Math.max(1.5, Math.abs(r.v) * sc), 14);
      ctx.restore();
      tag(ctx, `${r.sym ? "±" : "+"}${fmt(Math.abs(r.v), r.sym ? 3 : 4)}`, mid + Math.max(1.5, Math.abs(r.v) * sc) + 6, y + 17, r.c, 12, "left", 800);
    });
    if (wide) wrap(ctx, brown ? T.noteB : T.noteS, bx, by + 172, bw, MUTED, 12, 17, 600);
    // over one unit of time
    let lo = -2.2, hi = 2.2;
    for (let j = 0; j <= n; j++) { const a = Math.min(lin[j], X[j] * X[j] - 1), b = Math.max(lin[j], X[j] * X[j] - 1); if (a < lo) lo = a; if (b > hi) hi = b; }
    const yr: [number, number] = [Math.floor(lo - 0.3), Math.ceil(hi + 0.3)], ys = yr[1] - yr[0] > 8 ? 2 : 1, yt: number[] = [];
    for (let v = yr[0]; v <= yr[1]; v += ys) yt.push(v);
    const ch = wide ? chart(w * 0.36 + 20, 30, w * 0.64 - 60, h - 92, [0, 1], yr) : chart(40, by + 170, w - 56, h - by - 280, [0, 1], yr);
    axes(ctx, ch, { xt: [0, 0.25, 0.5, 0.75, 1], yt, xf: (v) => `${v}`, yf: (v) => `${v}`, xl: "t", zero: true });
    tag(ctx, T.sums, ch.x + 6, ch.y - 12, INK, 12.5, "left", 800);
    poly(ctx, ch, n + 1, (j) => j / n, (j) => lin[j], C.noise, 1.6);
    poly(ctx, ch, n + 1, (j) => j / n, (j) => curv[j], C.drift, 2.6);
    poly(ctx, ch, n + 1, (j) => j / n, (j) => X[j] * X[j] - 1, INK, 1.4, [5, 3]);
    const ky = ch.y + ch.h + (wide ? 40 : 36);
    key(ctx, ch.x, ky, C.noise, `${T.linSum} ${sgn(lin[n], 2)}`, undefined, 12);
    key(ctx, ch.x + (wide ? 190 : 0), ky + (wide ? 0 : 22), C.drift, `${T.curvSum} ${fmt(curv[n], 3)}`, undefined, 12);
    key(ctx, ch.x + (wide ? 380 : 0), ky + (wide ? 0 : 44), INK, `${T.actual} ${sgn(X[n] * X[n] - 1, 2)}`, [5, 3], 12);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={600}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.which}>
        <span>{T.which}</span>
        <button type="button" className={brown ? "on" : ""} onClick={() => setBrown(true)}>{T.b}</button>
        <button type="button" className={!brown ? "on" : ""} onClick={() => setBrown(false)}>{T.s}</button>
      </div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => setSeed(seed + 1)}>{T.again}</button></div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.steps} <b>{TAYLOR_NS[lv]}</b></span>
        <input type="range" min={0} max={TAYLOR_NS.length - 1} step={1} value={lv} onChange={(e) => setLv(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · The average of f(gW): ordinary chain rule against Itô          */
/* ------------------------------------------------------------------ */

const itoCache = new Map<string, Float64Array>();
const itoAvg = (fi: number, g: number) => { const k = `${fi}-${g}`; let a = itoCache.get(k); if (!a) { a = itoAverage(fi, g, 19); itoCache.set(k, a); } return a; };

export function ItoMeanFig() {
  const T = stoFig.itoMean;
  const [fi, setFi] = useState(0);
  const [g, setG] = useState(1);
  const { ref, props } = useStoFig((ctx, w, h) => {
    const wide = w >= 620, F = ITO_FS[fi], avg = itoAvg(fi, g);
    const ex = (s: number) => F.exact(g, s), hiV = Math.max(ex(ITO_T), ...Array.from(avg));
    const yr: [number, number] = fi === 1 ? [0, 1.1] : fi === 0 ? [-0.1, Math.max(1, hiV * 1.12)] : [0.8, Math.max(1.5, hiV * 1.1)];
    const ch = wide ? chart(54, 30, w * 0.66 - 54, h - 74, [0, ITO_T], yr) : chart(44, 30, w - 60, h - 190, [0, ITO_T], yr);
    const st = (yr[1] - yr[0]) > 3 ? 1 : 0.5, yt: number[] = [];
    for (let v = Math.ceil(yr[0] / st) * st; v <= yr[1]; v += st) yt.push(Math.round(v * 10) / 10);
    axes(ctx, ch, { xt: [0, 0.5, 1, 1.5, 2], yt, xf: (v) => `${v}`, yf: (v) => `${v}`, xl: "t" });
    fnLine(ctx, ch, () => F.f(0), "rgba(31,36,48,0.55)", 1.6, [6, 4]);
    fnLine(ctx, ch, ex, C.drift, 2.6);
    poly(ctx, ch, ITO_STEPS + 1, (j) => (j * ITO_T) / ITO_STEPS, (j) => avg[j], C.part, 1.6);
    const rx = wide ? w * 0.7 : 16, ry = wide ? 44 : ch.y + ch.h + 40;
    tag(ctx, `φ(x) = ${T.names[fi]}`, rx, ry, INK, 14, "left", 800);
    tag(ctx, `${T.at} t = 2`, rx, ry + (wide ? 30 : 24), MUTED, 12, "left", 700);
    const rows: [string, string, string | undefined][] = [
      [`${T.sim} ${fmt(avg[ITO_STEPS], 3)}`, C.part, undefined],
      [`${T.ito} ${fmt(ex(ITO_T), 3)}`, C.drift, undefined],
      [`${T.naive} ${fmt(F.f(0), 3)}`, "rgba(31,36,48,0.55)", "dash"],
    ];
    rows.forEach(([s, c, d], i) => key(ctx, rx, ry + (wide ? 56 : 46) + i * (wide ? 24 : 21), c, s, d ? [6, 4] : undefined, 12));
    if (wide) wrap(ctx, T.notes[fi], rx, ry + 140, w - rx - 18, MUTED, 12, 17, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label="φ">
        <span>φ</span>
        {T.names.map((nm, i) => <button key={nm} type="button" className={fi === i ? "on" : ""} onClick={() => setFi(i)}>{nm}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.g} <b>{fmt(g, 2)}</b></span>
        <input type="range" min={0.5} max={1.5} step={0.25} value={g} onChange={(e) => setG(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06a · The density moves by drift and spreads by diffusion            */
/* ------------------------------------------------------------------ */

const FP_N = 600;
const fpCache = new Map<number, Float32Array>();
const fpData = (m: FpMode) => { let a = fpCache.get(m); if (!a) { a = fpPaths(FP_N, m, 23); fpCache.set(m, a); } return a; };

export function FlowFig() {
  const T = stoFig.flow;
  const [mode, setMode] = useState<FpMode>(2);
  const [tt, setTt] = useState(0.3);
  const [play, setPlay] = useState(false);
  const clock = useRef(newClock());
  const tRef = useRef(0.3);
  const yMax = useRef(1);
  const { ref, props } = useStoFig((ctx, w, h, t) => {
    const { s, ended } = tick(clock.current, t, 0.5, FWD_T, tRef.current);
    if (clock.current.on || ended) { tRef.current = s; setTt(Math.round(s * 100) / 100); }
    if (ended) setPlay(false);
    const wide = w >= 620, cur = tRef.current, n = Math.round(FWD_T / FWD_DT), j = Math.round(cur / FWD_DT);
    const comps: Comp[] = fpComps(mode, cur), A = fpData(mode), col = column(A, FP_N, n, j);
    const L = wide ? 52 : 40, W0 = wide ? w * 0.7 - L : w - L - 14;
    const top = chart(L, 26, W0, wide ? h * 0.46 : 190, [-3.2, 3.2], [0, 1.4]);
    const bot = chart(L, top.y + top.h + 44, W0, wide ? h - top.h - 112 : 150, [-3.2, 3.2], [-1, 1]);
    axes(ctx, top, { xt: [-3, -2, -1, 0, 1, 2, 3], yt: [0, 0.5, 1], yf: (v) => `${v}`, xf: (v) => `${v}` });
    const hd = histDensity(col, -3.2, 3.2, 40);
    const k = (top.h) / 1.4;
    ctx.save(); ctx.fillStyle = rgba(C.part, 0.32);
    hd.forEach((d, i) => { const x0 = top.X(-3.2 + i * 0.16), x1 = top.X(-3.2 + (i + 1) * 0.16), hh = Math.min(top.h, d * k); ctx.fillRect(x0 + 0.5, top.y + top.h - hh, x1 - x0 - 1, hh); });
    ctx.restore();
    fnLine(ctx, top, (x) => mixPdf(x, comps), INK, 2.2, undefined, 640);
    tag(ctx, `p(x, t)  t = ${fmt(cur, 2)}`, top.x + 6, top.y - 12, INK, 12.5, "left", 800);
    const peak = Math.max(...Array.from({ length: 161 }, (_, i) => mixPdf(-3.2 + i * 0.04, comps)));
    if (peak > 1.4) tag(ctx, `↑ ${T.peak} ${fmt(peak, 1)}`, top.x + top.w - 6, top.y + 12, INK, 11.5, "right", 700);
    // the two terms of ∂p/∂t
    let mx = 0.05;
    for (let i = 0; i <= 160; i++) { const r = fpTerms(-3.2 + i * 0.04, comps); mx = Math.max(mx, Math.abs(mode !== 1 ? r.drift : 0), Math.abs(mode !== 0 ? r.diff : 0)); }
    yMax.current += (mx * 1.15 - yMax.current) * 0.15;
    const Y = yMax.current, B = chart(bot.x, bot.y, bot.w, bot.h, [-3.2, 3.2], [-Y, Y]);
    axes(ctx, B, { xt: [-3, -2, -1, 0, 1, 2, 3], xf: (v) => `${v}`, xl: "x", zero: true });
    tag(ctx, T.rate, B.x + 6, B.y - 12, INK, 12.5, "left", 800);
    if (mode !== 1) { fnFill(ctx, B, (x) => fpTerms(x, comps).drift, rgba(C.drift, 0.16)); fnLine(ctx, B, (x) => fpTerms(x, comps).drift, C.drift, 2, undefined, 640); }
    if (mode !== 0) { fnFill(ctx, B, (x) => fpTerms(x, comps).diff, rgba(C.noise, 0.14)); fnLine(ctx, B, (x) => fpTerms(x, comps).diff, C.noise, 2, undefined, 640); }
    if (mode === 2) fnLine(ctx, B, (x) => { const r = fpTerms(x, comps); return r.drift + r.diff; }, INK, 1.4, [5, 3]);
    const rx = wide ? top.x + top.w + 24 : L, ry = wide ? 50 : B.y + B.h + 36;
    if (mode !== 1) key(ctx, rx, ry, C.drift, T.driftTerm, undefined, 12);
    if (mode !== 0) key(ctx, rx + (wide ? 0 : 0), ry + (mode !== 1 ? 22 : 0), C.noise, T.diffTerm, undefined, 12);
    if (mode === 2) key(ctx, rx, ry + 44, INK, T.sum, [5, 3], 12);
    if (wide) wrap(ctx, T.notes[mode], rx, ry + 82, w - rx - 18, MUTED, 12, 17, 600);
  });
  const toggle = () => {
    const c = clock.current;
    if (play) { c.want = false; setPlay(false); return; }
    c.from = tRef.current >= FWD_T - 0.01 ? 0 : tRef.current; c.want = true; c.on = false;
    setPlay(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={520}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.which}>
        <span>{T.which}</span>
        {T.modes.map((m, i) => <button key={m} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i as FpMode)}>{m}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" className={play ? "on" : ""} onClick={toggle}>{play ? T.pause : T.play}</button></div>
      <label className="ad-ctl" style={{ flex: "1 1 160px" }}>
        <span>t <b>{fmt(tt, 2)}</b></span>
        <input type="range" min={0} max={FWD_T} step={0.01} value={tt} onChange={(e) => { clock.current.want = false; setPlay(false); tRef.current = Number(e.target.value); setTt(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06b · Stationary: the two flows cancel only at one noise level        */
/* ------------------------------------------------------------------ */

export function StatFig() {
  const T = stoFig.stat;
  const [g, setG] = useState(1);
  const { ref, props } = useStoFig((ctx, w, h) => {
    const wide = w >= 620, c = bumps(), st = tempered(g, c), hstep = (STAT_HI - STAT_LO) / STAT_N;
    const L = wide ? 52 : 40, W0 = wide ? w * 0.68 - L : w - L - 14;
    const top = chart(L, 26, W0, wide ? h * 0.44 : 170, [STAT_LO, STAT_HI], [0, 2.2]);
    const bot = chart(L, top.y + top.h + 44, W0, wide ? h - top.h - 112 : 150, [STAT_LO, STAT_HI], [-6.5, 6.5]);
    axes(ctx, top, { xt: [-2, -1, 0, 1, 2], yt: [0, 1, 2], yf: (v) => `${v}`, xf: (v) => `${v}` });
    const ps = (x: number) => { const i = clamp(Math.round((x - STAT_LO) / hstep), 0, STAT_N); return st.ys[i]; };
    fnFill(ctx, top, ps, rgba(C.drift, 0.16));
    fnLine(ctx, top, ps, C.drift, 2.4);
    fnLine(ctx, top, (x) => mixPdf(x, c), INK, 1.6, [5, 4]);
    tag(ctx, T.topHead, top.x + 6, top.y - 12, INK, 12.5, "left", 800);
    const peak = Math.max(...st.ys);
    if (peak > 2.2) tag(ctx, `↑ ${fmt(peak, 1)}`, top.X(1) + 10, top.y + 12, C.drift, 11.5, "left", 700);
    axes(ctx, bot, { xt: [-2, -1, 0, 1, 2], yt: [-6, -3, 0, 3, 6], xf: (v) => `${v}`, yf: (v) => `${v}`, xl: "x", zero: true });
    tag(ctx, T.botHead, bot.x + 6, bot.y - 12, INK, 12.5, "left", 800);
    fnLine(ctx, bot, (x) => flows(x, g, c).drift, C.drift, 2);
    fnLine(ctx, bot, (x) => flows(x, g, c).diff, C.noise, 2);
    fnFill(ctx, bot, (x) => flows(x, g, c).net, "rgba(31,36,48,0.12)");
    fnLine(ctx, bot, (x) => flows(x, g, c).net, INK, 2.2);
    const rx = wide ? top.x + top.w + 24 : L, ry = wide ? 44 : bot.y + bot.h + 34;
    key(ctx, rx, ry, C.drift, T.ps, undefined, 12);
    key(ctx, rx, ry + 22, INK, T.p, [5, 4], 12);
    tag(ctx, `${T.leftShare} ${Math.round(st.left * 1000) / 10}%`, rx, ry + 52, C.left, wide ? 15 : 13, "left", 800);
    const by = wide ? ry + 96 : ry + 78;
    if (wide) {
      key(ctx, rx, by, C.drift, T.fDrift, undefined, 12);
      key(ctx, rx, by + 22, C.noise, T.fDiff, undefined, 12);
      key(ctx, rx, by + 44, INK, T.fNet, undefined, 12);
      wrap(ctx, Math.abs(g - Math.SQRT2) < 0.02 ? T.balanced : g < Math.SQRT2 ? T.sharpen : T.flatten, rx, by + 76, w - rx - 18, MUTED, 12, 17, 600);
    } else {
      tag(ctx, Math.abs(g - Math.SQRT2) < 0.02 ? T.balancedShort : g < Math.SQRT2 ? T.sharpenShort : T.flattenShort, rx, ry + 78, MUTED, 12, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={530}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.g} <b>{fmt(g, 2)}</b></span>
        <input type="range" min={0.8} max={2.6} step={0.02} value={g} onChange={(e) => setG(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg"><button type="button" className={Math.abs(g - Math.SQRT2) < 0.005 ? "on" : ""} onClick={() => setG(Math.SQRT2)}>g = √2</button></div>
    </Figure>
  );
}
