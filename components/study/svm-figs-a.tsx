"use client";

/** SVM essay figures for 01 (the perceptron, which line), 02 (the widest street, support vectors), 03 (soft margin, hinge
 *  against logistic) and 04 (the dual step by step, the Gram matrix). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, lerp, paper, plane, rgba, seg, span, tag, text, textWidth, vec, clipTo, type Bounds, type Plane } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { svmFig } from "./svm-essay-copy";
import {
  D1, HARD_C, JITTER, ODD0, ORDERS, dualTrace, gram, hinge, linearSvm, logLoss, logisticFit, logisticPull,
  perceptron, rotate, streetAt, widthCurve, withOdd, type P, type Pt,
} from "./svm-essay-math";
import { SC, axisNames, chart, cookie, frame, polyline, street, useSvmFig, wline, wrapTag } from "./svm-figkit";

/** A value recomputed inside draw only when its key changes (so nothing reads refs during render). */
type Memo<T> = { key: string; v: T | undefined };
function memo<T>(m: Memo<T>, key: string, f: () => T): T {
  if (m.key !== key) { m.key = key; m.v = f(); }
  return m.v as T;
}
const keyOf = (ps: number[][]) => ps.map((p) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`).join(";");

const B1: Bounds = [-2.4, 4.4, -1.75, 3.75];
/** A plane at the left of a wide figure: as wide as the bounds allow at this height, but at most `frac` of the width. */
const leftPlane = (w: number, h: number, frac: number, B: Bounds = B1) => plane(12, 12, Math.min(w * frac - 12, ((h - 24) * (B[1] - B[0])) / (B[3] - B[2])), h - 24, B);
const rightOf = (P: Plane) => P.X(P.b[1]);
/** A plane across the top of a phone-width figure, exactly as tall as its bounds need. */
const topPlane = (w: number, B: Bounds = B1, side = w - 16) => plane((w - side) / 2, 8, side, (side * (B[3] - B[2])) / (B[1] - B[0]), B);
/** A hint label that flips to the other side of its anchor rather than run off the canvas. */
function hint(ctx: Ctx, s: string, x: number, y: number, color: string, w: number, side: "left" | "right" = "right") {
  const tw = textWidth(ctx, s, 12, 700);
  const right = side === "right" ? x - 16 - tw > 4 : x + 16 + tw > w - 4;
  tag(ctx, s, right ? x - 16 : x + 16, y, color, 12, right ? "right" : "left", 700);
}
const AX = svmFig.axes;
const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;

/** The first batch on the plane: grid, frame, axis names. */
function base(ctx: Ctx, P: Plane, narrow: boolean) {
  ctx.save(); clipTo(ctx, P); paper(ctx, P, 1); ctx.restore();
  frame(ctx, P);
  axisNames(ctx, P, narrow ? AX.xShort : AX.x, narrow ? AX.yShort : AX.y, narrow ? 11 : 11.5);
}
function legend(ctx: Ctx, x: number, y: number, size = 12) {
  cookie(ctx, { X: () => x + 6, Y: () => y, U: () => 0, V: () => 0, k: 1, b: [0, 0, 0, 0] }, [0, 0], -1, { r: 5.5 });
  tag(ctx, AX.good, x + 16, y, SC.good, size, "left", 700);
  const x2 = x + 30 + ctx.measureText(AX.good).width + 22;
  cookie(ctx, { X: () => x2, Y: () => y, U: () => 0, V: () => 0, k: 1, b: [0, 0, 0, 0] }, [0, 0], 1, { r: 5.5 });
  tag(ctx, AX.bad, x2 + 11, y, SC.bad, size, "left", 700);
}
/** Orient (w, b) so that defects come out positive on average. */
function orient(w: P, b: number, pts: Pt[]): [P, number] {
  const s = pts.reduce((a, { p, y }) => a + y * (w[0] * p[0] + w[1] * p[1] + b), 0);
  return s >= 0 ? [w, b] : [[-w[0], -w[1]], -b];
}
/** Foot of the perpendicular from p to the line w·x + b = c. */
function foot(p: number[], w: number[], b: number, c = 0): P {
  const n2 = w[0] * w[0] + w[1] * w[1], t = (w[0] * p[0] + w[1] * p[1] + b - c) / n2;
  return [p[0] - t * w[0], p[1] - t * w[1]];
}

/* ------------------------------------------------------------------ */
/* 01a · Rosenblatt's rule: fix the line on every mistake               */
/* ------------------------------------------------------------------ */

const RUNS = ORDERS.map((o) => perceptron(D1, o));

export function PercFig() {
  const T = svmFig.perc;
  const [k, setK] = useState(0);
  const [s, setS] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clock = useRef({ on: false, t0: 0, s0: 0, want: false });
  const anim = useRef({ key: "", t0: 0 });
  const all = k === RUNS.length;
  const run = RUNS[Math.min(k, RUNS.length - 1)];
  const V = run.visits.length;
  const { ref, props } = useSvmFig((ctx, w, h, t) => {
    const c = clock.current;
    let cur = s;
    if (c.want && !c.on) { c.on = true; c.t0 = t; c.s0 = s >= V ? 0 : s; }
    if (!c.want) c.on = false;
    if (c.on) {
      cur = Math.min(V, Math.floor(c.s0 + (t - c.t0) * 2.2));
      if (cur !== s) setS(cur);
      if (cur >= V) { c.want = false; c.on = false; setPlaying(false); }
    }
    const wide = w >= 620;
    const P = wide ? leftPlane(w, h, 0.6) : topPlane(w);
    base(ctx, P, !wide);
    // the state after `cur` visits
    let wv: P = [0, 0], bv = 0, wPrev: P = [0, 0], bPrev = 0, fixes = 0;
    run.visits.slice(0, cur).forEach((v) => { if (v.mistake) { wPrev = wv; bPrev = bv; const st = run.steps[fixes]; wv = st.w; bv = st.b; fixes++; } });
    const last = cur > 0 ? run.visits[cur - 1] : null;
    if (all) {
      RUNS.forEach((r, i) => {
        wline(ctx, P, r.w, r.b, 0, rgba(SC.perc, 0.75), 2);
        // label each line at its own x so the five numbers do not pile up
        const lx = -1.95 + 0.45 * i, ly = Math.abs(r.w[1]) > 1e-9 ? (-r.b - r.w[0] * lx) / r.w[1] : 0;
        if (ly > B1[2] && ly < B1[3]) { disc(ctx, P.X(lx), P.Y(ly), 8, "#ffffff", SC.perc, 1.4); text(ctx, `${i + 1}`, P.X(lx), P.Y(ly), SC.perc, 11.5, "center", 800); }
      });
    } else {
      // animate a fix: the line slides from the old (w, b) to the new one
      const key = `${k}:${cur}`;
      if (anim.current.key !== key) { anim.current.key = key; anim.current.t0 = t; }
      const e = last?.mistake ? span(t - anim.current.t0, 0, 0.45) : 1;
      const wd: P = [lerp(wPrev[0], wv[0], e), lerp(wPrev[1], wv[1], e)], bd = lerp(bPrev, bv, e);
      if (last?.mistake && Math.hypot(wPrev[0], wPrev[1]) > 1e-9) wline(ctx, P, wPrev, bPrev, 0, rgba(SC.perc, 0.35), 1.6, [5, 5]);
      if (Math.hypot(wd[0], wd[1]) > 1e-9) wline(ctx, P, wd, bd, 0, SC.perc, 2.6);
      if (Math.hypot(wv[0], wv[1]) > 1e-9 && e >= 1) {
        // which side is "defect": a small arrow along w from the line
        const n = Math.hypot(wv[0], wv[1]), f0 = foot([1, 1], wv, bv), tip: P = [f0[0] + (0.55 * wv[0]) / n, f0[1] + (0.55 * wv[1]) / n];
        vec(ctx, P, f0, tip, rgba(SC.perc, 0.8), 2);
        tag(ctx, "w", P.X(tip[0]) + 8, P.Y(tip[1]) - 6, SC.perc, 13, "left", 800);
      }
    }
    D1.forEach((q, i) => {
      const on = !all && last?.i === i;
      if (on) disc(ctx, P.X(q.p[0]), P.Y(q.p[1]), 15, last.mistake ? rgba(SC.perc, 0.16) : "rgba(15,157,106,0.14)", last.mistake ? SC.perc : SC.win, 2);
      cookie(ctx, P, q.p, q.y);
    });
    legend(ctx, P.X(B1[0]) + 10, P.Y(B1[2]) - 14, wide ? 12 : 11);

    // readouts
    const x0 = wide ? rightOf(P) + 34 : 14, pw = wide ? w - x0 - 16 : w - 28;
    let y = wide ? 40 : P.Y(B1[2]) + 26;
    if (all) {
      tag(ctx, T.allHead, x0, y, INK, 14, "left", 800);
      y = wrapTag(ctx, T.allText, x0, y + 28, pw, MUTED, wide ? 13 : 12, wide ? 20 : 18);
      RUNS.forEach((r, i) => {
        tag(ctx, `${i + 1}  ${T.fixes} ${r.steps.length}  ·  w = (${fmt(r.w[0])}, ${fmt(r.w[1])}), b = ${fmt(r.b, 0)}`, x0, y + 8 + i * (wide ? 22 : 19), SC.perc, wide ? 12 : 11.5, "left", 600);
      });
      return;
    }
    tag(ctx, `${T.order} ${k + 1}  ·  ${T.visit} ${cur} / ${V}`, x0, y, INK, wide ? 14 : 13, "left", 800);
    tag(ctx, `${T.fixes} ${fixes}`, x0, y + (wide ? 30 : 24), SC.perc, wide ? 14 : 13, "left", 700);
    tag(ctx, `w = (${fmt(wv[0])}, ${fmt(wv[1])}),  b = ${fmt(bv, 0)}`, x0, y + (wide ? 56 : 46), INK, wide ? 13.5 : 12.5, "left", 700);
    const msg = cur === 0 ? T.start : cur >= V ? T.done : last?.mistake ? `${D1[last.i].y > 0 ? AX.bad : AX.good} ${T.wrong}` : T.right;
    wrapTag(ctx, msg, x0, y + (wide ? 90 : 72), pw, last?.mistake && cur < V ? SC.perc : cur >= V ? SC.win : MUTED, wide ? 13 : 12, wide ? 19 : 17, 600);
    if (wide) wrapTag(ctx, T.rule, x0, h - 62, pw, MUTED, 12, 18, 600);
  });
  const play = () => {
    if (playing) { clock.current.want = false; setPlaying(false); return; }
    if (s >= V) setS(0);
    clock.current.want = true; clock.current.on = false;
    setPlaying(true);
  };
  const pick = (i: number) => { clock.current.want = false; setPlaying(false); setK(i); setS(0); };
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={480}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.order}>
        <span>{T.order}</span>
        {RUNS.map((_, i) => <button key={i} type="button" className={k === i ? "on" : ""} onClick={() => pick(i)}>{i + 1}</button>)}
        <button type="button" className={all ? "on" : ""} onClick={() => pick(RUNS.length)}>{T.all}</button>
      </div>
      {!all ? <div className="ad-ctl ad-seg"><button type="button" className={playing ? "on" : ""} onClick={play}>{playing ? T.pause : T.play}</button></div> : null}
      {!all ? (
        <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
          <span>{T.visit} <b>{s}</b></span>
          <input type="range" min={0} max={V} step={1} value={s} onChange={(e) => { clock.current.want = false; setPlaying(false); setS(Number(e.target.value)); }} />
        </label>
      ) : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b · Many lines separate; tomorrow's cookies tell them apart        */
/* ------------------------------------------------------------------ */

const P3 = RUNS[2];
const PICK0: [P, P] = [[-1.6, -P3.b / P3.w[1]], [3.6, -P3.b / P3.w[1]]];

export function PickFig() {
  const T = svmFig.pick;
  const ends = useRef<[P, P]>([[...PICK0[0]], [...PICK0[1]]]);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useSvmFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const P = wide ? leftPlane(w, h, 0.6) : topPlane(w);
    base(ctx, P, !wide);
    const [A, Bp] = ends.current, dx = Bp[0] - A[0], dy = Bp[1] - A[1];
    const [wv, bv] = orient([-dy, dx], -(-dy * A[0] + dx * A[1]), D1);
    const n = Math.hypot(wv[0], wv[1]);
    // tomorrow's cookies
    let wrong = 0;
    ctx.save(); clipTo(ctx, P);
    JITTER.forEach(({ p, y }) => {
      const bad = y * (wv[0] * p[0] + wv[1] * p[1] + bv) <= 0;
      if (bad) wrong++;
      disc(ctx, P.X(p[0]), P.Y(p[1]), bad ? 3 : 1.9, rgba(y > 0 ? SC.bad : SC.good, bad ? 0.95 : 0.22), bad ? INK : null, 1);
    });
    ctx.restore();
    wline(ctx, P, wv, bv, 0, SC.perc, 2.6);
    // the nearest cookie and its distance
    let best = 0, bd = Infinity;
    D1.forEach(({ p, y }, i) => { const d = (y * (wv[0] * p[0] + wv[1] * p[1] + bv)) / n; if (d < bd) { bd = d; best = i; } });
    const q = D1[best].p, fq = foot(q, wv, bv);
    seg(ctx, P.X(q[0]), P.Y(q[1]), P.X(fq[0]), P.Y(fq[1]), SC.sv, 2, [3, 3]);
    D1.forEach((c, i) => cookie(ctx, P, c.p, c.y, { ring: i === best ? 2 : 0 }));
    [A, Bp].forEach((e, i) => {
      const x = P.X(e[0]), y = P.Y(e[1]);
      grip(ctx, x, y, SC.perc, t, f.fresh && !f.reduce && i === 1);
      f.add({ id: `e${i}`, x, y, move: (px, py) => {
        const u = clamp(P.U(px), B1[0] + 0.05, B1[1] - 0.05), v = clamp(P.V(py), B1[2] + 0.05, B1[3] - 0.05), o = ends.current[1 - i];
        if (Math.hypot(u - o[0], v - o[1]) < 0.8) return;
        ends.current[i] = [u, v];
        if (!moved) setMoved(true);
      } });
    });
    if (f.fresh) tag(ctx, T.hint, P.X(Bp[0]) - 18, P.Y(Bp[1]) + 26, SC.perc, 12, "right", 700);

    const x0 = wide ? rightOf(P) + 34 : 14, pw = wide ? w - x0 - 16 : w - 28;
    const y0 = wide ? 40 : P.Y(B1[2]) + 24;
    tag(ctx, T.near, x0, y0, MUTED, wide ? 13 : 12, "left", 700);
    tag(ctx, fmt(bd), wide ? x0 : x0 + pw, wide ? y0 + 32 : y0, bd <= 0 ? SC.bad : SC.sv, wide ? 28 : 20, wide ? "left" : "right", 800);
    const y1 = wide ? y0 + 84 : y0 + 34;
    tag(ctx, `${T.tomorrow} ${JITTER.length}${T.unit} ${T.wrongOf}`, x0, y1, MUTED, wide ? 13 : 12, "left", 700);
    tag(ctx, `${wrong}${T.unit} (${(100 * wrong / JITTER.length).toFixed(1)}%)`, wide ? x0 : x0 + pw, wide ? y1 + 32 : y1, wrong > 3 ? SC.bad : SC.win, wide ? 28 : 20, wide ? "left" : "right", 800);
    if (wide) wrapTag(ctx, T.note, x0, y1 + 76, pw, MUTED, 12.5, 19, 600);
    else wrapTag(ctx, T.note, x0, y1 + 30, pw, MUTED, 11.5, 16, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={430}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { ends.current = [[...PICK0[0]], [...PICK0[1]]]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02a · Turn the direction: the widest street that fits                */
/* ------------------------------------------------------------------ */

const CURVE = widthCurve(D1, -30, 120, 0.25);
const PEAK = widthCurve(D1, 30, 55, 0.01).reduce((a, c) => (c.width > a.width ? c : a));
const PERC_DEG = RUNS.map((r) => deg(Math.atan2(r.w[1], r.w[0])));

export function TurnFig() {
  const T = svmFig.turn;
  const th = useRef(90);
  const { ref, props } = useSvmFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const P = wide ? leftPlane(w, h, 0.56) : topPlane(w);
    base(ctx, P, !wide);
    const st = streetAt(D1, rad(th.current)), u = st.u, ok = st.width > 0;
    const wv: P = [u[0], u[1]];
    // the street (or the overlap) between the two touching cookies
    street(ctx, P, wv, -st.mid, ok ? "rgba(15,157,106,0.10)" : "rgba(224,49,79,0.12)", -Math.abs(st.width) / 2, Math.abs(st.width) / 2);
    wline(ctx, P, wv, -st.hi, 0, ok ? rgba(SC.good, 0.7) : rgba(SC.bad, 0.6), 1.4, [6, 4]);
    wline(ctx, P, wv, -st.lo, 0, ok ? rgba(SC.bad, 0.7) : rgba(SC.bad, 0.6), 1.4, [6, 4]);
    if (ok) wline(ctx, P, wv, -st.mid, 0, INK, 2.2);
    D1.forEach((q, i) => cookie(ctx, P, q.p, q.y, { ring: i === st.iPos || i === st.iNeg ? 2.2 : 0 }));
    // the handle: the direction arrow standing on the street's middle
    const c0 = foot([-1.0, 2.2], wv, -st.mid), tip: P = [c0[0] + 1.0 * u[0], c0[1] + 1.0 * u[1]];
    vec(ctx, P, c0, tip, INK, 2.4);
    tag(ctx, T.dir, P.X(tip[0]) + 12, P.Y(tip[1]) - 4, INK, 12.5, "left", 700);
    const tx = P.X(tip[0]), ty = P.Y(tip[1]);
    grip(ctx, tx, ty, SC.sv, t, f.fresh && !f.reduce);
    if (f.fresh) hint(ctx, T.hint, tx, ty - 16, SC.sv, w);
    f.add({ id: "tip", x: tx, y: ty, move: (px, py) => {
      const a = deg(Math.atan2(P.V(py) - c0[1], P.U(px) - c0[0]));
      th.current = clamp(a, -30, 120);
    } });
    const wTxt = ok ? `${T.width} ${fmt(st.width)}` : T.overlap;

    // the curve of width against direction
    const cx = wide ? rightOf(P) + 44 : 40, cw = wide ? w - cx - 22 : w - 56, cy = wide ? 52 : P.Y(B1[2]) + 46, ch = wide ? h - 132 : 112;
    const C = chart(ctx, cx, cy, cw, ch, [-30, 120], [-1.6, 2.3], [0]);
    tag(ctx, T.curve, cx, cy - 22, INK, 13, "left", 800);
    tag(ctx, "0", cx - 6, C.Y(0), MUTED, 11, "right", 600);
    ctx.save();
    ctx.beginPath(); ctx.rect(cx, cy, cw, ch); ctx.clip();
    polyline(ctx, CURVE.map((c) => [C.X(c.deg), C.Y(c.width)]), INK, 2);
    ctx.restore();
    const pk: [number, number] = [C.X(PEAK.deg), C.Y(PEAK.width)];
    disc(ctx, pk[0], pk[1], 5, SC.win, "#fff", 1.5);
    tag(ctx, `${T.peak} ${fmt(PEAK.width)}`, pk[0] + 8, pk[1] - 12, SC.win, 12, "left", 700);
    PERC_DEG.forEach((d) => seg(ctx, C.X(d), cy + ch - 9, C.X(d), cy + ch, SC.perc, 2));
    tag(ctx, T.percTicks, C.X(Math.min(...PERC_DEG)) - 6, cy + ch - 12, SC.perc, 11, "right", 700);
    [0, 45, 90].forEach((d) => tag(ctx, `${d}°`, C.X(d), cy + ch + 13, MUTED, 11, "center", 600));
    const mx = C.X(th.current), my = C.Y(clamp(st.width, -1.6, 2.3));
    seg(ctx, mx, cy, mx, cy + ch, rgba(SC.sv, 0.6), 1.4, [3, 3]);
    disc(ctx, mx, my, 5.5, ok ? SC.sv : SC.bad, "#fff", 1.5);
    f.add({ id: "chart", x: cx + cw / 2, y: cy + ch / 2, w: cw, hh: ch, move: (px) => { th.current = clamp(C.U(px), -30, 120); } });
    const ry = cy + ch + (wide ? 40 : 36);
    tag(ctx, `θ = ${th.current.toFixed(0)}°`, cx, ry, INK, wide ? 14 : 13, "left", 800);
    tag(ctx, wTxt, cx + (wide ? 90 : 80), ry, ok ? SC.sv : SC.bad, wide ? 14 : 13, "left", 800);
  });
  return <Figure canvasRef={ref} props={props} h={390} hm={510} />;
}

/* ------------------------------------------------------------------ */
/* 02b · Drag a cookie: only the ones on the curb move the street       */
/* ------------------------------------------------------------------ */

const SVM1 = linearSvm(D1);
const FAR = 11;   // the burnt cookie farthest from the street

/** Hard margin on these cookies, or null when no line separates them. */
function hardOrNull(pts: Pt[]) {
  const s = linearSvm(pts, HARD_C);
  const slack = pts.reduce((a, { p, y }) => a + Math.max(0, 1 - y * (s.w[0] * p[0] + s.w[1] * p[1] + s.b)), 0);
  return slack > 1e-6 ? null : s;
}

export function SupportFig() {
  const T = svmFig.sv;
  const pts = useRef<P[]>(D1.map((q) => [...q.p] as P));
  const [moved, setMoved] = useState(false);
  const cache = useRef<Memo<ReturnType<typeof hardOrNull>>>({ key: "", v: undefined });
  const { ref, props } = useSvmFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const P = wide ? leftPlane(w, h, 0.62) : topPlane(w);
    base(ctx, P, !wide);
    const sol = memo(cache.current, keyOf(pts.current), () => hardOrNull(pts.current.map((p, i) => ({ p, y: D1[i].y }))));
    const sv = new Set(sol?.sv ?? []);
    if (sol) {
      street(ctx, P, sol.w, sol.b);
      wline(ctx, P, sol.w, sol.b, -1, rgba(SC.good, 0.75), 1.4, [6, 4]);
      wline(ctx, P, sol.w, sol.b, 1, rgba(SC.bad, 0.75), 1.4, [6, 4]);
      wline(ctx, P, sol.w, sol.b, 0, INK, 2.4);
    }
    pts.current.forEach((p, i) => {
      cookie(ctx, P, p, D1[i].y, { ring: sv.has(i) ? 2.4 : 0 });
      const x = P.X(p[0]), y = P.Y(p[1]);
      f.add({ id: `c${i}`, x, y, r: 18, move: (px, py) => {
        pts.current[i] = [clamp(P.U(px), B1[0] + 0.1, B1[1] - 0.1), clamp(P.V(py), B1[2] + 0.1, B1[3] - 0.1)];
        if (!moved) setMoved(true);
      } });
    });
    const fp = pts.current[FAR];
    if (f.fresh) {
      grip(ctx, P.X(fp[0]), P.Y(fp[1]), SC.sv, t, !f.reduce);
      tag(ctx, T.hint, P.X(fp[0]) - 18, P.Y(fp[1]) + 2, SC.sv, 12, "right", 700);
    }
    const x0 = wide ? rightOf(P) + 34 : 14, pw = wide ? w - x0 - 16 : w - 28;
    let y = wide ? 40 : P.Y(B1[2]) + 24;
    if (!sol) {
      tag(ctx, T.noLine, x0, y, SC.bad, wide ? 15 : 13, "left", 800);
      wrapTag(ctx, T.noLineNote, x0, y + 28, pw, MUTED, wide ? 12.5 : 11.5, 18, 600);
      return;
    }
    const nw = Math.hypot(sol.w[0], sol.w[1]);
    tag(ctx, T.width, x0, y, MUTED, wide ? 13 : 12, "left", 700);
    tag(ctx, `2 / ‖w‖ = 2 / ${fmt(nw)} = ${fmt(sol.width)}`, wide ? x0 : x0 + pw, wide ? y + 30 : y, INK, wide ? 17 : 13.5, wide ? "left" : "right", 800);
    y += wide ? 72 : 28;
    tag(ctx, `${T.count} ${sol.sv.length}${T.unit}`, x0, y, SC.sv, wide ? 14 : 13, "left", 800);
    y += wide ? 30 : 24;
    const same = Math.abs(sol.w[0] - SVM1.w[0]) + Math.abs(sol.w[1] - SVM1.w[1]) + Math.abs(sol.b - SVM1.b) < 1e-5;
    const msg = !moved ? T.idle : same ? T.same : T.changed;
    wrapTag(ctx, msg, x0, y, pw, !moved ? MUTED : same ? SC.win : SC.sv, wide ? 13 : 12, wide ? 19 : 17, 600);
    if (wide) wrapTag(ctx, T.curbs, x0, h - 44, pw, MUTED, 12, 17, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={410}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { pts.current = D1.map((q) => [...q.p] as P); setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03a · One cookie in the street: the price C                          */
/* ------------------------------------------------------------------ */

const LC_MIN = -2, LC_MAX = 2;

export function SoftFig() {
  const T = svmFig.soft;
  const odd = useRef<P>([...ODD0]);
  const [moved, setMoved] = useState(false);
  const [lc, setLc] = useState(0);
  const C = 10 ** lc;
  const softM = useRef<Memo<ReturnType<typeof linearSvm>>>({ key: "", v: undefined });
  const hardM = useRef<Memo<ReturnType<typeof hardOrNull>>>({ key: "", v: undefined });
  const { ref, props } = useSvmFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const P = wide ? leftPlane(w, h, 0.6) : topPlane(w);
    base(ctx, P, !wide);
    const pts = withOdd(odd.current), key = keyOf([odd.current]);
    const sol = memo(softM.current, `${key}|${lc}`, () => linearSvm(pts, C));
    const hard = memo(hardM.current, key, () => hardOrNull(pts));
    if (hard) {
      wline(ctx, P, hard.w, hard.b, -1, "rgba(31,36,48,0.35)", 1.1, [2, 4]);
      wline(ctx, P, hard.w, hard.b, 1, "rgba(31,36,48,0.35)", 1.1, [2, 4]);
    }
    street(ctx, P, sol.w, sol.b);
    wline(ctx, P, sol.w, sol.b, -1, rgba(SC.good, 0.75), 1.4, [6, 4]);
    wline(ctx, P, sol.w, sol.b, 1, rgba(SC.bad, 0.75), 1.4, [6, 4]);
    wline(ctx, P, sol.w, sol.b, 0, INK, 2.4);
    // slack: from each cookie inside the street to its own curb
    let sumXi = 0;
    pts.forEach(({ p, y }, i) => {
      const m = y * (sol.w[0] * p[0] + sol.w[1] * p[1] + sol.b), xi = Math.max(0, 1 - m);
      sumXi += xi;
      if (xi > 1e-6) {
        const fp = foot(p, sol.w, sol.b, y);
        seg(ctx, P.X(p[0]), P.Y(p[1]), P.X(fp[0]), P.Y(fp[1]), SC.sv, 2, [3, 3]);
        if (i === pts.length - 1 || xi > 0.5) tag(ctx, `ξ ${fmt(xi)}`, (P.X(p[0]) + P.X(fp[0])) / 2 + 8, (P.Y(p[1]) + P.Y(fp[1])) / 2 + 10, SC.sv, 11.5, "left", 700);
      }
    });
    const sv = new Set(sol.sv);
    pts.forEach((q, i) => cookie(ctx, P, q.p, q.y, { ring: sv.has(i) ? 2.2 : 0 }));
    const op = odd.current, ox = P.X(op[0]), oy = P.Y(op[1]);
    grip(ctx, ox, oy, SC.bad, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, ox + 18, oy + 26, SC.bad, 12, "left", 700);
    f.add({ id: "odd", x: ox, y: oy, move: (px, py) => {
      odd.current = [clamp(P.U(px), B1[0] + 0.1, B1[1] - 0.1), clamp(P.V(py), B1[2] + 0.1, B1[3] - 0.1)];
      if (!moved) setMoved(true);
    } });

    const x0 = wide ? rightOf(P) + 34 : 14, pw = wide ? w - x0 - 16 : w - 28;
    const rows: [string, string, string][] = [
      [T.width, fmt(sol.width), INK],
      [T.slack, fmt(sumXi), SC.sv],
      [T.count, `${sol.sv.length}${T.unit}`, SC.sv],
      [T.hard, hard ? fmt(hard.width) : T.none, hard ? MUTED : SC.bad],
    ];
    if (wide) {
      tag(ctx, `C = ${C < 1 ? C.toFixed(2) : C < 10 ? C.toFixed(1) : C.toFixed(0)}`, x0, 40, INK, 18, "left", 800);
      rows.forEach(([a, b, c], i) => { tag(ctx, a, x0, 84 + i * 50, MUTED, 12.5, "left", 700); tag(ctx, b, x0, 106 + i * 50, c, 18, "left", 800); });
      wrapTag(ctx, T.note, x0, h - 46, pw, MUTED, 12, 17, 600);
    } else {
      const y0 = P.Y(B1[2]) + 22;
      tag(ctx, `C = ${C < 1 ? C.toFixed(2) : C < 10 ? C.toFixed(1) : C.toFixed(0)}`, x0, y0, INK, 14, "left", 800);
      rows.forEach(([a, b, c], i) => {
        const cx = x0 + (i % 2) * (pw / 2), cy = y0 + 30 + Math.floor(i / 2) * 44;
        tag(ctx, a, cx, cy, MUTED, 11.5, "left", 700);
        tag(ctx, b, cx, cy + 20, c, 15, "left", 800);
      });
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={440}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>C <b>{C < 1 ? C.toFixed(2) : C < 10 ? C.toFixed(1) : C.toFixed(0)}</b></span>
        <input type="range" min={LC_MIN} max={LC_MAX} step={0.05} value={lc} onChange={(e) => setLc(Number(e.target.value))} />
      </label>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { odd.current = [...ODD0]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03b · Hinge against logistic: who keeps pulling                     */
/* ------------------------------------------------------------------ */

export function LossFig() {
  const T = svmFig.loss;
  const [mode, setMode] = useState(0);
  const pts = useRef<Pt[]>(withOdd(ODD0));
  const [moved, setMoved] = useState(false);
  const fm = useRef<Memo<{ svm: { w: P; b: number; pull: number[] }; log: { w: P; b: number; pull: number[] } }>>({ key: "", v: undefined });
  const { ref, props } = useSvmFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const P = wide ? leftPlane(w, h, 0.52) : topPlane(w);
    base(ctx, P, !wide);
    const fits = memo(fm.current, keyOf(pts.current.map((q) => q.p)), () => {
      // pull: α_i / C for the hinge (C = 1), σ(−y f) for the logistic loss
      const s = linearSvm(pts.current, 1), l = logisticFit(pts.current, 1);
      return { svm: { w: s.w, b: s.b, pull: s.fit.alpha }, log: { w: l.w, b: l.b, pull: pts.current.map(({ p, y }) => logisticPull(y * (l.w[0] * p[0] + l.w[1] * p[1] + l.b))) } };
    });
    const cur = mode === 0 ? fits.svm : fits.log, other = mode === 0 ? fits.log : fits.svm;
    wline(ctx, P, other.w, other.b, 0, "rgba(31,36,48,0.25)", 1.4, [5, 5]);
    if (mode === 0) street(ctx, P, cur.w, cur.b);
    wline(ctx, P, cur.w, cur.b, 0, INK, 2.4);
    const col = mode === 0 ? SC.sv : SC.perc;
    pts.current.forEach(({ p }, i) => { const pl = cur.pull[i]; if (pl > 1e-6) disc(ctx, P.X(p[0]), P.Y(p[1]), 7 + 16 * Math.sqrt(pl), rgba(col, 0.22), rgba(col, 0.7), 1.2); });
    pts.current.forEach((q, i) => {
      cookie(ctx, P, q.p, q.y);
      f.add({ id: `c${i}`, x: P.X(q.p[0]), y: P.Y(q.p[1]), r: 16, move: (px, py) => {
        pts.current[i] = { p: [clamp(P.U(px), B1[0] + 0.1, B1[1] - 0.1), clamp(P.V(py), B1[2] + 0.1, B1[3] - 0.1)], y: q.y };
        if (!moved) setMoved(true);
      } });
    });
    const far = pts.current[11].p;
    if (f.fresh) { grip(ctx, P.X(far[0]), P.Y(far[1]), col, t, !f.reduce); tag(ctx, T.hint, P.X(far[0]) - 18, P.Y(far[1]) + 2, col, 12, "right", 700); }

    // loss against y·f(x)
    const cx = wide ? rightOf(P) + 44 : 36, cw = wide ? w - cx - 20 : w - 50, cy = wide ? 50 : P.Y(B1[2]) + 46, ch = wide ? h - 140 : 120;
    const Ch = chart(ctx, cx, cy, cw, ch, [-1.5, 4], [0, 2.6], [1, 2]);
    tag(ctx, T.chart, cx, cy - 22, INK, 13, "left", 800);
    const xs = Array.from({ length: 111 }, (_, i) => -1.5 + (5.5 * i) / 110);
    polyline(ctx, xs.map((m) => [Ch.X(m), Ch.Y(Math.min(2.6, hinge(m)))]), mode === 0 ? SC.sv : rgba(SC.sv, 0.3), mode === 0 ? 2.6 : 1.6);
    polyline(ctx, xs.map((m) => [Ch.X(m), Ch.Y(Math.min(2.6, logLoss(m)))]), mode === 1 ? SC.perc : rgba(SC.perc, 0.3), mode === 1 ? 2.6 : 1.6);
    seg(ctx, Ch.X(1), cy, Ch.X(1), cy + ch, "rgba(15,23,42,0.25)", 1, [3, 3]);
    tag(ctx, "1", Ch.X(1), cy + ch + 13, MUTED, 11, "center", 700);
    tag(ctx, "0", Ch.X(0), cy + ch + 13, MUTED, 11, "center", 600);
    tag(ctx, "y·f(x)", cx + cw, cy + ch + 13, MUTED, 11.5, "right", 600);
    tag(ctx, T.hinge, Ch.X(-1.2), Ch.Y(2.2) - 10, mode === 0 ? SC.sv : rgba(SC.sv, 0.5), 12, "left", 800);
    tag(ctx, T.logistic, Ch.X(1.9), Ch.Y(0.5) - 12, mode === 1 ? SC.perc : rgba(SC.perc, 0.55), 12, "left", 800);
    // the cookies on the curve
    let pulling = 0, weakest = Infinity;
    pts.current.forEach(({ p, y }, i) => {
      const m = y * (cur.w[0] * p[0] + cur.w[1] * p[1] + cur.b), l = mode === 0 ? hinge(m) : logLoss(m);
      if (cur.pull[i] > 1e-6) { pulling++; weakest = Math.min(weakest, cur.pull[i]); }
      const mx = Ch.X(clamp(m, -1.5, 4)), my = Ch.Y(Math.min(2.6, l));
      disc(ctx, mx, my, 4.2, y > 0 ? SC.bad : SC.good, "#fff", 1.1);
    });
    const ry = cy + ch + (wide ? 40 : 38);
    tag(ctx, `${T.pulling} ${pulling} / ${pts.current.length}`, cx, ry, col, wide ? 14 : 13, "left", 800);
    if (pulling) tag(ctx, `${T.weakest} ${fmt(weakest, 3)}`, cx, ry + (wide ? 26 : 22), MUTED, wide ? 12.5 : 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={390} hm={530}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.loss}>
        <span>{T.loss}</span>
        {T.modes.map((m, i) => <button key={m} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i)}>{m}</button>)}
      </div>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { pts.current = withOdd(ODD0); setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04a · The dual, one pair at a time                                    */
/* ------------------------------------------------------------------ */

const TRACE = dualTrace();
const SN = TRACE.snaps.length - 1;

export function DualFig() {
  const T = svmFig.dual;
  const [s, setS] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clock = useRef({ on: false, t0: 0, s0: 0, want: false });
  const { ref, props } = useSvmFig((ctx, w, h, t) => {
    const c = clock.current;
    let cur = s;
    if (c.want && !c.on) { c.on = true; c.t0 = t; c.s0 = s >= SN ? 0 : s; }
    if (!c.want) c.on = false;
    if (c.on) {
      cur = Math.min(SN, Math.floor(c.s0 + (t - c.t0) * 3));
      if (cur !== s) setS(cur);
      if (cur >= SN) { c.want = false; c.on = false; setPlaying(false); }
    }
    const wide = w >= 620;
    const P = wide ? leftPlane(w, h, 0.5) : topPlane(w);
    base(ctx, P, !wide);
    const sn = TRACE.snaps[cur], prev = TRACE.snaps[Math.max(0, cur - 1)];
    const nw = Math.hypot(sn.w[0], sn.w[1]);
    if (nw > 1e-9) {
      street(ctx, P, sn.w, sn.b);
      wline(ctx, P, sn.w, sn.b, 0, INK, 2.2);
    }
    const changed = sn.alpha.map((a, i) => cur > 0 && Math.abs(a - prev.alpha[i]) > 1e-12);
    D1.forEach((q, i) => {
      const a = sn.alpha[i];
      if (a > 1e-9) disc(ctx, P.X(q.p[0]), P.Y(q.p[1]), 7 + 22 * Math.sqrt(a), rgba(SC.sv, 0.2), rgba(SC.sv, 0.75), changed[i] ? 2.4 : 1.2);
      cookie(ctx, P, q.p, q.y);
      tag(ctx, `${i + 1}`, P.X(q.p[0]) + 9, P.Y(q.p[1]) - 9, MUTED, 10.5, "left", 700);
    });

    // α bars
    const bx = wide ? rightOf(P) + 30 : 16, bw = wide ? w - bx - 18 : w - 32, by = wide ? 34 : P.Y(B1[2]) + 30, bh = wide ? 96 : 76;
    tag(ctx, T.alphas, bx, by - 14, INK, 13, "left", 800);
    const cwid = bw / D1.length, amax = 0.6;
    seg(ctx, bx, by + bh, bx + bw, by + bh, "rgba(15,23,42,0.3)", 1);
    D1.forEach((q, i) => {
      const a = sn.alpha[i], hh = (Math.min(a, amax) / amax) * (bh - 4);
      ctx.save();
      ctx.fillStyle = q.y > 0 ? rgba(SC.bad, changed[i] ? 1 : 0.7) : rgba(SC.good, changed[i] ? 1 : 0.7);
      ctx.fillRect(bx + i * cwid + cwid * 0.18, by + bh - hh, cwid * 0.64, hh);
      ctx.restore();
      text(ctx, `${i + 1}`, bx + i * cwid + cwid / 2, by + bh + 11, changed[i] ? INK : MUTED, 10.5, "center", 700);
    });
    // primal and dual
    const cx = bx + (wide ? 28 : 26), cw = bw - (wide ? 28 : 26), cy = by + bh + (wide ? 52 : 46), ch = wide ? h - cy - 56 : h - cy - 58;
    const Ch = chart(ctx, cx, cy, cw, ch, [0, SN], [0, 1.6], [0.5, 1, 1.5]);
    tag(ctx, T.objs, cx - 26, cy - 16, INK, 13, "left", 800);
    [0.5, 1, 1.5].forEach((v) => tag(ctx, v.toFixed(1), cx - 5, Ch.Y(v), MUTED, 10.5, "right", 600));
    ctx.save(); ctx.beginPath(); ctx.rect(cx, cy, cw, ch); ctx.clip();
    polyline(ctx, TRACE.snaps.slice(0, cur + 1).map((q, i) => [Ch.X(i), Ch.Y(Math.min(q.primal, 5))]), SC.perc, 2.2);
    polyline(ctx, TRACE.snaps.slice(0, cur + 1).map((q, i) => [Ch.X(i), Ch.Y(q.dual)]), SC.win, 2.2);
    ctx.restore();
    const opt = TRACE.snaps[SN].dual;
    seg(ctx, cx, Ch.Y(opt), cx + cw, Ch.Y(opt), "rgba(15,23,42,0.25)", 1, [3, 3]);
    disc(ctx, Ch.X(cur), Ch.Y(Math.min(sn.primal, 1.6)), 4.5, SC.perc, "#fff", 1.2);
    disc(ctx, Ch.X(cur), Ch.Y(sn.dual), 4.5, SC.win, "#fff", 1.2);
    tag(ctx, `${T.primal} ${fmt(sn.primal, sn.primal > 10 ? 1 : 3)}`, cx + 6, cy + 12, SC.perc, 12, "left", 700);
    tag(ctx, `${T.dualName} ${fmt(sn.dual, 3)}`, cx + 6, cy + 32, SC.win, 12, "left", 700);
    const gap = sn.primal - sn.dual;
    tag(ctx, `${T.gap} ${gap > 0.001 ? fmt(gap, 3) : gap.toExponential(1).replace("-", "−")}`, cx + cw, cy + 12, INK, 12, "right", 700);
    const nz = sn.alpha.filter((a) => a > 1e-9).length;
    tag(ctx, `${T.step} ${cur} / ${SN}  ·  ${T.nonzero} ${nz}${T.unit}`, cx - 26, h - 22, INK, wide ? 13 : 12, "left", 800);
  });
  const play = () => {
    if (playing) { clock.current.want = false; setPlaying(false); return; }
    if (s >= SN) setS(0);
    clock.current.want = true; clock.current.on = false;
    setPlaying(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={630}>
      <div className="ad-ctl ad-seg"><button type="button" className={playing ? "on" : ""} onClick={play}>{playing ? T.pause : T.play}</button></div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.step} <b>{s}</b></span>
        <input type="range" min={0} max={SN} step={1} value={s} onChange={(e) => { clock.current.want = false; setPlaying(false); setS(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04b · Turn every cookie: the Gram matrix does not change             */
/* ------------------------------------------------------------------ */

const G0 = gram(D1.map((q) => [...q.p]));
const GMAX = Math.max(...G0.flat().map(Math.abs));

export function GramFig() {
  const T = svmFig.gram;
  const basePts = useRef<P[]>(D1.map((q) => [...q.p] as P));
  const [ang, setAng] = useState(0);
  const [moved, setMoved] = useState(false);
  const gm = useRef<Memo<{ cur: P[]; sol: ReturnType<typeof hardOrNull>; G: number[][] }>>({ key: "", v: undefined });
  const { ref, props } = useSvmFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const { cur, sol, G } = memo(gm.current, `${ang}|${keyOf(basePts.current)}`, () => {
      const c = basePts.current.map((p) => rotate(p, rad(ang)));
      return { cur: c, sol: hardOrNull(c.map((p, i) => ({ p, y: D1[i].y }))), G: gram(c) };
    });
    const BG: Bounds = [-3.9, 3.9, -3.9, 3.9];
    const P = wide ? plane(12, 12, w * 0.44 - 12, h - 24, BG) : topPlane(w, BG, 270);
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 1); ctx.restore();
    frame(ctx, P);
    if (sol) {
      street(ctx, P, sol.w, sol.b);
      wline(ctx, P, sol.w, sol.b, 0, INK, 2.2);
    }
    disc(ctx, P.X(0), P.Y(0), 3, INK);
    tag(ctx, T.spec, P.X(0) + 6, P.Y(0) + 12, MUTED, 11, "left", 600);
    const sv = new Set(sol?.sv ?? []);
    cur.forEach((p, i) => {
      cookie(ctx, P, p, D1[i].y, { ring: sv.has(i) ? 2.2 : 0, r: 5.5 });
      f.add({ id: `c${i}`, x: P.X(p[0]), y: P.Y(p[1]), r: 15, move: (px, py) => {
        const q: P = [clamp(P.U(px), -3.7, 3.7), clamp(P.V(py), -3.7, 3.7)];
        basePts.current[i] = rotate(q, -rad(ang));
        if (!moved) setMoved(true);
      } });
    });
    // the rotation knob on a circle around spec
    const R = 3.45, kx = P.X(R * Math.cos(rad(ang + 140))), ky = P.Y(R * Math.sin(rad(ang + 140)));
    ctx.save(); ctx.beginPath(); ctx.arc(P.X(0), P.Y(0), R * P.k, 0, Math.PI * 2); ctx.strokeStyle = "rgba(194,115,0,0.25)"; ctx.setLineDash([4, 5]); ctx.stroke(); ctx.restore();
    grip(ctx, kx, ky, SC.sv, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, kx + 18, ky - 18, SC.sv, 12, "left", 700);
    f.add({ id: "knob", x: kx, y: ky, move: (px, py) => {
      const a = deg(Math.atan2(P.V(py), P.U(px))) - 140;
      setAng(Math.round(((a + 540) % 360) - 180));
    } });

    // the Gram matrix
    const n = D1.length, gx = wide ? w * 0.44 + 30 : 30, avail = wide ? Math.min(h - 120, w - gx - 150) : Math.min(w - 50, 280);
    const cs = avail / n, gy = wide ? 52 : P.Y(-3.9) + 48;
    tag(ctx, T.matrix, gx, gy - 30, INK, 13, "left", 800);
    let changedCells = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = G[i][j], a = Math.min(1, Math.abs(v) / GMAX);
      ctx.save();
      ctx.fillStyle = v >= 0 ? `rgba(194,115,0,${0.08 + 0.8 * a})` : `rgba(124,58,237,${0.08 + 0.8 * a})`;
      ctx.fillRect(gx + j * cs + 0.5, gy + i * cs + 0.5, cs - 1, cs - 1);
      ctx.restore();
      if (Math.abs(v - G0[i][j]) > 1e-6) {
        changedCells++;
        ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(gx + j * cs + 1, gy + i * cs + 1, cs - 2, cs - 2); ctx.restore();
      }
    }
    for (let i = 0; i < n; i++) {
      text(ctx, `${i + 1}`, gx - 4, gy + i * cs + cs / 2, D1[i].y > 0 ? SC.bad : SC.good, 9.5, "right", 700);
      if (cs > 15) text(ctx, `${i + 1}`, gx + i * cs + cs / 2, gy - 4 - 0, D1[i].y > 0 ? SC.bad : SC.good, 9.5, "center", 700);
    }
    const rx = wide ? gx + n * cs + 18 : gx, ry = wide ? gy + 10 : gy + n * cs + 22;
    tag(ctx, `${T.turned} ${ang}°`, rx, ry, INK, wide ? 14 : 13, "left", 800);
    tag(ctx, `${T.changed} ${changedCells} / ${n * n}`, rx, ry + (wide ? 30 : 24), changedCells ? SC.bad : SC.win, wide ? 14 : 13, "left", 800);
    const al = sol ? sol.fit.alpha.map((a) => a.toFixed(2)) : null;
    if (al && wide) {
      tag(ctx, T.alpha, rx, ry + 66, MUTED, 12, "left", 700);
      (sol?.sv ?? []).forEach((i, k) => tag(ctx, `α${i + 1} = ${al[i]}`, rx, ry + 90 + k * 20, SC.sv, 12.5, "left", 700));
    } else if (al) {
      tag(ctx, `${T.alpha}: ${(sol?.sv ?? []).map((i) => `α${i + 1} ${al[i]}`).join(", ")}`, rx, ry + 46, SC.sv, 11.5, "left", 700);
    } else tag(ctx, T.noLine, rx, ry + (wide ? 66 : 46), SC.bad, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={680}>
      {ang !== 0 || moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { basePts.current = D1.map((q) => [...q.p] as P); setAng(0); setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

