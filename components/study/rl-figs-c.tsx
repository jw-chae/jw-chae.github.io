"use client";

/** RL essay figures for 06 (three methods side by side, GAE's λ) and 07 (a step along one gradient, PPO's clip, runs with and without clip). */

import { useMemo, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { INK, MUTED, clamp, fmt, grip, rgba, seg, tag } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { rlFig } from "./rl-essay-copy";
import * as M from "./rl-essay-math";
import { C, chart, drawFloor, gridIn, plot, policyArrows, robot, useRlFig, wrapTag, type Chart } from "./rl-figkit";

function dot(ctx: Ctx, x: number, y: number, r: number, color: string, stroke?: string) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
  ctx.restore();
}
function hline(ctx: Ctx, Ch: Chart, v: number, color: string, label?: string, right = true) {
  seg(ctx, Ch.x, Ch.Y(v), Ch.x + Ch.w, Ch.Y(v), color, 1.2, [5, 4]);
  if (label) tag(ctx, label, right ? Ch.x + Ch.w - 4 : Ch.x + 4, Ch.Y(v) - 10, color, 11.5, right ? "right" : "left", 700);
}

/* ------------------------------------------------------------------ */
/* 06b · REINFORCE, + baseline, actor–critic over ten seeds              */
/* ------------------------------------------------------------------ */

const MCOL = [C.agent, C.base, C.good];

export function CurvesFig() {
  const T = rlFig.curves;
  const [m, setM] = useState(0);
  const { ref: wrap, inView } = useInView<HTMLDivElement>(0.01);
  const { ref, props } = useRlFig((ctx, w, h) => {
    if (!inView) return;   // 30 training runs: computed when the figure first comes into view
    const runs = M.PG_RUNS()[m], wide = w >= 620, col = MCOL[m];
    const cx = wide ? 56 : 44, cw = wide ? w * 0.64 - cx : w - cx - 14;
    const cy = 48, ch = wide ? h - cy - 56 : 250;
    tag(ctx, T.head, cx - 36, 18, INK, 12.5, "left", 700);
    const Ch = chart(ctx, cx, cy, cw, ch, [0, M.PG_EPISODES], [-0.1, 0.4], { yTicks: [0, 0.2, 0.4], xTicks: [0, 300, 500, 1000], xLabel: T.episode });
    hline(ctx, Ch, 0.362, rgba(C.good, 0.7), T.vstar);
    const xs = runs[0].map((_, j) => j * M.PG_EVERY);
    runs.forEach((c) => plot(ctx, Ch, xs, c, rgba(col, 0.55), 1.5));
    let dipsN = 0;
    runs.forEach((c) => c.forEach((v, j) => {
      if (j > 0 && c[j - 1] - v > 0.05) { dipsN++; const x = Ch.X(xs[j]); seg(ctx, x, Ch.Y(v) + 5, x, Ch.Y(v) + 15, C.bad, 2, undefined, "round"); }
    }));
    const fin = runs.map((c) => c[c.length - 1]), at300 = runs.map((c) => c[30]);
    const px = wide ? w * 0.64 + 28 : 14, pw = wide ? w - px - 16 : w - 28;
    let y = wide ? 60 : cy + ch + 50;
    tag(ctx, T.methods[m], px, y, col, wide ? 17 : 15, "left", 800);
    y += wide ? 40 : 32;
    const row = (label: string, value: string, c: string) => {
      y = wrapTag(ctx, label, px, y, pw, MUTED, 12, 17, 600);
      tag(ctx, value, px, y + 10, c, wide ? 20 : 17, "left", 800);
      y += wide ? 44 : 38;
    };
    row(T.dips, String(dipsN), dipsN > 5 ? C.bad : INK);
    row(T.finals, `${fmt(Math.min(...fin), 3)} ~ ${fmt(Math.max(...fin), 3)}`, Math.min(...fin) < 0.3 ? C.bad : INK);
    row(T.slowest, fmt(Math.min(...at300), 3), INK);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={560} wrapRef={wrap}>
      <div className="ad-ctl ad-seg" role="group" aria-label="method">
        {rlFig.curves.methods.map((n, i) => <button key={n} type="button" className={m === i ? "on" : ""} onClick={() => setM(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06c · GAE: λ trades the critic's bias for the return's noise         */
/* ------------------------------------------------------------------ */

const GX: [number, number] = [-0.5, 0.7];
const jit = (i: number) => { const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x); };

export function GaeFig() {
  const T = rlFig.gae;
  const [lam, setLam] = useState(0);
  const xs = useMemo(() => M.lambdaReturns(lam), [lam]);
  const curve = useMemo(() => M.LAMBDAS.map((l) => M.gaeStats(l)), []);
  const { ref, props } = useRlFig((ctx, w, h) => {
    const wide = w >= 620, q = M.GAE().q, st = M.gaeStats(lam);
    // the dots
    const cx = wide ? 24 : 14, cw = wide ? w * 0.6 - cx : w - 28, top = 52, bh = wide ? h - top - 120 : 220;
    const X = (v: number) => cx + ((clamp(v, GX[0], GX[1]) - GX[0]) / (GX[1] - GX[0])) * cw;
    tag(ctx, T.head, cx, 20, INK, wide ? 12.5 : 12, "left", 700);
    ctx.fillStyle = "rgba(15,23,42,0.025)"; ctx.fillRect(cx, top, cw, bh);
    xs.forEach((v, i) => { ctx.fillStyle = rgba(C.agent, 0.3); ctx.fillRect(X(v) - 1.5, top + 6 + jit(i) * (bh - 12) - 1.5, 3, 3); });
    seg(ctx, cx, top + bh, cx + cw, top + bh, "rgba(15,23,42,0.3)", 1);
    [-0.4, 0, 0.4].forEach((v) => { seg(ctx, X(v), top + bh, X(v), top + bh + 4, "rgba(15,23,42,0.3)", 1); tag(ctx, fmt(v, 1), X(v), top + bh + 14, MUTED, 11, "center", 600); });
    // mean ± sd
    const my = top + bh + 38;
    ctx.fillStyle = rgba(C.agent, 0.18); ctx.fillRect(X(st.mean - st.sd), my - 7, X(st.mean + st.sd) - X(st.mean - st.sd), 14);
    seg(ctx, X(st.mean), my - 10, X(st.mean), my + 10, C.agent, 3, undefined, "round");
    tag(ctx, `${T.mean} ${fmt(st.mean, 3)} ± ${fmt(st.sd, 3)}`, cx, my + 22, C.agent, 12, "left", 800);
    seg(ctx, X(q), top - 4, X(q), my + 10, C.good, 2.2);
    tag(ctx, T.truth, X(q) + 5, top - 12, C.good, 12, X(q) > cx + cw * 0.55 ? "right" : "left", 800);
    const crit = M.GAE().vh;
    ctx.save(); ctx.fillStyle = C.base; ctx.beginPath(); ctx.moveTo(X(crit), top + bh - 1); ctx.lineTo(X(crit) - 5, top + bh - 9); ctx.lineTo(X(crit) + 5, top + bh - 9); ctx.closePath(); ctx.fill(); ctx.restore();
    tag(ctx, T.critic, cx, my + 42, C.base, 11.5, "left", 700);

    // bias, sd and RMSE against λ
    const gx = wide ? w * 0.6 + 56 : 46, gw = wide ? w - gx - 20 : w - gx - 16;
    const gy = wide ? 52 : top + bh + 150, gh = wide ? h - gy - 110 : 150;
    tag(ctx, T.curve, gx - 30, gy - 30, INK, 12.5, "left", 700);
    const Ch = chart(ctx, gx, gy, gw, gh, [0, 1], [0, 0.25], { yTicks: [0, 0.1, 0.2], xTicks: [0, 0.5, 1], xFmt: (v) => fmt(v, 1), xLabel: T.lam });
    const ls = M.LAMBDAS;
    plot(ctx, Ch, ls, curve.map((s) => Math.abs(s.bias)), rgba(C.base, 0.9), 2);
    plot(ctx, Ch, ls, curve.map((s) => s.sd), rgba(C.agent, 0.9), 2);
    plot(ctx, Ch, ls, curve.map((s) => s.rmse), INK, 2.4);
    seg(ctx, Ch.X(lam), Ch.y, Ch.X(lam), Ch.y + Ch.h, "rgba(15,23,42,0.25)", 1);
    dot(ctx, Ch.X(lam), Ch.Y(Math.abs(st.bias)), 4, C.base);
    dot(ctx, Ch.X(lam), Ch.Y(st.sd), 4, C.agent);
    dot(ctx, Ch.X(lam), Ch.Y(st.rmse), 5, INK);
    const ly = gy + gh + 44;
    const items: [string, number, string][] = [[T.bias, st.bias, C.base], [T.sd, st.sd, C.agent], [T.rmse, st.rmse, INK]];
    items.forEach(([n, v, c], i) => {
      const x = gx - 30 + i * ((gw + 30) / 3);
      seg(ctx, x, ly - 9, x + 14, ly - 9, c, 2.4);
      tag(ctx, `${n} ${fmt(v, 3)}`, x, ly + 6, c, wide ? 12.5 : 11.5, "left", 800);
    });
    tag(ctx, lam === 0 ? T.l0 : lam === 1 ? T.l1 : "", gx - 30, ly + 28, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={680}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.lam} <b>{fmt(lam, 3)}</b></span>
        <input type="range" min={0} max={1} step={0.025} value={lam} onChange={(e) => setLam(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07a · One step along a sampled gradient: prediction against reality  */
/* ------------------------------------------------------------------ */

const KLX: [number, number] = [1e-4, 30];
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** 0.0123 stays as is; 0.000023 becomes 2.3×10⁻⁵. */
const sci = (v: number) => {
  if (v >= 0.001) return fmt(v, v < 0.1 ? 4 : 3);
  const e = Math.floor(Math.log10(v)), m = v / Math.pow(10, e);
  return `${m.toFixed(1)}×10⁻${String(-e).split("").map((d) => SUP[Number(d)]).join("")}`;
};

export function StepFig() {
  const T = rlFig.step;
  const [b, setB] = useState(3);
  const ei = useRef(30);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useRlFig((ctx, w, h, t, f) => {
    const sl = M.STEP_SLICES(), S = sl[b], J0 = S.J[0], wide = w >= 620;
    const i = clamp(ei.current, 0, M.ETAS.length - 1);
    const cx = wide ? 64 : 48, cw = wide ? w * 0.68 - cx : w - cx - 16;
    const cy = 46, ch = wide ? h - cy - 76 : 270;
    tag(ctx, T.head, cx - 40, 16, INK, 12.5, "left", 700);
    const Ch = chart(ctx, cx, cy, cw, ch, KLX, [0.12, 0.42], { xLog: true, yTicks: [0.2, 0.3, 0.4], xTicks: [1e-4, 1e-3, 1e-2, 0.1, 1, 10], xFmt: (v) => (v >= 1 ? String(v) : String(v)), xLabel: T.kl });
    // trust region
    ctx.fillStyle = rgba(C.good, 0.07); ctx.fillRect(Ch.x, Ch.y, Ch.X(M.TRPO_DELTA) - Ch.x, Ch.h);
    seg(ctx, Ch.X(M.TRPO_DELTA), Ch.y, Ch.X(M.TRPO_DELTA), Ch.y + Ch.h, rgba(C.good, 0.7), 1.4, [5, 4]);
    tag(ctx, T.trust, Ch.X(M.TRPO_DELTA) - 6, Ch.y + 12, C.good, 11.5, "right", 800);
    hline(ctx, Ch, J0, "rgba(15,23,42,0.45)");
    tag(ctx, fmt(J0, 3), Ch.x - 6, Ch.Y(J0), MUTED, 11, "right", 700);
    tag(ctx, T.start, Ch.x + Ch.w - 4, Ch.Y(J0) + 12, MUTED, 11.5, "right", 700);
    const kx = (k: number) => Math.max(k, KLX[0]);
    sl.forEach((o, j) => { if (j !== b) plot(ctx, Ch, o.KL.map(kx), o.J, "rgba(107,114,128,0.25)", 1.2); });
    plot(ctx, Ch, S.KL.map(kx), S.L, rgba(C.base, 0.9), 2, [6, 4]);
    plot(ctx, Ch, S.KL.map(kx), S.J, C.agent, 2.6);
    const hx = Ch.X(kx(S.KL[i])), hy = Ch.Y(S.J[i]), ly = Ch.Y(S.L[i]);
    seg(ctx, hx, Math.min(hy, ly), hx, Math.max(hy, ly), rgba(C.bad, 0.6), 1.4);
    dot(ctx, hx, ly, 4.5, "#ffffff", C.base);
    dot(ctx, hx, hy, 6, C.agent);
    grip(ctx, hx, hy, C.agent, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, hx + 14, hy + 22, C.agent, 12, "left", 700);
    f.add({ id: "k", x: hx, y: hy, r: 24, move: (px) => {
      const k = Ch.U(px);
      let best = 0, bd = Infinity;
      S.KL.forEach((v, j) => { const d = Math.abs(Math.log10(kx(v)) - Math.log10(clamp(k, KLX[0], KLX[1]))); if (d < bd) { bd = d; best = j; } });
      ei.current = best;
      if (!moved) setMoved(true);
    } });
    // legend
    const lgx = Ch.x + 8, lgy = Ch.y + Ch.h - 40;
    seg(ctx, lgx, lgy, lgx + 22, lgy, C.agent, 2.6); tag(ctx, T.real, lgx + 28, lgy, C.agent, 11.5, "left", 700);
    seg(ctx, lgx, lgy + 18, lgx + 22, lgy + 18, C.base, 2, [6, 4]); tag(ctx, T.pred, lgx + 28, lgy + 18, C.base, 11.5, "left", 700);

    // the new policy and the readout
    const px = wide ? w * 0.68 + 24 : 12, pw = wide ? w - px - 14 : w - 24;
    const gs = wide ? Math.min(pw, 200) : Math.min(pw * 0.5, 170);
    const G = gridIn(px, wide ? 40 : cy + ch + 50, gs, gs);
    tag(ctx, T.policy, G.x, G.y - 12, MUTED, 11.5, "left", 700);
    drawFloor(ctx, G, {});
    policyArrows(ctx, G, M.polOf(M.stepTheta(b, M.ETAS[i])), C.agent, M.LIVE, 0.05);
    robot(ctx, G.sx(M.START), G.sy(M.START), G.k, 0, 0.4);
    const rx = wide ? px : G.x + G.size + 14, ry = wide ? G.y + G.size + 26 : G.y + 6;
    const lines: [string, string][] = [
      [`${T.eta} ${fmt(M.ETAS[i], M.ETAS[i] < 10 ? 2 : 0)}`, INK], [`KL ${M.ETAS[i] === 0 ? "0" : sci(S.KL[i])}`, INK],
      [`${T.real} ${fmt(S.J[i], 3)}`, C.agent], [`${T.pred} ${fmt(S.L[i], 3)}`, C.base],
    ];
    lines.forEach(([s, c], j) => tag(ctx, s, rx, ry + j * 21, c, wide ? 12.5 : 12, "left", 800));
    wrapTag(ctx, T.others, wide ? px : 12, wide ? ry + 92 : G.y + G.size + 20, wide ? pw : w - 24, MUTED, 11.5, 16, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={590}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.batch}>
        <span>{T.batch}</span>
        {Array.from({ length: M.STEP_BATCHES }, (_, j) => <button key={j} type="button" className={b === j ? "on" : ""} onClick={() => setB(j)}>{j + 1}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07b · PPO's clipped objective as a function of the ratio            */
/* ------------------------------------------------------------------ */

export function ClipFig() {
  const T = rlFig.clip;
  const [sgn, setSgn] = useState(0);
  const [eps, setEps] = useState(M.PPO_EPS);
  const rr = useRef(1.45);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useRlFig((ctx, w, h, t, f) => {
    const A = sgn === 0 ? 1 : -1, wide = w >= 620, r = rr.current;
    const cx = wide ? 64 : 46, cw = wide ? w * 0.66 - cx : w - cx - 16, cy = 40, ch = wide ? h - cy - 70 : 300;
    const yr: [number, number] = A > 0 ? [-0.15, 2.1] : [-2.1, 0.15];
    const Ch = chart(ctx, cx, cy, cw, ch, [0, 2], yr, { yTicks: A > 0 ? [0, 1, 2] : [-2, -1, 0], xTicks: [0, 0.5, 1, 1.5, 2], xFmt: (v) => fmt(v, 1), xLabel: T.r });
    // the band where the clip is inactive
    ctx.fillStyle = rgba(C.agent, 0.07); ctx.fillRect(Ch.X(1 - eps), Ch.y, Ch.X(1 + eps) - Ch.X(1 - eps), Ch.h);
    [1 - eps, 1 + eps].forEach((v) => seg(ctx, Ch.X(v), Ch.y, Ch.X(v), Ch.y + Ch.h, rgba(C.agent, 0.35), 1, [3, 3]));
    tag(ctx, `1 − ε`, Ch.X(1 - eps), Ch.y + 10, C.agent, 11, "center", 700);
    tag(ctx, `1 + ε`, Ch.X(1 + eps), Ch.y + 10, C.agent, 11, "center", 700);
    const rs = Array.from({ length: 201 }, (_, i) => i / 100);
    plot(ctx, Ch, rs, rs.map((x) => x * A), "rgba(107,114,128,0.7)", 1.6, [6, 4]);
    plot(ctx, Ch, rs, rs.map((x) => M.clipTerm(x, A, eps)), C.agent, 3);
    // the flat part and the part left alone
    const flatFrom = A > 0 ? 1 + eps : 0, flatTo = A > 0 ? 2 : 1 - eps;
    seg(ctx, Ch.X(flatFrom), Ch.Y(M.clipTerm(flatFrom, A, eps)), Ch.X(flatTo), Ch.Y(M.clipTerm(flatTo, A, eps)), rgba(C.good, 0.9), 5, undefined, "round");
    const fl = A > 0 ? Ch.X(1.6) : Ch.X(0.38), fy = Ch.Y(M.clipTerm(A > 0 ? 1.6 : 0.38, A, eps)) + (A > 0 ? -18 : 18);
    tag(ctx, T.flat, fl, fy, C.good, wide ? 12 : 11, "center", 800);
    tag(ctx, T.keep, Ch.X(A > 0 ? 0.42 : 1.6), Ch.Y(A > 0 ? 1.2 : -0.75), MUTED, wide ? 11.5 : 11, "center", 700);
    if (A > 0) tag(ctx, T.raw, Ch.X(1.95), Ch.Y(1.95) + 14, MUTED, 11, "right", 600);
    else tag(ctx, T.raw, Ch.X(0.12), Ch.Y(-0.12) + 16, MUTED, 11, "left", 600);
    // the handle
    const L = M.clipTerm(r, A, eps), hx = Ch.X(r), hy = Ch.Y(L);
    seg(ctx, hx, Ch.y + Ch.h, hx, hy, rgba(C.agent, 0.3), 1);
    dot(ctx, hx, hy, 6.5, C.agent);
    grip(ctx, hx, hy, C.agent, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, hx - 14, hy + (A > 0 ? 24 : -24), C.agent, 12, "right", 700);
    f.add({ id: "r", x: hx, y: hy, r: 26, move: (px) => { rr.current = clamp(Ch.U(px), 0.02, 1.98); if (!moved) setMoved(true); } });

    const px = wide ? w * 0.66 + 26 : 14, pw = wide ? w - px - 16 : w - 28;
    let y = wide ? 54 : cy + ch + 52;
    tag(ctx, `${T.sign} ${T.signs[sgn]} · ε = ${fmt(eps, 2)}`, px, y, INK, 13, "left", 800);
    y += 30;
    tag(ctx, `r = ${fmt(r, 2)}`, px, y, C.agent, wide ? 20 : 17, "left", 800);
    y += 30;
    y = wrapTag(ctx, T.obj, px, y, pw, MUTED, 11.5, 16, 600) + 6;
    tag(ctx, `= ${fmt(L, 3)}`, px, y, C.agent, 15, "left", 800);
    y += 30;
    const slope = M.clipSlope(r, A, eps);
    tag(ctx, `${T.slope} ${fmt(slope, 0)}`, px, y, slope === 0 ? C.good : INK, 14, "left", 800);
    y += 22;
    if (slope === 0) wrapTag(ctx, T.zero, px, y, pw, C.good, 12, 17, 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.sign}>
        <span>{T.sign}</span>
        {T.signs.map((n, i) => <button key={n} type="button" className={sgn === i ? "on" : ""} onClick={() => { setSgn(i); rr.current = i === 0 ? 1.45 : 0.55; }}>{n}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.eps} <b>{fmt(eps, 2)}</b></span>
        <input type="range" min={0.1} max={0.3} step={0.05} value={eps} onChange={(e) => setEps(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07c · Ten runs with and without the clip                             */
/* ------------------------------------------------------------------ */

export function PpoRunFig() {
  const T = rlFig.ppo;
  const [clip, setClip] = useState(0);
  const [seed, setSeed] = useState(1);
  const { ref: wrap, inView } = useInView<HTMLDivElement>(0.01);
  const { ref, props } = useRlFig((ctx, w, h) => {
    if (!inView) return;   // 20 runs of 60 PPO iterations: computed when the figure first comes into view
    const runs = M.PPO_RUNS()[clip], wide = w >= 620;
    const cx = wide ? 56 : 44, cw = wide ? w * 0.64 - cx : w - cx - 14, cy = 40, ch = wide ? h - cy - 60 : 250;
    tag(ctx, T.iter, cx - 36, 14, INK, wide ? 12.5 : 11.5, "left", 700);
    const Ch = chart(ctx, cx, cy, cw, ch, [0, M.PPO_ITERS], [-0.15, 0.4], { yTicks: [0, 0.2, 0.4], xTicks: [0, 20, 40, 60] });
    hline(ctx, Ch, 0.362, rgba(C.good, 0.7), T.vstar);
    const xs = runs[0].curve.map((_, j) => j);
    runs.forEach((r, s) => {
      if (s === seed - 1) return;
      const bad = r.curve[M.PPO_ITERS] < 0.3;
      plot(ctx, Ch, xs, r.curve, bad ? rgba(C.bad, 0.4) : rgba(C.agent, 0.4), 1.4);
    });
    const sel = runs[seed - 1], selBad = sel.curve[M.PPO_ITERS] < 0.3;
    plot(ctx, Ch, xs, sel.curve, selBad ? C.bad : C.agent, 3);
    dot(ctx, Ch.X(M.PPO_ITERS), Ch.Y(sel.curve[M.PPO_ITERS]), 5, selBad ? C.bad : C.agent);
    const below = runs.filter((r) => r.curve[M.PPO_ITERS] < 0.3).length;

    const px = wide ? w * 0.64 + 26 : 12, pw = wide ? w - px - 14 : w - 24;
    let y = wide ? 50 : cy + ch + 40;
    tag(ctx, `${T.clip} ${T.opts[clip]}`, px, y, clip ? C.agent : C.bad, wide ? 16 : 14, "left", 800);
    y += 28;
    tag(ctx, T.below(below), px, y, below ? C.bad : C.good, wide ? 13.5 : 12.5, "left", 800);
    y += 24;
    const gs = Math.min(pw * (wide ? 1 : 0.55), wide ? 210 : 180);
    const G = gridIn(px, y + 16, gs, gs);
    tag(ctx, `${T.seedPick} ${seed} · ${T.final} (J ${fmt(sel.curve[M.PPO_ITERS], 3)})`, px, y + 6, selBad ? C.bad : C.agent, 12, "left", 700);
    drawFloor(ctx, G, {});
    policyArrows(ctx, G, M.polOf(sel.th), selBad ? C.bad : C.agent, M.LIVE, 0.05);
    robot(ctx, G.sx(M.START), G.sy(M.START), G.k, 1, 0.45, selBad ? C.bad : C.agent);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={620} wrapRef={wrap}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.clip}>
        <span>{T.clip}</span>
        {T.opts.map((o, i) => <button key={o} type="button" className={clip === i ? "on" : ""} onClick={() => setClip(i)}>{o}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 180px" }}>
        <span>{T.seedPick} <b>{seed}</b></span>
        <input type="range" min={1} max={M.PPO_SEEDS} step={1} value={seed} onChange={(e) => setSeed(Number(e.target.value))} />
      </label>
    </Figure>
  );
}
