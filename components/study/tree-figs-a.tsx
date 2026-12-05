"use client";

/** Trees essay figures for 01 (one split, impurity), 02 (depth, pruning) and 03 (bootstrap, bagging, random forest). */

import { useMemo, useRef, useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, rgba, seg, tag } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { treeFig } from "./tree-essay-copy";
import {
  ALL, DEPTHS, FULL, MAX_DEPTH, PRUNE, PROBE, ROOT, TRAIN, askText, bagTree, boxes, entropy, getForest, getVarStats, gini, misclass,
  predict, splitStat, varOfMean, type Imp, type TNode,
} from "./tree-essay-math";
import { C, HI, LO, XT, chart, classCol, cuts, dots, drawTree, minus, poly, row, shade, tableAxes, tablePlane, tint, useTreeFig, wrap, type TP } from "./tree-figkit";

const pct1 = (v: number) => `${(v * 100).toFixed(1)}%`;
/** Thresholds sit between two days' values; the question reads "≤ the largest value on the yes side". */
const askAt = askText;
const ask = (n: TNode) => askAt(n.feat, n.thr);
const leafCounts = (n: TNode) => `${Math.round(n.value * n.n)}/${n.n}`;

/** The probe day, drawn as a ringed marker. */
function probeMark(ctx: Ctx, P: TP, label: string | null, t: number) {
  const x = P.X(PROBE[0]), y = P.Y(PROBE[1]);
  disc(ctx, x, y, 9 + 1.2 * Math.sin(t * 3), "rgba(194,115,0,0.18)", C.gold, 2);
  disc(ctx, x, y, 3, C.gold);
  if (label) tag(ctx, label, x + 13, y - 12, C.gold, 12, "left", 700);
}

/* ------------------------------------------------------------------ */
/* 01a · Drag one question across the table                             */
/* ------------------------------------------------------------------ */

export function SplitFig() {
  const T = treeFig.split;
  const [feat, setFeat] = useState(1);
  const thr = useRef<number[]>([13.5, 3.85]);
  const [, setMoved] = useState(false);
  const curves = useMemo(() => [0, 1].map((f) => {
    const lo = f === 0 ? LO[0] : LO[1], hi = f === 0 ? HI[0] : HI[1];
    return Array.from({ length: 241 }, (_, k) => { const th = lo + ((hi - lo) * k) / 240; return [th, splitStat(TRAIN, ALL, f, th).gain] as [number, number]; });
  }), []);
  const { ref, props } = useTreeFig((ctx, w, h, t, fr) => {
    const wide = w >= 620;
    const P = wide ? tablePlane(54, 28, w * 0.5 - 66, h - 72) : tablePlane(44, 26, w - 58, 236);
    tableAxes(ctx, P, T.xl, T.yl);
    const th = thr.current[feat], s = splitStat(TRAIN, ALL, feat, th);
    const majL = s.pL >= 0.5 ? 1 : 0, majR = s.pR >= 0.5 ? 1 : 0;
    // tint the yes / no sides by their majority
    ctx.save();
    ctx.beginPath(); ctx.rect(P.x, P.y, P.w, P.h); ctx.clip();
    if (feat === 0) {
      ctx.fillStyle = rgba(classCol(majL), 0.07); ctx.fillRect(P.x, P.y, P.X(th) - P.x, P.h);
      ctx.fillStyle = rgba(classCol(majR), 0.07); ctx.fillRect(P.X(th), P.y, P.x + P.w - P.X(th), P.h);
    } else {
      ctx.fillStyle = rgba(classCol(majL), 0.07); ctx.fillRect(P.x, P.Y(th), P.w, P.y + P.h - P.Y(th));
      ctx.fillStyle = rgba(classCol(majR), 0.07); ctx.fillRect(P.x, P.y, P.w, P.Y(th) - P.y);
    }
    ctx.restore();
    dots(ctx, P, TRAIN.X, TRAIN.y);
    const lx = feat === 0 ? P.X(th) : P.x + P.w, ly = feat === 0 ? P.y : P.Y(th);
    if (feat === 0) seg(ctx, P.X(th), P.y, P.X(th), P.y + P.h, C.gold, 2.6);
    else seg(ctx, P.x, P.Y(th), P.x + P.w, P.Y(th), C.gold, 2.6);
    grip(ctx, lx, ly, C.gold, t, fr.fresh && !fr.reduce);
    if (fr.fresh) tag(ctx, T.hint, feat === 0 ? lx + 16 : lx - 16, feat === 0 ? ly + 18 : ly - 20, C.gold, 12, feat === 0 ? "left" : "right", 700);
    const setTh = (v: number) => { thr.current[feat] = clamp(v, LO[feat] + 0.1, HI[feat] - 0.1); setMoved(true); };
    fr.add(feat === 0
      ? { id: "line", x: P.X(th), y: P.y + P.h / 2, w: 30, hh: P.h, move: (px) => setTh(P.U(px)) }
      : { id: "line", x: P.x + P.w / 2, y: P.Y(th), w: P.w, hh: 30, move: (_px, py) => setTh(P.V(py)) });
    // the yes side sits below or left of the line
    // name the two sides right next to the line
    if (feat === 0) {
      tag(ctx, T.yes, P.X(th) - 7, P.y + P.h - 12, MUTED, 11.5, "right", 700);
      tag(ctx, T.no, P.X(th) + 7, P.y + P.h - 12, MUTED, 11.5, "left", 700);
    } else {
      tag(ctx, T.yes, P.x + 8, P.Y(th) + 12, MUTED, 11.5, "left", 700);
      tag(ctx, T.no, P.x + 8, P.Y(th) - 11, MUTED, 11.5, "left", 700);
    }

    // panel: the question, both sides, the gain, and the gain over every threshold
    const x0 = wide ? w * 0.5 + 10 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 34 : P.y + P.h + 44;
    tag(ctx, `${askAt(feat, th)} ?`, x0, y, C.gold, wide ? 18 : 16, "left", 800);
    y += wide ? 30 : 26;
    const side = (lab: string, n: number, pos: number, g: number, yy: number) => {
      tag(ctx, lab, x0, yy, INK, 12.5, "left", 700);
      tag(ctx, `${T.rich} ${pos} · ${T.cheap} ${n - pos}`, x0 + 58, yy, MUTED, 12.5, "left", 600);
      tag(ctx, `Gini ${fmt(g, 3)}`, x0 + pw, yy, INK, 12.5, "right", 800);
    };
    side(T.yes, s.nL, s.posL, s.iL, y);
    side(T.no, s.nR, s.posR, s.iR, y + 22);
    y += 50;
    row(ctx, x0, y, pw, T.parent, fmt(s.iP, 3));
    row(ctx, x0, y + 20, pw, T.child, fmt(s.child, 3));
    tag(ctx, T.gain, x0, y + 46, INK, 13.5, "left", 800);
    tag(ctx, fmt(s.gain, 3), x0 + pw, y + 46, C.gold, wide ? 22 : 18, "right", 800);
    y += 82;
    const best = ROOT.per[feat];
    const ch = wide ? h - y - 34 : h - y - 34;
    const lo = LO[feat], hi = HI[feat];
    const Ch = chart(ctx, x0 + 26, y, pw - 30, ch, { x0: lo, x1: hi, y0: 0, y1: 0.32, yt: [0, 0.1, 0.2, 0.3], xt: XT[feat], yl: T.curve, fy: (v) => fmt(v, 1), fx: minus });
    poly(ctx, curves[feat].map(([a, b]) => [Ch.X(a), Ch.Y(b)]), rgba(INK, 0.75), 1.6);
    disc(ctx, Ch.X(best.thr), Ch.Y(best.gain), 4, INK);
    tag(ctx, `${T.best} ${askAt(feat, best.thr)}`, Ch.X(best.thr) + (best.thr > (lo + hi) / 2 ? -8 : 8), Ch.Y(best.gain) - 2, INK, 11.5, best.thr > (lo + hi) / 2 ? "right" : "left", 700);
    seg(ctx, Ch.X(th), Ch.y, Ch.X(th), Ch.y + Ch.h, rgba(C.gold, 0.7), 1.4, [3, 3]);
    disc(ctx, Ch.X(th), Ch.Y(s.gain), 5, C.gold, "#ffffff", 1.5);
    fr.add({ id: "chart", x: Ch.x + Ch.w / 2, y: Ch.y + Ch.h / 2, w: Ch.w, hh: Ch.h, move: (px) => setTh(Ch.U(px)) });
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.featName}>
        <span>{T.featName}</span>
        {[1, 0].map((f) => <button key={f} type="button" className={feat === f ? "on" : ""} onClick={() => setFeat(f)}>{T.feats[f]}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b · Gain is the gap between a concave curve and its chord           */
/* ------------------------------------------------------------------ */

const IMPS: Imp[] = ["gini", "entropy", "error"];
const impF = (k: Imp) => (k === "gini" ? gini : k === "entropy" ? entropy : misclass);

export function ConcaveFig() {
  const T = treeFig.concave;
  const [kind, setKind] = useState(0);
  // the child we drag is the pure one (the 13 warm days); the other follows so the busy days add up
  const flip = ROOT.stat.pL > ROOT.stat.pR;
  const nL = flip ? ROOT.stat.nR : ROOT.stat.nL, nR = flip ? ROOT.stat.nL : ROOT.stat.nR, n = nL + nR, p0 = ROOT.stat.pP, pL0 = flip ? ROOT.stat.pR : ROOT.stat.pL;
  const pl = useRef(pL0);
  const [, setMoved] = useState(false);
  const { ref, props } = useTreeFig((ctx, w, h, t, fr) => {
    const wide = w >= 620, k = IMPS[kind], I = impF(k), top = k === "entropy" ? 1.1 : 0.55;
    const cx = wide ? 60 : 44, cw = wide ? w * 0.62 - 80 : w - 60, ch = wide ? h - 74 : 250;
    const Ch = chart(ctx, cx, 30, cw, ch, { x0: -0.04, x1: 1.04, y0: 0, y1: top, xt: [0, 0.25, 0.5, 0.75, 1], yt: k === "entropy" ? [0, 0.5, 1] : [0, 0.25, 0.5], xl: T.xl, yl: T.names[kind], fx: (v) => fmt(v, 2), fy: (v) => fmt(v, 2) });
    poly(ctx, Array.from({ length: 201 }, (_, j) => [Ch.X(j / 200), Ch.Y(I(j / 200))] as [number, number]), rgba(INK, 0.8), 2.2);
    const a = pl.current, b = clamp((n * p0 - nL * a) / nR, 0, 1);
    const ia = I(a), ib = I(b), ip = I(p0), avg = (nL * ia + nR * ib) / n;
    // chord and the gap
    seg(ctx, Ch.X(a), Ch.Y(ia), Ch.X(b), Ch.Y(ib), rgba(C.gold, 0.85), 2);
    const gx = Ch.X(p0);
    seg(ctx, gx, Ch.Y(ip), gx, Ch.Y(avg), C.tree, 3.2);
    disc(ctx, gx, Ch.Y(avg), 4, C.gold);
    disc(ctx, gx, Ch.Y(ip), 5.5, INK, "#ffffff", 1.5);
    tag(ctx, T.parent, gx, Ch.Y(ip) - 15, INK, 12, "center", 700);
    if (ip - avg > top * 0.06) tag(ctx, `${T.gain} ${fmt(ip - avg, 3)}`, gx + 8, Ch.Y((ip + avg) / 2), C.tree, 12.5, "left", 800);
    disc(ctx, Ch.X(b), Ch.Y(ib), 6, C.rich, "#ffffff", 1.5);
    const flipR = Ch.X(b) + 110 > w - 6;
    tag(ctx, `${T.right} ${fmt(b, 3)}`, Ch.X(b) + (flipR ? 8 : 10), Ch.Y(ib) + (flipR ? -16 : 16), C.rich, 12, flipR ? "right" : "left", 700);
    const ax = Ch.X(a), ay = Ch.Y(ia);
    grip(ctx, ax, ay, C.cheap, t, fr.fresh && !fr.reduce);
    disc(ctx, ax, ay, 5, C.cheap);
    tag(ctx, `${T.left} ${fmt(a, 3)}`, ax + (a > 0.7 ? -14 : 14), ay - 16, C.cheap, 12, a > 0.7 ? "right" : "left", 700);
    if (fr.fresh) tag(ctx, T.hint, ax + 16, ay + 22, C.cheap, 12, "left", 700);
    fr.add({ id: "pl", x: ax, y: ay, r: 30, move: (px) => { pl.current = clamp(Ch.U(px), 0, 1); setMoved(true); } });
    seg(ctx, Ch.X(0.5), Ch.y, Ch.X(0.5), Ch.y + Ch.h, "rgba(15,23,42,0.18)", 1, [3, 4]);

    // readout
    const x0 = wide ? w * 0.62 + 6 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 44 : Ch.y + Ch.h + 50;
    tag(ctx, T.setup, x0, y, MUTED, 12, "left", 600);
    y += 26;
    row(ctx, x0, y, pw, `${T.left} (${nL}${T.unit})`, `p = ${fmt(a, 3)}`, C.cheap);
    row(ctx, x0, y + 22, pw, `${T.right} (${nR}${T.unit})`, `p = ${fmt(b, 3)}`, C.rich);
    row(ctx, x0, y + 44, pw, T.parent, `p = ${fmt(p0, 3)}`);
    y += 76;
    row(ctx, x0, y, pw, T.atParent, fmt(ip, 3));
    row(ctx, x0, y + 22, pw, T.onChord, fmt(avg, 3));
    tag(ctx, T.gain, x0, y + 50, INK, 13.5, "left", 800);
    tag(ctx, fmt(ip - avg, 3), x0 + pw, y + 50, C.tree, 20, "right", 800);
    y += 80;
    if (k === "error" && a < 0.5 && b < 0.5) wrap(ctx, T.flat, x0, y, pw, C.neg, 12, 17, 700);
    else wrap(ctx, T.notes[kind], x0, y, pw, MUTED, 12, 17, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={600}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.kind}>
        <span>{T.kind}</span>
        {T.names.map((nm, i) => <button key={nm} type="button" className={kind === i ? "on" : ""} onClick={() => setKind(i)}>{nm}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { pl.current = pL0; setMoved(false); }}>{T.reset}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02a · Deeper and deeper: the plane, the questions, two accuracies     */
/* ------------------------------------------------------------------ */

export function DepthFig() {
  const T = treeFig.depth;
  const [d, setD] = useState(1);
  const { ref, props } = useTreeFig((ctx, w, h) => {
    const wide = w >= 620, cur = DEPTHS[d], tr = cur.tree;
    const P = wide ? tablePlane(52, 28, w * 0.42 - 60, h - 72) : tablePlane(44, 26, w - 58, 210);
    tableAxes(ctx, P, T.xl, T.yl);
    shade(ctx, P, boxes(tr), (b) => rgba(classCol(b.node.value >= 0.5 ? 1 : 0), 0.1));
    cuts(ctx, P, tr);
    dots(ctx, P, TRAIN.X, TRAIN.y);
    // the questions
    const tx = wide ? w * 0.44 : 10, tw = wide ? w - tx - 16 : w - 20, ty = wide ? 18 : P.y + P.h + 40, th = wide ? h * 0.5 : 190;
    tag(ctx, T.treeHead, tx, ty, MUTED, 12, "left", 700);
    drawTree(ctx, tr, tx, ty + 10, tw, th - 10, { ask, leaf: leafCounts, ghost: FULL, maxDepth: 5, size: wide ? 11.5 : 11, yn: T.yn, ynDepth: 0 });
    // accuracy against depth
    const cy = wide ? h * 0.5 + 46 : ty + th + 36, chH = wide ? h - cy - 40 : h - cy - 40, cx = wide ? tx + 40 : 50;
    const Ch = chart(ctx, cx, cy, (wide ? tw - 44 : w - 64), chH, { x0: 0, x1: MAX_DEPTH, y0: 0.5, y1: 1, xt: [0, 1, 2, 3, 4, 5, 6, 7], yt: [0.5, 0.75, 1], xl: T.depthAxis, fy: (v) => `${Math.round(v * 100)}%` });
    poly(ctx, DEPTHS.map((s) => [Ch.X(s.depth), Ch.Y(s.train)] as [number, number]), INK, 2);
    poly(ctx, DEPTHS.map((s) => [Ch.X(s.depth), Ch.Y(s.test)] as [number, number]), C.gold, 2.4);
    seg(ctx, Ch.X(d), Ch.y, Ch.X(d), Ch.y + Ch.h, "rgba(15,23,42,0.25)", 1, [3, 3]);
    disc(ctx, Ch.X(d), Ch.Y(cur.train), 4.5, INK);
    disc(ctx, Ch.X(d), Ch.Y(cur.test), 5, C.gold, "#ffffff", 1.4);
    const right = d >= 4;
    tag(ctx, `${T.train} ${pct1(cur.train)}`, Ch.X(d) + (right ? -8 : 8), Ch.Y(cur.train) - 11, INK, 12, right ? "right" : "left", 700);
    tag(ctx, `${T.test} ${pct1(cur.test)}`, Ch.X(d) + (right ? -8 : 8), Ch.Y(cur.test) + 13, C.gold, 12, right ? "right" : "left", 700);
    tag(ctx, `${T.leaves} ${cur.leaves}`, Ch.x + Ch.w, Ch.y - 11, MUTED, 12, "right", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={720}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.depth} <b>{d}</b></span>
        <input type="range" min={0} max={MAX_DEPTH} step={1} value={d} onChange={(e) => setD(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02b · Cost-complexity: each subtree is a line R(T) + α|T|             */
/* ------------------------------------------------------------------ */

const CUT_AT = (() => {
  const m = new Map<number, number>();
  PRUNE.forEach((s) => s.cut.forEach((id) => { if (!m.has(id)) m.set(id, s.alpha); }));
  return m;
})();

export function PruneFig() {
  const T = treeFig.prune;
  const al = useRef(0.004);
  const [alpha, setAlpha] = useState(0.004);
  const { ref, props } = useTreeFig((ctx, w, h, t, fr) => {
    const wide = w >= 620, a = al.current;
    let k = 0;
    PRUNE.forEach((s, i) => { if (s.alpha <= a + 1e-12) k = i; });
    const step = PRUNE[k], cut = new Set(step.cut);
    // the tree with the cut nodes folded
    const tx = wide ? 14 : 10, tw = wide ? w * 0.5 - 24 : w - 20, th = wide ? h - 70 : 230;
    tag(ctx, T.treeHead, tx, 18, MUTED, 12, "left", 700);
    drawTree(ctx, FULL, tx, 28, tw, th, {
      ask, leaf: leafCounts, cut, ghost: FULL, size: 11.5, yn: T.yn,
      note: (nd) => (CUT_AT.has(nd.id) && !cut.has(nd.id) ? `${T.g} ${fmt(CUT_AT.get(nd.id)!, 3)}` : null),
    });
    // lines R(T) + α|T|
    const cx = wide ? w * 0.5 + 44 : 50, cy = wide ? 34 : th + 80, cw = wide ? w - cx - 24 : w - 66, chH = wide ? h - 110 : h - cy - 120;
    const Ch = chart(ctx, cx, cy, cw, chH, { x0: 0, x1: 0.35, y0: 0, y1: 0.8, xt: [0, 0.1, 0.2, 0.3], yt: [0, 0.2, 0.4, 0.6, 0.8], xl: "α", yl: T.cost, fx: (v) => fmt(v, 1), fy: (v) => fmt(v, 1) });
    PRUNE.forEach((s, i) => {
      const on = i === k, col = on ? C.gold : "rgba(31,36,48,0.35)";
      const y0 = s.trainErr, y1 = s.trainErr + 0.35 * s.leaves;
      ctx.save(); ctx.beginPath(); ctx.rect(Ch.x, Ch.y, Ch.w, Ch.h); ctx.clip();
      seg(ctx, Ch.X(0), Ch.Y(y0), Ch.X(0.35), Ch.Y(y1), col, on ? 2.8 : 1.4);
      ctx.restore();
      // label where the line leaves the chart
      const xe = Math.min(0.35, (0.8 - s.trainErr) / s.leaves), ye = s.trainErr + xe * s.leaves;
      tag(ctx, `${T.leaf} ${s.leaves}`, Ch.X(xe) - 4, Ch.Y(ye) + (xe < 0.35 ? 10 : -10), col, 11.5, "right", 700);
    });
    // the lower envelope: the cheapest tree at every α
    const env: [number, number][] = [];
    for (let v = 0; v <= 0.35 + 1e-9; v += 0.0025) env.push([Ch.X(v), Ch.Y(Math.min(...PRUNE.map((s2) => s2.trainErr + v * s2.leaves)))]);
    poly(ctx, env, rgba(C.gold, 0.28), 7);
    PRUNE.slice(1).forEach((s2) => {
      const y2 = s2.trainErr + s2.alpha * s2.leaves;
      disc(ctx, Ch.X(s2.alpha), Ch.Y(y2), 3.5, INK);
      tag(ctx, fmt(s2.alpha, s2.alpha < 0.1 ? 3 : 2), Ch.X(s2.alpha) + 5, Ch.Y(y2) + 12, INK, 11, "left", 700);
    });
    const ax = Ch.X(a);
    seg(ctx, ax, Ch.y, ax, Ch.y + Ch.h, rgba(C.gold, 0.6), 1.3, [3, 3]);
    disc(ctx, ax, Ch.Y(step.trainErr + a * step.leaves), 5, C.gold, "#ffffff", 1.5);
    grip(ctx, ax, Ch.y + Ch.h, C.gold, t, fr.fresh && !fr.reduce);
    if (fr.fresh) tag(ctx, T.hint, Ch.x + Ch.w * 0.62, Ch.y + Ch.h - 16, C.gold, 12, "center", 700);
    fr.add({ id: "a", x: Ch.x + Ch.w / 2, y: Ch.y + Ch.h / 2, w: Ch.w + 20, hh: Ch.h + 30, move: (px) => { const v = clamp(Ch.U(px), 0, 0.35); al.current = v; setAlpha(Math.round(v * 1000) / 1000); } });
    // readout
    const ry = Ch.y + Ch.h + 44, rw = wide ? cw : w - 28, rx = wide ? cx : 14;
    tag(ctx, `α = ${fmt(a, 3)}  ·  ${T.leaf} ${step.leaves}`, rx, ry, INK, 13, "left", 800);
    if (wide) tag(ctx, `${T.train} ${pct1(step.trainErr)}  ·  ${T.test} ${pct1(step.testErr)}`, rx + rw, ry, C.gold, 13, "right", 800);
    else tag(ctx, `${T.train} ${pct1(step.trainErr)}  ·  ${T.test} ${pct1(step.testErr)}`, rx, ry + 22, C.gold, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={640}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>α <b>{fmt(alpha, 3)}</b></span>
        <input type="range" min={0} max={0.35} step={0.001} value={alpha} onChange={(e) => { const v = Number(e.target.value); al.current = v; setAlpha(v); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03a · Resample the table, regrow the tree                             */
/* ------------------------------------------------------------------ */

export function ShakeFig() {
  const T = treeFig.shake;
  const [k, setK] = useState(0);
  const draw = useMemo(() => {
    const cur = bagTree(TRAIN, 1000 + k, false), prev = k > 0 ? bagTree(TRAIN, 999 + k, false) : null;
    const mult = new Array(TRAIN.y.length).fill(0);
    cur.idx.forEach((i) => { mult[i]++; });
    const votes = Array.from({ length: k + 1 }, (_, j) => (predict(bagTree(TRAIN, 1000 + j, false).tree, PROBE) >= 0.5 ? 1 : 0));
    return { cur, prev, mult, votes };
  }, [k]);
  const { ref, props } = useTreeFig((ctx, w, h, t) => {
    const wide = w >= 620;
    const P = wide ? tablePlane(52, 28, w * 0.6 - 64, h - 72) : tablePlane(44, 26, w - 58, 250);
    tableAxes(ctx, P, T.xl, T.yl);
    shade(ctx, P, boxes(draw.cur.tree), (b) => rgba(classCol(b.node.value >= 0.5 ? 1 : 0), 0.1));
    if (draw.prev) cuts(ctx, P, draw.prev.tree, "rgba(31,36,48,0.45)", 1.3, P.d, [5, 4]);
    cuts(ctx, P, draw.cur.tree, C.line, 1.8);
    const m = draw.mult;
    dots(ctx, P, TRAIN.X, TRAIN.y, { r: (i) => (m[i] === 0 ? 3.2 : 3.6 + 2.2 * m[i]), alpha: (i) => (m[i] === 0 ? 0.3 : 1) });
    TRAIN.X.forEach((x, i) => { if (m[i] > 1) tag(ctx, `×${m[i]}`, P.X(x[0]) + 7 + 2 * m[i], P.Y(x[1]) - 8, MUTED, 11, "left", 700); });
    const v = predict(draw.cur.tree, PROBE) >= 0.5 ? 1 : 0;
    probeMark(ctx, P, null, t);
    // panel
    const x0 = wide ? w * 0.6 + 6 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 40 : P.y + P.h + 46;
    tag(ctx, `${T.draw} #${k + 1}`, x0, y, INK, 14, "left", 800);
    const out = m.filter((c) => c === 0).length;
    tag(ctx, `${T.out} ${out}${T.unit}`, x0 + pw, y, MUTED, 12.5, "right", 700);
    y += 30;
    tag(ctx, T.probe, x0, y, C.gold, 12.5, "left", 700);
    tag(ctx, T.answer[v], x0 + pw, y, classCol(v), 17, "right", 800);
    y += 34;
    tag(ctx, T.history, x0, y, MUTED, 12, "left", 700);
    y += 18;
    const sq = 14, per = Math.max(1, Math.floor(pw / (sq + 4)));
    draw.votes.forEach((vv, j) => {
      const cx = x0 + (j % per) * (sq + 4), cy = y + Math.floor(j / per) * (sq + 4);
      ctx.save(); ctx.fillStyle = vv ? C.rich : "#ffffff"; ctx.strokeStyle = vv ? C.rich : C.cheap; ctx.lineWidth = 1.6;
      ctx.fillRect(cx, cy, sq, sq); ctx.strokeRect(cx + 0.8, cy + 0.8, sq - 1.6, sq - 1.6); ctx.restore();
    });
    y += Math.ceil(draw.votes.length / per) * (sq + 4) + 16;
    const r = draw.votes.reduce<number>((s, vv) => s + vv, 0);
    tag(ctx, `${T.answer[1]} ${r} · ${T.answer[0]} ${draw.votes.length - r}`, x0, y, INK, 12.5, "left", 700);
    wrap(ctx, T.note, x0, y + 30, pw, MUTED, 12, 17, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={560}>
      <div className="ad-ctl ad-seg">
        <button type="button" className="on" onClick={() => setK((v) => Math.min(v + 1, 59))}>{T.again}</button>
        <button type="button" onClick={() => setK(0)}>{T.reset}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03b · Many trees: the vote map and the variance floor ρσ²             */
/* ------------------------------------------------------------------ */

const GX = 63, GY = 50;

export function ForestFig() {
  const T = treeFig.forest;
  const [mode, setMode] = useState(0);
  const [B, setB] = useState(1);
  const cache = useRef(new Map<string, Float32Array>());
  const { ref, props } = useTreeFig((ctx, w, h, t) => {
    const wide = w >= 620, F = getForest(), V = getVarStats(), trees = mode === 0 ? F.bag : F.rf;
    const P = wide ? tablePlane(52, 28, w * 0.52 - 64, h - 72) : tablePlane(44, 26, w - 58, 230);
    const key = `${mode}:${B}`;
    let grid = cache.current.get(key);
    if (!grid) {
      grid = new Float32Array(GX * GY);
      for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
        const x = [P.d[0] + ((gx + 0.5) / GX) * (P.d[1] - P.d[0]), P.d[2] + ((gy + 0.5) / GY) * (P.d[3] - P.d[2])];
        let s = 0;
        for (let b = 0; b < B; b++) s += predict(trees[b], x) >= 0.5 ? 1 : 0;
        grid[gy * GX + gx] = s / B;
      }
      cache.current.set(key, grid);
    }
    tableAxes(ctx, P, T.xl, T.yl);
    const cw = P.w / GX, chh = P.h / GY;
    for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
      const v = grid[gy * GX + gx];
      ctx.fillStyle = v >= 0.5 ? tint(C.rich, 0.06 + 0.2 * (v - 0.5) * 2) : tint(C.cheap, 0.06 + 0.2 * (0.5 - v) * 2);
      ctx.fillRect(P.x + gx * cw, P.y + P.h - (gy + 1) * chh, cw + 0.5, chh + 0.5);
    }
    dots(ctx, P, TRAIN.X, TRAIN.y);
    let pv = 0;
    for (let b = 0; b < B; b++) pv += predict(trees[b], PROBE) >= 0.5 ? 1 : 0;
    probeMark(ctx, P, `${T.share} ${Math.round((100 * pv) / B)}%`, t);

    // variance of the vote at the probe against B
    const x0 = wide ? w * 0.52 + 34 : 52, cy = wide ? 40 : P.y + P.h + 62, cw2 = wide ? w - x0 - 22 : w - 70, ch2 = wide ? h - 180 : 170;
    const Ch = chart(ctx, x0, cy, cw2, ch2, { x0: 1, x1: 100, y0: 0, y1: 0.26, logX: true, xt: [1, 10, 100], yt: [0, 0.1, 0.2], xl: T.bAxis, yl: T.varAxis, fy: (v) => fmt(v, 1) });
    [V.bag, V.rf].forEach((s, i) => {
      const on = i === mode, col = i === 0 ? INK : C.tree;
      const pts: [number, number][] = [];
      for (let b = 1; b <= 100; b += b < 10 ? 1 : 3) pts.push([Ch.X(b), Ch.Y(varOfMean(s.rho, s.sigma2, b))]);
      poly(ctx, pts, rgba(col, on ? 0.95 : 0.3), on ? 2.6 : 1.4);
      const fl = s.rho * s.sigma2;
      seg(ctx, Ch.x, Ch.Y(fl), Ch.x + Ch.w, Ch.Y(fl), rgba(col, on ? 0.6 : 0.2), 1, [4, 4]);
      tag(ctx, `${T.modes[i]} ρσ² = ${fmt(fl, 3)}`, Ch.x + Ch.w, Ch.Y(fl) + (i === 0 ? -10 : 11), rgba(col, on ? 1 : 0.55), 11.5, "right", 700);
    });
    const s = mode === 0 ? V.bag : V.rf;
    disc(ctx, Ch.X(B), Ch.Y(varOfMean(s.rho, s.sigma2, B)), 5.5, mode === 0 ? INK : C.tree, "#ffffff", 1.5);
    const ry = Ch.y + Ch.h + 44, rx = wide ? x0 - 30 : 14, rw = wide ? cw2 + 30 : w - 28;
    row(ctx, rx, ry, rw, `${T.rho} (${T.modes[mode]})`, fmt(s.rho, 2), mode === 0 ? INK : C.tree);
    row(ctx, rx, ry + 21, rw, T.acc, pct1((mode === 0 ? F.accBag : F.accRf)[B - 1]), C.gold);
    row(ctx, rx, ry + 42, rw, T.single, pct1(F.single), MUTED);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        {T.modes.map((nm, i) => <button key={nm} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i)}>{nm}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.b} <b>{B}</b></span>
        <input type="range" min={1} max={100} step={1} value={B} onChange={(e) => setB(Number(e.target.value))} />
      </label>
    </Figure>
  );
}
