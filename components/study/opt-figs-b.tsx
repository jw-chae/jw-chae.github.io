"use client";

/** Optimization essay figures for 04 (convexity and the linear rate), 05 (condition number) and 06 (SGD). */

import { useRef, useState } from "react";
import { INK, MUTED, SANS, clamp, disc, fmt, grip, plane, rgba, seg, tag, useFig, type Bounds, type Plane } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { optFig } from "./opt-essay-copy";
import {
  BIG, CUPS, MON, N, SD_CUP, SHOT, START, add2, batchGrad, dot2, f, fProd, fProdMin, grad, gradI, norm2, pick, rng, runGD, runSGD, stepsTo,
  sub2, toUnits, unitFit, type Fit, type V2,
} from "./opt-essay-math";
import {
  C, arrowPx, bottom, bowlCol, bowls, cX, cY, chartAxes, contourSegs, curve, decades, drawSegs, ellipseAt, ellipses, heat, mapFrame,
  newClock, pathP, sci, tick, type Box, type Chart,
} from "./opt-figkit";
import { MAP_B, lineMap } from "./opt-figs-a";

const clampP = (p: V2, b: Bounds = MAP_B): V2 => [clamp(p[0], b[0] + 0.01, b[1] - 0.01), clamp(p[1], b[2] + 0.01, b[3] - 0.01)];
const clipRect = (ctx: Ctx, P: Plane) => { ctx.beginPath(); ctx.rect(P.X(P.b[0]), P.Y(P.b[3]), (P.X(P.b[1]) - P.X(P.b[0])), (P.Y(P.b[2]) - P.Y(P.b[3]))); ctx.clip(); };

/* ------------------------------------------------------------------ */
/* the two-layer map (u, v), shared with 08                             */
/* ------------------------------------------------------------------ */

export const PROD_B: Bounds = [-2.3, 2.3, -2.3, 2.3];
export const PROD_LEVELS = Array.from({ length: 13 }, (_, k) => fProdMin + 0.192 * 1.85 ** k);
export function prodMap(ctx: Ctx, P: Plane, relu: boolean, nu: string, nv: string, small: boolean) {
  const fn = (u: number, v: number) => fProd(u, v, relu);
  heat(ctx, P, relu ? "prodR" : "prod", fn, fProdMin, fProdMin + 192);
  ctx.save();
  clipRect(ctx, P);
  drawSegs(ctx, P, contourSegs(relu ? "prodR" : "prod", PROD_B, fn, PROD_LEVELS, 140, 140), () => "rgba(31,36,48,0.18)", 1);
  ctx.restore();
  mapFrame(ctx, P, nu, nv, 1, small);
}

/* ------------------------------------------------------------------ */
/* 04a · Convex: every chord lies above the slice                       */
/* ------------------------------------------------------------------ */

const CH0: Record<number, [V2, V2]> = { 0: [[4.8, 0.0], [-1.2, 2.88]], 1: [[1.4, 1.28], [-1.4, -1.28]] };
export function ChordFig() {
  const T = optFig.chord;
  const [model, setModel] = useState(0);
  const pts = useRef<Record<number, [V2, V2]>>({ 0: [[...CH0[0][0]], [...CH0[0][1]]], 1: [[...CH0[1][0]], [...CH0[1][1]]] });
  const { ref, props } = useFig((ctx, w, h, t, fr) => {
    if (w < 200) return;
    const wide = w >= 620;
    const bnd = model === 0 ? MAP_B : PROD_B;
    const fn = (p: V2) => (model === 0 ? f(MON, p) : fProd(p[0], p[1]));
    const P = wide ? plane(36, 22, w * 0.5 - 46, h - 64, bnd) : plane(34, 18, w - 44, model === 0 ? 170 : 250, bnd);
    if (model === 0) lineMap(ctx, P, MON, "mon", T.bName, T.wName, !wide);
    else { prodMap(ctx, P, false, T.uName, T.vName, !wide); }
    const [A, B] = pts.current[model];
    seg(ctx, P.X(A[0]), P.Y(A[1]), P.X(B[0]), P.Y(B[1]), rgba(C.step, 0.8), 2.2);
    const names = ["A", "B"];
    [A, B].forEach((q, i) => {
      const x = P.X(q[0]), y = P.Y(q[1]);
      disc(ctx, x, y, 6, i === 0 ? INK : C.mom, "#ffffff", 2);
      tag(ctx, names[i], x + 10, y - 12, i === 0 ? INK : C.mom, 13, "left", 800);
      if (i === 1) grip(ctx, x, y, C.mom, t, fr.fresh && !fr.reduce);
      fr.add({ id: names[i], x, y, move: (px, py) => { pts.current[model][i] = clampP([P.U(px), P.V(py)], bnd); } });
    });
    if (fr.fresh) tag(ctx, T.hint, P.X(B[0]) + 12, P.Y(B[1]) + 18, C.mom, 12, "left", 700);

    // the slice from A to B and the chord
    const n = 80, vals = Array.from({ length: n + 1 }, (_, k) => fn(add2(A, sub2(B, A), k / n)));
    const fa = vals[0], fb = vals[n], lo = Math.min(...vals), hi = Math.max(...vals);
    const G: Chart = wide
      ? { x: w * 0.5 + 40, y: 46, w: w * 0.5 - 64, h: h - 150, x0: 0, x1: 1, y0: lo - 0.08 * (hi - lo + 1e-3), y1: hi + 0.12 * (hi - lo + 1e-3) }
      : { x: 46, y: P.Y(P.b[2]) + 56, w: w - 64, h: 170, x0: 0, x1: 1, y0: lo - 0.08 * (hi - lo + 1e-3), y1: hi + 0.12 * (hi - lo + 1e-3) };
    chartAxes(ctx, G, T.tAxis, T.fAxis, [[0, "A"], [0.5, T.mid], [1, "B"]], [], !wide);
    let worst = -Infinity;
    // shade where the slice rises above the chord
    ctx.save();
    ctx.fillStyle = rgba(C.up, 0.2);
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, c0 = fa + (fb - fa) * t0, c1 = fa + (fb - fa) * t1;
      worst = Math.max(worst, vals[k] - c0);
      if (vals[k] > c0 + 1e-9 || vals[k + 1] > c1 + 1e-9) {
        ctx.beginPath();
        ctx.moveTo(cX(G, t0), cY(G, c0)); ctx.lineTo(cX(G, t0), cY(G, Math.max(vals[k], c0)));
        ctx.lineTo(cX(G, t1), cY(G, Math.max(vals[k + 1], c1))); ctx.lineTo(cX(G, t1), cY(G, c1));
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
    curve(ctx, G, vals.map((v, k) => [k / n, v] as [number, number]), INK, 2.6);
    seg(ctx, cX(G, 0), cY(G, fa), cX(G, 1), cY(G, fb), C.step, 2, [6, 4]);
    disc(ctx, cX(G, 0), cY(G, fa), 5, INK, "#ffffff", 1.6);
    disc(ctx, cX(G, 1), cY(G, fb), 5, C.mom, "#ffffff", 1.6);
    const fm = vals[n / 2], cm = (fa + fb) / 2;
    disc(ctx, cX(G, 0.5), cY(G, fm), 4.5, INK, null);
    disc(ctx, cX(G, 0.5), cY(G, cm), 4.5, C.step, null);
    tag(ctx, T.chord, cX(G, 0.75), cY(G, fa + (fb - fa) * 0.75) - 14, C.step, 12, "center", 800);
    const ry = wide ? h - 66 : G.y + G.h + 44, rx = wide ? G.x : 14;
    tag(ctx, `${T.midF} ${fmt(fm, 3)}   ${T.midC} ${fmt(cm, 3)}`, rx, ry, INK, 12.5, "left", 700);
    tag(ctx, worst > 1e-9 ? T.notConvex : T.convex, rx, ry + 24, worst > 1e-9 ? C.up : C.opt, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={model === 0 ? 520 : 600}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.model}>
        <span>{T.model}</span>
        {T.models.map((nm, i) => <button key={nm} type="button" className={model === i ? "on" : ""} onClick={() => setModel(i)}>{nm}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { pts.current[model] = [[...CH0[model][0]], [...CH0[model][1]]]; }}>{T.reset}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04b · The linear rate in two lines: descent lemma + PL               */
/* ------------------------------------------------------------------ */

export function PLFig() {
  const T = optFig.pl;
  const p = useRef<V2>([...START]);
  const hist = useRef<number[]>([f(MON, START) - MON.fOpt]);
  const [steps, setSteps] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, fr) => {
    if (w < 200) return;
    const wide = w >= 620;
    const P = wide ? plane(36, 22, w * 0.52 - 46, h - 64, MAP_B) : plane(34, 18, w - 44, 180, MAP_B);
    lineMap(ctx, P, MON, "mon", T.bName, T.wName, !wide);
    const th = p.current, g = grad(MON, th), gg = dot2(g, g), hgt = f(MON, th) - MON.fOpt;
    // the contour through θ and the place on it where the gradient is smallest: the far end of the valley
    ellipseAt(ctx, P, MON, f(MON, th), rgba(INK, 0.5), 1.6);
    const rS = Math.sqrt((2 * hgt) / MON.mu);
    const ends: V2[] = [add2(MON.opt, MON.vSoft, rS), add2(MON.opt, MON.vSoft, -rS)];
    ctx.save(); clipRect(ctx, P);
    ends.forEach((q) => {
      const gq = grad(MON, q);
      disc(ctx, P.X(q[0]), P.Y(q[1]), 4, C.soft, "#ffffff", 1.4);
      arrowPx(ctx, P.X(q[0]), P.Y(q[1]), P.X(q[0] + gq[0] * 0.16), P.Y(q[1] + gq[1] * 0.16), C.soft, 2);
    });
    ctx.restore();
    const cx = P.X(th[0]), cy = P.Y(th[1]);
    arrowPx(ctx, cx, cy, P.X(th[0] + g[0] * 0.16), P.Y(th[1] + g[1] * 0.16), C.up, 2.6);
    grip(ctx, cx, cy, INK, t, fr.fresh && !fr.reduce);
    disc(ctx, cx, cy, 6, INK, "#ffffff", 2);
    if (fr.fresh) tag(ctx, T.hint, cx - 12, wide ? cy + 24 : cy - 24, INK, 12, "right", 700);
    fr.add({ id: "p", x: cx, y: cy, move: (px, py) => { p.current = clampP([P.U(px), P.V(py)]); hist.current = [f(MON, p.current) - MON.fOpt]; if (steps) setSteps(0); } });

    // three bars, all as a share of the height left
    const bx = wide ? w * 0.52 + 30 : 14, bw = wide ? w * 0.48 - 50 : w - 28;
    let by = wide ? 40 : P.Y(P.b[2]) + 46;
    const bar = (label: string, v: number, color: string, note: string) => {
      tag(ctx, label, bx, by, MUTED, 12, "left", 700);
      const ww = clamp(v / Math.max(hgt, 1e-12), 0, 1) * bw;
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(bx, by + 10, bw, 14); ctx.fillStyle = color; ctx.fillRect(bx, by + 10, Math.max(1.5, ww), 14); ctx.restore();
      const inside = ww > bw - 90;
      if (inside) {
        ctx.save(); ctx.font = `800 11.5px ${SANS}`; ctx.textAlign = "right"; ctx.textBaseline = "middle"; ctx.fillStyle = "#ffffff"; ctx.fillText(note, bx + ww - 6, by + 17); ctx.restore();
      } else tag(ctx, note, bx + Math.max(ww + 6, 4), by + 17, color, 11.5, "left", 800);
      by += wide ? 50 : 44;
    };
    const drop = gg / (2 * MON.L), floor = (MON.mu / MON.L) * hgt;
    bar(T.h, hgt, INK, fmt(hgt, 3));
    bar(T.drop, drop, C.step, `${fmt(drop, 3)} (${(100 * drop / Math.max(hgt, 1e-12)).toFixed(1)}%)`);
    bar(T.floor, floor, C.soft, `${fmt(floor, 3)} (${(100 * MON.mu / MON.L).toFixed(1)}%)`);

    // the history of f − f* against the promised line
    const H = hist.current, K = 40;
    const lo = Math.max(1e-7, Math.min(...H, H[0] * (1 - MON.mu / MON.L) ** K) * 0.5);
    const G: Chart = { x: bx + 36, y: by + 12, w: bw - 40, h: h - by - 52, x0: 0, x1: K, y0: lo, y1: H[0] * 2, logY: true };
    chartAxes(ctx, G, T.kAxis, T.hAxis, [[0, "0"], [20, "20"], [40, "40"]], decades(lo, H[0] * 2, 2), !wide);
    curve(ctx, G, Array.from({ length: K + 1 }, (_, k) => [k, H[0] * (1 - MON.mu / MON.L) ** k] as [number, number]), C.soft, 2, [6, 4]);
    curve(ctx, G, H.map((v, k) => [k, v] as [number, number]), INK, 2.2);
    H.forEach((v, k) => disc(ctx, cX(G, k), cY(G, v), 2.8, INK, null));
    tag(ctx, T.promise, cX(G, K) - 4, cY(G, H[0] * (1 - MON.mu / MON.L) ** K) + 16, C.soft, 11.5, "right", 700);
  });
  const step = () => {
    if (hist.current.length > 40) return;
    p.current = add2(p.current, grad(MON, p.current), -1 / MON.L);
    hist.current = [...hist.current, f(MON, p.current) - MON.fOpt];
    setSteps(hist.current.length - 1);
  };
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={600}>
      <div className="ad-ctl ad-seg"><button type="button" onClick={step}>{T.stepBtn}</button></div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { for (let i = 0; i < 10; i++) step(); }}>{T.tenBtn}</button></div>
      <div className="ad-ctl"><span>{T.count} <b>{steps}</b></span></div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { p.current = [...START]; hist.current = [f(MON, START) - MON.fOpt]; setSteps(0); }}>{T.reset}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05a · Units reshape the valley                                       */
/* ------------------------------------------------------------------ */

const S_LO = Math.log(BIG), S_HI = Math.log(SHOT);
const sOf = (u: number) => Math.exp(S_LO + u * (S_HI - S_LO));
const uOf = (s: number) => (Math.log(s) - S_LO) / (S_HI - S_LO);
/** Bounds around the contour of a fit through p0. */
export function fitBounds(F: Fit, p0: V2, pad = 1.18): Bounds {
  const d = f(F, p0) - F.fOpt, a = F.H[0] / 2, c = F.H[1] / 2, dd = F.H[2] / 2, det = a * dd - c * c;
  const hx = Math.sqrt((d * dd) / det) * pad, hy = Math.sqrt((d * a) / det) * pad;
  return [F.opt[0] - hx, F.opt[0] + hx, F.opt[1] - hy, F.opt[1] + hy];
}
/** A plane fitted around the contour of a fit through p0, same scale on both axes. */
export const fitView = (F: Fit, p0: V2, x: number, y: number, w: number, h: number, pad = 1.18) => plane(x, y, w, h, fitBounds(F, p0, pad));
export const niceStep = (span: number) => { const r = span / 4, e = 10 ** Math.floor(Math.log10(r)), m = r / e; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e; };
const unitName = (s: number, T: { big: string; cup: string; shot: string; ml: string }) => (Math.abs(s - BIG) < 1e-6 ? T.big : Math.abs(s - 1) < 1e-6 ? T.cup : Math.abs(s - SHOT) < 1e-6 ? T.shot : `${Math.round(200 / s)} ${T.ml}`);

export function UnitsFig() {
  const T = optFig.units;
  const [u, setU] = useState(uOf(1));
  const [center, setCenter] = useState(false);
  const cache = useRef<{ key: string; F: Fit; p0: V2; path: V2[]; need: number }>({ key: "", F: MON, p0: START, path: [], need: 0 });
  const s = sOf(u);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 200) return;
    const wide = w >= 620;
    const key = `${u}|${center}`;
    if (cache.current.key !== key) {
      const F = unitFit(s, center), p0 = toUnits(START, s, center), path = runGD(F, p0, 1 / F.L, 2500);
      cache.current = { key, F, p0, path, need: stepsTo(F, path) };
    }
    const { F, p0, path, need } = cache.current;
    const P = wide ? fitView(F, p0, 44, 22, w * 0.58 - 54, h - 66) : fitView(F, p0, 40, 20, w - 50, 220);
    const levels = Array.from({ length: 9 }, (_, k) => F.fOpt + (f(F, p0) - F.fOpt) * 0.42 ** k);
    heat(ctx, P, `u${key}`, (a, b) => f(F, [a, b]), F.fOpt, f(F, p0) * 3);
    ctx.save(); clipRect(ctx, P); ellipses(ctx, P, F, levels, "rgba(31,36,48,0.18)", 1);
    pathP(ctx, P, path.slice(0, 400), C.step, 1.6, path.length > 60 ? 0 : 2.4);
    if (path.length > 400) pathP(ctx, P, path.slice(399), C.step, 1.6);
    ctx.restore();
    const sp = Math.max(niceStep(P.b[1] - P.b[0]), niceStep(P.b[3] - P.b[2]));
    mapFrame(ctx, P, `${T.bName}`, `${T.wName} (g / ${unitName(s, T)})`, sp, !wide);
    bottom(ctx, P.X(F.opt[0]), P.Y(F.opt[1]));
    disc(ctx, P.X(p0[0]), P.Y(p0[1]), 5.5, INK, "#ffffff", 2);
    tag(ctx, T.start, P.X(p0[0]) + 10, P.Y(p0[1]) + 14, INK, 12, "left", 700);

    const rx = wide ? w * 0.58 + 36 : 14;
    let ry = wide ? 44 : P.Y(P.b[2]) + 52;
    tag(ctx, `${T.unit} ${center ? T.centered : ""}${unitName(s, T)}`, rx, ry, MUTED, 12.5, "left", 700);
    ry += wide ? 34 : 28;
    tag(ctx, "κ = L / μ", rx, ry, MUTED, 13, "left", 700);
    tag(ctx, F.kappa >= 100 ? F.kappa.toFixed(0) : F.kappa.toFixed(F.kappa < 10 ? 2 : 1), rx + 78, ry, C.up, wide ? 28 : 22, "left", 800);
    ry += wide ? 32 : 26;
    tag(ctx, `L = ${sci(F.L)}   μ = ${sci(F.mu)}`, rx, ry, INK, 12.5, "left", 700);
    ry += 22;
    tag(ctx, `f* = ${F.fOpt.toFixed(2)}  ${T.same}`, rx, ry, C.opt, 12, "left", 700);
    ry += 24;
    tag(ctx, need >= 0 ? `${T.need} ${need}` : `${T.need} > 2500`, rx, ry, C.step, 13.5, "left", 800);
    // κ against the unit
    const G: Chart = { x: rx + 30, y: ry + 34, w: (wide ? w - rx - 24 : w - 28) - 30, h: wide ? h - ry - 84 : 120, x0: BIG, x1: SHOT, y0: 0.8, y1: 1500, logX: true, logY: true };
    chartAxes(ctx, G, T.sAxis, "κ", [[BIG, T.big], [1, T.cup], [SHOT, T.shot]], [[1, "1"], [10, "10"], [100, "100"], [1000, "1000"]], !wide);
    const kap = (sv: number, cc: boolean) => unitFit(sv, cc).kappa;
    curve(ctx, G, Array.from({ length: 61 }, (_, i) => { const sv = sOf(i / 60); return [sv, kap(sv, false)] as [number, number]; }), INK, 2);
    curve(ctx, G, Array.from({ length: 61 }, (_, i) => { const sv = sOf(i / 60); return [sv, kap(sv, true)] as [number, number]; }), C.soft, 2, [5, 4]);
    disc(ctx, cX(G, s), cY(G, F.kappa), 5.5, center ? C.soft : INK, "#ffffff", 2);
    tag(ctx, T.raw, cX(G, SHOT) - 4, cY(G, kap(SHOT, false)) + 14, INK, 11.5, "right", 700);
    tag(ctx, T.cen, cX(G, 1) + 6, cY(G, kap(1, true)) - 10, C.soft, 11.5, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={600}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.unitCtl} <b>{unitName(s, T)}</b></span>
        <input type="range" min={0} max={1} step={0.005} value={u} onChange={(e) => setU(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg">
        {([[BIG, T.big], [1, T.cup], [SHOT, T.shot]] as [number, string][]).map(([sv, nm]) => <button key={nm} type="button" className={Math.abs(s - sv) < 1e-6 ? "on" : ""} onClick={() => setU(uOf(sv))}>{nm}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" className={center ? "on" : ""} onClick={() => setCenter(!center)}>{T.centerBtn}</button></div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { setCenter(true); setU(uOf(1 / SD_CUP)); }}>{T.stdBtn}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · Each direction shrinks by its own factor |1 − ηλ|              */
/* ------------------------------------------------------------------ */

const MODE_UNITS: [number, boolean][] = [[SHOT, false], [1, false], [BIG, false], [1, true]];
export function ModesFig() {
  const T = optFig.modes;
  const [ui, setUi] = useState(1);
  const [e, setE] = useState(1);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 200) return;
    const wide = w >= 620;
    const F = unitFit(MODE_UNITS[ui][0], MODE_UNITS[ui][1]), kap = F.kappa;
    const fs = (x: number) => Math.abs(1 - x), fm = (x: number) => Math.abs(1 - x / kap);
    const G: Chart = wide
      ? { x: 52, y: 40, w: w * 0.46 - 64, h: h - 116, x0: 0, x1: 2.2, y0: 0, y1: 1.25 }
      : { x: 46, y: 34, w: w - 64, h: 170, x0: 0, x1: 2.2, y0: 0, y1: 1.25 };
    chartAxes(ctx, G, T.etaAxis, T.factor, [[0, "0"], [1, "1/L"], [2, "2/L"]], [[0, "0"], [0.5, "0.5"], [1, "1"]], !wide);
    seg(ctx, G.x, cY(G, 1), G.x + G.w, cY(G, 1), "rgba(224,49,79,0.45)", 1, [4, 3]);
    const xs = Array.from({ length: 111 }, (_, i) => (2.2 * i) / 110);
    curve(ctx, G, xs.map((x) => [x, fs(x)] as [number, number]), C.steep, 2.2);
    curve(ctx, G, xs.map((x) => [x, fm(x)] as [number, number]), C.soft, 2.2);
    curve(ctx, G, xs.map((x) => [x, Math.max(fs(x), fm(x))] as [number, number]), rgba(INK, 0.55), 5);
    const xb = (2 * kap) / (kap + 1), rb = (kap - 1) / (kap + 1);
    disc(ctx, cX(G, xb), cY(G, rb), 4, C.opt, null);
    tag(ctx, `${T.best} ${fmt(rb, 3)}`, cX(G, xb) + 4, cY(G, rb) + 16, C.opt, 11.5, "right", 700);
    tag(ctx, T.steepName, cX(G, 0.2), cY(G, fs(0.2)) - 12, C.steep, 12, "left", 800);
    tag(ctx, T.softName, cX(G, 0.3), cY(G, fm(0.3)) - 12, C.soft, 12, "left", 800);
    const rate = Math.max(fs(e), fm(e));
    seg(ctx, cX(G, e), G.y, cX(G, e), G.y + G.h, "rgba(15,23,42,0.35)", 1.2);
    disc(ctx, cX(G, e), cY(G, fs(e)), 5, C.steep, "#ffffff", 1.6);
    disc(ctx, cX(G, e), cY(G, fm(e)), 5, C.soft, "#ffffff", 1.6);

    // the two components step by step
    const bx = wide ? w * 0.46 + 40 : 14, bw = wide ? w * 0.54 - 60 : w - 28;
    const K = 30, rowH = wide ? (h - 140) / 2 : 70;
    const top0 = wide ? 50 : G.y + G.h + 56;
    const rows: [string, number, string][] = [[T.steepName, 1 - e, C.steep], [T.softName, 1 - e / kap, C.soft]];
    rows.forEach(([nm, r, col], ri) => {
      const y0 = top0 + ri * (rowH + 30), mid = y0 + rowH / 2;
      tag(ctx, `${nm}  ×${fmt(r, 3)} ${T.perStep}`, bx, y0 - 8, col, 12, "left", 800);
      seg(ctx, bx, mid, bx + bw, mid, "rgba(15,23,42,0.25)", 1);
      const bwid = bw / (K + 1);
      for (let k = 0; k <= K; k++) {
        const v = r ** k, hh = clamp(v, -1.6, 1.6) * (rowH / 2 - 4) / 1.0;
        const hc = clamp(hh, -rowH / 2, rowH / 2);
        ctx.save(); ctx.fillStyle = Math.abs(v) > 1 ? rgba(C.up, 0.8) : rgba(col, 0.75); ctx.fillRect(bx + k * bwid + 1, hc >= 0 ? mid - hc : mid, Math.max(1, bwid - 2), Math.abs(hc)); ctx.restore();
      }
      tag(ctx, "k = 0", bx, y0 + rowH + 8, MUTED, 11, "left", 600);
      tag(ctx, `${K}`, bx + bw, y0 + rowH + 8, MUTED, 11, "right", 600);
    });
    const ry = wide ? h - 30 : h - 22;
    const need = rate < 1 ? Math.ceil(Math.log(1e-3) / Math.log(rate)) : Infinity;
    const kapS = `κ = ${kap >= 100 ? kap.toFixed(0) : fmt(kap, kap < 10 ? 2 : 1)}   ${T.rate} ${fmt(rate, 3)}`, needS = `${T.need} ${isFinite(need) ? need : "∞"}`;
    if (wide) tag(ctx, `${kapS}   ${needS}`, G.x - 40, ry, rate >= 1 ? C.up : INK, 12.5, "left", 800);
    else { tag(ctx, kapS, 14, ry - 22, rate >= 1 ? C.up : INK, 12.5, "left", 800); tag(ctx, needS, 14, ry, rate >= 1 ? C.up : INK, 12.5, "left", 800); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.unit}>
        <span>{T.unit}</span>
        {T.units.map((nm, i) => <button key={nm} type="button" className={ui === i ? "on" : ""} onClick={() => setUi(i)}>{nm}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.etaCtl} <b>{fmt(e)} / L</b></span>
        <input type="range" min={0} max={2.2} step={0.01} value={e} onChange={(ev) => setE(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06a · Eight customers, eight gradients                              */
/* ------------------------------------------------------------------ */

const P_BATCH: V2 = [4.0, 1.68];
const combos = (n: number, k: number): number[][] => {
  const out: number[][] = [];
  const rec = (s: number, cur: number[]) => { if (cur.length === k) { out.push(cur); return; } for (let i = s; i < n; i++) rec(i + 1, [...cur, i]); };
  rec(0, []);
  return out;
};
const COMBOS: Record<number, number[][]> = { 1: combos(N, 1), 2: combos(N, 2), 4: combos(N, 4), 8: combos(N, 8) };

export function BatchFig() {
  const T = optFig.batch;
  const p = useRef<V2>([...P_BATCH]);
  const [B, setB] = useState(2);
  const [seed, setSeed] = useState(1);
  const { ref, props } = useFig((ctx, w, h, t, fr) => {
    if (w < 200) return;
    const wide = w >= 620;
    const P = wide ? plane(36, 22, w * 0.6 - 46, h - 64, MAP_B) : plane(34, 18, w - 44, 200, MAP_B);
    lineMap(ctx, P, MON, "mon", T.bName, T.wName, !wide);
    const th = p.current, g = grad(MON, th);
    // arrows are −∇f_i drawn so that the longest one is about 100 px: the directions and the ratios are what matter here
    const eta = (wide ? 105 : 72) / (P.k * Math.max(...Array.from({ length: N }, (_, i) => norm2(gradI(MON, i, th)))));
    const idx = pick(rng(seed * 7919 + B), N, B), gb = batchGrad(MON, idx, th);
    const cx = P.X(th[0]), cy = P.Y(th[1]);
    ctx.save(); clipRect(ctx, P);
    // every batch this size could give: where its arrow would end
    COMBOS[B].forEach((cmb) => { const q = add2(th, batchGrad(MON, cmb, th), -eta); disc(ctx, P.X(q[0]), P.Y(q[1]), 2.2, rgba(C.sgd, 0.35), null); });
    for (let i = 0; i < N; i++) {
      const q = add2(th, gradI(MON, i, th), -eta), on = idx.includes(i);
      arrowPx(ctx, cx, cy, P.X(q[0]), P.Y(q[1]), bowlCol(i, on ? 0.95 : 0.3), on ? 2 : 1.3);
    }
    const qf = add2(th, g, -eta), qb = add2(th, gb, -eta);
    arrowPx(ctx, cx, cy, P.X(qf[0]), P.Y(qf[1]), C.step, 3.4);
    if (B < N) arrowPx(ctx, cx, cy, P.X(qb[0]), P.Y(qb[1]), C.sgd, 3);
    ctx.restore();
    grip(ctx, cx, cy, INK, t, fr.fresh && !fr.reduce);
    disc(ctx, cx, cy, 6, INK, "#ffffff", 2);
    if (fr.fresh) tag(ctx, T.hint, wide ? cx + 14 : cx - 16, cy - 18, INK, 12, wide ? "left" : "right", 700);
    fr.add({ id: "p", x: cx, y: cy, move: (px, py) => { p.current = clampP([P.U(px), P.V(py)]); } });

    // the bowls of this batch
    const DB: Box = wide ? { x: w * 0.6 + 44, y: 44, w: w * 0.4 - 62, h: h * 0.42 } : { x: 36, y: P.Y(P.b[2]) + 50, w: w - 50, h: 120 };
    bowls(ctx, DB, th, { xName: T.cup, yName: T.salt, resid: false, hi: idx, dim: CUPS.map((_, i) => i).filter((i) => !idx.includes(i)), small: !wide });
    const agree = Array.from({ length: N }, (_, i) => dot2(gradI(MON, i, th), g) > 0).filter(Boolean).length;
    let vs = 0;
    COMBOS[B].forEach((cmb) => { const d = sub2(batchGrad(MON, cmb, th), g); vs += dot2(d, d); });
    const spread = Math.sqrt(vs / COMBOS[B].length) / Math.max(norm2(g), 1e-9);
    const rx = wide ? DB.x - 30 : 14;
    let ry = wide ? DB.y + DB.h + 50 : DB.y + DB.h + 46;
    tag(ctx, `${T.agree} ${agree} / ${N}`, rx, ry, INK, 12.5, "left", 800);
    ry += 22;
    tag(ctx, `${T.spread} ${fmt(spread, 2)}`, rx, ry, C.sgd, 12.5, "left", 800);
    ry += 22;
    tag(ctx, `|∇f| ${fmt(norm2(g), 3)}`, rx, ry, C.step, 12.5, "left", 700);
    ry += 26;
    tag(ctx, T.legendFull, rx, ry, C.step, 12, "left", 700);
    if (B < N) tag(ctx, T.legendBatch, rx, ry + 20, C.sgd, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={390} hm={530}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.batch}>
        <span>{T.batch}</span>
        {[1, 2, 4, 8].map((b) => <button key={b} type="button" className={B === b ? "on" : ""} onClick={() => setB(b)}>{b}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => setSeed(seed + 1)}>{T.redraw}</button></div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { p.current = [MON.opt[0] + 0.2, MON.opt[1] - 0.048]; }}>{T.nearBtn}</button></div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { p.current = [...P_BATCH]; }}>{T.farBtn}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06b · The noise floor and the decaying step                          */
/* ------------------------------------------------------------------ */

const SGD_N = 600;
export function FloorFig() {
  const T = optFig.floor;
  const [decay, setDecay] = useState(false);
  const [B, setB] = useState(1);
  const [seed, setSeed] = useState(3);
  const [playing, setPlaying] = useState(false);
  const [k, setK] = useState(SGD_N);
  const clock = useRef(newClock());
  const sNow = useRef(SGD_N);
  const run = useRef<{ key: string; pts: V2[]; gd: V2[] }>({ key: "", pts: [], gd: [] });
  const { ref, props } = useFig((ctx, w, h, t) => {
    if (w < 200) return;
    const wide = w >= 620;
    const key = `${decay}|${B}|${seed}`;
    if (run.current.key !== key) run.current = { key, pts: runSGD(MON, START, 1 / MON.L, decay, B, SGD_N, seed), gd: runGD(MON, START, 1 / MON.L, SGD_N) };
    const { pts, gd } = run.current;
    const { s, ended } = tick(clock.current, t, 60, SGD_N, k);
    sNow.current = s;
    if (ended) { setPlaying(false); setK(SGD_N); }
    const kk = Math.floor(s);
    const P = wide ? plane(36, 22, w * 0.5 - 46, h - 64, MAP_B) : plane(34, 18, w - 44, 190, MAP_B);
    lineMap(ctx, P, MON, "mon", T.bName, T.wName, !wide);
    ctx.save(); clipRect(ctx, P);
    pathP(ctx, P, gd.slice(0, 160), rgba(C.step, 0.45), 1.4);
    const from = Math.max(0, kk - 160);
    for (let i = from + 1; i <= kk; i++) {
      const a = 0.15 + 0.75 * ((i - from) / Math.max(1, kk - from));
      seg(ctx, P.X(pts[i - 1][0]), P.Y(pts[i - 1][1]), P.X(pts[i][0]), P.Y(pts[i][1]), rgba(C.sgd, a), 1.5);
    }
    ctx.restore();
    const c = pts[kk];
    disc(ctx, P.X(c[0]), P.Y(c[1]), 5, C.sgd, "#ffffff", 1.6);

    const G: Chart = wide
      ? { x: w * 0.5 + 50, y: 44, w: w * 0.5 - 72, h: h - 150, x0: 0, x1: SGD_N, y0: 1e-4, y1: 10, logY: true }
      : { x: 50, y: P.Y(P.b[2]) + 52, w: w - 68, h: 190, x0: 0, x1: SGD_N, y0: 1e-4, y1: 10, logY: true };
    chartAxes(ctx, G, T.stepAxis, T.gapAxis, [[0, "0"], [200, "200"], [400, "400"], [600, "600"]], decades(1e-4, 10, 1), !wide);
    curve(ctx, G, gd.map((q, i) => [i, f(MON, q) - MON.fOpt] as [number, number]), rgba(C.step, 0.6), 1.6, [5, 4]);
    const raw = pts.slice(0, kk + 1).map((q, i) => [i, f(MON, q) - MON.fOpt] as [number, number]);
    curve(ctx, G, raw, rgba(C.sgd, 0.3), 1);
    const W = 40, avg: [number, number][] = [];
    for (let i = W; i < raw.length; i += 4) { let a = 0; for (let j = i - W; j < i; j++) a += raw[j][1]; avg.push([i, a / W]); }
    curve(ctx, G, avg, C.sgd, 2.6);
    tag(ctx, T.gdRef, cX(G, 150), cY(G, 3e-4), rgba(C.step, 0.9), 11.5, "left", 700);
    const tail = raw.slice(Math.max(0, raw.length - 100));
    const mean = tail.reduce((a, v) => a + v[1], 0) / Math.max(1, tail.length);
    const ry = wide ? h - 66 : G.y + G.h + 46, rx = wide ? G.x : 14;
    tag(ctx, `${T.step} ${kk}   η = ${decay ? `${fmt(1 / (1 + kk / 40), 2)} / L` : "1 / L"}`, rx, ry, INK, 12.5, "left", 800);
    tag(ctx, `${T.recent} ${sci(mean)}`, rx, ry + 22, C.sgd, 12.5, "left", 800);
  });
  const play = () => {
    const cl = clock.current;
    if (playing) { cl.want = false; setPlaying(false); setK(Math.floor(sNow.current)); return; }
    cl.from = 0; cl.want = true; cl.on = false;
    setK(0);
    setPlaying(true);
  };
  const stop = () => { clock.current.want = false; setPlaying(false); setK(SGD_N); };
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={540}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.sched}>
        <span>{T.sched}</span>
        {T.scheds.map((nm, i) => <button key={nm} type="button" className={(decay ? 1 : 0) === i ? "on" : ""} onClick={() => { stop(); setDecay(i === 1); }}>{nm}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.batch}>
        <span>{T.batch}</span>
        {[1, 2, 8].map((b) => <button key={b} type="button" className={B === b ? "on" : ""} onClick={() => { stop(); setB(b); }}>{b}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" className={playing ? "on" : ""} onClick={play}>{playing ? T.pause : T.play}</button></div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { stop(); setSeed(seed + 1); }}>{T.reseed}</button></div>
    </Figure>
  );
}
