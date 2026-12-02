"use client";

/** Optimization essay figures for 07 (momentum and Adam), 08 (saddles) and 09 (reading a theorem, and the bridge to generalization). */

import { useMemo, useRef, useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, plane, rgba, seg, tag, useFig, type Bounds, type Plane } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { optFig } from "./opt-essay-copy";
import {
  MON, PM, POP_FIT, START, WEEK, YEAR, boundConvex, boundGL, boundStrong, eig2, f, fProd, fProdMin, fPop, gProd, glActual, hProd, makeFit,
  needConvex, needGL, needStrong, norm2, runAdam, runGD, runMom, runProd, sampleKittens, stepsTo, toUnits, unitFit, type V2,
} from "./opt-essay-math";
import {
  C, bottom, cX, cY, chartAxes, curve, decades, ellipses, mapFrame, newClock, p10, pathP, proj3, sci, stretch, surface, tick, useTurn, wrapTag,
  type Box, type Chart, type Surf,
} from "./opt-figkit";
import { MAP_B, lineMap } from "./opt-figs-a";
import { PROD_B, fitBounds, niceStep, prodMap } from "./opt-figs-b";

const clampP = (p: V2, b: Bounds = MAP_B): V2 => [clamp(p[0], b[0] + 0.01, b[1] - 0.01), clamp(p[1], b[2] + 0.01, b[3] - 0.01)];
const clipRect = (ctx: Ctx, P: Plane) => { ctx.beginPath(); ctx.rect(P.X(P.b[0]), P.Y(P.b[3]), (P.X(P.b[1]) - P.X(P.b[0])), (P.Y(P.b[2]) - P.Y(P.b[3]))); ctx.clip(); };
const gapOf = (p: V2) => f(MON, p) - MON.fOpt;

/** A play head over n steps: the current step and a play/pause handler. */
function usePlay(n: number, rate: number) {
  const [playing, setPlaying] = useState(false);
  const [k, setK] = useState(n);
  const clock = useRef(newClock());
  const sNow = useRef(n);
  const step = (t: number) => {
    const { s, ended } = tick(clock.current, t, rate, n, k);
    sNow.current = s;
    if (ended) { setPlaying(false); setK(n); }
    return Math.floor(s);
  };
  const toggle = () => {
    const c = clock.current;
    if (playing) { c.want = false; setPlaying(false); setK(Math.floor(sNow.current)); return; }
    c.from = 0; c.want = true; c.on = false;
    setK(0);
    setPlaying(true);
  };
  const stop = () => { clock.current.want = false; setPlaying(false); setK(n); };
  return { playing, step, toggle, stop };
}

/* ------------------------------------------------------------------ */
/* 07a · Momentum: the heavy ball and Nesterov's look-ahead             */
/* ------------------------------------------------------------------ */

const MOM_N = 150;
const SK = Math.sqrt(MON.kappa);
export const POLYAK = { eta: 4 / (Math.sqrt(MON.L) + Math.sqrt(MON.mu)) ** 2, beta: ((SK - 1) / (SK + 1)) ** 2 };
export function BallFig() {
  const T = optFig.ball;
  const [nest, setNest] = useState(false);
  const [beta, setBeta] = useState(0.8);
  const [eta, setEta] = useState(1 / MON.L);
  const [p0, setP0] = useState<V2>([...START]);
  const pl = usePlay(MOM_N, 12);
  const cache = useRef<{ key: string; gd: V2[]; mo: V2[] }>({ key: "", gd: [], mo: [] });
  const { ref, props } = useFig((ctx, w, h, t, fr) => {
    if (w < 200) return;
    const wide = w >= 620;
    const key = `${nest}|${beta}|${eta}|${p0.join(",")}`;
    if (cache.current.key !== key) cache.current = { key, gd: runGD(MON, p0, 1 / MON.L, 3000), mo: runMom(MON, p0, eta, beta, 3000, nest) };
    const { gd, mo } = cache.current;
    const kk = pl.step(t);
    const P = wide ? plane(36, 22, w * 0.56 - 46, h - 64, MAP_B) : plane(34, 18, w - 44, 196, MAP_B);
    lineMap(ctx, P, MON, "mon", T.bName, T.wName, !wide);
    ctx.save(); clipRect(ctx, P);
    pathP(ctx, P, gd.slice(0, kk + 1), rgba(C.step, 0.55), 1.4, 1.8);
    pathP(ctx, P, mo.slice(0, kk + 1), C.mom, 2, 2.6);
    ctx.restore();
    const sx = P.X(p0[0]), sy = P.Y(p0[1]);
    grip(ctx, sx, sy, INK, t, fr.fresh && !fr.reduce);
    disc(ctx, sx, sy, 6, INK, "#ffffff", 2);
    if (fr.fresh) tag(ctx, T.hint, sx - 12, wide ? sy + 26 : sy - 24, INK, 12, "right", 700);
    fr.add({ id: "s", x: sx, y: sy, move: (px, py) => { pl.stop(); setP0(clampP([P.U(px), P.V(py)])); } });

    const G: Chart = wide
      ? { x: w * 0.56 + 44, y: 44, w: w * 0.44 - 66, h: h - 160, x0: 0, x1: MOM_N, y0: 1e-8, y1: 10, logY: true }
      : { x: 50, y: P.Y(P.b[2]) + 52, w: w - 68, h: 170, x0: 0, x1: MOM_N, y0: 1e-8, y1: 10, logY: true };
    chartAxes(ctx, G, T.stepAxis, T.gapAxis, [[0, "0"], [50, "50"], [100, "100"], [150, "150"]], decades(1e-8, 10, 2), !wide);
    curve(ctx, G, gd.slice(0, kk + 1).map((q, i) => [i, gapOf(q)] as [number, number]), C.step, 1.8);
    curve(ctx, G, mo.slice(0, kk + 1).map((q, i) => [i, gapOf(q)] as [number, number]), C.mom, 2.4);
    const ng = stepsTo(MON, gd), nm = stepsTo(MON, mo);
    const ry = wide ? h - 80 : G.y + G.h + 46, rx = wide ? G.x : 14;
    tag(ctx, `GD (η = 1/L, β = 0)  ${T.need} ${ng}`, rx, ry, C.step, 12.5, "left", 800);
    tag(ctx, `${nest ? "Nesterov" : "heavy ball"} (η = ${fmt(eta * MON.L, 2)}/L, β = ${fmt(beta, 2)})  ${T.need} ${nm >= 0 ? nm : T.never}`, rx, ry + 22, C.mom, 12.5, "left", 800);
    tag(ctx, `${T.theory} ${fmt((SK - 1) / (SK + 1), 3)} vs GD ${fmt(1 - 1 / MON.kappa, 3)}`, rx, ry + 44, MUTED, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={410} hm={570}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.method}>
        <span>{T.method}</span>
        {T.methods.map((nm, i) => <button key={nm} type="button" className={(nest ? 1 : 0) === i ? "on" : ""} onClick={() => { pl.stop(); setNest(i === 1); }}>{nm}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.betaCtl} <b>{fmt(beta)}</b></span>
        <input type="range" min={0} max={0.97} step={0.01} value={beta} onChange={(e) => { pl.stop(); setBeta(Number(e.target.value)); }} />
      </label>
      <div className="ad-ctl ad-seg"><button type="button" className={pl.playing ? "on" : ""} onClick={pl.toggle}>{pl.playing ? T.pause : T.play}</button></div>
      <div className="ad-ctl ad-seg">
        <button type="button" className={Math.abs(eta - POLYAK.eta) < 1e-9 ? "on" : ""} onClick={() => { pl.stop(); setNest(false); setEta(POLYAK.eta); setBeta(Math.round(POLYAK.beta * 100) / 100); }}>{T.polyak}</button>
        <button type="button" className={Math.abs(eta - 1 / MON.L) < 1e-9 ? "on" : ""} onClick={() => { pl.stop(); setEta(1 / MON.L); }}>η = 1/L</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07b · Adam: a step size per coordinate                                */
/* ------------------------------------------------------------------ */

const ADAM_N = 600, ALPHA = 0.03;
const ADAM_UNITS = [WEEK, 1, YEAR];
export function AdamFig() {
  const T = optFig.adam;
  const [ui, setUi] = useState(0);
  const pl = usePlay(ADAM_N, 50);
  const runs = useMemo(() => ADAM_UNITS.map((s) => {
    const F = unitFit(s, false), p0 = toUnits(START, s, false);
    const gd = runGD(F, p0, 1 / F.L, 3000), ad = runAdam(F, p0, ALPHA, 3000);
    return { s, F, p0, gd, ad, ng: stepsTo(F, gd), na: stepsTo(F, ad.path) };
  }), []);
  const { ref, props } = useFig((ctx, w, h, t) => {
    if (w < 200) return;
    const wide = w >= 620;
    const R = runs[ui], F = R.F;
    const kk = pl.step(t);
    const vb = fitBounds(F, R.p0, 1.12);
    const P = wide ? stretch(54, 30, w * 0.5 - 70, h - 82, vb) : stretch(46, 26, w - 60, 200, vb);
    const gap = (q: V2) => f(F, q) - F.fOpt;
    const levels = Array.from({ length: 9 }, (_, k) => F.fOpt + gap(R.p0) * 0.42 ** k);
    ctx.save(); clipRect(ctx, P);
    ellipses(ctx, P, F, levels, "rgba(31,36,48,0.2)", 1);
    pathP(ctx, P, R.gd.slice(0, kk + 1), C.step, 1.6, kk < 80 ? 2 : 0);
    pathP(ctx, P, R.ad.path.slice(0, kk + 1), C.adam, 2, kk < 80 ? 2.4 : 0);
    ctx.restore();
    mapFrame(ctx, P, T.bName, `${T.wName} (kg / ${T.units[ui]})`, niceStep(vb[1] - vb[0]), !wide, niceStep(vb[3] - vb[2]));
    bottom(ctx, P.X(F.opt[0]), P.Y(F.opt[1]));
    disc(ctx, P.X(R.p0[0]), P.Y(R.p0[1]), 5.5, INK, "#ffffff", 2);

    // the step size each coordinate gets
    const bx = wide ? w * 0.5 + 34 : 14, bw = wide ? w * 0.5 - 56 : w - 28;
    let by = wide ? 40 : P.Y(P.b[2]) + 40;
    tag(ctx, `${T.perCoord} (k = ${Math.max(1, kk)})`, bx, by, MUTED, 12.5, "left", 700);
    by += 20;
    const sc = R.ad.scale[Math.max(1, Math.min(kk, R.ad.scale.length - 1))];
    const G0: Chart = { x: bx + 64, y: by, w: bw - 70, h: 1, x0: 1e-4, x1: 10, y0: 0, y1: 1, logX: true };
    const row = (name: string, v: number, color: string, y: number) => {
      tag(ctx, name, bx, y + 6, color, 12, "left", 700);
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(G0.x, y, G0.w, 12); ctx.fillStyle = color; ctx.fillRect(G0.x, y, Math.max(2, cX(G0, clamp(v, 1e-4, 10)) - G0.x), 12); ctx.restore();
      tag(ctx, sci(v), Math.min(G0.x + G0.w - 2, cX(G0, clamp(v, 1e-4, 10)) + 6), y + 6, color, 11.5, cX(G0, clamp(v, 1e-4, 10)) > G0.x + G0.w - 60 ? "right" : "left", 800);
    };
    row("GD b, w", 1 / F.L, C.step, by);
    row("Adam b", sc[0], C.adam, by + 22);
    row("Adam w", sc[1], C.adam, by + 44);
    by += wide ? 84 : 74;
    const G: Chart = wide
      ? { x: bx + 40, y: by + 14, w: bw - 44, h: h - by - 108, x0: 0, x1: ADAM_N, y0: 1e-8, y1: 10, logY: true }
      : { x: 50, y: by + 14, w: w - 68, h: 130, x0: 0, x1: ADAM_N, y0: 1e-8, y1: 10, logY: true };
    chartAxes(ctx, G, T.stepAxis, T.gapAxis, [[0, "0"], [300, "300"], [600, "600"]], decades(1e-8, 10, 2), !wide);
    curve(ctx, G, R.gd.slice(0, kk + 1).map((q, i) => [i, gap(q)] as [number, number]), C.step, 1.8);
    curve(ctx, G, R.ad.path.slice(0, kk + 1).map((q, i) => [i, gap(q)] as [number, number]), C.adam, 2.2);
    const ry = wide ? h - 50 : G.y + G.h + 44, rx = wide ? bx : 14;
    tag(ctx, `κ = ${F.kappa.toFixed(0)}   GD ${T.need} ${R.ng}`, rx, ry, C.step, 12.5, "left", 800);
    tag(ctx, `Adam (α = ${ALPHA}) ${T.need} ${R.na}`, rx, ry + 22, C.adam, 12.5, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.unit}>
        <span>{T.unit}</span>
        {T.units.map((nm, i) => <button key={nm} type="button" className={ui === i ? "on" : ""} onClick={() => { pl.stop(); setUi(i); }}>{nm}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" className={pl.playing ? "on" : ""} onClick={pl.toggle}>{pl.playing ? T.pause : T.play}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08a · The two-layer landscape: a saddle, a valley of minima, a plateau */
/* ------------------------------------------------------------------ */

const zP = (fv: number) => 1 - Math.exp(-fv / 2.2);
function kindOf(u: number, v: number, relu: boolean) {
  const g = gProd(u, v, relu), gn = norm2(g), H = hProd(u, v, relu), e = eig2(H[0], H[1], H[2]);
  if (relu && u < 0) return { gn, l1: 0, l2: 0, kind: 3 };
  if (gn < 0.08 && e.l2 < -0.5) return { gn, l1: e.l1, l2: e.l2, kind: 0 };
  if (gn < 0.08) return { gn, l1: e.l1, l2: e.l2, kind: 1 };
  return { gn, l1: e.l1, l2: e.l2, kind: 2 };
}
export function SaddleFig() {
  const T = optFig.saddle;
  const [relu, setRelu] = useState(false);
  const p = useRef<V2>([0.35, -0.3]);
  const turn = useTurn({ az: 0.75, el: 0.62 });
  const { ref, props } = useFig((ctx, w, h, t, fr) => {
    if (w < 200) return;
    const wide = w >= 620;
    const B3: Box = wide ? { x: w * 0.4, y: 4, w: w * 0.6 - 6, h: h - 10 } : { x: 4, y: 2, w: w - 8, h: 250 };
    const S: Surf = { key: relu ? "pR" : "p", b: PROD_B, fn: (u, v) => fProd(u, v, relu), z: zP, n: 34, flat: relu ? (u) => u < 0 : undefined };
    surface(ctx, B3, turn.view.current, S);
    const [u, v] = p.current, fv = fProd(u, v, relu);
    const q = proj3(B3, PROD_B, turn.view.current, u, v, zP(fv));
    disc(ctx, q.X, q.Y, 6, C.step, "#ffffff", 2);
    const o = proj3(B3, PROD_B, turn.view.current, 0, 0, zP(fProd(0, 0)));
    disc(ctx, o.X, o.Y, 4, C.up, null);
    const eu = proj3(B3, PROD_B, turn.view.current, 0, PROD_B[2], zP(fProd(0, PROD_B[2], relu))), ev = proj3(B3, PROD_B, turn.view.current, PROD_B[1], 0, zP(fProd(PROD_B[1], 0, relu)));
    tag(ctx, "u", eu.X, eu.Y + 14, MUTED, 13, "center", 800);
    tag(ctx, "v", ev.X + 12, ev.Y, MUTED, 13, "left", 800);
    if (wide) fr.add({ id: "turn", x: B3.x + B3.w / 2, y: B3.y + B3.h / 2, w: B3.w, hh: B3.h, move: turn.move });

    const P = wide ? plane(40, 30, w * 0.4 - 50, h - 120, PROD_B) : plane(36, B3.y + B3.h + 16, w - 46, 200, PROD_B);
    prodMap(ctx, P, relu, T.uName, T.vName, !wide);
    // the valley of minima uv = s*
    ctx.save(); clipRect(ctx, P);
    for (const sgn of [1, -1]) {
      if (relu && sgn < 0) continue;
      const pts: V2[] = [];
      for (let i = 0; i <= 60; i++) { const uu = sgn * (0.38 + (0.77 * i) / 60); pts.push([uu, PM.sOpt / uu]); }
      pathP(ctx, P, pts, rgba(C.opt, 0.8), 2.2, 0, [5, 4]);
    }
    if (relu) { ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(P.X(P.b[0]), P.Y(P.b[3]), P.X(0) - P.X(P.b[0]), (P.Y(P.b[2]) - P.Y(P.b[3]))); }
    ctx.restore();
    disc(ctx, P.X(0), P.Y(0), 4, C.up, null);
    const mx = P.X(u), my = P.Y(v);
    grip(ctx, mx, my, C.step, t, fr.fresh && !fr.reduce);
    disc(ctx, mx, my, 6, C.step, "#ffffff", 2);
    if (fr.fresh) tag(ctx, T.hint, mx + 12, my + 20, C.step, 12, "left", 700);
    fr.add({ id: "p", x: mx, y: my, move: (px, py) => {
      let nu = clamp(P.U(px), -1.1, 1.1), nv = clamp(P.V(py), -1.1, 1.1);
      if (Math.hypot(nu, nv) < 0.06) { nu = 0; nv = 0; }
      p.current = [nu, nv];
    } });
    if (relu) tag(ctx, T.plateau, P.X(-0.58), P.Y(0.95), MUTED, 11.5, "center", 700);

    const K = kindOf(u, v, relu);
    const rx = wide ? P.X(P.b[0]) - 4 : 14, ry = wide ? h - 64 : P.Y(P.b[2]) + 44;
    tag(ctx, `f = ${fmt(fv, 3)}   |∇f| = ${fmt(K.gn, 3)}`, rx, ry, INK, 12.5, "left", 800);
    tag(ctx, `${T.eig} ${fmt(K.l1, 2)}, ${fmt(K.l2, 2)}`, rx, ry + 22, MUTED, 12.5, "left", 700);
    tag(ctx, T.kinds[K.kind], rx, ry + 44, K.kind === 0 ? C.up : K.kind === 1 ? C.opt : K.kind === 3 ? MUTED : C.step, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={620}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.model}>
        <span>{T.model}</span>
        {T.models.map((nm, i) => <button key={nm} type="button" className={(relu ? 1 : 0) === i ? "on" : ""} onClick={() => setRelu(i === 1)}>{nm}</button>)}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { p.current = [0, 0]; }}>{T.toSaddle}</button>
        <button type="button" onClick={() => { p.current = [0.6748, 0.6748]; }}>{T.toValley}</button>
        <button type="button" onClick={() => { p.current = [-0.6, 0.5]; }}>{T.toLeft}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 160px" }}>
        <span>{T.turn}</span>
        <input type="range" min={-3.1} max={3.1} step={0.02} defaultValue={0.75} onChange={(e) => turn.setAz(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08b · Lingering at the saddle, and the small kick that frees it      */
/* ------------------------------------------------------------------ */

export const ESC = { eta: 0.02, n: 300, noise: 0.004 };
export function EscapeFig() {
  const T = optFig.escape;
  const [kick, setKick] = useState(false);
  const [p0, setP0] = useState<V2>([0.55, -0.55]);
  const [seed, setSeed] = useState(5);
  const pl = usePlay(ESC.n, 30);
  const cache = useRef<{ key: string; pts: V2[] }>({ key: "", pts: [] });
  const { ref, props } = useFig((ctx, w, h, t, fr) => {
    if (w < 200) return;
    const wide = w >= 620;
    const key = `${kick}|${p0.join(",")}|${seed}`;
    if (cache.current.key !== key) cache.current = { key, pts: runProd(p0, ESC.eta, ESC.n, 0, seed, false, kick ? ESC.noise : 0) };
    const pts = cache.current.pts;
    const kk = Math.min(pts.length - 1, pl.step(t));
    const P = wide ? plane(40, 22, w * 0.46 - 50, h - 64, PROD_B) : plane(36, 18, w - 46, 220, PROD_B);
    prodMap(ctx, P, false, T.uName, T.vName, !wide);
    ctx.save(); clipRect(ctx, P);
    seg(ctx, P.X(-1.2), P.Y(1.2), P.X(1.2), P.Y(-1.2), rgba(C.up, 0.35), 1.4, [4, 4]);
    pathP(ctx, P, pts.slice(0, kk + 1), C.step, 1.8, 1.8);
    ctx.restore();
    disc(ctx, P.X(0), P.Y(0), 4, C.up, null);
    tag(ctx, T.line, P.X(-0.75), P.Y(0.9), rgba(C.up, 0.9), 11.5, "center", 700);
    const c = pts[kk];
    disc(ctx, P.X(c[0]), P.Y(c[1]), 5, C.step, "#ffffff", 1.6);
    const sx = P.X(p0[0]), sy = P.Y(p0[1]);
    grip(ctx, sx, sy, INK, t, fr.fresh && !fr.reduce);
    disc(ctx, sx, sy, 6, INK, "#ffffff", 2);
    if (fr.fresh) tag(ctx, T.hint, sx + (wide ? 12 : 8), sy + 24, INK, 12, wide ? "left" : "right", 700);
    fr.add({ id: "s", x: sx, y: sy, move: (px, py) => {
      let nu = clamp(P.U(px), -1.1, 1.1), nv = clamp(P.V(py), -1.1, 1.1);
      if (Math.abs(nu + nv) < 0.04) { const m = (nu - nv) / 2; nu = m; nv = -m; }   // snap onto the line u = −v
      pl.stop(); setP0([nu, nv]);
    } });

    // f and |∇f|² over the steps
    const g2 = pts.map((q) => { const g = gProd(q[0], q[1]); return g[0] * g[0] + g[1] * g[1]; });
    const bx = wide ? w * 0.46 + 46 : 50, bw = wide ? w * 0.54 - 68 : w - 68;
    const top = wide ? 40 : P.Y(P.b[2]) + 50, gh = wide ? (h - 170) / 2 : 110;
    const G1: Chart = { x: bx, y: top, w: bw, h: gh, x0: 0, x1: ESC.n, y0: 0, y1: 1.5 };
    chartAxes(ctx, G1, "", "f", [], [[0, "0"], [fProd(0, 0), fmt(fProd(0, 0))]], !wide);
    curve(ctx, G1, pts.slice(0, kk + 1).map((q, i) => [i, fProd(q[0], q[1])] as [number, number]), INK, 2);
    const G2: Chart = { x: bx, y: top + gh + 36, w: bw, h: gh, x0: 0, x1: ESC.n, y0: 1e-8, y1: 100, logY: true };
    chartAxes(ctx, G2, T.stepAxis, "|∇f|²", [[0, "0"], [100, "100"], [200, "200"], [300, "300"]], decades(1e-8, 100, 2), !wide);
    curve(ctx, G2, g2.slice(0, kk + 1).map((v, i) => [i, Math.max(v, 1e-12)] as [number, number]), C.up, 1.8);
    let mn = Infinity, at = 0;
    for (let i = 0; i <= kk; i++) if (g2[i] < mn) { mn = g2[i]; at = i; }
    disc(ctx, cX(G2, at), cY(G2, clamp(mn, 1e-8, 100)), 5, C.up, "#ffffff", 1.6);
    const fAt = fProd(pts[at][0], pts[at][1]);
    const ry = wide ? h - 54 : G2.y + G2.h + 44, rx = wide ? bx : 14;
    tag(ctx, `${T.minG} ${sci(mn)} (step ${at})`, rx, ry, C.up, 12.5, "left", 800);
    tag(ctx, `${T.fThere} ${fmt(fAt, 3)}   ${T.bottom} ${fmt(fProdMin, 3)}`, rx, ry + 22, fAt > 0.5 ? C.up : C.opt, 12.5, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={680}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        {T.modes.map((nm, i) => <button key={nm} type="button" className={(kick ? 1 : 0) === i ? "on" : ""} onClick={() => { pl.stop(); setKick(i === 1); }}>{nm}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" className={pl.playing ? "on" : ""} onClick={pl.toggle}>{pl.playing ? T.pause : T.play}</button></div>
      {kick ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { pl.stop(); setSeed(seed + 1); }}>{T.reseed}</button></div> : null}
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { pl.stop(); setP0([0.55, -0.55]); }}>{T.reset}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09a · Three theorems: what each bounds, and how fast                 */
/* ------------------------------------------------------------------ */

const KS = Array.from({ length: 41 }, (_, i) => 10 ** (i / 10));   // 1 .. 10⁴
export function DialFig() {
  const T = optFig.dial;
  const [th, setTh] = useState(0);
  const [le, setLe] = useState(-2);   // log10 of the target
  const gdGap = useMemo(() => { const p = runGD(MON, START, 1 / MON.L, 10000); return KS.map((k) => Math.max(1e-16, gapOf(p[Math.round(k)]))); }, []);
  const glAct = useMemo(() => [1, 3, 10, 30, 100, 300, 1000, 3000].map((n) => [n, glActual(n, 4)] as [number, number]), []);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 200) return;
    const wide = w >= 620;
    const eps = 10 ** le;
    const bound = th === 0 ? boundConvex : th === 1 ? boundStrong : boundGL;
    const y0 = th === 1 ? 1e-12 : 1e-4, y1 = th === 2 ? 30 : 10;
    const G: Chart = wide
      ? { x: 60, y: 40, w: w * 0.55 - 76, h: h - 110, x0: 1, x1: 1e4, y0, y1, logX: true, logY: true }
      : { x: 52, y: 36, w: w - 70, h: 220, x0: 1, x1: 1e4, y0, y1, logX: true, logY: true };
    chartAxes(ctx, G, T.kAxis, T.qAxis[th], decades(1, 1e4), decades(y0, y1, th === 1 ? 3 : 1), !wide);
    // the target line
    const ye = cY(G, clamp(eps, y0, y1));
    seg(ctx, G.x, ye, G.x + G.w, ye, rgba(C.opt, 0.8), 1.4, [5, 4]);
    tag(ctx, `ε = ${p10(le)}`, G.x + G.w - 4, ye - 10, C.opt, 12, "right", 800);
    // the actual run
    if (th < 2) curve(ctx, G, KS.map((k, i) => [k, gdGap[i]] as [number, number]), rgba(C.step, 0.9), 2.2);
    else curve(ctx, G, glAct, rgba(C.sgd, 0.95), 2.2);
    // the bound
    curve(ctx, G, KS.map((k) => [k, bound(k)] as [number, number]), C.up, 2.6, [7, 4]);
    const need = th === 0 ? needConvex(eps) : th === 1 ? needStrong(eps) : needGL(eps);
    if (need <= 1e4 && need >= 1) { const xn = cX(G, need); seg(ctx, xn, ye, xn, G.y + G.h, rgba(C.up, 0.5), 1.2, [3, 3]); disc(ctx, xn, ye, 5, C.up, "#ffffff", 1.6); }
    tag(ctx, T.boundL, cX(G, 3), cY(G, clamp(bound(3), y0, y1)) - 14, C.up, 12, "left", 800);
    tag(ctx, th < 2 ? T.actualGD : T.actualSGD, cX(G, 30), cY(G, clamp(th < 2 ? gdGap[15] : glAct[4][1], y0, y1)) + 16, th < 2 ? C.step : C.sgd, 12, "left", 800);

    // the anatomy
    const ax = wide ? w * 0.55 + 20 : 14, aw = wide ? w * 0.45 - 34 : w - 28;
    let ay = wide ? 44 : G.y + G.h + 50;
    const part = (head: string, body: string, color: string) => {
      tag(ctx, head, ax, ay, color, 12.5, "left", 800);
      ay = wrapTag(ctx, body, ax, ay + 20, aw, INK, wide ? 12.5 : 12, wide ? 18 : 17, 600) + 8;
    };
    part(T.assume, T.assumes[th], MUTED);
    part(T.what, T.whats[th], MUTED);
    part(T.rate, T.rates[th], MUTED);
    const needS = need >= 1e7 ? sci(need) : Math.ceil(need).toLocaleString("en-US");
    part(T.needHead, `${needS} ${T.steps}  ·  ${T.tenX[th]}`, C.up);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={600}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.theorem}>
        <span>{T.theorem}</span>
        {T.theorems.map((nm, i) => <button key={nm} type="button" className={th === i ? "on" : ""} onClick={() => setTh(i)}>{nm}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.epsCtl} <b>{p10(le)}</b></span>
        <input type="range" min={-3} max={-1} step={1} value={le} onChange={(e) => setLe(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09b · The bottom we reach is the bottom of the training data         */
/* ------------------------------------------------------------------ */

const GAP_B: Bounds = [-0.28, 0.48, 0.27, 0.57];
export function GapFig() {
  const T = optFig.gap;
  const [n, setN] = useState(8);
  const [seed, setSeed] = useState(0);
  const hist = useRef<Record<number, V2[]>>({ 8: [], 32: [], 128: [] });
  const fits = useMemo(() => { const S = sampleKittens(n, seed), F = makeFit(S.xs, S.ys); return { S, F, gd: runGD(F, START, 1 / F.L, 400) }; }, [n, seed]);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 200) return;
    const wide = w >= 620;
    const { F, gd } = fits;
    const P = wide ? plane(50, 34, w * 0.6 - 64, h - 80, GAP_B) : plane(44, 30, w - 54, 200, GAP_B);
    ctx.save(); clipRect(ctx, P);
    ctx.fillStyle = "rgba(214,230,247,0.35)"; ctx.fillRect(P.X(P.b[0]), P.Y(P.b[3]), (P.X(P.b[1]) - P.X(P.b[0])), (P.Y(P.b[2]) - P.Y(P.b[3])));
    ellipses(ctx, P, POP_FIT, Array.from({ length: 6 }, (_, k) => POP_FIT.fOpt + 0.0006 * 2 ** k), rgba(C.opt, 0.6), 1.4);
    ellipses(ctx, P, F, Array.from({ length: 6 }, (_, k) => F.fOpt + 0.0006 * 2 ** k), "rgba(31,36,48,0.32)", 1);
    hist.current[n].forEach((q) => disc(ctx, P.X(q[0]), P.Y(q[1]), 2.6, rgba(C.step, 0.35), null));
    pathP(ctx, P, gd, rgba(C.step, 0.5), 1.2);
    ctx.restore();
    mapFrame(ctx, P, T.bName, T.wName, 0.1, !wide);
    const px = P.X(POP_FIT.opt[0]), py = P.Y(POP_FIT.opt[1]), right = F.opt[0] >= POP_FIT.opt[0];
    bottom(ctx, px, py);
    tag(ctx, T.popBottom, px + (right ? -10 : 10), py + 14, C.opt, wide ? 12 : 11.5, right ? "right" : "left", 800);
    const tx = P.X(clamp(F.opt[0], GAP_B[0], GAP_B[1])), ty = P.Y(clamp(F.opt[1], GAP_B[2], GAP_B[3]));
    disc(ctx, tx, ty, 6, C.step, "#ffffff", 2);
    tag(ctx, T.trainBottom, tx + (right ? 10 : -10), ty - 14, C.step, wide ? 12 : 11.5, right ? "left" : "right", 800);

    const rx = wide ? w * 0.6 + 30 : 14;
    let ry = wide ? 48 : P.Y(P.b[2]) + 46;
    const line = (s: string, color: string, size = 12.5) => { ry = wrapTag(ctx, s, rx, ry, wide ? w * 0.4 - 46 : w - 28, color, size, 18, 700) + 6; };
    line(`${T.kittens} ${n}${T.count}`, MUTED);
    line(`${T.trainLoss} ${F.fOpt.toFixed(4)}`, C.step);
    line(`${T.popLoss} ${fPop(F.opt).toFixed(4)}`, INK);
    line(`${T.best} ${POP_FIT.fOpt.toFixed(4)}`, C.opt);
    line(`${T.gap} ${(fPop(F.opt) - POP_FIT.fOpt).toFixed(4)}`, C.up, 13.5);
    ry += 6;
    line(T.note, MUTED, 12);
  });
  const redraw = () => { hist.current[n] = [...hist.current[n], fits.F.opt].slice(-60); setSeed(seed + 1); };
  return (
    <Figure canvasRef={ref} props={props} h={350} hm={480}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.size}>
        <span>{T.size}</span>
        {[8, 32, 128].map((m) => <button key={m} type="button" className={n === m ? "on" : ""} onClick={() => { setN(m); setSeed(m === 8 ? 0 : 1); }}>{m}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={redraw}>{T.redraw}</button></div>
    </Figure>
  );
}

