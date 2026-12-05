"use client";

/** Skip essay figures for the MoE half: 01 the router's map and the mix, 02 memory against compute, 03 the drift into one expert, 04 MaskMoE. */

import { useRef, useState } from "react";
import {
  INK, MUTED, clamp, clipTo, disc, fmt, grip, hbar, paper, pct, plane, rgba, ruler, seg, tag, text, tipLabel, unit, useFig, vec,
  type Bounds,
} from "./fig-kit";
import { Figure } from "./fig-frame";
import { skipFig } from "./skip-essay-copy";
import { EXP, RED, TOKEN, approach, axisNames, box, diamond, drawRegions, num, pct1, regions, splitBar, vfmt } from "./skip-figkit";
import {
  MIX_EXPERT, MIXTRAL, N_EXP, OCC_TIMES, ROUTER, TOKENS8, TOK_X, X_HOT, X_MILD, balanceAt, destAt, driftAt, logitsAt, norm, route, softmax, sub,
  turnRow, visibleOf, type Rule, type Tok, type Vec,
} from "./skip-math";

const ALL = [0, 1, 2, 3];
const ZERO = [0, 0, 0, 0];

/* ------------------------------------------------------------------ */
/* 01 · Drag the token: the router's four rows score it by dot product  */
/* ------------------------------------------------------------------ */

const RB: Bounds = [-3.3, 3.3, -2.9, 2.9];
const ROUTER_MAP = regions(ROUTER, ZERO, ALL, RB);

export function RouterFig() {
  const T = skipFig.router;
  const x = useRef<Vec>([...X_HOT]);
  const [tok, setTok] = useState<"hot" | "mild" | null>("hot");
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 200) return;
    const wide = w >= 620;
    const P = wide ? plane(14, 14, w * 0.55 - 20, h - 28, RB) : plane(10, 10, w - 20, h - 214, RB);
    const X = x.current, L = logitsAt(X), S = softmax(L), xh = unit(X);
    const chosen = [...ALL].sort((a, b) => L[b] - L[a]).slice(0, 2), W2 = softmax(chosen.map((i) => L[i]));

    ctx.save();
    clipTo(ctx, P);
    drawRegions(ctx, P, ROUTER_MAP, 0.1);
    paper(ctx, P, 1);
    ruler(ctx, P, xh, rgba(TOKEN, 0.45));
    ROUTER.forEach((r, i) => {
      const on = chosen.includes(i), p = r[0] * xh[0] + r[1] * xh[1], foot = [p * xh[0], p * xh[1]];
      seg(ctx, P.X(r[0]), P.Y(r[1]), P.X(foot[0]), P.Y(foot[1]), rgba(EXP[i], on ? 0.7 : 0.3), 1.2, [3, 3]);
      disc(ctx, P.X(foot[0]), P.Y(foot[1]), on ? 4.5 : 3, rgba(EXP[i], on ? 1 : 0.45));
      vec(ctx, P, [0, 0], r, rgba(EXP[i], on ? 1 : 0.42), on ? 3.2 : 2);
    });
    ([["hot", X_HOT], ["mild", X_MILD]] as const).forEach(([k, v]) => {
      if (tok === k) return;
      disc(ctx, P.X(v[0]), P.Y(v[1]), 6, null, rgba(TOKEN, 0.5), 1.4);
      tag(ctx, k === "hot" ? T.hot : T.mild, P.X(v[0]) + 10, P.Y(v[1]) + 1, rgba(TOKEN, 0.75), 11.5, "left", 600);
    });
    vec(ctx, P, [0, 0], X, TOKEN, 3.6);
    ctx.restore();
    axisNames(ctx, P, T.axisX, T.axisY);
    ROUTER.forEach((r, i) => tipLabel(ctx, P, r, `${i + 1}${T.exp}`, rgba(EXP[i], chosen.includes(i) ? 1 : 0.55), 12.5, 13));

    const tx = P.X(X[0]), ty = P.Y(X[1]);
    grip(ctx, tx, ty, TOKEN, t, f.fresh && !f.reduce);
    tipLabel(ctx, P, X, tok ? `x '${tok === "hot" ? T.hot : T.mild}'` : "x", TOKEN, 14, 24);
    if (f.fresh && tok === "hot") tag(ctx, T.hint, wide ? tx + 20 : tx - 16, ty + 26, TOKEN, 12, wide ? "left" : "right", 700);
    f.add({
      id: "x", x: tx, y: ty,
      move: (px, py) => {
        const u = clamp(P.U(px), RB[0] + 0.2, RB[1] - 0.2), v = clamp(P.V(py), RB[2] + 0.2, RB[3] - 0.2);
        if (Math.hypot(u, v) > 0.4) { x.current = [u, v]; if (tok) setTok(null); }
      },
    });

    // the four scores, the shares, and the two that survive
    const x0 = wide ? w * 0.55 + 6 : 12, cw = wide ? w - x0 - 18 : w - 24;
    if (wide) {
      tag(ctx, T.head, x0, 30, INK, 13.5, "left", 700);
      ALL.forEach((i) => {
        const y = 68 + i * 58, on = chosen.includes(i), c = on ? EXP[i] : MUTED;
        tag(ctx, `${i + 1}${T.exp}`, x0, y, c, 13.5, "left", 800);
        tag(ctx, `logit ${fmt(L[i])}`, x0 + 40, y, on ? INK : MUTED, 13, "left", 600);
        tag(ctx, on ? T.top : T.off, x0 + cw, y, c, 12, "right", 700);
        hbar(ctx, x0, y + 13, cw - 56, 10, S[i], rgba(EXP[i], on ? 0.9 : 0.3));
        tag(ctx, pct(S[i]), x0 + cw, y + 18, c, 12.5, "right", 700);
      });
      const yr = 68 + 4 * 58 + 6;
      tag(ctx, T.renorm, x0, yr, INK, 12.5, "left", 700);
      splitBar(ctx, x0, yr + 14, cw, 26, W2, chosen.map((i) => EXP[i]), chosen.map((i) => `${i + 1}${T.exp}`));
      tag(ctx, T.region, x0, h - 18, MUTED, 11.5, "left", 600);
    } else {
      const y0 = P.Y(RB[2]) + 22;
      ALL.forEach((i) => {
        const y = y0 + i * 30, on = chosen.includes(i), c = on ? EXP[i] : MUTED;
        tag(ctx, `${i + 1}${T.exp}`, x0, y, c, 13, "left", 800);
        tag(ctx, fmt(L[i]), x0 + 34, y, on ? INK : MUTED, 12.5, "left", 600);
        hbar(ctx, x0 + 82, y - 5, cw - 82 - 92, 10, S[i], rgba(EXP[i], on ? 0.9 : 0.3));
        tag(ctx, pct(S[i]), x0 + cw - 58, y, c, 12, "right", 700);
        tag(ctx, on ? T.top : T.off, x0 + cw, y, c, 11, "right", 700);
      });
      const yr = y0 + 4 * 30 + 4;
      tag(ctx, T.renorm, x0, yr, INK, 12, "left", 700);
      splitBar(ctx, x0, yr + 12, cw, 24, W2, chosen.map((i) => EXP[i]), chosen.map((i) => `${i + 1}${T.exp}`));
    }
  });
  const pick = (k: "hot" | "mild") => { x.current = [...(k === "hot" ? X_HOT : X_MILD)]; setTok(k); };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={520}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.token}>
        <span>{T.token}</span>
        <button type="button" className={tok === "hot" ? "on" : ""} onClick={() => pick("hot")}>{T.hot} {vfmt(X_HOT)}</button>
        <button type="button" className={tok === "mild" ? "on" : ""} onClick={() => pick("mild")}>{T.mild} {vfmt(X_MILD)}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01, 02 · The chosen experts' outputs laid tip to tail                */
/* ------------------------------------------------------------------ */

const MB: Bounds = [-3.9, 2.9, -2.6, 2.8];

export function MixFig({ withK = false }: { withK?: boolean }) {
  const T = skipFig.mix;
  const [tok, setTok] = useState<"hot" | "mild">("hot");
  const [k, setK] = useState<1 | 2 | 4>(2);
  const anim = useRef<{ w: number[]; o: Vec[]; last: number } | null>(null);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 200) return;
    const wide = w >= 620, x = tok === "hot" ? X_HOT : X_MILD, r = route(x, k);
    if (!anim.current) anim.current = { w: [...r.weights], o: r.outs.map((v) => [...v]), last: t };
    const A = anim.current, dt = clamp(t - A.last, 0, 0.1);
    A.last = t;
    A.w = A.w.map((v, i) => approach(v, r.weights[i], dt, f.reduce, 6));
    A.o = A.o.map((v, i) => [approach(v[0], r.outs[i][0], dt, f.reduce, 6), approach(v[1], r.outs[i][1], dt, f.reduce, 6)]);
    const P = wide ? plane(14, 14, w * 0.55 - 20, h - 28, MB) : plane(10, 10, w - 20, ((w - 20) * (MB[3] - MB[2])) / (MB[1] - MB[0]), MB);

    ctx.save();
    clipTo(ctx, P);
    paper(ctx, P, 1);
    A.o.forEach((o, i) => vec(ctx, P, [0, 0], o, rgba(EXP[i], 0.3), 1.6));
    const order = [...ALL].sort((a, b) => r.weights[b] - r.weights[a] || A.w[b] - A.w[a]).filter((i) => A.w[i] > 0.003);
    let cur: Vec = [0, 0];
    order.forEach((i) => {
      const nx: Vec = [cur[0] + A.w[i] * A.o[i][0], cur[1] + A.w[i] * A.o[i][1]];
      vec(ctx, P, cur, nx, EXP[i], 3);
      cur = nx;
    });
    if (withK) {
      seg(ctx, P.X(cur[0]), P.Y(cur[1]), P.X(r.yAll[0]), P.Y(r.yAll[1]), rgba(RED, 0.8), 1.6, [4, 3]);
      diamond(ctx, P.X(r.yAll[0]), P.Y(r.yAll[1]), 7, "#ffffff", MUTED, 1.8);
    }
    vec(ctx, P, [0, 0], cur, INK, 3.6);
    ctx.restore();
    A.o.forEach((o, i) => tipLabel(ctx, P, o, `E${i + 1}(x)`, rgba(EXP[i], r.chosen.includes(i) ? 0.95 : 0.5), 12, 12));
    tipLabel(ctx, P, cur, T.y, INK, 15, 16);
    if (withK && norm(sub(r.y, r.yAll)) > 0.25) tag(ctx, T.ghost, P.X(r.yAll[0]) + 11, P.Y(r.yAll[1]) + 14, MUTED, 11.5, "left", 600);

    // what was added, and with what weight
    const x0 = wide ? w * 0.55 + 6 : 12, y0 = wide ? 34 : P.Y(MB[2]) + 22, lh = wide ? 27 : 22, fs = wide ? 13 : 12;
    tag(ctx, `${T.token} '${tok === "hot" ? T.hot : T.mild}'  x = ${vfmt(x)}`, x0, y0, INK, wide ? 14 : 13, "left", 700);
    const ranked = [...r.chosen];
    ranked.forEach((i, j) => tag(ctx, `${i + 1}${T.exp}  E${i + 1}(x) = ${vfmt(r.outs[i])}  × ${pct(r.weights[i])}`, x0, y0 + (j + 1) * lh + 4, EXP[i], fs, "left", 700));
    const yy = y0 + (ranked.length + 1) * lh + 14;
    tag(ctx, `${T.out} y = ${vfmt(r.y)}`, x0, yy, INK, wide ? 15 : 13.5, "left", 800);
    if (withK) {
      const dropped = 1 - r.chosen.reduce((s, i) => s + r.shares[i], 0), gap = norm(sub(r.y, r.yAll));
      tag(ctx, `${T.dropped} ${pct1(Math.max(0, dropped))}`, x0, yy + lh, MUTED, fs, "left", 600);
      tag(ctx, `${T.yAll} ${vfmt(r.yAll)}`, x0, yy + 2 * lh, MUTED, fs, "left", 600);
      tag(ctx, `${T.gap} ${gap.toFixed(3)}`, x0, yy + 3 * lh + 6, gap > 0.0005 ? RED : MUTED, wide ? 17 : 15, "left", 800);
    }
    if (wide) tag(ctx, T.faint, x0, h - 22, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={withK ? 400 : 380} hm={withK ? 520 : 410}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.token}>
        <span>{T.token}</span>
        <button type="button" className={tok === "hot" ? "on" : ""} onClick={() => setTok("hot")}>{T.hot}</button>
        <button type="button" className={tok === "mild" ? "on" : ""} onClick={() => setTok("mild")}>{T.mild}</button>
      </div>
      {withK ? (
        <div className="ad-ctl ad-seg" role="group" aria-label={T.k}>
          <span>{T.k}</span>
          {([[1, T.k1], [2, T.k2], [4, T.all]] as const).map(([v, s]) => (
            <button key={v} type="button" className={k === v ? "on" : ""} onClick={() => setK(v)}>{s}</button>
          ))}
        </div>
      ) : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · The warehouse: memory grows with the experts, compute does not  */
/* ------------------------------------------------------------------ */

const N_STEPS = [2, 4, 8, 16, 32, 64];
const PER_EXPERT = MIX_EXPERT * MIXTRAL.layers;
const eok = (v: number) => `${Math.round(v / 1e8).toLocaleString("en-US")}`;
/** k distinct experts for token j: a seeded draw, so the flicker is the same on every visit. */
function picks(j: number, n: number, k: number): number[] {
  let a = (j * 7919 + n * 104729 + k * 13) % 2147483647;
  const out: number[] = [];
  while (out.length < Math.min(k, n)) {
    a = (a * 48271) % 2147483647;
    const e = a % n;
    if (!out.includes(e)) out.push(e);
  }
  return out;
}

export function StoreFig() {
  const T = skipFig.store;
  const [ni, setNi] = useState(2);
  const [k, setK] = useState<1 | 2>(2);
  const seen = useRef<{ key: string; set: Set<number>; tok: number; t0: number }>({ key: "", set: new Set(), tok: -1, t0: 0 });
  const { ref, props } = useFig((ctx, w, h, t) => {
    if (w < 200 || h < 200) return;
    const wide = w >= 620, N = N_STEPS[ni], S = seen.current, key = `${N}-${k}`;
    if (S.key !== key) { S.key = key; S.set = new Set(); S.t0 = t; S.tok = -1; }
    const clock = (t - S.t0) / 0.8, j = Math.floor(clock), phase = clock - j;
    for (let q = S.tok + 1; q <= j; q++) picks(q, N, k).forEach((e) => S.set.add(e));
    S.tok = Math.max(S.tok, j);
    const now = picks(j, N, k), prev = picks(j - 1, N, k);

    tag(ctx, `${T.token} ${j + 1}`, 18, 26, TOKEN, 14, "left", 800);
    tag(ctx, `${T.lit} ${S.set.size} / ${N}`, w - 18, 26, INK, 13, "right", 700);
    const ax = 18, aw = w - 36, ay = 46, ah = h - (wide ? 200 : 236);
    const cols = Math.min(N, wide ? 16 : 8), rows = Math.ceil(N / cols), gap = N > 16 ? 5 : 8;
    const bw = Math.min(wide ? 92 : 70, (aw - (cols - 1) * gap) / cols), bh = Math.min(rows === 1 ? 110 : 64, (ah - (rows - 1) * gap) / rows);
    const gx = ax + (aw - (cols * bw + (cols - 1) * gap)) / 2, gy = ay + (ah - (rows * bh + (rows - 1) * gap)) / 2;
    for (let e = 0; e < N; e++) {
      const bx = gx + (e % cols) * (bw + gap), by = gy + Math.floor(e / cols) * (bh + gap);
      const lit = now.includes(e), was = prev.includes(e) && !lit;
      const fill = lit ? rgba(TOKEN, 0.85) : was ? rgba(TOKEN, 0.4 * (1 - phase)) : S.set.has(e) ? "rgba(15,23,42,0.09)" : "rgba(15,23,42,0.03)";
      box(ctx, bx, by, bw, bh, fill, lit ? TOKEN : "rgba(15,23,42,0.2)", lit ? 1.8 : 1, Math.min(6, bw / 4));
      if (bw >= 24 && bh >= 18) text(ctx, String(e + 1), bx + bw / 2, by + bh / 2, lit ? "#ffffff" : MUTED, bw >= 40 ? 12 : 11, "center", 700);
    }
    tag(ctx, T.cell, 18, ay + ah + 12, MUTED, 11.5, "left", 600);

    // two bars on the same scale: the full track is 64 experts
    const yb = ay + ah + 46, bx = 18, bwid = w - 36, full = 64 * PER_EXPERT;
    const mem = N * PER_EXPERT, used = k * PER_EXPERT;
    tag(ctx, T.mem, bx, yb, INK, 13, "left", 700);
    tag(ctx, `${eok(mem)}${T.unit} · ${T.gb} ${((mem * 2) / 1e9).toFixed(1)}GB`, bx + bwid, yb, INK, 13, "right", 700);
    hbar(ctx, bx, yb + 12, bwid, 14, mem / full, "rgba(31,36,48,0.55)");
    const mx = bx + (bwid * 8) / 64;
    seg(ctx, mx, yb + 8, mx, yb + 30, rgba(INK, 0.6), 1.2);
    tag(ctx, T.mixtral, mx, yb + 38, MUTED, 11, "center", 600);
    const yu = yb + (wide ? 58 : 66);
    tag(ctx, T.used, bx, yu, TOKEN, 13, "left", 700);
    tag(ctx, `${eok(used)}${T.unit}`, bx + bwid, yu, TOKEN, 13, "right", 700);
    hbar(ctx, bx, yu + 12, bwid, 14, used / full, TOKEN);
  });
  return (
    <Figure canvasRef={ref} props={props} h={410} hm={540}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.n} <b>{N_STEPS[ni]}</b></span>
        <input type="range" min={0} max={N_STEPS.length - 1} step={1} value={ni} onChange={(e) => setNi(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.k}>
        <span>{T.k}</span>
        {([1, 2] as const).map((v) => <button key={v} type="button" className={k === v ? "on" : ""} onClick={() => setK(v)}>{v}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · Push the router toward expert 1: its territory swallows the batch */
/* ------------------------------------------------------------------ */

const BB: Bounds = [-2.7, 2.7, -2.7, 2.7];

export function BalanceFig() {
  const T = skipFig.balance;
  const [push, setPush] = useState(0);
  const chips = useRef<{ p: [number, number][]; last: number } | null>(null);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 200) return;
    const wide = w >= 620, b = balanceAt(push);
    const P = wide ? plane(14, 14, 330, h - 28, BB) : plane(10, 10, w - 20, 250, BB);
    ctx.save();
    clipTo(ctx, P);
    drawRegions(ctx, P, regions(ROUTER, [push, 0, 0, 0], ALL, BB), 0.13);
    paper(ctx, P, 1);
    ctx.restore();
    axisNames(ctx, P, T.axisX, T.axisY);
    TOKENS8.forEach((v, i) => {
      const cx = P.X(v[0]), cy = P.Y(v[1]);
      disc(ctx, cx, cy, 11, b.kept[i] ? EXP[b.pick[i]] : "#ffffff", b.kept[i] ? "#ffffff" : RED, 2);
      text(ctx, String(i + 1), cx, cy + 0.5, b.kept[i] ? "#ffffff" : RED, 11.5, "center", 800);
    });
    tag(ctx, T.legend, P.X(BB[0]) + 8, P.Y(BB[2]) - 12, MUTED, 11.5, "left", 600);

    // four bins of two slots; overflow falls into a tray below
    const rx = wide ? 376 : 12, rw = wide ? w - rx - 16 : w - 24, gap = wide ? 14 : 8, bw = (rw - 3 * gap) / 4;
    const y0 = wide ? 30 : P.Y(BB[2]) + 26, slotH = wide ? 26 : 24, boxH = 2 * (slotH + 6) + 6, trayY = y0 + 14 + boxH + 30;
    const targets: [number, number][] = [];
    const used = [0, 0, 0, 0], over = [0, 0, 0, 0];
    b.pick.forEach((e, i) => {
      const bx = rx + e * (bw + gap);
      if (b.kept[i]) { targets[i] = [bx + 6, y0 + 20 + used[e] * (slotH + 6)]; used[e]++; }
      else { const o = over[e]++; targets[i] = [bx + 3 + (o % 2) * (bw / 2), trayY + Math.floor(o / 2) * (slotH + 4)]; }
    });
    if (!chips.current) chips.current = { p: targets.map((p) => [...p] as [number, number]), last: t };
    const C = chips.current, dt = clamp(t - C.last, 0, 0.1);
    C.last = t;
    C.p = C.p.map((p, i) => [approach(p[0], targets[i][0], dt, f.reduce, 8), approach(p[1], targets[i][1], dt, f.reduce, 8)]);
    for (let e = 0; e < N_EXP; e++) {
      const bx = rx + e * (bw + gap);
      tag(ctx, `${e + 1}${T.exp}`, bx + bw / 2, y0, EXP[e], 13, "center", 800);
      box(ctx, bx, y0 + 14, bw, boxH, rgba(EXP[e], 0.06), rgba(EXP[e], 0.5), 1.2);
      tag(ctx, T.slots, bx + bw, y0 + 14 + boxH + 12, MUTED, 11, "right", 600);
    }
    b.pick.forEach((e, i) => {
      const [cx, cy] = C.p[i], kept = b.kept[i], cw = kept ? bw - 12 : bw / 2 - 6;
      box(ctx, cx, cy, cw, slotH, kept ? EXP[e] : "#ffffff", kept ? null : RED, 1.6, 5);
      text(ctx, String(i + 1), cx + cw / 2, cy + slotH / 2 + 0.5, kept ? "#ffffff" : RED, 12, "center", 800);
    });
    const yOver = trayY + 3 * (slotH + 4) + (wide ? 16 : 14);
    if (b.dropped > 0) tag(ctx, `${T.over} (${b.dropped})`, rx, yOver, RED, 12, "left", 700);

    // f and P per expert, then the loss
    const yf = yOver + (wide ? 34 : 30);
    tag(ctx, T.f, rx, yf, TOKEN, 12, "left", 700);
    tag(ctx, T.P, rx + rw, yf, EXP[1], 12, "right", 700);
    for (let e = 0; e < N_EXP; e++) {
      const bx = rx + e * (bw + gap), vw = wide ? 44 : 36;
      hbar(ctx, bx, yf + 14, bw - vw, 10, b.f[e], TOKEN);
      tag(ctx, b.f[e].toFixed(2), bx + bw, yf + 19, TOKEN, 11.5, "right", 700);
      hbar(ctx, bx, yf + 32, bw - vw, 10, b.P[e], EXP[1]);
      tag(ctx, b.P[e].toFixed(2), bx + bw, yf + 37, EXP[1], 11.5, "right", 700);
    }
    const yl = yf + (wide ? 76 : 70);
    tag(ctx, `${T.loss} = ${b.loss.toFixed(3)}`, rx, yl, INK, wide ? 20 : 18, "left", 800);
    if (b.grad > 1e-6) {
      const ax = rx + 6, ay = yl + 26;
      seg(ctx, ax, ay - 7, ax, ay + 6, EXP[0], 2.2, undefined, "round");
      ctx.save(); ctx.fillStyle = EXP[0]; ctx.beginPath(); ctx.moveTo(ax - 5, ay + 3); ctx.lineTo(ax + 5, ay + 3); ctx.lineTo(ax, ay + 10); ctx.closePath(); ctx.fill(); ctx.restore();
      tag(ctx, T.down, ax + 12, ay + 1, MUTED, 12, "left", 600);
    } else tag(ctx, T.even, rx, yl + 26, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={660}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.push} <b>{num(push, 1)}</b></span>
        <input type="range" min={0} max={4} step={0.1} value={push} onChange={(e) => setPush(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · The training clock: the router turns under a rare token          */
/* ------------------------------------------------------------------ */

const KB: Bounds = [-2.2, 2.2, -2.2, 2.6];

export function MaskFig() {
  const T = skipFig.mask;
  const [tok, setTok] = useState<Tok>("rare");
  const [rule, setRule] = useState<Rule>("learned");
  const clock = useRef({ tau: 1, play: false, t0: -1, from: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 200) return;
    const wide = w >= 620, C = clock.current;
    if (C.play) {
      if (C.t0 < 0) C.t0 = t;
      C.tau = f.reduce ? 1 : Math.min(1, C.from + (t - C.t0) / 7);
      if (C.tau >= 1) C.play = false;
    }
    const tau = C.tau, turn = driftAt(tau), x = TOK_X[tok], vis = visibleOf(tok, rule), rows = ROUTER.map((r) => turnRow(r, turn));
    const times = OCC_TIMES[tok], dests = times.map((s) => destAt(tok, rule, s)), name = tok === "rare" ? T.rareName : T.freqName;
    const tlY = h - 34, tlX0 = wide ? 40 : 22, tlX1 = w - (wide ? 40 : 22);
    const P = wide ? plane(14, 14, 330, h - 92, KB) : plane(10, 10, w - 20, 232, KB);

    ctx.save();
    clipTo(ctx, P);
    drawRegions(ctx, P, regions(rows, ZERO, vis, KB), 0.14);
    paper(ctx, P, 1);
    rows.forEach((r, i) => vec(ctx, P, [0, 0], r, rgba(EXP[i], vis.includes(i) ? 0.85 : 0.2), 1.8));
    vec(ctx, P, [0, 0], x, TOKEN, 3.4);
    ctx.restore();
    axisNames(ctx, P, skipFig.router.axisX, skipFig.router.axisY);
    tipLabel(ctx, P, x, `'${name}'`, TOKEN, 14, 14);
    tag(ctx, `${T.turn} ${num(Math.round((turn * 180) / Math.PI), 0)}°`, P.X(KB[0]) + 8, P.Y(KB[2]) - 12, MUTED, 11.5, "left", 600);

    // this moment: logit, mask, weight
    const rx = wide ? 372 : 12, rw = wide ? w - rx - 16 : w - 24, lw = wide ? 62 : 52, cw = (rw - lw) / 4;
    const L = logitsAt(x, ZERO, turn), m = ALL.map((i) => (vis.includes(i) ? 0 : -Infinity));
    const Wt = rule === "hash" ? ALL.map((i) => (i === vis[0] ? 1 : 0)) : softmax(L.map((v, i) => v + (rule === "mask" ? m[i] : 0)));
    const top = Wt.indexOf(Math.max(...Wt));
    const rowsTxt: [string, string[], boolean[]][] = [[T.logit, L.map((v) => fmt(v)), ALL.map(() => rule !== "hash")]];
    if (rule === "mask") rowsTxt.push([T.maskRow, m.map((v) => num(v)), m.map((v) => v === 0)]);
    if (rule === "hash") rowsTxt.push([T.fixed, ALL.map((i) => (i === vis[0] ? `${i + 1}${T.exp}` : "")), ALL.map((i) => i === vis[0])]);
    rowsTxt.push([T.weight, Wt.map((v) => pct(v)), Wt.map((v) => v > 0.001)]);
    const ry = wide ? 26 : P.Y(KB[2]) + 18;
    ALL.forEach((i) => tag(ctx, `${i + 1}${T.exp}`, rx + lw + i * cw + cw / 2, ry, EXP[i], 12, "center", 800));
    rowsTxt.forEach(([label, vals, on], j) => {
      const y = ry + 12 + j * 28;
      tag(ctx, label, rx, y + 12, MUTED, 11.5, "left", 700);
      vals.forEach((s, i) => {
        const hi = j === rowsTxt.length - 1 && i === top;
        box(ctx, rx + lw + i * cw + 2, y, cw - 4, 24, hi ? rgba(EXP[i], 0.18) : on[i] ? "#ffffff" : "rgba(15,23,42,0.05)", hi ? EXP[i] : "rgba(15,23,42,0.16)", hi ? 1.6 : 1, 4);
        text(ctx, s, rx + lw + i * cw + cw / 2, y + 12.5, on[i] ? INK : MUTED, 12, "center", 700);
      });
    });

    // where every occurrence so far went
    const by = ry + 12 + rowsTxt.length * 28 + (wide ? 22 : 18), bh = wide ? 150 : 132, gap = wide ? 12 : 8, bw = (rw - 3 * gap) / 4, dr = Math.min(10, bw / 7.6);
    const counts = [0, 0, 0, 0], seenAt: number[][] = [[], [], [], []];
    dests.forEach((e, o) => { if (times[o] <= tau + 1e-9) { counts[e]++; seenAt[e].push(o); } });
    for (let e = 0; e < N_EXP; e++) {
      const bx = rx + e * (bw + gap), hidden = !vis.includes(e);
      box(ctx, bx, by, bw, bh, hidden ? "rgba(15,23,42,0.04)" : rgba(EXP[e], 0.06), rgba(EXP[e], hidden ? 0.2 : 0.5), 1.2);
      seenAt[e].forEach((o, j) => {
        const px = bx + bw / 2 + ((j % 3) - 1) * 2.4 * dr, py = by + 14 + dr + Math.floor(j / 3) * 2.4 * dr;
        disc(ctx, px, py, dr, EXP[e]);
        text(ctx, String(o + 1), px, py + 0.5, "#ffffff", 10.5, "center", 800);
      });
      tag(ctx, `${counts[e]}${T.times}`, bx + bw / 2, by + bh - 12, counts[e] ? EXP[e] : MUTED, 12.5, "center", 800);
    }
    const people = counts.filter((c) => c > 0).length, most = Math.max(...counts);
    tag(ctx, `${T.experts} ${people}${T.count} · ${T.most} ${most}${T.times}`, rx, by + bh + 20, INK, wide ? 14 : 13, "left", 800);

    // the clock
    const TX = (s: number) => tlX0 + s * (tlX1 - tlX0);
    seg(ctx, tlX0, tlY, tlX1, tlY, "rgba(15,23,42,0.25)", 2, undefined, "round");
    seg(ctx, tlX0, tlY, TX(tau), tlY, rgba(TOKEN, 0.7), 3, undefined, "round");
    tag(ctx, T.clock, tlX0, tlY - 18, MUTED, 11.5, "left", 700);
    tag(ctx, T.start, tlX0, tlY + 16, MUTED, 11, "center", 600);
    tag(ctx, T.end, tlX1, tlY + 16, MUTED, 11, "center", 600);
    times.forEach((s, o) => {
      const done = s <= tau + 1e-9;
      diamond(ctx, TX(s), tlY, 6, done ? EXP[dests[o]] : "#ffffff", done ? "#ffffff" : "rgba(15,23,42,0.35)", 1.4);
    });
    const hx = TX(tau);
    grip(ctx, hx, tlY, TOKEN, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, Math.min(hx - 18, tlX1 - 4), tlY - 22, TOKEN, 12, "right", 700);
    f.add({ id: "clock", x: (tlX0 + tlX1) / 2, y: tlY, w: tlX1 - tlX0 + 28, hh: 34, move: (px) => { C.play = false; C.tau = clamp((px - tlX0) / (tlX1 - tlX0), 0, 1); } });
  });
  const play = () => { clock.current = { tau: 0, play: true, t0: -1, from: 0 }; };
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={620}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.token}>
        <span>{T.token}</span>
        <button type="button" className={tok === "rare" ? "on" : ""} onClick={() => setTok("rare")}>{T.rare}</button>
        <button type="button" className={tok === "freq" ? "on" : ""} onClick={() => setTok("freq")}>{T.freq}</button>
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.rule}>
        <span>{T.rule}</span>
        {(["learned", "hash", "mask"] as const).map((v) => <button key={v} type="button" className={rule === v ? "on" : ""} onClick={() => setRule(v)}>{T[v]}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={play}>{T.play}</button></div>
    </Figure>
  );
}

