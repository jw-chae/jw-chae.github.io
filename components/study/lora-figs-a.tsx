"use client";

/** LoRA essay figures for 01 (storage), 02 (a matrix and full fine-tuning), 03 (rank-1), 04 (the plane). */

import { useEffect, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import {
  COL, INK, MUTED, clamp, clipTo, disc, ease, fmt, grip, lerp, paper, plane, rgba, ruler, seg, tag, text, tipLabel, unit, useFig, vec,
  type Bounds, type Plane,
} from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { loraFig } from "./lora-essay-copy";
import { A3, B3, PLANE_A, PLANE_B, PLANE_TWO, PLANE_W, TASK_Y3, W3, X3, X3_ALT, addScaled, dot, fullTrace, gridPts, matVec, outer, storage, type Mat } from "./lora-essay-math";
import { LC, big, cap, grid, hbarS, varrow, vbar, vecStr } from "./lora-fig-util";

const SUB = ["₁", "₂", "₃"];

/* ------------------------------------------------------------------ */
/* 01 · A full copy per task, or one base and thin files                */
/* ------------------------------------------------------------------ */

const TASKS = [1, 2, 5, 10, 20, 50, 100];

function crate(ctx: Ctx, x: number, y: number, s: number, a = 1) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = rgba(LC.w, 0.78);
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(x, y, s, Math.max(2, s * 0.18));
  ctx.restore();
}

export function StorageFig() {
  const T = loraFig.wall;
  const [ti, setTi] = useState(3);
  const anim = useRef({ n: TASKS[3], from: TASKS[3], t0: 0 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const n = TASKS[ti], S = storage(n), wide = w >= 620, A = anim.current;
    if (A.n !== n) { A.from = Math.min(A.n, n); A.n = n; A.t0 = t; }
    const el = F.reduce ? 99 : t - A.t0;
    const cell = wide ? 20 : 13, gap = wide ? 4 : 3;
    const lx = wide ? 28 : 16, ly = 42, cols = wide ? Math.floor((w * 0.7 - lx) / (cell + gap)) : 20;
    const gh = Math.ceil(100 / cols) * (cell + gap) - gap;
    // top: one full copy of the model per task
    cap(ctx, T.full, lx, 18, INK, 13.5);
    for (let k = 0; k < n; k++) {
      const a = k < A.from ? 1 : ease((el - 0.012 * (k - A.from)) / 0.22);
      if (a <= 0) continue;
      const x = lx + (k % cols) * (cell + gap), y = ly + Math.floor(k / cols) * (cell + gap);
      const s = cell * (0.6 + 0.4 * a);
      crate(ctx, x + (cell - s) / 2, y + (cell - s) / 2, s, a);
    }
    const rx = wide ? w * 0.74 : lx, r1 = wide ? ly + 12 : ly + gh + 24;
    tag(ctx, `${big(S.full)}GB`, rx, r1, LC.w, wide ? 26 : 22, "left", 800);
    tag(ctx, `${T.copies} ${n}${T.unit}`, wide ? rx : rx + 130, wide ? r1 + 28 : r1 + 2, MUTED, 12.5, "left", 600);
    // bottom: one base, and the files of every task stuck to its side at the same scale
    const y2 = wide ? ly + gh + 56 : r1 + 62;
    cap(ctx, T.lora, lx, y2 - 22, INK, 13.5);
    crate(ctx, lx, y2, cell);
    const fileW = Math.max(1, cell * ((n * S.file) / S.one));
    ctx.save(); ctx.fillStyle = LC.dw; ctx.fillRect(lx + cell + 1, y2, fileW, cell); ctx.restore();
    const hx = lx + cell + fileW + 5, hy = y2 + cell / 2;
    seg(ctx, hx, hy, hx + 24, hy, rgba(LC.dw, 0.8), 1.2);
    tag(ctx, `${T.hair} ${n}${T.unit} = ${(n * S.file).toFixed(n * S.file < 1 ? 2 : 1)}GB (${T.fileEach} ${Math.round(S.file * 1000)}MB)`, hx + 30, hy, LC.dw, wide ? 12.5 : 12, "left", 700);
    const r2 = wide ? y2 + 12 : y2 + cell + 26;
    tag(ctx, `${S.lora.toFixed(1)}GB`, rx, r2, LC.dw, wide ? 26 : 22, "left", 800);
    tag(ctx, n === 1 ? T.same : `${T.ratio} ${Math.round(S.full / S.lora)}${T.times}`, wide ? rx : rx + 130, wide ? r2 + 28 : r2 + 2, MUTED, 12.5, "left", 600);
    tag(ctx, T.crate, lx, h - 14, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={280} hm={310}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.tasks} <b>{TASKS[ti]}</b></span>
        <input type="range" min={0} max={TASKS.length - 1} step={1} value={ti} onChange={(e) => setTi(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · A matrix mixes three inputs into three outputs                  */
/* ------------------------------------------------------------------ */

const wireCol = (v: number, a: number) => (Math.abs(v) < 1e-9 ? `rgba(107,114,128,${a * 0.7})` : rgba(v > 0 ? LC.pos : LC.neg, a));

function bez(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, horiz: boolean, color: string, lw: number, dash?: number[]) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(x1, y1);
  if (horiz) { const m = (x1 + x2) / 2; ctx.bezierCurveTo(m, y1, m, y2, x2, y2); } else { const m = (y1 + y2) / 2; ctx.bezierCurveTo(x1, m, x2, m, x2, y2); }
  ctx.stroke(); ctx.restore();
}
const bezAt = (x1: number, y1: number, x2: number, y2: number, horiz: boolean, s: number) => {
  const m = horiz ? [(x1 + x2) / 2, y1, (x1 + x2) / 2, y2] : [x1, (y1 + y2) / 2, x2, (y1 + y2) / 2];
  const u = 1 - s;
  return [u * u * u * x1 + 3 * u * u * s * m[0] + 3 * u * s * s * m[2] + s * s * s * x2, u * u * u * y1 + 3 * u * u * s * m[1] + 3 * u * s * s * m[3] + s * s * s * y2];
};

export function WiresFig() {
  const T = loraFig.wires, N = loraFig.outNames;
  const xs = useRef<number[]>([...X3]);
  const [row, setRow] = useState(0);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, X = xs.current, Y = matVec(W3, X);
    const k = wide ? 24 : 12, inMax = 3, outClamp = wide ? 6.5 : 6.5;
    // positions of the nodes and the zero lines of the bars
    const inN = (j: number) => (wide ? [262, 84 + j * 86] : [60 + j * ((w - 120) / 2), 150]);
    const outN = (i: number) => (wide ? [w - 372, 84 + i * 86] : [60 + i * ((w - 120) / 2), 256]);
    const inZero = wide ? 150 : 88, outZero = wide ? w - 200 : 384;
    cap(ctx, T.inputs, wide ? 24 : 16, wide ? 22 : 16, LC.x, 13);
    cap(ctx, T.outputs, wide ? w - 340 : 16, wide ? 22 : 292, INK, 13);
    // nine wires: thickness = |W_ij|, colour = sign; the chosen row on top
    const order = [0, 1, 2].filter((i) => i !== row).concat(row);
    order.forEach((i) => [0, 1, 2].forEach((j) => {
      const v = W3[i][j], on = i === row, [x1, y1] = inN(j), [x2, y2] = outN(i);
      const lw = Math.abs(v) < 1e-9 ? 1.2 : 1.4 + 2.4 * Math.abs(v);
      bez(ctx, x1, y1, x2, y2, wide, wireCol(v, on ? 0.92 : 0.2), lw, Math.abs(v) < 1e-9 ? [4, 4] : undefined);
    }));
    [0, 1, 2].forEach((j) => {
      const v = W3[row][j], [x1, y1] = inN(j), [x2, y2] = outN(row), p = bezAt(x1, y1, x2, y2, wide, wide ? 0.3 : 0.32);
      tag(ctx, `× ${fmt(v, 0)}`, p[0], p[1] + (wide ? -12 : 0) , Math.abs(v) < 1e-9 ? MUTED : v > 0 ? LC.pos : LC.neg, 12.5, wide ? "center" : (j === 0 ? "right" : j === 2 ? "left" : "center"), 800);
    });
    // inputs: draggable bars
    [0, 1, 2].forEach((j) => {
      const [nx, ny] = inN(j);
      if (wide) {
        seg(ctx, inZero, ny - 16, inZero, ny + 16, "rgba(15,23,42,0.25)", 1);
        const end = hbarS(ctx, inZero, ny, 16, X[j], k, rgba(LC.x, 0.75));
        seg(ctx, Math.max(end, inZero) + 2, ny, nx - 14, ny, "rgba(15,23,42,0.15)", 1, [2, 3]);
        tag(ctx, `x${SUB[j]}`, 24, ny, LC.x, 13, "left", 800);
        tag(ctx, fmt(X[j], 1), end + (X[j] >= 0 ? 8 : -8), ny - 17, LC.x, 12, X[j] >= 0 ? "left" : "right", 700);
        grip(ctx, end, ny, LC.x, t, F.fresh && j === 0 && !F.reduce);
        F.add({ id: `x${j}`, x: end, y: ny, move: (px) => { xs.current[j] = Math.round(clamp((px - inZero) / k, -inMax, inMax) * 10) / 10; if (!moved) setMoved(true); } });
      } else {
        seg(ctx, nx - 14, inZero, nx + 14, inZero, "rgba(15,23,42,0.25)", 1);
        const end = vbar(ctx, nx, inZero, 18, X[j], k, rgba(LC.x, 0.75));
        tag(ctx, `x${SUB[j]} ${fmt(X[j], 1)}`, nx + 14, inZero + (X[j] >= 0 ? 12 : -12), LC.x, 12, "left", 700);
        grip(ctx, nx, end, LC.x, t, F.fresh && j === 0 && !F.reduce);
        F.add({ id: `x${j}`, x: nx, y: end, move: (_px, py) => { xs.current[j] = Math.round(clamp((inZero - py) / k, -inMax, inMax) * 10) / 10; if (!moved) setMoved(true); } });
      }
      disc(ctx, nx, ny, 11, "#ffffff", LC.x, 2);
      text(ctx, `x${SUB[j]}`, nx, ny + 0.5, LC.x, 11, "center", 800);
    });
    if (F.fresh) {
      if (wide) tag(ctx, T.hint, inZero + X[0] * k + 16, inN(0)[1] + 22, LC.x, 12, "left", 600);
      else tag(ctx, T.hint, w - 16, 16, LC.x, 11.5, "right", 600);
    }
    // outputs: bars, tap to pick the row
    [0, 1, 2].forEach((i) => {
      const [nx, ny] = outN(i), on = i === row;
      disc(ctx, nx, ny, 12, on ? INK : "#ffffff", INK, 2);
      text(ctx, `y${SUB[i]}`, nx, ny + 0.5, on ? "#ffffff" : INK, 11, "center", 800);
      if (wide) {
        tag(ctx, N[i], nx + 22, ny - 14, on ? INK : MUTED, 12.5, "left", 800);
        seg(ctx, nx + 14, ny, outZero, ny, "rgba(15,23,42,0.15)", 1, [2, 3]);
        seg(ctx, outZero, ny - 16, outZero, ny + 16, "rgba(15,23,42,0.25)", 1);
        const end = hbarS(ctx, outZero, ny, 16, Y[i], k, on ? rgba(INK, 0.85) : rgba(INK, 0.4), outClamp * k);
        tag(ctx, fmt(Y[i], 1), end + (Y[i] >= 0 ? 8 : -8), ny, INK, 13, Y[i] >= 0 ? "left" : "right", 800);
        F.add({ id: `y${i}`, x: (nx + w - 20) / 2, y: ny, w: w - 20 - nx + 20, hh: 40, tap: () => setRow(i) });
      } else {
        seg(ctx, nx - 14, outZero, nx + 14, outZero, "rgba(15,23,42,0.25)", 1);
        const end = vbar(ctx, nx, outZero, 18, Y[i], k, on ? rgba(INK, 0.85) : rgba(INK, 0.4), outClamp * k);
        tag(ctx, `${N[i]} ${fmt(Y[i], 1)}`, i === 2 ? nx - 14 : nx + 14, Y[i] >= 0 ? Math.min(outZero + 12, end) : outZero - 12, INK, 12, i === 2 ? "right" : "left", 800);
        F.add({ id: `y${i}`, x: nx, y: (ny + outZero) / 2, w: 70, hh: outZero - ny + 60, tap: () => setRow(i) });
      }
    });
    // the chosen row's sum, spelled out
    const terms = [0, 1, 2].map((j) => `${fmt(W3[row][j], 0)} × ${fmt(X[j], 1)}`).join(" + ");
    tag(ctx, `y${SUB[row]} = ${terms} = ${fmt(Y[row], 1)}`, wide ? w / 2 : w / 2, h - 16, INK, wide ? 14 : 12.5, "center", 800);
    if (wide) tag(ctx, T.tap, w - 20, h - 46, MUTED, 12, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={490}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.row}>
        <span>{T.row}</span>
        {[0, 1, 2].map((i) => <button key={i} type="button" className={row === i ? "on" : ""} onClick={() => setRow(i)}>{`y${SUB[i]} ${loraFig.outNames[i]}`}</button>)}
      </div>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { xs.current = [...X3]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

const TRACE = fullTrace(100, 0.2);
const LASTF = TRACE.length - 1;

/** Output bars: what W gave (grey), what the change adds (amber arrow), and the task's answer (red tick). */
function outputBars(ctx: Ctx, x0: number, base: number, gapX: number, k: number, y0: number[], y1: number[], want: number[] | null, names: string[], fs = 13) {
  seg(ctx, x0 - gapX / 2, base, x0 + gapX * 2.5, base, "rgba(15,23,42,0.3)", 1);
  y0.forEach((v, i) => {
    const x = x0 + i * gapX;
    vbar(ctx, x, base, 26, v, k, rgba(LC.w, 0.5));
    if (want) seg(ctx, x - 22, base - want[i] * k, x + 22, base - want[i] * k, LC.target, 2.4, [5, 3]);
    varrow(ctx, x, base - v * k, base - y1[i] * k, LC.dw, 3.4);
    const top = base - Math.max(v, y1[i], want ? want[i] : -9) * k;
    tag(ctx, fmt(y1[i], 2), x, top - 14, INK, fs, "center", 800);
    text(ctx, names[i], x, base + 14, MUTED, 12, "center", 700);
  });
}

export function FullTuneFig() {
  const T = loraFig.tune;
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const A = useRef({ pos: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const dt = clamp(t - A.current.last, 0, 0.1);
    A.current.last = t;
    if (playing) {
      A.current.pos = Math.min(LASTF, A.current.pos + dt * (F.reduce ? 400 : 22));
      const s = Math.round(A.current.pos);
      if (s !== step) setStep(s);
      if (A.current.pos >= LASTF) setPlaying(false);
    } else A.current.pos = step;
    const wide = w >= 620, Wt = TRACE[step], D = addScaled(Wt, W3, -1);
    const y0 = matVec(W3, X3), yt = matVec(Wt, X3);
    const cell = wide ? 54 : 36, gx = wide ? 36 : 14, gy = wide ? 62 : 50, dx = gx + 3 * cell + (wide ? 64 : 34);
    cap(ctx, `${T.w} · step ${step}`, gx, gy - 22, LC.w);
    grid(ctx, gx, gy, cell, Wt, { scale: 3, digits: wide ? 2 : 1, ring: (i, j) => (Math.abs(D[i][j]) > 0.005 ? LC.dw : null) });
    cap(ctx, T.dw, dx, gy - 22, LC.dw);
    grid(ctx, dx, gy, cell, D, { scale: 2, digits: wide ? 2 : 1, frame: LC.dw });
    const nz = D.flat().filter((v) => Math.abs(v) > 0.005).length;
    tag(ctx, `${T.nonzero} ${nz} / 9`, dx, gy + 3 * cell + 18, nz ? LC.dw : MUTED, 13, "left", 800);
    if (wide) tag(ctx, T.ringNote, gx, gy + 3 * cell + 18, MUTED, 12, "left", 600);
    // what the followed input gives
    const ox = wide ? dx + 3 * cell + 110 : 70, base = wide ? h - 46 : h - 34, k = wide ? 32 : 24, gapX = wide ? 92 : 100;
    cap(ctx, T.out, ox - 40, wide ? gy - 22 : gy + 3 * cell + 66, INK);
    outputBars(ctx, ox, base, gapX, k, y0, yt, TASK_Y3[0], loraFig.outNames);
    const lx = wide ? ox + 2.5 * gapX + 10 : 16, ly = wide ? gy + 4 : gy + 3 * cell + 42;
    if (wide) {
      [[T.legW, rgba(LC.w, 0.5)], [T.legDw, LC.dw], [T.legWant, LC.target]].forEach(([s, c], i) => {
        const yy = ly + 12 + i * 20;
        if (i === 0) { ctx.save(); ctx.fillStyle = c; ctx.fillRect(lx, yy - 5, 14, 10); ctx.restore(); } else seg(ctx, lx, yy, lx + 14, yy, c, 3, i === 2 ? [4, 2] : undefined);
        tag(ctx, s, lx + 22, yy, MUTED, 12, "left", 600);
      });
    } else {
      tag(ctx, T.legShort, lx, ly, MUTED, 11.5, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={470}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (step >= LASTF) setStep(0); setPlaying((p) => !p); }}>{playing ? T.pause : T.play}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.step} <b>{step}</b></span>
        <input type="range" min={0} max={LASTF} step={1} value={step} onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · Every row a multiple of one row: B on the side, A on top        */
/* ------------------------------------------------------------------ */

export function PlaidFig() {
  const T = loraFig.plaid;
  const bv = useRef<number[]>([...B3]);
  const av = useRef<number[]>([...A3]);
  const [edited, setEdited] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, B = bv.current, A = av.current, M = outer(B, A);
    const cell = wide ? 70 : 50, gx = wide ? 290 : w - 3 * cell - 14, gy = wide ? 142 : 128;
    const kB = wide ? 28 : 22, zB = gx - (wide ? 92 : 70), kA = wide ? 40 : 32, zA = gy - (wide ? 64 : 54);
    // A on top: one bar per column
    cap(ctx, T.a, gx, wide ? 20 : 16, LC.a);
    seg(ctx, gx, zA, gx + 3 * cell, zA, "rgba(15,23,42,0.25)", 1);
    A.forEach((v, j) => {
      const cx = gx + j * cell + cell / 2, end = vbar(ctx, cx, zA, cell * 0.42, v, kA, rgba(LC.a, 0.8));
      tag(ctx, fmt(v, 2), cx + cell * 0.25 + (v >= 0 ? 0 : 8), v >= 0 ? zA - 10 : zA + 10, LC.a, 12, "left", 700);
      grip(ctx, cx, end, LC.a, t, F.fresh && j === 2 && !F.reduce);
      F.add({ id: `a${j}`, x: cx, y: end, move: (_px, py) => { av.current[j] = Math.round(clamp((zA - py) / kA, -1.4, 1.4) * 20) / 20; if (!edited) setEdited(true); } });
    });
    // B on the left: one bar per row
    cap(ctx, T.b, zB - 2.5 * kB, gy - 18, LC.b);
    seg(ctx, zB, gy, zB, gy + 3 * cell, "rgba(15,23,42,0.25)", 1);
    B.forEach((v, i) => {
      const cy = gy + i * cell + cell / 2, end = hbarS(ctx, zB, cy, cell * 0.42, v, kB, rgba(LC.b, 0.8));
      tag(ctx, fmt(v, 1), zB + (v >= 0 ? -8 : 8), cy - cell * 0.3, LC.b, 12, v >= 0 ? "right" : "left", 700);
      grip(ctx, end, cy, LC.b, t, false);
      F.add({ id: `b${i}`, x: end, y: cy, move: (px) => { bv.current[i] = Math.round(clamp((px - zB) / kB, -2.4, 2.4) * 10) / 10; if (!edited) setEdited(true); } });
    });
    grid(ctx, gx, gy, cell, M, { scale: 2, digits: 2, fs: wide ? 14 : 12, frame: LC.dw });
    if (wide) B.forEach((v, i) => tag(ctx, `= A × ${fmt(v, 1)}`, gx + 3 * cell + 14, gy + i * cell + cell / 2, LC.b, 13, "left", 700));
    if (F.fresh) tag(ctx, T.hint, wide ? gx + 3 * cell - 6 : 16, wide ? 20 : 16, LC.a, 12, wide ? "right" : "left", 600);
    // what is stored
    const rx = wide ? gx + 3 * cell + 120 : 16, ry = wide ? gy + 8 : gy + 3 * cell + 30;
    tag(ctx, T.eq, rx, ry, INK, wide ? 16 : 14, "left", 800);
    tag(ctx, T.count, rx, ry + 28, MUTED, 12.5, "left", 600);
    tag(ctx, T.cell, rx, ry + 52, MUTED, 12.5, "left", 600);
    const ex = [1, 2], exV = B[ex[0]] * A[ex[1]];
    tag(ctx, `${T.example} ${fmt(B[ex[0]], 1)} × ${fmt(A[ex[1]], 2)} = ${fmt(exV, 2)}`, rx, ry + 76, LC.dw, 12.5, "left", 700);
    ctx.save(); ctx.strokeStyle = LC.dw; ctx.lineWidth = 2.5; ctx.strokeRect(gx + ex[1] * cell + 1, gy + ex[0] * cell + 1, cell - 2, cell - 2); ctx.restore();
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={430}>
      {edited ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { bv.current = [...B3]; av.current = [...A3]; setEdited(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/** A trapezoid joining a block of bars to another, used for the 3 → 1 → 3 funnel. */
function funnel(ctx: Ctx, x1: number, h1: number, x2: number, h2: number, cy: number, color: string, name: string) {
  ctx.save();
  ctx.fillStyle = rgba(color, 0.1); ctx.strokeStyle = rgba(color, 0.55); ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x1, cy - h1 / 2); ctx.lineTo(x2, cy - h2 / 2); ctx.lineTo(x2, cy + h2 / 2); ctx.lineTo(x1, cy + h1 / 2); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
  text(ctx, name, (x1 + x2) / 2, cy, color, 16, "center", 800);
}

export function HourglassFig() {
  const T = loraFig.hour;
  const xs = useRef<number[]>([...X3]);
  const [preset, setPreset] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, X = xs.current, s = dot(A3, X), out = B3.map((b) => b * s);
    const base = wide ? h / 2 + 2 : h / 2 - 4, k = wide ? 19 : 14;
    const bw = wide ? 34 : 20, gap = wide ? 50 : 26;
    const inX = (j: number) => (wide ? 130 : 26) + j * gap;
    const f1a = inX(2) + bw / 2 + 10, midX = wide ? 440 : 170, f2b = wide ? 640 : 258;
    const outX = (i: number) => f2b + bw / 2 + (wide ? 14 : 4) + i * gap;
    const block = 3 * gap + 6;
    funnel(ctx, f1a, block, midX - bw / 2 - 8, bw + 10, base, LC.a, "A");
    funnel(ctx, midX + bw / 2 + 8, bw + 10, f2b, block, base, LC.b, "B");
    seg(ctx, inX(0) - bw, base, outX(2) + bw, base, "rgba(15,23,42,0.28)", 1);
    cap(ctx, T.input, inX(0) - bw / 2, 18, LC.x, wide ? 13 : 12);
    cap(ctx, T.mid, midX, 18, LC.a, wide ? 13 : 12, "center");
    cap(ctx, T.output, outX(2) + bw / 2, 18, LC.dw, wide ? 13 : 12, "right");
    X.forEach((v, j) => {
      const x = inX(j), end = vbar(ctx, x, base, bw, v, k, rgba(LC.x, 0.75));
      tag(ctx, fmt(v, 1), x, v >= 0 ? base + 13 : base - 13, LC.x, wide ? 12.5 : 11.5, "center", 700);
      grip(ctx, x, end, LC.x, t, F.fresh && j === 2 && !F.reduce);
      F.add({ id: `x${j}`, x, y: end, move: (_px, py) => { xs.current[j] = Math.round(clamp((base - py) / k, -2, 2) * 10) / 10; if (preset !== -1) setPreset(-1); } });
    });
    const mEnd = vbar(ctx, midX, base, bw, s, k, rgba(LC.a, 0.8));
    tag(ctx, fmt(s, 2), midX, s >= 0 ? mEnd - 13 : mEnd + 13, LC.a, 13.5, "center", 800);
    out.forEach((v, i) => {
      const x = outX(i);
      // B itself, dashed: the output is always this shape, stretched by the middle number
      ctx.save(); ctx.strokeStyle = rgba(LC.b, 0.85); ctx.setLineDash([4, 3]); ctx.lineWidth = 1.4;
      const hb = B3[i] * k; ctx.strokeRect(x - bw / 2 - 3, hb >= 0 ? base - hb : base, bw + 6, Math.abs(hb)); ctx.restore();
      const end = vbar(ctx, x, base, bw, v, k, rgba(LC.dw, 0.85));
      tag(ctx, fmt(v, 2), x, v >= 0 ? Math.min(end, base - B3[i] * k) - 12 : Math.max(end, base - B3[i] * k) + 12, LC.dw, 12, "center", 700);
    });
    if (F.fresh) tag(ctx, T.hint, inX(0) - bw / 2, h - 16, LC.x, 12, "left", 600);
    else tag(ctx, `${T.bIs} ${vecStr(B3, 0)} × ${fmt(s, 2)} = ${vecStr(out, 2)}`, wide ? w / 2 : 14, h - 16, INK, wide ? 13.5 : 12, wide ? "center" : "left", 800);
    if (wide) {
      tag(ctx, T.dashed, outX(2) + bw + 24, base - 2 * k - 6, LC.b, 12.5, "left", 700);
      tag(ctx, T.filled, outX(2) + bw + 24, base - 2 * k + 16, LC.dw, 12.5, "left", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={350} hm={340}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.preset}>
        <span>{T.preset}</span>
        {[X3, X3_ALT].map((v, i) => <button key={v.join(",")} type="button" className={preset === i ? "on" : ""} onClick={() => { xs.current = [...v]; setPreset(i); }}>{`[${v.join(", ")}]`}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · In the plane: W moves everything, B·A squashes onto a line      */
/* ------------------------------------------------------------------ */

const DOTS = gridPts(9);
const posColor = (p: number[]) => {
  const ang = (Math.atan2(p[1], p[0]) * 180) / Math.PI, r = Math.min(1, Math.hypot(p[0], p[1]) / 1.42);
  return `hsla(${(ang + 360) % 360}, ${Math.round(25 + 50 * r)}%, ${Math.round(58 - 16 * r)}%, 0.95)`;
};
const mul2 = (M: Mat, p: number[]) => [M[0][0] * p[0] + M[0][1] * p[1], M[1][0] * p[0] + M[1][1] * p[1]];
const I2: Mat = [[1, 0], [0, 1]];
const lerpM = (A: Mat, B: Mat, s: number): Mat => A.map((r, i) => r.map((v, j) => lerp(v, B[i][j], s)));

/** The image of the grid lines under M. */
function warpedGrid(ctx: Ctx, P: Plane, M: Mat, color: string) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1;
  for (let q = -4; q <= 4; q++) {
    const u = q * 0.5;
    const a1 = mul2(M, [u, -2.5]), a2 = mul2(M, [u, 2.5]), b1 = mul2(M, [-2.5, u]), b2 = mul2(M, [2.5, u]);
    ctx.beginPath(); ctx.moveTo(P.X(a1[0]), P.Y(a1[1])); ctx.lineTo(P.X(a2[0]), P.Y(a2[1]));
    ctx.moveTo(P.X(b1[0]), P.Y(b1[1])); ctx.lineTo(P.X(b2[0]), P.Y(b2[1])); ctx.stroke();
  }
  ctx.restore();
}

function matText(ctx: Ctx, M: Mat, x: number, y: number, color: string, d = 2, size = 14) {
  const s = (r: number[]) => `[ ${r.map((v) => fmt(v, d).padStart(5, " ")).join("  ")} ]`;
  text(ctx, s(M[0]), x, y, color, size, "left", 700);
  text(ctx, s(M[1]), x, y + size + 8, color, size, "left", 700);
}

/** Intro clock: 0 until the figure is seen, then runs. */
function useIntro(threshold = 0.45) {
  const st = useRef({ want: false, t0: -1 });
  const { ref, inView } = useInView<HTMLDivElement>(threshold);
  useEffect(() => { if (inView) st.current.want = true; }, [inView]);
  const clock = (t: number) => {
    const s = st.current;
    if (!s.want) return -1;
    if (s.t0 < 0) s.t0 = t;
    return t - s.t0;
  };
  return { wrapRef: ref, clock };
}

const MB: Bounds = [-2.15, 2.15, -1.85, 1.85];

export function PlaneMapFig() {
  const T = loraFig.map;
  const W = useRef<Mat>(PLANE_W.map((r) => [...r]));
  const [sv, setS] = useState(0);
  const [edited, setEdited] = useState(false);
  const done = useRef(false);
  const { wrapRef, clock } = useIntro();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    let s = sv;
    const c = clock(t);
    if (!done.current && c >= 0) {
      const k = F.reduce ? 1 : ease((c - 0.3) / 1.8);
      s = Math.max(sv, k);
      if (k >= 1) { done.current = true; setS(1); }
    }
    const wide = w >= 620, M = lerpM(I2, W.current, s);
    const P = wide ? plane(10, 10, w * 0.6 - 10, h - 20, MB) : plane(8, 8, w - 16, h - 132, MB);
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    warpedGrid(ctx, P, M, rgba(LC.w, 0.26));
    const c1 = [M[0][0], M[1][0]], c2 = [M[0][1], M[1][1]];
    ctx.save(); ctx.fillStyle = rgba(LC.w, 0.1); ctx.beginPath();
    ctx.moveTo(P.X(0), P.Y(0)); ctx.lineTo(P.X(c1[0]), P.Y(c1[1])); ctx.lineTo(P.X(c1[0] + c2[0]), P.Y(c1[1] + c2[1])); ctx.lineTo(P.X(c2[0]), P.Y(c2[1])); ctx.closePath(); ctx.fill(); ctx.restore();
    DOTS.forEach((p) => { const q = mul2(M, p); disc(ctx, P.X(q[0]), P.Y(q[1]), wide ? 5 : 4, posColor(p), "#ffffff", 1); });
    vec(ctx, P, [0, 0], c1, COL.win, 3);
    vec(ctx, P, [0, 0], c2, COL.neg, 3);
    ctx.restore();
    tipLabel(ctx, P, c1, T.c1, COL.win, 12.5, 16);
    tipLabel(ctx, P, c2, T.c2, COL.neg, 12.5, 16);
    if (s > 0.98) {
      ([[c1, COL.win, 0], [c2, COL.neg, 1]] as [number[], string, number][]).forEach(([v, col, j]) => {
        const x = P.X(v[0]), y = P.Y(v[1]);
        grip(ctx, x, y, col, t, F.fresh && j === 0 && !F.reduce);
        F.add({ id: `c${j}`, x, y, move: (mx, my) => {
          const u = Math.round(clamp(P.U(mx), -1.8, 1.8) * 20) / 20, vv = Math.round(clamp(P.V(my), -1.6, 1.6) * 20) / 20;
          W.current[0][j] = u; W.current[1][j] = vv;
          if (!edited) setEdited(true);
        } });
      });
    }
    const rx = wide ? w * 0.6 + 24 : 16, ry = wide ? 54 : h - 104;
    cap(ctx, T.now, rx, ry - 22, LC.w, 13);
    matText(ctx, M, rx, ry + 4, INK, 2, wide ? 15 : 13.5);
    if (wide) {
      tag(ctx, T.colNote1, rx, ry + 64, COL.win, 12.5, "left", 700);
      tag(ctx, T.colNote2, rx, ry + 86, COL.neg, 12.5, "left", 700);
      tag(ctx, T.dots, rx, ry + 124, MUTED, 12.5, "left", 600);
      tag(ctx, T.dots2, rx, ry + 144, MUTED, 12.5, "left", 600);
    } else tag(ctx, T.colShort, rx + 170, ry + 14, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={480} wrapRef={wrapRef}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.apply} <b>{Math.round(sv * 100)}%</b></span>
        <input type="range" min={0} max={1} step={0.01} value={sv} onChange={(e) => { done.current = true; setS(Number(e.target.value)); }} />
      </label>
      {edited ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { W.current = PLANE_W.map((r) => [...r]); setEdited(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

const SB: Bounds = [-1.95, 1.95, -1.6, 1.6];
const sgnCol = (v: number, m: number) => { const a = clamp(Math.abs(v) / (m || 1), 0, 1); return a < 0.06 ? "rgba(120,124,134,0.9)" : rgba(v > 0 ? LC.pos : LC.neg, 0.35 + 0.6 * a); };

export function SquashFig() {
  const T = loraFig.squash;
  const av = useRef<number[]>([...PLANE_A]);
  const bv = useRef<number[]>([...PLANE_B]);
  const [sv, setS] = useState(0);
  const [edited, setEdited] = useState(false);
  const done = useRef(false);
  const { wrapRef, clock } = useIntro();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    let s = sv;
    const c = clock(t);
    if (!done.current && c >= 0) {
      const k = F.reduce ? 1 : ease((c - 0.4) / 2.0);
      s = Math.max(sv, k);
      if (k >= 1) { done.current = true; setS(1); }
    }
    const wide = w >= 620, A = av.current, B = bv.current, D = outer(B, A);
    const P = wide ? plane(10, 10, w * 0.6 - 10, h - 20, SB) : plane(8, 8, w - 16, h - 150, SB);
    const m = Math.max(...DOTS.map((p) => Math.abs(dot(A, p))));
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    // where everything lands: the line along B; what lands on 0: the line across A
    ruler(ctx, P, unit(B), rgba(LC.b, 0.7));
    ruler(ctx, P, [-unit(A)[1], unit(A)[0]], rgba(LC.a, 0.45));
    DOTS.forEach((p) => {
      const q = mul2(D, p), at = [lerp(p[0], q[0], s), lerp(p[1], q[1], s)];
      disc(ctx, P.X(at[0]), P.Y(at[1]), wide ? 5 : 4, sgnCol(dot(A, p), m), "#ffffff", 1);
    });
    vec(ctx, P, [0, 0], A, LC.a, 3);
    vec(ctx, P, [0, 0], B, LC.b, 3);
    ctx.restore();
    tipLabel(ctx, P, A, "A", LC.a, 14, 16);
    tipLabel(ctx, P, B, "B", LC.b, 14, 16);
    const nl = [-unit(A)[1] * 1.45, unit(A)[0] * 1.45];
    tag(ctx, T.zero, P.X(nl[0]) + 6, P.Y(nl[1]), rgba(LC.a, 0.9), 12, "left", 700);
    const bl = [unit(B)[0] * 1.75, unit(B)[1] * 1.75];
    tag(ctx, T.line, P.X(bl[0]) - 4, P.Y(bl[1]) - 14, LC.b, 12, "right", 700);
    ([["a", A, LC.a], ["b", B, LC.b]] as [string, number[], string][]).forEach(([id, v, col]) => {
      const x = P.X(v[0]), y = P.Y(v[1]);
      grip(ctx, x, y, col, t, F.fresh && id === "a" && s > 0.98 && !F.reduce);
      F.add({ id, x, y, move: (mx, my) => {
        let u = clamp(P.U(mx), -1.5, 1.5), vv = clamp(P.V(my), -1.3, 1.3);
        const n = Math.hypot(u, vv), lim = id === "a" ? 1.0 : 1.3;
        if (n < 0.25) return;
        if (n > lim) { u *= lim / n; vv *= lim / n; }
        const tgt = id === "a" ? av.current : bv.current;
        tgt[0] = Math.round(u * 20) / 20; tgt[1] = Math.round(vv * 20) / 20;
        if (!edited) setEdited(true);
      } });
    });
    if (F.fresh && s > 0.98) tag(ctx, T.hint, P.X(A[0]) - 20, P.Y(A[1]) - 26, LC.a, 12, "right", 600);
    const rx = wide ? w * 0.6 + 24 : 16, ry = wide ? 54 : h - 122;
    cap(ctx, T.dw, rx, ry - 22, LC.dw, 13);
    matText(ctx, D, rx, ry + 4, INK, 2, wide ? 15 : 13.5);
    const ratio = Math.abs(D[0][0]) + Math.abs(D[0][1]) > 1e-6 ? (Math.abs(D[0][0]) > Math.abs(D[0][1]) ? D[1][0] / D[0][0] : D[1][1] / D[0][1]) : 0;
    tag(ctx, `${T.rows} ${fmt(ratio, 2)}${T.rowsEnd}`, rx, ry + (wide ? 60 : 54), LC.b, 12.5, "left", 700);
    if (wide) {
      tag(ctx, T.color, rx, ry + 100, MUTED, 12.5, "left", 600);
      tag(ctx, T.color2, rx, ry + 120, MUTED, 12.5, "left", 600);
    } else tag(ctx, T.colorShort, rx, ry + 78, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={500} wrapRef={wrapRef}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.apply} <b>{Math.round(sv * 100)}%</b></span>
        <input type="range" min={0} max={1} step={0.01} value={sv} onChange={(e) => { done.current = true; setS(Number(e.target.value)); }} />
      </label>
      {edited ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { av.current = [...PLANE_A]; bv.current = [...PLANE_B]; setEdited(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

const PB: Bounds = [-2.5, 2.5, -2.05, 2.05];
const PDOTS = gridPts(5);

export function PushFig() {
  const T = loraFig.push;
  const [two, setTwo] = useState(false);
  const bv = useRef<number[]>([...PLANE_B]);
  const st = useRef({ k: 0, last: 0 });
  const [edited, setEdited] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const S = st.current, dt = clamp(t - S.last, 0, 0.1);
    S.last = t;
    S.k = F.reduce ? (two ? 1 : 0) : clamp(S.k + (two ? 1 : -1) * dt * 2.4, 0, 1);
    const k = ease(S.k), wide = w >= 620, B = bv.current;
    const D = lerpM(outer(B, PLANE_A), PLANE_TWO, k);
    const P = wide ? plane(10, 10, w * 0.6 - 10, h - 20, PB) : plane(8, 8, w - 16, h - 120, PB);
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    warpedGrid(ctx, P, PLANE_W, rgba(LC.w, 0.14));
    PDOTS.forEach((p) => {
      const base = mul2(PLANE_W, p), add = mul2(D, p), end = [base[0] + add[0], base[1] + add[1]];
      disc(ctx, P.X(base[0]), P.Y(base[1]), 4.5, rgba(LC.w, 0.45), null);
      vec(ctx, P, base, end, LC.dw, 2.4);
      disc(ctx, P.X(end[0]), P.Y(end[1]), 4.5, INK, "#ffffff", 1.2);
    });
    if (k < 0.02) vec(ctx, P, [0, 0], B, LC.b, 3);
    ctx.restore();
    if (k < 0.02) {
      tipLabel(ctx, P, B, "B", LC.b, 14, 16);
      const x = P.X(B[0]), y = P.Y(B[1]);
      grip(ctx, x, y, LC.b, t, F.fresh && !F.reduce);
      F.add({ id: "b", x, y, move: (mx, my) => {
        let u = clamp(P.U(mx), -1.4, 1.4), vv = clamp(P.V(my), -1.2, 1.2);
        const n = Math.hypot(u, vv);
        if (n < 0.3) return;
        if (n > 1.2) { u *= 1.2 / n; vv *= 1.2 / n; }
        bv.current = [Math.round(u * 20) / 20, Math.round(vv * 20) / 20];
        if (!edited) setEdited(true);
      } });
      if (F.fresh) tag(ctx, T.hint, x + 22, y + 18, LC.b, 12, "left", 600);
    }
    const rx = wide ? w * 0.6 + 24 : 16, ry = wide ? 54 : h - 96;
    const leg: [string, string][] = [[T.base, rgba(LC.w, 0.6)], [T.added, LC.dw], [T.after, INK]];
    leg.forEach(([s, col], i) => {
      const y = ry + i * (wide ? 24 : 20);
      if (i === 1) seg(ctx, rx, y, rx + 16, y, col, 3); else disc(ctx, rx + 8, y, 5, col, null);
      tag(ctx, s, rx + 26, y, MUTED, wide ? 12.5 : 12, "left", 600);
    });
    const say = two ? T.sayTwo : T.sayOne;
    tag(ctx, say, rx, ry + (wide ? 96 : 66), two ? LC.dw : LC.b, wide ? 13.5 : 12.5, "left", 800);
    if (wide) {
      cap(ctx, T.dw, rx, ry + 140, LC.dw, 12.5);
      matText(ctx, D, rx, ry + 166, INK, 2, 14);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        <button type="button" className={!two ? "on" : ""} onClick={() => setTwo(false)}>{T.one}</button>
        <button type="button" className={two ? "on" : ""} onClick={() => setTwo(true)}>{T.two}</button>
      </div>
      {edited && !two ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { bv.current = [...PLANE_B]; setEdited(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

