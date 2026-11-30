"use client";

/** Transformer essay figures for 11 (residual, MLP, LayerNorm), 12 (causal mask), 13 (encoder and decoder), 14 (output and loss). */

import { useRef, useState } from "react";
import { CROSS_OTHER, OUT_ANSWER, OUT_Z0, maskedWeights, outStep, softmax } from "./tf-math";
import { fillBlank } from "./walk-math";
import {
  COL, INK, MUTED, chip, clamp, clipTo, disc, ease, fmt, grip, hbar, lerp, paper, pct, plane, rgba, seg, span, tag, text, tipLabel, useFig, vec,
  type Bounds,
} from "./fig-kit";
import { Figure } from "./fig-frame";
import { tfFig } from "./tf-essay-copy";

type V2 = number[];
const dec = (v: number) => v.toFixed(2);
const relu = (v: number) => Math.max(0, v);

/** Animation clock that restarts whenever `key` changes. */
function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/* ------------------------------------------------------------------ */
/* 11a · The residual stream: each sublayer adds an arrow               */
/* ------------------------------------------------------------------ */

const X0: V2 = [0.6, 0.7];
const DELTAS: V2[] = [[-0.3, -0.05], [0.1, -0.25], [-0.15, 0.1], [0.2, -0.1]];   // attn 1, MLP 1, attn 2, MLP 2 (hand-set)
const ATT_C = "#0f9d6a", MLP_C = "#c27300";
const RS_BOUNDS: Bounds = [-0.75, 1.25, -0.45, 1.05];

export function ResidualFig() {
  const T = tfFig.residual;
  const [mode, setMode] = useState<"add" | "over">("add");
  const [k, setK] = useState(4);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const el = F.reduce ? 9 : stamp(`${mode}${k}`, t), g = ease(el / 0.6), wide = w >= 620;
    const P = wide ? plane(10, 10, w * 0.62 - 10, h - 20, RS_BOUNDS) : plane(10, 10, w - 20, h - 150, RS_BOUNDS);
    const xHat = [X0[0] / Math.hypot(...X0), X0[1] / Math.hypot(...X0)];
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    const cols = [COL.word[2], ATT_C, MLP_C, ATT_C, MLP_C];
    let cur: V2 = X0;
    if (mode === "add") {
      vec(ctx, P, [0, 0], X0, COL.word[2], 3.2);
      let at = X0;
      for (let i = 0; i < k; i++) {
        const nx = [at[0] + DELTAS[i][0], at[1] + DELTAS[i][1]];
        vec(ctx, P, at, i === k - 1 ? [lerp(at[0], nx[0], g), lerp(at[1], nx[1], g)] : nx, cols[i + 1], 2.8);
        at = nx;
      }
      cur = at;
      if (k > 0) vec(ctx, P, [0, 0], cur, rgba(INK, 0.55 * g), 2, 1);
    } else {
      // overwrite: each sublayer's output replaces the vector
      for (let i = 0; i <= k; i++) {
        const v = i === 0 ? X0 : DELTAS[i - 1], last = i === k;
        vec(ctx, P, [0, 0], v, rgba(cols[i], last ? 1 : 0.18), last ? 3.2 : 2);
      }
      cur = k === 0 ? X0 : DELTAS[k - 1];
    }
    ctx.restore();
    tipLabel(ctx, P, X0, "cats x", rgba(COL.word[2], mode === "over" && k > 0 ? 0.4 : 1), 13, 14);
    disc(ctx, P.X(cur[0]), P.Y(cur[1]), 6.5, "#ffffff", INK, 2.2);
    const keep = cur[0] * xHat[0] + cur[1] * xHat[1];
    const rx = wide ? w * 0.64 : 16, ry = wide ? 40 : h - 130;
    tag(ctx, T.steps[k], rx, ry, INK, 15, "left", 800);
    tag(ctx, T.keep, rx, ry + 36, MUTED, 12.5, "left", 600);
    tag(ctx, fmt(keep), rx, ry + 62, keep > 0.5 ? COL.win : COL.neg, 24, "left", 800);
    hbar(ctx, rx, ry + 84, wide ? w - rx - 30 : w - 32, 10, keep / 1.2, keep > 0.5 ? COL.win : COL.neg);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={480}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        <button type="button" className={mode === "add" ? "on" : ""} onClick={() => setMode("add")}>{T.add}</button>
        <button type="button" className={mode === "over" ? "on" : ""} onClick={() => setMode("over")}>{T.over}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.step} <b>{T.steps[k]}</b></span>
        <input type="range" min={0} max={4} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 11b · An MLP neuron: projection, bias, ReLU makes an AND             */
/* ------------------------------------------------------------------ */

/** Three hand-set neurons on (verb is talk-like, object is alive): rows of W_1 and biases; each writes one particle. */
const NEURONS = [
  { w: [1, 1], b: -1.2 },      // 에게: talk AND alive
  { w: [1, -1], b: -0.3 },     // 에: talk AND not alive
  { w: [-1, 0], b: 0.5 },      // 를: not talk
];
const N_COL = [COL.win, "#c2410c", COL.word[1]];

/** The part of a polygon where w·x + b > 0 (one Sutherland-Hodgman step). */
function halfPlane(w: number[], b: number, poly: V2[]): V2[] {
  const f = (q: V2) => w[0] * q[0] + w[1] * q[1] + b, out: V2[] = [];
  poly.forEach((a, i) => {
    const c = poly[(i + 1) % poly.length], fa = f(a), fc = f(c);
    if (fa > 0) out.push(a);
    if (fa > 0 !== fc > 0) { const u = fa / (fa - fc); out.push([a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u]); }
  });
  return out;
}
const WRITE = 4;
const PRESETS: V2[] = [[1, 1], [0, 1], [1, 0]];
const ML_BOUNDS: Bounds = [-0.25, 1.35, -0.25, 1.35];

export function MlpFig() {
  const T = tfFig.mlp;
  const x = useRef<V2>([1, 1]);
  const [, setTick] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, X = x.current;
    const P = wide ? plane(30, 14, w * 0.5 - 30, h - 40, ML_BOUNDS) : plane(30, 10, w - 40, h * 0.52, ML_BOUNDS);
    const pre = NEURONS.map((n) => n.w[0] * X[0] + n.w[1] * X[1] + n.b), act = pre.map(relu);
    const probs = softmax(act.map((a) => WRITE * a));
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.25);
    // each neuron is on in a half-plane: w·x + b > 0
    NEURONS.forEach((n, i) => {
      const [x0, x1, y0, y1] = ML_BOUNDS, poly = halfPlane(n.w, n.b, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
      if (poly.length > 2) {
        ctx.save(); ctx.fillStyle = rgba(N_COL[i], act[i] > 0 ? 0.2 : 0.07); ctx.beginPath();
        poly.forEach((q, j) => (j ? ctx.lineTo(P.X(q[0]), P.Y(q[1])) : ctx.moveTo(P.X(q[0]), P.Y(q[1]))));
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
      // the boundary w·x + b = 0
      const ends: V2[] = Math.abs(n.w[1]) > 1e-6
        ? [[x0, (-n.b - n.w[0] * x0) / n.w[1]], [x1, (-n.b - n.w[0] * x1) / n.w[1]]]
        : [[-n.b / n.w[0], y0], [-n.b / n.w[0], y1]];
      seg(ctx, P.X(ends[0][0]), P.Y(ends[0][1]), P.X(ends[1][0]), P.Y(ends[1][1]), rgba(N_COL[i], 0.8), 1.6, [5, 4]);
    });
    ctx.restore();
    tag(ctx, T.ax, P.X(1.33), P.Y(-0.2), MUTED, 11.5, "right", 600);
    tag(ctx, T.ay, P.X(-0.2), P.Y(1.3), MUTED, 11.5, "left", 600);
    PRESETS.forEach((q, i) => { disc(ctx, P.X(q[0]), P.Y(q[1]), 3, MUTED, null); tag(ctx, T.pre[i], P.X(q[0]) + (q[0] > 0.5 ? -8 : 8), P.Y(q[1]) + 14, MUTED, 11, q[0] > 0.5 ? "right" : "left", 600); });
    const px = P.X(X[0]), py = P.Y(X[1]);
    disc(ctx, px, py, 8, INK, "#ffffff", 2);
    grip(ctx, px, py, INK, t, F.fresh && !F.reduce);
    F.add({ id: "x", x: px, y: py, move: (mx, my) => { x.current = [clamp(P.U(mx), -0.2, 1.3), clamp(P.V(my), -0.2, 1.3)]; setTick((v) => v + 1); } });
    // the hidden layer and what it writes
    const rx = wide ? w * 0.54 : 16, rw = wide ? w - rx - 24 : w - 32, ry = wide ? 34 : h * 0.52 + 40;
    tag(ctx, T.neurons, rx, ry - 12, INK, 13, "left", 800);
    NEURONS.forEach((n, i) => {
      const y = ry + 18 + i * 40;
      text(ctx, T.n[i], rx, y, N_COL[i], 13, "left", 800);
      text(ctx, `${fmt(n.w[0], 0)}·x₁ ${n.w[1] >= 0 ? "+" : "−"} ${fmt(Math.abs(n.w[1]), 0)}·x₂ ${n.b >= 0 ? "+" : "−"} ${fmt(Math.abs(n.b), 1)} = ${fmt(pre[i])}`, rx + 96, y, MUTED, 12, "left", 600);
      hbar(ctx, rx + 96, y + 10, rw - 96 - 50, 8, act[i] / 1.2, N_COL[i]);
      text(ctx, `ReLU ${fmt(act[i])}`, rx + rw, y + 14, act[i] > 0 ? N_COL[i] : MUTED, 12, "right", 700);
    });
    const oy = ry + 18 + 3 * 40 + 14;
    tag(ctx, T.out, rx, oy, INK, 13, "left", 800);
    T.parts.forEach((s, i) => {
      const y = oy + 26 + i * 26, win = probs[i] === Math.max(...probs);
      text(ctx, s, rx, y, win ? N_COL[i] : INK, 14, "left", win ? 800 : 600);
      hbar(ctx, rx + 56, y - 6, rw - 56 - 50, 12, probs[i], rgba(N_COL[i], win ? 0.95 : 0.4));
      text(ctx, pct(probs[i]), rx + rw, y, INK, 12.5, "right", 700);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={700}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.presets}>
        <span>{T.presets}</span>
        {PRESETS.map((q, i) => <button key={T.pre[i]} type="button" onClick={() => { x.current = [...q]; setTick((v) => v + 1); }}>{T.pre[i]}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 11c · LayerNorm: mean 0, standard deviation 1, order kept            */
/* ------------------------------------------------------------------ */

const LN0 = [0.9, -0.4, 1.6, 0.2, -1.1, 0.5, 2.4, -0.3];
const stats = (v: number[]) => { const m = v.reduce((a, b) => a + b, 0) / v.length; const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); return { m, sd }; };

export function LayerNormFig() {
  const T = tfFig.ln;
  const v = useRef<number[]>([...LN0]);
  const [edited, setEdited] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, x = v.current, { m, sd } = stats(x), y = x.map((a) => (a - m) / (sd + 1e-6));
    const panels = wide ? [{ x: 20, w: w / 2 - 30 }, { x: w / 2 + 10, w: w / 2 - 30 }] : [{ x: 16, w: w - 32 }, { x: 16, w: w - 32 }];
    const ph = wide ? h - 70 : (h - 110) / 2, tops = wide ? [40, 40] : [40, 40 + ph + 50];
    [[x, T.before, { m, sd }], [y, T.after, stats(y)]].forEach(([vals, name, st], j) => {
      const p = panels[j], top = tops[j], vs = vals as number[], S = st as { m: number; sd: number };
      const zero = top + ph / 2, k = ph / 2 / 3, bw = p.w / vs.length;
      tag(ctx, `${name}  ·  ${T.mean} ${fmt(S.m)}  ·  ${T.sd} ${fmt(S.sd)}`, p.x, top - 16, INK, 12.5, "left", 800);
      ctx.save(); ctx.fillStyle = rgba(COL.b, 0.07); ctx.fillRect(p.x, zero - (S.m + S.sd) * k, p.w, 2 * S.sd * k); ctx.restore();
      seg(ctx, p.x, zero, p.x + p.w, zero, "rgba(15,23,42,0.25)", 1);
      seg(ctx, p.x, zero - S.m * k, p.x + p.w, zero - S.m * k, COL.b, 1.4, [5, 4]);
      vs.forEach((a, i) => {
        const bx = p.x + i * bw + bw * 0.18, bh = clamp(a, -3, 3) * k;
        ctx.save(); ctx.fillStyle = rgba(j === 0 ? COL.q : COL.b, 0.75); ctx.fillRect(bx, Math.min(zero, zero - bh), bw * 0.64, Math.abs(bh)); ctx.restore();
        if (j === 0) {
          const hy = zero - bh;
          grip(ctx, bx + bw * 0.32, hy, COL.q, t, F.fresh && i === 6 && !F.reduce);
          F.add({ id: `b${i}`, x: bx + bw * 0.32, y: hy, r: 16, move: (_mx, my) => { v.current[i] = Math.round(clamp((zero - my) / k, -2.9, 2.9) * 10) / 10; if (!edited) setEdited(true); } });
        }
      });
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={560}>
      <div className="ad-ctl ad-seg">
        {edited ? <button type="button" onClick={() => { v.current = [...LN0]; setEdited(false); }}>{T.reset}</button> : <span>{T.hint}</span>}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 12 · The causal mask                                                 */
/* ------------------------------------------------------------------ */

export function MaskFig() {
  const T = tfFig.mask;
  const [on, setOn] = useState(false);
  const [row, setRow] = useState(1);
  const st = useRef({ k: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const S = st.current, dt = clamp(t - S.last, 0, 0.1);
    S.last = t;
    S.k = F.reduce ? (on ? 1 : 0) : clamp(S.k + (on ? 1 : -1) * dt * 2.5, 0, 1);
    const k = ease(S.k), A = maskedWeights(false), B = maskedWeights(true);
    const W = A.map((r, i) => r.map((v, j) => lerp(v, B[i][j], k)));
    const wide = w >= 620, cell = wide ? 64 : 52, gx = wide ? 150 : 84, gy = 64;
    text(ctx, T.read, gx + 2 * cell, 18, MUTED, 12, "center", 700);
    T.rows.forEach((s, j) => text(ctx, s, gx + j * cell + cell / 2, 42, INK, wide ? 12.5 : 11, "center", 700));
    text(ctx, T.reader, gx - 10, gy - 24, MUTED, 12, "right", 700);
    if (wide) text(ctx, T.answer, gx + 4 * cell + 70, gy - 24, MUTED, 12, "center", 700);
    T.rows.forEach((s, i) => {
      const y = gy + i * cell, sel = i === row;
      text(ctx, s, gx - 10, y + cell / 2, sel ? INK : MUTED, wide ? 13 : 11.5, "right", sel ? 800 : 600);
      W[i].forEach((v, j) => {
        const x = gx + j * cell, masked = j > i;
        ctx.save();
        ctx.fillStyle = masked ? `rgba(15,23,42,${0.04 + 0.1 * k})` : rgba(COL.b, 0.06 + 0.85 * v);
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        ctx.restore();
        if (masked && k > 0.5) text(ctx, "−∞", x + cell / 2, y + cell / 2, MUTED, 13, "center", 700);
        else text(ctx, dec(v), x + cell / 2, y + cell / 2, v > 0.62 ? "#ffffff" : INK, wide ? 13 : 11.5, "center", 700);
        if (j === i + 1) {
          ctx.save(); ctx.strokeStyle = rgba(COL.neg, 1 - k * 0.8); ctx.lineWidth = 2.6; ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4); ctx.restore();
        }
      });
      if (wide) chip(ctx, gx + 4 * cell + 70, y + cell / 2, 92, 30, T.answers[i], { stroke: rgba(COL.neg, 0.6), color: COL.neg, size: 13 });
      if (sel) { ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(gx, y, 4 * cell, cell); ctx.restore(); }
      F.add({ id: `r${i}`, x: gx + 2 * cell, y: y + cell / 2, w: 4 * cell, hh: cell, tap: () => setRow(i) });
    });
    // what the chosen row reads
    const leak = row < 3 ? W[row][row + 1] : 0;
    const rx = wide ? gx + 4 * cell + 140 : 16, ry = wide ? gy + 4 : gy + 4 * cell + 30;
    tag(ctx, `${T.rows[row]} → ${T.answers[row]}`, rx, ry, INK, 14, "left", 800);
    tag(ctx, `${T.leak} ${dec(leak)}`, rx, ry + 30, leak > 0.01 ? COL.neg : COL.win, 14, "left", 800);
    tag(ctx, leak > 0.01 ? T.cheat : T.fair, rx, ry + 56, MUTED, 12.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={460}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mask}>
        <span>{T.mask}</span>
        <button type="button" className={!on ? "on" : ""} onClick={() => setOn(false)}>{T.off}</button>
        <button type="button" className={on ? "on" : ""} onClick={() => setOn(true)}>{T.on}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 13 · Encoder and decoder, one token at a time                        */
/* ------------------------------------------------------------------ */

const CROSS = [softmax(CROSS_OTHER[0]), fillBlank("cats").weights, softmax(CROSS_OTHER[1])];

export function EncDecFig() {
  const T = tfFig.encdec;
  const [step, setStep] = useState(0);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const el = F.reduce ? 9 : stamp(String(step), t), wide = w >= 620;
    const L = wide ? { x: 40, w: w * 0.36 } : { x: 10, w: w * 0.42 }, R = wide ? { x: w * 0.5, w: w * 0.44 } : { x: w * 0.5, w: w * 0.48 };
    const yIn = h - 40, yTop = 96, bh = yIn - yTop - 70;
    // encoder
    const ex = (i: number) => L.x + (L.w / 3) * (i + 0.5);
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.035)"; ctx.fillRect(L.x, yTop + 20, L.w, bh); ctx.restore();
    text(ctx, T.enc, L.x + L.w / 2, yTop + 20 + bh / 2, MUTED, wide ? 15 : 12.5, "center", 800);
    T.src.forEach((s, i) => {
      chip(ctx, ex(i), yIn, wide ? 70 : 44, 28, s, { stroke: rgba(COL.word[i], 0.7), color: COL.word[i], size: wide ? 13.5 : 11.5 });
      seg(ctx, ex(i), yIn - 16, ex(i), yTop + 20 + bh, rgba(COL.word[i], 0.35), 1.4);
      seg(ctx, ex(i), yTop + 20, ex(i), yTop - 4, rgba(COL.word[i], 0.5), 1.4);
      disc(ctx, ex(i), yTop - 10, 8, rgba(COL.word[i], 0.85), "#ffffff", 1.6);
    });
    if (wide) text(ctx, T.memory, ex(0) - 16, yTop - 10, MUTED, 12, "right", 700);
    // decoder: inputs written so far, shifted right by one
    const n = 3, dx = (i: number) => R.x + (R.w / n) * (i + 0.5);
    ctx.save(); ctx.fillStyle = rgba(COL.q, 0.05); ctx.fillRect(R.x, yTop + 20, R.w, bh); ctx.restore();
    text(ctx, T.dec, R.x + R.w / 2, yTop + 20 + bh / 2 + (wide ? 0 : 10), rgba(COL.q, 0.8), wide ? 15 : 12.5, "center", 800);
    const inputs = [T.start, ...T.out.slice(0, step)];
    for (let i = 0; i <= step && i < n; i++) {
      chip(ctx, dx(i), yIn, wide ? 92 : 50, 28, inputs[i], { stroke: rgba(COL.q, 0.6), color: INK, size: wide ? 13 : 10.5 });
      seg(ctx, dx(i), yIn - 16, dx(i), yTop + 20 + bh, rgba(COL.q, i === step ? 0.6 : 0.25), 1.4);
    }
    // cross-attention from the current position to the encoder outputs
    if (step < n) {
      const wts = CROSS[step], g = span(el, 0, 0.6);
      wts.forEach((a, j) => {
        ctx.save(); ctx.strokeStyle = rgba(COL.word[j], 0.15 + 0.85 * a); ctx.lineWidth = 1 + 9 * a * g; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(dx(step), yTop + 30); ctx.quadraticCurveTo((dx(step) + ex(j)) / 2, yTop - 60, ex(j), yTop - 10); ctx.stroke(); ctx.restore();
        if (g > 0.9) tag(ctx, dec(a), ex(j), yTop - 30, COL.word[j], a > 0.5 ? 14 : 12, "center", 800);
      });
      text(ctx, T.cross, (L.x + L.w + R.x) / 2, 18, MUTED, 12, "center", 700);
      // the word it writes rises out of the decoder, then drops into the next input slot
      const up = span(el, 0.5, 1.1), out = T.out[step];
      const oy = lerp(yTop + 20, 40, up);
      if (up > 0) chip(ctx, dx(step), oy, wide ? 92 : 50, 28, out, { fill: rgba(COL.win, 0.12), stroke: COL.win, color: COL.win, size: wide ? 13.5 : 10.5, lw: 2 });
    } else {
      tag(ctx, T.done, R.x + R.w / 2, 40, COL.win, 13, "center", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={420}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => setStep((s) => Math.min(3, s + 1))}>{T.next}</button>
        <button type="button" onClick={() => setStep(0)}>{T.reset}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 14 · Logits, softmax, cross-entropy, one gradient step               */
/* ------------------------------------------------------------------ */

export function OutputFig() {
  const T = tfFig.output;
  const [z, setZ] = useState<number[]>([...OUT_Z0]);
  const [hist, setHist] = useState<number[]>([-Math.log(softmax(OUT_Z0)[OUT_ANSWER])]);
  const prev = useRef<{ z: number[]; t0: number; key: string }>({ z: [...OUT_Z0], t0: 0, key: "" });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const key = z.join(","), P = prev.current;
    if (P.key !== key) { P.t0 = t; P.key = key; }
    const g = F.reduce ? 1 : ease((t - P.t0) / 0.6), zz = z.map((v, i) => lerp(P.z[i], v, g));
    if (g >= 1) P.z = [...z];
    const p = softmax(zz), wide = w >= 620, n = T.cands.length;
    const lx = wide ? 120 : 76, lw = wide ? w * 0.3 : (w - lx - 64) / 2 - 4, px = lx + lw + (wide ? 36 : 10), pw = wide ? w * 0.2 : lw, rh = wide ? 40 : 36, y0 = 52;
    tag(ctx, wide ? T.logit : "logit", lx + lw / 2, 22, INK, 13, "center", 800);
    tag(ctx, T.prob, px + pw / 2, 22, INK, 13, "center", 800);
    const zk = lw / 2 / 3;
    T.cands.forEach((c, i) => {
      const y = y0 + i * rh, ans = i === OUT_ANSWER;
      text(ctx, c, lx - 12, y + rh / 2 - 4, ans ? COL.win : INK, wide ? 13.5 : 11.5, "right", ans ? 800 : 600);
      const mid = lx + lw / 2;
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(lx, y + 6, lw, rh - 18); ctx.restore();
      ctx.save(); ctx.fillStyle = rgba(ans ? COL.win : COL.q, 0.75); ctx.fillRect(Math.min(mid, mid + zz[i] * zk), y + 6, Math.abs(zz[i] * zk), rh - 18); ctx.restore();
      seg(ctx, mid, y + 2, mid, y + rh - 8, INK, 1);
      // the gradient of the loss with respect to this logit, drawn as the step it will take
      const grad = p[i] - (ans ? 1 : 0), end = mid + (zz[i] - grad) * zk;
      if (Math.abs(grad) > 0.01) vec(ctx, plane(0, 0, w, h, [0, w, 0, h]), [mid + zz[i] * zk, h - (y + rh / 2 - 4)], [end, h - (y + rh / 2 - 4)], ans ? COL.win : COL.neg, 2);
      hbar(ctx, px, y + 6, pw, rh - 18, p[i], ans ? COL.win : rgba(COL.q, 0.75));
      text(ctx, pct(p[i]), px + pw + 6, y + rh / 2 - 4, ans ? COL.win : INK, 12, "left", ans ? 800 : 600);
    });
    if (wide) text(ctx, T.gradNote, lx, y0 + n * rh + 6, MUTED, 12, "left", 600);
    // loss so far
    const loss = -Math.log(p[OUT_ANSWER]);
    if (wide) {
      const cx = w * 0.76, cw = w - cx - 20, cy = 56, ch = 150;
      tag(ctx, `${T.loss} ${fmt(loss, 3)}`, cx, 22, COL.neg, 14, "left", 800);
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.03)"; ctx.fillRect(cx, cy, cw, ch); ctx.restore();
      const X = (i: number) => cx + (i / 8) * cw, Y = (v: number) => cy + ch - (v / 2.1) * ch;
      ctx.save(); ctx.strokeStyle = COL.neg; ctx.lineWidth = 2.2; ctx.beginPath();
      hist.forEach((v, i) => { if (i === 0) ctx.moveTo(X(i), Y(v)); else ctx.lineTo(X(i), Y(v)); }); ctx.stroke(); ctx.restore();
      hist.forEach((v, i) => disc(ctx, X(i), Y(v), 3.5, COL.neg, "#ffffff", 1.2));
      text(ctx, T.steps, cx + cw, cy + ch + 14, MUTED, 11.5, "right", 600);
    } else tag(ctx, `${T.loss} ${fmt(loss, 3)}`, 16, h - 18, COL.neg, 14, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={330}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { const nz = outStep(z); setZ(nz); setHist((hh) => (hh.length < 9 ? [...hh, -Math.log(softmax(nz)[OUT_ANSWER])] : hh)); }}>{T.step}</button>
        <button type="button" onClick={() => { setZ([...OUT_Z0]); prev.current.z = [...OUT_Z0]; setHist([-Math.log(softmax(OUT_Z0)[OUT_ANSWER])]); }}>{T.reset}</button>
      </div>
    </Figure>
  );
}
