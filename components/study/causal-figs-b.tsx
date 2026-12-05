"use client";

/** Causal-inference figures for 05 (Berkson, the review as a collider), 06 (do and the backdoor), 07 (propensity weights)
 *  and 08 (the red-plate shortcut, IRM), on the same 국밥집. */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, clipTo, disc, fmt, grip, lerp, paper, plane, rgba, seg, tag, text, textWidth, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { causalFig } from "./causal-essay-copy";
import { C, approach, binCounts, cutMark, edge, gnode, histBars, pc, pp, tween, wrapTag, type GNode } from "./causal-figkit";
import {
  BERK, BERK_C0, ENV_P, KINDS, LEDGER, P_REG, POP, Q_SHAPE, S_MAX, TRUE_ATE, TRUE_EFFECT, adjustCoef, berkStats, fitLine, ipwDraws, ipwWeight, maxWeight, mean, rate,
  regShare, ruleP, sd, shortcutAcc, shortcutRule, weightedArms, type Arm, type Kind, type Node,
} from "./causal-essay-math";

const T0 = causalFig;
type Box = { L: number; R: number; T: number; B: number };

/* ------------------------------------------------------------------ */
/* 05 · Berkson: writing a review is a collider                         */
/* ------------------------------------------------------------------ */

const BK: Bounds = [-3.2, 3.2, -3.2, 3.2];

export function BerksonFig() {
  const T = T0.berk;
  const c = useRef(BERK_C0);
  const [only, setOnly] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 240) return;
    const wide = w >= 620, cc = c.current, st = berkStats(cc);
    const side = h - 24, bx0 = Math.max(16, (w - side - 320) / 2);
    const P = wide ? plane(bx0, 12, side, side, BK) : plane(10, 10, w - 20, h - 120, BK);
    const inn = BERK.filter((p) => p.x + p.y > cc);
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 1);
    // the reviewers' region
    ctx.save(); ctx.fillStyle = "rgba(124,58,237,0.06)"; ctx.beginPath();
    ctx.moveTo(P.X(-3.2), P.Y(cc + 3.2)); ctx.lineTo(P.X(3.2), P.Y(cc - 3.2)); ctx.lineTo(P.X(3.2), P.Y(3.2)); ctx.lineTo(P.X(-3.2), P.Y(3.2)); ctx.closePath(); ctx.fill(); ctx.restore();
    BERK.forEach((p) => {
      const isIn = p.x + p.y > cc;
      if (!isIn && only) return;
      disc(ctx, P.X(p.x), P.Y(p.y), wide ? 3.2 : 2.6, isIn ? rgba(C.z, 0.8) : "rgba(31,36,48,0.25)");
    });
    const fa = fitLine(BERK), fi = fitLine(inn);
    if (!only) seg(ctx, P.X(-3.2), P.Y(fa.a - 3.2 * fa.b), P.X(3.2), P.Y(fa.a + 3.2 * fa.b), "rgba(31,36,48,0.55)", 2, [6, 5]);
    if (inn.length > 3) seg(ctx, P.X(-3.2), P.Y(fi.a - 3.2 * fi.b), P.X(3.2), P.Y(fi.a + 3.2 * fi.b), C.z, 2.6);
    // the review line x + y = c
    seg(ctx, P.X(-3.2), P.Y(cc + 3.2), P.X(3.2), P.Y(cc - 3.2), INK, 1.8, [7, 4]);
    ctx.restore();
    tag(ctx, T.x, P.X(3.15), P.Y(-3.05), MUTED, 12, "right", 700);
    tag(ctx, T.y, P.X(0) + 8, P.Y(3.05), MUTED, 12, "left", 700);
    // handle on the line, where it crosses the diagonal
    const hx = P.X(cc / 2), hy = P.Y(cc / 2);
    grip(ctx, hx, hy, INK, t, f.fresh && !f.reduce);
    if (wide) tag(ctx, T.line, P.X(cc / 2 + 1.55) + 12, P.Y(cc / 2 - 1.55) + 2, INK, 12.5, "left", 700);
    else tag(ctx, T.line, P.X(cc / 2 + 1.75) - 12, P.Y(cc / 2 - 1.75) + 6, INK, 12, "right", 700);
    if (f.fresh) tag(ctx, T.hint, hx - 16, hy + 56, rgba(INK, 0.85), 12, "right", 600);
    f.add({ id: "c", x: hx, y: hy, r: 26, move: (px, py) => { c.current = clamp(P.U(px) + P.V(py), -1.6, 3.0); } });
    // readouts
    const rx = wide ? bx0 + side + 56 : 12, ry = wide ? 44 : h - 92;
    if (wide) {
      tag(ctx, T.everyone(BERK.length), rx, ry, MUTED, 13, "left", 700);
      tag(ctx, `r = ${fmt(st.all, 2)}`, rx, ry + 28, INK, 24, "left", 800);
      tag(ctx, T.inside(st.n), rx, ry + 78, C.z, 13, "left", 700);
      tag(ctx, `r = ${fmt(st.inside, 2)}`, rx, ry + 106, C.z, 24, "left", 800);
      tag(ctx, `${T.line}: x + y > ${cc.toFixed(1)}`, rx, ry + 152, MUTED, 12.5, "left", 600);
    } else {
      tag(ctx, `${T.everyone(BERK.length)}  r = ${fmt(st.all, 2)}`, rx, ry, INK, 13, "left", 800);
      tag(ctx, `${T.inside(st.n)}  r = ${fmt(st.inside, 2)}`, rx, ry + 26, C.z, 13, "left", 800);
      tag(ctx, `${T.line}: x + y > ${cc.toFixed(1)}`, rx, ry + 50, MUTED, 11.5, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.show}>
        <span>{T.show}</span>
        {T.shows.map((n, i) => <button key={n} type="button" className={(i === 1) === only ? "on" : ""} onClick={() => setOnly(i === 1)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06a · seeing vs doing: the heights stay, the widths change           */
/* ------------------------------------------------------------------ */

function serviceGraph(ctx: Ctx, x: number, y: number, gw: number, gh: number, cut: number, wide: boolean) {
  const T = T0.service, r = wide ? 20 : 16;
  const Z: GNode = { x: x + gw / 2, y: y + r + 4, r }, X: GNode = { x: x + r + 4, y: y + gh - r - 16, r }, Y: GNode = { x: x + gw - r - 4, y: y + gh - r - 16, r };
  edge(ctx, Z, Y, INK);
  edge(ctx, X, Y, INK);
  edge(ctx, Z, X, rgba(C.z, 1 - 0.75 * cut), 2.4, cut > 0.5 ? [4, 4] : undefined);
  if (cut > 0.02) cutMark(ctx, Z, X, C.bad, cut);
  gnode(ctx, X, "X", INK, { boxed: cut }); gnode(ctx, Y, "Y", INK); gnode(ctx, Z, "Z", C.z);
  tag(ctx, T.z, Z.x + r + 8, Z.y, C.z, wide ? 12.5 : 11.5, "left", 700);
  tag(ctx, cut > 0.5 ? T.doing : T.x, X.x, X.y + r + 14, cut > 0.5 ? C.bad : MUTED, 12, "center", 700);
  tag(ctx, T.y, Y.x, Y.y + r + 14, MUTED, 12, "center", 600);
  if (cut < 0.5) tag(ctx, T.seeing, (Z.x + X.x) / 2 - 8, (Z.y + X.y) / 2 - 4, rgba(C.z, 0.9), 11, "right", 600);
}

export function DoFig() {
  const T = T0.service;
  const [mode, setMode] = useState(0);
  const tw = useRef(tween(0));
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 240) return;
    const v = approach(tw.current, mode, t, 4.5, f.reduce);
    const wide = w >= 620;
    if (wide) serviceGraph(ctx, 16, 30, w * 0.26, 190, v, wide);
    else serviceGraph(ctx, 12, 6, w * 0.6, 128, v, wide);
    const bx = wide ? w * 0.34 : 12, bw = wide ? w * 0.42 : w - 24, bh = wide ? 92 : 78;
    const rows = wide ? [34, 176] : [176, 300];
    (["A", "B"] as Arm[]).forEach((x, k) => {
      const y = rows[k], mR = lerp(regShare(x), P_REG, v), ws: Record<Kind, number> = { new: 1 - mR, reg: mR };
      tag(ctx, T0.arm[x], bx, y - 14, C[x], wide ? 13.5 : 12, "left", 800);
      let cx = bx;
      KINDS.forEach((z) => {
        const sw = bw * ws[z], r = rate(x, z), fh = bh * r, fsz = wide ? 12.5 : 11.5;
        ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(cx, y, sw - 2, bh); ctx.restore();
        ctx.save(); ctx.fillStyle = rgba(C[x], z === "new" ? 0.45 : 0.8); ctx.fillRect(cx, y + bh - fh, sw - 2, fh); ctx.restore();
        // the height label sits inside the fill when it is tall enough, else just above it
        const full = `${T0.kind[z]} ${pc(r)}`, inside = fh > 24;
        const ly = inside ? y + bh - fh + 14 : y + bh - fh - 10, lc = inside ? "#ffffff" : INK;
        const put = (s: string) => (inside ? text(ctx, s, cx + sw / 2, ly, lc, fsz, "center", 700) : tag(ctx, s, cx + sw / 2, ly, lc, fsz, "center", 700));
        if (textWidth(ctx, full, fsz, 700) + 10 < sw) put(full);
        else if (textWidth(ctx, pc(r), fsz, 700) + 6 < sw) put(pc(r));
        tag(ctx, pc(ws[z], 0), cx + sw / 2, y + bh + 12, MUTED, 11.5, "center", 700);
        cx += sw;
      });
      const area = (1 - mR) * rate(x, "new") + mR * rate(x, "reg");
      if (wide) tag(ctx, pc(area), bx + bw + 18, y + bh / 2, C[x], 24, "left", 800);
      else tag(ctx, pc(area), bx + bw, y - 14, C[x], 16, "right", 800);
    });
    const lx = wide ? bx + bw + 18 : 12, ly = wide ? rows[1] + bh + 4 : h - 34;
    if (wide) {
      tag(ctx, T.height, lx, rows[0] + bh + 30, MUTED, 11.5, "left", 600);
      tag(ctx, T.width, lx, rows[0] + bh + 48, MUTED, 11.5, "left", 600);
      tag(ctx, T.area, lx, ly, MUTED, 11.5, "left", 600);
    } else {
      wrapTag(ctx, `${T.height} · ${T.width}`, lx, ly, w - 24, MUTED, 11, 15, 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={310} hm={440}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        {T.modes.map((n, i) => <button key={n} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06b · which variables to put in the regression                       */
/* ------------------------------------------------------------------ */

const ADJ_NODES: Node[] = ["Z", "M", "C"];
const N_LO = -0.5, N_HI = 1.3;

export function AdjustFig() {
  const T = T0.adjust;
  const [set, setSet] = useState<Node[]>([]);
  const est = useRef(tween(adjustCoef([])));
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 240) return;
    const wide = w >= 620, has = (n: Node) => set.includes(n);
    const e = approach(est.current, adjustCoef(set), t, 6, f.reduce);
    const gx = wide ? 20 : 12, gy = wide ? 34 : 30, gw = wide ? w * 0.48 : w - 24, gh = wide ? h - 64 : 230, r = wide ? 21 : 17;
    const at = (u: number, v: number): GNode => ({ x: gx + u * gw, y: gy + v * gh, r });
    const N: Record<Node, GNode> = { Z: at(0.5, 0.09), X: at(0.08, 0.5), M: at(0.5, 0.36), Y: at(0.92, 0.5), C: at(0.5, 0.86) };
    const green = C.causal, red = C.leak, gray = "rgba(31,36,48,0.22)";
    const backOpen = !has("Z"), medOpen = !has("M"), collOpen = has("C");
    edge(ctx, N.Z, N.X, backOpen ? red : gray, 2.4, backOpen ? undefined : [4, 4]);
    edge(ctx, N.Z, N.Y, backOpen ? red : gray, 2.4, backOpen ? undefined : [4, 4]);
    edge(ctx, N.X, N.M, medOpen ? green : gray, 2.4, medOpen ? undefined : [4, 4]);
    edge(ctx, N.M, N.Y, medOpen ? green : gray, 2.4, medOpen ? undefined : [4, 4]);
    edge(ctx, N.X, N.Y, green, 2.4);
    edge(ctx, N.X, N.C, collOpen ? red : gray, 2.4, collOpen ? undefined : [4, 4]);
    edge(ctx, N.Y, N.C, collOpen ? red : gray, 2.4, collOpen ? undefined : [4, 4]);
    (Object.keys(N) as Node[]).forEach((k) => {
      const n = N[k], tap = ADJ_NODES.includes(k);
      gnode(ctx, n, k, k === "X" || k === "Y" ? INK : C.z, { boxed: has(k) ? 1 : 0 });
      const below = k === "C" || k === "X" || k === "Y";
      if (k === "M") tag(ctx, T.names[k], n.x + r + 8, n.y + (wide ? 0 : -12), MUTED, wide ? 12 : 11, "left", 700);
      else if (k === "Z") tag(ctx, T.names[k], n.x - r - 12, n.y - 6, MUTED, wide ? 12 : 11, "right", 700);
      else tag(ctx, T.names[k], n.x, n.y + (below ? r + 15 : -r - 12), MUTED, wide ? 12 : 11, "center", 700);
      if (tap) f.add({ id: k, x: n.x, y: n.y, r: r + 10, tap: () => setSet((old) => (old.includes(k) ? old.filter((q) => q !== k) : [...old, k])) });
    });
    if (f.fresh) {
      const s = f.reduce ? 0 : 0.5 + 0.5 * Math.sin(t * 3.6);
      disc(ctx, N.Z.x, N.Z.y, r + 8 + 4 * s, null, rgba(C.z, 0.35 + 0.4 * (1 - s)), 1.8);
      if (wide) tag(ctx, T.hint, N.Z.x + r + 16, N.Z.y + 4, rgba(INK, 0.85), 12, "left", 600);
      else tag(ctx, T.hint, 10, 12, rgba(INK, 0.85), 11.5, "left", 600);
    }
    // path list
    const px = wide ? w * 0.54 : 12, py = wide ? 30 : gy + gh + 30, sz = wide ? 12.5 : 11.5, lh = wide ? 23 : 20;
    tag(ctx, T.paths, px, py, INK, wide ? 13 : 12, "left", 800);
    const rows: [string, boolean, boolean][] = [
      [T.kinds.direct, true, true], [T.kinds.viaM, medOpen, true], [T.kinds.back, backOpen, false], [T.kinds.coll, collOpen, false],
    ];
    rows.forEach(([name, open, good], i) => {
      const y = py + (i + 1) * lh;
      const col = open ? (good ? green : red) : MUTED;
      seg(ctx, px, y, px + 22, y, open ? col : "rgba(31,36,48,0.3)", 2.4, open ? undefined : [3, 3]);
      tag(ctx, name, px + 30, y, col, sz, "left", 700);
      tag(ctx, open ? T.open : T.closed, px + (wide ? 190 : 170), y, col, sz, "left", 700);
    });
    // number line of the estimate
    const nl = { L: px + 4, R: wide ? w - 24 : w - 20, y: py + 5 * lh + (wide ? 46 : 40) };
    const X = (v: number) => nl.L + ((v - N_LO) / (N_HI - N_LO)) * (nl.R - nl.L);
    seg(ctx, nl.L, nl.y, nl.R, nl.y, "rgba(15,23,42,0.3)", 1);
    [-0.5, 0, 0.5, 1].forEach((g) => { seg(ctx, X(g), nl.y, X(g), nl.y + 4, "rgba(15,23,42,0.3)", 1); tag(ctx, g.toFixed(1).replace("-", "−"), X(g), nl.y + 14, MUTED, 11, "center", 600); });
    seg(ctx, X(TRUE_EFFECT), nl.y - 30, X(TRUE_EFFECT), nl.y, green, 2, [4, 3]);
    tag(ctx, `${T.truth} ${TRUE_EFFECT.toFixed(2)}`, X(TRUE_EFFECT), nl.y - 38, green, 12, "center", 700);
    const near = Math.abs(e - TRUE_EFFECT) < 0.08, exact = Math.abs(e - TRUE_EFFECT) < 0.005;
    disc(ctx, X(e), nl.y, 7, exact ? green : red);
    tag(ctx, `${T.est} ${fmt(e, 2)}`, X(e) + (near ? -12 : 0), nl.y + (near ? 32 : -18), exact ? green : red, wide ? 14 : 13, near ? "right" : "center", 800);
    tag(ctx, `${T.set}: ${set.length ? [...set].sort().join(", ") : T.none}`, nl.L, nl.y + (wide ? 56 : 50), INK, sz, "left", 700);
  });
  return <Figure canvasRef={ref} props={props} h={330} hm={520} />;
}

/* ------------------------------------------------------------------ */
/* 07a · inverse probability weights: each 손님 speaks for 1/e           */
/* ------------------------------------------------------------------ */

const ARM_GROUPS: Record<Arm, Record<Kind, (0 | 1)[]>> = (() => {
  const arms = weightedArms(0).arms;
  const g: Record<Arm, Record<Kind, (0 | 1)[]>> = { A: { new: [], reg: [] }, B: { new: [], reg: [] } };
  POP.forEach((p, i) => { const x = arms[i]; g[x][p.reg ? "reg" : "new"].push(x === "A" ? p.yA : p.yB); });
  (["A", "B"] as Arm[]).forEach((x) => KINDS.forEach((z) => g[x][z].sort((a, b) => b - a)));
  return g;
})();

export function WeightsFig() {
  const T = T0.weights;
  const [tw8, setTw8] = useState(0);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 240) return;
    const wide = w >= 620, ws = weightedArms(tw8);
    const H = wide ? 72 : 54, p0 = wide ? 7 : 5, x0 = wide ? 20 : 12;
    const rowY = wide ? [40, 172] : [36, 186];
    (["A", "B"] as Arm[]).forEach((x, k) => {
      const y = rowY[k], st = ws[x];
      tag(ctx, `${T0.arm[x]} · ${T.real} ${LEDGER[x].new.n + LEDGER[x].reg.n}${T.people}`, x0, y - 16, C[x], wide ? 13.5 : 12, "left", 800);
      let cx = x0;
      KINDS.forEach((z) => {
        const ys = ARM_GROUPS[x][z], wt = Math.pow(ipwWeight(x, z), tw8), p = p0 * Math.sqrt(wt);
        const rows = Math.max(1, Math.floor(H / p)), cols = Math.ceil(ys.length / rows);
        ctx.save(); ctx.fillStyle = z === "reg" ? "rgba(109,40,217,0.07)" : "rgba(196,181,253,0.16)"; ctx.fillRect(cx - 2, y - 2, cols * p + 4, rows * p + 4); ctx.restore();
        ys.forEach((yy, i) => {
          const c = Math.floor(i / rows), r = i % rows;
          disc(ctx, cx + c * p + p / 2, y + r * p + p / 2, Math.max(1.2, p * 0.38), yy ? C.ok : rgba(C.bad, 0.85));
        });
        const lab = `${T0.kind[z]} ${ys.length}`;
        tag(ctx, lab, cx, y + H + 14, MUTED, 11.5, "left", 700);
        if (tw8 > 0.02) tag(ctx, `×${wt.toFixed(1)}`, cx + Math.max(cols * p, textWidth(ctx, lab, 11.5, 700) + 40), y + H + 14, rgba(INK, Math.min(1, tw8 * 2)), 11.5, "right", 700);
        cx += Math.max(cols * p, textWidth(ctx, lab, 11.5, 700) + (tw8 > 0.02 ? 44 : 4)) + (wide ? 18 : 10);
      });
      const rx = wide ? Math.max(cx + 10, w * 0.66) : x0, ry = wide ? y + 2 : y + H + 40;
      if (wide) {
        tag(ctx, `${T.wsum} ${Math.round(st.w)}`, rx, ry, INK, 12.5, "left", 700);
        tag(ctx, `${T.reg} ${pc(st.regShare, 0)}`, rx, ry + 22, C.reg, 12.5, "left", 700);
        tag(ctx, `${T.rate} ${pc(st.rate)}`, rx, ry + 52, C[x], 22, "left", 800);
      } else {
        tag(ctx, `${T.wsum} ${Math.round(st.w)} · ${T.reg} ${pc(st.regShare, 0)}`, rx, ry, INK, 11.5, "left", 700);
        tag(ctx, `${T.rate} ${pc(st.rate)}`, w - 12, ry, C[x], 15, "right", 800);
      }
    });
    const d = ws.A.rate - ws.B.rate;
    tag(ctx, `${T0.armShort.A} − ${T0.armShort.B} ${pp(d)}`, x0, wide ? h - 16 : h - 38, INK, wide ? 15 : 13, "left", 800);
    if (tw8 > 0.98) tag(ctx, T.per(ipwWeight("A", "new").toFixed(1)), wide ? x0 + 200 : x0, h - 16, MUTED, wide ? 12 : 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={340}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.t} <b>{tw8 === 0 ? T.ts[0] : tw8 === 1 ? T.ts[1] : `(1 / e)^${tw8.toFixed(2)}`}</b></span>
        <input type="range" min={0} max={1} step={0.01} value={tw8} onChange={(e) => setTw8(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07b · overlap: rarer 손님, bigger weights, wider spread              */
/* ------------------------------------------------------------------ */

const O_LO = -0.6, O_HI = 0.7, O_BINS = 65, O_K = 400;

export function OverlapFig() {
  const T = T0.overlap;
  const [s, setS] = useState(1);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 240) return;
    const wide = w >= 620, q = ruleP(s), d = ipwDraws(s, O_K);
    // propensity bars
    const x0 = wide ? 20 : 12, bw = wide ? w * 0.3 : (w - 36) / 2;
    (["reg", "new"] as Kind[]).forEach((z, k) => {
      const y = 22, bx = wide ? x0 + k * (bw + 30) : x0 + k * (bw + 12), pA = q[z];
      tag(ctx, `${T.pA[z]} ${pc(pA, 0)}`, bx, y, INK, wide ? 12.5 : 11, "left", 700);
      ctx.save(); ctx.fillStyle = rgba(C.B, 0.25); ctx.fillRect(bx, y + 12, bw, 12); ctx.fillStyle = C.A; ctx.fillRect(bx, y + 12, bw * pA, 12); ctx.restore();
    });
    const mw = maxWeight(s);
    tag(ctx, `${T.maxW} ${mw.toFixed(1)}`, wide ? w - 20 : x0, wide ? 22 : 64, mw > 20 ? C.bad : INK, wide ? 15 : 13, wide ? "right" : "left", 800);
    // histograms
    const hb: Box = { L: wide ? 40 : 14, R: w - (wide ? 40 : 14), T: wide ? 80 : 122, B: h - (wide ? 72 : 86) };
    const X = (v: number) => hb.L + ((v - O_LO) / (O_HI - O_LO)) * (hb.R - hb.L);
    const cn = binCounts(d.naive, O_LO, O_HI, O_BINS), ci = binCounts(d.ipw, O_LO, O_HI, O_BINS);
    histBars(ctx, cn, hb.L, hb.T, hb.R - hb.L, hb.B - hb.T, Math.max(...cn, 10), "rgba(31,36,48,0.35)");
    histBars(ctx, ci, hb.L, hb.T, hb.R - hb.L, hb.B - hb.T, Math.max(...ci, 10), rgba(C.ok, 0.7));
    seg(ctx, hb.L, hb.B, hb.R, hb.B, "rgba(15,23,42,0.3)", 1);
    const ticks = wide ? [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6] : [-0.4, 0, 0.4];
    ticks.forEach((g) => { seg(ctx, X(g), hb.B, X(g), hb.B + 4, "rgba(15,23,42,0.3)", 1); tag(ctx, pp(g, 0), X(g), hb.B + 14, MUTED, 11, "center", 600); });
    seg(ctx, X(TRUE_ATE), hb.T - 4, X(TRUE_ATE), hb.B, INK, 1.4, [5, 4]);
    tag(ctx, `${T.ate} ${pp(TRUE_ATE)}`, X(TRUE_ATE) + 6, hb.T - 6, INK, 11.5, "left", 700);
    if (wide) tag(ctx, T.draws, hb.R, hb.T - 6, MUTED, 11, "right", 600);
    else wrapTag(ctx, T.draws, hb.L, 88, w - 28, MUTED, 11, 14, 600);
    const ly = h - 40, sz = wide ? 13 : 11.5;
    const nTxt = `${T.naive}  ${T.mean} ${pp(mean(d.naive))} · ${T.sd} ${pp(sd(d.naive)).replace("+", "")}`;
    const iTxt = `${T.ipw}  ${T.mean} ${pp(mean(d.ipw))} · ${T.sd} ${pp(sd(d.ipw)).replace("+", "")}`;
    if (wide) { tag(ctx, nTxt, hb.L, ly + 4, "rgba(31,36,48,0.75)", sz, "left", 700); tag(ctx, iTxt, w / 2 + 10, ly + 4, C.ok, sz, "left", 800); }
    else { tag(ctx, nTxt, hb.L, ly - 6, "rgba(31,36,48,0.75)", sz, "left", 700); tag(ctx, iTxt, hb.L, ly + 14, C.ok, sz, "left", 800); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={320} hm={400}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.s} <b>{s.toFixed(2)}</b></span>
        <input type="range" min={0} max={S_MAX} step={0.05} value={s} onChange={(e) => setS(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08a · a shortcut: the plate colour beats the meat once it is more reliable */
/* ------------------------------------------------------------------ */

const TABLE = "#efe3cf", RED_PLATE = "#c9473c", WHITE_PLATE = "#fbfaf7";
/** A plate seen from above with 수육 (fanned slices with a fat rim) or 순대 (dark round slices) on it. */
function dish(ctx: Ctx, cx: number, cy: number, s: number, red: boolean, meat: boolean) {
  ctx.save();
  // plate
  ctx.fillStyle = "rgba(31,36,48,0.12)";
  ctx.beginPath(); ctx.ellipse(cx + s * 0.03, cy + s * 0.05, s * 0.5, s * 0.36, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = red ? RED_PLATE : WHITE_PLATE;
  ctx.strokeStyle = red ? "#a3352c" : "rgba(31,36,48,0.28)";
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.5, s * 0.36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = red ? "rgba(255,255,255,0.25)" : "rgba(31,36,48,0.1)";
  ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.38, s * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  if (meat) {
    // five overlapping slices of boiled pork: pale pink meat, a creamy fat edge, a thin brown skin line
    for (let i = 0; i < 5; i++) {
      const x = cx - s * 0.24 + i * s * 0.12, y = cy + (i % 2 ? 0.02 : -0.02) * s;
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35);
      ctx.fillStyle = "#e9c4b4"; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.07, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f7ecd9"; ctx.beginPath(); ctx.ellipse(0, -s * 0.13, s * 0.065, s * 0.07, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#9a6b3f"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.07, s * 0.2, 0, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.restore();
    }
  } else {
    // six slices of 순대: dark discs with light specks of glass noodle
    for (let i = 0; i < 6; i++) {
      const x = cx - s * 0.22 + (i % 3) * s * 0.22, y = cy - s * 0.07 + Math.floor(i / 3) * s * 0.15;
      ctx.fillStyle = "#3b2a2e"; ctx.beginPath(); ctx.arc(x, y, s * 0.085, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#1f1518"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = "rgba(240,226,210,0.8)";
      for (const [dx, dy] of [[-0.03, -0.02], [0.025, 0.01], [-0.005, 0.035], [0.03, -0.035]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, s * 0.012, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  ctx.restore();
}

export function ShortcutFig() {
  const T = T0.shortcut;
  const [p, setP] = useState(0.6);
  const [env, setEnv] = useState(0);
  const { ref, props } = useFig((ctx, w) => {
    if (w < 240) return;
    const wide = w >= 620, rule = shortcutRule(p), pTest = env === 0 ? p : env === 1 ? 0.5 : ENV_P.test;
    const gx = wide ? 112 : 60, gap = wide ? 10 : 6, tw = wide ? 150 : (w - gx - gap - 22) / 2, th = wide ? 110 : 104, gy = wide ? 30 : 26;
    T.plateCol.forEach((b, j) => tag(ctx, b, gx + j * (tw + gap) + tw / 2, gy - 12, MUTED, 12, "center", 700));
    T.shapeRow.forEach((s, i) => wrapTag(ctx, s, gx - 10, gy + i * (th + gap) + th / 2 - (wide ? 0 : 8), gx - 14, MUTED, wide ? 12 : 11, 15, 700, "right"));
    // frequencies of the four cells in the branch being looked at
    const testRule = shortcutRule(pTest);
    rule.cells.forEach((c) => {
      const i = c.s ? 0 : 1, j = c.b ? 0 : 1, x = gx + j * (tw + gap), y = gy + i * (th + gap);
      ctx.save(); ctx.fillStyle = TABLE; ctx.fillRect(x, y, tw, th); ctx.restore();
      const disagree = c.s !== c.b;
      if (disagree) { ctx.save(); ctx.strokeStyle = rgba(C.bad, 0.8); ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, tw - 2, th - 2); ctx.restore(); }
      dish(ctx, x + tw * 0.5, y + th * 0.34, Math.min(tw * 0.9, th * 1.05) * 0.62, c.b, c.s);
      const callMeat = c.pMeat > 0.5, tc = testRule.cells.find((q) => q.s === c.s && q.b === c.b)!;
      const right = callMeat ? tc.pMeat : 1 - tc.pMeat;
      text(ctx, `${T.call}: ${callMeat ? T.meat : T.other}`, x + 8, y + th - 30, callMeat ? C.A : C.B, wide ? 13 : 11.5, "left", 800);
      text(ctx, `${T.share} ${pc(tc.freq, 0)} · ${T.hit} ${pc(right, 0)}`, x + (wide ? 8 : 6), y + th - 12, "rgba(31,36,48,0.8)", wide ? 11.5 : 10.5, "left", 600);
    });
    // readouts
    const trainAcc = shortcutAcc(p, p), testAcc = shortcutAcc(p, pTest);
    const rx = wide ? gx + 2 * tw + gap + 40 : 12, ry = wide ? 44 : gy + 2 * th + gap + 30, bwid = wide ? w - rx - 30 : w - 24;
    tag(ctx, rule.usesPlate ? T.usesPlate : T.usesShape, rx, ry, rule.usesPlate ? C.bad : C.ok, wide ? 15 : 13, "left", 800);
    wrapTag(ctx, T.disagree, rx, ry + 20, bwid, MUTED, 11.5, 15, 600);
    const bar = (label: string, v: number, y: number, col: string) => {
      tag(ctx, `${label} ${pc(v, 0)}`, rx, y, col, wide ? 13 : 12, "left", 800);
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.07)"; ctx.fillRect(rx, y + 10, bwid, 10); ctx.fillStyle = col; ctx.fillRect(rx, y + 10, bwid * v, 10);
      ctx.fillStyle = INK; ctx.fillRect(rx + bwid * Q_SHAPE - 1, y + 6, 2, 18); ctx.restore();
    };
    bar(T.trainAcc, trainAcc, ry + (wide ? 56 : 52), INK);
    bar(`${T.testAcc} (${T.envs[env]})`, testAcc, ry + (wide ? 108 : 96), testAcc < Q_SHAPE ? C.bad : C.ok);
    tag(ctx, T.shapeOnly, rx, ry + (wide ? 156 : 136), MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={430}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.p} <b>{pc(p, 0)}</b></span>
        <input type="range" min={0.5} max={0.99} step={0.01} value={p} onChange={(e) => setP(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.env}>
        <span>{T.env}</span>
        {T.envs.map((n, i) => <button key={n} type="button" className={env === i ? "on" : ""} onClick={() => setEnv(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08b · invariance across training branches (the idea behind IRM)      */
/* ------------------------------------------------------------------ */

export function EnvFig() {
  const T = T0.envs;
  const [p2, setP2] = useState(ENV_P.e2);
  const [show, setShow] = useState(false);
  const tw = useRef(tween(0));
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 240) return;
    const sv = approach(tw.current, show ? 1 : 0, t, 5, f.reduce);
    const wide = w >= 620;
    const b: Box = wide ? { L: 64, R: w * 0.58, T: 36, B: h - 40 } : { L: 44, R: w - 20, T: 36, B: h - 190 };
    const xs = [0.12, 0.5, 0.88].map((u) => lerp(b.L, b.R, u)), Y = (v: number) => b.B - v * (b.B - b.T);
    [0, 0.25, 0.5, 0.75, 1].forEach((g) => { seg(ctx, b.L, Y(g), b.R, Y(g), "rgba(15,23,42,0.07)", 1); tag(ctx, pc(g, 0), b.L - 6, Y(g), MUTED, 11, "right", 600); });
    seg(ctx, b.L, b.B, b.R, b.B, "rgba(15,23,42,0.3)", 1);
    T.places.forEach((pl, i) => tag(ctx, pl, xs[i], b.B + 14, i === 2 ? rgba(MUTED, Math.max(0.35, sv)) : MUTED, 12, "center", 700));
    tag(ctx, T.y, b.L - 4, b.T - 20, MUTED, 11.5, "left", 600);
    const shapeV = [Q_SHAPE, Q_SHAPE, Q_SHAPE], bgV = [ENV_P.e1, p2, ENV_P.test];
    const series: [string, number[], string][] = [[T.shape, shapeV, C.ok], [T.bg, bgV, "#b7791f"]];
    series.forEach(([name, vals, col]) => {
      seg(ctx, xs[0], Y(vals[0]), xs[1], Y(vals[1]), col, 2.6, undefined, "round");
      if (sv > 0.02) seg(ctx, xs[1], Y(vals[1]), lerp(xs[1], xs[2], sv), Y(lerp(vals[1], vals[2], sv)), rgba(col, 0.9), 2.2, [6, 4], "round");
      vals.forEach((v, i) => { if (i < 2 || sv > 0.98) disc(ctx, xs[i], Y(v), 6, col); });
      tag(ctx, name, xs[0] - 12, Y(vals[0]) + (name === T.shape ? 12 : -12), col, 12.5, "right", 800);
    });
    // drag the branch-2 point of the plate-colour line
    const hx = xs[1], hy = Y(p2);
    grip(ctx, hx, hy, "#b7791f", t, f.fresh && !f.reduce);
    tag(ctx, pc(p2, 0), hx + 14, hy - 12, "#b7791f", 12.5, "left", 800);
    f.add({ id: "p2", x: hx, y: hy, r: 24, move: (_px, py) => { let v = clamp((b.B - py) / (b.B - b.T), 0.5, 0.99); if (Math.abs(v - ENV_P.e1) < 0.012) v = ENV_P.e1; setP2(Math.round(v * 100) / 100); } });
    // readouts
    const bgInvariant = Math.abs(p2 - ENV_P.e1) < 0.005;
    const kept = bgInvariant ? `${T.shape}${T.and}${T.bg}` : T.shape;
    const irmAcc = bgInvariant && ENV_P.e1 > Q_SHAPE ? ENV_P.test : Q_SHAPE;
    const ermAcc = shortcutAcc((ENV_P.e1 + p2) / 2, ENV_P.test);
    const rx = wide ? w * 0.62 + 10 : 12, ry = wide ? 40 : b.B + 42, sz = wide ? 13 : 12;
    tag(ctx, T.invariant, rx, ry, MUTED, wide ? 12 : 11.5, "left", 600);
    tag(ctx, kept, rx, ry + 22, bgInvariant ? C.bad : C.ok, wide ? 17 : 14, "left", 800);
    tag(ctx, `${T.irm}: ${kept}`, rx, ry + (wide ? 62 : 50), INK, sz, "left", 700);
    tag(ctx, `${T.test} ${pc(irmAcc, 0)}`, rx, ry + (wide ? 84 : 70), irmAcc < Q_SHAPE ? C.bad : C.ok, sz, "left", 800);
    tag(ctx, T.erm, rx, ry + (wide ? 118 : 98), INK, sz, "left", 700);
    tag(ctx, `${T.test} ${pc(ermAcc, 0)}`, rx, ry + (wide ? 140 : 118), ermAcc < Q_SHAPE ? C.bad : C.ok, sz, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={440}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.p2} <b>{pc(p2, 0)}</b></span>
        <input type="range" min={0.5} max={0.99} step={0.01} value={p2} onChange={(e) => setP2(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.showTest}>
        <span>{T.showTest}</span>
        {T.shows.map((n, i) => <button key={n} type="button" className={(i === 1) === show ? "on" : ""} onClick={() => setShow(i === 1)}>{n}</button>)}
      </div>
    </Figure>
  );
}
