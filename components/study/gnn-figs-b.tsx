"use client";

/** GNN essay figures for 04 (oversmoothing), 05 (GAT) and 06 (WL and GIN). */

import { useRef, useState } from "react";
import { INK, MUTED, disc, fmt, lerp, paper, plane, rgba, seg, tag, text, textWidth, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import { gnnFig } from "./gnn-essay-copy";
import {
  AHAT, CLUB, EIG, HI, JOHN, LABELED, N, NB, NB_SELF, SHARE_LIMIT, SMOOTH_MAX, UNLABELED, WL_PAIRS, gatScaled, gatTrained, gcnRuns, histKey,
  shareRange, smoothCorrect, smoothShares, wlColors, type SmallGraph,
} from "./gnn-essay-math";
import { C, at, drawClub, edgesOf, karatePts, member, nodeR, rbox, sideColor, wrongMark, type Box } from "./gnn-figkit";

const F = gnnFig;
const isWrong = (p: number, i: number) => p !== 0.5 && (p > 0.5 ? 1 : 0) !== CLUB[i];

/* ------------------------------------------------------------------ */
/* 04a · Multiply by Â again and again: every share drifts to 50.7%     */
/* ------------------------------------------------------------------ */

// rows of the dot chart: Mr. Hi's side first, then John A.'s, each by member number
const ROWS = [...Array.from({ length: N }, (_, i) => i).filter((i) => CLUB[i] === 0), ...Array.from({ length: N }, (_, i) => i).filter((i) => CLUB[i] === 1)];

export function SmoothFig() {
  const T = F.smooth;
  const [L, setL] = useState(3);
  const cur = useRef<number[] | null>(null);
  const { ref, props } = useFig((ctx, w, h, _t, f) => {
    const wide = w >= 620, p = smoothShares(L);
    const GB: Box = wide ? { x: 4, y: 26, w: w * 0.47, h: h - 40 } : { x: 4, y: 22, w: w - 8, h: 196 };
    const { pts, r } = drawClub(ctx, GB, (i) => sideColor(p[i], SMOOTH_KNOWN(L, i)), { ring: (i) => (LABELED.includes(i) ? INK : undefined) });
    UNLABELED.forEach((i) => { if (SMOOTH_KNOWN(L, i) && isWrong(p[i], i)) wrongMark(ctx, pts[i], r); });
    tag(ctx, `L = ${L}`, GB.x + 4, 12, INK, 14, "left", 800);

    // dot chart: one row per member, x = John A.'s share
    if (!cur.current) cur.current = [...p];
    const c = cur.current;
    for (let i = 0; i < N; i++) c[i] = f.reduce ? p[i] : lerp(c[i], p[i], 0.18);
    const x0 = wide ? w * 0.53 : 34, x1 = wide ? w - 24 : w - 18, y0 = wide ? 46 : GB.y + GB.h + 40;
    const rowH = wide ? Math.min(8.4, (h - y0 - 74) / (N + 2)) : 7.4, gap = rowH * 1.5;
    const X = (v: number) => x0 + v * (x1 - x0), Y = (n: number) => y0 + n * rowH + (n >= 17 ? gap : 0);
    tag(ctx, T.strip, x0, y0 - 24, INK, 12.5, "left", 800);
    ctx.save();
    ctx.fillStyle = rgba(C.hi, 0.05); ctx.fillRect(X(0), y0 - 8, X(0.5) - X(0), Y(N - 1) - y0 + 16);
    ctx.fillStyle = rgba(C.john, 0.05); ctx.fillRect(X(0.5), y0 - 8, X(1) - X(0.5), Y(N - 1) - y0 + 16);
    ctx.restore();
    seg(ctx, X(0.5), y0 - 10, X(0.5), Y(N - 1) + 10, "rgba(31,36,48,0.45)", 1.2, [4, 4]);
    ROWS.forEach((i, n) => {
      seg(ctx, X(0), Y(n), X(1), Y(n), "rgba(15,23,42,0.05)", 1);
      const known = SMOOTH_KNOWN(L, i), lead = i === HI || i === JOHN;
      if (!known) { disc(ctx, X(0.5), Y(n), 2.2, "#c3c8d0", null); return; }
      disc(ctx, X(c[i]), Y(n), lead ? 4.6 : 3.4, CLUB[i] ? C.john : C.hi, lead ? INK : null, 1.4);
      if (!lead && isWrong(p[i], i)) disc(ctx, X(c[i]), Y(n), 5.6, null, C.wrong, 1.4);
      if (lead) { const right = c[i] < 0.75; tag(ctx, i === HI ? T.hi : T.john, X(c[i]) + (right ? 9 : -9), Y(n), INK, 11.5, right ? "left" : "right", 700); }
    });
    const yb = Y(N - 1) + 18;
    tag(ctx, `0 · ${F.sides.hi}`, X(0), yb, C.hi, 11, "left", 700);
    tag(ctx, T.tie, X(0.5), yb, MUTED, 11, "center", 700);
    tag(ctx, `${F.sides.john} · 1`, X(1), yb, C.john, 11, "right", 700);
    const ry = yb + 24, ok = smoothCorrect(L);
    tag(ctx, T.correct, x0, ry, MUTED, 12, "left", 600);
    tag(ctx, `${ok} ${T.of}`, x0 + textWidth(ctx, T.correct, 12, 600) + 8, ry, ok >= 28 ? C.ok : ok <= 20 ? C.wrong : INK, 16, "left", 800);
    if (L >= 40) tag(ctx, T.limit(`John A. ${fmt(SHARE_LIMIT * 100, 1)}%`), x1, ry, C.john, 12.5, "right", 800);
    else if (wide) tag(ctx, `${T.range} ${fmt(shareRange(L), 3)}`, x1, ry, MUTED, 11.5, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={560}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.L} <b>{L}</b></span>
        <input type="range" min={0} max={SMOOTH_MAX} step={1} value={L} onChange={(e) => setL(Number(e.target.value))} />
      </label>
    </Figure>
  );
}
const SMOOTH_KNOWN = (L: number, i: number) => L > 0 || i === HI || i === JOHN;

/* ------------------------------------------------------------------ */
/* 04b · Why: every eigen-direction but one dies like |λ|^L             */
/* ------------------------------------------------------------------ */

export function EigenFig() {
  const T = F.eigen;
  const [L, setL] = useState(8);
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, vals = EIG.vals;
    // bars
    const bx0 = wide ? 26 : 22, bx1 = wide ? w * 0.47 : w - 12, by = wide ? 40 : 34, bh = wide ? h - 92 : 170;
    const lo = -0.5, hi = 1.0, Yb = (v: number) => by + 14 + ((hi - v) / (hi - lo)) * (bh - 14);
    tag(ctx, T.bars, bx0, by - 16, INK, 12.5, "left", 800);
    seg(ctx, bx0, Yb(0), bx1, Yb(0), "rgba(15,23,42,0.35)", 1);
    const bw = (bx1 - bx0) / vals.length;
    vals.forEach((v, k) => {
      const x = bx0 + k * bw + 1, live = Math.sign(v) * Math.pow(Math.abs(v), L);
      ctx.save();
      ctx.strokeStyle = "rgba(31,36,48,0.28)"; ctx.lineWidth = 1;
      ctx.strokeRect(x, Math.min(Yb(v), Yb(0)), bw - 2, Math.abs(Yb(v) - Yb(0)));
      ctx.fillStyle = k === 0 ? C.sel : k === 1 ? rgba(C.john, 0.85) : rgba(C.sel, 0.45);
      ctx.fillRect(x, Math.min(Yb(live), Yb(0)), bw - 2, Math.abs(Yb(live) - Yb(0)));
      ctx.restore();
    });
    tag(ctx, T.l1, bx0 + bw / 2 + 2, Yb(1) - 10, C.sel, 12, "left", 800);
    tag(ctx, `λ₂ = ${fmt(vals[1], 3)}`, bx0 + 1.5 * bw + 8, Yb(vals[1]) - 2, C.john, 12, "left", 800);
    tag(ctx, `λ₃₄ = ${fmt(vals[N - 1], 3)}`, bx1, Yb(vals[N - 1]) + 12, MUTED, 11.5, "right", 700);
    tag(ctx, "1", bx0 - 6, Yb(1), MUTED, 11, "right", 600);
    tag(ctx, "0", bx0 - 6, Yb(0), MUTED, 11, "right", 600);
    tag(ctx, L >= 32 ? `L = ${L} · ${T.survive}` : `L = ${L}`, bx0, Yb(lo) + 14, L >= 32 ? C.sel : MUTED, 12, "left", 700);

    // log chart of the share range against L, with λ₂^L beside it
    const cx0 = wide ? w * 0.56 : 40, cx1 = wide ? w - 20 : w - 14, cy0 = wide ? 40 : by + bh + 52, cy1 = wide ? h - 54 : h - 40;
    const decades = 4, Xc = (l: number) => cx0 + (l / SMOOTH_MAX) * (cx1 - cx0), Yc = (v: number) => cy0 + (-Math.log10(Math.max(v, 1e-6)) / decades) * (cy1 - cy0);
    tag(ctx, T.chart, cx0, cy0 - 16, INK, 12.5, "left", 800);
    for (let d = 0; d <= decades; d++) {
      seg(ctx, cx0, Yc(Math.pow(10, -d)), cx1, Yc(Math.pow(10, -d)), "rgba(15,23,42,0.07)", 1);
      tag(ctx, d === 0 ? "1" : `10⁻${"⁰¹²³⁴"[d]}`, cx0 - 6, Yc(Math.pow(10, -d)), MUTED, 11, "right", 600);
    }
    seg(ctx, cx0, cy1, cx1, cy1, "rgba(15,23,42,0.3)", 1);
    [0, 16, 32, 48, 64].forEach((l) => tag(ctx, String(l), Xc(l), cy1 + 12, MUTED, 11, "center", 600));
    ctx.save();
    ctx.setLineDash([5, 4]); ctx.strokeStyle = rgba(C.john, 0.9); ctx.lineWidth = 1.6; ctx.beginPath();
    for (let l = 0; l <= SMOOTH_MAX; l++) { const v = Math.pow(vals[1], l); if (l === 0) ctx.moveTo(Xc(l), Yc(v)); else ctx.lineTo(Xc(l), Yc(v)); }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = C.sel; ctx.lineWidth = 2.2; ctx.beginPath();
    for (let l = 0; l <= SMOOTH_MAX; l++) { const v = shareRange(l); if (l === 0) ctx.moveTo(Xc(l), Yc(v)); else ctx.lineTo(Xc(l), Yc(v)); }
    ctx.stroke();
    ctx.restore();
    seg(ctx, Xc(L), cy0, Xc(L), cy1, "rgba(31,36,48,0.3)", 1, [3, 3]);
    disc(ctx, Xc(L), Yc(shareRange(L)), 5, C.sel, "#ffffff", 1.5);
    disc(ctx, Xc(L), Yc(Math.pow(vals[1], L)), 4, C.john, "#ffffff", 1.5);
    const lx = Xc(L) > (cx0 + cx1) / 2 ? Xc(L) - 10 : Xc(L) + 10, al: CanvasTextAlign = Xc(L) > (cx0 + cx1) / 2 ? "right" : "left";
    tag(ctx, `${F.smooth.range.split(" ")[0]} ${shareRange(L) < 0.001 ? shareRange(L).toExponential(1) : fmt(shareRange(L), 3)}`, lx, Yc(shareRange(L)) - 14, C.sel, 12, al, 800);
    tag(ctx, `${T.rate} = ${Math.pow(vals[1], L) < 0.001 ? Math.pow(vals[1], L).toExponential(1) : fmt(Math.pow(vals[1], L), 3)}`, lx, Yc(Math.pow(vals[1], L)) + 22, C.john, 12, al, 800);
    tag(ctx, "L", cx1, cy1 + 26, MUTED, 11, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={520}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.L} <b>{L}</b></span>
        <input type="range" min={0} max={SMOOTH_MAX} step={1} value={L} onChange={(e) => setL(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05a · Who listens to whom: degree weights against learned attention  */
/* ------------------------------------------------------------------ */

export function AttnFig() {
  const T = F.attn;
  const [model, setModel] = useState(1);
  const [sel, setSel] = useState(31);
  const { ref, props } = useFig((ctx, w, h, _t, f) => {
    const wide = w >= 620, js = NB_SELF[sel];
    const gcnRow = js.map((j) => AHAT[sel][j]), gs = gcnRow.reduce((a, b) => a + b, 0);
    const shares = [gcnRow.map((v) => v / gs), gatTrained().b.alpha[sel]];
    const preds = [gcnRuns().on.p[300], gatTrained().pJohn];
    const cur = shares[model], p = preds[model];
    const GB: Box = wide ? { x: 4, y: 26, w: w * 0.54, h: h - 40 } : { x: 4, y: 22, w: w - 8, h: 210 };
    const r = nodeR(GB), pts = karatePts(GB, r + 3);
    edgesOf(ctx, pts);
    js.forEach((j, t) => { if (j !== sel) seg(ctx, pts[j][0], pts[j][1], pts[sel][0], pts[sel][1], rgba(C.sel, 0.75), 0.8 + 11 * cur[t], undefined, "round"); });
    const nb = new Set(NB[sel]);
    for (let i = 0; i < N; i++) {
      member(ctx, pts[i], r, sideColor(p[i]), { dim: i !== sel && !nb.has(i), ring: i === sel ? C.sel : LABELED.includes(i) ? INK : undefined, ringW: i === sel ? 3 : 1.4, label: String(i + 1) });
      if (UNLABELED.includes(i) && isWrong(p[i], i) && (i === sel || nb.has(i))) wrongMark(ctx, pts[i], r);
      f.add({ id: `n${i}`, x: pts[i][0], y: pts[i][1], r: Math.max(12, r + 3), tap: () => setSel(i) });
    }
    disc(ctx, pts[sel][0], pts[sel][1], r + 5 + 8 * cur[0], null, rgba(C.sel, 0.5), 1 + 6 * cur[0]);
    tag(ctx, `${T.models[model]} · ${model ? T.gatNote : T.gcnNote}`, GB.x + 4, 12, INK, 12.5, "left", 800);
    if (f.fresh) tag(ctx, T.hint, GB.x + GB.w - 4, 12, rgba(C.sel, 0.9), 12, "right", 700);

    // list: each friend's share under both models, this model solid
    const x0 = wide ? w * 0.57 : 12, x1 = w - 14, y0 = wide ? 26 : GB.y + GB.h + 18;
    const ps = p[sel], wrong = UNLABELED.includes(sel) && isWrong(ps, sel);
    tag(ctx, `${F.m(sel)} · ${T.pred}`, x0, y0, MUTED, 12, "left", 600);
    tag(ctx, `${ps > 0.5 ? F.sides.john : F.sides.hi} ${Math.round(Math.max(ps, 1 - ps) * 100)}%`, x0, y0 + 22, ps > 0.5 ? C.john : C.hi, 16, "left", 800);
    tag(ctx, `${T.truth(CLUB[sel] ? F.sides.john : F.sides.hi)} · ${LABELED.includes(sel) ? "label" : wrong ? T.wrong : T.right}`, x0 + (wide ? 0 : w / 2 - 10), y0 + (wide ? 44 : 22), wrong ? C.wrong : MUTED, 12, "left", 700);
    const order = js.map((j, t) => t).sort((a, b) => cur[b] - cur[a]);
    const maxRows = wide ? Math.floor((h - y0 - 84) / 16) : 6, rows = order.slice(0, maxRows);
    const ly = y0 + (wide ? 72 : 48), lw = x1 - x0 - 98;
    tag(ctx, T.share, x0, ly, INK, 12, "left", 800);
    rows.forEach((t, n) => {
      const y = ly + 18 + n * 16, j = js[t];
      tag(ctx, j === sel ? T.self : String(j + 1), x0 + 26, y, j === sel ? C.sel : INK, 11.5, "right", 700);
      const bx = x0 + 34;
      ctx.save();
      ctx.strokeStyle = rgba(C.sel, 0.45); ctx.lineWidth = 1;
      ctx.strokeRect(bx, y - 5, lw * shares[1 - model][t], 10);
      ctx.fillStyle = sideColor(p[j]);
      ctx.fillRect(bx, y - 5, lw * cur[t], 10);
      ctx.restore();
      tag(ctx, `${Math.round(cur[t] * 100)}%`, bx + lw + 8, y, INK, 11.5, "left", 700);
    });
    if (order.length > rows.length) tag(ctx, `+ ${order.length - rows.length}`, x0 + 26, ly + 18 + rows.length * 16, MUTED, 11.5, "right", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={410} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={F.attn.model}>
        <span>{F.attn.model}</span>
        {F.attn.models.map((n, i) => (
          <button key={n} type="button" className={model === i ? "on" : ""} onClick={() => setModel(i)}>{n}</button>
        ))}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · One yardstick for everyone: the score a_r · z_j                */
/* ------------------------------------------------------------------ */

const SCORE_MEMBERS = [31, 30, 8, 13];

export function ScoreFig() {
  const T = F.score;
  const [c, setC] = useState(1);
  const [sel, setSel] = useState(31);
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, g = gatScaled(sel, c), stick = g.stick;
    const lo = Math.min(-4.5, ...stick) - 0.3, hi = Math.max(6, ...stick) + 0.3;
    const x0 = wide ? 36 : 18, x1 = w - (wide ? 36 : 18), ax = wide ? h * 0.6 : h * 0.5;
    const X = (v: number) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
    tag(ctx, T.stick, x0, 16, INK, 12.5, "left", 800);
    seg(ctx, x0, ax, x1, ax, "rgba(15,23,42,0.35)", 1.2);
    const ey = ax + 14;
    tag(ctx, T.hiEnd, x1, ey, C.hi, 11.5, "right", 700);
    tag(ctx, T.johnEnd, x0, ey, C.john, 11.5, "left", 700);
    // everyone on the stick, stacked where they pile up
    const fr = new Set(g.js);
    const used: number[][] = [];
    const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => stick[a] - stick[b]);
    order.forEach((i) => {
      const x = X(stick[i]);
      let lv = 0;
      while ((used[lv] ?? []).some((u) => Math.abs(u - x) < 9)) lv++;
      (used[lv] ??= []).push(x);
      const y = ax + 30 + lv * Math.min(9, (h - ax - 44) / 10);
      disc(ctx, x, y, fr.has(i) ? 4.4 : 3.2, CLUB[i] ? C.john : C.hi, fr.has(i) ? INK : null, 1.2);
    });
    // this member's friends: attention bars standing on the stick
    const barMax = ax - 54;
    g.js.forEach((j, t) => {
      const x = X(stick[j]), bh = barMax * g.alpha[t];
      ctx.save();
      ctx.fillStyle = rgba(CLUB[j] ? C.john : C.hi, 0.75);
      ctx.fillRect(x - 5, ax - bh, 10, bh);
      ctx.restore();
      disc(ctx, x, ax, 5, CLUB[j] ? C.john : C.hi, INK, 1.4);
    });
    // labels for the largest weights, skipping ones that would collide
    const placed: number[][] = [];
    g.js.map((j, t) => t).sort((a, b) => g.alpha[b] - g.alpha[a]).slice(0, 4).forEach((t) => {
      const j = g.js[t], x = X(stick[j]);
      let y = ax - barMax * g.alpha[t] - 10;
      while (placed.some(([px, py]) => Math.abs(px - x) < 58 && Math.abs(py - y) < 15)) y -= 16;
      placed.push([x, y]);
      tag(ctx, `${j === sel ? F.attn.self : j + 1} ${Math.round(g.alpha[t] * 100)}%`, x, y, INK, 11.5, "center", 700);
    });
    tag(ctx, `${F.m(sel)} · ${T.weights}`, x0, 36, MUTED, 12, "left", 600);
    // prediction
    const ps = g.pJohn, wrong = isWrong(ps, sel);
    const px = x1, py = wide ? 36 : h - 22;
    const pw = wide ? 160 : 130;
    tag(ctx, `${T.pred}: ${ps > 0.5 ? F.sides.john : F.sides.hi} ${Math.round(Math.max(ps, 1 - ps) * 100)}%`, px, wide ? 16 : py - 18, ps > 0.5 ? C.john : C.hi, 12.5, "right", 800);
    ctx.save();
    ctx.fillStyle = C.hi; ctx.fillRect(px - pw, py - 5, pw * (1 - ps), 10);
    ctx.fillStyle = C.john; ctx.fillRect(px - pw + pw * (1 - ps), py - 5, pw * ps, 10);
    ctx.restore();
    tag(ctx, wrong ? F.attn.wrong : F.attn.right, px - pw - 8, py, wrong ? C.wrong : C.ok, 12, "right", 800);
    if (Math.abs(c) < 0.03) tag(ctx, T.uniform, x0, wide ? h - 18 : py, MUTED, 12, "left", 700);
    else if (c < 0) tag(ctx, T.reverse, x0, wide ? h - 18 : py, MUTED, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={400}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.member}>
        <span>{T.member}</span>
        {SCORE_MEMBERS.map((i) => (
          <button key={i} type="button" className={sel === i ? "on" : ""} onClick={() => setSel(i)}>{i + 1}</button>
        ))}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.scale} <b>{fmt(c, 2)}</b></span>
        <input type="range" min={-1} max={2} step={0.05} value={c} onChange={(e) => setC(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06a · Colour refinement, round by round                              */
/* ------------------------------------------------------------------ */

const PAL = ["#a3a9b4", "#2a6fd6", "#c27300", "#0f9d6a", "#7c3aed", "#e0314f", "#0e7fc7", "#9a6b3f", "#d6409f", "#6b8e23", "#14b8a6", "#f59e0b"];
const WL_R = 3;

function smallGraph(ctx: CanvasRenderingContext2D, b: Box, g: SmallGraph, cols: number[], r: number, label?: (i: number) => string) {
  const pts = g.pos.map((p) => at(b, p, r + 4));
  edgesOf(ctx, pts, g.edges, "rgba(31,36,48,0.45)", 1.8);
  pts.forEach((p, i) => member(ctx, p, r, PAL[cols[i] % PAL.length], { label: label ? label(i) : null }));
  return pts;
}
function histogram(ctx: CanvasRenderingContext2D, x: number, y: number, cols: number[], maxW: number) {
  const hm = new Map<number, number>();
  cols.forEach((c) => hm.set(c, (hm.get(c) ?? 0) + 1));
  let cx = x;
  [...hm.entries()].sort((a, b) => a[0] - b[0]).forEach(([c, n]) => {
    const s = `×${n}`, wd = 14 + textWidth(ctx, s, 12, 700) + 10;
    if (cx + wd > x + maxW) return;
    rbox(ctx, cx, y - 6, 12, 12, PAL[c % PAL.length], null, 1, 3);
    tag(ctx, s, cx + 15, y, INK, 12, "left", 700);
    cx += wd;
  });
}

export function WlFig() {
  const T = F.wl;
  const [pair, setPair] = useState(0);
  const [round, setRound] = useState(0);
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, pr = WL_PAIRS[pair], cols = wlColors([pr.a, pr.b], WL_R)[round];
    const all = wlColors([pr.a, pr.b], WL_R), split = all.findIndex((c) => histKey(c[0]) !== histKey(c[1]));
    const gw = wide ? w / 2 - 40 : w / 2 - 10, gh = wide ? h - 150 : 170;
    const boxes: Box[] = [{ x: wide ? 20 : 4, y: 40, w: gw, h: gh }, { x: wide ? w / 2 + 20 : w / 2 + 6, y: 40, w: gw, h: gh }];
    const r = wide ? 13 : 7;
    [pr.a, pr.b].forEach((g, k) => {
      const b = boxes[k];
      tag(ctx, T.names[pair][k], b.x + b.w / 2, 18, INK, 13, "center", 800);
      smallGraph(ctx, b, g, cols[k], r);
      tag(ctx, T.hist, b.x + 4, b.y + b.h + 16, MUTED, 11.5, "left", 600);
      histogram(ctx, b.x + 4, b.y + b.h + 38, cols[k], b.w - 8);
    });
    if (wide) seg(ctx, w / 2, 20, w / 2, h - 70, "rgba(15,23,42,0.1)", 1);
    const differ = histKey(cols[0]) !== histKey(cols[1]);
    const msg = differ ? T.split(split) : split < 0 && round === WL_R ? T.never : T.same;
    const vy = wide ? h - 28 : h - 26;
    rbox(ctx, wide ? w / 2 - 250 : 8, vy - 15, wide ? 500 : w - 16, 30, differ ? rgba(C.ok, 0.1) : split < 0 && round === WL_R ? rgba(C.wrong, 0.08) : "rgba(15,23,42,0.04)", null);
    tag(ctx, msg, w / 2, vy, differ ? C.ok : split < 0 && round === WL_R ? C.wrong : MUTED, wide ? 13 : 12, "center", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={330}>
      <div className="ad-ctl ad-seg" role="group" aria-label={F.wl.pair}>
        <span>{F.wl.pair}</span>
        {F.wl.pairs.map((n, i) => (
          <button key={n} type="button" className={pair === i ? "on" : ""} onClick={() => { setPair(i); setRound(0); }}>{n}</button>
        ))}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 180px" }}>
        <span>{F.wl.round} <b>{round}</b></span>
        <input type="range" min={0} max={WL_R} step={1} value={round} onChange={(e) => setRound(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06b · Multisets that mean and max cannot tell apart                  */
/* ------------------------------------------------------------------ */

const PRESETS: number[][][] = [[[0, 0], [0, 0, 0]], [[1, 0], [1, 0, 0]], [[1, 0], [1, 1, 0, 0]]];
const MS_COL = ["#e0314f", "#0f9d6a"];   // red, green

function aggVec(ns: number[], how: number): [number, number] {
  const r = ns.filter((c) => c === 0).length, g = ns.length - r;
  if (how === 0) return [r, g];
  if (how === 1) return ns.length ? [r / ns.length, g / ns.length] : [0, 0];
  return [r > 0 ? 1 : 0, g > 0 ? 1 : 0];
}

export function MultisetFig() {
  const T = F.mset;
  const [preset, setPreset] = useState(1);
  const [sets, setSets] = useState<number[][]>(PRESETS[1].map((s) => [...s]));
  const { ref, props } = useFig((ctx, w, h, _t, f) => {
    const wide = w >= 620;
    const starW = wide ? w * 0.25 : w / 2, starH = wide ? h - 70 : 190;
    const flip = (k: number, n: number) => setSets((ss) => ss.map((s, a) => (a === k ? s.map((c, b) => (b === n ? 1 - c : c)) : s)));
    const grow = (k: number, d: number) => setSets((ss) => ss.map((s, a) => (a === k ? (d > 0 ? (s.length < 6 ? [...s, s[s.length - 1] ?? 0] : s) : s.length > 1 ? s.slice(0, -1) : s) : s)));
    sets.forEach((ns, k) => {
      const cx = starW * k + starW / 2, cy = 30 + starH * 0.45, R = Math.min(starW * 0.34, starH * 0.34);
      ns.forEach((c, n) => {
        const a = -Math.PI / 2 + (2 * Math.PI * n) / ns.length + (ns.length === 2 ? Math.PI / 2 : 0), x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
        seg(ctx, cx, cy, x, y, "rgba(31,36,48,0.45)", 1.8);
        disc(ctx, x, y, 12, MS_COL[c], "#ffffff", 2);
        f.add({ id: `s${k}-${n}`, x, y, r: 16, tap: () => flip(k, n) });
      });
      disc(ctx, cx, cy, 14, "#2a6fd6", INK, 2);
      text(ctx, k === 0 ? T.v : T.v2, cx, cy + 0.5, "#ffffff", 13, "center", 800);
      // + and − chips
      const by = cy + R + 34;
      [[-1, T.remove], [1, T.add]].forEach(([d, s], m) => {
        const bx = cx + (m === 0 ? -40 : 40);
        rbox(ctx, bx - 34, by - 12, 68, 24, "#ffffff", "rgba(15,23,42,0.25)", 1.2, 12);
        text(ctx, s as string, bx, by + 0.5, INK, 12, "center", 700);
        f.add({ id: `b${k}${m}`, x: bx, y: by, w: 70, hh: 26, tap: () => grow(k, d as number) });
      });
    });
    tag(ctx, T.tap, 8, 14, MUTED, 12, "left", 600);
    // three planes: sum, mean, max of one-hot colours (red = x, green = y)
    const px0 = wide ? w * 0.52 : 6, pw = wide ? (w - px0 - 12) / 3 : (w - 12) / 3, py = wide ? 40 : starH + 78, ph = wide ? h - 110 : h - starH - 150;
    T.aggs.forEach((name, how) => {
      const va = aggVec(sets[0], how), vb = aggVec(sets[1], how);
      const m = how === 0 ? Math.max(3, va[0], va[1], vb[0], vb[1]) + 0.6 : 1.25;
      const B: Bounds = [-0.25, m, -0.25, m];
      const P = plane(px0 + how * pw + 6, py + 16, pw - 12, ph - 16, B);
      paper(ctx, P, how === 0 ? 1 : 0.5);
      tag(ctx, name, px0 + how * pw + pw / 2, py, INK, 13, "center", 800);
      const same = Math.hypot(va[0] - vb[0], va[1] - vb[1]) < 1e-9;
      disc(ctx, P.X(vb[0]), P.Y(vb[1]), 10, null, "#2a6fd6", 2.4);
      disc(ctx, P.X(va[0]), P.Y(va[1]), 5.5, "#2a6fd6", null);
      const ly = P.Y(-0.25) + 14;
      tag(ctx, T.red, P.X(m) - 2, P.Y(0) + 9, MS_COL[0], 11, "right", 700);
      tag(ctx, T.green, P.X(0) + 4, P.Y(m) + 8, MS_COL[1], 11, "left", 700);
      tag(ctx, `${T.v} (${fmtN(va[0])}, ${fmtN(va[1])})`, px0 + how * pw + pw / 2, ly, INK, 11.5, "center", 700);
      tag(ctx, `${T.v2} (${fmtN(vb[0])}, ${fmtN(vb[1])})`, px0 + how * pw + pw / 2, ly + 16, MUTED, 11.5, "center", 700);
      tag(ctx, same ? T.same : T.diff, px0 + how * pw + pw / 2, ly + 36, same ? C.wrong : C.ok, wide ? 12 : 11, "center", 800);
    });
    tag(ctx, `● ${T.v}   ○ ${T.v2}`, wide ? w - 12 : w - 8, 14, "#2a6fd6", 12, "right", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={540}>
      <div className="ad-ctl ad-seg" role="group" aria-label={F.mset.preset}>
        <span>{F.mset.preset}</span>
        {F.mset.presets.map((n, i) => (
          <button key={n} type="button" className={preset === i ? "on" : ""} onClick={() => { setPreset(i); setSets(PRESETS[i].map((s) => [...s])); }}>{n}</button>
        ))}
      </div>
    </Figure>
  );
}
const fmtN = (v: number) => (Number.isInteger(v) ? String(v) : fmt(v, 2));

