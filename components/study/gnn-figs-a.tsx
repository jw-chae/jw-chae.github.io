"use client";

/** GNN essay figures for 01 (the graph and its numbering), 02 (message passing) and 03 (GCN). */

import { useRef, useState } from "react";
import { INK, MUTED, clipTo, disc, fmt, lerp, paper, plane, rgba, seg, span, tag, textWidth, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import { gnnFig } from "./gnn-essay-copy";
import {
  CLUB, DEG, EDGES, GCN_STEPS, HI, HOPS, JOHN, LABELED, N, NB, SPREAD, UNLABELED, edgeWeights, gather, gcnRuns, mlpAnswer, onesAfter, renumber,
  ruleAnswer, share, spreadStats, type Agg, type Norm, type V2,
} from "./gnn-essay-math";
import { C, arrowPx, drawClub, edgesOf, karatePts, legend, member, nodeR, sideColor, wrap, wrongMark, type Box } from "./gnn-figkit";

const F = gnnFig;
const isWrong = (p: number, i: number) => p !== 0.5 && (p > 0.5 ? 1 : 0) !== CLUB[i];
const leaderFill = (i: number) => (i === HI ? C.hi : C.john);

/* ------------------------------------------------------------------ */
/* 01a · One graph, two numberings: the picture stays, the matrix moves */
/* ------------------------------------------------------------------ */

export function AdjFig() {
  const T = F.adj;
  const [seed, setSeed] = useState(0);
  const [sel, setSel] = useState(-1);
  const anim = useRef({ from: renumber(0), to: renumber(0), t0: -10, key: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const a = anim.current;
    if (a.key !== seed) { a.from = a.to; a.to = renumber(seed); a.t0 = t; a.key = seed; }
    const u = f.reduce ? 1 : span(t - a.t0, 0, 0.8);
    const slot = a.to, wide = w >= 620;
    const GB: Box = wide ? { x: 8, y: 30, w: w * 0.55 - 16, h: h - 84 } : { x: 4, y: 26, w: w - 8, h: 236 };
    const M = wide ? Math.min(h - 96, w * 0.45 - 30) : Math.min(w - 44, 300);
    const cell = M / N, mx = wide ? w * 0.55 + (w * 0.45 - M) / 2 + 6 : (w - M) / 2 + 8, my = wide ? 52 : GB.y + GB.h + 40;
    const nbSel = sel >= 0 ? new Set(NB[sel]) : null;

    // the graph
    tag(ctx, T.graph, GB.x + 4, 14, INK, 13, "left", 800);
    const r = nodeR(GB), pts = karatePts(GB, r + 3);
    edgesOf(ctx, pts);
    if (sel >= 0) edgesOf(ctx, pts, EDGES.filter(([p, q]) => p === sel || q === sel), rgba(C.sel, 0.75), 2);
    for (let i = 0; i < N; i++) {
      const lead = i === HI || i === JOHN;
      const fill = i === sel ? C.sel : nbSel?.has(i) ? "#d9ccf7" : lead ? leaderFill(i) : "#eef0f3";
      member(ctx, pts[i], r, fill, { label: String(slot[i] + 1), labelColor: i === sel || lead ? "#ffffff" : INK, ring: lead ? INK : undefined, ringW: 1.4 });
      f.add({ id: `n${i}`, x: pts[i][0], y: pts[i][1], r: Math.max(12, r + 3), tap: () => setSel(i === sel ? -1 : i) });
    }
    tag(ctx, T.numbering(seed), GB.x + GB.w - 4, 14, seed ? C.sel : MUTED, 12, "right", 700);
    if (f.fresh) tag(ctx, T.hint, pts[16][0] + 2, pts[16][1] + r + 14, rgba(C.sel, 0.9), 12, "left", 700);

    // the matrix in slot order; on a renumbering every filled cell slides to its new place
    tag(ctx, T.matrix, mx, my - 18, INK, 13, "left", 800);
    ctx.save();
    ctx.fillStyle = "rgba(15,23,42,0.035)";
    ctx.fillRect(mx, my, M, M);
    if (sel >= 0) {
      ctx.fillStyle = rgba(C.sel, 0.1);
      ctx.fillRect(mx, my + slot[sel] * cell, M, cell);
      ctx.fillRect(mx + slot[sel] * cell, my, cell, M);
    }
    const pos = (i: number) => lerp(a.from[i], a.to[i], u);
    EDGES.forEach(([p, q]) => {
      const on = sel >= 0 && (p === sel || q === sel);
      ctx.fillStyle = on ? C.sel : "rgba(31,36,48,0.78)";
      ctx.fillRect(mx + pos(q) * cell + 0.5, my + pos(p) * cell + 0.5, cell - 1, cell - 1);
      ctx.fillRect(mx + pos(p) * cell + 0.5, my + pos(q) * cell + 0.5, cell - 1, cell - 1);
    });
    ctx.strokeStyle = "rgba(15,23,42,0.2)";
    ctx.lineWidth = 1;
    ctx.strokeRect(mx, my, M, M);
    ctx.restore();
    // leaders' rows
    disc(ctx, mx - 7, my + (pos(HI) + 0.5) * cell, 3.6, C.hi, null);
    disc(ctx, mx - 7, my + (pos(JOHN) + 0.5) * cell, 3.6, C.john, null);
    tag(ctx, "1", mx - 13, my + cell / 2, MUTED, 11, "right", 600);
    tag(ctx, "34", mx - 13, my + M - cell / 2, MUTED, 11, "right", 600);
    tag(ctx, "1", mx + cell / 2, my + M + 11, MUTED, 11, "center", 600);
    tag(ctx, "34", mx + M - cell / 2, my + M + 11, MUTED, 11, "center", 600);
    for (let s = 0; s < N; s++) {
      const who = slot.indexOf(s);
      f.add({ id: `r${s}`, x: mx + M / 2, y: my + (s + 0.5) * cell, w: M, hh: cell, tap: () => setSel(who === sel ? -1 : who) });
    }
    const note = sel >= 0 ? T.row(slot[sel] + 1, DEG[sel]) : seed > 0 && !wide ? T.same : T.cell;
    tag(ctx, note, mx, my + M + 30, sel >= 0 || (seed > 0 && !wide) ? C.sel : MUTED, 12, "left", 700);
    if (seed > 0 && wide) {
      tag(ctx, T.same, GB.x + 4, h - 38, C.sel, 12.5, "left", 700);
      tag(ctx, T.ways, GB.x + 4, h - 18, MUTED, 12, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={640}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={seed > 0 ? "on" : ""} onClick={() => setSeed((s) => s + 1)}>{T.renumber}</button>
        {seed > 0 ? <button type="button" onClick={() => setSeed(0)}>{T.original}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b · Renumber: the matrix-reading MLP breaks, the neighbour rule not */
/* ------------------------------------------------------------------ */

export function PermFig() {
  const T = F.perm;
  const [seed, setSeed] = useState(0);
  const cache = useRef(new Map<number, { mlp: number[]; rule: number[] }>());
  const { ref, props } = useFig((ctx, w, h) => {
    if (!cache.current.has(seed)) { const s = renumber(seed); cache.current.set(seed, { mlp: mlpAnswer(s), rule: ruleAnswer(s) }); }
    const ans = cache.current.get(seed) as { mlp: number[]; rule: number[] }, slot = renumber(seed);
    const wide = w >= 620;
    const panels: { box: Box; p: number[]; title: string; sub: string }[] = wide
      ? [{ box: { x: 6, y: 50, w: w / 2 - 14, h: h - 118 }, p: ans.mlp, title: T.mlp, sub: T.mlpSub }, { box: { x: w / 2 + 8, y: 50, w: w / 2 - 14, h: h - 118 }, p: ans.rule, title: T.rule, sub: T.ruleSub }]
      : [{ box: { x: 4, y: 48, w: w - 8, h: 196 }, p: ans.mlp, title: T.mlp, sub: T.mlpSubShort }, { box: { x: 4, y: 48 + 196 + 104, w: w - 8, h: 196 }, p: ans.rule, title: T.rule, sub: T.ruleSub }];
    panels.forEach(({ box, p, title, sub }, k) => {
      tag(ctx, title, box.x + 4, box.y - 34, INK, 13.5, "left", 800);
      tag(ctx, sub, box.x + 4, box.y - 15, MUTED, wide ? 12 : 11.5, "left", 600);
      const { pts, r } = drawClub(ctx, box, (i) => sideColor(p[i]), { label: (i) => String(slot[i] + 1) });
      UNLABELED.forEach((i) => { if (isWrong(p[i], i)) wrongMark(ctx, pts[i], r); });
      const ok = UNLABELED.filter((i) => !isWrong(p[i], i) && p[i] !== 0.5).length;
      const ry = box.y + box.h + (wide ? 24 : 20);
      tag(ctx, T.correct, box.x + 4, ry, MUTED, 12.5, "left", 600);
      tag(ctx, `${ok} ${T.of}`, box.x + 74, ry, k === 0 && seed > 0 ? C.wrong : C.ok, 20, "left", 800);
      if (k === 0) tag(ctx, T.numbering(seed), box.x + box.w - 4, box.y - 34, seed ? C.sel : MUTED, 12, "right", 700);
    });
    if (wide) seg(ctx, w / 2, 20, w / 2, h - 20, "rgba(15,23,42,0.1)", 1);
    let lx = wide ? w / 2 + 12 : 8;
    const ly = h - 14;
    lx = legend(ctx, lx, ly, C.hi, F.sides.hi);
    lx = legend(ctx, lx, ly, C.john, F.sides.john);
    if (wide) legend(ctx, lx, ly, C.wrong, T.wrong);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={640}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={seed > 0 ? "on" : ""} onClick={() => setSeed((s) => s + 1)}>{T.renumber}</button>
        {seed > 0 ? <button type="button" onClick={() => setSeed(0)}>{T.original}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02a · Evidence spreads one hop per round                            */
/* ------------------------------------------------------------------ */

const SPREAD_MAX = 5;

export function SpreadFig() {
  const T = F.spread;
  const [k, setK] = useState(0);
  const [sel, setSel] = useState(16);
  const stamp = useRef({ k: 0, prev: 0, t0: -10 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const st = stamp.current;
    if (st.k !== k) { st.prev = st.k; st.k = k; st.t0 = t; }
    const u = f.reduce ? 1 : span(t - st.t0, 0, 0.6);
    const wide = w >= 620;
    const GB: Box = wide ? { x: 6, y: 26, w: w * 0.63 - 12, h: h - 36 } : { x: 4, y: 22, w: w - 8, h: 240 };
    const r = nodeR(GB), pts = karatePts(GB, r + 6);
    const now = SPREAD[k], before = SPREAD[st.prev];
    // receptive field of the chosen member: everyone within k hops
    for (let j = 0; j < N; j++) if (HOPS[sel][j] <= k) disc(ctx, pts[j][0], pts[j][1], r + 6, rgba(C.sel, 0.13), null);
    edgesOf(ctx, pts);
    if (k >= 1) {
      NB[sel].forEach((j) => {
        const from = pts[j], to = pts[sel], m = SPREAD[k - 1][j], has = m[0] + m[1] > 0;
        arrowPx(ctx, from[0], from[1], to[0], to[1], has ? rgba(share(m) > 0.5 ? C.john : C.hi, 0.75) : "rgba(31,36,48,0.25)", 1.7, r + 3);
        if (u < 1 && has) { const q = span(u, 0, 1); disc(ctx, lerp(from[0], to[0], q), lerp(from[1], to[1], q), 3.2, share(m) > 0.5 ? C.john : C.hi, "#ffffff", 1); }
      });
    }
    for (let i = 0; i < N; i++) {
      const known = now[i][0] + now[i][1] > 0, knownB = before[i][0] + before[i][1] > 0;
      const p = lerp(knownB ? share(before[i]) : 0.5, known ? share(now[i]) : 0.5, u);
      const lead = i === HI || i === JOHN;
      member(ctx, pts[i], r, sideColor(p, known || knownB), { ring: i === sel ? C.sel : lead ? INK : undefined, ringW: i === sel ? 3 : 1.4, label: String(i + 1) });
      f.add({ id: `n${i}`, x: pts[i][0], y: pts[i][1], r: Math.max(12, r + 3), tap: () => setSel(i) });
    }
    if (f.fresh) tag(ctx, T.hint, pts[sel][0] + r + 6, pts[sel][1] - r - 8, rgba(C.sel, 0.9), 12, "left", 700);

    // readouts
    const s = spreadStats(k), field = HOPS[sel].filter((d) => d <= k).length;
    const x0 = wide ? w * 0.63 + 8 : 12, y0 = wide ? 34 : GB.y + GB.h + 26, col2 = wide ? x0 : w / 2 + 6;
    tag(ctx, `${T.round} ${k}`, x0, y0, INK, wide ? 26 : 20, "left", 800);
    const rows: [string, string, string][] = [[T.reached, `${s.reached} ${T.of}`, INK], [T.tied, `${s.tied}`, MUTED], [T.correct, `${s.correct} ${T.of}`, C.ok]];
    rows.forEach(([n, v, c], j) => {
      const yy = wide ? y0 + 38 + j * 44 : y0 + 30 + j * 22;
      if (wide) { tag(ctx, n, x0, yy, MUTED, 12, "left", 600); tag(ctx, v, x0, yy + 20, c, 18, "left", 800); }
      else { tag(ctx, n, x0, yy, MUTED, 11.5, "left", 600); tag(ctx, v, x0 + 150, yy, c, 13.5, "left", 800); }
    });
    const fy = wide ? y0 + 186 : y0 + 104;
    const fx = wide ? x0 : col2 - (w / 2 - 6);
    wrap(ctx, T.field(F.m(sel), k, field), wide ? x0 : fx, fy, wide ? w - x0 - 10 : w - 20, C.sel, 12.5, 17, 700);
    const v = now[sel], known = v[0] + v[1] > 0;
    const by = fy + (wide ? 42 : 24);
    tag(ctx, known ? `(${fmt(v[0], 3)}, ${fmt(v[1], 3)})` : T.empty, wide ? x0 : fx, by, known ? INK : MUTED, 12.5, "left", 700);
    if (known) {
      const bw = wide ? Math.min(180, w - x0 - 14) : 140, bx = wide ? x0 : w - bw - 12, bb = wide ? by + 16 : by - 6, sh = share(v);
      ctx.save();
      ctx.fillStyle = C.hi; ctx.fillRect(bx, bb, bw * (1 - sh), 12);
      ctx.fillStyle = C.john; ctx.fillRect(bx + bw * (1 - sh), bb, bw * sh, 12);
      ctx.restore();
      if (wide) tag(ctx, `${Math.round((1 - sh) * 100)} : ${Math.round(sh * 100)}`, bx, bb + 26, MUTED, 12, "left", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={480}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.round} <b>{k}</b></span>
        <input type="range" min={0} max={SPREAD_MAX} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02b · Sum, mean, max of the friends' values                          */
/* ------------------------------------------------------------------ */

const AGG_K = 2;

export function AggFig() {
  const T = F.agg;
  const [how, setHow] = useState<Agg>("mean");
  const [sel, setSel] = useState(13);
  const zoom = useRef(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const GB: Box = wide ? { x: 4, y: 26, w: w * 0.36, h: h - 40 } : { x: 4, y: 22, w: w - 8, h: 170 };
    const states = SPREAD[AGG_K], fr = NB[sel], res = gather(sel, AGG_K, how), sh = share(res);
    // mini graph: the chosen member, its friends coloured by their round-2 value, everyone else faint
    const nb = new Set(fr), rG = nodeR(GB), ptsG = karatePts(GB, rG + 3);
    edgesOf(ctx, ptsG, EDGES, "rgba(31,36,48,0.08)");
    edgesOf(ctx, ptsG, EDGES.filter(([p, q]) => p === sel || q === sel), rgba(C.sel, 0.7), 1.8);
    for (let i = 0; i < N; i++) {
      const on = i === sel || nb.has(i);
      member(ctx, ptsG[i], rG, i === sel ? C.sel : on ? sideColor(share(states[i])) : "#e6e8ec", { ring: i === sel ? INK : undefined, label: null });
      if (on) tag(ctx, String(i + 1), ptsG[i][0] + rG + 3, ptsG[i][1] - rG - 2, i === sel ? C.sel : INK, 11, "left", 700);
      f.add({ id: `n${i}`, x: ptsG[i][0], y: ptsG[i][1], r: Math.max(12, rG + 3), tap: () => setSel(i) });
    }
    tag(ctx, T.friends(F.m(sel), fr.length), GB.x + 4, 12, INK, 12.5, "left", 800);
    if (f.fresh) tag(ctx, T.hint, GB.x + 4, GB.y + GB.h - 2, rgba(C.sel, 0.9), 12, "left", 700);

    // the evidence plane, zoom eased toward what this result needs
    const pts = fr.map((j) => states[j]);
    const need = Math.max(...pts.map((p) => Math.max(p[0], p[1])), res[0], res[1]) * 1.12;
    zoom.current = zoom.current ? lerp(zoom.current, need, f.reduce ? 1 : 0.12) : need;
    const m = zoom.current, B: Bounds = [-0.08 * m, m, -0.08 * m, m];
    const P = wide ? plane(w * 0.39, 22, w * 0.37, h - 44, B) : plane(10, GB.y + GB.h + 18, w - 20, 250, B);
    ctx.save(); clipTo(ctx, P);
    ctx.fillStyle = rgba(C.hi, 0.06);
    ctx.beginPath(); ctx.moveTo(P.X(0), P.Y(0)); ctx.lineTo(P.X(m), P.Y(0)); ctx.lineTo(P.X(m), P.Y(m)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba(C.john, 0.06);
    ctx.beginPath(); ctx.moveTo(P.X(0), P.Y(0)); ctx.lineTo(P.X(0), P.Y(m)); ctx.lineTo(P.X(m), P.Y(m)); ctx.closePath(); ctx.fill();
    paper(ctx, P, niceStep(m));
    seg(ctx, P.X(0), P.Y(0), P.X(m), P.Y(m), "rgba(31,36,48,0.45)", 1.2, [5, 5]);
    if (how === "sum") {
      // tip to tail, then the mean's ray: the sum lies on it
      const dir = gather(sel, AGG_K, "mean"), L = Math.hypot(dir[0], dir[1]) || 1;
      seg(ctx, P.X(0), P.Y(0), P.X((dir[0] / L) * m * 2), P.Y((dir[1] / L) * m * 2), rgba(C.sel, 0.35), 1.2, [3, 4]);
      const order = [...pts].sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
      let cur: V2 = [0, 0];
      order.forEach((p) => { const nx: V2 = [cur[0] + p[0], cur[1] + p[1]]; arrowPx(ctx, P.X(cur[0]), P.Y(cur[1]), P.X(nx[0]), P.Y(nx[1]), sideColor(share(p)), 1.8); cur = nx; });
    } else if (how === "mean") {
      pts.forEach((p) => seg(ctx, P.X(p[0]), P.Y(p[1]), P.X(res[0]), P.Y(res[1]), "rgba(31,36,48,0.22)", 1, [3, 3]));
    } else {
      const ix = pts.findIndex((p) => p[0] === res[0]), iy = pts.findIndex((p) => p[1] === res[1]);
      seg(ctx, P.X(pts[ix][0]), P.Y(pts[ix][1]), P.X(res[0]), P.Y(res[1]), rgba(C.hi, 0.7), 1.4, [4, 3]);
      seg(ctx, P.X(pts[iy][0]), P.Y(pts[iy][1]), P.X(res[0]), P.Y(res[1]), rgba(C.john, 0.7), 1.4, [4, 3]);
    }
    pts.forEach((p, j) => {
      disc(ctx, P.X(p[0]), P.Y(p[1]), 5.5, sideColor(share(p)), "#ffffff", 1.4);
      if (fr.length <= 6) tag(ctx, String(fr[j] + 1), P.X(p[0]) + 8, P.Y(p[1]) - 8, MUTED, 11, "left", 700);
    });
    disc(ctx, P.X(res[0]), P.Y(res[1]), 8.5, sideColor(sh), INK, 2.2);
    ctx.restore();
    tag(ctx, T.xAxis, P.X(m) - 2, P.Y(0) + 12, MUTED, 11.5, "right", 600);
    tag(ctx, T.yAxis, P.X(0) + 6, P.Y(m) + 10, MUTED, 11.5, "left", 600);
    tag(ctx, T.tie, P.X(m * 0.8) + 6, P.Y(m * 0.8) + 12, MUTED, 11.5, "left", 600);
    if (how === "sum") {
      const dm = gather(sel, AGG_K, "mean"), dl = Math.hypot(dm[0], dm[1]) || 1, rr = m * 0.62;
      tag(ctx, T.ray, P.X((dm[0] / dl) * rr) + 8, P.Y((dm[1] / dl) * rr) + 12, rgba(C.sel, 0.85), 11.5, "left", 700);
    }

    // readout
    const x0 = wide ? w * 0.78 + 6 : 12, y0 = wide ? 40 : P.Y(B[2]) + 22;
    tag(ctx, `${T.plane} · ${how}`, x0, y0, MUTED, 12, "left", 700);
    tag(ctx, `(${fmt(res[0], 3)}, ${fmt(res[1], 3)})`, x0, y0 + 24, INK, wide ? 15 : 13.5, "left", 800);
    const verdict = sh > 0.5 ? F.sides.john : sh < 0.5 ? F.sides.hi : "=";
    const vx = wide ? x0 : w / 2 + 20, vy = wide ? y0 + 64 : y0;
    tag(ctx, T.verdict, vx, vy, MUTED, 12, "left", 600);
    tag(ctx, verdict, vx, vy + 24, sh > 0.5 ? C.john : C.hi, wide ? 17 : 15, "left", 800);
    if (wide) tag(ctx, `${F.short.john} ${Math.round(sh * 100)}%`, x0, vy + 52, MUTED, 12.5, "left", 700);
    if (isWrong(sh, sel)) tag(ctx, T.wrongNote(F.sides[CLUB[sel] ? "john" : "hi"]), wide ? x0 : 12, wide ? vy + 74 : vy + 44, C.wrong, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={540}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.how}>
        <span>{T.how}</span>
        {(["sum", "mean", "max"] as Agg[]).map((a) => (
          <button key={a} type="button" className={how === a ? "on" : ""} onClick={() => setHow(a)}>{a}</button>
        ))}
      </div>
    </Figure>
  );
}
function niceStep(m: number) {
  const raw = m / 4, p = Math.pow(10, Math.floor(Math.log10(raw))), q = raw / p;
  return (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * p;
}

/* ------------------------------------------------------------------ */
/* 03a · Three ways to weigh the messages                              */
/* ------------------------------------------------------------------ */

const NORMS: Norm[] = ["sum", "mean", "sym"];

export function NormFig() {
  const T = F.norm;
  const [norm, setNorm] = useState<Norm>("sym");
  const [sel, setSel] = useState(0);
  const { ref, props } = useFig((ctx, w, h, _t, f) => {
    const wide = w >= 620, k = NORMS.indexOf(norm);
    const GB: Box = wide ? { x: 4, y: 26, w: w * 0.5, h: h - 40 } : { x: 4, y: 22, w: w - 8, h: 220 };
    const ws = edgeWeights(sel, norm), wmax = Math.max(...ws.map((e) => e.w));
    const r = nodeR(GB), pts = karatePts(GB, r + 3);
    edgesOf(ctx, pts);
    ws.forEach(({ j, w: wt }) => { if (j !== sel) seg(ctx, pts[j][0], pts[j][1], pts[sel][0], pts[sel][1], rgba(C.sel, 0.75), 1 + 7 * (wt / wmax), undefined, "round"); });
    const nb = new Set(NB[sel]);
    for (let i = 0; i < N; i++) {
      member(ctx, pts[i], r, i === sel ? C.sel : nb.has(i) ? "#d9ccf7" : "#eef0f3", { dim: i !== sel && !nb.has(i), label: String(i + 1), labelColor: i === sel ? "#ffffff" : INK });
      f.add({ id: `n${i}`, x: pts[i][0], y: pts[i][1], r: Math.max(12, r + 3), tap: () => setSel(i) });
    }
    // self-loop weight as a ring around the member
    const self = ws[0].w;
    disc(ctx, pts[sel][0], pts[sel][1], r + 4 + 3 * (self / wmax), null, rgba(C.sel, 0.6), 1 + 3 * (self / wmax));
    const fr = ws.slice(1), hv = fr.reduce((a, b) => (b.w > a.w ? b : a)), lt = fr.reduce((a, b) => (b.w < a.w ? b : a));
    if (hv.w !== lt.w) {
      tag(ctx, fmt(hv.w, 3), pts[hv.j][0], pts[hv.j][1] - r - 9, C.sel, 12, "center", 800);
      tag(ctx, fmt(lt.w, 3), pts[lt.j][0], pts[lt.j][1] - r - 9, MUTED, 12, "center", 800);
    }
    tag(ctx, `${F.m(sel)} · ${T.friends} ${DEG[sel]}`, GB.x + 4, 12, INK, 12.5, "left", 800);
    if (f.fresh) tag(ctx, T.hint, GB.x + GB.w - 4, 12, rgba(C.sel, 0.9), 12, "right", 700);

    // readouts and the scale left after three rounds
    const x0 = wide ? w * 0.53 : 12, y0 = wide ? 30 : GB.y + GB.h + 22;
    const tot = ws.reduce((s, e) => s + e.w, 0);
    tag(ctx, T.short[k], x0, y0, C.sel, 14, "left", 800);
    tag(ctx, T.total, x0, y0 + 26, MUTED, 12, "left", 600);
    tag(ctx, fmt(tot, 3), x0 + (wide ? 104 : 104), y0 + 26, INK, 14, "left", 800);
    if (hv.w !== lt.w) {
      tag(ctx, `${T.heavy} ${F.m(hv.j)} (${T.friends} ${DEG[hv.j]}) ${fmt(hv.w, 3)}`, x0, y0 + 48, C.sel, 12, "left", 700);
      tag(ctx, `${T.light} ${F.m(lt.j)} (${T.friends} ${DEG[lt.j]}) ${fmt(lt.w, 3)}`, x0, y0 + 68, MUTED, 12, "left", 700);
    }
    const vals = onesAfter(norm, 3), order = Array.from({ length: N }, (_, i) => i).sort((a, b) => DEG[a] - DEG[b] || a - b);
    const vmax = Math.max(...vals), vmin = Math.min(...vals);
    const cx = x0, cy = wide ? y0 + 104 : y0 + 92, cw = wide ? w - x0 - 12 : w - 24, ch = wide ? h - cy - 46 : h - cy - 44;
    tag(ctx, T.after, cx, cy, INK, 12.5, "left", 700);
    const bw = cw / N;
    order.forEach((i, n) => {
      const bh = (ch - 18) * (vals[i] / vmax);
      ctx.save();
      ctx.fillStyle = i === sel ? C.sel : rgba(C.sel, 0.32);
      ctx.fillRect(cx + n * bw + 1, cy + 16 + (ch - 18) - bh, bw - 2, bh);
      ctx.restore();
    });
    seg(ctx, cx, cy + ch - 2, cx + cw, cy + ch - 2, "rgba(15,23,42,0.25)", 1);
    tag(ctx, T.bars, cx, cy + ch + 12, MUTED, 11.5, "left", 600);
    tag(ctx, `${F.m(sel)}: ${fmt(vals[sel], vals[sel] >= 100 ? 0 : 2)}`, cx + cw, cy + 6, C.sel, 12.5, "right", 800);
    tag(ctx, `${T.maxmin} ${fmt(vmax / vmin, 1)}`, cx + cw, cy + ch + 12, MUTED, 11.5, "right", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.how}>
        <span>{T.how}</span>
        {NORMS.map((n, i) => (
          <button key={n} type="button" className={norm === n ? "on" : ""} onClick={() => setNorm(n)}>{T.hows[i]}</button>
        ))}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03b · Training a GCN on two labels                                  */
/* ------------------------------------------------------------------ */

export function TrainFig() {
  const T = F.train;
  const [graph, setGraph] = useState(true);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clock = useRef({ want: false, on: false, from: 0, t0: 0, s: 0 });
  const zoom = useRef(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const runs = gcnRuns(), run = graph ? runs.on : runs.off;
    const c = clock.current;
    let s = step;
    if (c.want && !c.on) { c.on = true; c.t0 = t; }
    if (c.on) {
      s = Math.min(GCN_STEPS, Math.floor(c.from + (t - c.t0) * 60));
      if (s >= GCN_STEPS) { c.on = false; c.want = false; setPlaying(false); setStep(GCN_STEPS); }
      else if (Math.floor(s / 10) !== Math.floor(c.s / 10)) setStep(s);
      c.s = s;
    }
    const wide = w >= 620, p = run.p[s], z = run.z[s];
    const GB: Box = wide ? { x: 4, y: 26, w: w * 0.52, h: h - 40 } : { x: 4, y: 22, w: w - 8, h: 210 };
    const { pts, r } = drawClub(ctx, GB, (i) => sideColor(p[i]), { ring: (i) => (LABELED.includes(i) ? INK : undefined) });
    UNLABELED.forEach((i) => { if (isWrong(p[i], i)) wrongMark(ctx, pts[i], r); });
    tag(ctx, `${T.step} ${s}`, GB.x + 4, 12, INK, 13, "left", 800);
    tag(ctx, graph ? T.graphs[0] : T.graphs[1], GB.x + GB.w - 4, 12, graph ? C.sel : C.wrong, 12, "right", 700);

    // logit plane
    const need = Math.max(1.2, ...z.map((v) => Math.max(Math.abs(v[0]), Math.abs(v[1])))) * 1.2;
    zoom.current = zoom.current ? lerp(zoom.current, need, f.reduce ? 1 : 0.15) : need;
    const m = zoom.current, B: Bounds = [-m, m, -m, m];
    const P = wide ? plane(w * 0.55, 30, w * 0.43, h - 100, B) : plane(10, GB.y + GB.h + 16, w - 20, 230, B);
    ctx.save(); clipTo(ctx, P);
    ctx.fillStyle = rgba(C.hi, 0.07);
    ctx.beginPath(); ctx.moveTo(P.X(-m), P.Y(-m)); ctx.lineTo(P.X(m), P.Y(-m)); ctx.lineTo(P.X(m), P.Y(m)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba(C.john, 0.07);
    ctx.beginPath(); ctx.moveTo(P.X(-m), P.Y(-m)); ctx.lineTo(P.X(-m), P.Y(m)); ctx.lineTo(P.X(m), P.Y(m)); ctx.closePath(); ctx.fill();
    paper(ctx, P, niceStep(m));
    seg(ctx, P.X(-m), P.Y(-m), P.X(m), P.Y(m), "rgba(31,36,48,0.5)", 1.3, [5, 5]);
    for (let i = 0; i < N; i++) {
      const x = P.X(z[i][0]), y = P.Y(z[i][1]), lab = LABELED.includes(i);
      disc(ctx, x, y, lab ? 7 : 5, CLUB[i] ? C.john : C.hi, lab ? INK : "#ffffff", lab ? 2 : 1.2);
      if (!lab && isWrong(p[i], i)) disc(ctx, x, y, 8.5, null, C.wrong, 1.8);
    }
    ctx.restore();
    tag(ctx, T.plane, P.X(-m) + 4, P.Y(m) - 10, MUTED, 12, "left", 700);
    tag(ctx, T.hiSide, P.X(m) - 4, P.Y(-m) + 14, C.hi, 11.5, "right", 700);
    tag(ctx, T.johnSide, P.X(-m) + 6, P.Y(m) + 12, C.john, 11.5, "left", 700);
    const ok = UNLABELED.filter((i) => !isWrong(p[i], i) && p[i] !== 0.5).length;
    const x0 = wide ? w * 0.55 : 12, y0 = wide ? h - 40 : P.Y(-m) + 34;
    tag(ctx, T.correct, x0, y0, MUTED, 12, "left", 600);
    tag(ctx, `${ok} ${T.of}`, x0 + 70, y0, ok >= 28 ? C.ok : INK, 18, "left", 800);
    tag(ctx, T.loss, x0 + 170, y0, MUTED, 12, "left", 600);
    tag(ctx, fmt(run.loss[s], 3), x0 + 170 + textWidth(ctx, T.loss, 12, 600) + 8, y0, INK, 15, "left", 800);
  });
  const play = () => {
    const c = clock.current;
    if (playing) { c.want = false; c.on = false; setPlaying(false); setStep(Math.min(GCN_STEPS, c.s)); return; }
    c.from = step >= GCN_STEPS ? 0 : step; c.s = c.from; c.want = true; c.on = false;
    if (step >= GCN_STEPS) setStep(0);
    setPlaying(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={580}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.graph}>
        <span>{T.graph}</span>
        {T.graphs.map((n, i) => (
          <button key={n} type="button" className={graph === (i === 0) ? "on" : ""} onClick={() => setGraph(i === 0)}>{n}</button>
        ))}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" className={playing ? "on" : ""} onClick={play}>{playing ? T.pause : T.play}</button></div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.step} <b>{step}</b></span>
        <input type="range" min={0} max={GCN_STEPS} step={1} value={step} onChange={(e) => { clock.current.want = false; clock.current.on = false; setPlaying(false); setStep(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}
