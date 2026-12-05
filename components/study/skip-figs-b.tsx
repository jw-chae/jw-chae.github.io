"use client";

/** Skip essay figures for the diffusion half: 05 the answer across steps, reuse, where to call, CFG; 06 PoSTCache's correction and re-walk. */

import { useRef, useState } from "react";
import {
  INK, MUTED, clamp, clipTo, disc, grip, lerp, paper, plane, rgba, seg, shareBar, tag, text, tipLabel, useFig, vec,
  type Bounds, type Plane,
} from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { skipFig } from "./skip-essay-copy";
import { A_COL, B_COL, ERR, GREY, TOKEN, approach, axisNames, box, diamond, polyline, vfmt } from "./skip-figkit";
import {
  BEST7, BLOBS, BLOB_SD, GUIDE, SCHEDULES, START, STEPS, branchError, cosine, everyN, guidedError, meanDev, norm, schedOf, smoothStudy, smoothWalk,
  sub, tAt, velocity, walk, type Vec,
} from "./skip-math";

/** Pixel coordinates as a plane, for arrows drawn straight on the canvas. */
const ID: Plane = { X: (u) => u, Y: (v) => v, U: (u) => u, V: (v) => v, k: 1, b: [0, 1, 0, 1] };
const FULL = walk(START, SCHEDULES.all);
const CHANGE = FULL.us.map((u, k) => (k === 0 ? 0 : norm(sub(u, FULL.us[k - 1]))));
const MAXC = Math.max(...CHANGE);
const EST = FULL.xs.slice(0, STEPS).map((x, k) => velocity(x, tAt(k)));
const endDev = (xs: Vec[]) => norm(sub(xs[STEPS], FULL.xs[STEPS]));
const mixAB = (b: number) => {
  const a = [42, 111, 214], c = [214, 64, 43];
  return `rgb(${a.map((v, i) => Math.round(lerp(v, c[i], b))).join(",")})`;
};

function blobs(ctx: Ctx, P: Plane, names = true) {
  BLOBS.forEach((m, i) => {
    const col = i === 0 ? A_COL : B_COL;
    disc(ctx, P.X(m[0]), P.Y(m[1]), 2 * BLOB_SD * P.k, rgba(col, 0.1), rgba(col, 0.45), 1.2);
    if (names) tag(ctx, i === 0 ? skipFig.blob.clearShort : skipFig.blob.redShort, P.X(m[0]), P.Y(m[1]), col, 14, "center", 800);
  });
}
const pts = (P: Plane, xs: Vec[]): [number, number][] => xs.map((p) => [P.X(p[0]), P.Y(p[1])]);
function stepDots(ctx: Ctx, P: Plane, xs: Vec[], fresh: boolean[], color: string) {
  fresh.forEach((on, k) => {
    const x = P.X(xs[k][0]), y = P.Y(xs[k][1]);
    if (on) disc(ctx, x, y, 3.6, color); else disc(ctx, x, y, 3.2, "#ffffff", color, 1.3);
  });
}
/** The zoomed piece of the plane where the followed point walks, with B's edge in view. */
const ZB: Bounds = [-0.12, 0.98, -0.68, 0.42];
function pathPlane(ctx: Ctx, P: Plane, inside: () => void) {
  ctx.save();
  clipTo(ctx, P);
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.fillRect(P.X(ZB[0]), P.Y(ZB[3]), (ZB[1] - ZB[0]) * P.k, (ZB[3] - ZB[2]) * P.k);
  paper(ctx, P, 0.25);
  blobs(ctx, P, false);
  inside();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = "rgba(15,23,42,0.18)";
  ctx.strokeRect(P.X(ZB[0]) + 0.5, P.Y(ZB[3]) + 0.5, (ZB[1] - ZB[0]) * P.k - 1, (ZB[3] - ZB[2]) * P.k - 1);
  ctx.restore();
  tag(ctx, skipFig.blob.red, P.X(0.82), P.Y(ZB[2]) - 14, B_COL, 13, "center", 800);
  const ax = P.X(ZB[0]) + 30, ay = P.Y(ZB[3]) + 30;
  vec(ctx, ID, [ax, ay], [ax - 18, ay - 18], A_COL, 2);
  tag(ctx, skipFig.blob.clear, ax + 4, ay + 6, A_COL, 13, "left", 800);
}
function endMarks(ctx: Ctx, P: Plane, mine: Vec, color: string, label?: string) {
  const ref = FULL.xs[STEPS];
  seg(ctx, P.X(ref[0]), P.Y(ref[1]), P.X(mine[0]), P.Y(mine[1]), rgba(ERR, 0.8), 1.4, [4, 3]);
  diamond(ctx, P.X(ref[0]), P.Y(ref[1]), 7, GREY, "#ffffff", 1.4);
  diamond(ctx, P.X(mine[0]), P.Y(mine[1]), 7, color, "#ffffff", 1.4);
  if (label) tag(ctx, label, P.X(mine[0]) + 11, P.Y(mine[1]) + 2, color, 12, "left", 700);
}
function legend(ctx: Ctx, x: number, y: number, items: [string, string, number, number[]?][]) {
  items.forEach(([name, color, lw, dash], i) => {
    const yy = y + i * 19;
    seg(ctx, x, yy, x + 22, yy, color, lw, dash, "round");
    tag(ctx, name, x + 30, yy, MUTED, 11.5, "left", 600);
  });
}

/* ------------------------------------------------------------------ */
/* 05 · Scrub the twenty steps: the answer barely turns, then swings     */
/* ------------------------------------------------------------------ */

const FB: Bounds = [-1.35, 1.35, -1.18, 1.18];

export function DriftFig() {
  const T = skipFig.drift;
  const st = useRef({ k: 0, play: false, t0: -1 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 200) return;
    const S = st.current;
    if (S.play) {
      if (S.t0 < 0) S.t0 = t;
      S.k = f.reduce ? STEPS - 1 : Math.min(STEPS - 1, Math.floor((t - S.t0) / 0.45));
      if (S.k >= STEPS - 1) S.play = false;
    }
    const k = S.k, x = FULL.xs[k], e = EST[k], v = FULL.us[k], wide = w >= 620;
    const P = wide ? plane(14, 14, w * 0.52 - 20, h - 28, FB) : plane(10, 10, w - 20, ((w - 20) * (FB[3] - FB[2])) / (FB[1] - FB[0]), FB);
    ctx.save();
    clipTo(ctx, P);
    paper(ctx, P, 0.5);
    blobs(ctx, P);
    polyline(ctx, pts(P, FULL.xs), rgba(INK, 0.22), 2);
    polyline(ctx, pts(P, FULL.xs.slice(0, k + 1)), INK, 2.4);
    const gc = mixAB(e.shares[1]);
    seg(ctx, P.X(x[0]), P.Y(x[1]), P.X(e.x0[0]), P.Y(e.x0[1]), rgba(INK, 0.4), 1.3, [4, 4]);
    diamond(ctx, P.X(e.x0[0]), P.Y(e.x0[1]), 8, "#ffffff", gc, 2.4);
    const vl = Math.hypot(v[0], v[1]), sc = 0.3 / vl, tip: Vec = [x[0] - sc * v[0], x[1] - sc * v[1]];
    vec(ctx, P, x, tip, TOKEN, 3);
    disc(ctx, P.X(x[0]), P.Y(x[1]), 5.5, INK, "#ffffff", 1.6);
    ctx.restore();
    axisNames(ctx, P, T.axisX, T.axisY);
    tag(ctx, T.guess, P.X(e.x0[0]) + 12, P.Y(e.x0[1]) + 16, gc, 12, "left", 700);
    tag(ctx, T.v, P.X(tip[0]) + (tip[0] < x[0] ? -10 : 10), P.Y(tip[1]) - 10, TOKEN, 13, tip[0] < x[0] ? "right" : "left", 800);
    if (k > 0) tag(ctx, T.start, P.X(START[0]) + 10, P.Y(START[1]) - 12, MUTED, 11.5, "left", 600);

    const x0 = wide ? w * 0.52 + 6 : 12, cw = wide ? w - x0 - 18 : w - 24;
    const y0 = wide ? 32 : P.Y(FB[2]) + 22;
    tag(ctx, `${T.step} ${k}   t = ${tAt(k).toFixed(2)}`, x0, y0, INK, wide ? 16 : 14, "left", 800);
    tag(ctx, `v = ${vfmt(v)}`, x0, y0 + 26, TOKEN, 13.5, "left", 700);
    if (k) tag(ctx, `${T.change} ${CHANGE[k].toFixed(3)}`, x0 + (wide ? 0 : cw * 0.55), y0 + (wide ? 50 : 26), INK, 13, "left", 700);
    const ys = y0 + (wide ? 82 : 56);
    tag(ctx, T.share, x0, ys, MUTED, 12, "left", 700);
    shareBar(ctx, x0, ys + 12, cw, 22, e.shares, [A_COL, B_COL], [skipFig.blob.clearShort, skipFig.blob.redShort]);

    // the change from the step before, one bar per step
    const cy = wide ? h - 40 : h - 30, ch = wide ? Math.min(150, cy - ys - 74) : 110, slot = cw / STEPS;
    tag(ctx, T.chart, x0, cy - ch - 16, MUTED, 11.5, "left", 700);
    seg(ctx, x0, cy, x0 + cw, cy, "rgba(15,23,42,0.25)", 1);
    CHANGE.forEach((c, j) => {
      if (!j) return;
      const hh = (c / MAXC) * ch;
      ctx.fillStyle = j === k ? INK : j < k ? rgba(A_COL, 0.55) : rgba(A_COL, 0.22);
      ctx.fillRect(x0 + j * slot + 1.5, cy - hh, slot - 3, hh);
    });
    [0, 5, 10, 15].forEach((j) => text(ctx, String(j), x0 + (j + 0.5) * slot, cy + 12, MUTED, 11, "center", 600));
    const hx = x0 + (k + 0.5) * slot, hy = cy - (k ? (CHANGE[k] / MAXC) * ch : 0) - 14;
    grip(ctx, hx, hy, TOKEN, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, hx + (k < STEPS / 2 ? 18 : -18), hy - 2, TOKEN, 12, k < STEPS / 2 ? "left" : "right", 700);
    f.add({ id: "k", x: x0 + cw / 2, y: cy - ch / 2, w: cw + 20, hh: ch + 40, move: (px) => { S.play = false; S.k = clamp(Math.floor((px - x0) / slot), 0, STEPS - 1); } });
  });
  const play = () => { st.current = { k: 0, play: true, t0: -1 }; };
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={600}>
      <div className="ad-ctl ad-seg"><button type="button" onClick={play}>{skipFig.drift.play}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Call the network every n steps: fewer calls, a path that peels off */
/* ------------------------------------------------------------------ */

const INTERVALS = [1, 2, 3, 4, 5];
const REUSE = INTERVALS.map((n) => { const s = everyN(n), wk = walk(START, s); return { n, wk, dev: endDev(wk.xs), mean: meanDev(s) }; });
const MAXMEAN = Math.max(...REUSE.map((r) => r.mean));

export function ReuseFig() {
  const T = skipFig.reuse;
  const [ni, setNi] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 200) return;
    const wide = w >= 620, R = REUSE[ni], wk = R.wk;
    const P = wide ? plane(14, 14, w * 0.5 - 20, h - 28, ZB) : plane(10, 10, w - 20, h - 270, ZB);
    pathPlane(ctx, P, () => {
      polyline(ctx, pts(P, FULL.xs), GREY, 2.4);
      polyline(ctx, pts(P, wk.xs), INK, 2.2);
      stepDots(ctx, P, wk.xs, wk.fresh, INK);
      if (ni > 0) endMarks(ctx, P, wk.xs[STEPS], INK);
    });
    tag(ctx, T.start, P.X(START[0]) + 10, P.Y(START[1]) - 10, MUTED, 11.5, "left", 600);
    const x0 = wide ? w * 0.5 + 8 : 12, cw = wide ? w - x0 - 20 : w - 24, y0 = wide ? 34 : P.Y(ZB[2]) + 24;
    tag(ctx, `${T.calls} ${wk.calls} / ${STEPS}`, x0, y0, INK, wide ? 16 : 14, "left", 800);
    tag(ctx, `${(STEPS / wk.calls).toFixed(2)}${T.speed}`, x0 + (wide ? 0 : cw), y0 + (wide ? 26 : 0), TOKEN, wide ? 15 : 13.5, wide ? "left" : "right", 800);
    tag(ctx, `${T.dev} ${R.dev.toFixed(3)}`, x0, y0 + (wide ? 54 : 26), ni ? ERR : MUTED, wide ? 16 : 14, "left", 800);
    if (wide) legend(ctx, x0, y0 + 86, [[T.full, GREY, 2.4], [T.path, INK, 2.2]]);

    // the trade: mean end deviation over 200 starts against calls
    const gx0 = x0 + 14, gx1 = x0 + cw - 14, gy1 = h - 40, gy0 = wide ? y0 + 152 : gy1 - 120;
    tag(ctx, T.chart, x0, gy0 - 14, MUTED, 11.5, "left", 700);
    seg(ctx, gx0, gy1, gx1, gy1, "rgba(15,23,42,0.25)", 1);
    const PX = (i: number) => gx0 + (i / (INTERVALS.length - 1)) * (gx1 - gx0), PY = (m: number) => gy1 - (m / MAXMEAN) * (gy1 - gy0 - 10);
    polyline(ctx, REUSE.map((r, i) => [PX(i), PY(r.mean)]), rgba(ERR, 0.6), 1.8);
    REUSE.forEach((r, i) => {
      const on = i === ni;
      disc(ctx, PX(i), PY(r.mean), on ? 6 : 4.5, on ? ERR : "#ffffff", ERR, 1.6);
      text(ctx, `${r.wk.calls}${T.times}`, PX(i), gy1 + 22, on ? INK : MUTED, 11, "center", on ? 800 : 600);
      if (on && i > 0) tag(ctx, r.mean.toFixed(3), PX(i) + (i === INTERVALS.length - 1 ? -10 : 10), PY(r.mean) - 12, ERR, 12, i === INTERVALS.length - 1 ? "right" : "left", 800);
      f.add({ id: `n${i}`, x: PX(i), y: PY(r.mean), r: 16, tap: () => setNi(i) });
    });
    const cur = REUSE[ni];
    grip(ctx, PX(ni), PY(cur.mean), TOKEN, t, f.fresh && !f.reduce);
    if (f.fresh && ni === 0) tag(ctx, T.hint, PX(0) + 20, PY(REUSE[0].mean) - 22, TOKEN, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={640}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.n} <b>{INTERVALS[ni]} {T.every}</b></span>
        <input type="range" min={0} max={INTERVALS.length - 1} step={1} value={ni} onChange={(e) => setNi(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Seven calls, placed by hand                                     */
/* ------------------------------------------------------------------ */

const PRESETS = { three: everyN(3), early: schedOf([0, 1, 2, 3, 4, 5, 6]), best: schedOf(BEST7) };
type Preset = keyof typeof PRESETS | "custom";

export function WhereFig() {
  const T = skipFig.where;
  const sched = useRef<boolean[]>([...PRESETS.three]);
  const [preset, setPreset] = useState<Preset>("three");
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 200) return;
    const wide = w >= 620, s = sched.current, wk = walk(START, s), dev = endDev(wk.xs);
    const P = wide ? plane(14, 14, w * 0.5 - 20, h - 28, ZB) : plane(10, 10, w - 20, h - 262, ZB);
    pathPlane(ctx, P, () => {
      polyline(ctx, pts(P, FULL.xs), GREY, 2.4);
      polyline(ctx, pts(P, wk.xs), INK, 2.2);
      stepDots(ctx, P, wk.xs, wk.fresh, INK);
      endMarks(ctx, P, wk.xs[STEPS], INK);
    });
    tag(ctx, T.start, P.X(START[0]) + 10, P.Y(START[1]) - 10, MUTED, 11.5, "left", 600);
    const x0 = wide ? w * 0.5 + 8 : 12, cw = wide ? w - x0 - 20 : w - 24, y0 = wide ? 34 : P.Y(ZB[2]) + 24;
    tag(ctx, `${T.calls} ${wk.calls} / ${STEPS}`, x0, y0, INK, wide ? 16 : 14, "left", 800);
    tag(ctx, `${T.dev} ${dev.toFixed(3)}`, x0 + (wide ? 0 : cw), y0 + (wide ? 28 : 0), ERR, wide ? 16 : 14, wide ? "left" : "right", 800);

    // the change bars with the call strip under them
    const slot = cw / STEPS, cellY = h - 52, cellH = 26, by = cellY - 10, bh = wide ? Math.min(150, by - y0 - 90) : 96;
    tag(ctx, T.change, x0, by - bh - 14, MUTED, 11.5, "left", 700);
    CHANGE.forEach((c, k) => {
      if (!k) return;
      const hh = (c / MAXC) * bh;
      ctx.fillStyle = s[k] ? INK : rgba(A_COL, 0.25);
      ctx.fillRect(x0 + k * slot + 1.5, by - hh, slot - 3, hh);
    });
    s.forEach((on, k) => {
      const cx = x0 + k * slot;
      box(ctx, cx + 1, cellY, slot - 2, cellH, on ? TOKEN : "#ffffff", on ? TOKEN : "rgba(15,23,42,0.25)", 1, 3);
      if (k > 0) f.add({ id: `c${k}`, x: cx + slot / 2, y: cellY + cellH / 2, w: slot, hh: cellH + 10, tap: () => { sched.current = sched.current.map((v, j) => (j === k ? !v : v)); setPreset("custom"); } });
    });
    [0, 5, 10, 15].forEach((k) => text(ctx, String(k), x0 + (k + 0.5) * slot, cellY + cellH + 12, MUTED, 11, "center", 600));
    const ly = by - bh - 36;
    box(ctx, x0, ly - 6, 12, 12, TOKEN, TOKEN, 1, 2);
    tag(ctx, T.on, x0 + 18, ly, MUTED, 11.5, "left", 600);
    box(ctx, x0 + 64, ly - 6, 12, 12, "#ffffff", "rgba(15,23,42,0.3)", 1, 2);
    tag(ctx, T.off, x0 + 82, ly, MUTED, 11.5, "left", 600);
    if (f.fresh) tag(ctx, T.tap, x0 + cw, wide ? by - bh - 14 : ly, TOKEN, 12, "right", 700);
    const gx = x0 + 9.5 * slot;
    grip(ctx, gx, cellY + cellH / 2, TOKEN, t, f.fresh && !f.reduce);
  });
  const pick = (p: keyof typeof PRESETS) => { sched.current = [...PRESETS[p]]; setPreset(p); };
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.preset}>
        <span>{T.preset}</span>
        {(["three", "early", "best"] as const).map((p) => <button key={p} type="button" className={preset === p ? "on" : ""} onClick={() => pick(p)}>{T[p]}</button>)}
        {preset === "custom" ? <button type="button" className="on">{T.custom}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · CFG: two reused branches, one error the sampler walks with      */
/* ------------------------------------------------------------------ */

const CB: Bounds = [-3.2, 3.2, -2.0, 2.0];
const GUIDED = walk(START, SCHEDULES.all, GUIDE);
const realErr = (k: number) => {
  const e = branchError(GUIDED.xs, k), m = (norm(e.du) + norm(e.dc)) / 2, s = 0.45 / m;
  return { du: e.du.map((v) => v * s), dc: e.dc.map((v) => v * s), mean: m, guided: e.guided };
};
const REAL = { s1: realErr(1), s7: realErr(7) };
const DU0: Vec = [0.55, 0];
const DC0: Vec = [0.5 * Math.cos(0.6), 0.5 * Math.sin(0.6)];

export function CfgFig() {
  const T = skipFig.cfg;
  const du = useRef<Vec>([...DU0]);
  const dc = useRef<Vec>([...DC0]);
  const [preset, setPreset] = useState<"drag" | "s1" | "s7">("drag");
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 200) return;
    const wide = w >= 620, s = GUIDE.s, U = du.current, Cc = dc.current, dp = guidedError(U, Cc, s);
    const a: Vec = [(1 - s) * U[0], (1 - s) * U[1]];
    const P = wide ? plane(14, 14, w * 0.6 - 20, h - 28, CB) : plane(10, 10, w - 20, ((w - 20) * (CB[3] - CB[2])) / (CB[1] - CB[0]), CB);
    ctx.save();
    clipTo(ctx, P);
    paper(ctx, P, 0.5);
    vec(ctx, P, [0, 0], a, rgba(INK, 0.38), 2.4);
    vec(ctx, P, a, [a[0] + s * Cc[0], a[1] + s * Cc[1]], rgba(A_COL, 0.45), 2.4);
    vec(ctx, P, [0, 0], dp, ERR, 3.6);
    vec(ctx, P, [0, 0], U, INK, 3);
    vec(ctx, P, [0, 0], Cc, A_COL, 3);
    ctx.restore();
    const an = Math.hypot(a[0], a[1]) || 1, off: Vec = [(-a[1] / an) * 0.24, (a[0] / an) * 0.24], bc: Vec = [s * Cc[0], s * Cc[1]];
    if (an * P.k > 56) tag(ctx, T.sdu, P.X(a[0] * 0.8 - off[0] * 1.3), P.Y(a[1] * 0.8 - off[1] * 1.3), MUTED, 12, "center", 700);
    if (Math.hypot(bc[0], bc[1]) * P.k > 56) tag(ctx, T.sdc, P.X(a[0] + bc[0] * 0.5 + off[0]), P.Y(a[1] + bc[1] * 0.5 + off[1]), rgba(A_COL, 0.85), 12, "center", 700);
    if (norm(dp) > 0.12) tipLabel(ctx, P, dp, T.dp, ERR, 15, 14);
    tipLabel(ctx, P, U, T.du, INK, 15, 14);
    const cx = P.X(Cc[0]), cy = P.Y(Cc[1]);
    grip(ctx, cx, cy, A_COL, t, f.fresh && !f.reduce);
    tipLabel(ctx, P, Cc, T.dc, A_COL, 15, 22);
    if (f.fresh && preset === "drag") tag(ctx, T.hint, cx + 22, cy - 26, A_COL, 12, "left", 700);
    f.add({
      id: "dc", x: cx, y: cy,
      move: (px, py) => {
        const u = P.U(px), v = P.V(py), l = Math.hypot(u, v);
        if (l > 0.08) { const m = Math.min(l, 0.62) / l; dc.current = [u * m, v * m]; if (preset !== "drag") setPreset("drag"); }
      },
    });

    const mean = (norm(U) + norm(Cc)) / 2, ratio = norm(dp) / mean;
    const x0 = wide ? w * 0.6 + 6 : 12, y0 = wide ? 34 : P.Y(CB[2]) + 22, lh = wide ? 26 : 22;
    tag(ctx, `${T.head}   ${T.formula}`, x0, y0, INK, wide ? 14 : 13, "left", 800);
    tag(ctx, `‖δu‖ ${norm(U).toFixed(2)}   ‖δc‖ ${norm(Cc).toFixed(2)}`, x0, y0 + lh + 4, INK, 13, "left", 600);
    tag(ctx, `${T.mean} ${mean.toFixed(2)}`, x0, y0 + 2 * lh + 4, MUTED, 13, "left", 600);
    tag(ctx, `${T.np} ${norm(dp).toFixed(2)}`, x0, y0 + 3 * lh + 4, ERR, 13.5, "left", 700);
    tag(ctx, `${T.ratio} ${ratio < 0.1 ? ratio.toFixed(3) : ratio.toFixed(2)}${T.times}`, x0, y0 + 4 * lh + 16, ERR, wide ? 26 : 20, "left", 800);
    tag(ctx, `${T.cos} ${cosine(U, Cc).toFixed(2)}`, x0, y0 + 5 * lh + 30, MUTED, 12.5, "left", 600);
    if (preset !== "drag") {
      const r = REAL[preset];
      tag(ctx, `${T.real}: ${T.mean} ${r.mean.toFixed(3)} · ‖δp‖ ${r.guided.toFixed(3)}`, x0, y0 + 6 * lh + 40, MUTED, 11.5, "left", 600);
    }
  });
  const pick = (p: "drag" | "s1" | "s7") => {
    if (p === "drag") { du.current = [...DU0]; dc.current = [...DC0]; }
    else { du.current = [...REAL[p].du]; dc.current = [...REAL[p].dc]; }
    setPreset(p);
  };
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.preset}>
        <span>{T.preset}</span>
        {(["drag", "s1", "s7"] as const).map((p) => <button key={p} type="button" className={preset === p ? "on" : ""} onClick={() => pick(p)}>{T[p]}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · PoSTCache: the gap at each call is handed back to the skipped steps */
/* ------------------------------------------------------------------ */

const SM3 = smoothWalk(START, 3);
const ANCH = SM3.fresh.map((on, k) => (on ? k : -1)).filter((k) => k >= 0);
const lastAnchor = (j: number) => ANCH.filter((a) => a <= j).pop() ?? 0;
const STAIR = SM3.us.map((_, j) => SM3.us[lastAnchor(j)][0]);
const FIXED = SM3.us.map((u) => u[0]);
const TRUTH = FULL.us.map((u) => u[0]);

export function SpreadFig() {
  const T = skipFig.spread;
  const [stage, setStage] = useState(0);
  const an = useRef({ a: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 200) return;
    const A = an.current, dt = clamp(t - A.last, 0, 0.1);
    A.last = t;
    A.a = approach(A.a, stage, dt, f.reduce, 3);
    const a = A.a, wide = w >= 620;
    const x0 = wide ? 70 : 44, x1 = w - 18, y0 = wide ? 40 : 76, y1 = h - 34;
    const all = [...TRUTH, ...STAIR, ...FIXED], lo = Math.min(...all) - 0.12, hi = Math.max(...all) + 0.12;
    const X = (j: number) => x0 + (j / (STEPS - 1)) * (x1 - x0), Y = (v: number) => y1 - ((v - lo) / (hi - lo)) * (y1 - y0);
    seg(ctx, x0, Y(0), x1, Y(0), "rgba(15,23,42,0.25)", 1, [3, 3]);
    text(ctx, "0", x0 - 8, Y(0), MUTED, 11, "right", 600);
    text(ctx, "−1", x0 - 8, Y(-1), MUTED, 11, "right", 600);
    seg(ctx, x0 - 3, Y(-1), x0, Y(-1), MUTED, 1);
    ANCH.forEach((b) => seg(ctx, X(b), y0, X(b), y1, rgba(TOKEN, 0.18), 1));
    [0, 5, 10, 15, 19].forEach((j) => text(ctx, String(j), X(j), y1 + 14, MUTED, 11, "center", 600));
    text(ctx, T.step, x1, y1 + 26, MUTED, 11, "right", 600);
    polyline(ctx, TRUTH.map((v, j) => [X(j), Y(v)]), GREY, 2.2);
    TRUTH.forEach((v, j) => disc(ctx, X(j), Y(v), 2.4, GREY));
    // the stale proposals: a staircase that jumps only at the calls
    const stairPts: [number, number][] = [[X(0), Y(STAIR[0])]];
    for (let j = 1; j < STEPS; j++) { stairPts.push([X(j), Y(STAIR[j - 1])]); stairPts.push([X(j), Y(STAIR[j])]); }
    polyline(ctx, stairPts, rgba(ERR, 1 - 0.55 * a), 2);
    if (a > 0.01) {
      ANCH.forEach((b, i) => {
        if (i === 0) return;
        const p = ANCH[i - 1];
        vec(ctx, ID, [X(b), Y(STAIR[b - 1])], [X(b), Y(lerp(STAIR[b - 1], FIXED[b], a))], rgba(TOKEN, a), 2.2);
        for (let j = p + 1; j < b; j++) vec(ctx, ID, [X(j), Y(STAIR[j])], [X(j), Y(lerp(STAIR[j], FIXED[j], a))], rgba(TOKEN, 0.7 * a), 1.4);
      });
      polyline(ctx, FIXED.map((v, j) => [X(j), Y(lerp(STAIR[j], v, a))]), rgba(TOKEN, a), 2.6);
    }
    ANCH.forEach((b) => disc(ctx, X(b), Y(FIXED[b]), 4.5, TOKEN, "#ffffff", 1.4));
    tag(ctx, T.comp, x0, wide ? 18 : 16, MUTED, 12, "left", 700);
    const items: [string, string, number][] = [[T.truth, GREY, 2.2], [T.stair, ERR, 2]];
    if (stage) items.push([T.fixed, TOKEN, 2.6]);
    const lx = wide ? x1 - 150 : x0;
    items.forEach(([name, col, lw], i) => {
      const yy = (wide ? 24 : 34) + i * 18;
      seg(ctx, lx, yy, lx + 22, yy, col, lw, undefined, "round");
      tag(ctx, name, lx + 30, yy, MUTED, 11.5, "left", 600);
    });
    if (a > 0.5) {
      const b = ANCH[5];
      tag(ctx, T.innov, X(b) + (wide ? 10 : -10), Y((STAIR[b - 1] + FIXED[b]) / 2), TOKEN, 12, wide ? "left" : "right", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={420}>
      <div className="ad-ctl ad-seg" role="group" aria-label={skipFig.spread.stage}>
        <span>{skipFig.spread.stage}</span>
        {skipFig.spread.stages.map((s, i) => <button key={s} type="button" className={stage === i ? "on" : ""} onClick={() => setStage(i)}>{i + 1}. {s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · Re-walk with the corrected answers, for several gaps            */
/* ------------------------------------------------------------------ */

const GAPS = [2, 3, 4, 5, 6];
const SMS = GAPS.map((g) => ({ g, sm: smoothWalk(START, g), study: smoothStudy(g) }));

export function WalkFig() {
  const T = skipFig.walk;
  const [gi, setGi] = useState(1);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 200 || h < 200) return;
    const wide = w >= 620, { g, sm, study } = SMS[gi], fw = sm.forward;
    const P = wide ? plane(14, 14, w * 0.5 - 20, h - 28, ZB) : plane(10, 10, w - 20, h - 262, ZB);
    pathPlane(ctx, P, () => {
      polyline(ctx, pts(P, FULL.xs), GREY, 2.4);
      polyline(ctx, pts(P, fw.xs), ERR, 2);
      polyline(ctx, pts(P, sm.xs), TOKEN, 2.6);
      const ref = FULL.xs[STEPS];
      diamond(ctx, P.X(ref[0]), P.Y(ref[1]), 7, GREY, "#ffffff", 1.4);
      diamond(ctx, P.X(fw.xs[STEPS][0]), P.Y(fw.xs[STEPS][1]), 7, ERR, "#ffffff", 1.4);
      diamond(ctx, P.X(sm.xs[STEPS][0]), P.Y(sm.xs[STEPS][1]), 7, TOKEN, "#ffffff", 1.4);
    });
    const x0 = wide ? w * 0.5 + 8 : 12, cw = wide ? w - x0 - 20 : w - 24, y0 = wide ? 34 : P.Y(ZB[2]) + 24, lh = wide ? 28 : 24;
    const dR = endDev(fw.xs), dF = endDev(sm.xs);
    tag(ctx, `${T.calls} ${sm.calls} / ${STEPS}`, x0, y0, INK, wide ? 16 : 14, "left", 800);
    tag(ctx, `${T.reuse} ${T.dev} ${dR.toFixed(3)}`, x0, y0 + lh, ERR, wide ? 15 : 13.5, "left", 800);
    tag(ctx, `${T.fixed} ${T.dev} ${dF.toFixed(3)}`, x0, y0 + 2 * lh, TOKEN, wide ? 15 : 13.5, "left", 800);
    tag(ctx, `${T.better} ${study.better} / 200`, x0, y0 + 3 * lh + 4, MUTED, 12, "left", 700);
    if (wide) legend(ctx, x0, y0 + 4 * lh + 18, [[T.full, GREY, 2.4], [T.reuse, ERR, 2], [T.fixed, TOKEN, 2.6]]);

    // which steps are calls, and which come after the last call
    const slot = cw / STEPS, cy = h - 54, chh = 26, last = Math.floor((STEPS - 1) / g) * g;
    box(ctx, x0, cy - 20, 12, 12, TOKEN, TOKEN, 1, 2);
    tag(ctx, T.anchors, x0 + 18, cy - 14, MUTED, 11.5, "left", 600);
    box(ctx, x0 + 96, cy - 20, 12, 12, rgba(ERR, 0.16), ERR, 1, 2);
    tag(ctx, T.tail, x0 + 114, cy - 14, MUTED, 11.5, "left", 600);
    for (let k = 0; k < STEPS; k++) {
      const on = k % g === 0, tail = k > last;
      box(ctx, x0 + k * slot + 1, cy, slot - 2, chh, on ? TOKEN : tail ? rgba(ERR, 0.16) : "#ffffff", on ? TOKEN : tail ? ERR : "rgba(15,23,42,0.25)", 1, 3);
    }
    [0, 5, 10, 15].forEach((k) => text(ctx, String(k), x0 + (k + 0.5) * slot, cy + chh + 12, MUTED, 11, "center", 600));
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={545}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.gap} <b>{GAPS[gi]} step</b></span>
        <input type="range" min={0} max={GAPS.length - 1} step={1} value={gi} onChange={(e) => setGi(Number(e.target.value))} />
      </label>
    </Figure>
  );
}
