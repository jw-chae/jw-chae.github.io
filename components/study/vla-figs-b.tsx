"use client";

/** VLA essay figures for 04 (action chunks), 05 (flow matching), 06 (FAST) and 07 (the four ways side by side). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, rgba, seg, tag, text, textWidth } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { vlaFig } from "./vla-essay-copy";
import {
  BOWL_R, BRANCH, CLEAR, COSTS, FLOW_STEPS, GAMMA_STEPS, HZ, LEFT, MANY, MEAN_RUN, MU_MEAN, MU_OVER, MU_UNDER, OVER, PAIRS, POT, PUSHED, RATES, SIG, SIG_DCT, SPLIT_TAU, STAY_CURVE, TRAIN_EPS, TRAY,
  basis, chunkPath, chunkRun, decisions, fastQuant, firstHit, flowAt, mixChunk, naiveTokens, partialSum, positions, sideDensity, sideOf, type P,
} from "./vla-math";
import { C, along, arrowPx, bowlAt, box, drawTable, gripper, newClock, path, tableIn, tick, useTableFig, wrapTag, xMark } from "./vla-figkit";

const NAMES = vlaFig.names;
const SEC = vlaFig.sec;
const REACH = OVER.steps.findIndex((s) => s.a.g === 1);
const CHUNK_SHADES = ["#c27300", "#8a5200"];
const sup = (n: number) => String(n).split("").map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]).join("");

/* ------------------------------------------------------------------ */
/* 04a · Look every k steps: fewer pictures, fewer chances to slip      */
/* ------------------------------------------------------------------ */

export function ChunkCountFig() {
  const T = vlaFig.count;
  const [k, setK] = useState(10);
  const { ref, props } = useTableFig((ctx, w, h, t, f) => {
    const wide = w >= 620, pts = positions(OVER), N = PAIRS, n = decisions(N, k);
    const L = wide ? tableIn(16, 34, w * 0.6 - 24, h - 50) : tableIn(10, 30, w - 20, (w - 20) / 1.5);
    drawTable(ctx, L, { names: { ...NAMES, left: "" }, left: TRAY });
    // the executed path, one shade per chunk, and the pictures it was planned from
    for (let c = 0; c * k < N; c++) path(ctx, L, pts.slice(c * k, Math.min(N, (c + 1) * k) + 1), CHUNK_SHADES[c % 2], 3.2);
    gripper(ctx, L, pts[N], 0);
    for (let c = 0; c * k < N; c++) { const q = pts[c * k]; disc(ctx, L.X(q[0]), L.Y(q[1]), 5.2, C.cam, "#ffffff", 1.5); }
    tag(ctx, `k = ${k}`, L.x + L.w - 8, L.y + L.h - 14, CHUNK_SHADES[0], 13, "right", 800);

    // readouts and the curve over k
    const rx = wide ? w * 0.6 + 10 : 14, rw = wide ? w - rx - 20 : w - 28, ry = wide ? 44 : L.y + L.h + 26;
    tag(ctx, T.looks, rx, ry, MUTED, 13, "left", 700);
    tag(ctx, `⌈${N} / ${k}⌉ = ${n}`, rx, ry + 30, C.cam, wide ? 24 : 20, "left", 800);
    tag(ctx, T.stay, rx, ry + (wide ? 70 : 62), MUTED, 13, "left", 700);
    tag(ctx, `0.98${sup(n)} = ${fmt(STAY_CURVE[k - 1], 3)}`, rx, ry + (wide ? 100 : 90), INK, wide ? 22 : 18, "left", 800);
    const gx = rx + (wide ? 0 : 24), gy = ry + (wide ? 130 : 112), gw = rw - (wide ? 0 : 24), gh = wide ? h - gy - 44 : h - gy - 34;
    const GX = (kk: number) => gx + ((kk - 1) / (N - 1)) * gw, GY = (v: number) => gy + gh - ((v - 0.4) / 0.6) * gh;
    ctx.fillStyle = "rgba(15,23,42,0.035)"; ctx.fillRect(gx, gy, gw, gh);
    ctx.save(); ctx.strokeStyle = rgba(C.cam, 0.7); ctx.lineWidth = 2; ctx.beginPath();
    STAY_CURVE.forEach((v, i) => { const x = GX(i + 1), y = GY(v); if (i) { ctx.lineTo(x, GY(STAY_CURVE[i - 1])); ctx.lineTo(x, y); } else ctx.moveTo(x, y); });
    ctx.stroke(); ctx.restore();
    const cx = GX(k), cy = GY(STAY_CURVE[k - 1]);
    disc(ctx, cx, cy, 6, C.cam, "#ffffff", 1.6);
    tag(ctx, "k = 1", gx, gy + gh + 13, MUTED, 11, "left", 600);
    tag(ctx, `k = ${N}`, gx + gw, gy + gh + 13, MUTED, 11, "right", 600);
    tag(ctx, T.chart, gx + gw / 2, gy + gh + 13, MUTED, 11.5, "center", 600);
    tag(ctx, "1.0", gx - 4, GY(1), MUTED, 11, "right", 600);
    tag(ctx, "0.4", gx - 4, GY(0.4), MUTED, 11, "right", 600);
    grip(ctx, cx, cy, C.cam, t, f.fresh && !f.reduce);
    f.add({ id: "k", x: gx + gw / 2, y: gy + gh / 2, w: gw + 20, hh: gh + 20, move: (px) => setK(clamp(Math.round(1 + ((px - gx) / gw) * (N - 1)), 1, N)) });
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={560}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.k} <b>{k}</b></span>
        <input type="range" min={1} max={PAIRS} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04b · Push the bowl: a long chunk keeps going to where it was        */
/* ------------------------------------------------------------------ */

/** Where the customer may slide the bowl: left of the 뚝배기, clear of the tray. */
const PUSH_BOX = { x0: 4, x1: 18, y0: 5, y1: 30 };
const okBowl = (q: P): P => {
  const p: P = [clamp(q[0], PUSH_BOX.x0, PUSH_BOX.x1), clamp(q[1], PUSH_BOX.y0, PUSH_BOX.y1)];
  const away = (q: P, c: P, r: number): P => { const dx = q[0] - c[0], dy = q[1] - c[1], d = Math.hypot(dx, dy) || 1; return d < r ? [c[0] + (dx / d) * r, c[1] + (dy / d) * r] : q; };
  return away(away(p, TRAY, 9), [POT.x, POT.y], CLEAR + BOWL_R);   // keep clear of the tray and the 뚝배기
};

export function ChunkPushFig() {
  const T = vlaFig.push;
  const [k, setK] = useState(10);
  const [bowl, setBowl] = useState<P>([...PUSHED]);
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(newClock());
  const pushed = Math.hypot(bowl[0] - LEFT[0], bowl[1] - LEFT[1]) > 0.5;
  const run = chunkRun(k, pushed ? bowl : false), base = chunkRun(1, pushed ? bowl : false);
  const pts: P[] = [...run.steps.map((s) => s.p), run.end];
  const N = run.steps.length;
  const { ref, props } = useTableFig((ctx, w, h, t, f) => {
    const { s: s0, ended } = tick(clock.current, t, 6, N, N);
    if (ended) { setPlaying(false); setStep(-1); }
    const s = clock.current.on ? s0 : step < 0 ? N : step, cur = Math.min(N, Math.floor(s));
    const wide = w >= 620;
    const L = wide ? tableIn(16, 34, w * 0.62 - 24, h - 50) : tableIn(10, 30, w - 20, (w - 20) / 1.5);
    const here = along(pts, s);
    const st = run.steps[Math.min(cur, N - 1)];
    const held = cur < N && Math.hypot(st.bowl[0] - st.p[0], st.bowl[1] - st.p[1]) < 0.01;
    const bowlNow: P = cur >= N ? run.bowlEnd : held ? here : st.bowl;
    drawTable(ctx, L, { names: { ...NAMES, left: "" }, left: null });
    // where the bowl stood, and where it will be pushed to
    const ring = (q: P, a: number) => { ctx.save(); ctx.setLineDash([3, 3]); disc(ctx, L.X(q[0]), L.Y(q[1]), BOWL_R * L.k, null, rgba(C.left, a), 1.4); ctx.restore(); };
    const cx = L.X(bowl[0]), cy = L.Y(bowl[1]);
    if (pushed) {
      ring(LEFT, 0.65);
      ring(bowl, 0.9);
      arrowPx(ctx, L.X(LEFT[0]), L.Y(LEFT[1]), L.X(bowl[0]) + (L.X(LEFT[0]) - L.X(bowl[0])) * 0.3, L.Y(bowl[1]) + (L.Y(LEFT[1]) - L.Y(bowl[1])) * 0.3, rgba(C.left, 0.5), 1.4);
    }
    // k = 1 for reference, then this k with the blind steps in red
    path(ctx, L, [...base.steps.map((q) => q.p), base.end], "rgba(31,36,48,0.22)", 1.6, [4, 4]);
    for (let i = 0; i < Math.min(cur, N); i++) path(ctx, L, [pts[i], pts[i + 1]], run.steps[i].blind ? C.bad : C.out, 2.6);
    if (cur < N) path(ctx, L, [pts[cur], here], run.steps[cur].blind ? C.bad : C.out, 2.6);
    run.decided.forEach((d) => { if (d <= cur && d < N) disc(ctx, L.X(pts[d][0]), L.Y(pts[d][1]), 4.6, C.cam, "#ffffff", 1.4); });
    run.airGrasp.forEach((g) => { if (g < cur) xMark(ctx, L.X(pts[g + 1][0]), L.Y(pts[g + 1][1]), 6); });
    if (pushed) {
      tag(ctx, T.old, L.X(LEFT[0]), L.Y(LEFT[1]) - BOWL_R * L.k - 10, rgba(C.left, 0.9), 11.5, "center", 600);
      tag(ctx, T.pushed, cx + BOWL_R * L.k + 8, cy + 2, C.left, 12, "left", 700);
    }
    // the bowl itself
    bowlAt(ctx, L, bowlNow, C.left);
    const g = cur > 0 && cur <= N ? run.steps[Math.min(cur, N) - 1].a.g : 0;
    gripper(ctx, L, here, g);
    if (!clock.current.on && step < 0) {
      grip(ctx, cx, cy, C.left, t, f.fresh && !f.reduce);
      if (f.fresh) tag(ctx, T.hint, L.x + 10, L.y + L.h - 14, rgba(C.left, 0.9), 12, "left", 700);
      f.add({ id: "bowl", x: cx, y: cy, move: (px, py) => setBowl(okBowl([L.U(px), L.V(py)])) });
    }

    // readouts
    const rx = wide ? w * 0.62 + 6 : 14, ry = wide ? 44 : L.y + L.h + 26;
    const blind = run.steps.filter((q) => q.blind).length;
    tag(ctx, `k = ${k}`, rx, ry, CHUNK_SHADES[0], 15, "left", 800);
    if (!pushed) { tag(ctx, T.noPush, rx, ry + 28, MUTED, 13, "left", 600); return; }
    const lines: [string, string][] = [
      [`${T.blind} ${blind}`, blind ? C.bad : C.gt],
      [run.airGrasp.length ? `${T.air} · ${fmt((run.airGrasp[0] + 1) / HZ, 1)}${SEC}` : T.noAir, run.airGrasp.length ? C.bad : C.gt],
    ];
    lines.forEach(([s1, col], i) => tag(ctx, s1, rx, ry + 30 + i * 26, col, 13.5, "left", 700));
    // finishing times as two bars
    const by = ry + (wide ? 104 : 108), bw = wide ? w - rx - 70 : w - 100, tMax = 9;
    [[`k = ${k}`, run.done, C.out], [`k = 1`, base.done, "#8b93a1"]].forEach(([nm, d, col], i) => {
      const y = by + i * 28, v = (d as number) / HZ;
      tag(ctx, nm as string, rx, y + 6, col as string, 12.5, "left", 700);
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(rx + 52, y, bw - 52, 12);
      ctx.fillStyle = col as string; ctx.fillRect(rx + 52, y, ((bw - 52) * v) / tMax, 12);
      tag(ctx, `${fmt(v, 1)}${SEC}`, rx + 52 + ((bw - 52) * v) / tMax + 6, y + 6, col as string, 12.5, "left", 700);
    });
    tag(ctx, T.done, rx, by - 16, MUTED, 12.5, "left", 600);
  });
  const play = () => {
    const c = clock.current;
    c.from = 0; c.want = true; c.on = false;
    setStep(0); setPlaying(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={470}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.k} <b>{k}</b></span>
        <input type="range" min={1} max={20} step={1} value={k} onChange={(e) => { clock.current.want = false; setPlaying(false); setStep(-1); setK(Number(e.target.value)); }} />
      </label>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={play}>{T.play}</button>
        <button type="button" onClick={() => { clock.current.want = false; setPlaying(false); setStep(-1); setBowl([...PUSHED]); }}>{T.reset}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05a · Training pairs: noise and a demonstration on a straight line   */
/* ------------------------------------------------------------------ */

const FLOW_VIEW: [number, number, number, number] = [13, 51, 5, 35];

export function FlowTrainFig() {
  const T = vlaFig.train;
  const [which, setWhich] = useState(0);
  const tau = useRef(0.3);
  const { ref, props } = useTableFig((ctx, w, h, t, f) => {
    const wide = w >= 620, A = which === 0 ? MU_OVER : MU_UNDER, tt = tau.current;
    const L = wide ? tableIn(16, 20, w * 0.6 - 24, h - 36, FLOW_VIEW) : tableIn(10, 20, w - 20, (w - 20) * 0.79, FLOW_VIEW);
    drawTable(ctx, L, { clear: 1, left: null, right: null, tray: false });
    const pe = chunkPath(TRAIN_EPS), pa = chunkPath(A), px = chunkPath(mixChunk(TRAIN_EPS, A, tt));
    ctx.save(); ctx.beginPath(); ctx.rect(L.x, L.y, L.w, L.h); ctx.clip();
    pe.forEach((q, i) => seg(ctx, L.X(q[0]), L.Y(q[1]), L.X(pa[i][0]), L.Y(pa[i][1]), "rgba(91,100,116,0.28)", 1));
    path(ctx, L, pe, rgba(C.cam, 0.6), 1.6, [5, 4], 2.4);
    path(ctx, L, pa, rgba(C.gt, 0.75), 2, undefined, 2.4);
    path(ctx, L, px, C.out, 2.6, undefined, 3.2);
    px.forEach((q, i) => {
      if (i === 0 || i % 2) return;
      const vx = pa[i][0] - pe[i][0], vy = pa[i][1] - pe[i][1], len = Math.hypot(vx, vy);
      if (len < 0.5) return;
      const s = Math.min(2.2, len * 0.3) / len;
      arrowPx(ctx, L.X(q[0]), L.Y(q[1]), L.X(q[0] + vx * s), L.Y(q[1] + vy * s), rgba(C.out, 0.75), 1.3);
    });
    ctx.restore();
    disc(ctx, L.X(BRANCH[0]), L.Y(BRANCH[1]), 5, C.cam, "#ffffff", 1.4);
    const e = pe[pe.length - 1], a = pa[pa.length - 1];
    tag(ctx, T.eps, L.X(e[0]) + 8, L.Y(e[1]) + 14, C.cam, 12.5, "left", 700);
    tag(ctx, T.demo, L.X(a[0]) - 8, L.Y(a[1]) + (which === 0 ? -12 : 14), C.gt, 12.5, "right", 700);

    // the τ track and the readouts
    const rx = wide ? w * 0.6 + 8 : 14, rw = wide ? w - rx - 24 : w - 28, ry = wide ? 40 : L.y + L.h + 24;
    tag(ctx, T.mix, rx, ry, INK, 14, "left", 800);
    tag(ctx, `τ = ${fmt(tt, 2)}`, rx, ry + 32, C.out, 22, "left", 800);
    const ty = wide ? ry + 84 : ry + 70, tx0 = rx + 8, tx1 = rx + rw - 8, kx = tx0 + tt * (tx1 - tx0);
    seg(ctx, tx0, ty, tx1, ty, "rgba(15,23,42,0.18)", 6, undefined, "round");
    seg(ctx, tx0, ty, kx, ty, rgba(C.out, 0.7), 6, undefined, "round");
    tag(ctx, `0 ${T.eps}`, tx0, ty + 20, C.cam, 11.5, "left", 600);
    tag(ctx, `1 ${T.demo}`, tx1, ty + 20, C.gt, 11.5, "right", 600);
    disc(ctx, kx, ty, 8, "#ffffff", C.out, 2.4);
    grip(ctx, kx, ty, C.out, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, kx, ty - 22, rgba(C.out, 0.9), 12, "left", 600);
    f.add({ id: "tau", x: (tx0 + tx1) / 2, y: ty, w: tx1 - tx0 + 30, hh: 40, move: (pxx) => { tau.current = clamp((pxx - tx0) / (tx1 - tx0), 0, 1); } });
    const ly = ty + (wide ? 54 : 44);
    seg(ctx, rx, ly, rx + 22, ly, "rgba(91,100,116,0.5)", 1.2);
    tag(ctx, T.rails, rx + 30, ly, MUTED, 12, "left", 600);
    wrapTag(ctx, T.target, rx, ly + 28, rw, C.out, 13, 18, 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={485}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.which}>
        <span>{T.which}</span>
        {T.whiches.map((n, i) => <button key={n} type="button" className={which === i ? "on" : ""} onClick={() => setWhich(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · Forty noise chunks flow; they split into the two ways          */
/* ------------------------------------------------------------------ */

const SIDE_LO = -1.45, SIDE_HI = 1.45;
const ENDS = MANY.map((s) => s.xs[FLOW_STEPS]);
const N_UP = MANY.filter((s) => s.over).length;
const N_HIT = ENDS.filter((x) => firstHit(chunkPath(x)) >= 0).length;
const SIDES = MANY.map((s) => s.xs.map(sideOf));
const MEAN_PATH = chunkPath(MU_MEAN), MEAN_HIT = firstHit(MEAN_PATH);

function heatImage(pw: number, ph: number) {
  const cols = Math.max(2, Math.round(pw)), rows = Math.max(2, Math.round(ph));
  const cv = document.createElement("canvas");
  cv.width = cols; cv.height = rows;
  const g = cv.getContext("2d");
  if (!g) return cv;
  const img = g.createImageData(cols, rows), col = new Float64Array(rows);
  for (let i = 0; i < cols; i++) {
    const tau = i / (cols - 1);
    let mx = 0;
    for (let j = 0; j < rows; j++) { col[j] = sideDensity(SIDE_HI - (j / (rows - 1)) * (SIDE_HI - SIDE_LO), tau); mx = Math.max(mx, col[j]); }
    for (let j = 0; j < rows; j++) {
      const a = Math.pow(col[j] / mx, 0.6) * 0.42, o = (j * cols + i) * 4;
      img.data[o] = 194; img.data[o + 1] = 115; img.data[o + 2] = 0; img.data[o + 3] = Math.round(a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return cv;
}

export function FlowSampleFig() {
  const T = vlaFig.sample;
  const tau = useRef(0);
  const [pick, setPick] = useState(0);
  const [mean, setMean] = useState(false);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(newClock());
  const heat = useRef<{ key: string; img: HTMLCanvasElement | null }>({ key: "", img: null });
  const { ref, props } = useTableFig((ctx, w, h, t, f) => {
    const c = clock.current;
    const { s, ended } = tick(c, t, 0.28, 1, tau.current);
    if (c.on || ended) tau.current = s;
    if (ended) setPlaying(false);
    const tt = tau.current, wide = w >= 620;
    const L = wide ? tableIn(16, 26, w * 0.42 - 16, h - 52, FLOW_VIEW) : tableIn(10, 24, w - 20, (w - 20) * 0.72, FLOW_VIEW);
    // left: the chunks as paths on the table
    drawTable(ctx, L, { clear: 1, left: null, right: null, tray: false });
    ctx.save(); ctx.beginPath(); ctx.rect(L.x, L.y, L.w, L.h); ctx.clip();
    path(ctx, L, chunkPath(MU_OVER), rgba(C.gt, 0.55), 1.8);
    path(ctx, L, chunkPath(MU_UNDER), rgba(C.gt, 0.55), 1.8, [6, 5]);
    MANY.forEach((smp, i) => { if (i !== pick) path(ctx, L, chunkPath(flowAt(smp, tt)), rgba(C.out, 0.26), 1.2); });
    path(ctx, L, chunkPath(flowAt(MANY[pick], tt)), C.out, 2.6, undefined, 2.6);
    if (mean) {
      path(ctx, L, MEAN_PATH.slice(0, MEAN_HIT + 1), C.bad, 2.4, [5, 4], 2.4);
      const q = MEAN_PATH[MEAN_HIT]; xMark(ctx, L.X(q[0]), L.Y(q[1]), 6);
      const tw = textWidth(ctx, T.meanLabel, 12, 700), lx = clamp(L.X(q[0]), L.x + tw / 2 + 4, L.x + L.w - tw / 2 - 4);
      tag(ctx, T.meanLabel, lx, L.Y(q[1]) + 24, C.bad, 12, "center", 700);
    }
    ctx.restore();
    gripper(ctx, L, BRANCH, 0, INK, 0.45);
    tag(ctx, T.noise, L.x + L.w - 6, L.y + 14, C.out, 12.5, "right", 700);

    // right: where each chunk sits between the two ways, against τ
    const px0 = wide ? w * 0.47 : 14, px1 = w - (wide ? 24 : 14), py0 = wide ? 30 : L.y + L.h + 34, py1 = wide ? h - 84 : h - 92;
    const pw = px1 - px0, ph = py1 - py0;
    const PX = (v: number) => px0 + v * pw, PY = (v: number) => py0 + ((SIDE_HI - v) / (SIDE_HI - SIDE_LO)) * ph;
    const key = `${Math.round(pw)}x${Math.round(ph)}`;
    if (heat.current.key !== key) heat.current = { key, img: heatImage(pw, ph) };
    if (heat.current.img) ctx.drawImage(heat.current.img, px0, py0, pw, ph);
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.18)"; ctx.lineWidth = 1; ctx.strokeRect(px0, py0, pw, ph); ctx.restore();
    seg(ctx, px0, PY(1), px1, PY(1), rgba(C.gt, 0.5), 1.2);
    seg(ctx, px0, PY(-1), px1, PY(-1), rgba(C.gt, 0.5), 1.2, [6, 5]);
    seg(ctx, px0, PY(0), px1, PY(0), rgba(C.bad, 0.5), 1.2, [3, 4]);
    seg(ctx, PX(SPLIT_TAU), py0, PX(SPLIT_TAU), py1, "rgba(31,36,48,0.25)", 1, [2, 3]);
    tag(ctx, `${T.split} · τ ≈ ${fmt(SPLIT_TAU, 2)}`, PX(SPLIT_TAU) + 5, py0 + 12, MUTED, 11.5, "left", 600);
    const lx = px1 - 6, fs = wide ? 12 : 11;
    tag(ctx, T.up, lx, PY(1) - 12, C.gt, fs, "right", 700);
    tag(ctx, T.down, lx, PY(-1) + 13, C.gt, fs, "right", 700);
    tag(ctx, T.mid, lx, PY(0) - 11, C.bad, fs, "right", 700);
    // trajectories up to τ
    const j = Math.min(FLOW_STEPS - 1, Math.floor(tt * FLOW_STEPS)), fr = tt * FLOW_STEPS - j;
    SIDES.forEach((sd, i) => {
      const now = sd[j] + (sd[j + 1] - sd[j]) * fr, on = i === pick;
      ctx.save(); ctx.strokeStyle = on ? C.out : rgba(C.out, 0.38); ctx.lineWidth = on ? 2.4 : 1.1; ctx.beginPath();
      ctx.moveTo(PX(0), PY(sd[0]));
      for (let m = 1; m <= j; m++) ctx.lineTo(PX(m / FLOW_STEPS), PY(sd[m]));
      ctx.lineTo(PX(tt), PY(now)); ctx.stroke(); ctx.restore();
      disc(ctx, PX(tt), PY(now), on ? 4.5 : 2.4, on ? C.out : rgba(C.out, 0.75), on ? "#ffffff" : null, 1.3);
    });
    // the τ handle
    seg(ctx, PX(tt), py0, PX(tt), py1, rgba(C.out, 0.5), 1.2);
    const ky = py1 + 18;
    seg(ctx, px0, ky, px1, ky, "rgba(15,23,42,0.18)", 6, undefined, "round");
    seg(ctx, px0, ky, PX(tt), ky, rgba(C.out, 0.7), 6, undefined, "round");
    disc(ctx, PX(tt), ky, 8, "#ffffff", C.out, 2.4);
    grip(ctx, PX(tt), ky, C.out, t, f.fresh && !f.reduce && !c.on);
    if (f.fresh && !c.on) tag(ctx, T.hint, PX(tt) + 16, ky - 16, rgba(C.out, 0.9), 12, "left", 600);
    tag(ctx, "τ = 0", px0, ky + 18, MUTED, 11, "left", 600);
    tag(ctx, "1", px1, ky + 18, MUTED, 11, "right", 600);
    tag(ctx, `τ = ${fmt(tt, 2)} · Euler step ${Math.min(FLOW_STEPS, Math.floor(tt * FLOW_STEPS + 1e-9))} / ${FLOW_STEPS}`, PX(0.5), ky + 18, INK, 12, "center", 700);
    f.add({ id: "tau", x: (px0 + px1) / 2, y: (py0 + ky) / 2, w: pw + 24, hh: ky - py0 + 30, move: (pxx) => { clock.current.want = false; setPlaying(false); tau.current = clamp((pxx - px0) / pw, 0, 1); } });
    tag(ctx, T.axis, px0, py0 - 14, MUTED, wide ? 12 : 11.5, "left", 600);
    // the count once all chunks have arrived
    const cy = ky + 40;
    if (tt >= 0.999) tag(ctx, `${T.count}: ${T.up2} ${N_UP} · ${T.down2} ${MANY.length - N_UP} · ${T.hits} ${N_HIT}`, wide ? px0 : 14, cy, C.gt, 13.5, "left", 800);
    else tag(ctx, T.wait, wide ? px0 : 14, cy, MUTED, 12.5, "left", 600);
  });
  const play = () => {
    const c = clock.current;
    if (playing) { c.want = false; setPlaying(false); return; }
    c.from = tau.current >= 0.999 ? 0 : tau.current; c.want = true; c.on = false;
    setPlaying(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={680}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={play}>{T.play}</button>
        <button type="button" onClick={() => setPick((p) => (p + 1) % MANY.length)}>{T.next}</button>
        <button type="button" className={mean ? "on" : ""} onClick={() => setMean((m) => !m)}>{T.mean}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · FAST: the same turn at a faster rate, cosine waves, rounding    */
/* ------------------------------------------------------------------ */

const DY_MAX = 1.35, DY_MIN = -0.25;

/** The eight Δy values as stems, and an orange curve or dots for a rewrite of them. */
function sigChart(ctx: Ctx, x0: number, x1: number, top: number, base: number, o: { rec?: number[]; curve?: (x: number) => number; wave?: (x: number) => number; label: string; recLabel?: string }) {
  const n = SIG.length, cw = (x1 - x0) / n, X = (i: number) => x0 + (i + 0.5) * cw, Y = (v: number) => top + ((DY_MAX - v) / (DY_MAX - DY_MIN)) * (base - top);
  ctx.fillStyle = "rgba(15,23,42,0.03)"; ctx.fillRect(x0, top, x1 - x0, base - top);
  seg(ctx, x0, Y(0), x1, Y(0), "rgba(15,23,42,0.3)", 1);
  tag(ctx, "0", x0 - 6, Y(0), MUTED, 11, "right", 600);
  tag(ctx, "1.2", x0 - 6, Y(1.2), MUTED, 11, "right", 600);
  seg(ctx, x0, Y(1.2), x1, Y(1.2), "rgba(15,23,42,0.08)", 1, [3, 4]);
  if (o.wave) {
    ctx.save(); ctx.beginPath(); ctx.rect(x0, top, x1 - x0, base - top); ctx.clip(); ctx.strokeStyle = rgba(C.cam, 0.6); ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]); ctx.beginPath();
    for (let i = 0; i <= 160; i++) { const x = -0.5 + (8 * i) / 160, px = x0 + (x + 0.5) * cw, py = Y(o.wave(x)); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke(); ctx.restore();
  }
  SIG.forEach((v, i) => {
    seg(ctx, X(i), Y(0), X(i), Y(v), rgba("#2a6fd6", 0.55), 3, undefined, "round");
    disc(ctx, X(i), Y(v), 4.5, "#ffffff", "#2a6fd6", 1.8);
  });
  if (o.curve) {
    const cf = o.curve;
    ctx.save(); ctx.strokeStyle = C.out; ctx.lineWidth = 2.4; ctx.beginPath();
    for (let i = 0; i <= 160; i++) { const x = -0.5 + (8 * i) / 160, px = x0 + (x + 0.5) * cw, py = Y(cf(x)); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke(); ctx.restore();
  }
  if (o.rec) o.rec.forEach((v, i) => disc(ctx, X(i), Y(v), 3.6, C.out, null));
  tag(ctx, o.label, x0, top - 12, "#2a6fd6", 12.5, "left", 700);
  if (o.recLabel) tag(ctx, o.recLabel, x0 + textWidth(ctx, o.label, 12.5, 700) + 18, top - 12, C.out, 12.5, "left", 700);
  return { X, Y, cw };
}

export function FastRateFig() {
  const T = vlaFig.rate;
  const [ri, setRi] = useState(0);
  const n = RATES[ri];
  const { ref, props } = useTableFig((ctx, w, h) => {
    const wide = w >= 620, r = naiveTokens(n);
    const x0 = wide ? 52 : 40, x1 = w - (wide ? 24 : 12), top = 40, base = wide ? 186 : 176;
    const cw = (x1 - x0) / n, X = (i: number) => x0 + (i + 0.5) * cw, Y = (v: number) => top + ((DY_MAX - v) / (DY_MAX - DY_MIN)) * (base - top);
    tag(ctx, `${T.dy} · ${n} step`, x0, 20, "#2a6fd6", 12.5, "left", 700);
    seg(ctx, x0, Y(0), x1, Y(0), "rgba(15,23,42,0.3)", 1);
    tag(ctx, "0", x0 - 6, Y(0), MUTED, 11, "right", 600);
    tag(ctx, "1.2", x0 - 6, Y(1.2), MUTED, 11, "right", 600);
    const bw = Math.max(1.5, Math.min(30, cw * 0.66));
    r.v.forEach((v, i) => { ctx.fillStyle = rgba("#2a6fd6", 0.7); ctx.fillRect(X(i) - bw / 2, Y(v), bw, Y(0) - Y(v)); });
    // the tokens, and how much each one differs from the one before it
    const ty = base + 22;
    if (n <= 16) { tag(ctx, T.tok, wide ? x0 - 6 : 4, ty, C.out, 11, wide ? "right" : "left", 700); r.tok.forEach((k, i) => tag(ctx, String(k), X(i), ty, C.out, n <= 8 ? 12.5 : 11, "center", 700)); }
    const dTop = ty + 20, dBase = dTop + (wide ? 56 : 50), DMAX = 15;
    tag(ctx, T.diff, x0, dTop - 4, MUTED, 11.5, "left", 600);
    r.diff.forEach((d, i) => {
      const x = (X(i) + X(i + 1)) / 2, hh = (d / DMAX) * (dBase - dTop - 10);
      if (d === 0) disc(ctx, x, dBase - 2, Math.min(3, bw / 2 + 0.5), C.bad, null);
      else { ctx.fillStyle = rgba(C.out, 0.75); ctx.fillRect(x - bw / 2, dBase - hh, bw, hh); }
      if (n <= 16) tag(ctx, `+${d}`, x, dBase + 12, d === 0 ? C.bad : MUTED, 11, "center", 600);
    });
    seg(ctx, x0, dBase, x1, dBase, "rgba(15,23,42,0.25)", 1);
    const ry = h - (wide ? 22 : 40);
    const a = `${T.maxDiff} ${r.maxDiff}${T.unit}`, b = `${T.same} ${r.zeroDiff}${T.count}`;
    if (wide) { tag(ctx, a, x0, ry, INK, 13.5, "left", 800); tag(ctx, b, x0 + textWidth(ctx, a, 13.5, 800) + 28, ry, r.zeroDiff ? C.bad : MUTED, 13.5, "left", 800); }
    else { tag(ctx, a, 14, ry, INK, 12.5, "left", 800); tag(ctx, b, 14, ry + 22, r.zeroDiff ? C.bad : MUTED, 12.5, "left", 800); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={352} hm={360}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.steps}>
        <span>{T.steps}</span>
        {RATES.map((m, i) => <button key={m} type="button" className={ri === i ? "on" : ""} onClick={() => setRi(i)}>{m}</button>)}
      </div>
    </Figure>
  );
}

export function FastDctFig() {
  const T = vlaFig.dct;
  const [K, setK] = useState(1);
  const { ref, props } = useTableFig((ctx, w, h, t, f) => {
    const wide = w >= 620, ps = partialSum(K);
    const x0 = wide ? 52 : 40, x1 = w - (wide ? 24 : 12);
    const curve = (x: number) => SIG_DCT.reduce((s, c, k) => (k < K ? s + c * basis(k, x) : s), 0);
    const wave = K > 1 ? (x: number) => SIG_DCT[K - 1] * basis(K - 1, x) : undefined;
    sigChart(ctx, x0, x1, 36, wide ? 190 : 176, { curve, rec: ps.rec, wave, label: T.orig, recLabel: `${T.rec.replace("K", String(K))}` });
    if (wave) tag(ctx, T.added, x1 - 6, (wide ? 190 : 176) - 12, rgba(C.cam, 0.95), 11.5, "right", 700);
    // the coefficients; tap one to keep waves up to it
    const cTop = wide ? 228 : 214, cBase = wide ? h - 44 : h - 70, kk = (cBase - cTop - 46) / 3.244, mid = cTop + 16 + 2.008 * kk;
    const n = SIG_DCT.length, cw = (x1 - x0) / n, bw = Math.min(40, cw * 0.6);
    tag(ctx, T.coef, x0, cTop - 12, INK, 12.5, "left", 700);
    seg(ctx, x0, mid, x1, mid, "rgba(15,23,42,0.3)", 1);
    SIG_DCT.forEach((c, k) => {
      const x = x0 + (k + 0.5) * cw, hh = c * kk, on = k < K;
      ctx.fillStyle = on ? C.out : "rgba(139,147,161,0.45)";
      ctx.fillRect(x - bw / 2, hh >= 0 ? mid - hh : mid, bw, Math.max(1.5, Math.abs(hh)));
      tag(ctx, fmt(c, 3), x, hh >= 0 ? mid - hh - 10 : mid - hh + 11, on ? INK : MUTED, wide ? 11.5 : 11, "center", 700);
      tag(ctx, `c${k}`, x, cBase + 8, on ? C.out : MUTED, 11.5, "center", 700);
      f.add({ id: `c${k}`, x, y: (cTop + cBase) / 2, w: cw, hh: cBase - cTop + 20, tap: () => setK(k + 1) });
    });
    if (f.fresh) { const x = x0 + 1.5 * cw; grip(ctx, x, mid - (SIG_DCT[1] * kk) / 2, C.out, t, !f.reduce); tag(ctx, T.hint, x1, cTop - 12, rgba(C.out, 0.9), 12, "right", 600); }
    const ry = h - (wide ? 14 : 28);
    tag(ctx, `${T.K} ${K} · ${T.err} ${fmt(ps.err, 3)}`, wide ? x1 : 14, wide ? 18 : ry, K >= 3 ? C.gt : C.out, 13.5, wide ? "right" : "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={420}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.K} <b>{K}</b></span>
        <input type="range" min={1} max={8} step={1} value={K} onChange={(e) => setK(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

export function FastQuantFig() {
  const T = vlaFig.quant;
  const [gi, setGi] = useState(3);
  const g = GAMMA_STEPS[gi];
  const { ref, props } = useTableFig((ctx, w, h) => {
    const wide = w >= 620, fq = fastQuant(g);
    const x0 = wide ? 52 : 40, x1 = w - (wide ? 24 : 12);
    const curve = (x: number) => fq.q.reduce((s, q, k) => s + (q / g) * basis(k, x), 0);
    const { X } = sigChart(ctx, x0, x1, 36, wide ? 186 : 172, { curve, rec: fq.rec, label: T.orig, recLabel: T.rec });
    // the rounded integers
    const iy = wide ? 226 : 214;
    tag(ctx, `${T.ints} · γ = ${g}`, x0, iy - 22, INK, 12.5, "left", 700);
    const cw = (x1 - x0) / 8, chW = Math.min(56, cw - 6);
    fq.q.forEach((q, k) => {
      const nz = q !== 0;
      box(ctx, X(k) - chW / 2, iy - 13, chW, 26, nz ? rgba(C.out, 0.14) : "#ffffff", nz ? C.out : "rgba(15,23,42,0.18)", nz ? 1.6 : 1, 6);
      text(ctx, String(q).replace("-", "−"), X(k), iy + 0.5, nz ? C.out : "#a3a9b4", wide ? 13.5 : 12, "center", 700);
    });
    // where the zeros start, the tail BPE folds
    const last = fq.q.reduce((m, q, k) => (q !== 0 ? k : m), -1);
    if (last < 6) {
      const bx0 = X(last + 1) - chW / 2, bx1 = X(7) + chW / 2, by = iy + 22, tw = textWidth(ctx, T.tail, 11.5, 600);
      seg(ctx, bx0, by, bx0, by + 6, MUTED, 1.2); seg(ctx, bx0, by + 6, bx1, by + 6, MUTED, 1.2); seg(ctx, bx1, by, bx1, by + 6, MUTED, 1.2);
      const fits = (bx0 + bx1) / 2 + tw / 2 <= x1;
      wrapTag(ctx, T.tail, fits ? (bx0 + bx1) / 2 : x1, by + 22, Math.max(150, bx1 - bx0), MUTED, 11.5, 16, 600, fits ? "center" : "right");
    }
    const ry = h - (wide ? 16 : 30);
    const s1 = `${T.nonzero} ${fq.nonzero} / 8`, s2 = `${T.err} ${fmt(fq.err, 3)}`;
    if (wide) { tag(ctx, s1, x1 - textWidth(ctx, s2, 13.5, 800) - 26, 18, C.out, 13.5, "right", 800); tag(ctx, s2, x1, 18, fq.err > 0.1 ? C.bad : C.gt, 13.5, "right", 800); }
    else { tag(ctx, `${s1} · ${s2}`, 14, ry, fq.err > 0.1 ? C.bad : C.out, 12.5, "left", 800); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={345}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.gamma}>
        <span>{T.gamma}</span>
        {GAMMA_STEPS.map((m, i) => <button key={m} type="button" className={gi === i ? "on" : ""} onClick={() => setGi(i)}>{m}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · Four ways on the same fork: where they go, what one second costs */
/* ------------------------------------------------------------------ */

export function CostFig() {
  const T = vlaFig.cost;
  const [mi, setMi] = useState(1);
  const { ref, props } = useTableFig((ctx, w, h, t, f) => {
    const wide = w >= 620, m = COSTS[mi];
    const L = wide ? tableIn(16, 34, w * 0.4 - 16, h - 50) : tableIn(10, 30, w - 20, (w - 20) / 1.5);
    drawTable(ctx, L, { names: wide ? NAMES : undefined, clear: 1 });
    const reach = positions(OVER).slice(0, REACH + 1);
    if (m.hitsPot) {
      path(ctx, L, MEAN_RUN.path, C.out, 2.4, undefined, 2.4);
      const e = MEAN_RUN.path[MEAN_RUN.path.length - 1]; xMark(ctx, L.X(e[0]), L.Y(e[1]), 6);
      MEAN_RUN.path.slice(0, -1).forEach((q) => disc(ctx, L.X(q[0]), L.Y(q[1]), 3.6, C.cam, "#ffffff", 1));
      gripper(ctx, L, e, 0);
    } else {
      path(ctx, L, reach, C.out, 2.4);
      const every = m.reads === HZ ? 1 : HZ;
      reach.forEach((q, i) => { if (i % every === 0 && i < reach.length - 1) disc(ctx, L.X(q[0]), L.Y(q[1]), every === 1 ? 3.6 : 5, C.cam, "#ffffff", 1.2); });
      gripper(ctx, L, reach[reach.length - 1], 1);
    }
    // rows: one second of each method
    const rx = wide ? w * 0.42 : 12, rw = wide ? w - rx - 16 : w - 24, ry0 = wide ? 30 : L.y + L.h + 36, rh = wide ? (h - ry0 - 14) / 4 : 92;
    COSTS.forEach((c, i) => {
      const y = ry0 + i * rh, on = i === mi;
      if (on) box(ctx, rx - 6, y - 4, rw + 12, rh - 6, rgba(C.out, 0.08), rgba(C.out, 0.35), 1.2, 8);
      tag(ctx, T.methods[i], rx + 4, y + 12, on ? INK : MUTED, 13.5, "left", 800);
      tag(ctx, c.hitsPot ? T.hit : T.pick, rx + rw - 4, y + 12, c.hitsPot ? C.bad : C.gt, 12, "right", 700);
      // a one-second strip: ten step cells, a tick for every forward pass
      const sx0 = rx + 4, sx1 = rx + rw - 4, sy = y + 32, sh = 26, cell = (sx1 - sx0) / HZ;
      for (let s = 0; s < HZ; s++) { ctx.fillStyle = s % 2 ? "rgba(15,23,42,0.035)" : "rgba(15,23,42,0.06)"; ctx.fillRect(sx0 + s * cell, sy, cell, sh); }
      const ticks: { x: number; kind: "read" | "big" | "small" }[] = [];
      if (c.key === "reg") for (let s = 0; s < HZ; s++) ticks.push({ x: sx0 + s * cell + 3, kind: "read" });
      if (c.key === "tok") for (let s = 0; s < HZ; s++) for (let j = 0; j < 3; j++) ticks.push({ x: sx0 + s * cell + 3 + j * Math.min(8, cell / 4), kind: j === 0 ? "read" : "big" });
      if (c.key === "flow") { ticks.push({ x: sx0 + 3, kind: "read" }); for (let j = 0; j < c.small; j++) ticks.push({ x: sx0 + 3 + (j + 1) * Math.min(5, cell / 12), kind: "small" }); }
      if (c.key === "fast") for (let j = 0; j < c.big; j++) ticks.push({ x: sx0 + 3 + j * Math.min(7, cell / 9.5), kind: j === 0 ? "read" : "big" });
      ticks.forEach((tk) => {
        if (tk.kind === "read") { ctx.fillStyle = C.cam; ctx.fillRect(tk.x - 1.5, sy + 2, 3.2, sh - 4); }
        else if (tk.kind === "big") { ctx.fillStyle = rgba(C.cam, 0.6); ctx.fillRect(tk.x - 1, sy + 5, 2.2, sh - 10); }
        else { ctx.fillStyle = C.out; ctx.fillRect(tk.x - 1, sy + sh / 2 - 3, 2, 8); }
      });
      const cnt = wide ? `${T.big} ${c.big}${T.times} (${T.read} ${c.reads}) · ${T.small} ${c.small}${T.times}` : `${T.bigS} ${c.big}${T.times} (${T.readS} ${c.reads}) · ${T.smallS} ${c.small}${T.times}`;
      tag(ctx, cnt, rx + 4, sy + sh + 14, on ? INK : MUTED, wide ? 12 : 11, "left", 600);
      f.add({ id: `m${i}`, x: rx + rw / 2, y: y + rh / 2 - 4, w: rw + 12, hh: rh - 6, tap: () => setMi(i) });
    });
    const hy = Math.max(10, ry0 - 16);
    tag(ctx, T.sec, rx + 4, hy, MUTED, 11.5, "left", 600);
    if (f.fresh) tag(ctx, T.hint, rx + rw - 4, hy, rgba(C.out, 0.9), 11.5, "right", 600);
  });
  return <Figure canvasRef={ref} props={props} h={420} hm={672} />;
}

