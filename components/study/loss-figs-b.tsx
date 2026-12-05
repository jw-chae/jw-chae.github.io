"use client";

/** Loss essay figures for 05 (focal loss), 06 (label smoothing), 07 (triplet loss), 08 (summing losses: L1, IoU, GIoU). */

import { useMemo, useRef, useState } from "react";
import {
  COL, INK, MUTED, clamp, clipTo, disc, grip, lerp, paper, plane, rgba, seg, tag, text, textWidth, useFig, vec,
  type Bounds,
} from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { lossFig } from "./loss-essay-copy";
import { axes, boxOn, bx, by, cropPhoto, drawAxes, picAt, pictureOn, plotCurve, sgn, type Pic } from "./loss-figkit";
import {
  GT_BOWL, GT_PLATE, HEAT_N, IMG, OBJECTS, LAMBDA_IOU, LAMBDA_L1, LOSS_ROWS, MARGIN, NAME_LOSS, anchorHeat, boxStats, boxTerms, focal,
  gapStar, hull, shares, shifted, smoothRun, smoothTarget, tripletOf, tripletPoints, type Box, type Moment, type TripletState, type V2,
} from "./loss-math";

const GT = COL.win, OUT = COL.q, BAD = COL.neg, SQ = COL.b, AB = COL.word[1], NAMEC = COL.rnn;
const LOADING = lossFig.loading;
const big = (v: number) => v.toLocaleString("en-US");
const pc1 = (v: number) => (v > 0 && v < 0.01 ? `${(v * 100).toFixed(2)}%` : `${(v * 100).toFixed(1)}%`);

/** A 100% bar split into shares; a label goes inside a share only where it fits (the rows below carry every number). */
function bar100(ctx: Ctx, x: number, y: number, w: number, h: number, shares: number[], colors: string[], names: string[]) {
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.06)";
  ctx.fillRect(x, y, w, h);
  let cx = x;
  shares.forEach((s, i) => {
    const sw = w * s;
    ctx.fillStyle = colors[i];
    ctx.fillRect(cx, y, Math.max(0, sw - 1.5), h);
    const full = `${names[i]} ${pc1(s)}`, short = pc1(s);
    if (textWidth(ctx, full, 12.5, 700) + 14 < sw) text(ctx, full, cx + sw / 2, y + h / 2, "#ffffff", 12.5, "center", 700);
    else if (textWidth(ctx, short, 12, 700) + 10 < sw) text(ctx, short, cx + sw / 2, y + h / 2, "#ffffff", 12, "center", 700);
    cx += sw;
  });
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* 05 · The focal factor on one anchor: drag p_t, raise γ               */
/* ------------------------------------------------------------------ */

const G_PRESETS = [0, 1, 2, 5];
const ratioStr = (r: number) => (r >= 0.995 ? "1" : r > 0.5 ? r.toFixed(2) : `1/${big(Math.round(1 / r))}`);

export function FocalCurveFig() {
  const T = lossFig.fcurve;
  const [gamma, setGamma] = useState(2);
  const pt = useRef(0.99);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, P = pt.current, ce = focal(P, 0), fl = focal(P, gamma), r = (1 - P) ** gamma;
    const A = wide ? axes(56, 34, w * 0.62 - 70, h - 84, [0, 1], [0, 5]) : axes(44, 34, w - 60, 250, [0, 1], [0, 5]);
    ctx.save(); ctx.fillStyle = rgba(SQ, 0.07); ctx.fillRect(A.X(0.9), A.y, A.X(1) - A.X(0.9), A.h); ctx.restore();
    drawAxes(ctx, A, [0, 0.5, 0.9, 1], [0, 1, 2, 3, 4, 5], (u) => String(u), String);
    tag(ctx, T.easy, A.X(0.9) - 6, A.y + A.h * 0.45, SQ, 11.5, "right", 700);
    text(ctx, T.axisY, A.x, A.y - 16, INK, 12.5, "left", 700);
    text(ctx, T.axisX, A.x + A.w, A.y + A.h + 30, MUTED, 11.5, "right", 600);
    plotCurve(ctx, A, (u) => focal(u, 0), INK, 2, undefined, 300, 0.004, 0.9995);
    if (gamma > 0) plotCurve(ctx, A, (u) => focal(u, gamma), OUT, 2.8, undefined, 300, 0.004, 0.9995);
    const lgx = A.X(0.42);
    seg(ctx, lgx, A.y + 16, lgx + 22, A.y + 16, INK, 2.2);
    tag(ctx, T.ce, lgx + 30, A.y + 16, INK, 12, "left", 800);
    if (gamma > 0) { seg(ctx, lgx, A.y + 38, lgx + 22, A.y + 38, OUT, 2.8); tag(ctx, `${T.fl} γ = ${gamma.toFixed(1)}`, lgx + 30, A.y + 38, OUT, 12, "left", 800); }
    const x = A.X(P), yc = A.Y(Math.min(ce, 5)), yf = A.Y(Math.min(fl, 5));
    seg(ctx, x, yc, x, yf, rgba(OUT, 0.7), 2, [3, 3]);
    disc(ctx, x, yc, 5, INK, "#ffffff", 1.5);
    disc(ctx, x, yf, 7, OUT, "#ffffff", 2);
    grip(ctx, x, yf, OUT, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, x - 16, yf - 22, rgba(OUT, 0.95), 12, "right", 600);
    f.add({ id: "pt", x, y: yf, move: (px) => { pt.current = Math.round(clamp(A.U(px), 0.02, 0.995) * 1000) / 1000; } });
    f.add({ id: "pt2", x, y: A.y + A.h - 10, r: 20, move: (px) => { pt.current = Math.round(clamp(A.U(px), 0.02, 0.995) * 1000) / 1000; } });
    // readouts
    const rx = wide ? w * 0.62 + 26 : 16, ry = wide ? 52 : A.y + A.h + 58, lh = wide ? 46 : 0;
    const rows: [string, string, string][] = [
      ["p_t", P.toFixed(3), INK],
      [T.ce, ce < 0.1 ? ce.toFixed(5) : ce.toFixed(3), INK],
      [`${T.fl} (γ = ${gamma.toFixed(1)})`, fl === 0 ? "0" : fl < 0.001 ? fl.toExponential(1).replace("-", "−") : fl.toFixed(4), OUT],
    ];
    if (wide) {
      rows.forEach(([a, b, c], i) => { text(ctx, a, rx, ry + i * lh, MUTED, 12.5, "left", 700); text(ctx, b, w - 22, ry + i * lh, c, 17, "right", 800); });
      text(ctx, T.factor, rx, ry + 3 * lh + 4, MUTED, 12.5, "left", 700);
      text(ctx, `${T.ofCe} ${ratioStr(r)}`, rx, ry + 3 * lh + 34, OUT, 20, "left", 800);
    } else {
      text(ctx, `p_t ${P.toFixed(3)}`, rx, ry, INK, 13, "left", 800);
      text(ctx, `${T.ce} ${rows[1][1]}`, rx, ry + 26, INK, 12.5, "left", 700);
      text(ctx, `${T.fl} ${rows[2][1]}`, w - 16, ry + 26, OUT, 12.5, "right", 700);
      text(ctx, `${T.factor} ${T.ofCe} ${ratioStr(r)}`, rx, ry + 54, OUT, 14, "left", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={460}>
      <div className="ad-ctl ad-seg" role="group" aria-label="γ">
        <span>γ</span>
        {G_PRESETS.map((g) => <button key={g} type="button" className={gamma === g ? "on" : ""} onClick={() => setGamma(g)}>{g}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>γ <b>{gamma.toFixed(1)}</b></span>
        <input type="range" min={0} max={5} step={0.1} value={gamma} onChange={(e) => setGamma(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Where the summed loss sits on the photo, 120,087 anchors        */
/* ------------------------------------------------------------------ */

const MOMENTS: Moment[] = ["init", "mid"];
const GCOL = [OUT, BAD, SQ];

export function HeatFig() {
  const T = lossFig.heat;
  const [mi, setMi] = useState(0);
  const [ri, setRi] = useState(0);
  const row = LOSS_ROWS[ri], m = MOMENTS[mi];
  const heat = useMemo(() => anchorHeat(row, m), [row, m]);
  const S = useMemo(() => shares(row, m), [row, m]);
  const shown = useRef<number[]>([...S.share]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, sh = shown.current;
    S.share.forEach((v, i) => { sh[i] = f.reduce ? v : lerp(sh[i], v, 0.18); });
    const s = wide ? h - 36 : w - 24, L = wide ? picAt(16, 18, s) : picAt(12, 12, s);
    pictureOn(ctx, L, LOADING, 0.35);
    const n = HEAT_N, cs = s / n, avg = S.total / (n * n);
    ctx.save();
    for (let g = 0; g < 3; g++) {
      ctx.fillStyle = GCOL[g];
      const G = heat[g];
      for (let i = 0; i < n * n; i++) {
        const a = Math.min(0.85, (0.42 * G[i]) / avg);
        if (a < 0.01) continue;
        ctx.globalAlpha = a;
        const c = i % n, r = Math.floor(i / n), x0 = Math.round(L.px + c * cs), y0 = Math.round(L.py + r * cs);
        ctx.fillRect(x0, y0, Math.round(L.px + (c + 1) * cs) - x0, Math.round(L.py + (r + 1) * cs) - y0);
      }
    }
    ctx.restore();
    OBJECTS.forEach((o) => boxOn(ctx, L, o, rgba(GT, 0.8), 1.4, [4, 3]));
    // the three groups: count and share of the sum
    const x0 = wide ? L.px + s + 30 : 14, pw = wide ? w - x0 - 22 : w - 28, y0 = wide ? 40 : L.py + s + 30;
    text(ctx, T.head, x0, y0, INK, 13, "left", 800);
    bar100(ctx, x0, y0 + 18, pw, 28, sh, GCOL, T.groups);
    const rh = wide ? 30 : 24, ry = y0 + (wide ? 84 : 70);
    T.groups.forEach((g, k) => {
      const y = ry + k * rh;
      disc(ctx, x0 + 6, y, 5, GCOL[k]);
      text(ctx, `${g}`, x0 + 18, y, S.n[k] === 0 ? MUTED : INK, 12.5, "left", 700);
      text(ctx, S.n[k] === 0 ? T.none : `${big(S.n[k])}${T.count}`, x0 + pw * 0.62, y, MUTED, 12.5, "right", 600);
      const v = S.share[k];
      text(ctx, `${v > 0 && v < 0.01 ? (v * 100).toFixed(2) : (v * 100).toFixed(1)}%`, x0 + pw, y, GCOL[k], 13.5, "right", 800);
    });
    const ay = ry + 3 * rh + (wide ? 22 : 12);
    text(ctx, `${T.ap} ${row.ap.toFixed(1)}`, x0, ay, INK, wide ? 15 : 13, "left", 800);
    text(ctx, T.apNote, x0, ay + 22, MUTED, 11.5, "left", 600);
    if (wide) text(ctx, T.legend, x0, h - 22, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={580}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.moment}>
        <span>{T.moment}</span>
        {T.moments.map((s, i) => <button key={s} type="button" className={mi === i ? "on" : ""} onClick={() => setMi(i)}>{s}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.loss}>
        <span>{T.loss}</span>
        {T.rows.map((s, i) => <button key={s} type="button" className={ri === i ? "on" : ""} onClick={() => setRi(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · The logit gap under cross-entropy and under label smoothing      */
/* ------------------------------------------------------------------ */

const LAST = 300;
const NAMES = lossFig.gap.names;
const CLS = [COL.win, COL.word[1], COL.word[2]];

export function GapFig() {
  const T = lossFig.gap;
  const [eps, setEps] = useState(0);
  const [step, setStep] = useState(LAST);
  const [playing, setPlaying] = useState(false);
  const run = useMemo(() => smoothRun(eps), [eps]);
  const base = useMemo(() => smoothRun(0), []);
  const A0 = useRef({ pos: LAST, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const dt = clamp(t - A0.current.last, 0, 0.1);
    A0.current.last = t;
    if (playing) {
      A0.current.pos = Math.min(LAST, A0.current.pos + dt * (f.reduce ? 3000 : 110));
      const s = Math.round(A0.current.pos);
      if (s !== step) setStep(s);
      if (A0.current.pos >= LAST) setPlaying(false);
    } else A0.current.pos = step;
    const wide = w >= 620, S = run[step], q = smoothTarget(eps), star = gapStar(eps);
    const A = wide ? axes(52, 34, w * 0.6 - 64, h - 82, [0, LAST], [0, 7]) : axes(40, 34, w - 56, 230, [0, LAST], [0, 7]);
    drawAxes(ctx, A, [0, 100, 200, 300], [0, 2, 4, 6], String, String);
    text(ctx, T.gap, A.x, A.y - 16, INK, 12.5, "left", 700);
    text(ctx, T.step, A.x + A.w, A.y + A.h + 30, MUTED, 11.5, "right", 600);
    const poly = (r: typeof run, col: string, lw: number, upto: number) => {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.beginPath();
      for (let k = 0; k <= upto; k++) { const x = A.X(k), y = A.Y(Math.min(r[k].gap, 7)); if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke(); ctx.restore();
    };
    poly(base, eps > 0 ? "rgba(91,100,116,0.45)" : rgba(OUT, 0.9), eps > 0 ? 1.8 : 2.6, eps > 0 ? LAST : step);
    if (eps > 0) poly(run, OUT, 2.6, step);
    if (eps > 0) tag(ctx, T.plain, A.X(250), A.Y(base[250].gap) - 12, MUTED, 11.5, "center", 700);
    if (eps > 0 && star < 7) {
      seg(ctx, A.x, A.Y(star), A.x + A.w, A.Y(star), rgba(GT, 0.9), 1.6, [6, 4]);
      tag(ctx, `${T.stop} ${star.toFixed(2)}`, A.x + A.w - 6, A.Y(star) + 14, GT, 12, "right", 800);
    } else if (eps === 0) tag(ctx, T.noStop, A.x + A.w - 6, A.y + A.h - 16, MUTED, 12, "right", 700);
    const sx = A.X(step), sy = A.Y(Math.min(S.gap, 7));
    seg(ctx, sx, A.y, sx, A.y + A.h, rgba(INK, 0.3), 1, [3, 4]);
    disc(ctx, sx, sy, 6.5, OUT, "#ffffff", 2);
    grip(ctx, sx, sy, OUT, t, f.fresh && !f.reduce && !playing);
    tag(ctx, S.gap.toFixed(2), sx + (step > 240 ? -12 : 12), sy - 14, OUT, 13, step > 240 ? "right" : "left", 800);
    f.add({ id: "scrub", x: A.x + A.w / 2, y: A.y + A.h / 2, w: A.w + 24, hh: A.h + 20, move: (px) => { setPlaying(false); setStep(Math.round(clamp(A.U(px), 0, LAST))); } });
    // the model's shares against the target at this step
    const rx = wide ? w * 0.6 + 26 : 16, rw = wide ? w - rx - 22 : w - 32, ry = wide ? 56 : A.y + A.h + 64, rh = wide ? 46 : 36;
    text(ctx, `${T.step} ${step}`, rx, ry - 22, INK, 13, "left", 800);
    S.p.forEach((v, i) => {
      const y = ry + i * rh, bw = rw - 54 - 70;
      text(ctx, NAMES[i], rx, y + 6, CLS[i], 12.5, "left", 700);
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(rx + 54, y, bw, 13); ctx.fillStyle = rgba(CLS[i], 0.85); ctx.fillRect(rx + 54, y, bw * v, 13); ctx.restore();
      const tx = rx + 54 + bw * q[i];
      seg(ctx, tx, y - 5, tx, y + 18, GT, 2.4);
      text(ctx, `${(v * 100).toFixed(v > 0.99 ? 2 : 1)}%`, rx + rw, y + 6, INK, 12.5, "right", 700);
    });
    const gy = ry + 3 * rh + 4;
    text(ctx, T.targetIs, rx, gy, GT, 12, "left", 700);
    text(ctx, `${T.grad} = ${sgn(S.g0, 4)}`, rx, gy + 26, Math.abs(S.g0) < 5e-5 ? GT : INK, wide ? 14 : 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={500}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (!playing && step >= LAST) { A0.current.pos = 0; setStep(0); } setPlaying((p) => !p); }}>{playing ? T.pause : T.play}</button>
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label="ε">
        <span>ε</span>
        {[0, 0.1, 0.2].map((e) => <button key={e} type="button" className={Math.abs(eps - e) < 1e-9 ? "on" : ""} onClick={() => setEps(e)}>{e}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>ε <b>{eps.toFixed(2)}</b></span>
        <input type="range" min={0} max={0.3} step={0.01} value={eps} onChange={(e) => setEps(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · One triplet in a plane: drag the three crops                     */
/* ------------------------------------------------------------------ */

const TB: Bounds = [-0.95, 1.05, -0.5, 1.0];
const STATES: TripletState[] = ["base", "shift", "double", "far", "point"];
const PCOL = [INK, GT, BAD];
/** Crops of the photo: the 뚝배기 by day, the same 뚝배기 at night, the 깍두기 접시. Drawing constants, not quoted numbers. */
const CROP_BOWL: Box = [6, 57, 152, 198], CROP_PLATE: Box = [132, 25, 221, 116];
const CROPS: Box[] = [CROP_BOWL, CROP_BOWL, CROP_PLATE];

export function TripletFig() {
  const T = lossFig.triplet;
  const pts = useRef<V2[]>(Object.values(tripletPoints("base")).map((v) => [...v] as V2));
  const goal = useRef<V2[] | null>(null);
  const [st, setSt] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    if (goal.current) {
      const G = goal.current;
      pts.current = pts.current.map((p, i) => (f.reduce ? G[i] : [lerp(p[0], G[i][0], 0.16), lerp(p[1], G[i][1], 0.16)] as V2));
      if (pts.current.every((p, i) => Math.hypot(p[0] - G[i][0], p[1] - G[i][1]) < 1e-4)) { pts.current = G.map((v) => [...v] as V2); goal.current = null; }
    }
    const [a, p, n] = pts.current, R = tripletOf(a, p, n);
    const P = wide ? plane(12, 12, w * 0.62 - 12, h - 24, TB) : plane(8, 8, w - 16, 300, TB);
    ctx.save();
    clipTo(ctx, P);
    paper(ctx, P, 0.25);
    // the margin boundary around the anchor
    ctx.strokeStyle = rgba(BAD, 0.6); ctx.lineWidth = 1.5; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(P.X(a[0]), P.Y(a[1]), Math.max(0, Math.sqrt(R.dap + MARGIN) * P.k), 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    seg(ctx, P.X(a[0]), P.Y(a[1]), P.X(p[0]), P.Y(p[1]), rgba(GT, 0.85), 3, undefined, "round");
    seg(ctx, P.X(a[0]), P.Y(a[1]), P.X(n[0]), P.Y(n[1]), rgba(BAD, 0.75), 2, [5, 4], "round");
    // where one step moves each point: against its gradient
    const k = 0.25;
    [[a, R.ga], [p, R.gp], [n, R.gn]].forEach(([v, g]) => {
      const gg = g as V2, vv = v as V2;
      if (Math.hypot(gg[0], gg[1]) > 1e-6) vec(ctx, P, vv, [vv[0] - k * gg[0], vv[1] - k * gg[1]], OUT, 2.6);
    });
    ctx.restore();
    tag(ctx, T.margin, P.X(a[0]), P.Y(a[1] + Math.sqrt(R.dap + MARGIN)) - 10, rgba(BAD, 0.85), 11.5, "center", 700);
    const th = wide ? 40 : 32;
    pts.current.forEach((v, i) => {
      const x = P.X(v[0]), y = P.Y(v[1]), left = i === 0;
      const ox = i === 0 ? x - th - 14 : x + 14, oy = i === 1 ? y + 8 : y - th - 10;
      cropPhoto(ctx, CROPS[i], ox, oy, th, th, PCOL[i], i === 1);
      disc(ctx, x, y, 7, PCOL[i], "#ffffff", 2);
      grip(ctx, x, y, PCOL[i], t, f.fresh && !f.reduce && i === 2);
      const nm = wide ? T.names[i] : T.namesShort[i], nw = textWidth(ctx, nm, 12, 800);
      if (left) tag(ctx, nm, Math.max(4, x + 8 - nw), y + 20, PCOL[i], 12, "left", 800);
      else tag(ctx, nm, Math.min(x + 12, w - 6 - nw), i === 1 ? y + th + 22 : y + 16, PCOL[i], 12, "left", 800);
      f.add({ id: `t${i}`, x, y, r: 18, move: (px, py) => {
        goal.current = null;
        if (st !== -1) setSt(-1);
        pts.current[i] = [Math.round(clamp(P.U(px), TB[0] + 0.05, TB[1] - 0.05) * 100) / 100, Math.round(clamp(P.V(py), TB[2] + 0.05, TB[3] - 0.05) * 100) / 100];
      } });
    });
    if (f.fresh) tag(ctx, T.hint, P.X(n[0]) + 12, P.Y(n[1]) + 34, rgba(BAD, 0.95), 12, "left", 600);
    // readouts
    const rx = wide ? w * 0.62 + 26 : 16, ry = wide ? 44 : P.Y(TB[2]) + 30;
    const on = R.loss > 0;
    if (wide) {
      text(ctx, T.tri, rx, ry, INK, 12.5, "left", 700);
      text(ctx, R.loss.toFixed(3), w - 22, ry, on ? OUT : GT, 22, "right", 800);
      text(ctx, T.pull, rx, ry + 40, MUTED, 12.5, "left", 700);
      text(ctx, R.pull.toFixed(3), w - 22, ry + 40, MUTED, 17, "right", 800);
      text(ctx, `|a − p|² ${R.dap.toFixed(3)}`, rx, ry + 92, GT, 13, "left", 700);
      text(ctx, `|a − n|² ${R.dan.toFixed(3)}`, rx, ry + 118, BAD, 13, "left", 700);
      text(ctx, `margin α ${MARGIN}`, rx, ry + 144, MUTED, 13, "left", 700);
      text(ctx, T.rule, rx, ry + 182, MUTED, 11.5, "left", 600);
      if (!on) tag(ctx, T.zero, rx, ry + 214, GT, 13, "left", 800);
    } else {
      text(ctx, `${T.tri} ${R.loss.toFixed(3)}`, rx, ry, on ? OUT : GT, 15, "left", 800);
      text(ctx, `${T.pull} ${R.pull.toFixed(3)}`, w - 16, ry, MUTED, 12.5, "right", 700);
      text(ctx, `|a − p|² ${R.dap.toFixed(3)}   |a − n|² ${R.dan.toFixed(3)}`, rx, ry + 28, INK, 12.5, "left", 700);
      if (!on) tag(ctx, T.zero, rx, ry + 54, GT, 12.5, "left", 800);
    }
  });
  const pick = (i: number) => { setSt(i); goal.current = Object.values(tripletPoints(STATES[i])).map((v) => [...v] as V2); };
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={400}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.state}>
        {T.states.map((s, i) => <button key={s} type="button" className={st === i ? "on" : ""} onClick={() => pick(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · Drag a box against the answer: L1, 1 − IoU, 1 − GIoU             */
/* ------------------------------------------------------------------ */

const OBJ = [GT_BOWL, GT_PLATE];
const SIDE = [1, -1];                       // the 뚝배기 is pushed right, the 접시 left (it sits toward the right edge)
const FX_PRESETS = [0.1, 1.2, 2];
const shiftBy = (g: Box, fx: number, dy: number): Box => { const dx = fx * (g[2] - g[0]); return [g[0] + dx, g[1] + dy, g[2] + dx, g[3] + dy]; };

/** The area inside the hull of a and b that neither covers, as rectangles. */
function emptyCells(a: Box, b: Box): Box[] {
  const c = hull(a, b), xs = [...new Set([c[0], a[0], a[2], b[0], b[2], c[2]])].sort((p, q) => p - q), ys = [...new Set([c[1], a[1], a[3], b[1], b[3], c[3]])].sort((p, q) => p - q);
  const inside = (u: number, v: number, r: Box) => u > r[0] && u < r[2] && v > r[1] && v < r[3];
  const out: Box[] = [];
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const u = (xs[i] + xs[i + 1]) / 2, v = (ys[j] + ys[j + 1]) / 2;
    if (!inside(u, v, a) && !inside(u, v, b)) out.push([xs[i], ys[j], xs[i + 1], ys[j + 1]]);
  }
  return out;
}

export function GiouFig() {
  const T = lossFig.giou;
  const [oi, setOi] = useState(0);
  const off = useRef({ fx: 0.1, dy: 0 });
  const grab = useRef({ t: 0, du: 0, dv: 0 });
  const [pi, setPi] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, g = OBJ[oi], O = off.current, fx = O.fx * SIDE[oi], pred = shiftBy(g, fx, O.dy), R = boxTerms(g, pred);
    // the picture, the answer, the box, and GIoU's empty share
    const s = wide ? Math.min(h - 40, 320) : w - 120, L: Pic = wide ? picAt(70, (h - s) / 2, s) : picAt(60, 12, s);
    const clip: [number, number, number, number] = wide ? [0, 0, w * 0.5, h] : [0, 0, w, s + 24];
    ctx.save(); ctx.beginPath(); ctx.rect(...clip); ctx.clip();
    pictureOn(ctx, L, LOADING, 0.1);
    emptyCells(g, pred).forEach((c) => { ctx.fillStyle = rgba(BAD, 0.22); ctx.fillRect(bx(L, c[0]), by(L, c[1]), bx(L, c[2]) - bx(L, c[0]), by(L, c[3]) - by(L, c[1])); });
    if (R.giou < R.iou - 1e-6) boxOn(ctx, L, hull(g, pred), rgba(BAD, 0.8), 1.4, [5, 4]);
    boxOn(ctx, L, g, GT, 2.4);
    boxOn(ctx, L, pred, OUT, 2.8);
    ctx.restore();
    const pc = [(bx(L, pred[0]) + bx(L, pred[2])) / 2, (by(L, pred[1]) + by(L, pred[3])) / 2];
    grip(ctx, pc[0], pc[1], OUT, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, pc[0], pc[1] + 24, rgba(OUT, 0.95), 12, "center", 700);
    const gw = g[2] - g[0], toU = (px: number) => ((px - L.px) / L.s) * IMG, toV = (py: number) => ((py - L.py) / L.s) * IMG;
    f.add({ id: "box", x: pc[0], y: pc[1], w: Math.max(36, bx(L, pred[2]) - bx(L, pred[0])), hh: Math.max(36, by(L, pred[3]) - by(L, pred[1])), move: (px, py) => {
      const now = performance.now(), G = grab.current, cu = (pred[0] + pred[2]) / 2, cv = (pred[1] + pred[3]) / 2;
      if (now - G.t > 120) { G.du = toU(px) - cu; G.dv = toV(py) - cv; }
      G.t = now;
      const nu = toU(px) - G.du, nv = toV(py) - G.dv, gcx = (g[0] + g[2]) / 2, gcy = (g[1] + g[3]) / 2;
      off.current = { fx: Math.round(clamp(((nu - gcx) / gw) * SIDE[oi], -2.2, 2.2) * 100) / 100, dy: Math.round(clamp(nv - gcy, -40, 40) * 2) / 2 };
      if (pi !== -1) setPi(-1);
    } });
    // three losses along a sideways push, at the current up-down offset
    const A = wide ? axes(w * 0.5 + 52, 36, w * 0.5 - 76, h - 140, [-2.2, 2.2], [0, 2]) : axes(40, s + 44, w - 56, 170, [-2.2, 2.2], [0, 2]);
    drawAxes(ctx, A, [-2, -1, 0, 1, 2], [0, 1, 2], (u) => sgn(u, 0), String);
    text(ctx, T.plot, A.x, A.y - 18, INK, 12.5, "left", 700);
    text(ctx, T.axisX, A.x + A.w, A.y + A.h + 30, MUTED, 11.5, "right", 600);
    const at = (u: number) => boxTerms(g, shiftBy(g, u * SIDE[oi], O.dy));
    plotCurve(ctx, A, (u) => 1 - at(u).iou, SQ, 2.4, undefined, 240);
    plotCurve(ctx, A, (u) => 1 - at(u).giou, OUT, 2.4, undefined, 240);
    plotCurve(ctx, A, (u) => at(u).l1n, AB, 2.2, [6, 4], 240);
    const cx = A.X(O.fx);
    seg(ctx, cx, A.y, cx, A.y + A.h, rgba(INK, 0.35), 1, [3, 4]);
    [[1 - R.iou, SQ], [1 - R.giou, OUT], [R.l1n, AB]].forEach(([v, c]) => disc(ctx, cx, A.Y(clamp(v as number, 0, 2)), 5, c as string, "#ffffff", 1.5));
    const ly = wide ? A.y + A.h + 56 : A.y + A.h + 50, cw = wide ? (A.w + 40) / 3 : (w - 24) / 3, lx = wide ? A.x - 40 : 12;
    const items: [string, string, string][] = [[T.iouL, (1 - R.iou).toFixed(3), SQ], [T.giouL, (1 - R.giou).toFixed(3), OUT], [T.l1L, R.l1n.toFixed(4), AB]];
    items.forEach(([nm, v, c], i) => {
      text(ctx, nm, lx + i * cw, ly, c, wide ? 12.5 : 11.5, "left", 700);
      text(ctx, v, lx + i * cw, ly + 22, c, wide ? 17 : 14, "left", 800);
    });
    text(ctx, `IoU ${R.iou.toFixed(3)} · GIoU ${sgn(R.giou, 3)} · ${T.shift} ${sgn(O.fx, 2)}`, wide ? L.px : 12, wide ? L.py + s + 18 : ly + 46, MUTED, wide ? 12.5 : 11.5, "left", 600);
  });
  const preset = (i: number) => { off.current = { fx: FX_PRESETS[i], dy: 0 }; setPi(i); };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={580}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.obj}>
        <span>{T.obj}</span>
        {T.objs.map((s, i) => <button key={s} type="button" className={oi === i ? "on" : ""} onClick={() => setOi(i)}>{s}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.push}>
        <span>{T.push}</span>
        {FX_PRESETS.map((v, i) => <button key={v} type="button" className={pi === i ? "on" : ""} onClick={() => preset(i)}>{T.pushes[i]}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · The weighted sum: who owns it depends on the units               */
/* ------------------------------------------------------------------ */

const MIXC = [NAMEC, AB, OUT];

export function MixFig() {
  const T = lossFig.mix;
  const [ui, setUi] = useState(0);
  const [si, setSi] = useState(0);
  const k = si === 0 ? 1 : 2, Sb = boxStats("bowl", 0.1, k);
  const terms = [NAME_LOSS.bowl, LAMBDA_L1 * (ui === 0 ? Sb.l1n : Sb.l1px), LAMBDA_IOU * (1 - Sb.giou)];
  const total = terms[0] + terms[1] + terms[2];
  const shown = useRef<number[]>(terms.map((v) => v / total));
  const sz = useRef(k);
  const { ref, props } = useFig((ctx, w, h, _t, f) => {
    const wide = w >= 620, sh = shown.current, goal = terms.map((v) => v / total);
    goal.forEach((v, i) => { sh[i] = f.reduce ? v : lerp(sh[i], v, 0.16); });
    sz.current = f.reduce ? k : lerp(sz.current, k, 0.16);
    // the scene at its size: the same 뚝배기, the same 10% push
    const s0 = wide ? 120 : 96, s = s0 * sz.current, L = picAt(16, wide ? (h - s) / 2 : 14, s);
    pictureOn(ctx, L, LOADING, 0.08);
    ctx.save(); ctx.beginPath(); ctx.rect(L.px, L.py, s, s); ctx.clip();
    boxOn(ctx, L, GT_BOWL, GT, 2);
    boxOn(ctx, L, shifted(GT_BOWL, 0.1), OUT, 2.4);
    ctx.restore();
    text(ctx, `${T.side} ${IMG * k}${T.px}`, L.px, L.py + s + 16, MUTED, 12, "left", 700);
    // the sum as one bar, split by term
    const x0 = wide ? 16 + s0 * 2 + 40 : 16, bw = w - x0 - 22, y0 = wide ? 70 : 14 + s0 * 2 + 66;
    text(ctx, T.head, x0, y0 - 30, INK, 13, "left", 800);
    text(ctx, `${T.total} ${total.toFixed(3)}`, x0 + bw, y0 - 30, INK, wide ? 18 : 15, "right", 800);
    bar100(ctx, x0, y0, bw, 34, sh, MIXC, T.names);
    const rh = wide ? 30 : 26, ry = y0 + 66;
    T.names.forEach((nm, i) => {
      const y = ry + i * rh;
      disc(ctx, x0 + 6, y, 5, MIXC[i]);
      text(ctx, nm, x0 + 18, y, INK, 12.5, "left", 700);
      text(ctx, terms[i] >= 10 ? terms[i].toFixed(1) : terms[i].toFixed(3), x0 + bw * 0.7, y, MUTED, 12.5, "right", 600);
      text(ctx, `${(goal[i] * 100).toFixed(1)}%`, x0 + bw, y, MIXC[i], 13.5, "right", 800);
    });
    text(ctx, ui === 0 ? T.unitN : T.unitPx, x0, ry + 3 * rh + 10, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={290} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.unit}>
        <span>{T.unit}</span>
        {T.units.map((s, i) => <button key={s} type="button" className={ui === i ? "on" : ""} onClick={() => setUi(i)}>{s}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.scale}>
        <span>{T.scale}</span>
        {T.scales.map((s, i) => <button key={s} type="button" className={si === i ? "on" : ""} onClick={() => setSi(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}
