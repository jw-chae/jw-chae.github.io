"use client";

/** Transformer essay figures for 06 (embedding), 07 (self-attention), 08 (W_Q and heads), 09 (word order), 10 (positional encoding). */

import { useEffect, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { TABLE, VOCAB, W_Q, cosine, dot, headCost, orderPair, posSim, readRow, sinusoid, softmax, type Mat } from "./tf-math";
import {
  COL, INK, MUTED, chip, clamp, clipTo, disc, ease, fmt, grip, hbar, lerp, paper, plane, rgba, seg, span, tag, text, tipLabel, useFig, vec,
  type Bounds,
} from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { tfFig } from "./tf-essay-copy";

type V2 = number[];
const dec = (v: number) => (Math.abs(v) < 0.005 && v !== 0 ? v.toFixed(3) : v.toFixed(2));
const WORDS3 = ["I", "love", "cats"];

/** Animation clock that restarts whenever `key` changes. */
function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/* ------------------------------------------------------------------ */
/* 06 · The embedding table is a lookup; its rows are points            */
/* ------------------------------------------------------------------ */

const E_BOUNDS: Bounds = [-1.25, 1.25, -1.1, 1.15];
const VCOL = ["#7a828f", "#7c3aed", "#0e7fc7", "#c2410c", "#a16207", "#0369a1", "#9333ea", "#0891b2"];

export function EmbedFig() {
  const T = tfFig.embed;
  const table = useRef<V2[]>(TABLE.map((r) => [...r]));
  const [sel, setSel] = useState<[number, number]>([2, 5]);
  const [edited, setEdited] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, tb = table.current;
    // the table
    const tx = wide ? 24 : 14, ty = 40, rh = wide ? 34 : 26, cw = wide ? [44, 86, 76, 76] : [34, 70, 60, 60];
    tag(ctx, T.table, tx, 16, INK, 13, "left", 800);
    const heads = [T.id, T.word, "x₁", "x₂"];
    let xx = tx;
    heads.forEach((s, j) => { text(ctx, s, xx + cw[j] / 2, ty, MUTED, 11.5, "center", 700); xx += cw[j]; });
    const tw = cw.reduce((a, b) => a + b, 0);
    VOCAB.forEach((wd, i) => {
      const y = ty + 14 + i * rh, on = sel.includes(i), main = sel[0] === i;
      ctx.save(); ctx.fillStyle = on ? rgba(VCOL[i], main ? 0.16 : 0.08) : i % 2 ? "rgba(15,23,42,0.02)" : "#ffffff"; ctx.fillRect(tx, y, tw, rh - 2); ctx.restore();
      const cells = [String(i), wd, fmt(tb[i][0]), fmt(tb[i][1])];
      let cx = tx;
      cells.forEach((s, j) => { text(ctx, s, cx + cw[j] / 2, y + rh / 2 - 1, j === 1 ? VCOL[i] : on ? INK : MUTED, wide ? 13 : 11.5, "center", j === 1 || on ? 700 : 500); cx += cw[j]; });
      F.add({ id: `row${i}`, x: tx + tw / 2, y: y + rh / 2, w: tw, hh: rh - 2, tap: () => setSel(([a]) => (a === i ? [a, sel[1]] : [i, a])) });
    });
    // the plane
    const px = wide ? tx + tw + 30 : 10, py = wide ? 10 : ty + 14 + 8 * rh + 16;
    const P = plane(px, py, w - px - 10, h - py - (wide ? 10 : 46), E_BOUNDS);
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    tb.forEach((v, i) => { if (!sel.includes(i)) vec(ctx, P, [0, 0], v, rgba(VCOL[i], 0.35), 1.8); });
    // angle between the two selected rows
    const [a, b] = sel, va = tb[a], vb = tb[b];
    const aa = Math.atan2(-va[1], va[0]), ab = Math.atan2(-vb[1], vb[0]);
    let d = ab - aa; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    ctx.save(); ctx.strokeStyle = "rgba(31,36,48,0.45)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(P.X(0), P.Y(0), 34, aa, aa + d, d < 0); ctx.stroke(); ctx.restore();
    [b, a].forEach((i) => vec(ctx, P, [0, 0], tb[i], VCOL[i], i === a ? 3.4 : 3));
    ctx.restore();
    tb.forEach((v, i) => tipLabel(ctx, P, v, VOCAB[i], rgba(VCOL[i], sel.includes(i) ? 1 : 0.55), sel.includes(i) ? 13.5 : 12, 14));
    [a, b].forEach((i) => {
      const x = P.X(tb[i][0]), y = P.Y(tb[i][1]);
      grip(ctx, x, y, VCOL[i], t, F.fresh && i === a && !F.reduce);
      F.add({ id: `pt${i}`, x, y, move: (mx, my) => {
        const u = clamp(P.U(mx), -1.15, 1.15), v = clamp(P.V(my), -1.0, 1.05);
        if (Math.hypot(u, v) > 0.15) { table.current[i] = [Math.round(u * 100) / 100, Math.round(v * 100) / 100]; if (!edited) setEdited(true); }
      } });
    });
    const cs = cosine(va, vb);
    const rx = wide ? w - 20 : w / 2, ry = wide ? 24 : h - 22;
    tag(ctx, `cos(${VOCAB[a]}, ${VOCAB[b]}) = ${fmt(cs)}`, rx, ry, cs > 0.5 ? COL.win : cs < -0.2 ? COL.neg : INK, wide ? 15 : 14, wide ? "right" : "center", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={600}>
      <div className="ad-ctl ad-seg">
        {edited ? <button type="button" onClick={() => { table.current = TABLE.map((r) => [...r]); setEdited(false); }}>{T.reset}</button> : <span>{T.hint}</span>}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · Every token is a query at the same time                         */
/* ------------------------------------------------------------------ */

const S_BOUNDS: Bounds = [-1.9, 1.45, -1.45, 1.25];

/** The 3 × 3 attention matrix; the chosen row is outlined. */
function matrixCells(ctx: Ctx, x: number, y: number, cell: number, M: Mat, rowSel: number, title: string, labels: string[]) {
  tag(ctx, title, x, y - 16, INK, 13, "left", 800);
  labels.forEach((s, j) => text(ctx, s, x + 52 + j * cell + cell / 2, y + 2, COL.word[j], 12, "center", 700));
  M.forEach((row, i) => {
    const yy = y + 14 + i * cell;
    text(ctx, labels[i], x + 44, yy + cell / 2, COL.word[i], 12, "right", 700);
    row.forEach((v, j) => {
      const xx = x + 52 + j * cell;
      ctx.save(); ctx.fillStyle = rgba(COL.b, 0.06 + 0.8 * v); ctx.fillRect(xx + 1, yy + 1, cell - 2, cell - 2); ctx.restore();
      text(ctx, dec(v), xx + cell / 2, yy + cell / 2, v > 0.45 ? "#ffffff" : INK, 12.5, "center", 700);
    });
    if (rowSel === i || rowSel === 3) {
      ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x + 52, yy, 3 * cell, cell); ctx.restore();
    }
  });
}

export function SelfFig() {
  const T = tfFig.self;
  const [who, setWho] = useState(2);
  const stamp = useStamp();
  const R = readRow(["I", "love", "cats"], false);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const el = F.reduce ? 9 : stamp(String(who), t), wide = w >= 620;
    const P = wide ? plane(10, 10, w * 0.6 - 10, h - 20, S_BOUNDS) : plane(10, 10, w - 20, h * 0.56, S_BOUNDS);
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    const rows = who === 3 ? [0, 1, 2] : [who];
    R.x.forEach((x, i) => vec(ctx, P, [0, 0], x, rgba(COL.word[i], rows.includes(i) ? 0.95 : 0.35), 2.8));
    rows.forEach((i) => {
      let at = R.x[i];
      R.x.forEach((v, j) => {
        const g = span(el, 0.15 + 0.22 * j, 0.4 + 0.22 * j), piece = [v[0] * R.weights[i][j], v[1] * R.weights[i][j]];
        if (g > 0) vec(ctx, P, at, [at[0] + piece[0] * g, at[1] + piece[1] * g], rgba(COL.word[j], 0.9), 3);
        at = [at[0] + piece[0], at[1] + piece[1]];
      });
      const done = span(el, 0.85, 1.05);
      if (done > 0) disc(ctx, P.X(R.out[i][0]), P.Y(R.out[i][1]), 7, "#ffffff", rgba(COL.word[i], done), 2.6);
    });
    ctx.restore();
    R.x.forEach((x, i) => tipLabel(ctx, P, x, WORDS3[i], rgba(COL.word[i], rows.includes(i) ? 1 : 0.5), 13, 14));
    rows.forEach((i) => { if (span(el, 0.85, 1.05) > 0.5) tag(ctx, `${WORDS3[i]}′`, P.X(R.out[i][0]) + 12, P.Y(R.out[i][1]) + 2, COL.word[i], 13, "left", 800); });
    const cell = wide ? 58 : 50, mx = wide ? w * 0.6 + 20 : (w - 52 - 3 * cell) / 2 - 10, my = wide ? 60 : h * 0.56 + 52;
    matrixCells(ctx, mx, my, cell, R.weights, who, T.matrix, WORDS3);
    tag(ctx, T.rowsum, mx + 52, my + 14 + 3 * cell + 18, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.query}>
        <span>{T.query}</span>
        {[...WORDS3, T.all].map((s, i) => <button key={s} type="button" className={who === i ? "on" : ""} onClick={() => setWho(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · W_Q moves the whole plane; the query turns toward another word   */
/* ------------------------------------------------------------------ */

const M_BOUNDS: Bounds = [-2.45, 2.45, -2.35, 2.35];
const mul = (M: Mat, v: V2) => [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];

export function LinearMapFig() {
  const T = tfFig.linmap;
  const W = useRef<Mat>(W_Q.map((r) => [...r]));
  const [sv, setS] = useState(0);
  const [edited, setEdited] = useState(false);
  const intro = useRef({ want: false, t0: -1, done: false });
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.45);
  useEffect(() => { if (inView) intro.current.want = true; }, [inView]);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    // the first time the figure is seen, the plane turns from the identity to W_Q by itself
    const I = intro.current;
    let s = sv;
    if (I.want && !I.done) {
      if (I.t0 < 0) I.t0 = t;
      const k = F.reduce ? 1 : ease((t - I.t0 - 0.3) / 1.8);
      s = Math.max(sv, k);
      if (k >= 1) { I.done = true; setS(1); }
    }
    const Wt: Mat = [[lerp(1, W.current[0][0], s), lerp(0, W.current[0][1], s)], [lerp(0, W.current[1][0], s), lerp(1, W.current[1][1], s)]];
    const wide = w >= 620, X = readRow(["I", "love", "cats"], false).x;
    const P = wide ? plane(10, 10, w * 0.58 - 10, h - 20, M_BOUNDS) : plane(10, 10, w - 20, h * 0.6, M_BOUNDS);
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 1);
    // the image of the grid
    ctx.save(); ctx.strokeStyle = rgba(COL.q, 0.28); ctx.lineWidth = 1;
    for (let k = -5; k <= 5; k++) {
      const a1 = mul(Wt, [k * 0.5, -3]), a2 = mul(Wt, [k * 0.5, 3]), b1 = mul(Wt, [-3, k * 0.5]), b2 = mul(Wt, [3, k * 0.5]);
      ctx.beginPath(); ctx.moveTo(P.X(a1[0]), P.Y(a1[1])); ctx.lineTo(P.X(a2[0]), P.Y(a2[1])); ctx.moveTo(P.X(b1[0]), P.Y(b1[1])); ctx.lineTo(P.X(b2[0]), P.Y(b2[1])); ctx.stroke();
    }
    ctx.restore();
    // where the basis vectors go: the columns of W_Q, and the image of the unit square
    const c1 = [Wt[0][0], Wt[1][0]], c2 = [Wt[0][1], Wt[1][1]];
    ctx.save(); ctx.fillStyle = rgba(COL.q, 0.12); ctx.beginPath();
    ctx.moveTo(P.X(0), P.Y(0)); ctx.lineTo(P.X(c1[0]), P.Y(c1[1])); ctx.lineTo(P.X(c1[0] + c2[0]), P.Y(c1[1] + c2[1])); ctx.lineTo(P.X(c2[0]), P.Y(c2[1]));
    ctx.closePath(); ctx.fill(); ctx.restore();
    vec(ctx, P, [0, 0], c1, COL.win, 2.6);
    vec(ctx, P, [0, 0], c2, COL.neg, 2.6);
    // the token vectors (keys = x) and the queries W_Q x
    X.forEach((x, i) => vec(ctx, P, [0, 0], x, rgba(COL.word[i], 0.45), 2.2));
    const Q = X.map((x) => mul(Wt, x));
    Q.forEach((q, i) => { if (i === 2) vec(ctx, P, [0, 0], q, COL.q, 3.4); });
    ctx.restore();
    X.forEach((x, i) => tipLabel(ctx, P, x, `${WORDS3[i]} (K)`, rgba(COL.word[i], 0.85), 12, 12));
    tipLabel(ctx, P, Q[2], T.qcats, COL.q, 13, 16);
    if (s > 0.98) {
      [[c1, COL.win, "c1"], [c2, COL.neg, "c2"]].forEach(([c, col, id]) => {
        const v = c as V2, x = P.X(v[0]), y = P.Y(v[1]);
        grip(ctx, x, y, col as string, t, F.fresh && id === "c1" && !F.reduce);
        F.add({ id: id as string, x, y, move: (mx, my) => {
          const u = Math.round(clamp(P.U(mx), -2.3, 2.3) * 10) / 10, vv = Math.round(clamp(P.V(my), -2.2, 2.2) * 10) / 10;
          if (id === "c1") { W.current[0][0] = u; W.current[1][0] = vv; } else { W.current[0][1] = u; W.current[1][1] = vv; }
          if (!edited) setEdited(true);
        } });
      });
    }
    // what cats reads, before and after
    const wts = softmax(X.map((k) => dot(Q[2], k))), base = softmax(X.map((k) => dot(X[2], k)));
    const rx = wide ? w * 0.6 : 16, rw = wide ? w - rx - 24 : w - 32, ry = wide ? 40 : h * 0.6 + 40;
    tag(ctx, T.matrix, rx, ry - 14, INK, 13, "left", 800);
    const m = W.current, mtx = `W_Q = [ ${fmt(m[0][0], 1)}  ${fmt(m[0][1], 1)} ; ${fmt(m[1][0], 1)}  ${fmt(m[1][1], 1)} ]`;
    text(ctx, mtx, rx, ry + 10, INK, 13, "left", 600);
    tag(ctx, T.reads, rx, ry + 52, INK, 13, "left", 800);
    WORDS3.forEach((wd, i) => {
      const y = ry + 78 + i * 30;
      text(ctx, wd, rx, y, COL.word[i], 13, "left", 700);
      hbar(ctx, rx + 54, y - 7, rw - 54 - 48, 14, wts[i], COL.word[i]);
      text(ctx, dec(wts[i]), rx + rw, y, INK, 13, "right", 700);
    });
    text(ctx, `${T.without} ${WORDS3.map((wd, i) => `${wd} ${dec(base[i])}`).join(" · ")}`, rx, ry + 78 + 3 * 30 + 6, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={640} wrapRef={wrapRef}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.apply} <b>{Math.round(sv * 100)}%</b></span>
        <input type="range" min={0} max={1} step={0.01} value={sv} onChange={(e) => { intro.current.done = true; setS(Number(e.target.value)); }} />
      </label>
      <div className="ad-ctl ad-seg">
        {edited ? <button type="button" onClick={() => { W.current = W_Q.map((r) => [...r]); setEdited(false); }}>{T.reset}</button> : <span>{T.hint}</span>}
      </div>
    </Figure>
  );
}

const HEADS = [1, 2, 4, 8, 16];

export function HeadSplitFig() {
  const T = tfFig.split;
  const [hi, setHi] = useState(3);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const nH = HEADS[hi], c = headCost(512, nH), el = F.reduce ? 9 : stamp(String(hi), t), g = ease(el / 0.5);
    const wide = w >= 620, x0 = wide ? 120 : 16, bw = w - x0 - (wide ? 30 : 16);
    // the 512 numbers of one token, split into heads
    tag(ctx, T.vector, x0, 22, INK, 13, "left", 800);
    for (let k = 0; k < nH; k++) {
      const xx = x0 + (k * bw) / nH, ww = bw / nH;
      ctx.save(); ctx.fillStyle = rgba(k % 2 ? COL.b : COL.q, 0.25 + 0.35 * g); ctx.fillRect(xx + 1, 36, ww - 2, 26); ctx.restore();
      if (ww > 34) text(ctx, String(c.dh), xx + ww / 2, 49, INK, 12, "center", 700);
    }
    // W_Q, W_K, W_V as 512 × 512 squares cut into slabs of 512 × d_h
    const side = wide ? Math.min(150, (bw - 40) / 3) : Math.min(96, (bw - 20) / 3), my = 96;
    ["W_Q", "W_K", "W_V"].forEach((nm, j) => {
      const mx = x0 + j * (side + (wide ? 20 : 10));
      text(ctx, nm, mx + side / 2, my - 10, INK, 12.5, "center", 700);
      for (let k = 0; k < nH; k++) {
        ctx.save(); ctx.fillStyle = rgba(k % 2 ? COL.b : COL.q, 0.2 + 0.3 * g); ctx.fillRect(mx + (k * side) / nH + 0.5, my, side / nH - 1, side); ctx.restore();
      }
      ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.3)"; ctx.strokeRect(mx, my, side, side); ctx.restore();
    });
    const ly = my + side + 30, lx = wide ? x0 + 3 * (side + 20) + 10 : x0, lyy = wide ? my + 10 : ly;
    const lines: [string, string][] = [
      [T.dh, `512 / ${nH} = ${c.dh}`],
      [T.params, `3 × 512 × 512 = ${c.qkv.toLocaleString("en-US")}`],
      [T.mults, `${nH} × ${c.dh} = ${c.perPair}`],
    ];
    lines.forEach(([a, b], i) => {
      text(ctx, a, lx, lyy + i * (wide ? 46 : 40), MUTED, 12, "left", 600);
      text(ctx, b, lx, lyy + 18 + i * (wide ? 46 : 40), INK, wide ? 15 : 13.5, "left", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={280} hm={420}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.heads}>
        <span>{T.heads}</span>
        {HEADS.map((n, i) => <button key={n} type="button" className={hi === i ? "on" : ""} onClick={() => setHi(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09 · Without positions, two orders give the same outputs             */
/* ------------------------------------------------------------------ */

const O_BOUNDS: Bounds = [-0.7, 3.25, -0.75, 2.15];
const ORD_COL: Record<string, string> = { dogs: "#0369a1", chase: "#a16207", cats: "#0e7fc7" };

export function OrderFig() {
  const T = tfFig.order;
  const [pe, setPe] = useState(false);
  const st = useRef({ k: 0, last: 0 });
  const off = orderPair(false), on = orderPair(true);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const S = st.current, dt = clamp(t - S.last, 0, 0.1);
    S.last = t;
    S.k = F.reduce ? (pe ? 1 : 0) : clamp(S.k + (pe ? 1 : -1) * dt * 2.2, 0, 1);
    const k = ease(S.k), wide = w >= 620;
    const A = ["dogs", "chase", "cats"], B = ["cats", "chase", "dogs"];
    const sx = wide ? 24 : 14;
    [[A, T.a, 30], [B, T.b, 70]].forEach(([ws, name, y]) => {
      text(ctx, name as string, sx, y as number, MUTED, 12, "left", 700);
      (ws as string[]).forEach((wd, i) => {
        chip(ctx, sx + (wide ? 120 : 74) + i * (wide ? 92 : 74), y as number, wide ? 80 : 66, 28, wd, { stroke: rgba(ORD_COL[wd], 0.7), color: ORD_COL[wd], size: 13.5, fill: y === 30 ? "#ffffff" : "rgba(15,23,42,0.03)", dash: y === 30 ? undefined : [4, 3] });
        if (k > 0.05) text(ctx, `${T.pos} ${i}`, sx + (wide ? 120 : 74) + i * (wide ? 92 : 74), (y as number) + 22, rgba(COL.q, k), 11, "center", 700);
      });
    });
    const top = 112, P = plane(10, top, w - 20, h - top - 10, O_BOUNDS);
    ctx.save(); clipTo(ctx, P); paper(ctx, P);
    A.forEach((wd, i) => {
      const j = B.indexOf(wd);
      const pa = [lerp(off.a.out[i][0], on.a.out[i][0], k), lerp(off.a.out[i][1], on.a.out[i][1], k)];
      const pb = [lerp(off.b.out[j][0], on.b.out[j][0], k), lerp(off.b.out[j][1], on.b.out[j][1], k)];
      seg(ctx, P.X(pa[0]), P.Y(pa[1]), P.X(pb[0]), P.Y(pb[1]), rgba(ORD_COL[wd], 0.6), 1.6, [4, 3]);
      disc(ctx, P.X(pa[0]), P.Y(pa[1]), 8, ORD_COL[wd], "#ffffff", 2);
      disc(ctx, P.X(pb[0]), P.Y(pb[1]), 11, null, ORD_COL[wd], 2.4);
    });
    ctx.restore();
    A.forEach((wd, i) => {
      const pa = [lerp(off.a.out[i][0], on.a.out[i][0], k), lerp(off.a.out[i][1], on.a.out[i][1], k)];
      const d = lerp(0, on.delta[wd], k);
      tag(ctx, `${wd}  ${T.gap} ${fmt(d)}`, P.X(pa[0]) + 16, P.Y(pa[1]) - 14, ORD_COL[wd], 13, "left", 800);
    });
    tag(ctx, `● ${T.a}   ○ ${T.b}`, w - 16, top + 14, MUTED, 12, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={480}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pe}>
        <span>{T.pe}</span>
        <button type="button" className={!pe ? "on" : ""} onClick={() => setPe(false)}>{T.off}</button>
        <button type="button" className={pe ? "on" : ""} onClick={() => setPe(true)}>{T.on}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 10 · Positional encoding: hands turning at different speeds          */
/* ------------------------------------------------------------------ */

const PE_D = 16, PE_MAX = 50;

export function ClockFig() {
  const T = tfFig.clock;
  const [p, setP] = useState(10);
  const [playing, setPlaying] = useState(false);
  const pos = useRef({ v: 10, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const S = pos.current, dt = clamp(t - S.last, 0, 0.1);
    S.last = t;
    if (playing) { S.v += dt * (F.reduce ? 40 : 4); if (S.v > PE_MAX) S.v -= PE_MAX; if (Math.floor(S.v) !== p) setP(Math.floor(S.v)); } else S.v = p;
    const pv = playing ? S.v : p, wide = w >= 620, pe = sinusoid(pv, PE_D);
    // eight dials: dimension pairs (2i, 2i+1), fast to slow
    const n = PE_D / 2, cols = wide ? 8 : 4, r = wide ? Math.min(34, (w - 40) / cols / 2 - 10) : 26, gx = (w - 20) / cols;
    tag(ctx, `${T.dials} · p = ${pv.toFixed(playing ? 1 : 0)}`, 16, 16, INK, 13, "left", 800);
    for (let i = 0; i < n; i++) {
      const cx = 10 + gx * (i % cols) + gx / 2, cy = 40 + r + Math.floor(i / cols) * (2 * r + 34);
      disc(ctx, cx, cy, r, "#ffffff", "rgba(15,23,42,0.2)", 1.2);
      const s = pe[2 * i], c = pe[2 * i + 1];
      seg(ctx, cx, cy, cx + s * r * 0.86, cy - c * r * 0.86, i < 3 ? COL.q : COL.b, 3, undefined, "round");
      disc(ctx, cx, cy, 2.5, INK, null);
      text(ctx, `${2 * i},${2 * i + 1}`, cx, cy + r + 12, MUTED, 11, "center", 600);
    }
    // the encoding of positions 0..50 as stripes, and how alike each is to p
    const hy = 40 + (wide ? 2 * r + 40 : 2 * (2 * r + 34) + 6), hx = wide ? 60 : 30, hw = w - hx - 20, hh = wide ? 88 : 72;
    tag(ctx, T.stripes, hx, hy - 10, INK, 12.5, "left", 800);
    const cw = hw / (PE_MAX + 1), ch = hh / PE_D;
    for (let q = 0; q <= PE_MAX; q++) {
      const v = sinusoid(q, PE_D);
      for (let d = 0; d < PE_D; d++) {
        const a = v[d];
        ctx.fillStyle = a >= 0 ? rgba(COL.q, 0.08 + 0.75 * a) : rgba(COL.b, 0.08 + 0.75 * -a);
        ctx.fillRect(hx + q * cw, hy + d * ch, cw + 0.5, ch + 0.5);
      }
    }
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(hx + Math.round(pv) * cw, hy - 1, cw, hh + 2); ctx.restore();
    const sy = hy + hh + 40, sh = h - sy - 30;
    tag(ctx, T.sim, hx, sy - 12, INK, 12.5, "left", 800);
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.025)"; ctx.fillRect(hx, sy, hw, sh); ctx.restore();
    const Y = (v: number) => sy + sh - ((v + 0.2) / 1.2) * sh;
    seg(ctx, hx, Y(0), hx + hw, Y(0), "rgba(15,23,42,0.2)", 1);
    ctx.save(); ctx.strokeStyle = COL.b; ctx.lineWidth = 2.4; ctx.beginPath();
    for (let q = 0; q <= PE_MAX; q++) { const x = hx + q * cw + cw / 2, y = Y(posSim(Math.round(pv), q, PE_D)); if (q === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke(); ctx.restore();
    [0, 10, 20, 30, 40, 50].forEach((q) => text(ctx, String(q), hx + q * cw + cw / 2, sy + sh + 12, MUTED, 11, "center", 500));
    F.add({ id: "scrub", x: hx + hw / 2, y: (hy + sy + sh) / 2, w: hw, hh: sy + sh - hy, move: (mx) => { setPlaying(false); setP(Math.round(clamp((mx - hx) / cw, 0, PE_MAX))); } });
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={600}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => setPlaying((v) => !v)}>{playing ? T.pause : T.play}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.pos} <b>{p}</b></span>
        <input type="range" min={0} max={PE_MAX} step={1} value={p} onChange={(e) => { setPlaying(false); setP(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

