"use client";

/** CNN essay figures for 04 (one kernel everywhere), 05 (stride and padding), 06 (poke one pixel), 07 (receptive field). */

import { useRef, useState } from "react";
import { INK, MUTED, chip, clamp, disc, grip, pct, rgba, seg, tag, text, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { cnnFig } from "./cnn-essay-copy";
import samples from "./meal-grids.json";
import {
  CAT_IMG, KERNELS, KERNEL_SEEDS, KERNEL_STEPS, barAt, conv, outSize, pokeAt, predictBar, predictDense, rfSteps, trainDense, trainKernel,
  type Grid,
} from "./cnn-math";
import { BLUE, GREEN, LINE, ORANGE, RED, box, fillBox, grayOf, gridCells, signedOf, useStamp } from "./cnn-figkit";

/* ------------------------------------------------------------------ */
/* 04 · Slide the bar: a position-bound neuron forgets, a kernel doesn't */
/* ------------------------------------------------------------------ */

const DENSE = trainDense();
const KA = trainKernel(KERNEL_SEEDS[0])[KERNEL_STEPS];
const BAR_MIN = 1, BAR_MAX = 6, TRAIN_COLS = [1, 4];

export function ShiftFig() {
  const T = cnnFig.shift;
  const start = useRef(2);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const s = start.current, x = barAt(s), pd = predictDense(x, DENSE), pc = predictBar(x, KA);
    const wide = w >= 620;
    const c1 = wide ? 30 : 25, px = wide ? 28 : (w - 8 * c1) / 2, py = wide ? 58 : 36;
    tag(ctx, T.pic, px, py - 18, INK, 12.5, "left", 700);
    gridCells(ctx, px, py, c1, x, grayOf, 1);
    // where the training bars were
    const bx0 = px + TRAIN_COLS[0] * c1, bx1 = px + (TRAIN_COLS[1] + 1) * c1, by = py + 8 * c1 + 10;
    seg(ctx, bx0 + 1, by, bx1 - 1, by, GREEN, 3, undefined, "round");
    tag(ctx, T.trained, (bx0 + bx1) / 2, by + 15, GREEN, 11.5, "center", 600);
    const gx = px + (s + 1) * c1, gy = py + 4 * c1;
    grip(ctx, gx, gy, ORANGE, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, px + 8 * c1, py - 18, ORANGE, 12, "right", 700);
    f.add({ id: "bar", x: gx, y: gy, w: 3 * c1, hh: 8 * c1, move: (qx) => { start.current = clamp(Math.round((qx - px) / c1 - 1), BAR_MIN, BAR_MAX); } });

    // the dense neuron: one weight per pixel, the bar's pixels outlined on it
    const c2 = wide ? 22 : 15, dx = wide ? px + 8 * c1 + 64 : 14, dy = wide ? py + 4 : by + 62;
    tag(ctx, T.fc, dx, dy - 18, INK, 12.5, "left", 700);
    gridCells(ctx, dx, dy, c2, { n: 8, d: DENSE.w }, (v) => signedOf(v, 1), 1);
    box(ctx, dx + s * c2, dy, 2 * c2, 8 * c2, ORANGE, 2);
    if (wide) tag(ctx, T.dense, dx, dy + 8 * c2 + 16, MUTED, 11.5, "left", 600);

    // the kernel slid everywhere: its feature map, the largest value outlined
    const c3 = wide ? 22 : 15, kx = wide ? dx + 8 * c2 + 56 : w - 14 - 6 * c3, ky = dy;
    tag(ctx, T.cv, kx, ky - 18, INK, 12.5, "left", 700);
    gridCells(ctx, kx, ky, c3, pc.map, (v) => signedOf(v, 3.5), 1);
    pc.map.d.forEach((v, i) => { if (v > pc.m - 1e-9) box(ctx, kx + (i % 6) * c3 - 1, ky + Math.floor(i / 6) * c3 - 1, c3 + 2, c3 + 2, ORANGE, 2.2); });
    if (wide) tag(ctx, T.conv, kx, ky + 6 * c3 + 16, MUTED, 11.5, "left", 600);

    // the two answers
    const barX = wide ? dx : 14, barW = wide ? w - dx - 32 : w - 28, y1 = wide ? dy + 8 * c2 + 70 : dy + 8 * c2 + 46;
    const col = (p: number) => (p > 0.5 ? GREEN : RED);
    tagBar(ctx, barX, y1, barW, pd, col(pd), `${T.fc}: ${T.p}`);
    tagBar(ctx, barX, y1 + 52, barW, pc.p, col(pc.p), `${T.cv}: ${T.p}`);
  });
  return <Figure canvasRef={ref} props={props} h={392} hm={560} />;
}

function tagBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, p: number, color: string, label: string) {
  fillBox(ctx, x, y, w, 12, "rgba(15,23,42,0.07)");
  fillBox(ctx, x, y, w * clamp(p, 0, 1), 12, color);
  seg(ctx, x + w / 2, y - 3, x + w / 2, y + 15, "rgba(15,23,42,0.3)", 1);
  tag(ctx, label, x, y - 12, INK, 12.5, "left", 700);
  tag(ctx, p < 0.1 ? `${(p * 100).toFixed(1)}%` : pct(p), x + w, y - 12, color, 14, "right", 800);
}

/* ------------------------------------------------------------------ */
/* 05 · Padding and stride: the window's stops and the output's size    */
/* ------------------------------------------------------------------ */

export function StrideFig() {
  const T = cnnFig.stride;
  const [pad, setPad] = useState(0);
  const [stride, setStride] = useState(1);
  const win = useRef({ i: 0, j: 0, manual: false, key: "" });
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const P = pad, S = stride, NP = 9 + 2 * P, O = outSize(9, 3, P, S), key = `${P}${S}`;
    const out = conv(CAT_IMG, [...KERNELS.blur], S, P);
    const W = win.current;
    if (W.key !== key) { W.key = key; W.manual = false; W.i = 0; W.j = 0; }
    const el = stamp(key, t), shown = f.reduce ? O * O : Math.min(O * O, Math.floor((el / 2.2) * O * O) + 1);
    if (!W.manual) { W.i = Math.floor((shown - 1) / O); W.j = (shown - 1) % O; }
    const wide = w >= 620;
    const c = wide ? 30 : Math.floor((w - 44) / 20), ix = wide ? 28 : 14, iy = wide ? 56 : 36;
    const ox = wide ? ix + 11 * c + 90 : w - 14 - 9 * c, oy = iy + c;

    tag(ctx, `${T.input} ${NP}×${NP}`, ix, iy - 18, INK, 12.5, "left", 700);
    for (let r = 0; r < NP; r++) for (let q = 0; q < NP; q++) {
      const x0 = ix + q * c, y0 = iy + r * c, inside = r >= P && q >= P && r < 9 + P && q < 9 + P;
      if (inside) fillBox(ctx, x0 + 0.5, y0 + 0.5, c - 1, c - 1, grayOf(CAT_IMG.d[(r - P) * 9 + q - P]));
      else {
        fillBox(ctx, x0 + 0.5, y0 + 0.5, c - 1, c - 1, "rgba(15,23,42,0.03)");
        box(ctx, x0 + 1.5, y0 + 1.5, c - 3, c - 3, "rgba(15,23,42,0.28)", 1, [2, 2]);
        text(ctx, "0", x0 + c / 2, y0 + c / 2, MUTED, wide ? 11 : 10, "center", 600);
      }
    }
    // every place the window may stop: a dot at its centre
    for (let i = 0; i < O; i++) for (let j = 0; j < O; j++) disc(ctx, ix + (j * S + 1.5) * c, iy + (i * S + 1.5) * c, 2.6, rgba(ORANGE, 0.75));
    const wx = ix + W.j * S * c, wy = iy + W.i * S * c;
    box(ctx, wx, wy, 3 * c, 3 * c, ORANGE, 2.6);
    const done = shown >= O * O;
    grip(ctx, wx + 1.5 * c, wy + 1.5 * c, ORANGE, t, f.fresh && done && !f.reduce);
    if (f.fresh && done && wide) tag(ctx, T.hint, wx + 3 * c + 10, wy + 1.5 * c, ORANGE, 12, "left", 700);
    f.add({
      id: "win", x: wx + 1.5 * c, y: wy + 1.5 * c, w: 3 * c, hh: 3 * c,
      move: (qx, qy) => {
        W.manual = true;
        W.j = clamp(Math.round(((qx - ix) / c - 1.5) / S), 0, O - 1);
        W.i = clamp(Math.round(((qy - iy) / c - 1.5) / S), 0, O - 1);
      },
    });

    // the output grid at the same cell size
    tag(ctx, `${T.output} ${O}×${O}`, ox, iy - 18, INK, 12.5, "left", 700);
    for (let k = 0; k < O * O; k++) {
      const x0 = ox + (k % O) * c, y0 = oy + Math.floor(k / O) * c;
      if (k < shown || W.manual) fillBox(ctx, x0 + 0.5, y0 + 0.5, c - 1, c - 1, grayOf(out.d[k]));
      else box(ctx, x0 + 1, y0 + 1, c - 2, c - 2, "rgba(15,23,42,0.15)", 1);
    }
    box(ctx, ox + W.j * c - 1, oy + W.i * c - 1, c + 2, c + 2, ORANGE, 2.6);
    if (wide) {
      const ax = ix + NP * c + 18, bx = ox - 18, ay = oy + (O * c) / 2;
      seg(ctx, ax, ay, bx - 6, ay, "rgba(15,23,42,0.3)", 1.6);
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.3)"; ctx.beginPath();
      ctx.moveTo(bx, ay); ctx.lineTo(bx - 9, ay - 5); ctx.lineTo(bx - 9, ay + 5); ctx.closePath(); ctx.fill(); ctx.restore();
    }

    // O = floor((N + 2P − K) / S) + 1 with today's numbers
    const fy = wide ? h - 30 : iy + 11 * c + 48, fx = wide ? ox : 14;
    const parts: [string, string][] = [["O = ⌊(", INK], ["9", INK], [" + 2·", INK], [`${P}`, ORANGE], [" − 3) / ", INK], [`${S}`, BLUE], ["⌋ + 1 = ", INK], [`${O}`, INK]];
    let cx = fx;
    ctx.save();
    parts.forEach(([s, col], k) => {
      const size = k === parts.length - 1 ? 18 : 15, weight = k === parts.length - 1 || col !== INK ? 800 : 600;
      tag(ctx, s, cx, fy, col, size, "left", weight);
      ctx.font = `${weight} ${size}px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", Arial, sans-serif`;
      cx += ctx.measureText(s).width;
    });
    ctx.restore();
    if (P > 0) tag(ctx, T.zero, ix, iy + NP * c + 18, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={292}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pad}>
        <span>{T.pad}</span>
        {[0, 1].map((v) => <button key={v} type="button" className={pad === v ? "on" : ""} onClick={() => setPad(v)}>{v}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.stride}>
        <span>{T.stride}</span>
        {[1, 2].map((v) => <button key={v} type="button" className={stride === v ? "on" : ""} onClick={() => setStride(v)}>{v}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · Poke one pixel; watch which cells of three layers move           */
/* ------------------------------------------------------------------ */

const BASE = pokeAt(-1, -1);
const MID = 4;

export function PokeFig() {
  const T = cnnFig.poke;
  const poke = useRef<[number, number]>([MID, MID + 2]);
  const cache = useRef<{ key: string; layers: Grid[] }>({ key: "", layers: BASE });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const [pr, pc] = poke.current, key = `${pr},${pc}`;
    if (cache.current.key !== key) cache.current = { key, layers: pokeAt(pr, pc) };
    const L = cache.current.layers;
    const wide = w >= 620;
    const c = wide ? Math.min(21, (w - 56 - 3 * 44) / 36) : Math.floor((w - 52) / 18);
    const gw = 9 * c, gap = wide ? (w - 56 - 4 * gw) / 3 : w - 28 - 2 * gw;
    const pos = (k: number) => (wide ? [28 + k * (gw + gap), 58] : [14 + (k % 2) * (gw + gap), 34 + Math.floor(k / 2) * (gw + 92)]);
    for (let k = 0; k < 4; k++) {
      const [x0, y0] = pos(k), g = L[k], base = BASE[k];
      tag(ctx, k === 0 ? T.input : `${k}${T.layer}`, x0, y0 - 18, INK, 12.5, "left", 700);
      let top = 0;
      for (let i = 0; i < 81; i++) top = Math.max(top, Math.abs(g.d[i] - base.d[i]));
      for (let i = 0; i < 81; i++) {
        const cx = x0 + (i % 9) * c, cy = y0 + Math.floor(i / 9) * c, d = Math.abs(g.d[i] - base.d[i]);
        fillBox(ctx, cx + 0.5, cy + 0.5, c - 1, c - 1, grayOf(g.d[i]));
        if (k > 0 && d > 1e-9) fillBox(ctx, cx + 0.5, cy + 0.5, c - 1, c - 1, rgba(RED, 0.3 + 0.6 * Math.sqrt(d / top)));
      }
      box(ctx, x0 + MID * c - 1, y0 + MID * c - 1, c + 2, c + 2, ORANGE, 2.4);
      if (k > 0) {
        const before = base.d[MID * 9 + MID], after = g.d[MID * 9 + MID], moved = Math.abs(after - before) > 5e-4;
        tag(ctx, `${T.mid} ${before.toFixed(3)} → ${after.toFixed(3)}`, x0, y0 + gw + 16, MUTED, wide ? 12 : 11, "left", 600);
        tag(ctx, moved ? T.changed : T.same, x0, y0 + gw + 36, moved ? RED : GREEN, 13.5, "left", 800);
      }
      if (wide && k < 3) {
        const ax = x0 + gw + 10, bx = x0 + gw + gap - 10, ay = y0 + gw / 2;
        seg(ctx, ax, ay, bx - 6, ay, "rgba(15,23,42,0.3)", 1.6);
        ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.3)"; ctx.beginPath();
        ctx.moveTo(bx, ay); ctx.lineTo(bx - 9, ay - 5); ctx.lineTo(bx - 9, ay + 5); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
    // the poked pixel, draggable
    const [x0, y0] = pos(0), gx = x0 + (pc + 0.5) * c, gy = y0 + (pr + 0.5) * c;
    box(ctx, x0 + pc * c + 1, y0 + pr * c + 1, c - 2, c - 2, RED, 2.6);
    grip(ctx, gx, gy, RED, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, x0, y0 + gw + 16, RED, 12, "left", 700);
    f.add({
      id: "poke", x: gx, y: gy, r: Math.max(22, c),
      move: (qx, qy) => { poke.current = [clamp(Math.floor((qy - y0) / c), 0, 8), clamp(Math.floor((qx - x0) / c), 0, 8)]; },
    });
    const ly = wide ? h - 22 : h - 14;
    tag(ctx, T.legend, wide ? 28 : 14, ly, RED, 11.5, "left", 600);
    if (wide) tag(ctx, T.centre, w - 28, ly, ORANGE, 11.5, "right", 600);
  });
  return <Figure canvasRef={ref} props={props} h={322} hm={500} />;
}

/* ------------------------------------------------------------------ */
/* 07 · Stack layers, flip strides; the cone of one top cell widens      */
/* ------------------------------------------------------------------ */

const CAT40_N = samples.gray40.length;
const CAT: Grid = { n: CAT40_N, d: samples.gray40.flat() };
const MAX_L = 8;

export function StackFig() {
  const T = cnnFig.stack;
  const [n, setN] = useState(3);
  const [strides, setStrides] = useState<number[]>(() => new Array<number>(MAX_L).fill(1));
  const centre = useRef<[number, number]>([11, 27]);   // the middle of the 깍두기 plate
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const st = strides.slice(0, n), steps = rfSteps(st), r = steps[n - 1].r;
    const jumps = [1, ...steps.map((s) => s.j)];          // spacing of layer ℓ's cells, in input pixels
    const halfs = jumps.map((_, l) => jumps.slice(l, n).reduce((a, b) => a + b, 0)); // half-width of the cone at layer ℓ
    const wide = w >= 620;

    // the cone, layer 0 (input) at the bottom
    const fx0 = wide ? 92 : 64, fx1 = wide ? w * 0.56 : w - 12, fy0 = wide ? 64 : 48, fy1 = wide ? h - 54 : 300;
    const H0 = halfs[0], unit = Math.min(26, (fx1 - fx0) / (2 * H0 + 3)), cx = (fx0 + fx1) / 2;
    const rowY = (l: number) => fy1 - ((fy1 - fy0) * l) / Math.max(n, 1);
    const sq = Math.max(2, Math.min(16, (fy1 - fy0) / Math.max(n, 1) * 0.42));
    const cells = (l: number) => { const out: number[] = []; for (let p = -halfs[l]; p <= halfs[l] + 1e-9; p += jumps[l]) out.push(p); return out; };
    // lines: each cell of layer ℓ+1 inside the cone reads three cells of layer ℓ
    for (let l = n - 1; l >= 0; l--) {
      const up = l + 1 === n ? [0] : cells(l + 1);
      up.forEach((p) => [-1, 0, 1].forEach((d) => {
        seg(ctx, cx + p * unit, rowY(l + 1) + sq / 2, cx + (p + d * jumps[l]) * unit, rowY(l) - sq / 2, rgba(ORANGE, 0.28), 1);
      }));
    }
    for (let l = 0; l <= n; l++) {
      const y = rowY(l), cw = Math.max(1.5, jumps[l] * unit - (jumps[l] * unit > 4 ? 1.5 : 0.4));
      // a little context outside the cone
      for (let p = -halfs[l] - 2 * jumps[l]; p <= halfs[l] + 2 * jumps[l] + 1e-9; p += jumps[l]) {
        const x = cx + p * unit;
        if (x - cw / 2 < fx0 - 6 || x + cw / 2 > fx1 + 6) continue;
        const inCone = Math.abs(p) <= halfs[l] + 1e-9 && (l < n || p === 0);
        fillBox(ctx, x - cw / 2, y - sq / 2, cw, sq, inCone ? (l === n ? INK : rgba(ORANGE, l === 0 ? 0.85 : 0.55)) : "rgba(15,23,42,0.08)");
      }
      if (l === 0) tag(ctx, T.input, fx0 - 12, y, MUTED, 12, "right", 700);
      else {
        const s = st[l - 1], on = s === 2;
        chip(ctx, fx0 - 36, y, wide ? 52 : 46, 22, `${l}${T.layer} S${s}`, { fill: on ? rgba(BLUE, 0.14) : "#ffffff", stroke: on ? BLUE : "rgba(15,23,42,0.25)", color: on ? BLUE : INK, size: 11.5 });
        f.add({ id: `s${l}`, x: fx0 - 36, y, w: wide ? 52 : 46, hh: 24, tap: () => setStrides((a) => a.map((v, k) => (k === l - 1 ? 3 - v : v))) });
      }
    }
    tag(ctx, `${T.rf} ${r}×${r} · ${T.jump} ${jumps[n]}`, wide ? fx0 - 60 : 12, wide ? 30 : 22, INK, 13.5, "left", 800);
    if (f.fresh) tag(ctx, T.tap, wide ? fx1 : w - 12, wide ? 30 : fy1 + 26, ORANGE, 12, "right", 700);

    // the same cone on the meal photo: a square of r×r input pixels
    const cc = wide ? Math.min((w * 0.44 - 40) / CAT40_N, (h - 90) / CAT40_N) : Math.min(6.5, (w - 28) / CAT40_N);
    const kx = wide ? w - 24 - CAT40_N * cc : (w - CAT40_N * cc) / 2, ky = wide ? 64 : fy1 + 70;
    tag(ctx, T.cat, kx, ky - 18, INK, 12.5, "left", 700);
    gridCells(ctx, kx, ky, cc, CAT, grayOf);
    const [cr, ccol] = centre.current, half = (r - 1) / 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(kx, ky, CAT40_N * cc, CAT40_N * cc); ctx.clip();
    ctx.fillStyle = rgba(ORANGE, 0.16);
    ctx.fillRect(kx + (ccol - half) * cc, ky + (cr - half) * cc, r * cc, r * cc);
    box(ctx, kx + (ccol - half) * cc, ky + (cr - half) * cc, r * cc, r * cc, ORANGE, 2.4);
    ctx.restore();
    box(ctx, kx, ky, CAT40_N * cc, CAT40_N * cc, LINE, 1);
    const gx = kx + (ccol + 0.5) * cc, gy = ky + (cr + 0.5) * cc;
    disc(ctx, gx, gy, 3.5, INK);
    grip(ctx, gx, gy, ORANGE, t, false);
    tag(ctx, `${r}×${r} ${T.px}`, kx + CAT40_N * cc, ky + CAT40_N * cc + 16, ORANGE, 13, "right", 800);
    f.add({
      id: "c", x: gx, y: gy, r: 24,
      move: (qx, qy) => { centre.current = [clamp(Math.floor((qy - ky) / cc), 0, CAT40_N - 1), clamp(Math.floor((qx - kx) / cc), 0, CAT40_N - 1)]; },
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={672}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.layers} <b>{n}</b></span>
        <input type="range" min={1} max={MAX_L} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => setStrides(new Array<number>(MAX_L).fill(1))}>{T.allOne}</button>
        <button type="button" onClick={() => setStrides(Array.from({ length: MAX_L }, (_, k) => (k % 2 === 1 ? 2 : 1)))}>{T.everyOther}</button>
      </div>
    </Figure>
  );
}
