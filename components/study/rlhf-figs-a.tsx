"use client";

/** RLHF essay figures for 01 (pretraining vs SFT, the three-stage pipeline), 02 (Bradley–Terry, fitting the reward model),
 *  03 (the KL hill, the closed-form tilt) and 04 (overoptimisation along the β path). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, lerp, rgba, seg, tag, text, textWidth, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { rlhfFig } from "./rlhf-essay-copy";
import {
  BETA0, BETA_HI, BETA_LO, CORRECT, GOLD_PEAK, HILL, LOSS0, N, PATH, PATH_B0, PI_PRE, PI_REF, PI_STAR, RH, ROWS,
  dot, draws, fitBT, hill, hillRef, hillStar, kl, rmLoss, sigmoid, tilt, type Row,
} from "./rlhf-essay-math";
import { AC, C, bars, box, chartFrame, lines, sgn, trace, traceY, wrapTag } from "./rlhf-figkit";

const NAMES = rlhfFig.names;
const pc = (v: number) => `${Math.round(v * 100)}%`;

/** Prompt box across the top of a figure. Returns its bottom y. */
function promptBox(ctx: Ctx, x: number, y: number, w: number, s: string, size = 13) {
  const ls = lines(ctx, s, w - 24, size, 700), hh = ls.length * (size + 5) + 14;
  box(ctx, x, y, w, hh, "rgba(31,36,48,0.04)", "rgba(31,36,48,0.22)", 1, 8);
  ls.forEach((l, i) => text(ctx, l, x + 12, y + 7 + (size + 5) * (i + 0.5), INK, size, "left", 700));
  return y + hh;
}

/** A speech bubble holding one answer's full text. Returns the height used. */
function answerBubble(ctx: Ctx, x: number, y: number, w: number, k: number, head: string, size = 13) {
  const ls = lines(ctx, rlhfFig.full[k], w - 24, size, 600), hh = ls.length * (size + 6) + 40;
  box(ctx, x, y, w, hh, rgba(AC[k], 0.07), rgba(AC[k], 0.7), 1.4, 10);
  tag(ctx, `${head} · ${NAMES[k]}`, x + 12, y + 15, AC[k], 12, "left", 800);
  ls.forEach((l, i) => text(ctx, l, x + 12, y + 34 + i * (size + 6), INK, size, "left", 600));
  return hh;
}

/* ------------------------------------------------------------------ */
/* 01a · Pretraining vs SFT: what the model says to the question        */
/* ------------------------------------------------------------------ */

export function SftFig() {
  const T = rlhfFig.sft;
  const [model, setModel] = useState(1);
  const [sel, setSel] = useState(2);
  const [batch, setBatch] = useState(0);
  const mix = useRef({ v: 1, t: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, m = mix.current;
    const dt = Math.min(0.05, t - m.t); m.t = t;
    m.v += clamp(model - m.v, -dt * 2.5, dt * 2.5);
    if (f.reduce) m.v = model;
    const p = PI_PRE.map((v, i) => lerp(v, PI_REF[i], m.v));
    const cur = model === 0 ? PI_PRE : PI_REF;
    const drawn = batch > 0 ? draws(cur, 10, batch * 31 + model) : [];
    const yb = promptBox(ctx, 12, 10, wide ? w * 0.58 - 12 : w - 24, `${T.ask} ${rlhfFig.prompt}`, wide ? 13 : 12.5);
    const bx = wide ? 20 : 12, bw = wide ? w * 0.58 - 28 : w - 24, by = yb + 44, bh = wide ? h - by - 52 : 150;
    // right and wrong halves
    const half = bw / 2;
    box(ctx, bx, by - 30, half - 3, bh + 30, "rgba(15,157,106,0.05)", null);
    box(ctx, bx + half + 3, by - 30, half - 3, bh + 30, "rgba(224,49,79,0.05)", null);
    tag(ctx, T.right, bx + 8, by - 18, C.good, 12, "left", 700);
    tag(ctx, T.wrong, bx + half + 11, by - 18, C.bad, 12, "left", 700);
    const xs = bars(ctx, bx, by, bw, bh, p, { names: NAMES, hi: sel, vmax: 0.8 });
    xs.forEach((x, i) => f.add({ id: `b${i}`, x, y: by + bh / 2, w: bw / N, hh: bh + 40, tap: () => setSel(i) }));
    // tally of the ten draws above the bars
    const counts = new Array(N).fill(0);
    drawn.forEach((y) => { counts[y]++; });
    counts.forEach((c, i) => { for (let k = 0; k < c; k++) disc(ctx, xs[i] - 14 + (k % 4) * 9, by + bh + (wide ? 44 : 46) + Math.floor(k / 4) * 9, 3.4, AC[i]); });
    const right = drawn.filter((y) => CORRECT[y] === 1).length;
    if (wide) {
      const rx = w * 0.6 + 6, rw = w - rx - 14;
      tag(ctx, T.pRight, rx, 26, MUTED, 12.5, "left", 700);
      tag(ctx, pc(dot(p, CORRECT)), rx, 58, C.good, 30, "left", 800);
      tag(ctx, model === 0 ? T.preNote : T.sftNote, rx + 84, 58, MUTED, 12, "left", 600);
      const hh = answerBubble(ctx, rx, 92, rw, sel, T.picked);
      if (batch > 0) tag(ctx, `${T.tally} ${right} / 10`, rx, 92 + hh + 22, INK, 13, "left", 700);
      else tag(ctx, T.hint, rx, 92 + hh + 22, MUTED, 12, "left", 600);
    } else {
      const ry = by + bh + 76;
      tag(ctx, `${T.pRight} ${pc(dot(p, CORRECT))}`, 12, ry, C.good, 13, "left", 800);
      tag(ctx, batch > 0 ? `${T.tally} ${right} / 10` : T.hint, w - 12, ry, batch > 0 ? INK : MUTED, 12, "right", 700);
      answerBubble(ctx, 12, ry + 16, w - 24, sel, T.picked, 12.5);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={480}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.model}>
        <span>{T.model}</span>
        {T.models.map((n, i) => <button key={n} type="button" className={model === i ? "on" : ""} onClick={() => { setModel(i); setBatch(0); }}>{n}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => setBatch((b) => b + 1)}>{T.draw}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b · The InstructGPT pipeline on the toy                            */
/* ------------------------------------------------------------------ */

export function PipeFig() {
  const T = rlhfFig.pipe;
  const [stage, setStage] = useState(0);
  const anim = useRef({ key: -1, t0: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, a = anim.current;
    if (a.key !== stage) { a.key = stage; a.t0 = t; }
    const k = f.reduce ? 1 : clamp((t - a.t0) / 0.6, 0, 1);
    // the three stage boxes
    const n = 3, gap = wide ? 26 : 8, bw = wide ? (w - 32 - gap * 2) / 3 : (w - 24 - gap * 2) / 3, bh = wide ? 92 : 74;
    for (let i = 0; i < n; i++) {
      const x = (wide ? 16 : 12) + i * (bw + gap), y = 12, on = stage === i;
      box(ctx, x, y, bw, bh, on ? "rgba(31,36,48,0.06)" : "#ffffff", on ? INK : "rgba(31,36,48,0.25)", on ? 2 : 1.2, 10);
      tag(ctx, wide ? T.stages[i] : T.short[i], x + 8, y + 16, on ? INK : MUTED, wide ? 13.5 : 12, "left", 800);
      wrapTag(ctx, wide ? T.what[i] : T.whatShort[i], x + 10, y + 38, bw - 18, on ? INK : MUTED, wide ? 12 : 11, wide ? 16 : 14, 600);
      if (wide) tag(ctx, T.data[i], x + 10, y + bh - 12, on ? C.proxy : MUTED, 11.5, "left", 700);
      if (i < 2 && wide) { const ax = x + bw + 4, ay = y + bh / 2; seg(ctx, ax, ay, ax + gap - 8, ay, MUTED, 1.4); ctx.save(); ctx.fillStyle = MUTED; ctx.beginPath(); ctx.moveTo(ax + gap - 6, ay); ctx.lineTo(ax + gap - 13, ay - 4); ctx.lineTo(ax + gap - 13, ay + 4); ctx.fill(); ctx.restore(); }
      f.add({ id: `s${i}`, x: x + bw / 2, y: y + bh / 2, w: bw, hh: bh, tap: () => setStage(i) });
    }
    if (!wide) tag(ctx, T.data[stage], 12, 12 + bh + 16, C.proxy, 11.5, "left", 700);
    // the toy at this stage
    const py = 12 + bh + (wide ? 34 : 40), ph = h - py - (wide ? 44 : 100);
    const px = wide ? 40 : 12, pw = wide ? w * 0.6 - 40 : w - 24;
    if (stage === 0 || stage === 2) {
      const target = stage === 0 ? PI_REF : PI_STAR;
      const p = target.map((v, i) => lerp(PI_REF[i], v, stage === 0 ? 1 : k));
      bars(ctx, px, py + 18, pw, ph - 18, p, { names: NAMES, vmax: 0.6, ref: stage === 2 ? PI_REF : undefined });
    } else {
      // reward model: one score per answer on a horizontal axis
      const lo = -2.8, hi = 2.6, ax = px + 10, aw = pw - 20, ay = py + ph * 0.5;
      const X = (v: number) => ax + ((v - lo) / (hi - lo)) * aw;
      seg(ctx, ax, ay, ax + aw, ay, "rgba(15,23,42,0.3)", 1.2);
      [-2, -1, 0, 1, 2].forEach((v) => { seg(ctx, X(v), ay - 4, X(v), ay + 4, "rgba(15,23,42,0.3)", 1); tag(ctx, `${v}`, X(v), ay + 16, MUTED, 11, "center", 600); });
      const order = RH.map((v, i) => [v, i]).sort((p1, p2) => p1[0] - p2[0]);
      order.forEach(([v, i], r) => {
        const x = X(v * k), up = r % 2 === 0;
        disc(ctx, x, ay, 7, AC[i], "#ffffff", 1.5);
        seg(ctx, x, ay + (up ? -8 : 8), x, ay + (up ? -24 : 24), rgba(AC[i], 0.5), 1);
        tag(ctx, `${NAMES[i]} ${sgn(v, 1)}`, x, ay + (up ? -34 : 36), AC[i], wide ? 12.5 : 11, "center", 700);
      });
      tag(ctx, T.rmAxis, ax, py + 8, MUTED, 12, "left", 600);
    }
    // readouts
    const rx = wide ? w * 0.62 + 10 : 12, ry = wide ? py + 10 : h - 56;
    const lines3 = stage === 0 ? [`${T.acc} ${pc(dot(PI_REF, CORRECT))}`, T.note[0]] : stage === 1 ? [`${T.top} ${NAMES[2]}`, T.note[1]] : [`${T.acc} ${pc(dot(PI_STAR, CORRECT))}`, T.note[2]];
    if (wide) {
      tag(ctx, lines3[0], rx, ry + 8, INK, 15, "left", 800);
      wrapTag(ctx, lines3[1], rx, ry + 38, w - rx - 18, MUTED, 12.5, 18, 600);
    } else {
      tag(ctx, lines3[0], rx, ry, INK, 13, "left", 800);
      wrapTag(ctx, lines3[1], rx, ry + 20, w - 24, MUTED, 11.5, 15, 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.stage}>
        <span>{T.stage}</span>
        {T.tabs.map((n, i) => <button key={n} type="button" className={stage === i ? "on" : ""} onClick={() => setStage(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02a · Bradley–Terry: only the gap matters                            */
/* ------------------------------------------------------------------ */

export function BtFig() {
  const T = rlhfFig.bt;
  const r = useRef({ a: RH[2], b: RH[1] });   // a: flattering (2), b: worked (1)
  const [label, setLabel] = useState(0);       // which one the labeler chose: 0 flattering, 1 worked
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, R = r.current;
    const lo = -3, hi = 3, ax = wide ? 60 : 24, aw = w - ax * 2, ay = 78;
    const X = (v: number) => ax + ((v - lo) / (hi - lo)) * aw, V = (px: number) => lo + ((px - ax) / aw) * (hi - lo);
    tag(ctx, T.axis, ax, 18, MUTED, 12, "left", 600);
    seg(ctx, ax, ay, ax + aw, ay, "rgba(15,23,42,0.3)", 1.2);
    for (let v = lo; v <= hi; v++) { seg(ctx, X(v), ay - 4, X(v), ay + 4, "rgba(15,23,42,0.3)", 1); tag(ctx, `${v}`, X(v), ay + 16, MUTED, 11, "center", 600); }
    // the gap
    const xa = X(R.a), xb = X(R.b);
    seg(ctx, Math.min(xa, xb), ay - 18, Math.max(xa, xb), ay - 18, INK, 2);
    seg(ctx, xa, ay - 23, xa, ay - 13, INK, 2); seg(ctx, xb, ay - 23, xb, ay - 13, INK, 2);
    const mid = (xa + xb) / 2, d = R.a - R.b;
    tag(ctx, `${T.gap} ${sgn(d)}`, mid, ay - 32, INK, 12.5, "center", 700);
    [[R.a, 2], [R.b, 1]].forEach(([v, i]) => { disc(ctx, X(v), ay, 9, AC[i], "#ffffff", 2); });
    grip(ctx, xa, ay, AC[2], t, f.fresh && !f.reduce);
    tag(ctx, NAMES[2], xa, ay + 32, AC[2], 12.5, "center", 800);
    tag(ctx, NAMES[1], xb, ay + (Math.abs(xa - xb) < 70 ? 48 : 32), AC[1], 12.5, "center", 800);
    if (f.fresh) { const hw = textWidth(ctx, T.hint, 12, 600); tag(ctx, T.hint, clamp(xa, hw / 2 + 8, w - hw / 2 - 8), ay + 66, AC[2], 12, "center", 600); }
    f.add({ id: "a", x: xa, y: ay, r: 18, move: (px) => { r.current = { ...r.current, a: clamp(V(px), lo, hi) }; if (!moved) setMoved(true); } });
    f.add({ id: "b", x: xb, y: ay, r: 18, move: (px) => { r.current = { ...r.current, b: clamp(V(px), lo, hi) }; if (!moved) setMoved(true); } });
    f.add({ id: "both", x: mid, y: ay - 18, w: Math.max(30, Math.abs(xa - xb)), hh: 20, move: (px) => {
      const c = V(px), half = (r.current.a - r.current.b) / 2;
      const cc = clamp(c, lo + Math.abs(half), hi - Math.abs(half));
      r.current = { a: cc + half, b: cc - half };
      if (!moved) setMoved(true);
    } });
    { const sw = textWidth(ctx, T.shift, 11, 600); tag(ctx, T.shift, clamp(mid, sw / 2 + 8, w - sw / 2 - 8), ay - 50, MUTED, 11, "center", 600); }

    // the sigmoid
    const gx = wide ? 60 : 34, gy = ay + 92, gw = wide ? w * 0.56 - 60 : w - 50, gh = wide ? h - gy - 34 : 160;
    const dlo = -4, dhi = 4, GX = (v: number) => gx + ((v - dlo) / (dhi - dlo)) * gw;
    chartFrame(ctx, gx, gy, gw, gh, [0, 0.5, 1], 0, 1, (v) => pc(v));
    const pts = Array.from({ length: 81 }, (_, i) => sigmoid(dlo + (i / 80) * (dhi - dlo)));
    trace(ctx, gx, gy, gw, gh, pts, 0, 1, C.proxy, 2.4);
    seg(ctx, GX(0), gy, GX(0), gy + gh, "rgba(15,23,42,0.15)", 1, [3, 3]);
    tag(ctx, `${T.gapAxis}`, gx + gw, gy + gh + 16, MUTED, 11, "right", 600);
    const p = sigmoid(d), mx = GX(clamp(d, dlo, dhi)), my = traceY(gy, gh, p, 0, 1);
    seg(ctx, mx, gy + gh, mx, my, rgba(C.proxy, 0.5), 1.2, [3, 3]);
    disc(ctx, mx, my, 6, C.proxy, "#ffffff", 1.5);
    tag(ctx, T.curve, gx + 8, gy + 10, C.proxy, 12, "left", 700);
    // readouts
    const loss = -Math.log(label === 0 ? p : 1 - p);
    const rx = wide ? w * 0.6 + 10 : 14, ry = wide ? gy + 6 : gy + gh + 36;
    if (wide) {
      tag(ctx, T.pWin, rx, ry, MUTED, 12.5, "left", 700);
      tag(ctx, pc(p), rx, ry + 32, C.proxy, 30, "left", 800);
      tag(ctx, `${T.chosen} ${NAMES[label === 0 ? 2 : 1]}`, rx, ry + 76, INK, 13, "left", 700);
      tag(ctx, `loss = −log ${label === 0 ? "σ(Δ)" : "σ(−Δ)"} = ${fmt(loss, 3)}`, rx, ry + 102, INK, 13, "left", 700);
      wrapTag(ctx, T.note, rx, ry + 132, w - rx - 16, MUTED, 12, 17, 600);
    } else {
      tag(ctx, `${T.pWin} ${pc(p)}`, rx, ry, C.proxy, 13.5, "left", 800);
      tag(ctx, `${T.chosen} ${NAMES[label === 0 ? 2 : 1]} · loss ${fmt(loss, 3)}`, rx, ry + 24, INK, 12.5, "left", 700);
      wrapTag(ctx, T.note, rx, ry + 48, w - 28, MUTED, 11.5, 15, 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={500}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.chosen}>
        <span>{T.chosen}</span>
        {[2, 1].map((k, i) => <button key={k} type="button" className={label === i ? "on" : ""} onClick={() => setLabel(i)}>{NAMES[k]}</button>)}
      </div>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { r.current = { a: RH[2], b: RH[1] }; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02b · Fit the reward model; drag who won                             */
/* ------------------------------------------------------------------ */

export function FitFig() {
  const T = rlhfFig.fit;
  const [rows, setRows] = useState<Row[]>(ROWS);
  const fitted = useRef<{ key: string; r: number[] }>({ key: "", r: RH });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const key = rows.map((q) => q.wi).join(",");
    if (fitted.current.key !== key) fitted.current = { key, r: fitBT(rows) };
    const r = fitted.current.r, changed = key !== ROWS.map((q) => q.wi).join(",");
    // rows of comparisons
    const lx = wide ? 16 : 10, lw = wide ? w * 0.56 - 16 : w - 20, top = 40, rh = wide ? 34 : 32;
    tag(ctx, T.head, lx, 18, MUTED, 12, "left", 700);
    const nameW = wide ? 86 : 70;
    rows.forEach((q, k) => {
      const y = top + k * rh + rh / 2, n = q.wi + q.wj;
      tag(ctx, NAMES[q.i], lx + nameW - 6, y, AC[q.i], wide ? 12.5 : 11.5, "right", 800);
      tag(ctx, NAMES[q.j], lx + lw - nameW + 6, y, AC[q.j], wide ? 12.5 : 11.5, "left", 800);
      const bx = lx + nameW + 4, bw = lw - nameW * 2 - 8, cw = bw / n;
      for (let c = 0; c < n; c++) {
        const mine = c < q.wi;
        box(ctx, bx + c * cw + 2, y - 10, cw - 4, 20, rgba(mine ? AC[q.i] : AC[q.j], 0.75), null, 1, 4);
      }
      const dx = bx + q.wi * cw;
      seg(ctx, dx, y - 14, dx, y + 14, INK, 2.4, undefined, "round");
      if (k === 0) grip(ctx, dx, y, INK, t, f.fresh && !f.reduce);
      f.add({ id: `r${k}`, x: dx, y, w: Math.max(28, cw), hh: rh - 2, move: (px) => {
        const nv = clamp(Math.round((px - bx) / cw), 0, n);
        if (nv !== rows[k].wi) setRows(rows.map((o, j) => (j === k ? { ...o, wi: nv, wj: n - nv } : o)));
      } });
    });
    const loss = rmLoss(r, rows), below = top + rh * rows.length + 14;
    tag(ctx, `${T.loss} ${fmt(loss, 3)}  (${T.coin} ${fmt(LOSS0, 3)})`, lx, below, INK, wide ? 13 : 12, "left", 700);
    if (f.fresh) tag(ctx, T.hint, lx, below + 22, MUTED, 12, "left", 600);
    // fitted rewards on a vertical axis
    const vx = wide ? w * 0.62 + 30 : 46, vy = wide ? 40 : below + 66, vh = wide ? h - vy - 30 : h - vy - 22;
    const lo = -3.2, hi = 3.2, Y = (v: number) => vy + vh - ((clamp(v, lo, hi) - lo) / (hi - lo)) * vh;
    tag(ctx, T.axis, vx - 30, vy - 14, MUTED, 12, "left", 700);
    seg(ctx, vx, vy, vx, vy + vh, "rgba(15,23,42,0.3)", 1.2);
    [-3, -2, -1, 0, 1, 2, 3].forEach((v) => { seg(ctx, vx - 4, Y(v), vx + 4, Y(v), "rgba(15,23,42,0.3)", 1); tag(ctx, `${v}`, vx - 10, Y(v), MUTED, 11, "right", 600); });
    const order = r.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
    let lastY = -99;
    order.forEach(([v, i]) => {
      if (changed) disc(ctx, vx, Y(RH[i]), 5, null, rgba(AC[i], 0.45), 1.2);
      const y = Y(v);
      disc(ctx, vx, y, 7, AC[i], "#ffffff", 1.5);
      const ly = Math.max(y, lastY + 16);
      lastY = ly;
      seg(ctx, vx + 8, y, vx + 22, ly, rgba(AC[i], 0.5), 1);
      tag(ctx, `${NAMES[i]}  ${Math.abs(v) > 3.2 ? (v > 0 ? "> 3" : "< −3") : sgn(v)}`, vx + 26, ly, AC[i], wide ? 12.5 : 12, "left", 800);
    });
  });
  const changed = rows.some((q, k) => q.wi !== ROWS[k].wi);
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={640}>
      {changed ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => setRows(ROWS)}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03a · Two answers: reward is a line, KL is a bowl, their difference a hill */
/* ------------------------------------------------------------------ */

export function HillFig() {
  const T = rlhfFig.hill;
  const pr = useRef(hillRef);
  const [useKl, setUseKl] = useState(true);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, beta = BETA0;
    const gx = wide ? 56 : 40, gy = 24, gw = wide ? w * 0.6 - 70 : w - 56, gh = wide ? h - 92 : 220;
    const lo = 0, hi = 2.4, X = (p: number) => gx + p * gw, Y = (v: number) => traceY(gy, gh, v, lo, hi);
    chartFrame(ctx, gx, gy, gw, gh, [0, 0.5, 1, 1.5, 2], lo, hi, (v) => v.toFixed(1));
    const n = 120, xs = Array.from({ length: n + 1 }, (_, i) => i / n);
    const er = xs.map((p) => hill(p, beta).er), bk = xs.map((p) => beta * hill(p, beta).kl), jj = xs.map((p) => hill(p, beta, useKl).j);
    trace(ctx, gx, gy, gw, gh, er, lo, hi, C.proxy, 2);
    if (useKl) trace(ctx, gx, gy, gw, gh, bk, lo, hi, C.kl, 2, n, [5, 4]);
    trace(ctx, gx, gy, gw, gh, jj, lo, hi, INK, 3);
    tag(ctx, T.er, X(0.02), Y(er[2]) - 14, C.proxy, 12, "left", 700);
    if (useKl) tag(ctx, T.bk, X(0.04), Y(bk[4]) + 2, C.kl, 12, "left", 700);
    tag(ctx, useKl ? T.j : T.jNo, X(0.45), Y(hill(0.45, beta, useKl).j) + 22, INK, 12.5, "left", 800);
    // reference share and optimum
    const ps = useKl ? hillStar(beta) : 1;
    seg(ctx, X(hillRef), gy, X(hillRef), gy + gh, rgba(MUTED, 0.6), 1, [3, 3]);
    tag(ctx, T.ref, X(hillRef), gy + gh + 14, MUTED, 11, "center", 700);
    seg(ctx, X(ps), gy, X(ps), gy + gh, rgba(INK, 0.5), 1, [2, 3]);
    tag(ctx, T.star, X(ps) - (useKl ? 0 : 4), gy + gh + 30, INK, 11.5, useKl ? "center" : "right", 800);
    tag(ctx, `${T.xAxis}`, gx + gw, gy + gh + 46, MUTED, 11, "right", 600);
    tag(ctx, "0%", gx, gy + gh + 14, MUTED, 11, "center", 600);
    tag(ctx, "100%", gx + gw, gy + gh + 14, MUTED, 11, "center", 600);
    // the handle on the hill
    const p = pr.current, hv = hill(p, beta, useKl), hx = X(p), hy = Y(hv.j);
    seg(ctx, hx, hy, hx, Y(hv.er), rgba(C.kl, 0.6), 1.4);
    disc(ctx, hx, Y(hv.er), 4.5, C.proxy);
    grip(ctx, hx, hy, INK, t, f.fresh && !f.reduce);
    disc(ctx, hx, hy, 6, INK);
    if (f.fresh) { const right = hx + 16 + textWidth(ctx, T.hint, 12, 600) > w - 8; tag(ctx, T.hint, right ? hx - 16 : hx + 16, hy - 26, INK, 12, right ? "right" : "left", 600); }
    f.add({ id: "p", x: hx, y: hy, r: 22, move: (px) => { pr.current = clamp((px - gx) / gw, 0.002, 0.998); if (!moved) setMoved(true); } });
    // readouts with two bars
    const rx = wide ? w * 0.62 + 4 : 14, ry = wide ? 34 : gy + gh + 74;
    const items: [string, number, string][] = [[T.er, hv.er, C.proxy], [T.bk, useKl ? beta * hv.kl : 0, C.kl], [useKl ? T.j : T.jNo, hv.j, INK]];
    if (wide) {
      bars(ctx, rx + 10, ry + 26, 150, 90, [1 - p, p], { names: [NAMES[HILL.a], NAMES[HILL.b]], colors: [AC[HILL.a], AC[HILL.b]], vmax: 1 });
      items.forEach(([s, v, c], i) => tag(ctx, `${s}  ${fmt(v, 2)}`, rx + 180, ry + 34 + i * 30, c, 13, "left", 800));
      wrapTag(ctx, useKl ? T.noteOn : T.noteOff, rx, ry + 186, w - rx - 16, MUTED, 12, 17, 600);
    } else {
      tag(ctx, `${NAMES[HILL.b]} ${pc(p)} · ${NAMES[HILL.a]} ${pc(1 - p)}`, rx, ry, INK, 12.5, "left", 800);
      items.forEach(([s, v, c], i) => tag(ctx, `${s} ${fmt(v, 2)}`, rx + (i % 2) * 160, ry + 24 + Math.floor(i / 2) * 22, c, 12, "left", 800));
      wrapTag(ctx, useKl ? T.noteOn : T.noteOff, rx, ry + 76, w - 28, MUTED, 11.5, 15, 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={460}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.klTerm}>
        <span>{T.klTerm}</span>
        {T.onOff.map((n, i) => <button key={n} type="button" className={useKl === (i === 0) ? "on" : ""} onClick={() => setUseKl(i === 0)}>{n}</button>)}
      </div>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { pr.current = hillRef; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03b · The closed form: tilt π_ref by exp(r̂/β)                        */
/* ------------------------------------------------------------------ */

const toSlider = (b: number) => Math.round((1000 * Math.log(b / BETA_HI)) / Math.log(BETA_LO / BETA_HI));
const fromSlider = (s: number) => BETA_HI * Math.pow(BETA_LO / BETA_HI, s / 1000);

export function TiltFig() {
  const T = rlhfFig.tilt;
  const [sv, setSv] = useState(toSlider(BETA0));
  const beta = sv === toSlider(BETA0) ? BETA0 : fromSlider(sv);
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620;
    const p = tilt(PI_REF, RH, beta);
    const bx = wide ? 24 : 10, bw = wide ? w * 0.62 - 30 : w - 20, by = 48, bh = wide ? h - by - 60 : 200;
    if (wide) tag(ctx, T.head, bx, 18, MUTED, 12, "left", 700); else wrapTag(ctx, T.head, bx, 12, w - 24, MUTED, 11.5, 14, 700);
    const xs = bars(ctx, bx, by, bw, bh, p, { names: NAMES, ref: PI_REF, vmax: 1 });
    // the factor each answer gets
    xs.forEach((x, i) => {
      const ex = RH[i] / beta, fct = Math.exp(ex), s = Math.abs(ex) > 6.9 ? `×e^${ex > 0 ? Math.round(ex) : `−${Math.round(-ex)}`}` : fct >= 10 ? `×${fct.toFixed(fct >= 100 ? 0 : 1)}` : `×${fct.toFixed(2)}`;
      tag(ctx, s, x, by - 12, rgba(AC[i], 0.9), wide ? 12 : 10.5, "center", 700);
    });
    const er = dot(p, RH), k = kl(p, PI_REF);
    const rx = wide ? w * 0.64 + 6 : 12, ry = wide ? 52 : by + bh + 62;
    if (wide) {
      tag(ctx, `β = ${beta >= 10 ? beta.toFixed(0) : beta >= 1 ? beta.toFixed(2) : beta.toFixed(3)}`, rx, ry, INK, 22, "left", 800);
      tag(ctx, `${T.er}  ${fmt(er, 2)}`, rx, ry + 40, C.proxy, 13.5, "left", 800);
      tag(ctx, `${T.kl}  ${fmt(k, 2)}`, rx, ry + 66, C.kl, 13.5, "left", 800);
      tag(ctx, `${NAMES[2]}  ${pc(p[2])}`, rx, ry + 92, AC[2], 13.5, "left", 800);
      wrapTag(ctx, T.note, rx, ry + 124, w - rx - 16, MUTED, 12, 17, 600);
      tag(ctx, T.legend, rx, h - 24, MUTED, 11.5, "left", 600);
    } else {
      tag(ctx, `β = ${beta >= 1 ? beta.toFixed(2) : beta.toFixed(3)} · ${T.er} ${fmt(er, 2)} · KL ${fmt(k, 2)}`, rx, ry, INK, 12.5, "left", 800);
      wrapTag(ctx, T.note, rx, ry + 24, w - 24, MUTED, 11.5, 15, 600);
      tag(ctx, T.legend, rx, h - 16, MUTED, 11, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={410}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>β <b>{beta >= 1 ? beta.toFixed(2) : beta.toFixed(3)}</b> {T.dir}</span>
        <input type="range" min={0} max={1000} step={1} value={sv} onChange={(e) => setSv(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => setSv(toSlider(BETA0))}>β = 1</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · Overoptimisation: proxy keeps rising, the gold score turns      */
/* ------------------------------------------------------------------ */

export function HackFig() {
  const T = rlhfFig.hack;
  const bi = useRef(PATH_B0);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const gx = wide ? 56 : 40, gy = 26, gw = wide ? w * 0.62 - 70 : w - 56, gh = wide ? h - 76 : 220;
    const kmax = 1.9, lo = -0.2, hi = 2.4;
    const X = (k: number) => gx + (k / kmax) * gw, Y = (v: number) => traceY(gy, gh, v, lo, hi);
    chartFrame(ctx, gx, gy, gw, gh, [0, 0.5, 1, 1.5, 2], lo, hi, (v) => v.toFixed(1));
    [0, 0.5, 1, 1.5].forEach((k) => tag(ctx, k.toFixed(1), X(k), gy + gh + 14, MUTED, 11, "center", 600));
    tag(ctx, T.xAxis, gx + gw, gy + gh + 32, MUTED, 11, "right", 600);
    const line = (key: "proxy" | "gold", color: string, lw: number) => {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.beginPath();
      PATH.forEach((q, i) => { const x = X(q.kl), y = Y(q[key]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke(); ctx.restore();
    };
    line("proxy", C.proxy, 2.6);
    line("gold", C.gold, 2.6);
    const near = (k: number) => PATH.reduce((b, q) => (Math.abs(q.kl - k) < Math.abs(b.kl - k) ? q : b), PATH[0]);
    const lp = near(1.1), lg = near(1.45);
    tag(ctx, T.proxy, X(lp.kl), Y(lp.proxy) - 18, C.proxy, 12.5, "right", 800);
    tag(ctx, T.gold, X(lg.kl), Y(lg.gold) + 20, C.gold, 12.5, "center", 800);
    // the peak of the gold score
    disc(ctx, X(GOLD_PEAK.kl), Y(GOLD_PEAK.gold), 5, null, C.gold, 1.6);
    tag(ctx, T.peak, X(GOLD_PEAK.kl), Y(GOLD_PEAK.gold) - 16, C.gold, 11.5, "center", 700);
    // current β
    const q = PATH[bi.current], x = X(q.kl);
    seg(ctx, x, gy, x, gy + gh, rgba(INK, 0.35), 1.2, [4, 4]);
    disc(ctx, x, Y(q.gold), 5, C.gold);
    grip(ctx, x, Y(q.proxy), C.proxy, t, f.fresh && !f.reduce);
    disc(ctx, x, Y(q.proxy), 6, C.proxy);
    if (f.fresh) tag(ctx, T.hint, x + 16, Y(q.proxy) + 28, C.proxy, 12, "left", 600);
    f.add({ id: "k", x, y: Y(q.proxy), w: 40, hh: gh, move: (px) => {
      const k = clamp(((px - gx) / gw) * kmax, 0, kmax);
      let best = 0; PATH.forEach((pp, i) => { if (Math.abs(pp.kl - k) < Math.abs(PATH[best].kl - k)) best = i; });
      bi.current = best; if (!moved) setMoved(true);
    } });
    // readouts and the policy at this β
    const rx = wide ? w * 0.64 : 12, ry = wide ? 30 : gy + gh + 54;
    const bt = q.beta >= 10 ? q.beta.toFixed(0) : q.beta >= 1 ? q.beta.toFixed(2) : q.beta.toFixed(3);
    if (wide) {
      tag(ctx, `β = ${bt} · KL ${fmt(q.kl, 2)}`, rx, ry, INK, 14, "left", 800);
      tag(ctx, `${T.proxy} ${fmt(q.proxy, 2)}`, rx, ry + 28, C.proxy, 13, "left", 800);
      tag(ctx, `${T.gold} ${fmt(q.gold, 2)}`, rx, ry + 52, C.gold, 13, "left", 800);
      tag(ctx, `${T.len} ${q.len.toFixed(1)}`, rx, ry + 76, MUTED, 12.5, "left", 700);
      bars(ctx, rx + 4, ry + 112, w - rx - 20, h - ry - 168, q.pi, { names: NAMES, vmax: 1, ref: PI_REF, nameSize: 11 });
    } else {
      tag(ctx, `β = ${bt} · KL ${fmt(q.kl, 2)} · ${T.len} ${q.len.toFixed(1)}`, rx, ry, INK, 12.5, "left", 800);
      tag(ctx, `${T.proxy} ${fmt(q.proxy, 2)}`, rx, ry + 22, C.proxy, 12.5, "left", 800);
      tag(ctx, `${T.gold} ${fmt(q.gold, 2)}`, rx + 160, ry + 22, C.gold, 12.5, "left", 800);
      bars(ctx, rx, ry + 60, w - 24, h - ry - 120, q.pi, { names: NAMES, vmax: 1, ref: PI_REF });
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={540}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { bi.current = PATH_B0; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}
