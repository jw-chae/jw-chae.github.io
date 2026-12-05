"use client";

/** CNN essay figures for 01 (one output cell), 02 (a whole feature map, edit the kernel), 03 (learning the nine numbers). */

import { useEffect, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { INK, MUTED, clamp, disc, fmt, grip, rgba, seg, tag, text, useFig } from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { cnnFig } from "./cnn-essay-copy";
import samples from "./meal-grids.json";
const CAT40_N = samples.gray40.length;
const CAT40 = samples.gray40.flat();
import {
  BAR_TRAIN, CAT_IMG, CAT_SPOTS, KERNELS, KERNEL_SEEDS, KERNEL_STEPS, WALK_KERNEL, WALK_KERNEL_H, conv, mapScale, nextWeight, predictBar, trainKernel,
  type Grid,
} from "./cnn-math";
import { BLUE, GREEN, LINE, ORANGE, RED, box, fillBox, grayOf, gridCells, lensLines, signedOf, weightCells } from "./cnn-figkit";

const CAT: Grid = { n: CAT40_N, d: CAT40 };
const MN = CAT40_N - 2;
const VMAP = conv(CAT, WALK_KERNEL);
const VS = mapScale(WALK_KERNEL);
/** The intro sweeps one row of windows across the middle of the 뚝배기 and stops on its right outline (value 2.17). */
const INTRO_ROW = 19, INTRO_END = 22;
const signCol = (v: number, quiet = 0.15) => (Math.abs(v) < quiet ? MUTED : v > 0 ? BLUE : RED);
const plus = (v: number) => (v > 0.005 ? `+${fmt(v)}` : fmt(v));

/* ------------------------------------------------------------------ */
/* 01 · Drag a magnifier over the meal; each spot writes one number     */
/* ------------------------------------------------------------------ */

export function ScanFig() {
  const T = cnnFig.scan;
  const pos = useRef({ r: INTRO_ROW, c: 0 });
  const seen = useRef<Uint8Array>(new Uint8Array(MN * MN));
  const run = useRef({ introWant: false, introT0: -1, introDone: false, sweepWant: 0, sweepSeen: 0, sweepT0: 0, sweeping: false, swept: 0 });
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.45);
  useEffect(() => { if (inView) run.current.introWant = true; }, [inView]);

  const mark = (r: number, c: number) => { seen.current[r * MN + c] = 1; };
  const moveTo = (r: number, c: number) => {
    const p = pos.current, n = Math.max(Math.abs(r - p.r), Math.abs(c - p.c));
    for (let s = 1; s <= n; s++) mark(Math.round(p.r + ((r - p.r) * s) / n), Math.round(p.c + ((c - p.c) * s) / n));
    mark(r, c);
    pos.current = { r, c };
  };

  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const R = run.current;
    if (R.sweepWant !== R.sweepSeen) { R.sweepSeen = R.sweepWant; R.sweepT0 = t; R.sweeping = true; R.swept = 0; R.introDone = true; }
    if (R.sweeping) {
      const k = f.reduce ? 1 : clamp((t - R.sweepT0) / 3.4, 0, 1), upto = Math.floor(k * (MN * MN - 1));
      for (let i = R.swept; i <= upto; i++) seen.current[i] = 1;
      R.swept = upto + 1;
      pos.current = { r: Math.floor(upto / MN), c: upto % MN };
      if (k >= 1) R.sweeping = false;
    } else if (R.introWant && !R.introDone) {
      if (!f.fresh) R.introDone = true;
      else {
        if (R.introT0 < 0) R.introT0 = t;
        const k = f.reduce ? 1 : clamp((t - R.introT0 - 0.5) / 2.8, 0, 1);
        moveTo(INTRO_ROW, Math.round(k * INTRO_END));
        if (k >= 1) R.introDone = true;
      }
    }

    const wide = w >= 620;
    const cell = wide ? Math.min((h - 74) / CAT40_N, (w - 262) / (CAT40_N + MN)) : (w - 36) / (CAT40_N + MN);
    const px = wide ? 24 : 12, py = wide ? 46 : 34, mx = w - (wide ? 24 : 12) - MN * cell, my = py + cell;
    tag(ctx, T.pic, px, py - 16, INK, wide ? 13 : 12, "left", 700);
    tag(ctx, T.map, mx + MN * cell, py - 16, INK, wide ? 13 : 12, "right", 700);
    gridCells(ctx, px, py, cell, CAT, grayOf);
    box(ctx, px, py, CAT40_N * cell, CAT40_N * cell, LINE, 1);
    fillBox(ctx, mx, my, MN * cell, MN * cell, "rgba(15,23,42,0.035)");
    const S = seen.current;
    for (let i = 0; i < MN * MN; i++) if (S[i]) {
      ctx.fillStyle = signedOf(VMAP.d[i], VS);
      ctx.fillRect(mx + (i % MN) * cell, my + Math.floor(i / MN) * cell, cell + 0.5, cell + 0.5);
    }
    box(ctx, mx, my, MN * cell, MN * cell, LINE, 1);

    // the window on the picture and the cell it writes
    const { r, c } = pos.current, wx = px + c * cell, wy = py + r * cell, ws = 3 * cell, v = VMAP.d[r * MN + c];
    const ox = mx + c * cell, oy = my + r * cell;
    box(ctx, ox - 1.5, oy - 1.5, cell + 3, cell + 3, ORANGE, 2);

    // the magnifier: the nine pixels under the window, the kernel's columns, the number
    const zc = wide ? 36 : 30, zx = wide ? (px + CAT40_N * cell + mx) / 2 - 1.5 * zc : 30, zy = wide ? py + 78 : py + CAT40_N * cell + 54;
    if (wide) lensLines(ctx, [wx, wy, ws, ws], [zx, zy, 3 * zc, 3 * zc]);
    if (wide) tag(ctx, T.lens, zx + 1.5 * zc, zy - 44, INK, 12.5, "center", 700);
    else tag(ctx, T.lens, zx + 3 * zc + 22, zy + 1.5 * zc - 30, INK, 12, "left", 700);
    for (let u = 0; u < 3; u++) for (let q = 0; q < 3; q++) {
      fillBox(ctx, zx + q * zc, zy + u * zc, zc - 1, zc - 1, grayOf(CAT.d[(r + u) * CAT40_N + c + q]));
    }
    box(ctx, zx + 1, zy + 1, zc - 3, 3 * zc - 3, RED, 2);
    box(ctx, zx + 2 * zc + 1, zy + 1, zc - 3, 3 * zc - 3, BLUE, 2);
    box(ctx, zx - 1, zy - 1, 3 * zc + 1, 3 * zc + 1, ORANGE, 2);
    T.cols.forEach((s, q) => tag(ctx, s, zx + (q + 0.5) * zc, zy - 16, [RED, MUTED, BLUE][q], 13, "center", 800));
    if (wide) {
      tag(ctx, `= ${fmt(v)}`, zx + 1.5 * zc, zy + 3 * zc + 34, signCol(v), 26, "center", 800);
      seg(ctx, zx + 1.5 * zc + 52, zy + 3 * zc + 34, ox - 4, oy + cell / 2, rgba(ORANGE, 0.4), 1, [3, 4]);
    } else {
      tag(ctx, `= ${fmt(v)}`, zx + 3 * zc + 22, zy + 1.5 * zc, signCol(v), 24, "left", 800);
    }

    box(ctx, wx, wy, ws, ws, ORANGE, wide ? 2.4 : 2);
    grip(ctx, wx + ws / 2, wy + ws / 2, ORANGE, t, f.fresh && R.introDone && !f.reduce);
    if (f.fresh && R.introDone) {
      if (wide) tag(ctx, T.hint, wx + ws, wy - 18, ORANGE, 12, "right", 700);
      else tag(ctx, T.hint, px, py + CAT40_N * cell + 14, ORANGE, 12, "left", 700);
    }
    f.add({
      id: "win", x: wx + ws / 2, y: wy + ws / 2, r: Math.max(26, ws),
      move: (qx, qy) => {
        R.introDone = true; R.sweeping = false;
        moveTo(clamp(Math.round((qy - py) / cell - 1.5), 0, MN - 1), clamp(Math.round((qx - px) / cell - 1.5), 0, MN - 1));
      },
    });

    const ly = wide ? my + MN * cell + 18 : zy + 3 * zc + 26;
    tag(ctx, T.plus, wide ? mx : 16, ly, BLUE, 12, "left", 600);
    tag(ctx, T.minus, wide ? mx + MN * cell : w - 16, ly, RED, 12, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={424} hm={392} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { run.current.sweepWant += 1; }}>{T.sweep}</button>
        <button type="button" onClick={() => { seen.current.fill(0); run.current.sweeping = false; run.current.introDone = true; }}>{T.clear}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · Inside one window: three rows of right − left, laid end to end   */
/* ------------------------------------------------------------------ */

const SUM_LO = -1.5, SUM_HI = 2.2;

function arrowH(ctx: Ctx, x1: number, x2: number, y: number, color: string, lw = 3) {
  const d = x2 - x1;
  if (Math.abs(d) < 2) { disc(ctx, x1, y, 2.5, color); return; }
  const head = Math.min(Math.abs(d) * 0.6, 9), s = Math.sign(d);
  seg(ctx, x1, y, x2 - s * head * 0.8, y, color, lw, undefined, "round");
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y); ctx.lineTo(x2 - s * head, y - head * 0.55); ctx.lineTo(x2 - s * head, y + head * 0.55);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function CellMathFig() {
  const T = cnnFig.cell;
  const [spot, setSpot] = useState(0);
  const [dim, setDim] = useState(false);
  const pos = useRef<number[]>([...CAT_SPOTS[0]]);
  const dimT = useRef({ v: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const D = dimT.current, dt = clamp(t - D.last, 0, 0.1), target = dim ? 1 : 0;
    D.last = t;
    D.v = f.reduce ? target : D.v + (target - D.v) * Math.min(1, dt * 5);
    if (Math.abs(D.v - target) < 0.002) D.v = target;
    const off = -0.1 * D.v, px9 = (i: number) => CAT_IMG.d[i] + off;
    const [r, c] = pos.current;
    const wide = w >= 620;

    // the 9×9 picture with the window
    const pc = wide ? 36 : 30, px = wide ? 28 : (w - 9 * pc) / 2, py = wide ? 50 : 34;
    tag(ctx, T.pic, px, py - 18, INK, 12.5, "left", 700);
    for (let i = 0; i < 81; i++) fillBox(ctx, px + (i % 9) * pc + 0.5, py + Math.floor(i / 9) * pc + 0.5, pc - 1, pc - 1, grayOf(px9(i)));
    const wx = px + c * pc, wy = py + r * pc;
    box(ctx, wx + 2, wy + 2, pc - 4, 3 * pc - 4, RED, 2);
    box(ctx, wx + 2 * pc + 2, wy + 2, pc - 4, 3 * pc - 4, BLUE, 2);
    for (let u = 0; u < 3; u++) for (let q = 0; q < 3; q++) {
      const v = px9((r + u) * 9 + c + q);
      text(ctx, v.toFixed(2), wx + (q + 0.5) * pc, wy + (u + 0.5) * pc, v > 0.55 ? INK : "#ffffff", 11, "center", 600);
    }
    box(ctx, wx - 1, wy - 1, 3 * pc + 2, 3 * pc + 2, ORANGE, 2.6);
    // the grip sits above the window, or below it when the window touches the top row (the title is up there)
    const gy = r > 0 ? wy - 12 : wy + 3 * pc + 12;
    grip(ctx, wx + 1.5 * pc, gy, ORANGE, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, wx + 1.5 * pc - 16, r > 0 ? wy - 34 : gy + 22, ORANGE, 12, "right", 700);
    f.add({
      id: "win", x: wx + 1.5 * pc, y: wy + 1.5 * pc, w: 3 * pc, hh: 3 * pc,
      move: (qx, qy) => {
        const nc = clamp(Math.round((qx - px) / pc - 1.5), 0, 6), nr = clamp(Math.round((qy - py) / pc - 1.5), 0, 6);
        pos.current = [nr, nc];
        const k = CAT_SPOTS.findIndex(([a, b]) => a === nr && b === nc);
        if (k !== spot) setSpot(k);
      },
    });

    // three rows: left pixel, right pixel, the arrow between them is right − left
    const x0 = wide ? px + 9 * pc + 56 : 14, U = wide ? 120 : (w - 40) / (SUM_HI - SUM_LO);
    const ax = wide ? x0 + 86 : x0 + 74, rowY = (u: number) => (wide ? py + 40 + u * 62 : py + 9 * pc + 56 + u * 46);
    tag(ctx, "0", ax, rowY(0) - 26, MUTED, 11.5, "center", 600);
    tag(ctx, "1", ax + U, rowY(0) - 26, MUTED, 11.5, "center", 600);
    tag(ctx, T.axis, ax + U / 2, rowY(0) - 26, MUTED, 11.5, "center", 600);
    const diffs: number[] = [];
    for (let u = 0; u < 3; u++) {
      const y = rowY(u), L = px9((r + u) * 9 + c), M = px9((r + u) * 9 + c + 1), Rr = px9((r + u) * 9 + c + 2), d = Rr - L;
      diffs.push(d);
      tag(ctx, T.rows[u], x0, y, MUTED, 12.5, "left", 600);
      seg(ctx, ax, y, ax + U, y, "rgba(15,23,42,0.14)", 1);
      seg(ctx, ax, y - 4, ax, y + 4, "rgba(15,23,42,0.25)", 1);
      seg(ctx, ax + U, y - 4, ax + U, y + 4, "rgba(15,23,42,0.25)", 1);
      disc(ctx, ax + U * M, y, 4, "#ffffff", "rgba(91,100,116,0.6)", 1.3);
      arrowH(ctx, ax + U * L, ax + U * Rr - Math.sign(d) * 7, y, rgba(signCol(d, 0.03), 0.85), 3);
      disc(ctx, ax + U * L, y, 6, "#ffffff", RED, 2.4);
      disc(ctx, ax + U * Rr, y, 6, BLUE);
      tag(ctx, plus(d), ax + U + 22, y, signCol(d, 0.03), 14, "left", 800);
    }
    // legend for the dots
    const lgY = rowY(2) + (wide ? 36 : 30);
    disc(ctx, x0 + 6, lgY, 5, "#ffffff", RED, 2.2);
    tag(ctx, T.left, x0 + 16, lgY, MUTED, 11.5, "left", 600);
    const lx2 = x0 + (wide ? 124 : 112);
    disc(ctx, lx2 + 6, lgY, 5, BLUE);
    tag(ctx, T.right, lx2 + 16, lgY, MUTED, 11.5, "left", 600);
    if (wide) {
      disc(ctx, lx2 + 140, lgY, 4, "#ffffff", "rgba(91,100,116,0.6)", 1.3);
      tag(ctx, T.mid, lx2 + 150, lgY, MUTED, 11.5, "left", 600);
    }

    // the three arrows laid tip to tail on one number line
    const sy = lgY + (wide ? 46 : 40), sx = (v: number) => (wide ? x0 : 20) + (v - SUM_LO) * U;
    tag(ctx, T.sum, wide ? x0 : 14, sy - 22, INK, 12.5, "left", 700);
    seg(ctx, sx(SUM_LO), sy + 30, sx(SUM_HI), sy + 30, "rgba(15,23,42,0.18)", 1);
    for (let k = Math.ceil(SUM_LO); k <= Math.floor(SUM_HI); k++) {
      seg(ctx, sx(k), sy + 26, sx(k), sy + 34, "rgba(15,23,42,0.3)", 1);
      tag(ctx, k === 0 ? "0" : fmt(k, 0), sx(k), sy + 46, MUTED, 11, "center", 600);
    }
    let at = 0;
    diffs.forEach((d, u) => { arrowH(ctx, sx(at), sx(at + d), sy + u * 9 - 2, rgba(signCol(d, 0.03), 0.75), 2.6); at += d; });
    const sum = at;
    arrowH(ctx, sx(0), sx(sum), sy + 30, signCol(sum, 0.15), 4);
    const big = `${T.out} ${fmt(sum)}`;
    if (wide) tag(ctx, big, w - 28, sy + 2, signCol(sum, 0.15), 24, "right", 800);
    else tag(ctx, big, w - 14, sy - 22, signCol(sum, 0.15), 18, "right", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={620}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.spot}>
        <span>{T.spot}</span>
        {T.spots.map((s, i) => (
          <button key={s} type="button" className={spot === i ? "on" : ""} onClick={() => { pos.current = [...CAT_SPOTS[i]]; setSpot(i); }}>{s}</button>
        ))}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.light}>
        <span>{T.light}</span>
        {T.lights.map((s, i) => <button key={s} type="button" className={dim === (i === 1) ? "on" : ""} onClick={() => setDim(i === 1)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Edit the nine numbers; the whole feature map answers at once    */
/* ------------------------------------------------------------------ */

const PRESETS: number[][] = [WALK_KERNEL, WALK_KERNEL_H, [...KERNELS.blur], [...KERNELS.sharpen]];

export function KernelEditFig() {
  const T = cnnFig.kernel;
  const k = useRef<number[]>([...WALK_KERNEL]);
  const [preset, setPreset] = useState(0);
  const cache = useRef<{ key: string; map: Grid }>({ key: WALK_KERNEL.join(","), map: VMAP });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const K = k.current, key = K.join(",");
    if (cache.current.key !== key) cache.current = { key, map: conv(CAT, K) };
    const map = cache.current.map, sum = K.reduce((a, b) => a + b, 0), bright = preset === 2 || preset === 3, sc = mapScale(K);
    const color = (v: number) => (bright ? grayOf(v / sum) : signedOf(v, sc));
    const wide = w >= 620;
    const kc = wide ? 60 : 42, kx = wide ? 28 : 14, ky = wide ? 92 : 52;
    const pc = wide ? 7.2 : (w - kx - 3 * kc - 30) / CAT40_N;
    const picX = wide ? kx + 3 * kc + 54 : kx + 3 * kc + 18, picY = wide ? 50 : 52;
    const mc = wide ? pc : Math.min(8, (w - 28) / MN);
    const mapX = wide ? w - 28 - MN * mc : (w - MN * mc) / 2, mapY = wide ? picY + pc : picY + CAT40_N * pc + 40;

    tag(ctx, T.kernel, kx, ky - 22, INK, 13, "left", 700);
    weightCells(ctx, kx, ky, kc, K, 1.5, 2, wide ? 15 : 13);
    K.forEach((_, i) => f.add({
      id: `k${i}`, x: kx + (i % 3 + 0.5) * kc, y: ky + (Math.floor(i / 3) + 0.5) * kc, w: kc, hh: kc,
      tap: () => {
        k.current[i] = nextWeight(k.current[i]);
        const match = PRESETS.findIndex((p) => p.every((v, j) => Math.abs(v - k.current[j]) < 1e-9));
        setPreset(match);
      },
    }));
    if (f.fresh) grip(ctx, kx + 3 * kc, ky + 3 * kc, ORANGE, t, !f.reduce);
    tag(ctx, `${T.sum} ${fmt(sum)}`, kx, ky + 3 * kc + 18, MUTED, 12, "left", 600);
    if (wide) tag(ctx, T.tap, kx, ky + 3 * kc + 40, f.fresh ? ORANGE : MUTED, 11.5, "left", 600);
    else tag(ctx, T.tap, 14, mapY + MN * mc + 18, f.fresh ? ORANGE : MUTED, 11.5, "left", 600);

    tag(ctx, T.pic, picX, picY - 16, INK, wide ? 13 : 12, "left", 700);
    gridCells(ctx, picX, picY, pc, CAT, grayOf);
    box(ctx, picX, picY, CAT40_N * pc, CAT40_N * pc, LINE, 1);

    tag(ctx, T.map, wide ? mapX + MN * mc : mapX, (wide ? picY : mapY) - 16, INK, 13, wide ? "right" : "left", 700);
    gridCells(ctx, mapX, mapY, mc, map, color);
    box(ctx, mapX, mapY, MN * mc, MN * mc, LINE, 1);
    const legend = bright ? T.bright : T.signed;
    if (wide) tag(ctx, legend, mapX + MN * mc, mapY + MN * mc + 18, MUTED, 12, "right", 600);
    else tag(ctx, legend, mapX + MN * mc, mapY - 16, MUTED, 11.5, "right", 600);
    if (wide) {
      const ax = picX + CAT40_N * pc + 14, bx = mapX - 14, ay = picY + (CAT40_N * pc) / 2;
      seg(ctx, ax, ay, bx - 6, ay, "rgba(15,23,42,0.35)", 1.6);
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.35)"; ctx.beginPath();
      ctx.moveTo(bx, ay); ctx.lineTo(bx - 9, ay - 5); ctx.lineTo(bx - 9, ay + 5); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={392} hm={616}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pick}>
        <span>{T.pick}</span>
        {T.presets.map((s, i) => (
          <button key={s} type="button" className={preset === i ? "on" : ""} onClick={() => { k.current = [...PRESETS[i]]; setPreset(i); }}>{s}</button>
        ))}
        {preset < 0 ? <span>{T.custom}</span> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · Training: scrub the steps, watch nine numbers find a pattern    */
/* ------------------------------------------------------------------ */

const HIST = KERNEL_SEEDS.map((s) => trainKernel(s));
const LOSS_TOP = 0.8;

export function TrainFig() {
  const T = cnnFig.train;
  const [seed, setSeed] = useState(0);
  const [step, setStep] = useState(0);
  const play = useRef({ on: false, t0: -1, from: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const P = play.current;
    if (P.on) {
      if (P.t0 < 0) P.t0 = t;
      const s = Math.min(KERNEL_STEPS, Math.floor(P.from + (t - P.t0) * 24));
      if (s !== step) setStep(s);
      if (s >= KERNEL_STEPS) P.on = false;
    }
    const hist = HIST[seed], snap = hist[step];
    const wide = w >= 620;

    // the kernel
    const kc = wide ? 50 : 36, kx = wide ? 28 : 12, ky = wide ? 92 : 56;
    tag(ctx, T.kernel, kx, ky - 22, INK, 13, "left", 700);
    weightCells(ctx, kx, ky, kc, snap.k, 2.2, 2, wide ? 13 : 11);
    tag(ctx, `${T.step} ${step}`, kx, ky + 3 * kc + 20, ORANGE, 14, "left", 800);

    // the loss curve, scrubbable
    const cx0 = wide ? 236 : kx + 3 * kc + 34, cx1 = wide ? 520 : w - 18, cy0 = wide ? 70 : 50, cy1 = wide ? 286 : 172;
    const X = (s: number) => cx0 + ((cx1 - cx0) * s) / KERNEL_STEPS, Y = (l: number) => cy1 - ((cy1 - cy0) * Math.min(l, LOSS_TOP)) / LOSS_TOP;
    tag(ctx, T.loss, cx0, cy0 - 22, INK, 13, "left", 700);
    seg(ctx, cx0, cy1, cx1, cy1, "rgba(15,23,42,0.25)", 1);
    seg(ctx, cx0, cy0, cx0, cy1, "rgba(15,23,42,0.25)", 1);
    tag(ctx, "0", cx0, cy1 + 14, MUTED, 11, "center", 600);
    tag(ctx, `${KERNEL_STEPS}`, cx1, cy1 + 14, MUTED, 11, "center", 600);
    ctx.save();
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(15,23,42,0.18)"; ctx.lineWidth = 2; ctx.beginPath();
    hist.forEach((sn, s) => (s ? ctx.lineTo(X(s), Y(sn.loss)) : ctx.moveTo(X(s), Y(sn.loss))));
    ctx.stroke();
    ctx.strokeStyle = RED; ctx.lineWidth = 2.6; ctx.beginPath();
    hist.slice(0, step + 1).forEach((sn, s) => (s ? ctx.lineTo(X(s), Y(sn.loss)) : ctx.moveTo(X(s), Y(sn.loss))));
    ctx.stroke();
    ctx.restore();
    const gx = X(step), gy = Y(snap.loss);
    seg(ctx, gx, cy0, gx, cy1, "rgba(194,115,0,0.35)", 1, [3, 3]);
    disc(ctx, gx, gy, 5, RED);
    grip(ctx, gx, gy, ORANGE, t, f.fresh && !f.reduce && !P.on);
    tag(ctx, fmt(snap.loss), gx + (step > 60 ? -12 : 12), gy - 16, RED, 13.5, step > 60 ? "right" : "left", 800);
    if (f.fresh && !P.on && step === 0) tag(ctx, T.hint, gx + 16, gy + 22, ORANGE, 12, "left", 700);
    f.add({
      id: "scrub", x: (cx0 + cx1) / 2, y: (cy0 + cy1) / 2, w: cx1 - cx0 + 24, hh: cy1 - cy0 + 24,
      move: (qx) => { P.on = false; const s = Math.round(clamp((qx - cx0) / (cx1 - cx0), 0, 1) * KERNEL_STEPS); if (s !== step) setStep(s); },
    });

    // the sixteen training pictures, each with the window that gave its largest value and its p(vertical)
    const tc = wide ? 5 : 4, tw = 8 * tc;
    const pitchX = wide ? 60 : (w - 24) / 8, gx0 = wide ? 574 : 12 + (pitchX - tw) / 2;
    const rowTop = (g: number, rr: number) => (wide ? 70 + g * 150 + rr * 64 : 232 + g * 92);
    [T.vert, T.hori].forEach((s, g) => tag(ctx, s, wide ? gx0 : 12, rowTop(g, 0) - 16, INK, 12.5, "left", 700));
    BAR_TRAIN.forEach(({ x, y }, i) => {
      const g = y ? 0 : 1, j = i % 8, rr = wide ? Math.floor(j / 4) : 0, cc = wide ? j % 4 : j;
      const tx = gx0 + cc * pitchX, ty = rowTop(g, rr);
      for (let q = 0; q < 64; q++) fillBox(ctx, tx + (q % 8) * tc, ty + Math.floor(q / 8) * tc, tc, tc, grayOf(x.d[q]));
      const pr = predictBar(x, snap), ar = Math.floor(pr.at / 6), ac = pr.at % 6;
      box(ctx, tx + ac * tc - 0.5, ty + ar * tc - 0.5, 3 * tc + 1, 3 * tc + 1, ORANGE, 1.6);
      const ok = y ? pr.p > 0.5 : pr.p < 0.5;
      fillBox(ctx, tx, ty + tw + 4, tw, 5, "rgba(15,23,42,0.08)");
      fillBox(ctx, tx, ty + tw + 4, tw * pr.p, 5, ok ? GREEN : RED);
      seg(ctx, tx + tw / 2, ty + tw + 2, tx + tw / 2, ty + tw + 11, "rgba(15,23,42,0.35)", 1);
    });
    const ny = wide ? cy1 + 38 : rowTop(1, 0) + tw + 30;
    tag(ctx, T.p, wide ? cx0 : 12, ny, MUTED, 11.5, "left", 600);
    tag(ctx, T.window, wide ? cx0 : 12, ny + 18, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={372} hm={420}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.step} <b>{step}</b></span>
        <input type="range" min={0} max={KERNEL_STEPS} step={1} value={step} onChange={(e) => { play.current.on = false; setStep(Number(e.target.value)); }} />
      </label>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { play.current = { on: true, t0: -1, from: step >= KERNEL_STEPS ? 0 : step }; if (step >= KERNEL_STEPS) setStep(0); }}>{T.play}</button>
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.seed}>
        <span>{T.seed}</span>
        {T.seeds.map((s, i) => <button key={s} type="button" className={seed === i ? "on" : ""} onClick={() => setSeed(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · The kernel learned from bars, laid on the meal photo            */
/* ------------------------------------------------------------------ */

const LEARNED = [WALK_KERNEL, HIST[0][KERNEL_STEPS].k, HIST[1][KERNEL_STEPS].k];
const LEARNED_MAPS = LEARNED.map((k) => conv(CAT, k));

export function LearnedFig() {
  const T = cnnFig.learned;
  const [pick, setPick] = useState(1);
  const { ref, props } = useFig((ctx, w) => {
    const K = LEARNED[pick], map = LEARNED_MAPS[pick], sc = mapScale(K);
    const wide = w >= 620;
    const kc = wide ? 46 : 32, kx = wide ? 28 : 12, ky = wide ? 110 : 58;
    tag(ctx, T.kernel, kx, ky - 22, INK, 13, "left", 700);
    weightCells(ctx, kx, ky, kc, K, pick ? 2.2 : 1.5, pick ? 1 : 2, wide ? 13 : 11);
    const pc = wide ? 6.6 : Math.min(4.5, (w - kx - 3 * kc - 30) / CAT40_N), picX = wide ? kx + 3 * kc + 50 : kx + 3 * kc + 18, picY = wide ? 50 : 52;
    tag(ctx, T.pic, picX, picY - 16, INK, wide ? 13 : 12, "left", 700);
    gridCells(ctx, picX, picY, pc, CAT, grayOf);
    box(ctx, picX, picY, CAT40_N * pc, CAT40_N * pc, LINE, 1);
    const mc = wide ? pc : Math.min(6.8, (w - 28) / MN), mapX = wide ? w - 28 - MN * mc : (w - MN * mc) / 2, mapY = wide ? picY + pc : picY + CAT40_N * pc + 40;
    tag(ctx, T.map, wide ? mapX + MN * mc : mapX, (wide ? picY : mapY) - 16, INK, 13, wide ? "right" : "left", 700);
    gridCells(ctx, mapX, mapY, mc, map, (v) => signedOf(v, sc));
    box(ctx, mapX, mapY, MN * mc, MN * mc, LINE, 1);
    if (wide) {
      const ax = picX + CAT40_N * pc + 14, bx = mapX - 14, ay = picY + (CAT40_N * pc) / 2;
      seg(ctx, ax, ay, bx - 6, ay, "rgba(15,23,42,0.35)", 1.6);
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.35)"; ctx.beginPath();
      ctx.moveTo(bx, ay); ctx.lineTo(bx - 9, ay - 5); ctx.lineTo(bx - 9, ay + 5); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={556}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pick}>
        <span>{T.pick}</span>
        {T.picks.map((s, i) => <button key={s} type="button" className={pick === i ? "on" : ""} onClick={() => setPick(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}
