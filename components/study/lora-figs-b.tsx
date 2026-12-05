"use client";

/** LoRA essay figures for 05 (rank-1 layers), 06 (what LoRA trains), 07 (training the branch), 08 (rank and α/r). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, fmt, grip, rgba, seg, tag, text, useFig } from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import meal from "./meal-grids.json";
import { loraFig } from "./lora-essay-copy";
import {
  B3_NOISY, TARGET_S, TASK_Y3, TIMES9, W3, X3, bestError, inkOf, layer, loraShare, matVec, noiseLike, outer, residual, stepsBelow, svd, trainLora, trainSide,
  truncate, type Mat, type Run, type Svd,
} from "./lora-essay-math";
import { LC, big, cap, grid, op, signedFill, useStamp, varrow, vbar } from "./lora-fig-util";

/** Relative error as a percentage with one decimal below 10%. */
const perc = (v: number) => (v < 0.0005 ? "0%" : `${(v * 100).toFixed(v < 0.1 ? 1 : 0)}%`);

/* ------------------------------------------------------------------ */
/* 05 · Adding rank-1 layers until the matrix comes back                */
/* ------------------------------------------------------------------ */

type Key = "times" | "meal" | "noise";
/** The table photo as ink: 1 minus the JPEG brightness of each of its 32 × 32 cells, so the white table is close to 0. */
const MEAL = inkOf(meal.rgb32.map((row) => row.map(([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b)));
const MATS: Record<Key, Mat> = { times: TIMES9, meal: MEAL, noise: noiseLike(MEAL) };
const SVDS: Record<Key, Svd> = { times: svd(MATS.times), meal: svd(MATS.meal), noise: svd(MATS.noise) };
const KEYS: Key[] = ["times", "meal", "noise"];

/** A matrix as a picture: the times table in amber, the photo as ink on paper, noise and single layers in signed colour. */
function heat(ctx: Ctx, x: number, y: number, S: number, M: Mat, kind: Key | "layer", scale: number) {
  const n = M.length, c = S / n;
  M.forEach((row, i) => row.forEach((v, j) => {
    if (kind === "times") ctx.fillStyle = rgba(LC.dw, 0.04 + 0.92 * clamp(v / scale, 0, 1));
    else if (kind === "meal") { const a = clamp(v / scale, 0, 1); ctx.fillStyle = `rgb(${Math.round(252 - 214 * a)},${Math.round(250 - 212 * a)},${Math.round(246 - 200 * a)})`; }
    else ctx.fillStyle = signedFill(v, scale);
    ctx.fillRect(x + j * c, y + i * c, c + 0.4, c + 0.4);
  }));
  ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.25)"; ctx.lineWidth = 1; ctx.strokeRect(x - 0.5, y - 0.5, S + 1, S + 1); ctx.restore();
}

export function LayersFig() {
  const T = loraFig.layers;
  const [key, setKey] = useState<Key>("times");
  const [k, setK] = useState(1);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const M = MATS[key], D = SVDS[key], n = M.length, kk = Math.min(k, n), wide = w >= 620;
    const scale = key === "times" ? 81 : key === "meal" ? 0.85 : Math.max(...M.flat().map(Math.abs)) * 0.8;
    const approx = truncate(D, kk), left = residual(D, kk);
    const S1 = wide ? 170 : Math.floor((w - 48) / 2), S2 = wide ? 230 : S1, S3 = wide ? 120 : 84;
    const x1 = wide ? 24 : 16, y1 = wide ? 44 : 34, x2 = wide ? x1 + S1 + 56 : x1 + S1 + 16, y2 = wide ? 44 : y1;
    cap(ctx, T.original, x1, y1 - 18, INK);
    heat(ctx, x1, y1, S1, M, key, scale);
    cap(ctx, `${T.sum} ${kk}${T.unit}`, x2, y2 - 18, LC.dw);
    heat(ctx, x2, y2, S2, approx, key, scale);
    if (wide) op(ctx, "≈", x1 + S1 + 28, y1 + S1 / 2, 24);
    // the layer just added
    const x3 = wide ? x2 + S2 + 60 : x1, y3 = wide ? 44 : y1 + S1 + 34;
    cap(ctx, kk > 0 ? `${T.layer} ${kk}${T.nth}` : T.none, x3, y3 - 18, MUTED, 12);
    if (kk > 0) {
      const L = layer(D, kk - 1);
      heat(ctx, x3, y3, S3, L, key === "times" ? "times" : "layer", key === "noise" ? scale : Math.max(...L.flat().map(Math.abs)));
      if (wide) op(ctx, "+", x3 - 30, y3 + S3 / 2, 22);
    } else { ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.2)"; ctx.setLineDash([4, 4]); ctx.strokeRect(x3, y3, S3, S3); ctx.restore(); }
    // readouts
    const rx = wide ? x3 : x3 + S3 + 18, ry = wide ? y3 + S3 + 34 : y3 + 4;
    tag(ctx, T.left, rx, ry, MUTED, 12, "left", 600);
    tag(ctx, perc(left), rx, ry + 26, left < 0.05 ? COLWIN : LC.dw, wide ? 26 : 22, "left", 800);
    tag(ctx, `${T.numbers} ${big(2 * n * kk)} / ${big(n * n)}`, rx, ry + 56, MUTED, 12, "left", 600);
    // singular values: one bar per layer, the ones already added in colour; drag across them
    const bx = wide ? x1 : 16, bw = wide ? x2 + S2 - x1 : w - 32, by = h - 30, bh = wide ? 58 : 50;
    tag(ctx, T.sigma, bx, by - bh - 14, MUTED, 12, "left", 700);
    const gw = bw / n, s1 = D.S[0] || 1;
    D.S.forEach((s, i) => {
      const hh = Math.max(1, (s / s1) * bh);
      ctx.save(); ctx.fillStyle = i < kk ? rgba(LC.dw, 0.88) : "rgba(15,23,42,0.16)"; ctx.fillRect(bx + i * gw + gw * 0.15, by - hh, gw * 0.7, hh); ctx.restore();
    });
    seg(ctx, bx, by + 0.5, bx + bw, by + 0.5, "rgba(15,23,42,0.3)", 1);
    const hx = bx + kk * gw;
    seg(ctx, hx, by - bh + 4, hx, by + 12, INK, 1.6);
    grip(ctx, hx, by + 12, LC.dw, t, F.fresh && !F.reduce);
    F.add({ id: "k", x: bx + bw / 2, y: by - bh / 2 + 8, w: bw + 24, hh: bh + 40, move: (px) => { const v = Math.round(clamp((px - bx) / gw, 0, n)); if (v !== k) setK(v); } });
    if (F.fresh) tag(ctx, T.hint, hx + 18, by + 12, LC.dw, 12, "left", 600);
  });
  const n = MATS[key].length;
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={420}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.matrix}>
        <span>{T.matrix}</span>
        {KEYS.map((kk) => <button key={kk} type="button" className={key === kk ? "on" : ""} onClick={() => { setKey(kk); setK((v) => Math.min(v, MATS[kk].length)); }}>{T.names[kk]}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.layers} <b>{Math.min(k, n)}</b></span>
        <input type="range" min={0} max={n} step={1} value={Math.min(k, n)} onChange={(e) => setK(Number(e.target.value))} />
      </label>
    </Figure>
  );
}
const COLWIN = "#0f9d6a";

/* ------------------------------------------------------------------ */
/* 06 · W is a full square; LoRA keeps only two thin strips             */
/* ------------------------------------------------------------------ */

const RS = [1, 2, 4, 8, 16, 32, 64];
const DS = [4096, 12288];

export function ShapesFig() {
  const T = loraFig.shapes;
  const [ri, setRi] = useState(3);
  const [di, setDi] = useState(0);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const r = RS[ri], d = DS[di], wide = w >= 620, share = loraShare(d, r);
    const el = F.reduce ? 9 : stamp(`${ri}-${di}`, t), g = clamp(el / 0.4, 0, 1);
    const S = wide ? 220 : 132, th = Math.max(1.5, S * (r / d));
    const wx = wide ? 40 : 16, wy = wide ? 64 : 48;
    cap(ctx, T.w, wx, wy - 22, LC.w);
    ctx.save(); ctx.fillStyle = rgba(LC.w, 0.72); ctx.fillRect(wx, wy, S, S); ctx.restore();
    text(ctx, T.frozen, wx + S / 2, wy + S / 2 - 10, "#ffffff", wide ? 15 : 13, "center", 800);
    text(ctx, `${big(d)} × ${big(d)}`, wx + S / 2, wy + S / 2 + 12, "rgba(255,255,255,0.9)", wide ? 13 : 11.5, "center", 700);
    op(ctx, "+", wx + S + (wide ? 34 : 18), wy + S / 2, 24);
    // the branch: B down the side, A across the top, and the square B·A would fill if it were ever built
    const bx = wx + S + (wide ? 66 : 34), ax = bx + th + 4, ay = wy - th - 4;
    ctx.save(); ctx.strokeStyle = rgba(LC.dw, 0.7); ctx.setLineDash([5, 4]); ctx.lineWidth = 1.4; ctx.strokeRect(ax, wy, S, S); ctx.restore();
    text(ctx, T.ba, ax + S / 2, wy + S / 2 - 10, LC.dw, wide ? 14 : 12.5, "center", 800);
    text(ctx, T.notBuilt, ax + S / 2, wy + S / 2 + 12, MUTED, wide ? 12.5 : 11.5, "center", 600);
    ctx.save(); ctx.fillStyle = rgba(LC.b, 0.9); ctx.fillRect(bx, wy, th, S * g); ctx.fillStyle = rgba(LC.a, 0.9); ctx.fillRect(ax, ay, S * g, th); ctx.restore();
    tag(ctx, `B: ${big(d)} × ${r}`, bx - 6, wy + S + 16, LC.b, 12.5, "left", 800);
    tag(ctx, `A: ${r} × ${big(d)}`, ax + S, ay - 14, LC.a, 12.5, "right", 800);
    if (th < 4) {
      seg(ctx, ax + 18, ay + th / 2, ax + 18, ay - 26, rgba(LC.a, 0.7), 1);
      tag(ctx, `${T.thick} r = ${r}`, ax + 24, ay - 30, LC.a, 12, "left", 700);
    }
    // counts, and the two counts as bars at the same scale
    const rx = wide ? ax + S + 46 : 16, ry = wide ? 76 : wy + S + 48, bwid = wide ? w - rx - 24 : w - 32;
    tag(ctx, T.frozenN, rx, ry, LC.w, 12.5, "left", 700);
    tag(ctx, big(d * d), rx, ry + 22, LC.w, wide ? 18 : 16, "left", 800);
    ctx.save(); ctx.fillStyle = rgba(LC.w, 0.55); ctx.fillRect(rx, ry + 38, bwid, 10); ctx.restore();
    tag(ctx, T.trainN, rx, ry + 72, LC.dw, 12.5, "left", 700);
    tag(ctx, big(2 * d * r), rx, ry + 94, LC.dw, wide ? 18 : 16, "left", 800);
    ctx.save(); ctx.fillStyle = LC.dw; ctx.fillRect(rx, ry + 110, Math.max(1.5, bwid * share * g), 10); ctx.restore();
    tag(ctx, `${T.ratio} ${(share * 100).toFixed(share < 0.01 ? 2 : 1)}%`, rx, ry + 144, INK, wide ? 16 : 14, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={420}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.r} <b>{RS[ri]}</b></span>
        <input type="range" min={0} max={RS.length - 1} step={1} value={ri} onChange={(e) => setRi(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.d}>
        <span>{T.d}</span>
        {DS.map((d, i) => <button key={d} type="button" className={di === i ? "on" : ""} onClick={() => setDi(i)}>{big(d)}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · Training: W frozen, B and A move, the branch fills the gap       */
/* ------------------------------------------------------------------ */

const RUN0 = trainSide(40, 0.2), RUN1 = trainSide(40, 0.2, B3_NOISY);
const LAST7 = RUN0.length - 1;
const col3 = (v: number[]): Mat => v.map((x) => [x]);

export function SideTrainFig() {
  const T = loraFig.side;
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [noisy, setNoisy] = useState(false);
  const A = useRef({ pos: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const dt = clamp(t - A.current.last, 0, 0.1);
    A.current.last = t;
    if (playing) {
      A.current.pos = Math.min(LAST7, A.current.pos + dt * (F.reduce ? 200 : 8));
      const s = Math.round(A.current.pos);
      if (s !== step) setStep(s);
      if (A.current.pos >= LAST7) setPlaying(false);
    } else A.current.pos = step;
    const run = noisy ? RUN1 : RUN0, S = run[step], S0 = run[0], wide = w >= 620;
    const cell = wide ? 44 : 30, wx = wide ? 30 : 14, wy = wide ? 84 : 62;
    cap(ctx, T.w, wx, wy - 22, LC.w);
    grid(ctx, wx, wy, cell, W3, { scale: 3, digits: 0, frame: LC.w, fs: wide ? 13 : 11 });
    tag(ctx, `${T.wChanged} 0 / 9`, wx, wy + 3 * cell + 16, LC.w, 12, "left", 700);
    op(ctx, "+", wx + 3 * cell + (wide ? 26 : 14), wy + 1.5 * cell, 22);
    // B·A laid out like 03: B down the side, A across the top
    const bx = wx + 3 * cell + (wide ? 52 : 28), gx = bx + cell + 6, ay = wy - cell - 6;
    const ring = (now: number, was: number, c: string) => (Math.abs(now - was) > 0.004 ? c : null);
    grid(ctx, bx, wy, cell, col3(S.B), { scale: 1.5, digits: 2, fs: wide ? 12 : 10.5, ring: (i) => ring(S.B[i], S0.B[i], LC.b), frame: LC.b });
    grid(ctx, gx, ay, cell, [S.A], { scale: 1.5, digits: 2, fs: wide ? 12 : 10.5, ring: (_i, j) => ring(S.A[j], S0.A[j], LC.a), frame: LC.a });
    tag(ctx, "B", bx + cell / 2, wy + 3 * cell + 14, LC.b, 13, "center", 800);
    tag(ctx, "A", gx - 12, ay + cell / 2, LC.a, 13, "right", 800);
    grid(ctx, gx, wy, cell, outer(S.B, S.A), { scale: 2, digits: wide ? 2 : 1, fs: wide ? 12 : 10.5, alpha: 0.85 });
    tag(ctx, T.ba, gx, wy + 3 * cell + 16, LC.dw, 12, "left", 700);
    // the followed input: what W gives, what the branch adds, what the task wants
    const ox = wide ? gx + 3 * cell + 120 : 70, base = wide ? h - 44 : h - 36, k = wide ? 30 : 22, gapX = wide ? 92 : 100;
    const y0 = matVec(W3, X3);
    cap(ctx, T.out, ox - 40, wide ? wy - 22 : base - 6.2 * k - 18, INK);
    seg(ctx, ox - gapX / 2, base, ox + gapX * 2.5, base, "rgba(15,23,42,0.3)", 1);
    y0.forEach((v, i) => {
      const x = ox + i * gapX, want = TASK_Y3[0][i];
      vbar(ctx, x, base, 26, v, k, rgba(LC.w, 0.5));
      seg(ctx, x - 22, base - want * k, x + 22, base - want * k, LC.target, 2.4, [5, 3]);
      varrow(ctx, x, base - v * k, base - S.out[i] * k, LC.dw, 3.4);
      tag(ctx, fmt(S.out[i], 2), x, base - Math.max(v, S.out[i], want) * k - 14, INK, 13, "center", 800);
      text(ctx, loraFig.outNames[i], x, base + 14, MUTED, 12, "center", 700);
    });
    const lx = wide ? wx : 16, ly = wide ? wy + 3 * cell + 50 : wy + 3 * cell + 40;
    tag(ctx, `step ${step} · loss ${fmt(S.loss, 3)}`, lx, ly, INK, wide ? 14 : 13, "left", 800);
    tag(ctx, step === 0 ? (noisy ? T.startNoisy : T.startZero) : T.going, lx, ly + 22, step === 0 && noisy ? LC.target : MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={470}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (step >= LAST7) setStep(0); setPlaying((p) => !p); }}>{playing ? T.pause : T.play}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.step} <b>{step}</b></span>
        <input type="range" min={0} max={LAST7} step={1} value={step} onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)); }} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.bStart}>
        <span>{T.bStart}</span>
        <button type="button" className={!noisy ? "on" : ""} onClick={() => { setNoisy(false); setPlaying(false); setStep(0); }}>{T.zero}</button>
        <button type="button" className={noisy ? "on" : ""} onClick={() => { setNoisy(true); setPlaying(false); setStep(0); }}>{T.noisy}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · Rank sets the floor, α/r sets the speed                          */
/* ------------------------------------------------------------------ */

const RANKS = [1, 2, 4, 8];
const RUNS_R: Run[] = RANKS.map((r) => trainLora(r, 1));
const SCALES = [0.5, 1, 2, 4, 8];
const RUNS_S: Run[] = SCALES.map((s) => trainLora(2, s));
const STEPS = 240, LOGMIN = -4, FLOOR = "#2a6fd6";

/** Loss curves on a log axis from 100% down to 0.01%. The chosen run is drawn up to `upto` of its steps. */
function lossChart(ctx: Ctx, x: number, y: number, cw: number, ch: number, runs: Run[], sel: number, upto: number, colors: string[], floor: number | null) {
  const X = (s: number) => x + (s / STEPS) * cw;
  const Y = (l: number) => y + ((0 - Math.log10(clamp(l, 1e-4, 1.2))) / -LOGMIN) * ch;
  ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.025)"; ctx.fillRect(x, y, cw, ch); ctx.restore();
  [1, 0.1, 0.01, 0.001, 0.0001].forEach((v) => {
    seg(ctx, x, Y(v), x + cw, Y(v), "rgba(15,23,42,0.08)", 1);
    text(ctx, v >= 0.01 ? `${v * 100}%` : `${(v * 100).toFixed(v >= 0.001 ? 1 : 2)}%`, x - 6, Y(v), MUTED, 11, "right", 600);
  });
  [0, 60, 120, 180, 240].forEach((s) => text(ctx, String(s), X(s), y + ch + 13, MUTED, 11, "center", 600));
  if (floor !== null) {
    const fy = floor < 1e-4 ? y + ch : Y(floor);
    seg(ctx, x, fy, x + cw, fy, FLOOR, 1.6, [6, 4]);
  }
  const line = (run: Run, color: string, lw: number, frac: number) => {
    const n = Math.max(2, Math.round(run.loss.length * frac));
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.beginPath();
    run.loss.slice(0, n).forEach((l, s) => { const px = X(s), py = run.diverged && s === run.loss.length - 1 ? y - 6 : Y(l); if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
    ctx.stroke(); ctx.restore();
  };
  runs.forEach((r, i) => { if (i !== sel) line(r, rgba(colors[i], 0.22), 1.4, 1); });
  line(runs[sel], colors[sel], 3, upto);
  return { X, Y };
}

const RCOL = ["#c27300", "#c27300", "#c27300", "#c27300"];

export function RankFloorFig() {
  const T = loraFig.rank;
  const [ri, setRi] = useState(0);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, r = RANKS[ri], run = RUNS_R[ri], floor = bestError(r);
    const el = F.reduce ? 9 : stamp(String(ri), t), upto = clamp(el / 1.1, 0, 1);
    const cx = wide ? 58 : 50, cy = 34, cw = wide ? w * 0.56 - 70 : w - 66, ch = wide ? h - 80 : 190;
    tag(ctx, T.loss, cx, 16, INK, 12.5, "left", 800);
    const { Y } = lossChart(ctx, cx, cy, cw, ch, RUNS_R, ri, upto, RCOL, floor);
    const fy = floor < 1e-4 ? cy + ch : Y(floor);
    tag(ctx, `${T.floor} ${perc(floor)}`, cx + cw - 4, fy - 12, FLOOR, 12.5, "right", 800);
    text(ctx, T.steps, cx + cw, cy + ch + 28, MUTED, 11.5, "right", 600);
    const last = run.loss[run.loss.length - 1];
    tag(ctx, `${T.final} ${perc(last)}`, cx + 8, cy + ch - 16, LC.dw, 13, "left", 800);
    // the target's layers: what a rank-r branch can hold, and what is left over
    const e2 = TARGET_S.map((s) => s * s), tot = e2.reduce((a, b) => a + b, 0);
    const bx = wide ? w * 0.6 + 10 : 16, bw = wide ? w - bx - 24 : w - 32, by = wide ? h - 60 : h - 40, bh = wide ? 170 : 110;
    tag(ctx, T.share, bx, by - bh - 22, INK, 12.5, "left", 800);
    const gw = bw / e2.length;
    e2.forEach((v, i) => {
      const hh = Math.max(1, (v / e2[0]) * bh), on = i < r;
      ctx.save(); ctx.fillStyle = on ? rgba(LC.dw, 0.88) : "rgba(15,23,42,0.18)"; ctx.fillRect(bx + i * gw + gw * 0.18, by - hh, gw * 0.64, hh); ctx.restore();
      text(ctx, perc(v / tot), bx + i * gw + gw / 2, by - hh - 10, on ? LC.dw : MUTED, 11, "center", 700);
    });
    seg(ctx, bx, by + 0.5, bx + bw, by + 0.5, "rgba(15,23,42,0.3)", 1);
    tag(ctx, `${T.held} ${r}${T.unit}`, bx, by + 16, LC.dw, 12, "left", 700);
    tag(ctx, `${T.rest} ${perc(floor)}`, bx + bw, by + 16, FLOOR, 12, "right", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={480}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.r}>
        <span>{T.r}</span>
        {RANKS.map((r, i) => <button key={r} type="button" className={ri === i ? "on" : ""} onClick={() => setRi(i)}>{r}</button>)}
      </div>
    </Figure>
  );
}

const SCOL = ["#94a3b8", "#c27300", "#c27300", "#c27300", "#e0314f"];

export function AlphaFig() {
  const T = loraFig.alpha;
  const [si, setSi] = useState(1);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, run = RUNS_S[si];
    const el = F.reduce ? 9 : stamp(String(si), t), upto = clamp(el / 1.1, 0, 1);
    const cx = wide ? 58 : 50, cy = 34, cw = w - cx - (wide ? 230 : 18), ch = wide ? h - 80 : h - 140;
    tag(ctx, T.loss, cx, 16, INK, 12.5, "left", 800);
    const { X, Y } = lossChart(ctx, cx, cy, cw, ch, RUNS_S, si, upto, SCOL.map((c, i) => (i === si ? (run.diverged ? LC.target : LC.dw) : c)), bestError(2));
    tag(ctx, `${T.floor} ${perc(bestError(2))}`, cx + cw - 4, Y(bestError(2)) + 14, FLOOR, 12, "right", 800);
    seg(ctx, cx, Y(0.1), cx + cw, Y(0.1), "rgba(15,23,42,0.3)", 1, [2, 3]);
    text(ctx, T.steps, cx + cw, cy + ch + 28, MUTED, 11.5, "right", 600);
    const s10 = stepsBelow(run, 0.1);
    if (run.diverged) {
      tag(ctx, T.diverged, X(run.loss.length) + 10, cy + 10, LC.target, 13.5, "left", 800);
    } else if (s10 >= 0 && upto > s10 / run.loss.length) {
      seg(ctx, X(s10), Y(0.1) - 8, X(s10), Y(0.1) + 8, LC.dw, 2);
      tag(ctx, `${s10} step`, X(s10) + 8, Y(0.1) - 14, LC.dw, 13, "left", 800);
    }
    const rx = wide ? cx + cw + 28 : cx, ry = wide ? cy + 10 : cy + ch + 52;
    tag(ctx, T.to10, rx, ry, INK, 12.5, "left", 800);
    SCALES.forEach((s, i) => {
      const r = RUNS_S[i], s1 = stepsBelow(r, 0.1), y = wide ? ry + 26 + i * 24 : ry + 22 + Math.floor(i / 3) * 20;
      const x = wide ? rx : rx + (i % 3) * 100;
      tag(ctx, `α/r ${fmt(s, s < 1 ? 1 : 0)}: ${r.diverged ? T.boom : `${s1} step`}`, x, y, i === si ? (r.diverged ? LC.target : LC.dw) : MUTED, 12, "left", i === si ? 800 : 600);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={420}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.scale}>
        <span>{T.scale}</span>
        {SCALES.map((s, i) => <button key={s} type="button" className={si === i ? "on" : ""} onClick={() => setSi(i)}>{fmt(s, s < 1 ? 1 : 0)}</button>)}
      </div>
    </Figure>
  );
}

