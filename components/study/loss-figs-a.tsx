"use client";

/** Loss essay figures for 01 (one number, one step), 02 (cross-entropy), 03 (squared error on probabilities), 04 (robust regression). */

import { useRef, useState } from "react";
import {
  COL, INK, MUTED, clamp, clipTo, disc, fmt, grip, hbar, paper, plane, rgba, seg, tag, text, textWidth, useFig,
  type Bounds,
} from "./fig-kit";
import { Figure } from "./fig-frame";
import { lossFig } from "./loss-essay-copy";
import { axes, boxOn, drawAxes, harrow, picAt, pictureOn, plotCurve, sgn, zoomPic, type Ax } from "./loss-figkit";
import {
  BAD_LABEL, BATCH_P, GOOD_LABELS, GT_CAT, MSE_OTHERS, STEP_CASES, TWO_ERR, Z0, bestWidth, errBox, gradOf,
  labelsWith, pushAt, softmax, stepFactor, sumAbs, sumSq, widthBox, widthGrad, widthLoss, widthRun, type RegKind,
} from "./loss-math";

const GT = COL.win, OUT = COL.q, BAD = COL.neg, SQ = COL.b, AB = COL.word[1];
const CLS = [COL.win, COL.word[1], COL.word[2]];        // 고양이 (the answer), 개, 컵
const LOADING = lossFig.loading;

/** Animation clock that restarts whenever `key` changes. */
function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/* ------------------------------------------------------------------ */
/* 01 · Two errors, two rules: which one says "better"                  */
/* ------------------------------------------------------------------ */

const CB: Bounds = [-30, 30, -26, 26];

export function CombineFig() {
  const T = lossFig.combine;
  const after = useRef<number[]>([...TWO_ERR.b]);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const P = wide ? plane(10, 10, w * 0.58 - 10, h - 20, CB) : plane(6, 6, w - 12, 300, CB);
    const B = TWO_ERR.before, A = after.current, r = Math.sqrt(sumSq(B)), d = sumAbs(B);
    ctx.save();
    clipTo(ctx, P);
    paper(ctx, P, 5);
    // where the two rules disagree: inside one level set but not the other
    ctx.beginPath();
    ctx.arc(P.X(0), P.Y(0), Math.max(0, r * P.k), 0, Math.PI * 2);
    ctx.moveTo(P.X(d), P.Y(0)); ctx.lineTo(P.X(0), P.Y(d)); ctx.lineTo(P.X(-d), P.Y(0)); ctx.lineTo(P.X(0), P.Y(-d)); ctx.closePath();
    ctx.fillStyle = rgba(OUT, 0.14);
    ctx.fill("evenodd");
    ctx.strokeStyle = SQ; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(P.X(0), P.Y(0), Math.max(0, r * P.k), 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = AB;
    ctx.beginPath(); ctx.moveTo(P.X(d), P.Y(0)); ctx.lineTo(P.X(0), P.Y(d)); ctx.lineTo(P.X(-d), P.Y(0)); ctx.lineTo(P.X(0), P.Y(-d)); ctx.closePath(); ctx.stroke();
    seg(ctx, P.X(B[0]), P.Y(B[1]), P.X(A[0]), P.Y(A[1]), "rgba(31,36,48,0.35)", 1.2, [4, 4]);
    ctx.restore();
    if (wide) {
      tag(ctx, `${T.sq} = ${sumSq(B)}`, P.X(r * 0.62), P.Y(-r * 0.86) + 2, SQ, 12, "left", 700);
      tag(ctx, `${T.abs} = ${d}`, P.X(d * 0.56) + 6, P.Y(d * 0.44) - 6, AB, 12, "left", 700);
    }
    const lgx = P.X(CB[0]) + 10, lgy = P.Y(CB[2]) - 14;
    ctx.save(); ctx.fillStyle = rgba(OUT, 0.22); ctx.fillRect(lgx, lgy - 6, 14, 12); ctx.restore();
    tag(ctx, T.split, lgx + 20, lgy, rgba(OUT, 0.95), 11.5, "left", 700);
    tag(ctx, T.ew, P.X(CB[1]) - 6, P.Y(0) + 14, MUTED, 11.5, "right", 600);
    tag(ctx, T.eh, P.X(0) + 8, P.Y(CB[3]) + 12, MUTED, 11.5, "left", 600);
    disc(ctx, P.X(0), P.Y(0), 6, GT);
    tag(ctx, T.answer, P.X(0) + 9, P.Y(0) + 13, GT, 12, "left", 700);
    disc(ctx, P.X(B[0]), P.Y(B[1]), 6, "#ffffff", INK, 2);
    tag(ctx, `${T.before} (${sgn(B[0], 0)}, ${sgn(B[1], 0)})`, P.X(B[0]) + (wide ? -10 : 10), P.Y(B[1]) + 16, INK, 12, wide ? "right" : "left", 700);
    const ax = P.X(A[0]), ay = P.Y(A[1]);
    disc(ctx, ax, ay, 6, OUT);
    grip(ctx, ax, ay, OUT, t, f.fresh && !f.reduce);
    tag(ctx, `${T.after} (${sgn(A[0], 0)}, ${sgn(A[1], 0)})`, ax + (A[0] > 12 ? -16 : 16), ay - 18, OUT, 12.5, A[0] > 12 ? "right" : "left", 800);
    if (f.fresh) tag(ctx, T.hint, ax + (A[0] > 12 ? -16 : 16), ay + 22, rgba(OUT, 0.9), 12, A[0] > 12 ? "right" : "left", 600);
    f.add({ id: "a", x: ax, y: ay, move: (px, py) => {
      after.current = [Math.round(clamp(P.U(px), -28, 28)), Math.round(clamp(P.V(py), -24, 24))];
      if (!moved) setMoved(true);
    } });
    // the two verdicts, and the box itself
    const rules: [string, number, number, string][] = [[T.sq, sumSq(B), sumSq(A), SQ], [T.abs, sumAbs(B), sumAbs(A), AB]];
    const verdict = (a: number, b: number) => (b < a ? [T.better, GT] : b > a ? [T.worse, BAD] : [T.same, MUTED]);
    const x0 = wide ? w * 0.58 + 26 : 12, colW = wide ? w - x0 - 20 : (w - 24) / 2;
    rules.forEach(([name, b0, b1, col], i) => {
      const x = wide ? x0 : x0 + i * colW, y = wide ? 36 + i * 86 : P.Y(CB[2]) + 26;
      const [vs, vc] = verdict(b0, b1);
      tag(ctx, name, x, y, col, 13, "left", 800);
      text(ctx, `${T.before} ${b0}`, x, y + 26, MUTED, 12.5, "left", 600);
      text(ctx, `${T.now} ${b1}`, x + (wide ? 92 : 72), y + 26, INK, wide ? 16 : 14, "left", 800);
      tag(ctx, vs, x, y + 52, vc, wide ? 14 : 13, "left", 800);
    });
    const s = wide ? Math.min(150, h - 230) : 120, L = wide ? picAt(x0, h - s - 16, s) : picAt((w - s) / 2, P.Y(CB[2]) + 96, s);
    pictureOn(ctx, L, LOADING, 0.1);
    ctx.save(); ctx.beginPath(); ctx.rect(L.px, L.py, L.s, L.s); ctx.clip();
    boxOn(ctx, L, GT_CAT, GT, 2);
    boxOn(ctx, L, errBox(B[0], B[1]), "rgba(31,36,48,0.55)", 1.4, [4, 3]);
    boxOn(ctx, L, errBox(A[0], A[1]), OUT, 2.4);
    ctx.restore();
    if (wide) {
      text(ctx, T.boxLegend[0], L.px + L.s + 14, L.py + 18, GT, 12, "left", 700);
      text(ctx, T.boxLegend[1], L.px + L.s + 14, L.py + 40, MUTED, 12, "left", 700);
      text(ctx, T.boxLegend[2], L.px + L.s + 14, L.py + 62, OUT, 12, "left", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={540}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { after.current = [...TWO_ERR.b]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · The slope of the loss at w, and which way the step goes          */
/* ------------------------------------------------------------------ */

const H2 = STEP_CASES[0].h;

export function SlopeFig() {
  const T = lossFig.slope;
  const wv = useRef(STEP_CASES[0].w0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, W = wv.current, width = W * H2, L = widthLoss(W, H2), g = widthGrad(W, H2);
    // the picture and the box this w writes
    const s = wide ? 196 : 128, P0 = wide ? picAt(18, 22, s) : picAt(12, 12, s);
    pictureOn(ctx, P0, LOADING, 0.08);
    ctx.save(); ctx.beginPath(); ctx.rect(P0.px, P0.py, s, s); ctx.clip();
    boxOn(ctx, P0, GT_CAT, GT, 2);
    boxOn(ctx, P0, widthBox(width), OUT, 2.6);
    ctx.restore();
    const rx = wide ? 18 : s + 26, ry = wide ? s + 52 : 26;
    text(ctx, `${T.width} ${fmt(width, 1)}  ·  ${T.answer}`, rx, ry, OUT, 13, "left", 700);
    text(ctx, `${T.loss} ${fmt(L, 0)}`, rx, ry + 32, INK, wide ? 20 : 17, "left", 800);
    text(ctx, `${T.grad} ${sgn(g, 0)}`, rx, ry + (wide ? 66 : 60), SQ, wide ? 20 : 17, "left", 800);
    if (!wide) text(ctx, `w = ${fmt(W, 1)}`, rx, ry + 90, MUTED, 12.5, "left", 600);
    // the loss curve
    const A = wide ? axes(s + 90, 30, w - s - 120, h - 72, [10, 50], [0, 1700]) : axes(48, s + 46, w - 64, h - s - 90, [10, 50], [0, 1700]);
    drawAxes(ctx, A, [10, 20, 30, 40, 50], [0, 500, 1000, 1500], String, String);
    text(ctx, T.curve, A.x + 8, A.y + 12, INK, 12.5, "left", 700);
    text(ctx, "w", A.x + A.w, A.y + A.h + 30, MUTED, 12, "right", 600);
    plotCurve(ctx, A, (u) => widthLoss(u, H2), INK, 2);
    const bx = A.X(W), byy = A.Y(L);
    // tangent through the point: its slope is the gradient
    ctx.save(); ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.clip();
    const du = 6;
    seg(ctx, A.X(W - du), A.Y(L - g * du), A.X(W + du), A.Y(L + g * du), SQ, 2.4, undefined, "round");
    ctx.restore();
    seg(ctx, bx, byy, bx, A.y + A.h, rgba(OUT, 0.4), 1, [3, 4]);
    // which way the step goes: against the gradient, length by its size
    const len = clamp(Math.abs(g) * 0.5, 0, 90), dir = -Math.sign(g), ay = byy - 34;
    if (Math.abs(g) > 0.5) {
      harrow(ctx, bx, bx + dir * len, ay, OUT, 3);
      tag(ctx, T.way, bx + dir * (len + 8), ay, OUT, 12, dir > 0 ? "left" : "right", 700);
    } else tag(ctx, T.bottom, bx, ay, GT, 12.5, "center", 800);
    disc(ctx, bx, byy, 7, OUT, "#ffffff", 2);
    grip(ctx, bx, byy, OUT, t, f.fresh && !f.reduce);
    const side = g < 0 ? -1 : 1, al = side < 0 ? "right" : "left";
    if (wide) tag(ctx, `w = ${fmt(W, 1)}`, bx + side * 16, byy + 16, OUT, 12.5, al, 700);
    if (f.fresh) tag(ctx, T.hint, bx + side * 16, byy + (wide ? 36 : 18), rgba(OUT, 0.9), 12, al, 600);
    f.add({ id: "w", x: bx, y: byy, move: (px) => { wv.current = Math.round(clamp(A.U(px), 11, 49.5) * 10) / 10; } });
  });
  return <Figure canvasRef={ref} props={props} h={360} hm={470} />;
}

/* ------------------------------------------------------------------ */
/* 01 · Gradient descent with a learning rate; the input size changes it */
/* ------------------------------------------------------------------ */

const ETA_PRESETS = [0.05, 0.125, 0.2, 0.3];
const STEPS = 8;

export function EtaFig() {
  const T = lossFig.eta;
  const [eta, setEta] = useState(0.05);
  const [hi, setHi] = useState(0);
  const [run, setRun] = useState(0);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, c = STEP_CASES[hi], path = widthRun(c, eta, STEPS), fac = stepFactor(c.h, eta);
    const el = f.reduce ? 99 : stamp(String(run), t), shown = run === 0 ? STEPS : Math.min(STEPS, Math.floor(el / 0.3));
    // the loss curve over w with the steps on it
    const A = wide ? axes(52, 62, w * 0.5 - 70, h - 106, [0, 45], [0, 1600]) : axes(46, 70, w - 62, 180, [0, 45], [0, 1600]);
    drawAxes(ctx, A, [0, 15, 30, 45], [0, 800, 1600], String, String);
    text(ctx, `${T.curve} (h = ${c.h})`, A.x, A.y - 16, INK, 12.5, "left", 700);
    text(ctx, "w", A.x + A.w, A.y + A.h + 30, MUTED, 12, "right", 600);
    plotCurve(ctx, A, (u) => widthLoss(u, c.h), INK, 1.8);
    const pin = (p: { w: number; loss: number }) => {
      const off = p.w < A.u0 || p.w > A.u1 || p.loss > A.v1;
      return { x: A.X(clamp(p.w, A.u0, A.u1)), y: A.Y(Math.min(p.loss, A.v1)), off };
    };
    for (let k = 0; k < shown; k++) {
      const a = pin(path[k]), b = pin(path[k + 1]);
      seg(ctx, a.x, a.y, b.x, b.y, rgba(OUT, 0.55), 1.6);
    }
    for (let k = 0; k <= shown; k++) {
      const q = pin(path[k]);
      disc(ctx, q.x, q.y, k === shown ? 6.5 : 4, q.off ? BAD : k === 0 ? INK : OUT, "#ffffff", 1.5);
    }
    if (shown > 0 && pin(path[shown]).off) tag(ctx, T.out, A.x + A.w - 4, A.y + 12, BAD, 12, "right", 700);
    // the width written at each step
    const S = wide ? axes(w * 0.5 + 56, 62, w * 0.5 - 80, h - 106, [0, STEPS], [0, 130]) : axes(46, 316, w - 62, h - 362, [0, STEPS], [0, 130]);
    drawAxes(ctx, S, [0, 2, 4, 6, 8], [0, 61, 130], String, String);
    text(ctx, T.series, S.x, S.y - 16, INK, 12.5, "left", 700);
    text(ctx, T.step, S.x + S.w, S.y + S.h + 30, MUTED, 12, "right", 600);
    seg(ctx, S.x, S.Y(61), S.x + S.w, S.Y(61), GT, 1.6, [5, 4]);
    tag(ctx, T.answer, S.x + S.w - 4, S.Y(61) - 11, GT, 12, "right", 700);
    let prev: [number, number] | null = null;
    for (let k = 0; k <= shown; k++) {
      const v = path[k].width, off = v < 0 || v > 130, x = S.X(k), y = S.Y(clamp(v, 0, 130));
      if (prev) seg(ctx, prev[0], prev[1], x, y, rgba(OUT, 0.55), 1.6);
      disc(ctx, x, y, k === shown ? 6 : 4, off ? BAD : k === 0 ? INK : OUT, "#ffffff", 1.5);
      prev = [x, y];
    }
    // the factor every step multiplies the error by
    const big = Math.abs(fac) > 1;
    tag(ctx, `${T.factor} = ${sgn(fac, 2)}`, wide ? 52 : 12, 16, big ? BAD : Math.abs(fac) < 1e-9 ? GT : INK, wide ? 15 : 12.5, "left", 800);
  });
  const pick = (e: number) => { setEta(e); setRun((r) => r + 1); };
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={600}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.eta}>
        <span>η</span>
        {ETA_PRESETS.map((e) => <button key={e} type="button" className={Math.abs(eta - e) < 1e-9 ? "on" : ""} onClick={() => pick(e)}>{e}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.eta} <b>{eta.toFixed(3)}</b></span>
        <input type="range" min={0.01} max={0.32} step={0.005} value={eta} onChange={(e) => setEta(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.h}>
        <span>{T.h}</span>
        {STEP_CASES.map((c, i) => <button key={c.h} type="button" className={hi === i ? "on" : ""} onClick={() => { setHi(i); setRun((r) => r + 1); }}>h = {c.h}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Three logits, softmax, −log of the answer's share               */
/* ------------------------------------------------------------------ */

const ZR: [number, number] = [-3, 10];

export function SoftmaxFig() {
  const T = lossFig.softmax;
  const z = useRef<number[]>([...Z0]);
  const off = useRef({ v: 0, last: 0 });
  const [plus, setPlus] = useState(false);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, O = off.current, dt = clamp(t - O.last, 0, 0.1), goal = plus ? 3 : 0;
    O.last = t;
    O.v = f.reduce ? goal : O.v + (goal - O.v) * Math.min(1, dt * 5);
    if (Math.abs(O.v - goal) < 0.005) O.v = goal;
    const zs = z.current.map((v) => v + O.v), p = softmax(zs), loss = -Math.log(p[0]);
    // logits as bars from zero
    const lx = wide ? 16 : 10, lw = wide ? 270 : w - 20, ly = 34, lh = wide ? h - 92 : 170;
    const Y = (v: number) => ly + lh - ((v - ZR[0]) / (ZR[1] - ZR[0])) * lh, colW = lw / 3;
    text(ctx, T.logit, lx, 14, INK, 13, "left", 800);
    seg(ctx, lx, Y(0), lx + lw, Y(0), "rgba(15,23,42,0.35)", 1.2);
    text(ctx, "0", lx + lw + 4, Y(0), MUTED, 11, "left", 500);
    zs.forEach((v, i) => {
      const cx = lx + colW * (i + 0.5), bw = Math.min(46, colW * 0.5), top = Y(v);
      ctx.save(); ctx.fillStyle = rgba(CLS[i], 0.85); ctx.fillRect(cx - bw / 2, Math.min(top, Y(0)), bw, Math.abs(Y(0) - top)); ctx.restore();
      tag(ctx, fmt(v, 1), cx + 20, top, CLS[i], 13, "left", 800);
      text(ctx, T.names[i], cx, ly + lh + 18, CLS[i], 13, "center", i === 0 ? 800 : 700);
      if (i === 0) text(ctx, T.answer, cx, ly + lh + 36, GT, 11.5, "center", 600);
      grip(ctx, cx, top, CLS[i], t, f.fresh && !f.reduce && i === 1);
      f.add({ id: `z${i}`, x: cx, y: top, move: (_, py) => {
        const val = Math.round(clamp(ZR[0] + ((ly + lh - py) / lh) * (ZR[1] - ZR[0]) - O.v, -3, 7) * 10) / 10;
        z.current[i] = val;
        if (!moved) setMoved(true);
      } });
    });
    if (f.fresh) tag(ctx, T.hint, lx + colW * 1.5, Y(zs[1]) - 26, rgba(CLS[1], 0.95), 12, "center", 600);
    // shares after softmax
    const px = wide ? 320 : 10, pw = wide ? 230 : w - 20, py = wide ? 60 : ly + lh + 80;
    text(ctx, T.prob, px, py - 24, INK, 13, "left", 800);
    p.forEach((v, i) => {
      const y = py + i * (wide ? 50 : 28);
      text(ctx, T.names[i], px, y + 6, CLS[i], 12.5, "left", 700);
      hbar(ctx, px + 46, y, pw - 46 - 52, 13, v, CLS[i]);
      text(ctx, `${(v * 100).toFixed(1)}%`, px + pw, y + 6, INK, 13, "right", 700);
    });
    // −log of the answer's share
    const A = wide ? axes(620, 34, w - 650, h - 82, [0, 1], [0, 6]) : axes(38, py + 108, w - 56, h - py - 150, [0, 1], [0, 6]);
    drawAxes(ctx, A, [0, 0.5, 1], [0, 2, 4, 6], (u) => (u === 0 ? "0" : u === 1 ? "1" : "0.5"), String);
    text(ctx, T.curve, A.x + A.w, A.y - 14, INK, 12.5, "right", 700);
    text(ctx, T.pAxis, A.x + A.w, A.y + A.h + 30, MUTED, 11.5, "right", 600);
    plotCurve(ctx, A, (u) => -Math.log(Math.max(u, 1e-6)), INK, 2, undefined, 300, 0.0015, 1);
    const dx = A.X(p[0]), dy = A.Y(Math.min(loss, 6));
    seg(ctx, dx, dy, dx, A.y + A.h, rgba(GT, 0.6), 1.2, [3, 4]);
    seg(ctx, A.x, dy, dx, dy, rgba(OUT, 0.6), 1.2, [3, 4]);
    disc(ctx, dx, dy, 7, OUT, "#ffffff", 2);
    const lab = `${T.loss} = −ln ${p[0] < 0.01 ? p[0].toFixed(4) : p[0].toFixed(3)} = ${loss.toFixed(3)}`;
    tag(ctx, lab, clamp(dx + 14, A.x + 4, A.x + A.w - textWidth(ctx, lab, 13.5, 800) - 4), Math.max(A.y + 12, dy - 18), OUT, 13.5, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={600}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={plus ? "on" : ""} onClick={() => setPlus((v) => !v)}>{T.plus}</button>
        {moved ? <button type="button" onClick={() => { z.current = [...Z0]; setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · A batch of three: the product of shares, the sum of −logs        */
/* ------------------------------------------------------------------ */

const TCOL = [COL.win, COL.word[2], COL.word[1]];
const fp = (v: number) => String(Number(v.toFixed(3)));

export function TowerFig() {
  const T = lossFig.tower;
  const ps = useRef<number[]>([...BATCH_P]);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, P = ps.current, nl = P.map((v) => -Math.log(v)), sum = nl.reduce((a, b) => a + b, 0), prod = P.reduce((a, b) => a * b, 1);
    const A = wide ? axes(52, 40, w * 0.5 - 60, h - 86, [0, 1], [0, 3.6]) : axes(36, 40, w - 136, 230, [0, 1], [0, 3.6]);
    drawAxes(ctx, A, [0, 0.5, 1], [0, 1, 2, 3], (u) => (u === 0.5 ? "0.5" : String(u)), String);
    text(ctx, T.curve, A.x, A.y - 20, INK, 12.5, "left", 700);
    text(ctx, T.pAxis, A.x + A.w, A.y + A.h + 30, MUTED, 11.5, "right", 600);
    plotCurve(ctx, A, (u) => -Math.log(Math.max(u, 1e-6)), INK, 1.8, undefined, 260, 0.02, 1);
    P.forEach((v, i) => {
      const x = A.X(v), y = A.Y(nl[i]);
      seg(ctx, x, A.y + A.h, x, y, rgba(TCOL[i], 0.85), 5, undefined, "butt");
      disc(ctx, x, y, 6.5, TCOL[i], "#ffffff", 2);
      grip(ctx, x, y, TCOL[i], t, f.fresh && !f.reduce && i === 0);
      const right = v < 0.7;
      tag(ctx, `${T.names[i]} ${fp(v)}`, x + (right ? 14 : -10), y - (right ? 14 : 24), TCOL[i], wide ? 12.5 : 11.5, right ? "left" : "right", 800);
      f.add({ id: `p${i}`, x, y, move: (px) => { ps.current[i] = Math.round(clamp(A.U(px), 0.05, 0.99) * 100) / 100; if (!moved) setMoved(true); } });
    });
    if (f.fresh) tag(ctx, T.hint, A.X(P[0]) + 14, A.Y(nl[0]) + 18, rgba(TCOL[0], 0.95), 12, "left", 600);
    // the tower: the three −log heights stacked on the same scale as the curve
    const k = A.h / (A.v1 - A.v0), tw0 = wide ? 56 : 44, tx = A.x + A.w + (wide ? 44 : 26), ty0 = A.y + A.h, top = 10;
    text(ctx, T.tower, tx + tw0 / 2, ty0 + 16, INK, wide ? 12.5 : 11.5, "center", 700);
    ctx.save(); ctx.beginPath(); ctx.rect(tx - 2, top, tw0 + 4, ty0 - top); ctx.clip();
    let yy = ty0;
    nl.forEach((v, i) => {
      const hh = v * k;
      ctx.fillStyle = rgba(TCOL[i], 0.85); ctx.fillRect(tx, yy - hh, tw0, Math.max(0, hh - 1.5));
      if (hh > 18 && yy - hh / 2 > top + 8) text(ctx, v.toFixed(3), tx + tw0 / 2, yy - hh / 2, "#ffffff", 11.5, "center", 700);
      yy -= hh;
    });
    ctx.restore();
    seg(ctx, tx - 6, ty0, tx + tw0 + 6, ty0, "rgba(15,23,42,0.35)", 1.2);
    const over = yy < top + 22;
    if (over) { seg(ctx, tx - 4, top + 6, tx + tw0 + 4, top + 1, "#ffffff", 4); seg(ctx, tx - 4, top + 12, tx + tw0 + 4, top + 7, "#ffffff", 4); }
    tag(ctx, `${T.sum} ${sum.toFixed(3)}`, tx + tw0 / 2, over ? top + 24 : yy - 14, INK, wide ? 14 : 12.5, "center", 800);
    // the same number from the product
    const qx = wide ? tx + tw0 + 34 : 16, qy = wide ? A.y + 24 : ty0 + 56, big = wide ? 15 : 13;
    text(ctx, T.product, qx, qy, MUTED, 12.5, "left", 700);
    text(ctx, `${P.map(fp).join(" × ")} = ${prod < 0.001 ? prod.toExponential(2) : prod.toFixed(3)}`, qx, qy + 24, INK, big, "left", 800);
    hbar(ctx, qx, qy + 42, wide ? 170 : w - 32, 10, prod, OUT);
    text(ctx, `−ln ${prod < 0.001 ? prod.toExponential(2) : prod.toFixed(3)} = ${(-Math.log(prod)).toFixed(3)}`, qx, qy + 76, OUT, big, "left", 800);
    text(ctx, T.eq, qx, qy + 100, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={470}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { ps.current = [...BATCH_P]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · Cross-entropy and squared error on the same cat logit            */
/* ------------------------------------------------------------------ */

export function PushFig() {
  const T = lossFig.push;
  const zc = useRef(Z0[0]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, Z = zc.current, S = pushAt(Z);
    const x0 = wide ? 52 : 44, pw = wide ? w * 0.62 - 64 : w - 60;
    const A = axes(x0, 34, pw, wide ? (h - 140) / 2 : 130, [-6, 6], [0, 8.5]);
    const G = axes(x0, A.y + A.h + (wide ? 66 : 70), pw, wide ? (h - 140) / 2 : 130, [-6, 6], [0, 1.05]);
    drawAxes(ctx, A, [], [0, 4, 8], String, String);
    drawAxes(ctx, G, [-6, -3, 0, 3, 6], [0, 0.5, 1], (u) => sgn(u, 0), (v) => String(v));
    text(ctx, T.loss, A.x, A.y - 16, INK, 12.5, "left", 700);
    text(ctx, T.grad, G.x, G.y - 16, INK, 12.5, "left", 700);
    text(ctx, T.zc, G.x + G.w, G.y + G.h + 30, MUTED, 11.5, "right", 600);
    plotCurve(ctx, A, (u) => pushAt(u).ce, OUT, 2.4);
    plotCurve(ctx, A, (u) => pushAt(u).mse, SQ, 2.4);
    plotCurve(ctx, G, (u) => Math.abs(pushAt(u).gCe), OUT, 2.4);
    plotCurve(ctx, G, (u) => Math.abs(pushAt(u).gMse), SQ, 2.4);
    tag(ctx, T.ce, A.X(-5.6), A.Y(pushAt(-5.6).ce) + 16, OUT, 12, "left", 800);
    tag(ctx, T.se, A.X(-5.6), A.Y(pushAt(-5.6).mse) - 12, SQ, 12, "left", 800);
    const pk = 1.43;
    disc(ctx, G.X(pk), G.Y(Math.abs(pushAt(pk).gMse)), 3.5, SQ);
    tag(ctx, `${T.peak} ${pk}`, G.X(pk) + 8, G.Y(Math.abs(pushAt(pk).gMse)) - 12, SQ, 11.5, "left", 700);
    // the current logit
    const vx = A.X(Z);
    seg(ctx, vx, A.y, vx, G.y + G.h, rgba(INK, 0.5), 1.2, [4, 4]);
    [[A, S.ce, S.mse], [G, Math.abs(S.gCe), Math.abs(S.gMse)]].forEach(([P, a, b]) => {
      const Q = P as Ax;
      disc(ctx, vx, Q.Y(Math.min(a as number, Q.v1)), 5, OUT, "#ffffff", 1.5);
      disc(ctx, vx, Q.Y(Math.min(b as number, Q.v1)), 5, SQ, "#ffffff", 1.5);
    });
    const gy = A.y + A.h + 20;
    grip(ctx, vx, gy, INK, t, f.fresh && !f.reduce);
    tag(ctx, `${T.zc} ${sgn(Z, 1)}`, vx + (Z > 2 ? -16 : 16), gy, INK, 12.5, Z > 2 ? "right" : "left", 800);
    if (f.fresh && wide) tag(ctx, T.hint, vx + 16, gy + 18, MUTED, 11.5, "left", 600);
    f.add({ id: "z", x: vx, y: gy, w: 40, hh: G.y + G.h - A.y, move: (px) => { zc.current = Math.round(clamp(A.U(px), -6, 6) * 10) / 10; } });
    f.add({ id: "z2", x: vx, y: gy, r: 22, move: (px) => { zc.current = Math.round(clamp(A.U(px), -6, 6) * 10) / 10; } });
    // readouts: the shares, the two gradients, their ratio
    const rx = wide ? w * 0.62 + 28 : 16, rw = wide ? w - rx - 22 : w - 32, ry = wide ? 40 : G.y + G.h + 56;
    text(ctx, T.probs, rx, ry - 8, INK, 12.5, "left", 800);
    S.p.forEach((v, i) => {
      const y = ry + 16 + i * (wide ? 26 : 22);
      text(ctx, T.names[i], rx, y, CLS[i], 12, "left", 700);
      hbar(ctx, rx + 44, y - 6, rw - 44 - 58, 11, v, CLS[i]);
      text(ctx, `${v < 0.01 ? (v * 100).toFixed(2) : (v * 100).toFixed(1)}%`, rx + rw, y, INK, 12, "right", 700);
    });
    const gy0 = ry + (wide ? 120 : 86);
    if (wide) {
      text(ctx, `${T.ce}`, rx, gy0, OUT, 12.5, "left", 700);
      text(ctx, sgn(S.gCe, 3), rx + rw, gy0, OUT, 18, "right", 800);
      text(ctx, `${T.se}`, rx, gy0 + 34, SQ, 12.5, "left", 700);
      text(ctx, sgn(S.gMse, 3), rx + rw, gy0 + 34, SQ, 18, "right", 800);
      text(ctx, T.gradOf, rx, gy0 - 26, MUTED, 11.5, "left", 600);
      const ratio = S.gCe / S.gMse;
      text(ctx, `${T.ratioHead} ${ratio >= 10 ? ratio.toFixed(0) : ratio.toFixed(1)}${T.ratio}`, rx, gy0 + 76, INK, 15, "left", 800);
    } else {
      text(ctx, `${T.ce} ${sgn(S.gCe, 3)}`, rx, gy0, OUT, 13, "left", 800);
      text(ctx, `${T.se} ${sgn(S.gMse, 3)}`, rx + rw, gy0, SQ, 13, "right", 800);
      const ratio = S.gCe / S.gMse;
      text(ctx, `${T.ratioHead} ${ratio >= 10 ? ratio.toFixed(0) : ratio.toFixed(1)}${T.ratio}`, rx, gy0 + 26, INK, 13, "left", 800);
    }
  });
  return <Figure canvasRef={ref} props={props} h={420} hm={600} />;
}

/* ------------------------------------------------------------------ */
/* 03 · Why: softmax is flat in amount but straight in ratio             */
/* ------------------------------------------------------------------ */

const pCat = (z: number) => softmax([z, ...MSE_OTHERS])[0];
const LOG_TICKS = [1, 0.1, 0.01, 0.001];

export function WhyFig() {
  const T = lossFig.why;
  const zc = useRef(-3);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, Z = zc.current, p0 = pCat(Z), p1 = pCat(Z + 1);
    const pw = wide ? (w - 150) / 2 : w - 64, ph = wide ? h - 130 : 170;
    const A = axes(wide ? 56 : 48, 38, pw, ph, [-6, 4], [0, 1]);
    const B = wide ? axes(A.x + pw + 84, 38, pw, ph, [-6, 4], [-7.5, 0]) : axes(48, A.y + ph + 96, pw, ph, [-6, 4], [-7.5, 0]);
    drawAxes(ctx, A, [-6, -3, 0, 3], [0, 0.5, 1], (u) => sgn(u, 0), (v) => String(v));
    drawAxes(ctx, B, [-6, -3, 0, 3], LOG_TICKS.map((v) => Math.log(v)), (u) => sgn(u, 0), (v) => String(Math.round(Math.exp(v) * 1000) / 1000));
    text(ctx, T.lin, A.x, A.y - 18, INK, 12.5, "left", 700);
    text(ctx, T.log, B.x, B.y - 18, INK, 12.5, "left", 700);
    [A, B].forEach((P) => text(ctx, T.zc, P.x + P.w, P.y + P.h + 30, MUTED, 11.5, "right", 600));
    plotCurve(ctx, A, pCat, INK, 2);
    plotCurve(ctx, B, (u) => Math.log(pCat(u)), INK, 2);
    // the +1 step and what it does in each picture
    const draw = (P: Ax, f0: number, f1: number, s: string, col: string) => {
      const x0 = P.X(Z), x1 = P.X(Z + 1), y0 = P.Y(f0), y1 = P.Y(f1);
      seg(ctx, x0, y0, x1, y0, rgba(INK, 0.55), 1.6, [4, 3]);
      seg(ctx, x1, y0, x1, y1, col, 4, undefined, "round");
      tag(ctx, s, x1 + 10, Math.min(y1, y0 - 18), col, 13, "left", 800);
      tag(ctx, T.up, (x0 + x1) / 2, y0 + (P.v0 < 0 ? 13 : -11), MUTED, 11.5, "center", 600);
    };
    draw(A, p0, p1, `${T.amount} +${(p1 - p0).toFixed(3)}`, SQ);
    draw(B, Math.log(p0), Math.log(p1), `${T.times} ×${(p1 / p0).toFixed(2)}`, OUT);
    [A, B].forEach((P, i) => {
      const x = P.X(Z), y = P.Y(i === 0 ? p0 : Math.log(p0));
      disc(ctx, x, y, 6.5, INK, "#ffffff", 2);
      grip(ctx, x, y, INK, t, f.fresh && !f.reduce && i === 0);
      f.add({ id: `z${i}`, x, y, move: (px) => { zc.current = Math.round(clamp(P.U(px), -6, 2.9) * 10) / 10; } });
    });
    if (f.fresh) tag(ctx, T.hint, A.X(Z) - 16, A.Y(p0) - 40, MUTED, 12, "left", 600);
    // the two slopes the two losses multiply by
    const sl = p0 * (1 - p0), sg = 1 - p0;
    text(ctx, `${T.slopeLin} = ${sl < 0.01 ? sl.toFixed(4) : sl.toFixed(3)}`, A.x, A.y + A.h + 50, SQ, wide ? 14 : 13, "left", 800);
    text(ctx, `${T.slopeLog} = ${sg.toFixed(3)}`, B.x, B.y + B.h + 50, OUT, wide ? 14 : 13, "left", 800);
    text(ctx, `${T.zc} ${sgn(Z, 1)} · p = ${p0 < 0.01 ? p0.toFixed(4) : p0.toFixed(3)}`, wide ? A.x + A.w : A.x + A.w, A.y - 18, MUTED, 12, "right", 600);
  });
  return <Figure canvasRef={ref} props={props} h={380} hm={560} />;
}

/* ------------------------------------------------------------------ */
/* 04 · Five labels pull one width: squared error, L1, Huber             */
/* ------------------------------------------------------------------ */

const KINDS: RegKind[] = ["sq", "abs", "huber"];
const FORCE_PX = { sq: 2, abs: 64, huber: 13 };
const NL: [number, number] = [0, 100];

export function PullFig() {
  const T = lossFig.pull;
  const [ki, setKi] = useState(0);
  const bad = useRef(BAD_LABEL);
  const est = useRef(bestWidth("sq", labelsWith(BAD_LABEL)));
  const hold = useRef({ est: 0, last: 0 });
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, kind = KINDS[ki], ys = labelsWith(bad.current), goal = bestWidth(kind, ys), H = hold.current;
    const dt = clamp(t - H.last, 0, 0.1);
    H.last = t;
    if (performance.now() - H.est > 180) est.current = f.reduce ? goal : est.current + (goal - est.current) * Math.min(1, dt * 3.2);
    if (Math.abs(est.current - goal) < 0.004) est.current = goal;
    const E = est.current, g = ys.map((y) => gradOf(kind, E - y)), raw = g.reduce((a, b) => a + b, 0);
    // L1 at a label's own value: that label can pull either way by up to 1, so it absorbs that much of the rest
    const slack = kind === "abs" ? ys.filter((y) => Math.abs(E - y) < 1e-9).length : 0, net = Math.sign(raw) * Math.max(0, Math.abs(raw) - slack);
    // the cat with the answer and the width the detector writes now
    const zw = wide ? 230 : w - 24, zh = wide ? h - 40 : 168;
    const L = zoomPic(ctx, [0, 24, 96, 148], wide ? 14 : 12, wide ? 20 : 10, zw, zh, LOADING);
    ctx.save(); ctx.beginPath(); ctx.rect(wide ? 14 : 12, wide ? 20 : 10, zw, zh); ctx.clip();
    boxOn(ctx, L, GT_CAT, GT, 2);
    boxOn(ctx, L, widthBox(E), OUT, 3);
    ctx.restore();
    // the number line, the five labels above it, the width below it
    const nx = wide ? 300 : 30, nw = wide ? w - nx - 40 : w - 50, ny = wide ? 50 : zh + 50;
    const X = (v: number) => nx + ((v - NL[0]) / (NL[1] - NL[0])) * nw, U = (px: number) => NL[0] + ((px - nx) / nw) * (NL[1] - NL[0]);
    text(ctx, T.labels, nx, ny - 32, INK, 12.5, "left", 700);
    seg(ctx, nx, ny, nx + nw, ny, "rgba(15,23,42,0.4)", 1.4);
    [0, 20, 40, 60, 80, 100].forEach((v) => { seg(ctx, X(v), ny - 4, X(v), ny + 4, "rgba(15,23,42,0.4)", 1); text(ctx, String(v), X(v), ny + 15, MUTED, 11, "center", 500); });
    const stack: Record<number, number> = {};
    GOOD_LABELS.forEach((v) => { const k = (stack[v] = (stack[v] ?? 0) + 1); disc(ctx, X(v), ny - 8 - (k - 1) * 9, 4.5, GT, "#ffffff", 1.2); });
    const bxp = X(bad.current);
    disc(ctx, bxp, ny - 9, 6, BAD, "#ffffff", 1.5);
    grip(ctx, bxp, ny - 9, BAD, t, false);
    f.add({ id: "bad", x: bxp, y: ny - 9, r: 18, move: (px) => { bad.current = Math.round(clamp(U(px), 0, 100)); if (!moved) setMoved(true); } });
    const ex = X(E), ey = ny + 34;
    // one row per label: the pull on the width, toward that label, sized by its gradient
    const rowY = (i: number) => ey + (wide ? 34 : 54) + i * (wide ? 40 : 30), sc = FORCE_PX[kind];
    seg(ctx, ex, ny, ex, rowY(5) + 8, rgba(OUT, 0.5), 1.4, [4, 4]);
    text(ctx, T.force, wide ? nx : 12, ey + (wide ? 10 : 28), MUTED, 11.5, "left", 600);
    ys.forEach((y, i) => {
      const yy = rowY(i), col = i === 4 ? BAD : GT;
      text(ctx, String(y), nx - 10, yy, col, 12.5, "right", 700);
      seg(ctx, X(y), yy - 6, X(y), yy + 6, rgba(col, 0.6), 1.4);
      harrow(ctx, ex, clamp(ex - g[i] * sc, nx - 6, nx + nw + 6), yy, rgba(col, 0.9), 3);
    });
    const ny5 = rowY(5);
    text(ctx, T.net, nx - 10, ny5, INK, 12.5, "right", 800);
    if (Math.abs(net) * sc > 2) harrow(ctx, ex, clamp(ex - net * sc, nx - 6, nx + nw + 6), ny5, INK, 3.4);
    else tag(ctx, T.still, ex + 12, ny5, INK, 12, "left", 800);
    disc(ctx, ex, ey, 7, OUT, "#ffffff", 2);
    grip(ctx, ex, ey, OUT, t, f.fresh && !f.reduce);
    tag(ctx, `${T.est} ${E.toFixed(2)}`, ex + (E > 70 ? -16 : 16), ey, OUT, 13, E > 70 ? "right" : "left", 800);
    if (f.fresh && wide) tag(ctx, T.hint, ex + (E > 70 ? -16 : 16), ey + 18, MUTED, 11.5, E > 70 ? "right" : "left", 600);
    f.add({ id: "est", x: ex, y: ey, r: 20, move: (px) => { H.est = performance.now(); est.current = clamp(U(px), 0, 100); } });
    // what the three rules settle on
    const mean = bestWidth("sq", ys), med = bestWidth("abs", ys), hub = bestWidth("huber", ys), sy = h - 16;
    const s = `${T.mean} ${mean.toFixed(2)}  ·  ${T.median} ${med.toFixed(0)}  ·  Huber ${hub.toFixed(2)}`;
    text(ctx, s, wide ? nx : w / 2, sy, MUTED, wide ? 12.5 : 11.5, wide ? "left" : "center", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={520}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.kind}>
        <span>{T.kind}</span>
        {T.kinds.map((k, i) => <button key={k} type="button" className={ki === i ? "on" : ""} onClick={() => setKi(i)}>{k}</button>)}
      </div>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { bad.current = BAD_LABEL; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}
