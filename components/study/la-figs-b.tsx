"use client";

/** Linear-algebra essay figures for 04 (two layers fold into one, unless a ReLU sits between) and 05 (rank: what a layer
 *  flattens, in the colour cube and in the plane). */

import { useEffect, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { COL, INK, MUTED, clamp, clipTo, disc, ease, fmt, grip, paper, plane, rgba, seg, tag, text, useFig, type Bounds, type Plane } from "./fig-kit";
import { Figure } from "./fig-frame";
import samples from "./meal-grids.json";
const { rgb32: LA_RGB32 } = samples;
import { useHeadImage } from "./la-draw";
import { laFig } from "./la-essay-copy";
import { I2, cubeSlice, det2, foldAt, fromCols, inv2, lerpM, mm2, mul2, seenAs, type M, type V } from "./la-essay-math";
import {
  EYE_COL, TWIN_COL, arrowPx, blitMap, cam3, catOn, clipPoly, drawCube, gridAfter, liveMap, mapSlot, rgbCss, stageOf, stages, swatchPx, turnHandle, view3,
} from "./la-figkit";
import { CELLS, LAYERS, YCC, YCC_INV, cell, matVec, rankOf, relu, type LayerKey } from "./la-math";
import { vtxt } from "./la-figs-a";

const EYE = cell(LA_RGB32, "eyeL");
const TWIN = cell(LA_RGB32, "twin");
const [ER, EC] = CELLS.eyeL, [TR, TC] = CELLS.twin;
const ALL: V[] = LA_RGB32.flat();

/** Animation clock that restarts whenever `key` changes. */
function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/* ------------------------------------------------------------------ */
/* 04 · W then D in the plane, with and without a ReLU between them     */
/* ------------------------------------------------------------------ */

const FW: M = [[0.6, 0.4], [-0.5, 0.5]];
const FD: M = inv2(FW);
const FB: Bounds = [-0.9, 2.3, -1.15, 1.95];
const FOLD_BOX = [0, 1.6, 0, 1.6];
const QUADS: [V, V, (r: number) => M][] = [
  [[1, 0], [0, 1], () => I2],
  [[0, 1], [-1, 0], (r) => [[1 - r, 0], [0, 1]]],
  [[-1, 0], [0, -1], (r) => [[1 - r, 0], [0, 1 - r]]],
  [[0, -1], [1, 0], (r) => [[1, 0], [0, 1 - r]]],
];

/** The photo after W, the ReLU and D up to stage s: one piece per quadrant of the space between the layers. */
function drawFold(ctx: CanvasRenderingContext2D, P: Plane, img: HTMLImageElement | null, s: number, useRelu: boolean) {
  if (s <= 1) { catOn(ctx, P, img, lerpM(I2, FW, s), FOLD_BOX, 0.95); return; }
  const r = useRelu ? Math.min(clamp(s - 1, 0, 1), 0.955) : 0, Dt = lerpM(I2, FD, clamp(s - 2, 0, 1));
  QUADS.forEach(([ea, eb, Sq]) => {
    const G = mm2(Dt, Sq(r)), a = mul2(G, ea), b = mul2(G, eb), R = 40;
    ctx.save();
    clipPoly(ctx, P, [[0, 0], [R * a[0], R * a[1]], [R * (a[0] + b[0]), R * (a[1] + b[1])], [R * b[0], R * b[1]]]);
    catOn(ctx, P, img, mm2(G, FW), FOLD_BOX, 0.95);
    ctx.restore();
  });
}

export function FoldFig() {
  const T = laFig.fold;
  const img = useHeadImage();
  const [sv, setS] = useState(0);
  const [useRelu, setRelu] = useState(false);
  const play = useRef({ on: false, t0: -1, at: -1 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    let s = sv;
    const A = play.current;
    if (A.on) {
      if (A.t0 < 0) A.t0 = t;
      s = f.reduce ? 3 : clamp((t - A.t0) / 1.25, 0, 3);
      if (s >= 3) { A.on = false; setS(3); } else if (Math.floor(s) !== A.at) { A.at = Math.floor(s); setS(A.at + 0.5); }
    }
    const wide = w >= 620;
    const fh = (w - 16) * 0.97, P = wide ? plane(10, 34, w * 0.6 - 10, h - 44, FB) : plane(8, 34, w - 16, fh, FB);
    stages(ctx, T.stages, s, 16, 18, wide ? 30 : 22, wide ? 13 : 12);
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.5);
    drawFold(ctx, P, img.current, s, useRelu);
    gridAfter(ctx, P, (p) => foldAt(FW, FD, s, useRelu, p), rgba(COL.q, 0.5), 3, 0.5, 1.4);
    ctx.restore();
    const o = foldAt(FW, FD, s, useRelu, [0, 0]);
    disc(ctx, P.X(o[0]), P.Y(o[1]), 3.5, INK);
    if (f.fresh && s < 0.01 && !A.on) tag(ctx, T.hint, P.X(0.8), P.Y(1.75), EYE_COL, 12, "center", 700);

    // readouts
    const rx = wide ? w * 0.6 + 22 : 16, ry = wide ? 70 : 34 + fh + 26;
    const done = s > 2.98, m = mm2(FD, FW);
    text(ctx, T.layerW, rx, ry, MUTED, 12.5, "left", 700);
    text(ctx, `W = [ ${fmt(FW[0][0], 1)}  ${fmt(FW[0][1], 1)} ; ${fmt(FW[1][0], 1)}  ${fmt(FW[1][1], 1)} ]`, rx, ry + 22, INK, 13.5, "left", 700);
    text(ctx, `D = W⁻¹ = [ ${fmt(FD[0][0], 1)}  ${fmt(FD[0][1], 1)} ; ${fmt(FD[1][0], 1)}  ${fmt(FD[1][1], 1)} ]`, rx, ry + 46, INK, 13.5, "left", 700);
    const ly = ry + (wide ? 92 : 80);
    if (!useRelu) {
      text(ctx, `D·W = [ ${fmt(m[0][0], 0)}  ${fmt(m[0][1], 0)} ; ${fmt(m[1][0], 0)}  ${fmt(m[1][1], 0)} ]`, rx, ly, done ? COL.win : MUTED, 14, "left", 800);
      text(ctx, done ? T.back : T.noRelu, rx, ly + 24, done ? COL.win : MUTED, 12.5, "left", 700);
    } else {
      text(ctx, T.reluOn, rx, ly, s > 1.98 ? COL.neg : MUTED, 14, "left", 800);
      text(ctx, s > 1.98 ? T.bent : T.reluWait, rx, ly + 24, s > 1.98 ? COL.neg : MUTED, 12.5, "left", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={520}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.between}>
        <span>{T.between}</span>
        <button type="button" className={!useRelu ? "on" : ""} onClick={() => setRelu(false)}>{T.none}</button>
        <button type="button" className={useRelu ? "on" : ""} onClick={() => setRelu(true)}>ReLU</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.progress} <b>{T.stages[stageOf(sv)]}</b></span>
        <input type="range" min={0} max={3} step={0.01} value={sv} onChange={(e) => { play.current.on = false; setS(Number(e.target.value)); }} />
      </label>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { play.current = { on: true, t0: -1, at: -1 }; setS(0); }}>{T.play}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · the real layers: JPEG's W and D on every cell, ReLU or not      */
/* ------------------------------------------------------------------ */

const throughLayers = (v: V, withRelu: boolean) => matVec(YCC_INV, withRelu ? relu(matVec(YCC, v)) : matVec(YCC, v));

export function ColorFig() {
  const T = laFig.color;
  const [useRelu, setRelu] = useState(false);
  const slots = useRef([mapSlot(), mapSlot(), mapSlot()]);
  const { ref, props } = useFig((ctx, w) => {
    const wide = w >= 620, gap = wide ? 18 : 8;
    const ms = wide ? Math.min((w - 32 - 2 * gap) / 3, 200) : (w - 32 - 2 * gap) / 3, my = 30;
    const out = LA_RGB32.map((row) => row.map((v) => throughLayers(v, useRelu)));
    const diff = LA_RGB32.map((row, r) => row.map((v, c) => Math.abs(out[r][c][0] - v[0]) + Math.abs(out[r][c][1] - v[1]) + Math.abs(out[r][c][2] - v[2])));
    const maps = [
      liveMap(slots.current[0], "orig", 32, 32, (r, c) => LA_RGB32[r][c]),
      liveMap(slots.current[1], `out${useRelu}`, 32, 32, (r, c) => out[r][c]),
      liveMap(slots.current[2], `diff${useRelu}`, 32, 32, (r, c) => { const a = clamp(diff[r][c] / 0.4, 0, 1); return [1 - 0.24 * a, 1 - 0.55 * a, 1 - a]; }),
    ];
    const x0 = wide ? (w - 3 * ms - 2 * gap) / 2 : 16;
    maps.forEach((cv, i) => {
      const xx = x0 + i * (ms + gap);
      text(ctx, (wide ? T.maps : T.mapsShort)[i], xx, my - 12, i === 1 ? INK : MUTED, 12, "left", 800);
      blitMap(ctx, cv, xx, my, ms, ms);
      const k = ms / 32;
      ctx.save(); ctx.strokeStyle = EYE_COL; ctx.lineWidth = 2; ctx.strokeRect(xx + EC * k - 1, my + ER * k - 1, k + 2, k + 2); ctx.restore();
    });
    const changed = diff.flat().filter((d) => d > 1e-6).length;
    tag(ctx, `${T.changed} ${changed.toLocaleString("en-US")} / 1,024`, wide ? x0 + 2 * (ms + gap) : x0, my + ms + 14, changed ? COL.q : MUTED, 12, "left", 700);

    // the eye cell through the two layers
    const y1 = matVec(YCC, EYE), y2 = useRelu ? relu(y1) : y1, y3 = matVec(YCC_INV, y2);
    const py = my + ms + (wide ? 50 : 40);
    const steps: [string, string, V | null][] = [
      [T.path[0], vtxt(EYE), EYE], [T.path[1], vtxt(y1, 4), null], [useRelu ? T.path[2] : T.path[3], vtxt(y2, 4), null], [T.path[4], vtxt(y3, 4), y3],
    ];
    if (wide) {
      const sw = (w - 32) / 4;
      steps.forEach(([name, val, sv], i) => {
        const xx = 16 + i * sw;
        text(ctx, name, xx, py, MUTED, 12, "left", 700);
        if (sv) swatchPx(ctx, sv, xx, py + 12, 26, 26);
        text(ctx, val, xx + (sv ? 34 : 0), py + 25, i === 2 && useRelu ? COL.neg : INK, 13, "left", 800);
        if (i < 3) tag(ctx, "›", xx + sw - 14, py + 25, MUTED, 16, "center", 700);
      });
    } else {
      steps.forEach(([name, val, sv], i) => {
        const yy = py + i * 42;
        text(ctx, name, 16, yy, MUTED, 11.5, "left", 700);
        if (sv) swatchPx(ctx, sv, 16, yy + 9, 18, 18);
        text(ctx, val, sv ? 42 : 16, yy + 18, i === 2 && useRelu ? COL.neg : INK, 12.5, "left", 800);
      });
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={370}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.between}>
        <span>{T.between}</span>
        <button type="button" className={!useRelu ? "on" : ""} onClick={() => setRelu(false)}>{T.none}</button>
        <button type="button" className={useRelu ? "on" : ""} onClick={() => setRelu(true)}>ReLU</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · what a layer flattens: the colour cloud slides through the null space */
/* ------------------------------------------------------------------ */

const LKEYS: LayerKey[] = ["y", "cc", "ycc", "ycc4"];
const Y_ROW = YCC[0];
/** The 깍두기 with every channel lowered by the same 0.1 (0.3 would push its blue below 0). */
const DARK_EYE = EYE.map((v) => v - 0.1);
/** yaw, pitch the cube returns to when the layer changes: the gray line seen long and the planes of equal brightness seen open. */
const LAYER_VIEW = [[-0.3, 0.45], [-0.3, 0.45], [-0.3, 0.45], [-0.3, 0.45]];

export function CollapseFig() {
  const T = laFig.collapse;
  const [li, setLi] = useState(0);
  const [sv, setS] = useState(1);
  const view = useRef(view3(-0.3, 0.45));
  const aim = useRef<number[] | null>(null);
  const slot = useRef(mapSlot());
  const stamp = useStamp();
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.4);
  const seen = useRef(false);
  useEffect(() => { if (inView) seen.current = true; }, [inView]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const key = LKEYS[li], wide = w >= 620, V = view.current;
    // each layer has a view that shows its flattening best; the cube turns there unless the reader is turning it
    if (aim.current) {
      const [ty, tp] = aim.current, k = f.reduce ? 1 : 0.08;
      V.yaw += (ty - V.yaw) * k; V.pitch += (tp - V.pitch) * k;
      if (Math.abs(ty - V.yaw) + Math.abs(tp - V.pitch) < 0.004) aim.current = null;
    }
    const el = seen.current ? stamp(key, t) : 0, s = f.reduce ? sv : Math.min(sv, ease((el - 0.4) / 1.6));
    const bx = 8, by = 8, bw = wide ? w * 0.56 : w - 16, bh = wide ? h - 16 : h * 0.6;
    const C = cam3(view.current, bx + bw / 2, by + bh / 2 + 4, Math.min(bw, bh) / 1.95);
    drawCube(ctx, C, T.ch, { gray: true, black: T.black, white: T.white });
    // the planes that get flattened, and where they go
    const poly = (pts: V[], fill: string) => {
      if (pts.length < 3) return;
      ctx.save(); ctx.beginPath();
      pts.forEach((p, i) => { const q = C(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
    };
    if (key === "y") {
      poly(cubeSlice(Y_ROW, matVec(YCC, EYE)[0]), rgba(EYE_COL, 0.16));
      const a = C([0, 0, 0]), b = C([1, 1, 1]);
      seg(ctx, a[0], a[1], b[0], b[1], rgba(INK, 0.55), 2.4);
    } else if (key === "cc") {
      poly(cubeSlice(Y_ROW, 0.6), rgba(COL.b, 0.14));
    }
    const pos = (v: V) => { const g = seenAs(key, Y_ROW, v); return v.map((x, i) => x + (g[i] - x) * s); };
    ALL.forEach((v) => { const p = C(pos(v)); disc(ctx, p[0], p[1], 2, rgbCss(v, 0.9), "rgba(15,23,42,0.22)", 0.6); });
    const twin = key === "y" ? TWIN : key === "cc" ? DARK_EYE : null;
    [[EYE, EYE_COL], ...(twin ? [[twin, TWIN_COL]] : [])].forEach(([v, col]) => {
      const vv = v as V, a = C(vv), b = C(pos(vv));
      if (s > 0.02) seg(ctx, a[0], a[1], b[0], b[1], rgba(col as string, 0.8), 1.6, [4, 3]);
      disc(ctx, a[0], a[1], 5, rgbCss(vv, 0.5), rgba(col as string, 0.6), 1.4);
      disc(ctx, b[0], b[1], 6.5, rgbCss(vv), col as string, 2.4);
    });
    turnHandle(f, V, bx, by, bw, bh, () => { aim.current = null; });
    if (f.fresh) tag(ctx, T.turn, bx + bw - 6, by + bh - 4, MUTED, 11.5, "right", 600);

    // readouts: what the layer outputs for the 깍두기 and its twin, the picture it leaves, rank and null space
    const L = LAYERS[key], rank = rankOf(L), rx = wide ? bx + bw + 16 : 16, ry = wide ? 30 : by + bh + 24, rw = w - 16 - rx;
    text(ctx, `${T.rank} ${rank}   ·   ${T.nullDim} ${3 - rank}`, rx, ry, INK, 15, "left", 800);
    const eo = matVec(L, EYE);
    text(ctx, `${T.eye} ${vtxt(eo, 4)}`, rx, ry + 26, EYE_COL, 12.5, "left", 700);
    if (twin) text(ctx, `${key === "y" ? T.twinY : T.twinCc} ${vtxt(matVec(L, twin), 4)}`, rx, ry + 48, TWIN_COL, 12.5, "left", 700);
    else text(ctx, key === "ycc4" ? T.sum : T.none, rx, ry + 48, MUTED, 12.5, "left", 700);
    const ms = wide ? Math.min(rw, h - ry - 100) : 110, mx = rx, myy = wide ? ry + 86 : ry + 82;
    const cv = liveMap(slot.current, key, 32, 32, (r, c) => seenAs(key, Y_ROW, LA_RGB32[r][c]));
    text(ctx, T.picture, mx, myy - 10, MUTED, 12, "left", 700);
    blitMap(ctx, cv, mx, myy, ms, ms);
    const k = ms / 32;
    ctx.save(); ctx.strokeStyle = EYE_COL; ctx.lineWidth = 2; ctx.strokeRect(mx + EC * k - 1, myy + ER * k - 1, k + 2, k + 2);
    if (key === "y") { ctx.strokeStyle = TWIN_COL; ctx.strokeRect(mx + TC * k - 1, myy + TR * k - 1, k + 2, k + 2); }
    ctx.restore();
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={600} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.layer}>
        <span>{T.layer}</span>
        {T.layerNames.map((n, i) => <button type="button" key={n} className={li === i ? "on" : ""} onClick={() => { setLi(i); aim.current = LAYER_VIEW[i]; }}>{n}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 180px" }}>
        <span>{T.apply} <b>{Math.round(sv * 100)}%</b></span>
        <input type="range" min={0} max={1} step={0.01} value={sv} onChange={(e) => setS(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · in the plane: put the second column on the first one's line     */
/* ------------------------------------------------------------------ */

const FLB: Bounds = [-2.5, 2.5, -1.8, 1.8];
const FL_C1: V = [1.1, 0.4];
const FL_C2: V = [-0.35, 0.95];

export function FlatFig() {
  const T = laFig.flat;
  const img = useHeadImage();
  const c2 = useRef<V>([...FL_C2]);
  const [sv, setS] = useState(1);
  const [edited, setEdited] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const lh = (w - 16) * 0.72, P = wide ? plane(10, 10, w * 0.64 - 10, h - 20, FLB) : plane(8, 8, w - 16, lh, FLB);
    const c1 = FL_C1, u = c2.current, Mf = fromCols(c1, u), Mt = lerpM(I2, Mf, sv), d = det2(Mf), flat = Math.abs(d) < 1e-9;
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.5);
    // the line of the first column, where everything lands once the second column joins it
    const l = Math.hypot(c1[0], c1[1]);
    seg(ctx, P.X(-4 * c1[0] / l), P.Y(-4 * c1[1] / l), P.X(4 * c1[0] / l), P.Y(4 * c1[1] / l), rgba(COL.win, 0.35), 1.2, [5, 5]);
    catOn(ctx, P, img.current, Mt, [-1, 1, -1, 1], 0.92, 0.07);
    gridAfter(ctx, P, (p) => mul2(Mt, p), rgba(COL.q, 0.32), 4, 0.5);
    // unit square and its area
    const sq = [[0, 0], [1, 0], [1, 1], [0, 1]].map((p) => mul2(Mt, p));
    ctx.save(); ctx.beginPath(); sq.forEach((p, i) => (i ? ctx.lineTo(P.X(p[0]), P.Y(p[1])) : ctx.moveTo(P.X(p[0]), P.Y(p[1])))); ctx.closePath();
    ctx.fillStyle = rgba(COL.q, 0.22); ctx.fill(); ctx.strokeStyle = rgba(COL.q, 0.8); ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
    // the null space: inputs that land on the origin
    if (flat) {
      const lam = (u[0] * c1[0] + u[1] * c1[1]) / (l * l), n = [-lam, 1], nl = Math.hypot(n[0], n[1]);
      for (let k = -12; k <= 12; k++) {
        const p = [(k * 0.25 * n[0]) / nl, (k * 0.25 * n[1]) / nl], q = mul2(Mt, p);
        if (sv > 0.02) disc(ctx, P.X(p[0]), P.Y(p[1]), 2.6, rgba(COL.neg, 0.3));
        disc(ctx, P.X(q[0]), P.Y(q[1]), 3.4, COL.neg, "#ffffff", 1);
      }
    }
    ctx.restore();
    arrowPx(ctx, P.X(0), P.Y(0), P.X(Mt[0][0]), P.Y(Mt[1][0]), COL.win, 3.2, "#ffffff");
    arrowPx(ctx, P.X(0), P.Y(0), P.X(Mt[0][1]), P.Y(Mt[1][1]), COL.neg, 3.2, "#ffffff");
    if (sv > 0.98) {
      const x = P.X(u[0]), y = P.Y(u[1]);
      grip(ctx, x, y, COL.neg, t, f.fresh && !f.reduce);
      if (f.fresh) tag(ctx, T.hint, x - 14, y - 22, COL.neg, 12, "right", 700);
      f.add({ id: "c2", x, y, move: (mx, my) => {
        let v = [clamp(P.U(mx), -2.3, 2.3), clamp(P.V(my), -1.6, 1.6)];
        const cr = (c1[0] * v[1] - c1[1] * v[0]) / (l * Math.hypot(v[0], v[1]) || 1);
        if (Math.abs(cr) < 0.07) { const lam = (v[0] * c1[0] + v[1] * c1[1]) / (l * l); v = [lam * c1[0], lam * c1[1]]; }
        c2.current = v;
        if (!edited) setEdited(true);
      } });
    }
    // readouts
    const rx = wide ? w * 0.64 + 22 : 16, ry = wide ? 52 : lh + 36;
    const rank = flat ? (Math.hypot(u[0], u[1]) < 1e-9 && l < 1e-9 ? 0 : 1) : 2;
    text(ctx, `${T.rank} ${rank}`, rx, ry, flat ? COL.neg : INK, 22, "left", 800);
    text(ctx, `${T.area} ${fmt(Math.abs(d), 2)}`, rx, ry + 34, COL.q, 14, "left", 800);
    text(ctx, flat ? T.flatNow : T.notYet, rx, ry + 60, flat ? COL.neg : MUTED, 12.5, "left", 700);
    if (flat) text(ctx, T.nullLine, rx, ry + 82, COL.neg, 12.5, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={400}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.apply} <b>{Math.round(sv * 100)}%</b></span>
        <input type="range" min={0} max={1} step={0.01} value={sv} onChange={(e) => setS(Number(e.target.value))} />
      </label>
      {edited ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { c2.current = [...FL_C2]; setEdited(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}
