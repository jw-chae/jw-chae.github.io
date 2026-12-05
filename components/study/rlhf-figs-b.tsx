"use client";

/** RLHF essay figures for 05 (policy gradient on sampled answers, an ideal critic on the token tree, PPO's clip)
 *  and 06 (DPO's implicit reward, DPO trained on the labelers' pairs). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, rgba, seg, tag, text, textWidth, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { rlhfFig } from "./rlhf-essay-copy";
import {
  BETA0, DPO_RUN, DPO_STEPS, EPS, LOSS0, N, PG_RUNS, PG_STEPS, PI_REF, PI_STAR, RH, RM_LOSS, ROWS,
  dpoLoss, implicitR, maxGap, nComparisons, ppoObj, ppoSlope, prefixValues, setShare,
} from "./rlhf-essay-math";
import { AC, C, bars, box, chartFrame, clockStep, newClock, sgn, trace, traceY, wrapTag } from "./rlhf-figkit";

const NAMES = rlhfFig.names;
const pc = (v: number) => `${Math.round(v * 100)}%`;

/* ------------------------------------------------------------------ */
/* 05a · Sample, score, nudge: policy gradient on the toy               */
/* ------------------------------------------------------------------ */

export function PgFig() {
  const T = rlhfFig.pg;
  const [mode, setMode] = useState(2);
  const [k, setK] = useState(0);
  const [running, setRunning] = useState(false);
  const clock = useRef(newClock());
  const target = useRef(0);
  const { ref, props } = useFig((ctx, w, h, t) => {
    const wide = w >= 620, run = PG_RUNS[mode];
    const c = clock.current;
    const { s, ended } = clockStep(c, t, 90, target.current, k);
    const cur = Math.floor(s);
    if (ended) { setRunning(false); setK(target.current); }
    else if (c.on && cur !== k) setK(cur);
    const st = run[cur], last = cur > 0 ? run[cur - 1] : null;
    // bars
    const bx = wide ? 20 : 10, bw = wide ? w * 0.5 - 24 : w - 20, by = 74, bh = wide ? h - by - 56 : 170;
    tag(ctx, `${T.step} ${cur} / ${PG_STEPS}`, bx, 18, INK, 13, "left", 800);
    if (last) {
      const A = last.R - last.b;
      tag(ctx, `${T.drew} ${NAMES[last.y]} · R ${sgn(last.R)} · b ${sgn(last.b)} · A ${sgn(A)}`, bx, 42, AC[last.y], wide ? 12.5 : 11.5, "left", 700);
    } else tag(ctx, T.first, bx, 42, MUTED, 12, "left", 600);
    const xs = bars(ctx, bx, by, bw, bh, st.pi, { names: NAMES, ghost: PI_STAR, ref: PI_REF, vmax: 1, hi: last ? last.y : undefined });
    if (last) {
      const A = last.R - last.b, x = xs[last.y], up = A >= 0, y0 = Math.max(by + 44, by + bh - st.pi[last.y] * bh - 26);
      const len = Math.min(34, 8 + Math.abs(A) * 6);
      seg(ctx, x + 18, y0, x + 18, y0 + (up ? -len : len), up ? C.good : C.bad, 2.4);
      ctx.save(); ctx.fillStyle = up ? C.good : C.bad; ctx.beginPath();
      const ty = y0 + (up ? -len - 6 : len + 6);
      ctx.moveTo(x + 18, ty); ctx.lineTo(x + 13, ty + (up ? 8 : -8)); ctx.lineTo(x + 23, ty + (up ? 8 : -8)); ctx.fill(); ctx.restore();
    }
    // trace of the flattering answer's share
    const gx = wide ? w * 0.55 + 30 : 40, gy = wide ? 40 : by + bh + 66, gw = wide ? w - gx - 20 : w - 56, gh = wide ? h - 160 : 120;
    chartFrame(ctx, gx, gy, gw, gh, [0, 0.5, 1], 0, 1, (v) => pc(v));
    seg(ctx, gx, traceY(gy, gh, PI_STAR[2], 0, 1), gx + gw, traceY(gy, gh, PI_STAR[2], 0, 1), INK, 1.4, [5, 4]);
    tag(ctx, `π* ${pc(PI_STAR[2])}`, gx + gw - 4, traceY(gy, gh, PI_STAR[2], 0, 1) - 12, INK, 11.5, "right", 700);
    trace(ctx, gx, gy, gw, gh, run.map((q) => q.pi[2]), 0, 1, AC[2], 2.2, cur);
    tag(ctx, T.traceHead, gx, gy - 14, AC[2], 12, "left", 700);
    tag(ctx, `${T.stepAxis}`, gx + gw, gy + gh + 14, MUTED, 11, "right", 600);
    const gap = maxGap(st.pi, PI_STAR);
    const ry = gy + gh + (wide ? 38 : 34);
    tag(ctx, `${T.gap} ${fmt(gap * 100, 1)}%p`, gx - (wide ? 0 : 28), ry, INK, 12.5, "left", 700);
    if (wide) wrapTag(ctx, T.notes[mode], gx, ry + 24, gw, MUTED, 12, 17, 600);
    else wrapTag(ctx, T.notes[mode], 12, ry + 22, w - 24, MUTED, 11.5, 15, 600);
  });
  const go = (n: number) => {
    const c = clock.current, to = Math.min(PG_STEPS, k + n);
    if (n === 1) { setK(to); return; }
    target.current = to; c.from = k; c.want = true; c.on = false; setRunning(true);
  };
  const stop = () => { clock.current.want = false; clock.current.on = false; setRunning(false); };
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={540}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.base}>
        <span>{T.base}</span>
        {T.modes.map((n, i) => <button key={n} type="button" className={mode === i ? "on" : ""} onClick={() => { stop(); setMode(i); setK(0); }}>{n}</button>)}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" disabled={running || k >= PG_STEPS} onClick={() => go(1)}>{T.one}</button>
        <button type="button" disabled={running || k >= PG_STEPS} onClick={() => go(100)}>{T.hundred}</button>
        <button type="button" onClick={() => { stop(); setK(0); }}>{T.again}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · The critic: one reward at the end, spread over the tokens      */
/* ------------------------------------------------------------------ */

const CRITIC_CHOICES = [1, 3, 2, 0];

export function CriticFig() {
  const T = rlhfFig.critic;
  const [ci, setCi] = useState(0);
  const y = CRITIC_CHOICES[ci], toks = rlhfFig.tokens[y], L = toks.length;
  const [pos, setPos] = useState(L);
  const tt = Math.min(pos, L);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const V = prefixValues(rlhfFig.tokens, PI_REF, RH, y);
    // the sentence so far
    const sx = 14, sw = w - 28, sy = 16, size = wide ? 14 : 12.5;
    let cx = sx, cy = sy + 12;
    toks.forEach((tk, i) => {
      const tw = textWidth(ctx, tk, size, 700) + 12;
      if (cx + tw > sx + sw) { cx = sx; cy += size + 14; }
      const done = i < tt, now = i === tt - 1;
      box(ctx, cx, cy - (size + 8) / 2, tw, size + 8, now ? rgba(AC[y], 0.18) : done ? rgba(AC[y], 0.07) : "#ffffff", done ? rgba(AC[y], now ? 1 : 0.5) : "rgba(15,23,42,0.15)", now ? 1.8 : 1, 6);
      text(ctx, tk, cx + tw / 2, cy + 0.5, done ? INK : "rgba(107,114,128,0.55)", size, "center", 700);
      cx += tw + 6;
    });
    // value along the tokens
    const gx = wide ? 70 : 44, gy = cy + 40, gw = wide ? w * 0.62 - 80 : w - 60, gh = wide ? h - gy - 44 : 150;
    const lo = -2.6, hi = 2.6, X = (i: number) => gx + (i / L) * gw, Y = (v: number) => traceY(gy, gh, v, lo, hi);
    chartFrame(ctx, gx, gy, gw, gh, [-2, -1, 0, 1, 2], lo, hi, (v) => `${v}`);
    tag(ctx, T.vHead, gx, gy - 14, INK, 12, "left", 700);
    ctx.save(); ctx.strokeStyle = rgba(AC[y], 0.25); ctx.lineWidth = 2; ctx.beginPath();
    V.forEach((v, i) => { if (i === 0) ctx.moveTo(X(i), Y(v)); else { ctx.lineTo(X(i), Y(V[i - 1])); ctx.lineTo(X(i), Y(v)); } }); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.strokeStyle = AC[y]; ctx.lineWidth = 2.6; ctx.beginPath();
    for (let i = 0; i <= tt; i++) { if (i === 0) ctx.moveTo(X(i), Y(V[i])); else { ctx.lineTo(X(i), Y(V[i - 1])); ctx.lineTo(X(i), Y(V[i])); } } ctx.stroke(); ctx.restore();
    // per-token advantage bars along the bottom
    for (let i = 1; i <= tt; i++) {
      const d = V[i] - V[i - 1];
      if (Math.abs(d) < 0.005) continue;
      const x = (X(i - 1) + X(i)) / 2, y0 = Y(0), y1 = Y(d);
      ctx.save(); ctx.fillStyle = rgba(d > 0 ? C.good : C.bad, 0.35); ctx.fillRect(x - Math.max(3, gw / L / 3), Math.min(y0, y1), Math.max(6, (2 * gw) / L / 3), Math.abs(y1 - y0)); ctx.restore();
      tag(ctx, sgn(d), x, d > 0 ? y1 - 10 : y1 + 10, d > 0 ? C.good : C.bad, 11.5, "center", 800);
    }
    disc(ctx, X(tt), Y(V[tt]), 6, AC[y], "#ffffff", 1.5);
    grip(ctx, X(tt), Y(V[tt]), AC[y], t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, gx + gw - 4, gy + gh - 14, AC[y], 12, "right", 600);
    f.add({ id: "t", x: X(tt), y: Y(V[tt]), w: 44, hh: gh, move: (px) => { const nt = clamp(Math.round(((px - gx) / gw) * L), 0, L); if (nt !== pos) setPos(nt); } });
    tag(ctx, T.xAxis, gx + gw, gy + gh + 14, MUTED, 11, "right", 600);
    // readouts
    const rx = wide ? w * 0.64 + 6 : 14, ry = wide ? gy + 4 : gy + gh + 40;
    const items = [
      `${T.v0} ${sgn(V[0])}`,
      `${T.vNow} ${sgn(V[tt])}`,
      `${T.reward} ${sgn(RH[y])}`,
    ];
    if (wide) {
      items.forEach((s, i) => tag(ctx, s, rx, ry + i * 26, i === 2 ? C.proxy : INK, 13, "left", 800));
      wrapTag(ctx, T.notes[ci], rx, ry + 90, w - rx - 14, MUTED, 12, 17, 600);
    } else {
      tag(ctx, `${items[1]} · ${items[2]}`, rx, ry, INK, 12.5, "left", 800);
      wrapTag(ctx, T.notes[ci], rx, ry + 22, w - 28, MUTED, 11.5, 15, 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={400}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pick}>
        <span>{T.pick}</span>
        {CRITIC_CHOICES.map((k2, i) => <button key={k2} type="button" className={ci === i ? "on" : ""} onClick={() => { setCi(i); setPos(rlhfFig.tokens[k2].length); }}>{NAMES[k2]}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.written} <b>{tt} / {L}</b></span>
        <input type="range" min={0} max={L} step={1} value={tt} onChange={(e) => setPos(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05c · PPO's clip: past 1 ± ε the objective goes flat                 */
/* ------------------------------------------------------------------ */

export function ClipFig() {
  const T = rlhfFig.clip;
  const rho = useRef(1.35);
  const [sign, setSign] = useState(0);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, A = sign === 0 ? 1 : -1;
    const gx = wide ? 60 : 42, gy = 26, gw = wide ? w * 0.6 - 74 : w - 58, gh = wide ? h - 80 : 200;
    const xlo = 0, xhi = 2, lo = -2, hi = 2;
    const X = (r: number) => gx + ((r - xlo) / (xhi - xlo)) * gw, Y = (v: number) => traceY(gy, gh, v, lo, hi), R = (px: number) => xlo + ((px - gx) / gw) * (xhi - xlo);
    // flat region
    const fx0 = A > 0 ? X(1 + EPS) : X(xlo), fx1 = A > 0 ? X(xhi) : X(1 - EPS);
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(fx0, gy, fx1 - fx0, gh); ctx.restore();
    tag(ctx, T.flat, (fx0 + fx1) / 2, gy + 14, MUTED, 11.5, "center", 700);
    chartFrame(ctx, gx, gy, gw, gh, [-2, -1, 0, 1, 2], lo, hi, (v) => `${v}`);
    [0.5, 1 - EPS, 1, 1 + EPS, 1.5].forEach((r) => tag(ctx, r.toFixed(r === 1 ? 0 : 1), X(r), gy + gh + 14, r === 1 ? INK : MUTED, 11, "center", 600));
    tag(ctx, T.xAxis, gx + gw, gy + gh + 32, MUTED, 11, "right", 600);
    const n = 160, xs = Array.from({ length: n + 1 }, (_, i) => xlo + ((xhi - xlo) * i) / n);
    trace(ctx, gx, gy, gw, gh, xs.map((r) => r * A), lo, hi, rgba(INK, 0.4), 1.6, n, [5, 4]);
    trace(ctx, gx, gy, gw, gh, xs.map((r) => ppoObj(r, A)), lo, hi, C.proxy, 3);
    tag(ctx, T.raw, X(1.85), Y(1.85 * A) + (A > 0 ? -14 : 14), MUTED, 11.5, "right", 700);
    tag(ctx, T.clipped, X(0.3), Y(ppoObj(0.3, A)) + (A > 0 ? -22 : 22), C.proxy, 12, "left", 800);
    const r = rho.current, v = ppoObj(r, A), sl = ppoSlope(r, A);
    const hx = X(r), hy = Y(v);
    grip(ctx, hx, hy, C.proxy, t, f.fresh && !f.reduce);
    disc(ctx, hx, hy, 6, C.proxy);
    if (f.fresh && wide) tag(ctx, T.hint, hx + 16, hy + (A > 0 ? 24 : -24), C.proxy, 12, "left", 600);
    if (f.fresh && !wide) tag(ctx, T.hint, gx + gw - 4, A > 0 ? gy + gh - 14 : gy + 14, C.proxy, 12, "right", 600);
    f.add({ id: "rho", x: hx, y: hy, w: 44, hh: gh, move: (px) => { rho.current = clamp(R(px), 0.3, 1.95); if (!moved) setMoved(true); } });
    // the toy: the flattering answer's probability now vs when it was sampled
    const pOld = PI_REF[2], pNow = clamp(r * pOld, 0, 1);
    const rx = wide ? w * 0.62 + 6 : 12, ry = wide ? 34 : gy + gh + 56;
    if (wide) {
      tag(ctx, `ρ = π / π_old = ${fmt(r, 2)}`, rx, ry, INK, 15, "left", 800);
      tag(ctx, `${T.obj} ${fmt(v, 2)}`, rx, ry + 30, C.proxy, 13, "left", 800);
      tag(ctx, sl === 0 ? T.stop : `${T.slope} ${sgn(sl, 0)}`, rx, ry + 54, sl === 0 ? C.bad : INK, 13, "left", 800);
      bars(ctx, rx + 10, ry + 96, 160, 100, [pOld, pNow], { names: [T.old, T.now], colors: [AC[2], AC[2]], dim: [0.45, 1], vmax: 0.5 });
      wrapTag(ctx, A > 0 ? T.notePos : T.noteNeg, rx, ry + 238, w - rx - 14, MUTED, 12, 17, 600);
    } else {
      tag(ctx, `ρ ${fmt(r, 2)} · ${T.obj} ${fmt(v, 2)} · ${sl === 0 ? T.stop : `${T.slope} ${sgn(sl, 0)}`}`, rx, ry, INK, 12.5, "left", 800);
      tag(ctx, `${NAMES[2]}: ${T.old} ${pc(pOld)}, ${T.now} ${pc(pNow)}`, rx, ry + 22, AC[2], 12, "left", 700);
      wrapTag(ctx, A > 0 ? T.notePos : T.noteNeg, rx, ry + 46, w - 24, MUTED, 11.5, 15, 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={400}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.adv}>
        <span>{T.adv}</span>
        {T.signs.map((n, i) => <button key={n} type="button" className={sign === i ? "on" : ""} onClick={() => setSign(i)}>{n}</button>)}
      </div>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { rho.current = 1.35; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06a · The policy is a reward model: β log π/π_ref                    */
/* ------------------------------------------------------------------ */

export function ImplicitFig() {
  const T = rlhfFig.implicit;
  const pr = useRef<number[]>([...PI_REF]);
  const [, setTick] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, p = pr.current;
    const bx = wide ? 20 : 10, bw = wide ? w * 0.5 - 24 : w - 20, by = 40, bh = wide ? h - by - 70 : 170;
    tag(ctx, T.barsHead, bx, 16, MUTED, 12, "left", 700);
    const xs = bars(ctx, bx, by, bw, bh, p, { names: NAMES, ref: PI_REF, vmax: 0.8, noValues: true });
    xs.forEach((x, i) => {
      const yTop = by + bh - (clamp(p[i], 0, 0.8) / 0.8) * bh;
      seg(ctx, x - 14, yTop, x + 14, yTop, AC[i], 3, undefined, "round");
      tag(ctx, pc(p[i]), x, yTop - (i === 2 && f.fresh ? 30 : 16), AC[i], wide ? 12.5 : 11.5, "center", 700);
      if (i === 2) grip(ctx, x, yTop, AC[i], t, f.fresh && !f.reduce);
      f.add({ id: `p${i}`, x, y: yTop, w: bw / N, hh: 34, move: (_px, py) => { pr.current = setShare(pr.current, i, ((by + bh - py) / bh) * 0.8); setTick((v) => v + 1); } });
    });
    if (f.fresh) tag(ctx, T.hint, xs[2], by + bh - (p[2] / 0.8) * bh - 50, AC[2], 12, "center", 600);
    // implicit rewards vs the reward model's scores
    const u = implicitR(p, BETA0), shift = (u.reduce((s, v, i) => s + v - RH[i], 0)) / N;
    const loss = dpoLoss(p, BETA0);
    if (wide) {
      const vx = w * 0.58 + 30, vy = 40, vh = h - vy - 70, lo = -3.8, hi = 2.6;
      const Y = (v: number) => traceY(vy, vh, v, lo, hi);
      tag(ctx, T.axis, vx - 30, 16, MUTED, 12, "left", 700);
      seg(ctx, vx, vy, vx, vy + vh, "rgba(15,23,42,0.3)", 1.2);
      [-3, -2, -1, 0, 1, 2].forEach((v) => { seg(ctx, vx - 4, Y(v), vx + 4, Y(v), "rgba(15,23,42,0.3)", 1); tag(ctx, `${v}`, vx - 10, Y(v), MUTED, 11, "right", 600); });
      const order = u.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
      let lastY = -99;
      order.forEach(([v, i]) => {
        disc(ctx, vx + 40, Y(RH[i] + shift), 6, null, rgba(AC[i], 0.6), 1.4);
        disc(ctx, vx, Y(v), 7, AC[i], "#ffffff", 1.5);
        const ly = Math.max(Y(v), lastY + 16); lastY = ly;
        seg(ctx, vx + 8, Y(v), vx + 20, ly, rgba(AC[i], 0.4), 1);
        tag(ctx, `${NAMES[i]} ${sgn(v)}`, vx + 56, ly, AC[i], 12, "left", 800);
      });
      tag(ctx, T.rings, vx + 40, vy + vh + 16, MUTED, 11, "center", 600);
      tag(ctx, `${T.loss} ${fmt(loss, 3)}`, w - 16, h - 44, INK, 14, "right", 800);
      tag(ctx, `${T.min} ${fmt(RM_LOSS, 3)} · ${T.coin} ${fmt(LOSS0, 3)}`, w - 16, h - 20, MUTED, 12, "right", 600);
    } else {
      const ay = by + bh + 80, ax = 24, aw = w - 48, lo = -3.8, hi = 2.6, X = (v: number) => ax + ((v - lo) / (hi - lo)) * aw;
      tag(ctx, T.axis, ax, ay - 46, MUTED, 11.5, "left", 700);
      seg(ctx, ax, ay, ax + aw, ay, "rgba(15,23,42,0.3)", 1.2);
      [-3, -2, -1, 0, 1, 2].forEach((v) => { seg(ctx, X(v), ay - 4, X(v), ay + 4, "rgba(15,23,42,0.3)", 1); tag(ctx, `${v}`, X(v), ay + 14, MUTED, 10.5, "center", 600); });
      const order = u.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
      let upEnd = -1e9, downEnd = -1e9;   // right edge of the last label above and below the axis
      const piled = Math.max(...u) - Math.min(...u) < 0.05;
      order.forEach(([v, i]) => {
        disc(ctx, X(RH[i] + shift), ay + 26, 5, null, rgba(AC[i], 0.6), 1.3);
        disc(ctx, X(v), ay, 6.5, AC[i], "#ffffff", 1.5);
        if (piled) return;
        const lw = textWidth(ctx, NAMES[i], 11, 800), x = X(v), left = x - lw / 2;
        // the row with more room; a label that would overlap in both rows is left out (the dot keeps its colour)
        const up = left - upEnd >= left - downEnd;
        if ((up ? left - upEnd : left - downEnd) < 0) return;
        tag(ctx, NAMES[i], x, up ? ay - 18 : ay + 44, AC[i], 11, "center", 800);
        if (up) upEnd = x + lw / 2 + 4; else downEnd = x + lw / 2 + 4;
      });
      if (piled) tag(ctx, T.allZero, X(0), ay - 18, MUTED, 11, "center", 700);
      tag(ctx, `${T.loss} ${fmt(loss, 3)}`, 12, ay + 76, INK, 13, "left", 800);
      tag(ctx, `${T.min} ${fmt(RM_LOSS, 3)} · ${T.coin} ${fmt(LOSS0, 3)}`, 12, ay + 98, MUTED, 11.5, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={410}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { pr.current = [...PI_STAR]; setTick((v) => v + 1); }}>{T.toStar}</button>
        <button type="button" onClick={() => { pr.current = [...PI_REF]; setTick((v) => v + 1); }}>{T.toRef}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06b · DPO trained on the pairs                                      */
/* ------------------------------------------------------------------ */

export function DpoFig() {
  const T = rlhfFig.dpo;
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(newClock());
  const { ref, props } = useFig((ctx, w, h, t) => {
    const wide = w >= 620, c = clock.current;
    const { s, ended } = clockStep(c, t, 40, DPO_STEPS, k);
    const cur = Math.floor(s);
    if (ended) { setPlaying(false); setK(DPO_STEPS); } else if (c.on && cur !== k) setK(cur);
    const st = DPO_RUN[cur];
    const bx = wide ? 20 : 10, bw = wide ? w * 0.55 - 24 : w - 20, by = 50, bh = wide ? h - by - 60 : 170;
    tag(ctx, `${T.step} ${cur} / ${DPO_STEPS}`, bx, 18, INK, 13, "left", 800);
    bars(ctx, bx, by, bw, bh, st.pi, { names: NAMES, ghost: PI_STAR, ref: PI_REF, vmax: 0.8 });
    const gx = wide ? w * 0.6 + 34 : 44, gy = wide ? 44 : by + bh + 70, gw = wide ? w - gx - 20 : w - 60, gh = wide ? 150 : 110;
    chartFrame(ctx, gx, gy, gw, gh, [0.5, 0.6, 0.7], 0.48, 0.72, (v) => v.toFixed(1));
    tag(ctx, T.lossHead, gx, gy - 14, INK, 12, "left", 700);
    seg(ctx, gx, traceY(gy, gh, RM_LOSS, 0.48, 0.72), gx + gw, traceY(gy, gh, RM_LOSS, 0.48, 0.72), C.proxy, 1.2, [4, 4]);
    tag(ctx, `${T.rmLine} ${fmt(RM_LOSS, 3)}`, gx + gw, traceY(gy, gh, RM_LOSS, 0.48, 0.72) + 13, C.proxy, 11, "right", 700);
    trace(ctx, gx, gy, gw, gh, DPO_RUN.map((q) => q.loss), 0.48, 0.72, INK, 2.4, cur);
    disc(ctx, gx + (gw * cur) / DPO_STEPS, traceY(gy, gh, st.loss, 0.48, 0.72), 5, INK);
    const ry = gy + gh + 30, rx = wide ? gx : 12;
    tag(ctx, `loss ${fmt(st.loss, 3)} · ${T.right} ${st.right} / ${nComparisons(ROWS)}`, rx, ry, INK, wide ? 13 : 12.5, "left", 800);
    tag(ctx, `${T.gap} ${fmt(maxGap(st.pi, PI_STAR) * 100, 2)}%p`, rx, ry + 24, MUTED, 12, "left", 700);
    wrapTag(ctx, T.note, rx, ry + 50, wide ? gw : w - 24, MUTED, wide ? 12 : 11.5, wide ? 17 : 15, 600);
  });
  const play = () => {
    const c = clock.current;
    if (playing) { c.want = false; c.on = false; setPlaying(false); return; }
    c.from = k >= DPO_STEPS ? 0 : k; c.want = true; c.on = false;
    if (k >= DPO_STEPS) setK(0);
    setPlaying(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={540}>
      <div className="ad-ctl ad-seg"><button type="button" className={playing ? "on" : ""} onClick={play}>{playing ? T.pause : T.play}</button></div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.step} <b>{k}</b></span>
        <input type="range" min={0} max={DPO_STEPS} step={1} value={k} onChange={(e) => { clock.current.want = false; clock.current.on = false; setPlaying(false); setK(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

