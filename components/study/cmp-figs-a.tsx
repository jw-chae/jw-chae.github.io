"use client";

/** Compression 01-04 as essays: the label against the teacher's probabilities on a 국밥 photo, temperature, what the student is pushed toward,
 *  and matching a middle feature. */

import { useRef, useState } from "react";
import { COL, INK, MUTED, clamp, clipTo, disc, grip, lerp, paper, plane, rgba, seg, span, tag, text, useFig, vec, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import { ROLE, TRACK, approach, arrowPx, bar, cell, drawCropMap, drawPhoto, ghost, mn, pc1, sg, useStamp } from "./cmp-figkit";
import { CROP_B, FEAT_BEST, FEAT_P, FEAT_S, FEAT_T, HARD, LOGIT_STEPS, P_A, Z_A, Z_B, featAt, setShare, softmax, trainLogits } from "./cmp-math";
import { cmpFig } from "./cmp-essay-copy";

const N = cmpFig.classes;

/* ------------------------------------------------------------------ */
/* 01 · Same label, different teacher answer                             */
/* ------------------------------------------------------------------ */

export function LabelFig() {
  const T = cmpFig.label;
  const [photo, setPhoto] = useState<0 | 1>(0);
  const A = useRef({ v: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const dt = clamp(t - A.current.last, 0, 0.1);
    A.current.last = t;
    A.current.v = F.reduce ? photo : approach(A.current.v, photo, dt, 4);
    const k = A.current.v, z = Z_A.map((v, i) => lerp(v, Z_B[i], k)), p = softmax(z);
    const wide = w >= 620;
    // the picture the teacher receives
    const ps = wide ? 196 : 112, px = wide ? 22 : 14, py = wide ? 28 : 14;
    drawPhoto(ctx, photo, px, py, ps, CROP_B);
    // photo B carries a small map of where it was cut from, as an inset
    if (photo === 1 && wide) { const m = 50; ctx.save(); ctx.fillStyle = "#ffffff"; ctx.fillRect(px + ps - m - 8, py + 4, m + 4, m + 4); ctx.restore(); drawCropMap(ctx, px + ps - m - 6, py + 6, m, CROP_B); }
    if (wide) {
      tag(ctx, photo === 0 ? T.capA : T.capB, px, py + ps + 16, INK, 12.5, "left", 700);
    } else {
      const cx = px + ps + 14;
      tag(ctx, photo === 0 ? T.photoA : T.photoB, cx, py + 10, INK, 13, "left", 800);
      tag(ctx, photo === 0 ? T.whole : T.part, cx, py + 30, MUTED, 12);
      if (photo === 1) { drawCropMap(ctx, cx, py + 46, 56, CROP_B); tag(ctx, T.from, cx + 64, py + 74, MUTED, 11.5); }
    }
    // three rows: name, label cell, teacher's bar
    const x0 = wide ? px + ps + 44 : 14, y0 = wide ? py + 54 : py + ps + 54, rh = wide ? 58 : 56;
    const lc = wide ? x0 + 78 : x0 + 70, cs = wide ? 32 : 28, bx = lc + cs + (wide ? 26 : 16), bw = (wide ? w - 86 : w - 58) - bx;
    tag(ctx, T.label, lc + cs / 2, y0 - 32, ROLE.label, 12.5, "center", 800);
    tag(ctx, T.teacher, bx, y0 - 32, ROLE.teacher, 12.5, "left", 800);
    const pA = softmax(Z_A);
    N.forEach((name, i) => {
      const y = y0 + i * rh;
      tag(ctx, name, x0, y - 6, INK, 14, "left", 800);
      tag(ctx, `${T.logit} ${mn(z[i], 1)}`, x0, y + 13, rgba(ROLE.teacher, 0.9), 11.5, "left", 600);
      // the label: one cell, 1 or 0, the same for both photos
      ctx.save();
      ctx.fillStyle = HARD[i] ? ROLE.label : "#ffffff";
      ctx.fillRect(lc, y - cs / 2, cs, cs);
      ctx.strokeStyle = ROLE.label; ctx.lineWidth = 1.5; ctx.strokeRect(lc + 0.5, y - cs / 2 + 0.5, cs - 1, cs - 1);
      ctx.restore();
      text(ctx, String(HARD[i]), lc + cs / 2, y + 0.5, HARD[i] ? "#ffffff" : ROLE.label, 14, "center", 800);
      // the teacher's share
      bar(ctx, bx, y - 9, bw, 18, p[i], rgba(ROLE.teacher, 0.85));
      if (k > 0.02) ghost(ctx, bx, y - 9, bw, 18, pA[i], rgba(INK, 0.45));
      tag(ctx, pc1(p[i]), Math.max(bx + p[i] * bw, bx) + 8, y, INK, 13, "left", 700);
    });
    // what differs: the ratio between the two wrong names
    const ry = wide ? y0 + 3 * rh - 4 : y0 + 3 * rh - 6;
    tag(ctx, `${T.ratioT} ${(p[1] / p[2]).toFixed(1)}`, bx, ry, ROLE.teacher, wide ? 15 : 13.5, "left", 800);
    tag(ctx, T.ratioL, bx, ry + 24, ROLE.label, 12.5, "left", 700);
    if (k > 0.02 && wide) tag(ctx, T.ghost, w - 22, ry + 24, MUTED, 11.5, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={405}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.photo}>
        <span>{T.photo}</span>
        {[T.photoA, T.photoB].map((s, i) => <button key={s} type="button" className={photo === i ? "on" : ""} onClick={() => setPhoto(i as 0 | 1)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Divide by T: the dots close in, the bars even out                */
/* ------------------------------------------------------------------ */

const T_HI = 10;

export function TempFig() {
  const T = cmpFig.temp;
  const [temp, setTemp] = useState(1);
  const used = useRef(false);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620;
    const zt = Z_A.map((v) => v / temp), p = softmax(Z_A, temp), p1 = softmax(Z_A, 1);
    // left: the logits divided by T on one line
    const lx0 = wide ? 34 : 24, lx1 = wide ? w * 0.46 : w - 24, ly = wide ? 112 : 92;
    const X = (u: number) => lx0 + ((u + 1.4) / 4.8) * (lx1 - lx0);
    tag(ctx, T.line, lx0 - 10, 24, INK, 13, "left", 800);
    seg(ctx, X(-1.4), ly, X(3.4), ly, "rgba(15,23,42,0.35)", 1.2);
    [-1, 0, 1, 2, 3].forEach((u) => { seg(ctx, X(u), ly - 4, X(u), ly + 4, "rgba(15,23,42,0.35)", 1); text(ctx, mn(u, 0), X(u), ly + 16, MUTED, 11, "center", 500); });
    Z_A.forEach((v) => disc(ctx, X(v), ly, 6, null, rgba(ROLE.teacher, 0.35), 1.3));
    zt.forEach((v, i) => {
      disc(ctx, X(v), ly, 7, ROLE.teacher, "#ffffff", 1.5);
      const up = i === 1 ? -44 : -24;
      seg(ctx, X(v), ly - 8, X(v), ly + up + 8, rgba(ROLE.teacher, 0.4), 1);
      tag(ctx, `${N[i]} ${mn(v, 2)}`, X(v), ly + up, INK, 12, "center", 700);
    });
    // the gap between 순대국 and 설렁탕: 3 / T
    const gy = ly + 38;
    seg(ctx, X(zt[2]), gy, X(zt[1]), gy, rgba(ROLE.teacher, 0.8), 1.6);
    seg(ctx, X(zt[2]), gy - 5, X(zt[2]), gy + 5, rgba(ROLE.teacher, 0.8), 1.6);
    seg(ctx, X(zt[1]), gy - 5, X(zt[1]), gy + 5, rgba(ROLE.teacher, 0.8), 1.6);
    tag(ctx, `${T.gap} 3 ÷ T = ${mn(3 / temp, 2)}`, (X(zt[1]) + X(zt[2])) / 2, gy + 18, ROLE.teacher, 12, "center", 700);
    // right: the teacher's probabilities, with T = 1 as a dashed outline
    const NAME_W = 70, bx0 = wide ? w * 0.53 + 18 : 24 + NAME_W, by0 = wide ? 62 : ly + 110, rh = wide ? 46 : 40, bw = (wide ? w - 80 : w - 70) - bx0;
    tag(ctx, T.probs, wide ? bx0 - NAME_W : 14, by0 - 30, INK, 13, "left", 800);
    N.forEach((name, i) => {
      const y = by0 + i * rh;
      tag(ctx, name, bx0 - NAME_W, y, INK, 13, "left", 700);
      bar(ctx, bx0, y - 9, bw, 18, p[i], rgba(ROLE.teacher, 0.85));
      if (temp > 1.05) ghost(ctx, bx0, y - 9, bw, 18, p1[i], rgba(INK, 0.45));
      tag(ctx, pc1(p[i]), bx0 + p[i] * bw + 8, y, INK, 13, "left", 700);
    });
    // ratios
    const ry = by0 + 3 * rh + (wide ? 4 : 0);
    tag(ctx, `${T.ratio23} ${(p[1] / p[2]).toFixed(2)}`, wide ? bx0 - NAME_W : 14, ry, ROLE.teacher, 14, "left", 800);
    tag(ctx, `${T.ratio12} ${(p[0] / p[1]).toFixed(2)}`, wide ? bx0 + bw * 0.45 : w / 2 + 10, ry, MUTED, 13, "left", 700);
    if (temp > 1.05) tag(ctx, T.ghost, wide ? w - 22 : w - 14, wide ? ry + 22 : by0 - 30, MUTED, 11.5, "right", 600);
    // the T track at the bottom
    const tx0 = wide ? 70 : 40, tx1 = w - (wide ? 70 : 30), ty = h - 34;
    const TX = (v: number) => tx0 + ((v - 1) / (T_HI - 1)) * (tx1 - tx0);
    seg(ctx, tx0, ty, tx1, ty, TRACK, 6, undefined, "round");
    seg(ctx, tx0, ty, TX(temp), ty, rgba(ROLE.teacher, 0.6), 6, undefined, "round");
    for (let v = 1; v <= T_HI; v++) text(ctx, String(v), TX(v), ty + 18, MUTED, 11, "center", 500);
    tag(ctx, "T", tx0 - 18, ty, INK, 13, "right", 800);
    const hx = TX(temp);
    grip(ctx, hx, ty, ROLE.teacher, t, !used.current && F.fresh && !F.reduce);
    tag(ctx, `T = ${temp.toFixed(1)}`, hx, ty - 22, ROLE.teacher, 13, "center", 800);
    if (F.fresh && !used.current) tag(ctx, T.hint, hx + 50, ty - 22, rgba(ROLE.teacher, 0.9), 12, "left", 600);
    const setFrom = (px: number) => { used.current = true; setTemp(Math.round(clamp(1 + ((px - tx0) / (tx1 - tx0)) * (T_HI - 1), 1, T_HI) * 10) / 10); };
    F.add({ id: "T", x: hx, y: ty, r: 22, move: setFrom });
    F.add({ id: "track", x: (tx0 + tx1) / 2, y: ty, w: tx1 - tx0 + 20, hh: 30, move: setFrom });
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={410}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.t} <b>{temp.toFixed(1)}</b></span>
        <input type="range" min={1} max={T_HI} step={0.1} value={temp} onChange={(e) => { used.current = true; setTemp(Number(e.target.value)); }} />
      </label>
      <div className="ad-ctl ad-seg"><button type="button" className={temp === 1 ? "on" : ""} onClick={() => setTemp(1)}>{T.back}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03a · The gradient q − y as a spring toward the target                 */
/* ------------------------------------------------------------------ */

const THIRD = [1 / 3, 1 / 3, 1 / 3];

export function SpringFig() {
  const T = cmpFig.spring;
  const q = useRef<number[]>([...THIRD]);
  const [target, setTarget] = useState(0);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, Q = q.current, Y = target === 0 ? HARD : P_A;
    const tcol = target === 0 ? ROLE.label : ROLE.teacher;
    const tx0 = wide ? 120 : 16, tx1 = wide ? w - 190 : w - 16, X = (v: number) => tx0 + v * (tx1 - tx0);
    tag(ctx, T.head, wide ? 22 : 16, 22, INK, 13, "left", 800);
    tag(ctx, target === 0 ? T.pegL : `${T.pegT} [${P_A.map(pc1).join(", ")}]`, wide ? w - 22 : 16, wide ? 22 : 44, tcol, 12, wide ? "right" : "left", 700);
    N.forEach((name, i) => {
      const y = wide ? 78 + i * 66 : 100 + i * 84, g = Q[i] - Y[i];
      if (wide) tag(ctx, name, 22, y, INK, 14, "left", 800);
      else tag(ctx, name, tx0, y - 30, INK, 13.5, "left", 800);
      // the track with 0, 50, 100%
      ctx.save(); ctx.fillStyle = TRACK; ctx.fillRect(tx0, y - 10, tx1 - tx0, 20); ctx.restore();
      [0, 0.5, 1].forEach((v) => text(ctx, `${v * 100}%`, X(v), y + 22, MUTED, 10.5, "center", 500));
      ctx.save(); ctx.fillStyle = rgba(ROLE.student, 0.8); ctx.fillRect(tx0, y - 10, X(Q[i]) - tx0, 20); ctx.restore();
      // the target: a peg the bar is pulled toward
      seg(ctx, X(Y[i]), y - 18, X(Y[i]), y + 18, tcol, 3, undefined, "round");
      // the pull: from the bar's end to the peg, as long as |q − y|
      if (Math.abs(g) > 0.012) arrowPx(ctx, X(Q[i]), y, X(Y[i]) + (g > 0 ? 3 : -3), y, rgba(COL.neg, 0.9), 3);
      else tag(ctx, T.stop, X(Y[i]) + 10, y - 22, tcol, 11.5, "left", 700);
      const hint = F.fresh && i === 1, late = Q[i] > 0.6;
      if (hint && !wide) tag(ctx, T.hint, X(Q[i]) + 16, y + 38, rgba(ROLE.student, 0.9), 12, "left", 600);
      tag(ctx, hint && wide ? T.hint : pc1(Q[i]), late ? X(Q[i]) - 16 : wide ? X(Q[i]) + 16 : Math.max(X(Q[i]) + 16, tx0 + 64), wide ? y - 22 : y - 30, hint && wide ? rgba(ROLE.student, 0.9) : ROLE.student, 12, late ? "right" : "left", hint && wide ? 600 : 700);
      const gx = wide ? tx1 + 30 : tx1, ga = wide ? "left" : "right";
      tag(ctx, `${T.grad} = ${sg(g)}`, gx, wide ? y : y - 30, Math.abs(g) > 0.012 ? COL.neg : MUTED, 12.5, ga, 700);
      // drag the end of the student's bar
      const hx = X(Q[i]);
      grip(ctx, hx, y, ROLE.student, t, F.fresh && i === 1 && !F.reduce);
      F.add({ id: `q${i}`, x: hx, y, r: 20, move: (px) => { q.current = setShare(q.current, i, (px - tx0) / (tx1 - tx0)); if (!moved) setMoved(true); } });
    });
    tag(ctx, T.arrow, wide ? 22 : 16, h - 18, MUTED, wide ? 12 : 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={370}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.target}>
        <span>{T.target}</span>
        {T.targets.map((s, i) => <button key={s} type="button" className={target === i ? "on" : ""} onClick={() => setTarget(i)}>{s}</button>)}
        {moved ? <button type="button" onClick={() => { q.current = [...THIRD]; setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03b · Training steps: where the student stops                          */
/* ------------------------------------------------------------------ */

const RUN = {
  hard: trainLogits("hard", 1),
  soft1: trainLogits("soft", 1), soft2: trainLogits("soft", 2),
  mix1: trainLogits("mix", 1), mix2: trainLogits("mix", 2),
};
const runOf = (mode: number, T2: boolean) => (mode === 0 ? RUN.hard : mode === 1 ? (T2 ? RUN.soft2 : RUN.soft1) : T2 ? RUN.mix2 : RUN.mix1);
const LAST = LOGIT_STEPS;
const SECOND_MAX = 0.4;

export function TrainFig() {
  const T = cmpFig.train;
  const [mode, setMode] = useState(0);
  const [hot, setHot] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const A = useRef({ pos: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const dt = clamp(t - A.current.last, 0, 0.1);
    A.current.last = t;
    if (playing) {
      A.current.pos = Math.min(LAST, A.current.pos + dt * (F.reduce ? 400 : 32));
      const s = Math.round(A.current.pos);
      if (s !== step) setStep(s);
      if (A.current.pos >= LAST) setPlaying(false);
    } else A.current.pos = step;
    const wide = w >= 620, run = runOf(mode, hot), S = run[step];
    // left: the student's three probabilities at this step, with both targets as pegs
    const bx0 = wide ? 90 : 82, bw = (wide ? w * 0.44 : w - 70) - bx0, by0 = 56, rh = wide ? 62 : 50;
    tag(ctx, `${T.student} · ${T.step} ${step}`, 16, 22, INK, 13, "left", 800);
    N.forEach((name, i) => {
      const y = by0 + i * rh;
      tag(ctx, name, 16, y, INK, 13.5, "left", 700);
      bar(ctx, bx0, y - 9, bw, 18, S.q[i], rgba(ROLE.student, 0.8));
      seg(ctx, bx0 + HARD[i] * bw, y - 15, bx0 + HARD[i] * bw, y + 15, ROLE.label, 2.6, undefined, "round");
      seg(ctx, bx0 + P_A[i] * bw, y - 15, bx0 + P_A[i] * bw, y + 15, ROLE.teacher, 2.6, undefined, "round");
      tag(ctx, pc1(S.q[i]), Math.min(bx0 + S.q[i] * bw + 8, bx0 + bw - 40), y + 20, ROLE.student, 12, "left", 700);
    });
    const ly = by0 + 3 * rh - 8;
    tag(ctx, T.pegs, 16, ly, MUTED, 11.5, "left", 600);
    // right: the student's 순대국 share over the steps, for all three targets at this temperature
    const cx = wide ? w * 0.53 : 46, cy = wide ? 44 : ly + 56, cw = (wide ? w - 30 : w - 20) - cx, ch = wide ? h - 92 : h - cy - 50;
    const CX = (s: number) => cx + (s / LAST) * cw, CY = (v: number) => cy + ch - (v / SECOND_MAX) * ch;
    tag(ctx, T.curve, cx, cy - 18, INK, 13, "left", 800);
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.25)"; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + ch); ctx.lineTo(cx + cw, cy + ch); ctx.stroke(); ctx.restore();
    [0, 0.1, 0.2, 0.3, 0.4].forEach((v) => text(ctx, `${Math.round(v * 100)}%`, cx - 6, CY(v), MUTED, 10.5, "right", 500));
    seg(ctx, cx, CY(P_A[1]), cx + cw, CY(P_A[1]), rgba(ROLE.teacher, 0.55), 1.2, [5, 4]);
    tag(ctx, `${T.teacher} ${pc1(P_A[1])}`, cx + cw, CY(P_A[1]) - 11, ROLE.teacher, 11.5, "right", 700);
    tag(ctx, `${T.label} 0%`, cx + cw, CY(0) - 11, ROLE.label, 11.5, "right", 700);
    [0, 1, 2].forEach((m) => {
      if (m === mode) return;
      const r = runOf(m, hot);
      ctx.save(); ctx.strokeStyle = rgba(ROLE.student, 0.22); ctx.lineWidth = 1.6; ctx.beginPath();
      r.forEach((sn, s) => { if (s === 0) ctx.moveTo(CX(s), CY(sn.q[1])); else ctx.lineTo(CX(s), CY(sn.q[1])); });
      ctx.stroke(); ctx.restore();
      tag(ctx, T.targets[m], CX(30), CY(r[30].q[1]) - 12, rgba(ROLE.student, 0.6), 11, "center", 600);
    });
    ctx.save(); ctx.strokeStyle = ROLE.student; ctx.lineWidth = 2.6; ctx.beginPath();
    run.forEach((sn, s) => { if (s > step) return; if (s === 0) ctx.moveTo(CX(s), CY(sn.q[1])); else ctx.lineTo(CX(s), CY(sn.q[1])); });
    ctx.stroke(); ctx.restore();
    seg(ctx, CX(step), cy, CX(step), cy + ch, "rgba(15,23,42,0.3)", 1, [3, 3]);
    disc(ctx, CX(step), CY(S.q[1]), 5.5, ROLE.student, "#ffffff", 1.6);
    tag(ctx, `${N[1]} ${pc1(S.q[1])}`, CX(step) + (step > LAST * 0.7 ? -10 : 10), CY(S.q[1]) + (Math.abs(S.q[1] - P_A[1]) < 0.04 ? 18 : -16), ROLE.student, 13, step > LAST * 0.7 ? "right" : "left", 800);
    text(ctx, T.step, cx + cw / 2, cy + ch + 18, MUTED, 11, "center", 500);
    if (mode === 0) tag(ctx, T.tNote, cx + 8, cy + ch - 14, MUTED, 11, "left", 600);
    F.add({ id: "scrub", x: cx + cw / 2, y: cy + ch / 2, w: cw + 20, hh: ch + 20, move: (px) => { setPlaying(false); setStep(Math.round(clamp((px - cx) / cw, 0, 1) * LAST)); } });
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.target}>
        <span>{T.target}</span>
        {T.targets.map((s, i) => <button key={s} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i)}>{s}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.temp}>
        {T.temps.map((s, i) => <button key={s} type="button" className={hot === (i === 1) ? "on" : ""} onClick={() => setHot(i === 1)}>{s}</button>)}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (step >= LAST) { setStep(0); A.current.pos = 0; } setPlaying((p) => !p); }}>{playing ? T.pause : T.play}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.step} <b>{step}</b></span>
        <input type="range" min={0} max={LAST} step={1} value={step} onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04a · Four numbers against two: the projector makes them comparable   */
/* ------------------------------------------------------------------ */

export function PairFig() {
  const T = cmpFig.pair;
  const [on, setOn] = useState(false);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const el = F.reduce ? 9 : stamp(on ? "on" : "off", t), wide = w >= 620;
    const c = wide ? 44 : 32, y0 = wide ? 66 : 58;
    const xP = wide ? 40 : 12, xs = xP + 2 * c + (wide ? 30 : 14), xEq = xs + c + (wide ? 18 : 8), xPs = xEq + (wide ? 22 : 12);
    const xt = xPs + c + (wide ? 16 : 8), xd = xt + c + (wide ? 34 : 16);
    const ys = y0 + c; // s is two cells, centred on the four rows
    const fit = featAt(FEAT_S);
    // teacher and student vectors
    tag(ctx, "t", xt + c / 2, y0 - 18, ROLE.teacher, 14, "center", 800);
    tag(ctx, T.legend, wide ? xd + c + 30 : 12, wide ? h - 26 : h - 18, MUTED, wide ? 12 : 11.5, "left", 600);
    FEAT_T.forEach((v, r) => cell(ctx, xt, y0 + r * c, c, v, ROLE.teacher, { d: 1 }));
    tag(ctx, "s", xs + c / 2, ys - 18, ROLE.student, 14, "center", 800);
    FEAT_S.forEach((v, r) => cell(ctx, xs, ys + r * c, c, v, ROLE.student, { d: 1 }));
    if (!on) {
      // no pairing: lines from the two student cells to the four teacher cells, each with a question mark
      FEAT_S.forEach((_, a) => FEAT_T.forEach((__, b) => {
        seg(ctx, xs + c, ys + a * c + c / 2, xt, y0 + b * c + c / 2, rgba(MUTED, 0.35), 1, [3, 4]);
      }));
      tag(ctx, "?", (xs + c + xt) / 2, y0 + 2 * c, COL.neg, 22, "center", 800);
      // where the projector will go
      ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = rgba(MUTED, 0.45); ctx.lineWidth = 1.2; ctx.strokeRect(xP + 1.5, y0 + 1.5, 2 * c - 3, 4 * c - 3); ctx.restore();
      text(ctx, "P ?", xP + c, y0 + 2 * c, rgba(MUTED, 0.7), 14, "center", 700);
      tag(ctx, T.noPair, wide ? xd + 20 : 12, wide ? y0 + 2 * c : y0 + 4 * c + 40, MUTED, 12.5, "left", 700);
      return;
    }
    // with P: the matrix appears, then P s fills row by row
    const showP = span(el, 0, 0.35);
    ctx.save(); ctx.globalAlpha = showP;
    tag(ctx, "P", xP + c, y0 - 18, ROLE.student, 14, "center", 800);
    FEAT_P.forEach((row, r) => row.forEach((v, j) => cell(ctx, xP + j * c, y0 + r * c, c, v, ROLE.student, { d: 1 })));
    text(ctx, "=", xEq + 4, y0 + 2 * c, INK, 18, "center", 700);
    ctx.restore();
    const rowAt = (r: number) => span(el, 0.45 + 0.5 * r, 0.75 + 0.5 * r);
    const cur = [0, 1, 2, 3].find((r) => el >= 0.4 + 0.5 * r && el < 0.9 + 0.5 * r);
    tag(ctx, "P s", xPs + c / 2, y0 - 18, ROLE.student, 14, "center", 800);
    fit.ps.forEach((v, r) => {
      const a = rowAt(r);
      if (a > 0) cell(ctx, xPs, y0 + r * c, c, v, ROLE.student, { d: 2, alpha: a });
    });
    if (cur !== undefined) {
      ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.strokeRect(xP + 1, y0 + cur * c + 1, 2 * c - 2, c - 2);
      ctx.strokeRect(xs + 1, ys + 1, c - 2, 2 * c - 2);
      ctx.restore();
      const row = FEAT_P[cur], expr = `${mn(row[0], 1)}×${mn(FEAT_S[0], 1)} + ${mn(row[1], 1)}×${mn(FEAT_S[1], 1)} = ${mn(fit.ps[cur], 2)}`;
      tag(ctx, expr, wide ? xd + 20 : 12, wide ? y0 + cur * c + c / 2 : y0 + 4 * c + 30, INK, 13, "left", 700);
    }
    // the difference and the two losses
    const done = span(el, 2.5, 2.9);
    if (done > 0) {
      tag(ctx, "P s − t", xd + c / 2, y0 - 18, COL.neg, wide ? 14 : 12, "center", 800);
      fit.diff.forEach((v, r) => cell(ctx, xd, y0 + r * c, c, v, COL.neg, { d: 2, alpha: done, full: 0.3 }));
      const rx = wide ? xd + c + 30 : 12, ry = wide ? y0 + 20 : y0 + 4 * c + 30;
      ctx.save(); ctx.globalAlpha = done;
      tag(ctx, `${T.l2} ${fit.l2.toFixed(2)}`, rx, ry, COL.neg, wide ? 15 : 14, "left", 800);
      tag(ctx, `${T.cos} ${fit.cos.toFixed(3)}`, rx, ry + 26, INK, wide ? 15 : 14, "left", 800);
      tag(ctx, T.after, rx, ry + 52, MUTED, 12, "left", 600);
      ctx.restore();
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={270} hm={330}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        {T.modes.map((s, i) => <button key={s} type="button" className={on === (i === 1) ? "on" : ""} onClick={() => setOn(i === 1)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04b · The student's own plane: L2 has a centre, cosine has a direction */
/* ------------------------------------------------------------------ */

const SB: Bounds = [-0.3, 3.0, -0.3, 2.1];
const BEST_DIR = Math.atan2(FEAT_BEST[1], FEAT_BEST[0]);

export function SpaceFig() {
  const T = cmpFig.space;
  const s = useRef<number[]>([...FEAT_S]);
  const [map, setMap] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620;
    const P = wide ? plane(14, 14, w * 0.6 - 14, h - 28, SB) : plane(10, 10, w - 20, h - 156, SB);
    const S = s.current, fit = featAt(S);
    // the loss over the whole plane, in bands
    const step = 8, x0 = Math.round(P.X(SB[0])), x1 = P.X(SB[1]), y0 = Math.round(P.Y(SB[3])), y1 = P.Y(SB[2]);
    ctx.save();
    for (let px = x0; px < x1; px += step) for (let py = y0; py < y1; py += step) {
      const u = P.U(px + step / 2), v = P.V(py + step / 2);
      let a: number;
      if (map === 0) a = Math.min(1, Math.sqrt(featAt([u, v]).l2) / 1.1);
      else { const n = Math.hypot(u, v); a = n < 0.04 ? 1 : Math.min(1, Math.sqrt(Math.max(0, 1 - featAt([u, v]).cos) / 0.4)); }
      a = Math.floor(a * 7) / 7;
      ctx.fillStyle = rgba(COL.neg, 0.03 + 0.3 * a);
      ctx.fillRect(px, py, Math.min(step, x1 - px), Math.min(step, y1 - py));
    }
    ctx.restore();
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.5);
    // the ray through s: moving along it keeps the cosine
    const dir = Math.atan2(S[1], S[0]), far = 4;
    seg(ctx, P.X(0), P.Y(0), P.X(far * Math.cos(dir)), P.Y(far * Math.sin(dir)), rgba(ROLE.student, 0.45), 1.3, [5, 5]);
    if (map === 1) seg(ctx, P.X(0), P.Y(0), P.X(far * Math.cos(BEST_DIR)), P.Y(far * Math.sin(BEST_DIR)), rgba(ROLE.teacher, 0.7), 1.6, [2, 4]);
    vec(ctx, P, [0, 0], S, ROLE.student, 3.2);
    ctx.restore();
    // where L2 is smallest
    const bx = P.X(FEAT_BEST[0]), by = P.Y(FEAT_BEST[1]);
    if (map === 0) { disc(ctx, bx, by, 5, ROLE.teacher, "#ffffff", 1.5); tag(ctx, T.best, bx + 10, by + 14, ROLE.teacher, 12, "left", 700); }
    else tag(ctx, T.bestDir, P.X(1.75 * Math.cos(BEST_DIR)) + 8, P.Y(1.75 * Math.sin(BEST_DIR)) + 12, ROLE.teacher, 12, "left", 700);
    const rx = P.X(1.55 * Math.cos(dir)), ry = P.Y(1.55 * Math.sin(dir));
    if (Math.hypot(S[0], S[1]) < 1.35 && (wide || rx < w * 0.45)) tag(ctx, T.ray, rx + (wide ? -8 : 10), ry, rgba(ROLE.student, 0.85), 11.5, wide ? "right" : "left", 600);
    const sx = P.X(S[0]), sy = P.Y(S[1]);
    grip(ctx, sx, sy, ROLE.student, t, F.fresh && !F.reduce);
    tag(ctx, "s", sx + 14, sy - 12, ROLE.student, 15, "left", 800);
    if (F.fresh) tag(ctx, T.hint, sx + 18, sy + 14, rgba(ROLE.student, 0.9), 12, "left", 600);
    F.add({ id: "s", x: sx, y: sy, move: (px, py) => {
      const u = clamp(P.U(px), SB[0] + 0.05, SB[1] - 0.05), v = clamp(P.V(py), SB[2] + 0.05, SB[3] - 0.05);
      if (Math.hypot(u, v) > 0.12) s.current = [Math.round(u * 100) / 100, Math.round(v * 100) / 100];
    } });
    // readouts
    const lx = wide ? w * 0.6 + 24 : 16, ly = wide ? 44 : h - 128;
    tag(ctx, `${T.s} = [${mn(S[0])}, ${mn(S[1])}]`, lx, ly, ROLE.student, 13, "left", 800);
    tag(ctx, `${T.len} ${Math.hypot(S[0], S[1]).toFixed(2)}`, lx, ly + 24, MUTED, 12.5, "left", 600);
    tag(ctx, T.l2, lx, ly + (wide ? 66 : 54), map === 0 ? COL.neg : MUTED, 12.5, "left", 700);
    tag(ctx, fit.l2.toFixed(2), lx, ly + (wide ? 94 : 80), map === 0 ? COL.neg : INK, wide ? 26 : 20, "left", 800);
    const cxr = wide ? lx : w / 2 + 8;
    tag(ctx, T.cos, cxr, ly + (wide ? 136 : 54), map === 1 ? COL.neg : MUTED, 12.5, "left", 700);
    tag(ctx, fit.cos.toFixed(3), cxr, ly + (wide ? 164 : 80), map === 1 ? COL.neg : INK, wide ? 26 : 20, "left", 800);
    tag(ctx, map === 0 ? T.mapL : T.mapC, lx, wide ? h - 30 : h - 18, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={420}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.map}>
        <span>{T.map}</span>
        {T.maps.map((m, i) => <button key={m} type="button" className={map === i ? "on" : ""} onClick={() => setMap(i)}>{m}</button>)}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { s.current = [...FEAT_S]; }}>{T.orig}</button>
        <button type="button" onClick={() => { s.current = FEAT_S.map((v) => 2 * v); }}>{T.double}</button>
      </div>
    </Figure>
  );
}
