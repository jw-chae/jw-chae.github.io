"use client";

/** Stochastic-process figures for 01 (a three-spot Markov chain and its mixing), 02 (random walk, drift against spread)
 *  and 03 (the Brownian limit, quadratic variation). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, lerp, rgba, seg, span, tag, text, textWidth } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { stoFig } from "./sto-essay-copy";
import {
  CHAIN_N, FINE, LEAVE0, P0, PIECES, QV_SEED, WALKERS, WALK_N,
  brownPath, coinPaths, crossover, gpdf, halfLife, hop, lambda2, leaveMatrix, meanStd, mixCurve, rng, smoothPath, stationary, variation, walkColumn, walkPaths,
  type Mat,
} from "./sto-essay-math";
import { C, SPOT_COL, axes, chart, key, newClock, poly, sideBars, sideCurve, tick, useStoFig, wrap } from "./sto-figkit";

const pc = (v: number) => `${Math.round(v * 100)}%`;

/** Quadratic arc with an arrow head at the end. */
function arc(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, bulge: number, color: string, lw: number) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / L) * bulge, cy = my + (dx / L) * bulge;
  const a = Math.atan2(y2 - cy, x2 - cx), head = Math.max(8, lw * 2.6);
  const ex = x2 - Math.cos(a) * head * 0.8, ey = y2 - Math.sin(a) * head * 0.8;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, ex, ey);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45));
  ctx.lineTo(x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  return { lx: 0.25 * x1 + 0.5 * cx + 0.25 * x2, ly: 0.25 * y1 + 0.5 * cy + 0.25 * y2 };
}

/** Sunflower slot k around a centre: particles of one spot pack into a disc whose area grows with their number. */
const slot = (k: number, sp: number) => { const a = k * 2.39996, r = sp * Math.sqrt(k + 0.5); return [Math.cos(a) * r, Math.sin(a) * r]; };
function slots(states: Uint8Array) {
  const c = [0, 0, 0], out = new Uint16Array(states.length);
  for (let i = 0; i < states.length; i++) out[i] = c[states[i]]++;
  return out;
}

/* ------------------------------------------------------------------ */
/* 01a · Three spots, many particles, an editable transition matrix    */
/* ------------------------------------------------------------------ */

type ChainSim = { s: Uint8Array; prev: Uint8Array; n: number; t0: number; last: number; pending: boolean; r: () => number };
const newSim = (start: number): ChainSim => ({ s: new Uint8Array(CHAIN_N).fill(start), prev: new Uint8Array(CHAIN_N).fill(start), n: 0, t0: -9, last: 0, pending: false, r: rng(5) });

export function ChainFig() {
  const T = stoFig.chain;
  const P = useRef<Mat>(P0.map((r) => [...r]));
  const sim = useRef<ChainSim>(newSim(0));
  const playing = useRef(false);
  const [play, setPlay] = useState(false);
  const [start, setStart] = useState(0);
  const [edited, setEdited] = useState(false);
  const { ref, props } = useStoFig((ctx, w, h, t, f) => {
    const S = sim.current, M = P.current, wide = w >= 620;
    if (S.pending || (playing.current && t - S.last > 0.8)) {
      S.prev = S.s.slice();
      hop(S.s, M, S.r);
      S.n++; S.t0 = t; S.last = t; S.pending = false;
    }
    const k = f.reduce ? 1 : span(t - S.t0, 0, 0.5);
    const pi = stationary(M);
    const cnt = [0, 0, 0];
    S.s.forEach((v) => cnt[v]++);

    // ---- the diagram: three spots on the line
    const dx0 = wide ? 16 : 8, dw = wide ? w * 0.57 - 16 : w - 16;
    const R = wide ? 54 : 40, sp = wide ? 2.9 : 2.15;
    const cy = wide ? 168 : 132;
    const xs = [0.17, 0.5, 0.83].map((u) => dx0 + dw * u);
    seg(ctx, dx0, cy, dx0 + dw, cy, "rgba(15,23,42,0.12)", 1);
    // arrows between spots: rightward above, leftward below; −1 ↔ +1 as wide arcs
    const arrows: [number, number][] = [[0, 1], [1, 2], [1, 0], [2, 1], [0, 2], [2, 0]];
    const ca = Math.cos(0.62) * R, sa = Math.sin(0.62) * R, fa = Math.cos(1.1) * R, fs = Math.sin(1.1) * R;
    arrows.forEach(([i, j]) => {
      const p = M[i][j];
      if (p < 0.005) return;
      const right = j > i, far = Math.abs(i - j) === 2;
      const [x1, y1, x2, y2] = far
        ? (right ? [xs[i] + fa, cy - fs, xs[j] - fa, cy - fs] : [xs[i] - fa, cy + fs, xs[j] + fa, cy + fs])
        : (right ? [xs[i] + ca, cy - sa, xs[j] - ca, cy - sa] : [xs[i] - ca, cy + sa, xs[j] + ca, cy + sa]);
      const lw = 1.2 + 8 * p;
      const bulge = -(far ? (wide ? 150 : 104) : wide ? 26 : 18);
      const { lx, ly } = arc(ctx, x1, y1, x2, y2, bulge, rgba(SPOT_COL[i], 0.55), lw);
      tag(ctx, pc(p), lx, ly + (right ? -10 : 10), SPOT_COL[i], wide ? 12 : 11, "center", 700);
    });
    // self loops
    xs.forEach((x, i) => {
      const p = M[i][i];
      if (p < 0.005) return;
      const top = cy - R, lw = 1.2 + 8 * p;
      ctx.save();
      ctx.strokeStyle = rgba(SPOT_COL[i], 0.55); ctx.lineWidth = lw; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x - 14, top + 3); ctx.bezierCurveTo(x - 34, top - (wide ? 46 : 36), x + 34, top - (wide ? 46 : 36), x + 15, top - 1); ctx.stroke();
      ctx.restore();
      const hx = x + 14, hy = top + 4, a = Math.PI * 0.62, hd = Math.max(8, lw * 2.6);
      ctx.save(); ctx.fillStyle = rgba(SPOT_COL[i], 0.55); ctx.beginPath(); ctx.moveTo(hx, hy);
      ctx.lineTo(hx - hd * Math.cos(a - 0.45), hy - hd * Math.sin(a - 0.45)); ctx.lineTo(hx - hd * Math.cos(a + 0.45), hy - hd * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill(); ctx.restore();
      tag(ctx, pc(p), x, top - (wide ? 40 : 31), SPOT_COL[i], wide ? 12 : 11, "center", 700);
    });
    // the spots and their particles
    xs.forEach((x, i) => { disc(ctx, x, cy, R, "rgba(255,255,255,0.9)", rgba(SPOT_COL[i], 0.5), 1.4); });
    const sNow = slots(S.s), sPrev = slots(S.prev);
    for (let i = 0; i < CHAIN_N; i++) {
      const a = slot(sPrev[i], sp), b = slot(sNow[i], sp);
      const x0 = xs[S.prev[i]] + a[0], y0 = cy + a[1], x1 = xs[S.s[i]] + b[0], y1 = cy + b[1];
      const lift = S.prev[i] !== S.s[i] ? Math.sin(Math.PI * k) * (S.s[i] > S.prev[i] ? -26 : 26) : 0;
      ctx.fillStyle = rgba(SPOT_COL[S.s[i]], 0.85);
      ctx.fillRect(lerp(x0, x1, k) - 1.6, lerp(y0, y1, k) + lift - 1.6, 3.2, 3.2);
    }
    // share bars under the spots, with π as a dashed mark
    const by = wide ? h - 30 : cy + R + 112, bh = wide ? 62 : 52, bw = wide ? 46 : 34;
    xs.forEach((x, i) => {
      const fr = cnt[i] / CHAIN_N;
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x - bw / 2, by - bh, bw, bh); ctx.fillStyle = rgba(SPOT_COL[i], 0.75); ctx.fillRect(x - bw / 2, by - bh * fr, bw, bh * fr); ctx.restore();
      seg(ctx, x - bw / 2 - 6, by - bh * pi[i], x + bw / 2 + 6, by - bh * pi[i], INK, 1.6, [4, 3]);
      tag(ctx, pc(fr), x + bw / 2 + 8, by - Math.max(bh * fr, 8), SPOT_COL[i], 12, "left", 800);
      tag(ctx, T.spots[i], x, by + 13, SPOT_COL[i], 12.5, "center", 800);
    });
    tag(ctx, T.barsNote, dx0, by - bh - 14, MUTED, 11.5, "left", 600);

    // ---- the matrix editor: one bar per row
    const ex = wide ? w * 0.6 : 12, ew = wide ? w - ex - 18 : w - 24, ey = wide ? 62 : by + 46, rowH = wide ? 56 : 50;
    tag(ctx, T.rows, ex, ey, INK, 13, "left", 800);
    const lab = wide ? 60 : 54, bx = ex + lab, bwid = ew - lab, bht = 26;
    M.forEach((row, i) => {
      const y = ey + 22 + i * rowH;
      tag(ctx, T.from[i], ex, y + bht / 2, SPOT_COL[i], 12.5, "left", 800);
      let cx = bx;
      row.forEach((p, j) => {
        const sw = bwid * p;
        ctx.save(); ctx.fillStyle = rgba(SPOT_COL[j], 0.78); ctx.fillRect(cx, y, Math.max(0, sw - 1), bht); ctx.restore();
        const s = `${T.to[j]} ${pc(p)}`;
        if (textWidth(ctx, s, 11.5, 700) + 8 < sw) text(ctx, s, cx + sw / 2, y + bht / 2, "#fff", 11.5, "center", 700);
        else if (textWidth(ctx, pc(p), 11, 700) + 4 < sw) text(ctx, pc(p), cx + sw / 2, y + bht / 2, "#fff", 11, "center", 700);
        cx += sw;
      });
      const cuts = [row[0], row[0] + row[1]];
      cuts.forEach((cu, d) => {
        const px = bx + bwid * cu, py = y + bht + 7;
        seg(ctx, px, y - 2, px, y + bht + 2, INK, 1.6);
        grip(ctx, px, py, INK, t, f.fresh && !f.reduce && i === 0 && d === 0);
        f.add({ id: `c${i}${d}`, x: px, y: y + bht / 2 + 6, w: 24, hh: bht + 28, move: (mx) => {
          const v = Math.round(clamp((mx - bx) / bwid, 0, 1) * 100) / 100;
          const r0 = P.current[i], c1 = r0[0], c2 = r0[0] + r0[1];
          const n1 = d === 0 ? Math.min(v, c2) : c1, n2 = d === 1 ? Math.max(v, c1) : c2;
          P.current[i] = [n1, Math.round((n2 - n1) * 100) / 100, Math.round((1 - n2) * 100) / 100];
          if (!edited) setEdited(true);
        } });
      });
    });
    if (f.fresh) tag(ctx, T.hint, bx + bwid * M[0][0] - 18, ey + 22 + bht + 9, INK, 11.5, "right", 600);
    // readouts
    const ry = ey + 22 + 3 * rowH + (wide ? 8 : 4);
    tag(ctx, `${T.step} ${S.n}`, ex, ry, INK, 13, "left", 800);
    tag(ctx, `${T.pi}  ${pi.map((v, i) => `${T.spots[i]} ${pc(v)}`).join(" · ")}`, ex, ry + 22, INK, wide ? 12.5 : 12, "left", 700);
    tag(ctx, `${T.lam} ${fmt(lambda2(M), 3)}`, ex, ry + 42, MUTED, 12, "left", 600);
  });
  const reset = (s: number) => { sim.current = newSim(s); };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={610}>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { sim.current.pending = true; }}>{T.one}</button></div>
      <div className="ad-ctl ad-seg"><button type="button" className={play ? "on" : ""} onClick={() => { playing.current = !play; setPlay(!play); }}>{play ? T.pause : T.play}</button></div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.start}>
        <span>{T.start}</span>
        {[0, 2].map((s) => <button key={s} type="button" className={start === s ? "on" : ""} onClick={() => { setStart(s); reset(s); }}>{T.spots[s]}</button>)}
      </div>
      {edited ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { P.current = P0.map((r) => [...r]); setEdited(false); reset(start); }}>{T.restore}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b · How fast the start is forgotten                                */
/* ------------------------------------------------------------------ */

export function MixFig() {
  const T = stoFig.mix;
  const [l, setL] = useState(LEAVE0);
  const { ref, props } = useStoFig((ctx, w, h) => {
    const wide = w >= 620, P = leaveMatrix(l), pi = stationary(P), lam = lambda2(P), N = 80;
    const cl = mixCurve(P, 0, N), cr = mixCurve(P, 2, N);
    const Cc = wide ? chart(58, 30, w * 0.64 - 58, h - 76, [0, N], [-3, 0]) : chart(50, 30, w - 66, 250, [0, N], [-3, 0]);
    axes(ctx, Cc, { xt: [0, 20, 40, 60, 80], yt: [-3, -2, -1, 0], xf: (v) => `${v}`, yf: (v) => (v === 0 ? "1" : v === -1 ? "0.1" : v === -2 ? "0.01" : "0.001"), xl: T.xl, yl: T.yl });
    const lg = (v: number) => Math.log10(Math.max(1e-4, v));
    poly(ctx, Cc, N + 1, (i) => i, (i) => lg(cl[i]), C.left, 2.4);
    poly(ctx, Cc, N + 1, (i) => i, (i) => lg(cr[i]), C.right, 2.4);
    poly(ctx, Cc, N + 1, (i) => i, (i) => lg(0.1 * cl[0] * Math.pow(lam, i)), "rgba(31,36,48,0.55)", 1.4, [5, 4]);
    tag(ctx, T.fromL, Cc.X(10) + 8, Cc.Y(lg(cl[10])) - 12, C.left, 12, "left", 700);
    tag(ctx, T.fromR, Cc.X(16) + 8, Cc.Y(lg(cr[16])) + 17, C.right, 12, "left", 700);
    // π for this chain
    const px = wide ? w * 0.68 : 16, py = wide ? 40 : Cc.y + Cc.h + 44, pw = wide ? w - px - 20 : w - 32;
    tag(ctx, T.piHead, px, py, INK, 13, "left", 800);
    const bh = wide ? 100 : 70, bw = Math.min(46, pw / 5), gap = (pw - 3 * bw) / 3;
    pi.forEach((v, i) => {
      const x = px + gap / 2 + i * (bw + gap), y0 = py + 18 + bh;
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x, py + 18, bw, bh); ctx.fillStyle = rgba(SPOT_COL[i], 0.8); ctx.fillRect(x, y0 - bh * v, bw, bh * v); ctx.restore();
      tag(ctx, pc(v), x + bw / 2, y0 - bh * v - 10, SPOT_COL[i], 12.5, "center", 800);
      tag(ctx, T.spots[i], x + bw / 2, y0 + 12, SPOT_COL[i], 12, "center", 800);
    });
    const ty = py + 18 + bh + 40;
    tag(ctx, `${T.ratio} ${fmt(pi[2] / pi[0], 2)}`, px, ty, MUTED, 12, "left", 600);
    tag(ctx, `λ₂ = ${fmt(lam, 3)}`, px, ty + 24, INK, 14, "left", 800);
    tag(ctx, `${T.half} ${fmt(halfLife(lam), 1)} ${T.steps}`, px, ty + 46, C.drift, 13, "left", 800);
    key(ctx, px, ty + 70, "rgba(31,36,48,0.55)", T.ref, [5, 4], 11.5);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={560}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.leave} <b>{fmt(l, 2)}</b></span>
        <input type="range" min={0.02} max={0.4} step={0.01} value={l} onChange={(e) => setL(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02a · Many walkers: the spread grows like √n                         */
/* ------------------------------------------------------------------ */

let walkCache: Int16Array | null = null;
const walks = () => (walkCache ??= walkPaths(WALKERS, WALK_N, 0.5, 3));

export function FanFig() {
  const T = stoFig.fan;
  const [n, setN] = useState(100);
  const [play, setPlay] = useState(false);
  const clock = useRef(newClock());
  const nRef = useRef(100);
  const { ref, props } = useStoFig((ctx, w, h, t, f) => {
    const { s, ended } = tick(clock.current, t, 80, WALK_N, nRef.current);
    if (clock.current.on || ended) { const v = Math.round(s); if (v !== nRef.current) { nRef.current = v; setN(v); } }
    if (ended) setPlay(false);
    const ns = nRef.current, wide = w >= 620, A = walks();
    const sideW = wide ? 170 : 92;
    const ch = chart(wide ? 46 : 36, 26, w - (wide ? 46 : 36) - sideW - 16, h - (wide ? 62 : 142), [0, WALK_N], [-65, 65]);
    axes(ctx, ch, { xt: [0, 100, 200, 300, 400], yt: [-60, -40, -20, 0, 20, 40, 60], xf: (v) => `${v}`, yf: (v) => `${v}`, xl: T.xl, zero: true, size: wide ? 11 : 10.5 });
    // the straight line nobody walks
    poly(ctx, ch, 2, (i) => i * 65, (i) => i * 65, rgba(C.drift, 0.55), 1.4, [6, 5]);
    if (wide) tag(ctx, T.straight, ch.X(44) + 8, ch.Y(40), C.drift, 11.5, "left", 600);
    // walkers up to n
    for (let k = 0; k < 40; k++) {
      const o = k * (WALK_N + 1);
      poly(ctx, ch, ns + 1, (j) => j, (j) => A[o + j], rgba(C.part, k === 0 ? 0.9 : 0.22), k === 0 ? 1.6 : 1);
    }
    // √n and 2√n
    [1, 2].forEach((m) => { [1, -1].forEach((sg) => poly(ctx, ch, 101, (i) => (i / 100) * WALK_N, (i) => sg * m * Math.sqrt((i / 100) * WALK_N), m === 1 ? C.noise : rgba(C.noise, 0.45), m === 1 ? 1.8 : 1.2, m === 1 ? [6, 4] : [2, 4])); });
    tag(ctx, "+√n", ch.X(WALK_N) - 4, ch.Y(Math.sqrt(WALK_N)) - 10, C.noise, 11.5, "right", 700);
    tag(ctx, "+2√n", ch.X(WALK_N) - 4, ch.Y(2 * Math.sqrt(WALK_N)) - 10, rgba(C.noise, 0.8), 11.5, "right", 700);
    // scrub line
    const sx = ch.X(ns);
    seg(ctx, sx, ch.y, sx, ch.y + ch.h, INK, 1.4);
    grip(ctx, sx, ch.y + ch.h - 14, INK, t, f.fresh && !f.reduce);
    if (f.fresh) { const rt = ch.x + ch.w - sx < 150; tag(ctx, T.hint, rt ? sx - 16 : sx + 16, ch.y + ch.h - 14, INK, 11.5, rt ? "right" : "left", 600); }
    f.add({ id: "n", x: ch.x + ch.w / 2, y: ch.y + ch.h / 2, w: ch.w + 20, hh: ch.h, move: (px) => { clock.current.want = false; setPlay(false); const v = Math.round(clamp(ch.U(px), 0, WALK_N)); nRef.current = v; setN(v); } });
    // the column at n, sideways
    const x0 = ch.x + ch.w + 6, col = walkColumn(A, WALKERS, WALK_N, ns);
    const lo = ns % 2 === 0 ? -66 : -65, bins = 66;
    const dens = new Array(bins).fill(0);
    col.forEach((v) => { const b = Math.round((v - lo) / 2); if (b >= 0 && b < bins) dens[b] += 1 / WALKERS / 2; });
    const kx = wide ? 1800 : 1000, maxLen = sideW - 10;
    sideBars(ctx, ch.Y, x0, lo - 1, lo - 1 + bins * 2, dens, kx, rgba(C.part, 0.45), maxLen);
    if (ns > 0) sideCurve(ctx, ch.Y, x0, -64, 64, (v) => gpdf(v, 0, ns), kx, C.noise, 1.6, undefined, maxLen);
    const ms = meanStd(col);
    const rx = wide ? x0 + 4 : ch.x, ry = wide ? 28 : ch.y + ch.h + 40;
    tag(ctx, `n = ${ns}`, rx, ry, INK, 13.5, "left", 800);
    tag(ctx, `${T.spread} ${fmt(ms.std, 2)}`, rx, ry + 20, C.part, 12.5, "left", 700);
    tag(ctx, `√n = ${fmt(Math.sqrt(ns), 1)}`, rx, ry + 40, C.noise, 12.5, "left", 700);

  });
  const toggle = () => {
    const c = clock.current;
    if (play) { c.want = false; setPlay(false); return; }
    c.from = nRef.current >= WALK_N ? 0 : nRef.current; c.want = true; c.on = false;
    setPlay(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={440}>
      <div className="ad-ctl ad-seg"><button type="button" className={play ? "on" : ""} onClick={toggle}>{play ? T.pause : T.play}</button></div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.n} <b>{n}</b></span>
        <input type="range" min={0} max={WALK_N} step={1} value={n} onChange={(e) => { clock.current.want = false; setPlay(false); nRef.current = Number(e.target.value); setN(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02b · A slight lean: the drift grows like n, the spread like √n     */
/* ------------------------------------------------------------------ */

const driftCache = new Map<number, Int16Array>();
const driftWalks = (p: number) => { let a = driftCache.get(p); if (!a) { a = walkPaths(30, WALK_N, p, 4); driftCache.set(p, a); } return a; };

export function DriftFig() {
  const T = stoFig.drift;
  const [p, setP] = useState(0.55);
  const { ref, props } = useStoFig((ctx, w, h) => {
    const wide = w >= 620, A = driftWalks(p), N = WALK_N;
    const mean = (n: number) => (2 * p - 1) * n, sd = (n: number) => 2 * Math.sqrt(p * (1 - p) * n);
    const top = Math.max(70, mean(N) + 2 * sd(N) + 10);
    const ch = wide ? chart(50, 26, w * 0.66 - 50, h - 64, [0, N], [-70, top]) : chart(40, 26, w - 56, h - 200, [0, N], [-70, top]);
    const step = top > 150 ? 50 : 20, yt: number[] = [];
    for (let v = Math.ceil(-70 / step) * step; v <= top; v += step) yt.push(v);
    axes(ctx, ch, { xt: [0, 100, 200, 300, 400], yt, xf: (v) => `${v}`, yf: (v) => `${v}`, xl: T.xl, zero: true });
    // the band: mean ± spread
    ctx.save();
    ctx.fillStyle = rgba(C.noise, 0.1);
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) { const n = (i / 100) * N; const px = ch.X(n), py = ch.Y(mean(n) + sd(n)); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    for (let i = 100; i >= 0; i--) { const n = (i / 100) * N; ctx.lineTo(ch.X(n), ch.Y(mean(n) - sd(n))); }
    ctx.closePath(); ctx.fill(); ctx.restore();
    for (let k = 0; k < 30; k++) { const o = k * (N + 1); poly(ctx, ch, N + 1, (j) => j, (j) => A[o + j], rgba(C.part, 0.25), 1); }
    poly(ctx, ch, 2, (i) => i * N, (i) => mean(i * N), C.drift, 2.6);
    [1, -1].forEach((sg) => poly(ctx, ch, 101, (i) => (i / 100) * N, (i) => mean((i / 100) * N) + sg * sd((i / 100) * N), C.noise, 1.4, [5, 4]));
    tag(ctx, T.meanLine, ch.X(N) - 6, ch.Y(mean(N)) + (p > 0.505 ? 16 : -14), C.drift, 12, "right", 700);
    const ns = crossover(p);
    if (ns <= N) {
      seg(ctx, ch.X(ns), ch.y, ch.X(ns), ch.y + ch.h, INK, 1.3, [3, 3]);
      tag(ctx, `n* ≈ ${Math.round(ns)}`, ch.X(ns) + 6, ch.y + 14, INK, 12.5, "left", 800);
    }
    // the two numbers at n = 400, as bars
    const bx = wide ? w * 0.7 : 16, by = wide ? 44 : ch.y + ch.h + 42, bw = wide ? w - bx - 24 : w - 32, sc = bw / Math.max(160, mean(N), sd(N));
    tag(ctx, T.at, bx, by, INK, 13, "left", 800);
    const rows = [{ v: mean(N), c: C.drift, l: T.lean }, { v: sd(N), c: C.noise, l: T.spread }];
    rows.forEach((r, i) => {
      const y = by + 22 + i * 46;
      tag(ctx, `${r.l} ${fmt(r.v, 1)}`, bx, y, r.c, 12.5, "left", 700);
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(bx, y + 10, bw, 12); ctx.fillStyle = r.c; ctx.fillRect(bx, y + 10, Math.max(1, r.v * sc), 12); ctx.restore();
    });
    const ny = by + 22 + 2 * 46 + 4;
    if (wide) wrap(ctx, ns <= N ? T.cross : ns === Infinity ? T.none : T.later, bx, ny, bw, MUTED, 12, 17, 600);
    else tag(ctx, ns <= N ? `n* ≈ ${Math.round(ns)}` : "", bx, ny, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={480}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.p} <b>{fmt(p, 2)}</b></span>
        <input type="range" min={0.5} max={0.7} step={0.01} value={p} onChange={(e) => setP(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03a · Shrinking the steps: Δt or √Δt                                 */
/* ------------------------------------------------------------------ */

const limitCache = new Map<string, Float32Array>();
const limitPaths = (n: number, root: boolean) => {
  const k = `${n}-${root}`;
  let a = limitCache.get(k);
  if (!a) { a = coinPaths(400, n, root ? Math.sqrt(1 / n) : 1 / n, 9); limitCache.set(k, a); }
  return a;
};

export function LimitFig() {
  const T = stoFig.limit;
  const [lv, setLv] = useState(2);
  const [root, setRoot] = useState(false);
  const { ref, props } = useStoFig((ctx, w, h) => {
    const wide = w >= 620, n = PIECES[lv], A = limitPaths(n, root), hstep = root ? Math.sqrt(1 / n) : 1 / n;
    const ch = wide ? chart(46, 22, w * 0.66 - 46, h - 58, [0, 1], [-3, 3]) : chart(36, 22, w - 52, h - 170, [0, 1], [-3, 3]);
    axes(ctx, ch, { xt: [0, 0.25, 0.5, 0.75, 1], yt: [-3, -2, -1, 0, 1, 2, 3], xf: (v) => `${v}`, yf: (v) => `${v}`, xl: T.xl, zero: true });
    if (root) [1, 2].forEach((m) => [1, -1].forEach((sg) => poly(ctx, ch, 101, (i) => i / 100, (i) => sg * m * Math.sqrt(i / 100), m === 1 ? C.noise : rgba(C.noise, 0.45), m === 1 ? 1.6 : 1.1, m === 1 ? [6, 4] : [2, 4])));
    for (let k = 1; k < 40; k++) { const o = k * (n + 1); poly(ctx, ch, n + 1, (j) => j / n, (j) => A[o + j], rgba(C.part, 0.22), 1); }
    poly(ctx, ch, n + 1, (j) => j / n, (j) => A[j], INK, 1.5);
    if (root) tag(ctx, "±√t", ch.X(1) - 4, ch.Y(1) - 10, C.noise, 11.5, "right", 700);
    const ends = Array.from({ length: 400 }, (_, k) => A[k * (n + 1) + n]);
    const sd = meanStd(ends).std;
    const rx = wide ? w * 0.7 : 16, ry = wide ? 40 : ch.y + ch.h + 36;
    const lines: [string, string, number][] = [
      [`n = ${n} · Δt = 1/${n}`, INK, 13.5],
      [`${T.stepSize} ${root ? "√Δt" : "Δt"} = ${fmt(hstep, hstep < 0.01 ? 4 : 3)}`, MUTED, 12.5],
      [`${T.end} ${fmt(sd, 2)}`, C.part, 13],
      [`${T.slope} ${fmt(hstep * n, root ? 0 : 1)}`, C.drift, 13],
    ];
    lines.forEach(([s, c, z], i) => tag(ctx, s, rx, ry + i * (wide ? 26 : 21), c, wide ? z : 12, "left", 700));
    if (wide) wrap(ctx, root ? T.noteRoot : T.noteLin, rx, ry + 4 * 26 + 8, w - rx - 20, MUTED, 12, 17, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={440}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.size}>
        <span>{T.size}</span>
        <button type="button" className={root ? "on" : ""} onClick={() => setRoot(true)}>√Δt</button>
        <button type="button" className={!root ? "on" : ""} onClick={() => setRoot(false)}>Δt</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.pieces} <b>{PIECES[lv]}</b></span>
        <input type="range" min={0} max={PIECES.length - 1} step={1} value={lv} onChange={(e) => setLv(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03b · Quadratic variation: Σ(ΔW)² → t                               */
/* ------------------------------------------------------------------ */

let qvCache: { W: Float64Array; S: Float64Array } | null = null;
const qvPaths = () => (qvCache ??= { W: brownPath(QV_SEED), S: smoothPath() });

export function QvFig() {
  const T = stoFig.qv;
  const [k, setK] = useState(4);
  const [brown, setBrown] = useState(true);
  const { ref, props } = useStoFig((ctx, w, h) => {
    const wide = w >= 620, n = 2 ** k, { W, S } = qvPaths(), X = brown ? W : S;
    const L = wide ? 50 : 40, R = wide ? w * 0.68 : w - 14;
    const top = chart(L, 24, R - L, wide ? h * 0.42 : 150, [0, 1], [-1.6, 1.3]);
    const bot = chart(L, top.y + top.h + 46, R - L, wide ? h - top.h - 104 : 140, [0, 1], [0, 1.6]);
    axes(ctx, top, { xt: [0, 0.5, 1], yt: [-1, 0, 1], yf: (v) => `${v}`, zero: true });
    tag(ctx, brown ? T.pathB : T.pathS, top.x + 6, top.y + 12, INK, 12, "left", 700);
    poly(ctx, top, FINE + 1, (j) => j / FINE, (j) => X[j], brown ? INK : C.noise, 1.1);
    if (n <= 512) {
      const s = FINE / n;
      poly(ctx, top, n + 1, (i) => i / n, (i) => X[i * s], C.drift, 1.8);
      if (n <= 64) for (let i = 0; i <= n; i++) disc(ctx, top.X(i / n), top.Y(X[i * s]), 2.6, C.drift);
    }
    // running sum of squared increments
    axes(ctx, bot, { xt: [0, 0.25, 0.5, 0.75, 1], yt: [0, 0.5, 1, 1.5], xf: (v) => `${v}`, yf: (v) => `${v}`, xl: "t" });
    tag(ctx, T.sumHead, bot.x + 6, bot.y - 12, INK, 12, "left", 700);
    poly(ctx, bot, 2, (i) => i, (i) => i, "rgba(31,36,48,0.6)", 1.4, [5, 4]);
    tag(ctx, T.diag, bot.X(0.62), bot.Y(0.62) - 12, MUTED, 11.5, "right", 600);
    const s = FINE / n;
    ctx.save();
    ctx.beginPath(); ctx.rect(bot.x, bot.y, bot.w, bot.h); ctx.clip();
    ctx.strokeStyle = C.drift; ctx.lineWidth = 2; ctx.beginPath();
    let acc = 0;
    ctx.moveTo(bot.X(0), bot.Y(0));
    for (let i = 0; i < n; i++) { const d = X[(i + 1) * s] - X[i * s]; ctx.lineTo(bot.X((i + 1) / n), bot.Y(acc)); acc += d * d; ctx.lineTo(bot.X((i + 1) / n), bot.Y(acc)); }
    ctx.stroke(); ctx.restore();
    const v = variation(X, n);
    const rx = wide ? R + 26 : L, ry = wide ? 44 : bot.y + bot.h + 34;
    tag(ctx, `n = ${n}`, rx, ry, INK, 13.5, "left", 800);
    tag(ctx, `Σ(ΔX)² = ${fmt(v.sq, 3)}`, rx, ry + (wide ? 28 : 22), C.drift, wide ? 15 : 13, "left", 800);
    tag(ctx, `Σ|ΔX| = ${fmt(v.ab, 2)}`, wide ? rx : rx + 150, ry + (wide ? 54 : 22), MUTED, wide ? 13 : 12.5, "left", 700);
    if (wide) wrap(ctx, brown ? T.noteB : T.noteS, rx, ry + 86, w - rx - 18, MUTED, 12, 17, 600);
    if (acc > 1.6) tag(ctx, `↑ ${fmt(acc, 2)}`, bot.X(1) - 4, bot.y + 12, C.drift, 12, "right", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={450}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.which}>
        <span>{T.which}</span>
        <button type="button" className={brown ? "on" : ""} onClick={() => setBrown(true)}>{T.b}</button>
        <button type="button" className={!brown ? "on" : ""} onClick={() => setBrown(false)}>{T.s}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.pieces} <b>{2 ** k}</b></span>
        <input type="range" min={1} max={12} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
      </label>
    </Figure>
  );
}
