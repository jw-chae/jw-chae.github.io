"use client";

/** LoRA essay figures for 09 (merge), 10 (where to attach), 11 (QLoRA). */

import { useRef, useState } from "react";
import { INK, MUTED, chip, clamp, ease, fmt, lerp, rgba, seg, span, tag, text, useFig } from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { loraFig } from "./lora-essay-copy";
import {
  ADAPTERS, BLOCK, EVEN16, LLM7, MODULES, NF4, SIZES_B, W3, adapterMat, addScaled, mergeCheck, quantize, totalParams, trainMemory,
  type Mode, type ModuleKey,
} from "./lora-essay-math";
import { LC, big, cap, grid, useStamp, varrow, vbar, vecStr } from "./lora-fig-util";

const SUB = ["₁", "₂", "₃"];

/* ------------------------------------------------------------------ */
/* 09 · Merge: B·A slides into W, and the output does not move           */
/* ------------------------------------------------------------------ */

const BA1 = adapterMat(0);

function arrowLine(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string) {
  seg(ctx, x1, y1, x2, y2, color, 1.6);
  const a = Math.atan2(y2 - y1, x2 - x1), hd = 7;
  ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - hd * Math.cos(a - 0.45), y2 - hd * Math.sin(a - 0.45)); ctx.lineTo(x2 - hd * Math.cos(a + 0.45), y2 - hd * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill(); ctx.restore();
}

export function FoldFig() {
  const T = loraFig.fold;
  const [merged, setMerged] = useState(false);
  const st = useRef({ k: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const S = st.current, dt = clamp(t - S.last, 0, 0.1);
    S.last = t;
    S.k = F.reduce ? (merged ? 1 : 0) : clamp(S.k + (merged ? 1 : -1) * dt * 0.7, 0, 1);
    const k = S.k, wide = w >= 620;
    const pA = span(k, 0, 0.3), pMove = span(k, 0.3, 0.7), pAdd = span(k, 0.7, 0.95);
    const cell = wide ? 40 : 30, cs = wide ? 36 : 26;
    const xc = wide ? 66 : 40, yc = wide ? 170 : 150;
    const wx = wide ? 170 : 110, wy = wide ? 30 : 32;                   // W on the top path
    const ax = wx, ay = wide ? 250 : 222, bxx = wx + 3 * cs + (wide ? 70 : 46), by = ay - cs;   // A then B on the bottom path
    const px = wide ? 470 : w - 26, py = wide ? 170 : 150;             // where the two paths are added
    chip(ctx, xc, yc, wide ? 84 : 64, 30, wide ? "x = [2, 1, 1]" : "x", { stroke: rgba(LC.x, 0.6), color: LC.x, size: wide ? 13 : 13 });
    // paths
    const fade = 1 - pAdd;
    arrowLine(ctx, xc + (wide ? 42 : 32), yc - 6, wx - 8, wy + 1.5 * cell, rgba(LC.w, 0.6));
    arrowLine(ctx, wx + 3 * cell + 6, wy + 1.5 * cell, px - 14, py - 8, rgba(LC.w, 0.6));
    if (fade > 0.02) {
      arrowLine(ctx, xc + (wide ? 42 : 32), yc + 6, ax - 8, ay + cs / 2, rgba(LC.dw, 0.6 * fade));
      if (pA < 0.5) arrowLine(ctx, ax + 3 * cs + 6, ay + cs / 2, bxx - 8, ay + cs / 2, rgba(LC.dw, 0.6 * fade * (1 - 2 * pA)));
      arrowLine(ctx, bxx + cs + 6, ay + cs / 2, px - 12, py + 10, rgba(LC.dw, 0.6 * fade));
    }
    if (fade > 0.02) {
      ctx.save(); ctx.globalAlpha = fade; ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.strokeStyle = MUTED; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
      text(ctx, "+", px, py + 0.5, rgba(MUTED, fade), 16, "center", 800);
    }
    // W turns into W' as B·A is added in
    const Wnow = addScaled(W3, BA1, pAdd);
    cap(ctx, pAdd > 0.5 ? T.merged : T.w, wx, wy - 14, pAdd > 0.5 ? LC.dw : LC.w, 12.5);
    grid(ctx, wx, wy, cell, Wnow, { scale: 3, digits: 1, frame: pAdd > 0.5 ? LC.dw : LC.w, fs: wide ? 13 : 11 });
    // the branch: A and B, then their product, which flies up onto W
    if (pA < 1) {
      ctx.save(); ctx.globalAlpha = 1 - pA;
      grid(ctx, ax, ay, cs, [ADAPTERS[0].A], { scale: 1.5, digits: 2, frame: LC.a, fs: wide ? 11.5 : 10.5 });
      grid(ctx, bxx, by, cs, ADAPTERS[0].B.map((v) => [v]), { scale: 1.5, digits: 2, frame: LC.b, fs: wide ? 11.5 : 10.5 });
      ctx.restore();
      tag(ctx, "A", ax + 1.5 * cs, ay + cs + 14, rgba(LC.a, 1 - pA), 13, "center", 800);
      tag(ctx, "B", bxx + cs / 2, by + 3 * cs + 14, rgba(LC.b, 1 - pA), 13, "center", 800);
    }
    if (pA > 0 && pAdd < 1) {
      const gx = lerp(ax, wx, pMove), gy = lerp(ay - cell, wy, pMove);
      grid(ctx, gx, gy, cell, BA1, { scale: 2, digits: 1, frame: LC.dw, alpha: pA * (1 - pAdd) * 0.92, fs: wide ? 13 : 11 });
      if (pMove < 0.5) tag(ctx, T.ba, gx + 3 * cell + 10, gy + 1.5 * cell, rgba(LC.dw, pA), 12.5, "left", 800);
    }
    // the output, two ways
    const two = mergeCheck(1, 0), y0 = two.main;
    const ox = wide ? 600 : 70, base = wide ? h - 50 : h - 50, kk = wide ? 21 : 18, gapX = wide ? 90 : 100;
    cap(ctx, T.out, ox - 40, wide ? 30 : base - 6 * kk - 20, INK, 12.5);
    seg(ctx, ox - gapX / 2, base, ox + gapX * 2.5, base, "rgba(15,23,42,0.3)", 1);
    two.onePath.forEach((v, i) => {
      const x = ox + i * gapX;
      ctx.save(); ctx.globalAlpha = 1 - pAdd; vbar(ctx, x, base, 26, y0[i], kk, rgba(LC.w, 0.5)); varrow(ctx, x, base - y0[i] * kk, base - v * kk, LC.dw, 3.4); ctx.restore();
      ctx.save(); ctx.globalAlpha = pAdd; vbar(ctx, x, base, 26, v, kk, rgba(INK, 0.7)); ctx.restore();
      tag(ctx, fmt(v, 2), x, base - Math.max(v, y0[i]) * kk - 14, INK, 13, "center", 800);
      text(ctx, `y${SUB[i]}`, x, base + 14, MUTED, 12, "center", 700);
    });
    const lx = wide ? ox - 40 : 16, ly = wide ? 62 : wy + 3 * cell + 6;
    if (wide) {
      tag(ctx, `${T.twoPath} ${vecStr(two.twoPath, 2)}`, lx, ly, MUTED, 12, "left", 600);
      tag(ctx, `${T.onePath} ${vecStr(two.onePath, 2)}`, lx, ly + 20, MUTED, 12, "left", 600);
      tag(ctx, `${T.gap} ${two.gap.toFixed(3)}`, lx, ly + 44, LC.b, 13, "left", 800);
    }
    tag(ctx, `${T.mults} ${pAdd > 0.5 ? "9" : "9 + 6 = 15"}`, wide ? lx : 16, wide ? ly + 68 : h - 12, INK, 12.5, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={352} hm={480}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <button type="button" className={!merged ? "on" : ""} onClick={() => setMerged(false)}>{T.split}</button>
        <button type="button" className={merged ? "on" : ""} onClick={() => setMerged(true)}>{T.merge}</button>
      </div>
    </Figure>
  );
}

export function MixFig() {
  const T = loraFig.mix;
  const [w1, setW1] = useState(1);
  const [w2, setW2] = useState(0);
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, m = mergeCheck(w1, w2), y0 = m.main;
    const cell = wide ? 56 : 40, gx = wide ? 40 : 16, gy = wide ? 62 : 50;
    cap(ctx, T.merged, gx, gy - 22, LC.dw, 12.5);
    grid(ctx, gx, gy, cell, m.merged, { scale: 3, digits: 2, frame: LC.dw, fs: wide ? 13 : 11 });
    tag(ctx, `W' = W + ${fmt(w1, 1)}·B₁A₁ + ${fmt(w2, 1)}·B₂A₂`, gx, gy + 3 * cell + 18, INK, wide ? 13 : 12, "left", 700);
    const back = Math.abs(w1) < 1e-9 && Math.abs(w2) < 1e-9;
    if (back) tag(ctx, T.back, gx, gy + 3 * cell + 40, LC.b, 12.5, "left", 800);
    // output: W's part, then each adapter's part stacked on top
    const ox = wide ? gx + 3 * cell + 150 : 70, base = wide ? h - 70 : h - 36, k = wide ? 26 : 19, gapX = wide ? 110 : 100;
    seg(ctx, ox - gapX / 2, base, ox + gapX * 2.5, base, "rgba(15,23,42,0.3)", 1);
    y0.forEach((v, i) => {
      const x = ox + i * gapX, a1 = v + m.sides[0][i], a2 = a1 + m.sides[1][i];
      vbar(ctx, x, base, 26, v, k, rgba(LC.w, 0.5));
      varrow(ctx, x - 6, base - v * k, base - a1 * k, LC.dw, 3.2);
      varrow(ctx, x + 6, base - a1 * k, base - a2 * k, LC.ad2, 3.2);
      tag(ctx, fmt(m.onePath[i], 2), x, base - Math.max(v, a1, a2) * k - 14, INK, 13, "center", 800);
      text(ctx, `y${SUB[i]}`, x, base + 14, MUTED, 12, "center", 700);
    });
    const lx = wide ? ox - 40 : 16, ly = wide ? 30 : gy + 3 * cell + (back ? 62 : 44);
    tag(ctx, T.leg1, lx, ly, LC.dw, 12, "left", 700);
    tag(ctx, T.leg2, lx + (wide ? 150 : 160), ly, LC.ad2, 12, "left", 700);
    tag(ctx, `${T.gap} ${m.gap.toFixed(3)}`, wide ? lx : 16, wide ? h - 22 : ly + 22, LC.b, 12.5, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={430}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.w1} <b>{fmt(w1, 1)}</b></span>
        <input type="range" min={0} max={1.5} step={0.1} value={w1} onChange={(e) => setW1(Number(e.target.value))} />
      </label>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.w2} <b>{fmt(w2, 1)}</b></span>
        <input type="range" min={0} max={1.5} step={0.1} value={w2} onChange={(e) => setW2(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 10 · One block of a 7B model: tap matrices to attach branches         */
/* ------------------------------------------------------------------ */

const RS10 = [1, 2, 4, 8, 16, 32, 64];

export function ModulesFig() {
  const T = loraFig.modules;
  const [on, setOn] = useState<ModuleKey[]>(["q", "v"]);
  const [ri, setRi] = useState(3);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, r = RS10[ri], n = totalParams(on, r);
    const s = wide ? 64 : 50, tall = s * (LLM7.mlp / LLM7.d), gap = wide ? 18 : 12;
    const th = Math.max(1.5, s * (r / LLM7.d));
    const ax0 = wide ? 30 : 16, ay = wide ? 70 : 52;
    const mx0 = wide ? ax0 + 4 * (s + gap) + 30 : 16, my = wide ? 40 : ay + s + 74;
    cap(ctx, T.attn, ax0, ay - 22, INK, 12.5);
    cap(ctx, T.mlp, mx0, my - 22, INK, 12.5);
    const box = (x: number, y: number, bw: number, bh: number, active: boolean) => {
      ctx.save(); ctx.fillStyle = active ? rgba(LC.w, 0.72) : rgba(LC.w, 0.22); ctx.fillRect(x, y, bw, bh); ctx.restore();
      if (active) {
        ctx.save(); ctx.fillStyle = LC.dw; ctx.fillRect(x - th - 3, y, th, bh); ctx.fillRect(x, y - th - 3, bw, th); ctx.restore();
      }
    };
    (["q", "k", "v", "o"] as ModuleKey[]).forEach((key, i) => {
      const x = ax0 + i * (s + gap), active = on.includes(key);
      box(x, ay, s, s, active);
      text(ctx, T.names[key], x + s / 2, ay + s / 2, active ? "#ffffff" : MUTED, wide ? 13 : 12, "center", 800);
      F.add({ id: key, x: x + s / 2, y: ay + s / 2, w: s + 10, hh: s + 10, tap: () => setOn((o) => (o.includes(key) ? o.filter((v) => v !== key) : [...o, key])) });
    });
    const mActive = on.includes("mlp");
    [0, 1, 2].forEach((i) => {
      const x = mx0 + i * (s + gap);
      box(x, my, s, tall, mActive);
      text(ctx, T.mlpNames[i], x + s / 2, my + tall / 2, mActive ? "#ffffff" : MUTED, wide ? 12 : 11, "center", 800);
    });
    const mw = 3 * s + 2 * gap;
    F.add({ id: "mlp", x: mx0 + mw / 2, y: my + tall / 2, w: mw + 10, hh: tall + 10, tap: () => setOn((o) => (o.includes("mlp") ? o.filter((v) => v !== "mlp") : [...o, "mlp"])) });
    if (F.fresh) tag(ctx, T.hint, ax0, ay + s + 22, LC.dw, 12, "left", 600);
    tag(ctx, T.scale, wide ? ax0 : 16, wide ? ay + s + 50 : my + tall + 18, MUTED, 11.5, "left", 600);
    // counts for the whole model
    const rx = wide ? mx0 + mw + 50 : 16, ry = wide ? 54 : my + tall + 52;
    tag(ctx, T.count, rx, ry, MUTED, 12.5, "left", 700);
    tag(ctx, big(n), rx, ry + 28, LC.dw, wide ? 26 : 22, "left", 800);
    const share = n / LLM7.params;
    tag(ctx, `${T.share} ${(share * 100).toFixed(share < 0.01 ? 3 : 2)}%`, rx, ry + 58, INK, wide ? 14 : 13, "left", 800);
    tag(ctx, `${T.file} ${((n * 2) / 1e6).toFixed(1)}MB`, rx, ry + 82, MUTED, 12.5, "left", 600);
    if (wide) tag(ctx, T.blocks, rx, ry + 106, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={260} hm={480}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.modules}>
        <span>{T.modules}</span>
        {MODULES.map((m) => <button key={m} type="button" className={on.includes(m) ? "on" : ""} onClick={() => setOn((o) => (o.includes(m) ? o.filter((v) => v !== m) : [...o, m]))}>{T.names[m]}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.r} <b>{RS10[ri]}</b></span>
        <input type="range" min={0} max={RS10.length - 1} step={1} value={ri} onChange={(e) => setRi(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 11 · Four bits: every frozen weight snaps to one of 16 values         */
/* ------------------------------------------------------------------ */

const AMAX = Math.max(...BLOCK.map(Math.abs));
const Q_EVEN = quantize(BLOCK, EVEN16), Q_NF4 = quantize(BLOCK, NF4);
const SIG = Math.sqrt(BLOCK.reduce((s, v) => s + v * v, 0) / BLOCK.length) / AMAX;
const jit = (i: number) => ((i * 37) % 19) / 18;

export function SnapFig() {
  const T = loraFig.snap;
  const [nf, setNf] = useState(false);
  const st = useRef({ k: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const S = st.current, dt = clamp(t - S.last, 0, 0.1);
    S.last = t;
    S.k = F.reduce ? (nf ? 1 : 0) : clamp(S.k + (nf ? 1 : -1) * dt * 2, 0, 1);
    const k = ease(S.k), wide = w >= 620;
    const x0 = wide ? 60 : 22, x1 = w - (wide ? 60 : 22), X = (u: number) => x0 + ((u + 1) / 2) * (x1 - x0);
    const levels = EVEN16.map((v, i) => lerp(v, NF4[i], k));
    const qa = Q_EVEN.q.map((v, i) => lerp(v, Q_NF4.q[i], k) / AMAX);
    const bandTop = wide ? 48 : 46, bandH = wide ? 70 : 64, axis = bandTop + bandH + (wide ? 64 : 58);
    cap(ctx, T.orig, x0, bandTop - 22, LC.w, 12.5);
    // where the weights crowd: the bell curve behind the dots
    ctx.save(); ctx.fillStyle = rgba(LC.w, 0.08); ctx.beginPath(); ctx.moveTo(X(-1), bandTop + bandH);
    for (let i = 0; i <= 120; i++) { const u = -1 + (2 * i) / 120, d = Math.exp(-(u * u) / (2 * SIG * SIG)); ctx.lineTo(X(u), bandTop + bandH - d * bandH * 0.95); }
    ctx.lineTo(X(1), bandTop + bandH); ctx.closePath(); ctx.fill(); ctx.restore();
    // each weight, a line to the value it is stored as, and the 16 values on the axis
    BLOCK.forEach((v, i) => {
      const u = v / AMAX, yy = bandTop + 6 + jit(i) * (bandH - 12);
      seg(ctx, X(u), yy, X(qa[i]), axis, rgba(LC.dw, 0.28), 1);
    });
    BLOCK.forEach((v, i) => { const u = v / AMAX, yy = bandTop + 6 + jit(i) * (bandH - 12); ctx.save(); ctx.fillStyle = rgba(LC.w, 0.85); ctx.beginPath(); ctx.arc(X(u), yy, wide ? 3.6 : 3, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
    seg(ctx, X(-1) - 8, axis, X(1) + 8, axis, "rgba(15,23,42,0.45)", 1.2);
    levels.forEach((l) => seg(ctx, X(l), axis - 9, X(l), axis + 9, LC.dw, 2.2));
    [-1, 0, 1].forEach((u) => text(ctx, fmt(u, 0), X(u), axis + 22, MUTED, 11.5, "center", 600));
    // how many weights land on each value
    const counts = levels.map(() => 0);
    qa.forEach((u) => { let bi = 0; levels.forEach((l, j) => { if (Math.abs(l - u) < Math.abs(levels[bi] - u)) bi = j; }); counts[bi]++; });
    const dotR = wide ? 3 : 2.4;
    counts.forEach((c, j) => { for (let q = 0; q < c; q++) { ctx.save(); ctx.fillStyle = LC.dw; ctx.beginPath(); ctx.arc(X(levels[j]), axis + 36 + q * (2 * dotR + 1.5), dotR, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } });
    cap(ctx, T.stored, x0, wide ? axis - 22 : h - 38, LC.dw, 12.5);
    const err = lerp(Q_EVEN.rel, Q_NF4.rel, k);
    tag(ctx, `${T.err} ${(err * 100).toFixed(1)}%`, x1, wide ? axis - 22 : h - 38, INK, wide ? 14 : 13, "right", 800);
    tag(ctx, nf ? T.sayNf : T.sayEven, x1, h - 16, nf ? LC.dw : MUTED, 12, "right", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={350}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.levels}>
        <span>{T.levels}</span>
        <button type="button" className={!nf ? "on" : ""} onClick={() => setNf(false)}>{T.even}</button>
        <button type="button" className={nf ? "on" : ""} onClick={() => setNf(true)}>{T.nf4}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 11 · What has to sit on the GPU while training, one cell per GB       */
/* ------------------------------------------------------------------ */

const MODES: Mode[] = ["full", "lora", "qlora"];

export function FitFig() {
  const T = loraFig.fit;
  const [mode, setMode] = useState<Mode>("full");
  const [si, setSi] = useState(3);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, m = trainMemory(SIZES_B[si], mode), total = m.weights + m.extra;
    const el = F.reduce ? 99 : stamp(`${mode}-${si}`, t);
    const cs = wide ? 12 : Math.min(9, (w - 30) / 34), gp = wide ? 1.5 : 1, rows = 24;
    const x0 = wide ? 30 : 15, y0 = wide ? 44 : 40;
    const cellAt = (c: number) => [x0 + Math.floor(c / rows) * (cs + gp), y0 + (c % rows) * (cs + gp)];
    const draw = (from: number, to: number, color: string) => {
      for (let c = Math.floor(from); c < Math.ceil(to); c++) {
        const col = Math.floor(c / rows), a = ease((el - col * 0.03) / 0.25);
        if (a <= 0) continue;
        const frac = clamp(Math.min(to, c + 1) - Math.max(from, c), 0, 1), [x, y] = cellAt(c);
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fillRect(x, y, cs * frac, cs); ctx.restore();
      }
    };
    draw(0, m.weights, rgba(LC.w, mode === "qlora" ? 0.55 : 0.8));
    draw(m.weights, total, mode === "full" ? "rgba(224,49,79,0.55)" : LC.dw);
    // one 48GB card is the first two columns
    const gw = 2 * (cs + gp) - gp, gh = rows * (cs + gp) - gp;
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x0 - 3, y0 - 3, gw + 6, gh + 6); ctx.restore();
    tag(ctx, T.card, x0 - 3, y0 - 16, INK, 12, "left", 800);
    const usedCols = Math.ceil(total / rows);
    if (usedCols > 2) seg(ctx, x0 + gw + 5, y0 + gh + 10, x0 + usedCols * (cs + gp), y0 + gh + 10, rgba(LC.target, 0.7), 1.4);
    // readouts
    const rx = wide ? x0 + 34 * (cs + gp) + 24 : 15, ry = wide ? 58 : y0 + gh + 38;
    tag(ctx, `${total >= 100 ? Math.round(total) : total.toFixed(1)}GB`, rx, ry + 6, total <= 48 ? "#0f9d6a" : LC.target, wide ? 28 : 22, "left", 800);
    const cards = Math.ceil(total / 48);
    tag(ctx, total <= 48 ? T.fits : `${T.cards} ${cards}${T.cardsUnit}`, rx, ry + 34, total <= 48 ? "#0f9d6a" : LC.target, 13, "left", 800);
    const gbs = (v: number) => (v >= 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10));
    const l1 = `${T.weights} ${gbs(m.weights)}GB`, l2 = `${mode === "full" ? T.extraFull : T.extraLora} ${gbs(m.extra)}GB`;
    const ly = wide ? ry + 70 : ry + 60;
    ctx.save(); ctx.fillStyle = rgba(LC.w, 0.8); ctx.fillRect(rx, ly - 5, 10, 10); ctx.fillStyle = mode === "full" ? "rgba(224,49,79,0.55)" : LC.dw; ctx.fillRect(rx, ly + 17, 10, 10); ctx.restore();
    tag(ctx, l1, rx + 18, ly, MUTED, 12.5, "left", 600);
    tag(ctx, l2, rx + 18, ly + 22, MUTED, 12.5, "left", 600);
    tag(ctx, T.cell, wide ? rx : 15, wide ? ly + 56 : h - 14, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={440}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        {MODES.map((md) => <button key={md} type="button" className={mode === md ? "on" : ""} onClick={() => setMode(md)}>{T.modes[md]}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.size}>
        <span>{T.size}</span>
        {SIZES_B.map((b, i) => <button key={b} type="button" className={si === i ? "on" : ""} onClick={() => setSi(i)}>{`${b}B`}</button>)}
      </div>
    </Figure>
  );
}

