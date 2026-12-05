"use client";

/** GNN essay figures for 07 (GraphSAGE sampling, readout over molecules) and 08 (the complete graph, positions from eigenvectors). */

import { useState } from "react";
import { INK, MUTED, disc, fmt, rgba, seg, tag, text, textWidth, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { gnnFig } from "./gnn-essay-copy";
import {
  CLUB, DEG, EIG, ETHANOL, ETHER, HI, JOHN, LABELED, MOL_ROUNDS, MOL_WL, N, NB, NB_ALL, SPREAD, UNLABELED, exactTwoHop, fullTree, gatNoMask,
  gatTrained, histKey, sampleTree, sampledTwoHop, share, type SmallGraph,
} from "./gnn-essay-math";
import { C, at, edgesOf, karatePts, member, nodeR, rbox, sideColor, wrongMark, type Box } from "./gnn-figkit";

const F = gnnFig;
const isWrong = (p: number, i: number) => p !== 0.5 && (p > 0.5 ? 1 : 0) !== CLUB[i];
const PAL = ["#a3a9b4", "#2a6fd6", "#c27300", "#0f9d6a", "#7c3aed", "#e0314f", "#0e7fc7", "#9a6b3f", "#d6409f", "#6b8e23", "#14b8a6", "#f59e0b"];
const R2 = SPREAD[2].map(share);

/* ------------------------------------------------------------------ */
/* 07a · GraphSAGE: S friends, then S friends of each                   */
/* ------------------------------------------------------------------ */

export function SampleFig() {
  const T = F.sample;
  const [S, setS] = useState(3);
  const [draw, setDraw] = useState(0);
  const [sel, setSel] = useState(JOHN);
  const { ref, props } = useFig((ctx, w, h, _t, f) => {
    const wide = w >= 620, tr = sampleTree(sel, S, draw);
    const GB: Box = wide ? { x: 4, y: 26, w: w * 0.38, h: h - 40 } : { x: 4, y: 22, w: w - 8, h: 170 };
    const r = nodeR(GB), pts = karatePts(GB, r + 3);
    const s1 = new Set(tr.l1), s2 = new Set(tr.l2.flat());
    edgesOf(ctx, pts, undefined, "rgba(31,36,48,0.08)");
    tr.l1.forEach((j, a) => { seg(ctx, pts[sel][0], pts[sel][1], pts[j][0], pts[j][1], rgba(C.sel, 0.8), 2); tr.l2[a].forEach((u) => seg(ctx, pts[j][0], pts[j][1], pts[u][0], pts[u][1], rgba(C.sel, 0.3), 1.2)); });
    for (let i = 0; i < N; i++) {
      const on = i === sel || s1.has(i) || s2.has(i);
      member(ctx, pts[i], r, i === sel ? C.sel : on ? sideColor(R2[i]) : "#e6e8ec", { ring: s1.has(i) ? C.sel : undefined, ringW: 2, label: on ? String(i + 1) : null });
      f.add({ id: `n${i}`, x: pts[i][0], y: pts[i][1], r: Math.max(12, r + 3), tap: () => setSel(i) });
    }
    tag(ctx, `${F.m(sel)} · ${T.friends(DEG[sel])}`, GB.x + 4, 12, INK, 12.5, "left", 800);
    if (f.fresh) tag(ctx, T.hint, GB.x + GB.w - 4, 12, rgba(C.sel, 0.9), 12, "right", 700);

    // the computation tree
    const x0 = wide ? w * 0.42 : 8, x1 = w - 10, y1 = wide ? 44 : GB.y + GB.h + 34, y2 = y1 + (wide ? 70 : 56), y3 = y2 + (wide ? 76 : 60);
    tag(ctx, T.tree(F.m(sel)), x0, y1 - 22, INK, 12.5, "left", 800);
    const cx = (x0 + x1) / 2, slot = (x1 - x0) / tr.l1.length;
    tr.l1.forEach((j, a) => {
      const xa = x0 + slot * (a + 0.5);
      seg(ctx, cx, y1, xa, y2, rgba(C.sel, 0.6), 1.6);
      const sub = tr.l2[a], ss = slot / sub.length;
      sub.forEach((u, b) => {
        const xb = x0 + slot * a + ss * (b + 0.5);
        seg(ctx, xa, y2, xb, y3, rgba(C.sel, 0.3), 1.1);
        const rr = Math.max(1.5, Math.min(9, ss / 2 - 1));
        disc(ctx, xb, y3, rr, sideColor(R2[u]), "#ffffff", 1.2);
        if (rr >= 8) text(ctx, String(u + 1), xb, y3 + 0.5, INK, 10, "center", 700);
      });
      disc(ctx, xa, y2, 10, sideColor(R2[j]), C.sel, 2);
      text(ctx, String(j + 1), xa, y2 + 0.5, INK, 10, "center", 700);
    });
    disc(ctx, cx, y1, 12, C.sel, INK, 2);
    text(ctx, String(sel + 1), cx, y1 + 0.5, "#ffffff", 11, "center", 800);
    tag(ctx, T.l1, x0, (y1 + y2) / 2, MUTED, 11.5, "left", 600);
    tag(ctx, T.l2, x0, (y2 + y3) / 2 + 4, MUTED, 11.5, "left", 600);

    // cost and the estimate
    const cost = 1 + tr.l1.length + tr.l2.reduce((a, l) => a + l.length, 0), full = fullTree(sel);
    const ry = y3 + (wide ? 36 : 30);
    tag(ctx, T.cost, x0, ry, MUTED, 12, "left", 600);
    tag(ctx, `${cost}`, x0, ry + 22, C.sel, 20, "left", 800);
    tag(ctx, `${T.full} ${full}`, x0 + 52, ry + 22, MUTED, 13, "left", 700);
    const ex = exactTwoHop(sel), es = sampledTwoHop(tr), bx = wide ? x0 + 170 : x0, bw = x1 - bx, ey = wide ? ry : ry + 52;
    tag(ctx, T.est, bx, ey, MUTED, 12, "left", 600);
    [[T.exact, ex, "rgba(31,36,48,0.55)"], [T.sampled, es, C.sel]].forEach(([n, v, c], k) => {
      const y = ey + 18 + k * 18;
      const lw = bw - 126;
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(bx, y - 5, lw, 10); ctx.fillStyle = c as string; ctx.fillRect(bx, y - 5, lw * (v as number), 10); ctx.restore();
      tag(ctx, `${n} ${fmt(v as number, 3)}`, bx + lw + 6, y, c as string, 11.5, "left", 700);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={560}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{F.sample.S} <b>{S}</b></span>
        <input type="range" min={1} max={5} step={1} value={S} onChange={(e) => setS(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => setDraw((d) => d + 1)}>{F.sample.redraw}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07b · Readout: same atoms, different bonds                          */
/* ------------------------------------------------------------------ */

function molecule(ctx: CanvasRenderingContext2D, b: Box, g: SmallGraph, cols: number[], r: number) {
  const pts = g.pos.map((p) => at(b, p, r + 4));
  edgesOf(ctx, pts, g.edges, "rgba(31,36,48,0.5)", 2);
  pts.forEach((p, i) => {
    const heavy = g.atoms?.[i] !== "H", rr = heavy ? r : r * 0.72;
    disc(ctx, p[0], p[1], rr, PAL[cols[i] % PAL.length], "#ffffff", 2);
    text(ctx, g.atoms?.[i] ?? "", p[0], p[1] + 0.5, "#ffffff", heavy ? 13 : 11, "center", 800);
  });
}

export function ReadoutFig() {
  const T = F.readout;
  const [k, setK] = useState(0);
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, cols = MOL_WL[k];
    const bw = wide ? w / 2 - 30 : w - 16, bh = wide ? h - 150 : 140;
    const boxes: Box[] = wide ? [{ x: 16, y: 54, w: bw, h: bh }, { x: w / 2 + 14, y: 54, w: bw, h: bh }] : [{ x: 8, y: 48, w: bw, h: bh }, { x: 8, y: 48 + bh + 118, w: bw, h: bh }];
    const r = wide ? 16 : 13;
    [ETHANOL, ETHER].forEach((g, m) => {
      const b = boxes[m];
      tag(ctx, `${T.mols[m]} · ${T.formula}`, b.x + 4, b.y - 34, INK, 13, "left", 800);
      tag(ctx, T.bp[m], b.x + 4, b.y - 15, MUTED, 12, "left", 600);
      molecule(ctx, b, g, cols[m], r);
      tag(ctx, T.hist, b.x + 4, b.y + b.h + 14, MUTED, 11.5, "left", 600);
      const hm = new Map<number, number>();
      cols[m].forEach((c) => hm.set(c, (hm.get(c) ?? 0) + 1));
      let cx = b.x + 4;
      [...hm.entries()].sort((a, c) => a[0] - c[0]).forEach(([c, n]) => {
        const s = `×${n}`;
        rbox(ctx, cx, b.y + b.h + 30, 12, 12, PAL[c % PAL.length], null, 1, 3);
        tag(ctx, s, cx + 15, b.y + b.h + 36, INK, 12, "left", 700);
        cx += 14 + textWidth(ctx, s, 12, 700) + 12;
      });
    });
    if (wide) seg(ctx, w / 2, 20, w / 2, h - 60, "rgba(15,23,42,0.1)", 1);
    const same = histKey(cols[0]) === histKey(cols[1]);
    const vy = h - 22;
    rbox(ctx, wide ? w / 2 - 240 : 8, vy - 15, wide ? 480 : w - 16, 30, same ? rgba(C.wrong, 0.08) : rgba(C.ok, 0.1), null);
    tag(ctx, same ? T.same : T.diff, w / 2, vy, same ? C.wrong : C.ok, wide ? 13 : 12, "center", 800);
    if (wide) tag(ctx, T.note, w - 16, 18, MUTED, 11.5, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={570}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{F.readout.rounds} <b>{k}</b></span>
        <input type="range" min={0} max={MOL_ROUNDS} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08a · Take the mask away: attention over the complete graph          */
/* ------------------------------------------------------------------ */

export function MaskFig() {
  const T = F.mask;
  const [mode, setMode] = useState(0);
  const [sel, setSel] = useState(JOHN);
  const { ref, props } = useFig((ctx, w, h, _t, f) => {
    const wide = w >= 620, run = mode === 0 ? gatTrained() : gatNoMask(), p = run.pJohn;
    const js = mode === 0 ? [sel, ...NB[sel]] : NB_ALL[sel], al = run.b.alpha[sel];
    const GB: Box = wide ? { x: 4, y: 26, w: w * 0.56, h: h - 40 } : { x: 4, y: 22, w: w - 8, h: 220 };
    const r = nodeR(GB), pts = karatePts(GB, r + 3), amax = Math.max(...al);
    edgesOf(ctx, pts, undefined, "rgba(31,36,48,0.08)");
    js.forEach((j, t) => { if (j !== sel) seg(ctx, pts[j][0], pts[j][1], pts[sel][0], pts[sel][1], rgba(C.sel, 0.15 + 0.7 * (al[t] / amax)), 0.6 + 5 * (al[t] / amax), undefined, "round"); });
    const fr = new Set(NB[sel]);
    for (let i = 0; i < N; i++) {
      member(ctx, pts[i], r, sideColor(p[i]), { ring: i === sel ? C.sel : LABELED.includes(i) ? INK : undefined, ringW: i === sel ? 3 : 1.4, label: String(i + 1) });
      if ((UNLABELED.includes(i) || i === sel) && isWrong(p[i], i)) wrongMark(ctx, pts[i], r);
      f.add({ id: `n${i}`, x: pts[i][0], y: pts[i][1], r: Math.max(12, r + 3), tap: () => setSel(i) });
    }
    tag(ctx, T.modes[mode], GB.x + 4, 12, INK, 12.5, "left", 800);
    if (f.fresh) tag(ctx, T.hint, GB.x + GB.w - 4, 12, rgba(C.sel, 0.9), 12, "right", 700);

    // mask matrix and readouts
    const x0 = wide ? w * 0.6 : 12, y0 = wide ? 30 : GB.y + GB.h + 22;
    const M = wide ? Math.min(w - x0 - 20, 170) : 120, cell = M / N;
    tag(ctx, T.matrix, x0, y0, INK, 12, "left", 800);
    const my = y0 + 14;
    ctx.save();
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const allowed = mode === 1 || i === j || NB[i].includes(j);
      if (!allowed) continue;
      ctx.fillStyle = i === sel ? C.sel : "rgba(124,58,237,0.28)";
      ctx.fillRect(x0 + j * cell, my + i * cell, Math.max(1, cell - 0.4), Math.max(1, cell - 0.4));
    }
    ctx.strokeStyle = "rgba(15,23,42,0.25)"; ctx.lineWidth = 1; ctx.strokeRect(x0, my, M, M);
    ctx.restore();
    const msgs = mode === 1 ? N * N : N + 2 * 78;
    const rx = wide ? x0 : x0 + M + 18, ry = wide ? my + M + 26 : my + 4;
    tag(ctx, `${msgs}${mode === 1 ? " = 34²" : " = 34 + 2 × 78"}`, rx, ry, MUTED, 12, "left", 700);
    const friendShare = js.reduce((s, j, t) => s + (j === sel || fr.has(j) ? al[t] : 0), 0);
    const ok = UNLABELED.filter((i) => !isWrong(p[i], i)).length;
    const rows: [string, string, string][] = [[T.correct, `${ok} ${T.of}`, ok >= 28 ? C.ok : C.wrong], [T.friends, `${Math.round(friendShare * 100)}%`, INK], [`${F.m(sel)} · ${T.pred}`, `${p[sel] > 0.5 ? F.sides.john : F.sides.hi} ${Math.round(Math.max(p[sel], 1 - p[sel]) * 100)}%`, p[sel] > 0.5 ? C.john : C.hi]];
    rows.forEach(([n, v, c], k) => {
      const y = ry + (wide ? 28 + k * 42 : 24 + k * 34);
      tag(ctx, n, rx, y, MUTED, 12, "left", 600);
      tag(ctx, v, rx, y + 18, c, wide ? 16 : 14, "left", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={480}>
      <div className="ad-ctl ad-seg" role="group" aria-label={F.mask.mode}>
        <span>{F.mask.mode}</span>
        {F.mask.modes.map((n, i) => (
          <button key={n} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i)}>{n}</button>
        ))}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08b · Positions from the graph: eigenvectors of Â                    */
/* ------------------------------------------------------------------ */

const ROWS = [...Array.from({ length: N }, (_, i) => i).filter((i) => CLUB[i] === 0), ...Array.from({ length: N }, (_, i) => i).filter((i) => CLUB[i] === 1)];

export function EigPosFig() {
  const T = F.pos;
  const [k, setK] = useState(1);
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, v = EIG.vecs[k], m = Math.max(...v.map(Math.abs)) * 1.08;
    const GB: Box = wide ? { x: 4, y: 26, w: w * 0.47, h: h - 40 } : { x: 4, y: 22, w: w - 8, h: 196 };
    const r = nodeR(GB), pts = karatePts(GB, r + 3);
    edgesOf(ctx, pts);
    for (let i = 0; i < N; i++) {
      const c = Math.abs(v[i]) < 1e-9 ? "#cfd4dc" : v[i] > 0 ? C.john : C.hi;
      member(ctx, pts[i], r, c, { ring: i === HI || i === JOHN ? INK : undefined, label: String(i + 1) });
      if ((v[i] > 0 ? 1 : 0) !== CLUB[i]) wrongMark(ctx, pts[i], r);
    }
    tag(ctx, `${T.line(k + 1)} · ${T.lambda} ${fmt(EIG.vals[k], 3)}`, GB.x + 4, 12, INK, 12.5, "left", 800);
    // the coordinate of every member on its row
    const x0 = wide ? w * 0.53 : 34, x1 = wide ? w - 24 : w - 18, y0 = wide ? 46 : GB.y + GB.h + 40;
    const rowH = wide ? Math.min(8.4, (h - y0 - 70) / (N + 2)) : 7.4, gap = rowH * 1.5;
    const X = (u: number) => x0 + ((u + m) / (2 * m)) * (x1 - x0), Y = (n: number) => y0 + n * rowH + (n >= 17 ? gap : 0);
    tag(ctx, T.line(k + 1), x0, y0 - 24, INK, 12.5, "left", 800);
    ctx.save();
    ctx.fillStyle = rgba(C.hi, 0.05); ctx.fillRect(X(-m), y0 - 8, X(0) - X(-m), Y(N - 1) - y0 + 16);
    ctx.fillStyle = rgba(C.john, 0.05); ctx.fillRect(X(0), y0 - 8, X(m) - X(0), Y(N - 1) - y0 + 16);
    ctx.restore();
    seg(ctx, X(0), y0 - 10, X(0), Y(N - 1) + 10, "rgba(31,36,48,0.45)", 1.2, [4, 4]);
    ROWS.forEach((i, n) => {
      seg(ctx, X(-m), Y(n), X(m), Y(n), "rgba(15,23,42,0.05)", 1);
      const lead = i === HI || i === JOHN, wrong = (v[i] > 0 ? 1 : 0) !== CLUB[i];
      disc(ctx, X(v[i]), Y(n), lead ? 4.6 : 3.4, CLUB[i] ? C.john : C.hi, lead ? INK : null, 1.4);
      if (wrong) { disc(ctx, X(v[i]), Y(n), 5.6, null, C.wrong, 1.4); tag(ctx, String(i + 1), X(v[i]) + (v[i] > 0 ? 9 : -9), Y(n), C.wrong, 11, v[i] > 0 ? "left" : "right", 700); }
    });
    const yb = Y(N - 1) + 18;
    tag(ctx, `${T.neg} · ${F.sides.hi}`, X(-m), yb, C.hi, 11, "left", 700);
    tag(ctx, "0", X(0), yb, MUTED, 11, "center", 700);
    tag(ctx, `${F.sides.john} · ${T.posv}`, X(m), yb, C.john, 11, "right", 700);
    const ok = v.filter((x, i) => (x > 0 ? 1 : 0) === CLUB[i]).length;
    tag(ctx, `${T.split} ${T.correct}`, x0, yb + 24, MUTED, 12, "left", 600);
    tag(ctx, `${ok} ${T.of}`, x0 + textWidth(ctx, `${T.split} ${T.correct}`, 12, 600) + 8, yb + 24, ok >= 30 ? C.ok : ok <= 22 ? C.wrong : INK, 16, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={F.pos.k}>
        <span>{F.pos.k}</span>
        {[1, 2, 3, 4, 5].map((q) => (
          <button key={q} type="button" className={k === q ? "on" : ""} onClick={() => setK(q)}>{`v${"₀₁₂₃₄₅₆₇"[q + 1]}`}</button>
        ))}
      </div>
    </Figure>
  );
}
