"use client";

/** Optimization essay figures for 01 (the landscape), 02 (what one point knows) and 03 (how far to step). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, plane, rgba, seg, tag, useFig, type Bounds, type Plane } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { optFig } from "./opt-essay-copy";
import { MON, START, P_GRAD, add2, curv, dot2, f, grad, norm2, runGD, stepCurves, stepsTo, type Fit, type V2 } from "./opt-essay-math";
import {
  C, arrowPx, bottom, cX, cY, chartAxes, curve, dKg, dX, dY, decades, ellipseAt, ellipses, heat, kittens, levelsOf, mapFrame,
  newClock, pathP, proj3, sg, sci, surface, surfaceContour, tick, useTurn, wrapTag, type Box, type Chart, type Surf,
} from "./opt-figkit";

export const MAP_B: Bounds = [-0.65, 1.55, -0.22, 0.86];
const LEVELS = levelsOf(MON);
const fMon = (u: number, v: number) => f(MON, [u, v]);
const clampP = (p: V2, b: Bounds = MAP_B): V2 => [clamp(p[0], b[0] + 0.01, b[1] - 0.01), clamp(p[1], b[2] + 0.01, b[3] - 0.01)];

/** The (b, w) map of the kitten loss: wash, contour ellipses, frame and the bottom. */
export function lineMap(ctx: Ctx, P: Plane, F: Fit, key: string, nb: string, nw: string, small: boolean, levels = LEVELS, tickStep = 0.5, bottomLabel?: string) {
  heat(ctx, P, key, (u, v) => f(F, [u, v]), F.fOpt, F.fOpt + 6);
  ctx.save();
  ctx.beginPath();
  ctx.rect(P.X(P.b[0]), P.Y(P.b[3]), (P.X(P.b[1]) - P.X(P.b[0])), (P.Y(P.b[2]) - P.Y(P.b[3])));
  ctx.clip();
  ellipses(ctx, P, F, levels, "rgba(31,36,48,0.17)", 1);
  ctx.restore();
  mapFrame(ctx, P, nb, nw, tickStep, small);
  bottom(ctx, P.X(F.opt[0]), P.Y(F.opt[1]), bottomLabel, small);
}

/* ------------------------------------------------------------------ */
/* 01a · One line is one point on the map                              */
/* ------------------------------------------------------------------ */

export function FitFig() {
  const T = optFig.fit;
  const p = useRef<V2>([...START]);
  const [moved, setMoved] = useState(false);
  const [best, setBest] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, fr) => {
    if (w < 200) return;
    const wide = w >= 620;
    const DB: Box = wide ? { x: 44, y: 58, w: w * 0.36 - 44, h: h - 112 } : { x: 36, y: 50, w: w - 50, h: 150 };
    const P = wide ? plane(w * 0.42 + 6, 30, w * 0.58 - 40, h - 74, MAP_B) : plane(36, DB.y + DB.h + 62, w - 46, h - (DB.y + DB.h + 62) - 40, MAP_B);
    const [b, wv] = p.current, fv = f(MON, p.current);

    // the map
    lineMap(ctx, P, MON, "mon", T.bName, T.wName, !wide, LEVELS, 0.5, best ? T.best : undefined);
    ellipseAt(ctx, P, MON, fv, rgba(C.step, 0.55), 1.4, [5, 4]);
    const mx = P.X(b), my = P.Y(wv);
    grip(ctx, mx, my, INK, t, false);
    disc(ctx, mx, my, 6, INK, "#ffffff", 2);
    tag(ctx, `(${fmt(b)}, ${fmt(wv)})`, mx + 14, my - 14, INK, wide ? 12.5 : 11.5, mx > P.X(1.1) ? "right" : "left", 700);
    fr.add({ id: "p", x: mx, y: my, move: (px, py) => { p.current = clampP([P.U(px), P.V(py)]); if (!moved) setMoved(true); } });

    // the kittens and the line
    kittens(ctx, DB, p.current, { xName: T.age, yName: T.kg, resid: true, small: !wide });
    if (best) seg(ctx, dX(DB, 0), dY(DB, MON.opt[0]), dX(DB, 4.4), dY(DB, MON.opt[0] + MON.opt[1] * 4.4), rgba(C.opt, 0.9), 2, [6, 4]);
    const XA = 0.3, XB = 4.1;
    const ya = b + wv * XA, yb = b + wv * XB;
    const setLine = (na: number, nb: number) => {
      const w2 = (nb - na) / (XB - XA);
      p.current = clampP([na - w2 * XA, w2]);
      if (!moved) setMoved(true);
    };
    const ax = dX(DB, XA), ay = clamp(dY(DB, ya), DB.y - 6, DB.y + DB.h + 6), bx = dX(DB, XB), by = clamp(dY(DB, yb), DB.y - 6, DB.y + DB.h + 6);
    disc(ctx, ax, ay, 5.5, C.step, "#ffffff", 1.8);
    grip(ctx, bx, by, C.step, t, fr.fresh && !fr.reduce);
    disc(ctx, bx, by, 5.5, C.step, "#ffffff", 1.8);
    if (fr.fresh) tag(ctx, T.hint, bx - 16, by - 26, C.step, 12, "right", 700);
    fr.add({ id: "a", x: ax, y: ay, move: (_px, py) => setLine(clamp(dKg(DB, py), -0.4, 2.6), b + wv * XB) });
    fr.add({ id: "b", x: bx, y: by, move: (_px, py) => setLine(b + wv * XA, clamp(dKg(DB, py), -0.4, 2.6)) });

    // readout
    tag(ctx, T.loss, DB.x, wide ? 20 : 16, MUTED, 12.5, "left", 700);
    tag(ctx, fv.toFixed(3), DB.x + (wide ? 124 : 118), wide ? 20 : 16, C.step, wide ? 22 : 18, "left", 800);
    tag(ctx, `${T.minIs} ${MON.fOpt.toFixed(4)}`, DB.x + (wide ? 196 : 182), wide ? 21 : 17, C.opt, wide ? 12 : 11, "left", 700);
    if (wide) tag(ctx, T.pointIs, P.X(P.b[1]), 14, MUTED, 12, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={500}>
      <div className="ad-ctl ad-seg"><button type="button" className={best ? "on" : ""} onClick={() => setBest(!best)}>{T.bestBtn}</button></div>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { p.current = [...START]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b · The same landscape from the side, filled with water            */
/* ------------------------------------------------------------------ */

const SURF_B: Bounds = [-0.65, 1.55, -0.22, 0.98];
const z3 = (fv: number) => 1 - Math.exp(-fv / 2.2);
const SURF: Omit<Surf, "water"> = { key: "mon", b: SURF_B, fn: fMon, z: z3, n: 30, fh: 0.55 };

export function SurfaceFig() {
  const T = optFig.surface;
  const turn = useTurn({ az: -0.5, el: 0.58 });
  const [lvl, setLvl] = useState(0.24);   // slider 0..1 on a log scale of f
  const [top, setTop] = useState(false);
  const blend = useRef(0);
  const water = MON.fOpt * Math.exp(lvl * Math.log(1.6 / MON.fOpt));
  const { ref, props } = useFig((ctx, w, h, _t, fr) => {
    if (w < 200) return;
    const wide = w >= 620;
    // ease toward the view from straight above (b across, w up) when asked
    blend.current += ((top ? 1 : 0) - blend.current) * (fr.reduce ? 1 : 0.1);
    const tb = blend.current, v0 = turn.view.current;
    const az0 = Math.atan2(Math.sin(v0.az), Math.cos(v0.az));
    const view = { az: az0 * (1 - tb), el: v0.el + (Math.PI / 2 - 0.001 - v0.el) * tb };
    const B3: Box = wide ? { x: 10, y: 6, w: w * 0.6 - 10, h: h - 12 } : { x: 4, y: 0, w: w - 8, h: 222 };
    const S: Surf = { ...SURF, water };
    surface(ctx, B3, view, S);
    surfaceContour(ctx, B3, view, S, water, C.soft, 2.6);
    // the bottom on the surface
    const o = proj3(B3, SURF_B, view, MON.opt[0], MON.opt[1], z3(MON.fOpt), 0.5, 0.55);
    const ox = o.X, oy = o.Y;
    disc(ctx, ox, oy, 5, C.opt, "#ffffff", 1.6);
    tag(ctx, T.bottom, ox + 9, oy + 12, C.opt, 12, "left", 700);
    if (wide && tb < 0.02) {
      fr.add({ id: "turn", x: B3.x + B3.w / 2, y: B3.y + B3.h / 2, w: B3.w, hh: B3.h, move: turn.move });
      if (fr.fresh) tag(ctx, T.hint, B3.x + 14, B3.y + 18, MUTED, 12, "left", 600);
    }

    // the same contour seen from above
    const P = wide ? plane(w * 0.62, 70, w * 0.38 - 16, h - 140, MAP_B) : plane(34, B3.y + B3.h + 46, w - 44, h - (B3.y + B3.h + 46) - 44, MAP_B);
    lineMap(ctx, P, MON, "mon", T.bName, T.wName, true);
    ellipseAt(ctx, P, MON, water, C.soft, 2.4);
    tag(ctx, T.above, P.X(P.b[0]), P.Y(P.b[3]) - 34, INK, 12.5, "left", 800);
    tag(ctx, `${T.level} ${water.toFixed(3)}`, wide ? P.X(P.b[0]) : 14, wide ? P.Y(P.b[2]) + 46 : h - 14, C.soft, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={540}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.levelCtl} <b>{water.toFixed(3)}</b></span>
        <input type="range" min={0} max={1} step={0.01} value={lvl} onChange={(e) => setLvl(Number(e.target.value))} />
      </label>
      <label className="ad-ctl" style={{ flex: "1 1 160px" }}>
        <span>{T.turn}</span>
        <input type="range" min={-3.1} max={3.1} step={0.02} defaultValue={-0.5} onChange={(e) => turn.setAz(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg"><button type="button" className={top ? "on" : ""} onClick={() => setTop(!top)}>{T.topBtn}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02a · The slope in every direction, and the one that climbs fastest  */
/* ------------------------------------------------------------------ */

const GSCALE = 0.16;   // map units per unit of gradient, for drawing ∇f
export function CompassFig() {
  const T = optFig.compass;
  const p = useRef<V2>([...P_GRAD]);
  const ang = useRef(Math.PI * 0.15);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, fr) => {
    if (w < 200) return;
    const wide = w >= 620;
    const P = wide ? plane(36, 20, w * 0.6 - 46, h - 60, MAP_B) : plane(34, 18, w - 44, 200, MAP_B);
    const th = p.current, g = grad(MON, th), gn = norm2(g), fv = f(MON, th);
    lineMap(ctx, P, MON, "mon", T.bName, T.wName, !wide);
    ellipseAt(ctx, P, MON, fv, rgba(INK, 0.55), 1.8);
    const cx = P.X(th[0]), cy = P.Y(th[1]);
    // tangent of the contour through θ: perpendicular to ∇f
    if (gn > 1e-6) {
      const tx = -g[1] / gn, ty = g[0] / gn, Lp = 70;
      seg(ctx, cx - tx * Lp, cy + ty * Lp, cx + tx * Lp, cy - ty * Lp, rgba(INK, 0.75), 1.6, [5, 4]);
      const gx = P.X(th[0] + g[0] * GSCALE), gy = P.Y(th[1] + g[1] * GSCALE);
      arrowPx(ctx, cx, cy, gx, gy, C.up, 2.8);
      tag(ctx, T.grad, gx + (g[0] > 0 ? 8 : -8), gy + (g[1] > 0 ? -10 : 12), C.up, 12.5, g[0] > 0 ? "left" : "right", 800);
    }
    // the direction the reader points
    const R = wide ? 64 : 52, a = ang.current, d: V2 = [Math.cos(a), Math.sin(a)];
    const hx = cx + R * d[0], hy = cy - R * d[1];
    arrowPx(ctx, cx, cy, hx, hy, C.step, 3);
    const slope = dot2(g, d);
    disc(ctx, cx, cy, 5.5, INK, "#ffffff", 2);
    grip(ctx, hx, hy, C.step, t, fr.fresh && !fr.reduce);
    if (fr.fresh) tag(ctx, T.hint, wide ? hx + 14 : hx + 10, wide ? hy - 16 : hy + 26, C.step, 12, wide ? "left" : "right", 700);
    fr.add({ id: "d", x: hx, y: hy, move: (px, py) => { ang.current = Math.atan2(-(py - cy), px - cx); if (!moved) setMoved(true); } });
    fr.add({ id: "p", x: cx, y: cy, r: 16, move: (px, py) => { p.current = clampP([P.U(px), P.V(py)]); if (!moved) setMoved(true); } });

    // slope against direction
    const G: Chart = wide
      ? { x: w * 0.6 + 34, y: 52, w: w * 0.4 - 56, h: h - 150, x0: -180, x1: 180, y0: -1.15 * Math.max(gn, 0.05), y1: 1.15 * Math.max(gn, 0.05) }
      : { x: 46, y: P.Y(P.b[2]) + 56, w: w - 66, h: 150, x0: -180, x1: 180, y0: -1.15 * Math.max(gn, 0.05), y1: 1.15 * Math.max(gn, 0.05) };
    const deg = (r: number) => ((((r * 180) / Math.PI + 180) % 360) + 360) % 360 - 180;
    chartAxes(ctx, G, T.angle, T.slope, [[-180, "−180°"], [-90, "−90°"], [0, "0°"], [90, "90°"], [180, "180°"]], [[0, "0"], [gn, fmt(gn)], [-gn, fmt(-gn)]], !wide);
    seg(ctx, G.x, cY(G, 0), G.x + G.w, cY(G, 0), "rgba(15,23,42,0.2)", 1);
    const ga = Math.atan2(g[1], g[0]);
    curve(ctx, G, Array.from({ length: 121 }, (_, k) => { const x = -180 + 3 * k; return [x, gn * Math.cos((x * Math.PI) / 180 - ga)] as [number, number]; }), INK, 2);
    const xg = deg(ga), xd = deg(a);
    seg(ctx, cX(G, xg), G.y, cX(G, xg), G.y + G.h, rgba(C.up, 0.6), 1.2, [4, 3]);
    tag(ctx, T.max, cX(G, xg) + (xg > 100 ? -6 : 6), G.y + G.h - 10, C.up, 11.5, xg > 100 ? "right" : "left", 700);
    disc(ctx, cX(G, xd), cY(G, slope), 6, C.step, "#ffffff", 2);
    const ry = wide ? h - 70 : G.y + G.h + 40;
    const rx = wide ? G.x : 14;
    tag(ctx, `∂f/∂b ${sg(g[0])}   ∂f/∂w ${sg(g[1])}`, rx, ry, INK, 12.5, "left", 700);
    tag(ctx, `|∇f| ${fmt(gn)}`, rx, ry + 22, C.up, 12.5, "left", 700);
    tag(ctx, `${T.along} ${sg(slope)}`, rx + (wide ? 110 : 100), ry + 22, C.step, 12.5, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={480}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { p.current = [...P_GRAD]; ang.current = Math.PI * 0.15; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02b · Taylor along one line: the tangent and the curvature           */
/* ------------------------------------------------------------------ */

export function TaylorFig() {
  const T = optFig.taylor;
  const [dir, setDir] = useState(0);
  const [tt, setTt] = useState(0.3);
  const p = useRef<V2>([...P_GRAD]);
  const { ref, props } = useFig((ctx, w, h, t, fr) => {
    if (w < 200) return;
    const wide = w >= 620;
    const th = p.current, g = grad(MON, th), gn = norm2(g) || 1;
    const d: V2 = dir === 0 ? [-g[0] / gn, -g[1] / gn] : dir === 1 ? MON.vSoft : MON.vSteep;
    const k = curv(MON, d), s = dot2(g, d), f0 = f(MON, th);
    const P = wide ? plane(34, 32, w * 0.36 - 40, h * 0.5, MAP_B) : plane(32, 26, w - 42, 150, MAP_B);
    lineMap(ctx, P, MON, "mon", T.bName, T.wName, true);
    // the line through θ along d
    ctx.save(); ctx.beginPath(); ctx.rect(P.X(P.b[0]), P.Y(P.b[3]), (P.X(P.b[1]) - P.X(P.b[0])), (P.Y(P.b[2]) - P.Y(P.b[3]))); ctx.clip();
    seg(ctx, P.X(th[0] - 3 * d[0]), P.Y(th[1] - 3 * d[1]), P.X(th[0] + 3 * d[0]), P.Y(th[1] + 3 * d[1]), rgba(C.step, 0.7), 1.6);
    ctx.restore();
    const q = add2(th, d, tt);
    disc(ctx, P.X(q[0]), P.Y(q[1]), 4.5, C.step, "#ffffff", 1.4);
    const cx = P.X(th[0]), cy = P.Y(th[1]);
    grip(ctx, cx, cy, INK, t, fr.fresh && !fr.reduce);
    disc(ctx, cx, cy, 5.5, INK, "#ffffff", 2);
    if (fr.fresh) tag(ctx, T.hint, cx - 12, cy - 22, INK, 12, "right", 700);
    fr.add({ id: "p", x: cx, y: cy, move: (px, py) => { p.current = clampP([P.U(px), P.V(py)]); } });

    // the Hessian, under the map
    if (wide) {
      const hx = P.X(P.b[0]), hy = P.Y(P.b[2]) + 44;
      tag(ctx, T.hess, hx, hy, MUTED, 12.5, "left", 700);
      tag(ctx, `[ ${fmt(MON.H[0])}   ${fmt(MON.H[1])} ]`, hx + 6, hy + 24, INK, 13, "left", 700);
      tag(ctx, `[ ${fmt(MON.H[1])}   ${fmt(MON.H[2])} ]`, hx + 6, hy + 44, INK, 13, "left", 700);
      tag(ctx, `${T.eig} L = ${fmt(MON.L)}, μ = ${fmt(MON.mu)}`, hx, hy + 72, INK, 12.5, "left", 700);
      wrapTag(ctx, T.hessNote, hx, hy + 96, P.X(P.b[1]) - hx, MUTED, 12, 17, 600);
    }

    // the slice
    const tm = 0.5;
    const yv = (x: number) => f0 + s * x + 0.5 * k * x * x;
    const ys = [yv(-tm), yv(tm), f0 + s * -tm, f0 + s * tm, yv(0)];
    const lo = Math.min(...ys, 0), hi = Math.max(...ys);
    const G: Chart = wide
      ? { x: w * 0.36 + 44, y: 40, w: w * 0.64 - 66, h: h - 132, x0: -tm, x1: tm, y0: lo - 0.05 * (hi - lo), y1: hi + 0.08 * (hi - lo) }
      : { x: 44, y: P.Y(P.b[2]) + 52, w: w - 62, h: 190, x0: -tm, x1: tm, y0: lo - 0.05 * (hi - lo), y1: hi + 0.08 * (hi - lo) };
    chartAxes(ctx, G, T.tAxis, T.fAxis, [[-0.5, "−0.5"], [-0.25, "−0.25"], [0, "0"], [0.25, "0.25"], [0.5, "0.5"]], [[f0, fmt(f0)]], !wide);
    curve(ctx, G, Array.from({ length: 81 }, (_, i) => { const x = -tm + (2 * tm * i) / 80; return [x, f0 + s * x] as [number, number]; }), rgba(C.step, 0.9), 2, [6, 4]);
    curve(ctx, G, Array.from({ length: 81 }, (_, i) => { const x = -tm + (2 * tm * i) / 80; return [x, yv(x)] as [number, number]; }), INK, 2.6);
    const X = cX(G, tt), ya = cY(G, yv(tt)), yl = cY(G, f0 + s * tt);
    if (Math.abs(ya - yl) > 3) {
      seg(ctx, X, yl, X, ya, rgba(C.up, 0.85), 3);
      tag(ctx, `${T.gap} ${fmt(0.5 * k * tt * tt, 3)}`, X + (tt > 0.2 ? -8 : 8), (ya + yl) / 2, C.up, 12, tt > 0.2 ? "right" : "left", 800);
    }
    disc(ctx, X, ya, 5, INK, "#ffffff", 1.6);
    disc(ctx, X, yl, 4.5, C.step, "#ffffff", 1.4);
    disc(ctx, cX(G, 0), cY(G, f0), 4.5, INK, null);
    const lx = G.x + G.w - 4;
    tag(ctx, T.tangent, lx, G.y + 6, C.step, 12, "right", 700);
    tag(ctx, T.actual, lx, G.y + 26, INK, 12, "right", 700);
    const ry = wide ? h - 50 : G.y + G.h + 46;
    tag(ctx, `${T.slope} ${sg(s)}`, wide ? G.x : 14, ry, C.step, 12.5, "left", 800);
    tag(ctx, `${T.curv} ${fmt(k)}`, (wide ? G.x : 14) + (wide ? 140 : 120), ry, C.up, 12.5, "left", 800);
    if (!wide) tag(ctx, `L = ${fmt(MON.L)}, μ = ${fmt(MON.mu)}`, 14, ry + 22, MUTED, 12, "left", 700);
    else tag(ctx, T.exact, G.x, ry + 22, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={510}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.dir}>
        <span>{T.dir}</span>
        {T.dirs.map((n, i) => <button key={n} type="button" className={dir === i ? "on" : ""} onClick={() => setDir(i)}>{n}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.tCtl} <b>{fmt(tt)}</b></span>
        <input type="range" min={-0.5} max={0.5} step={0.01} value={tt} onChange={(e) => setTt(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03a · The quadratic bound that touches the loss                      */
/* ------------------------------------------------------------------ */

export function BoundFig() {
  const T = optFig.bound;
  const [e, setE] = useState(1);   // η in units of 1/L
  const p = useRef<V2>([...START]);
  const { ref, props } = useFig((ctx, w, h, t, fr) => {
    if (w < 200) return;
    const wide = w >= 620;
    const th = p.current, g = grad(MON, th);
    const P = wide ? plane(30, 30, w * 0.34 - 36, h * 0.52, MAP_B) : plane(30, 22, w - 40, 140, MAP_B);
    lineMap(ctx, P, MON, "mon", T.bName, T.wName, true);
    const eta = e / MON.L, q = add2(th, g, -eta);
    const cx = P.X(th[0]), cy = P.Y(th[1]);
    arrowPx(ctx, cx, cy, P.X(clamp(q[0], P.b[0], P.b[1])), P.Y(clamp(q[1], P.b[2], P.b[3])), C.step, 2.4);
    grip(ctx, cx, cy, INK, t, fr.fresh && !fr.reduce);
    disc(ctx, cx, cy, 5.5, INK, "#ffffff", 2);
    if (fr.fresh) tag(ctx, T.hint, cx - 12, wide ? cy + 24 : cy - 24, INK, 12, "right", 700);
    fr.add({ id: "p", x: cx, y: cy, move: (px, py) => { p.current = clampP([P.U(px), P.V(py)]); } });

    const c0 = stepCurves(MON, th, 0), f0 = c0.fp;
    const emax = 2.3, pts = (k: "actual" | "bound" | "linear") => Array.from({ length: 93 }, (_, i) => { const x = (emax * i) / 92; return [x, stepCurves(MON, th, x / MON.L)[k]] as [number, number]; });
    const lo = Math.min(stepCurves(MON, th, 1 / MON.L).bound, ...pts("actual").map((v) => v[1]));
    const span = f0 - lo || 0.01;
    const G: Chart = wide
      ? { x: w * 0.34 + 50, y: 40, w: w * 0.66 - 72, h: h - 84, x0: 0, x1: emax, y0: lo - 0.15 * span, y1: f0 + 0.5 * span }
      : { x: 46, y: P.Y(P.b[2]) + 54, w: w - 64, h: 200, x0: 0, x1: emax, y0: lo - 0.15 * span, y1: f0 + 0.5 * span };
    chartAxes(ctx, G, T.etaAxis, T.fAxis, [[0, "0"], [1, "1/L"], [2, "2/L"]], [[f0, fmt(f0, 3)]], !wide);
    // the guaranteed region
    ctx.save();
    ctx.fillStyle = rgba(C.up, 0.06);
    ctx.fillRect(G.x, cY(G, f0), cX(G, 2) - G.x, Math.max(0, G.y + G.h - cY(G, f0)));
    ctx.restore();
    seg(ctx, G.x, cY(G, f0), G.x + G.w, cY(G, f0), "rgba(15,23,42,0.35)", 1, [3, 3]);
    tag(ctx, T.start, G.x + 8, cY(G, f0) - 10, MUTED, 11.5, "left", 600);
    curve(ctx, G, pts("linear"), rgba(C.step, 0.45), 1.6, [5, 4]);
    curve(ctx, G, pts("bound"), C.up, 2.4, [7, 4]);
    curve(ctx, G, pts("actual"), INK, 2.6);
    seg(ctx, cX(G, 1), G.y, cX(G, 1), G.y + G.h, "rgba(15,23,42,0.18)", 1);
    seg(ctx, cX(G, 2), G.y, cX(G, 2), G.y + G.h, "rgba(15,23,42,0.18)", 1);
    const cur = stepCurves(MON, th, eta), X = cX(G, e);
    disc(ctx, X, cY(G, cur.bound), 5, C.up, "#ffffff", 1.6);
    disc(ctx, X, cY(G, cur.actual), 5, INK, "#ffffff", 1.6);
    tag(ctx, T.bound, cX(G, 1.55), cY(G, stepCurves(MON, th, 1.55 / MON.L).bound) - 14, C.up, 12, "center", 800);
    tag(ctx, T.actual, cX(G, 0.45), cY(G, stepCurves(MON, th, 0.45 / MON.L).actual) + 16, INK, 12, "left", 800);
    const drop = f0 - cur.bound;
    const ry = wide ? P.Y(P.b[2]) + 52 : G.y + G.h + 44, rx = wide ? P.X(P.b[0]) - 4 : 14;
    tag(ctx, `${T.promise} ${drop >= 0 ? fmt(drop, 3) : T.none}`, rx, ry, C.up, 13, "left", 800);
    tag(ctx, `${T.real} ${fmt(f0 - cur.actual, 3)}`, wide ? rx : rx + 170, wide ? ry + 24 : ry, INK, 13, "left", 800);
    tag(ctx, `L = ${fmt(MON.L)}`, rx, wide ? ry + 52 : ry + 22, MUTED, 12, "left", 700);
    tag(ctx, `${T.curvHere} ${fmt(c0.gHg / c0.gg)}`, wide ? rx : rx + 100, wide ? ry + 72 : ry + 22, MUTED, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={540}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.etaCtl} <b>{fmt(e)} / L</b></span>
        <input type="range" min={0} max={2.3} step={0.05} value={e} onChange={(ev) => setE(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03b · Gradient descent on the map, with the learning rate in 1/L     */
/* ------------------------------------------------------------------ */

const RUN_N = 160;
export function RunFig() {
  const T = optFig.run;
  const [e, setE] = useState(1);
  const [p0, setP0] = useState<V2>([...START]);
  const [playing, setPlaying] = useState(false);
  const [k, setK] = useState(RUN_N);
  const clock = useRef(newClock());
  const pathRef = useRef<{ key: string; pts: V2[] }>({ key: "", pts: [] });
  const sNow = useRef(RUN_N);
  const { ref, props } = useFig((ctx, w, h, t, fr) => {
    if (w < 200) return;
    const wide = w >= 620;
    const key = `${e}|${p0[0]}|${p0[1]}`;
    if (pathRef.current.key !== key) pathRef.current = { key, pts: runGD(MON, p0, e / MON.L, RUN_N) };
    const pts = pathRef.current.pts;
    const { s, ended } = tick(clock.current, t, 14, RUN_N, k);
    sNow.current = s;
    if (ended) { setPlaying(false); setK(RUN_N); }
    const kk = Math.min(pts.length - 1, Math.floor(s));
    const P = wide ? plane(36, 20, w * 0.58 - 46, h - 62, MAP_B) : plane(34, 18, w - 44, 196, MAP_B);
    lineMap(ctx, P, MON, "mon", T.bName, T.wName, !wide);
    ctx.save(); ctx.beginPath(); ctx.rect(P.X(P.b[0]), P.Y(P.b[3]), (P.X(P.b[1]) - P.X(P.b[0])), (P.Y(P.b[2]) - P.Y(P.b[3]))); ctx.clip();
    pathP(ctx, P, pts.slice(0, kk + 1), C.step, 1.8, 2.6);
    ctx.restore();
    const cur = pts[kk];
    if (cur && Math.abs(cur[0]) < 50) { const c = [clamp(cur[0], P.b[0], P.b[1]), clamp(cur[1], P.b[2], P.b[3])]; disc(ctx, P.X(c[0]), P.Y(c[1]), 5, C.step, "#ffffff", 1.6); }
    const sx = P.X(p0[0]), sy = P.Y(p0[1]);
    grip(ctx, sx, sy, INK, t, fr.fresh && !fr.reduce);
    disc(ctx, sx, sy, 6, INK, "#ffffff", 2);
    if (fr.fresh) tag(ctx, T.hint, sx - 12, wide ? sy + 26 : sy - 24, INK, 12, "right", 700);
    fr.add({ id: "s", x: sx, y: sy, move: (px, py) => { clock.current.want = false; setPlaying(false); setP0(clampP([P.U(px), P.V(py)])); setK(RUN_N); } });

    // f − f* over the steps, log scale
    const G: Chart = wide
      ? { x: w * 0.58 + 40, y: 44, w: w * 0.42 - 62, h: h - 150, x0: 0, x1: RUN_N, y0: 1e-6, y1: 10, logY: true }
      : { x: 50, y: P.Y(P.b[2]) + 52, w: w - 68, h: 170, x0: 0, x1: RUN_N, y0: 1e-6, y1: 10, logY: true };
    chartAxes(ctx, G, T.stepAxis, T.gapAxis, [[0, "0"], [50, "50"], [100, "100"], [150, "150"]], decades(1e-6, 10, 2), !wide);
    const vals = pts.map((q, i) => [i, f(MON, q) - MON.fOpt] as [number, number]);
    curve(ctx, G, vals.slice(0, kk + 1), C.step, 2);
    const fk = cur ? f(MON, cur) - MON.fOpt : Infinity;
    const ry = wide ? h - 66 : G.y + G.h + 44, rx = wide ? G.x : 14;
    const blown = !isFinite(fk) || fk > 50;
    tag(ctx, `${T.step} ${kk}   f − f* ${blown ? T.blown : sci(fk)}`, rx, ry, blown ? C.up : INK, 12.5, "left", 800);
    const need = stepsTo(MON, pts);
    tag(ctx, need >= 0 ? `${T.need} ${need}` : e > 2 ? T.diverge : `${T.need} > ${RUN_N}`, rx, ry + 22, need >= 0 ? MUTED : C.up, 12, "left", 700);
    tag(ctx, `|1 − ηL| = ${fmt(Math.abs(1 - e))}   1 − ημ = ${fmt(1 - (e * MON.mu) / MON.L, 3)}`, rx, ry + 44, MUTED, 12, "left", 600);
  });
  const play = () => {
    const c = clock.current;
    if (playing) { c.want = false; setPlaying(false); setK(Math.floor(sNow.current)); return; }
    c.from = 0; c.want = true; c.on = false;
    setK(0);
    setPlaying(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={540}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.etaCtl} <b>{fmt(e)} / L</b></span>
        <input type="range" min={0.1} max={2.2} step={0.05} value={e} onChange={(ev) => { clock.current.want = false; setPlaying(false); setE(Number(ev.target.value)); setK(RUN_N); }} />
      </label>
      <div className="ad-ctl ad-seg"><button type="button" className={playing ? "on" : ""} onClick={play}>{playing ? T.pause : T.play}</button></div>
      <div className="ad-ctl ad-seg">
        {[0.5, 1, 1.9, 2.05].map((v) => <button key={v} type="button" className={Math.abs(e - v) < 1e-6 ? "on" : ""} onClick={() => { clock.current.want = false; setPlaying(false); setE(v); setK(RUN_N); }}>{`${v}/L`}</button>)}
      </div>
    </Figure>
  );
}
