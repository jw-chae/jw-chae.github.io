"use client";

/** DETR essay figures for 06 (uniform reading, stride), 07 (deformable attention, counts), 08 (DINO denoising, RT-DETR's
 *  encoder) and 09 (FRANCK's memory banks). */

import { useRef, useState } from "react";
import { INK, MUTED, chip, clamp, disc, grip, hbar, rgba, seg, tag, text, textWidth, useFig } from "./fig-kit";
import { useImg } from "./vit-figs-kit";
import { Figure } from "./fig-frame";
import {
  COUNT_STOPS, CUP10, CUP5, DN_DIRS, DN_L1, DN_L2, GT_CAT, IMG, K_POINTS, OFFSETS, PSEUDO_THR, QUERIES, REF, SCALES, STUDENT, TEACHER, TOK,
  TOKENS, argmax, banks, bilinearTaps, classHead, deformAt, densePairs, deformPairs, dnBox, iou, maxShare, pseudoLabels, read, scaleTable, tokens,
  tokensAt, type Bank, type Offset,
} from "./detr-math";
import { ATT, BAD, CAT, CUP, GTC, NONE, X, Y, U, V, box, boxTag, cellText, clsCol, cross, fillCell, grid, head, note, outlineCell, pic, probBar, split, wrap, type Pic } from "./detr-figs-kit";
import { detrFig } from "./detr-essay-copy";

const N = detrFig.names;
const NAMES3 = [N.cat, N.cup, N.none];
const num = (v: number) => Math.round(v).toLocaleString("en-US");

/** Two bars for what a slot gathered (cat share, cup share). */
function outBars(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, out: number[]) {
  const bw = w - 112;
  [0, 1].forEach((j) => {
    tag(ctx, j === 0 ? N.cat : N.cup, x, y + 6 + j * 22, j === 0 ? CAT : CUP, 12.5, "left", 700);
    hbar(ctx, x + 52, y + j * 22, bw, 12, out[j], j === 0 ? CAT : CUP);
    tag(ctx, out[j].toFixed(3), x + 60 + bw, y + 6 + j * 22, INK, 12.5, "left", 700);
  });
  return y + 44;
}

/* ------------------------------------------------------------------ */
/* 06 · Grow slot 1's Q from zero: spread out, then gathered            */
/* ------------------------------------------------------------------ */

export function SpreadFig() {
  const T = detrFig.spread;
  const [s, setS] = useState(0);
  const { ref, props } = useFig((ctx, w, h) => {
    const S = split(w, h, { share: 0.4 }), L = S.L, r = read(QUERIES[0], "both", TOKENS, s), p = classHead(r.out), top = Math.max(...r.share);
    pic(ctx, L, { loading: T.loading });
    TOKENS.forEach((tk, i) => {
      fillCell(ctx, L, TOK, tk.r, tk.c, rgba(ATT, 0.05 + 0.6 * (r.share[i] / 0.31)));
      cellText(ctx, L, TOK, tk.r, tk.c, `${(r.share[i] * 100).toFixed(r.share[i] < 0.1 ? 1 : 0)}%`, r.share[i] > 0.15 ? INK : MUTED, S.wide ? 11.5 : 11);
    });
    grid(ctx, L, TOK);
    cross(ctx, L, QUERIES[0].u, QUERIES[0].v, rgba(CAT, 0.35 + 0.65 * s), 6, 2.4);
    let y = S.y + 6;
    head(ctx, `${T.head} × ${s.toFixed(2)}`, S.x, y); y += 30;
    tag(ctx, `${T.top} ${(top * 100).toFixed(1)}%`, S.x, y, ATT, 13.5, "left", 700); y += 22;
    tag(ctx, T.even, S.x, y, MUTED, 12.5, "left", 600); y += 30;
    tag(ctx, T.out, S.x, y, INK, 13, "left", 700); y += 18;
    y = outBars(ctx, S.x, y, S.pw, r.out) + 10;
    tag(ctx, T.probs, S.x, y, INK, 13, "left", 700); y += 14;
    y = probBar(ctx, S.x, y, S.pw, 26, p, NAMES3, 1, true) + 22;
    wrap(ctx, T.big, S.x, y, S.pw, MUTED, 12.5);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={660}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.slider} <b>× {s.toFixed(2)}</b></span>
        <input type="range" min={0} max={1} step={0.01} value={s} onChange={(e) => setS(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg">
        <button type="button" className={s === 0 ? "on" : ""} onClick={() => setS(0)}>{T.start}</button>
        <button type="button" className={s === 1 ? "on" : ""} onClick={() => setS(1)}>{T.end}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · Stride 32 or 16: the cup gets its own tokens, the table grows 16× */
/* ------------------------------------------------------------------ */

export function StrideFig() {
  const T = detrFig.stride;
  const [fine, setFine] = useState(false);
  const { ref, props } = useFig((ctx, w, h) => {
    const S = split(w, h, { share: 0.4 }), L = S.L, n = fine ? 10 : TOK, toks = tokens(n), cup = fine ? CUP10 : CUP5;
    const r = read(QUERIES[2], "both", toks), p = classHead(r.out), mx = maxShare(cup), Nn = n * n;
    pic(ctx, L, { loading: T.loading });
    toks.forEach((tk) => { if (tk.cup > 0.004) fillCell(ctx, L, n, tk.r, tk.c, rgba(CUP, 0.12 + 0.7 * tk.cup)); });
    grid(ctx, L, n);
    const bi = toks.findIndex((tk) => tk.cup === mx), bt = toks[bi];
    outlineCell(ctx, L, n, bt.r, bt.c, CUP, 2.4);
    cellText(ctx, L, n, bt.r, bt.c, mx.toFixed(2), INK, 11);
    let y = S.y + 6;
    head(ctx, `stride ${fine ? 16 : 32} · ${T.tokens} ${Nn}${T.unit}`, S.x, y); y += 30;
    tag(ctx, `${T.maxCup} ${mx.toFixed(3)}`, S.x, y, CUP, 13.5, "left", 700); y += 28;
    tag(ctx, T.probs, S.x, y, INK, 13, "left", 700); y += 14;
    y = probBar(ctx, S.x, y, S.pw, 26, p, NAMES3, 1, true) + 22;
    // the encoder's attention table, to scale
    tag(ctx, T.table, S.x, y, INK, 13, "left", 700); y += 16;
    const big = Math.min(S.wide ? 150 : 130, S.pw * 0.45, h - y - 14), small = big / 4;
    const bx = S.x, by = y;
    ctx.save(); ctx.strokeStyle = rgba(ATT, fine ? 0.9 : 0.35); ctx.lineWidth = 1.4; ctx.setLineDash(fine ? [] : [4, 3]); ctx.strokeRect(bx + 0.5, by + 0.5, big, big); ctx.restore();
    if (fine) { ctx.save(); ctx.fillStyle = rgba(ATT, 0.22); ctx.fillRect(bx, by, big, big); ctx.restore(); }
    ctx.save(); ctx.fillStyle = rgba(ATT, fine ? 0.25 : 0.55); ctx.fillRect(bx, by, small, small); ctx.restore();
    tag(ctx, `25 × 25 = ${num(625)}${T.cells}`, bx + big + 12, by + small / 2, fine ? MUTED : ATT, 12.5, "left", 700);
    tag(ctx, `100 × 100 = ${num(10000)}${T.cells}`, bx + big + 12, by + big - 10, fine ? ATT : MUTED, 12.5, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={720}>
      <div className="ad-ctl ad-seg" role="group" aria-label="stride">
        <span>stride</span>
        {["32", "16"].map((s, i) => <button key={s} type="button" className={(i === 1) === fine ? "on" : ""} onClick={() => setFine(i === 1)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · Four sampled points around a reference point you can drag       */
/* ------------------------------------------------------------------ */

const PT_COL = ["#7c3aed", "#c27300", "#0e9488", "#2a6fd6"];

export function DeformFig() {
  const T = detrFig.deform;
  const rp = useRef({ ...REF });
  const offs = useRef<Offset[]>(OFFSETS.map((o) => ({ ...o })));
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const S = split(w, h, { share: 0.42 }), L = S.L, R = rp.current, d = deformAt(R, offs.current);
    const dense = read({ ...QUERIES[0], u: R.x, v: R.y }), pd = classHead(dense.out);
    pic(ctx, L, { loading: T.loading });
    grid(ctx, L, TOK);
    // token centres the points mix
    d.pts.forEach((pt) => bilinearTaps(TOK, pt.x, pt.y).forEach((q) => {
      const tk = TOKENS[q.r * TOK + q.c];
      seg(ctx, X(L, pt.x), Y(L, pt.y), X(L, tk.x), Y(L, tk.y), rgba("#141821", 0.15 + 0.5 * q.w), 1 + 2 * q.w);
      disc(ctx, X(L, tk.x), Y(L, tk.y), 2.6, rgba("#141821", 0.5));
    }));
    d.pts.forEach((pt, k) => seg(ctx, X(L, R.x), Y(L, R.y), X(L, pt.x), Y(L, pt.y), rgba(PT_COL[k], 0.8), 1.8, [5, 3]));
    d.pts.forEach((pt, k) => {
      const x = X(L, pt.x), y = Y(L, pt.y);
      disc(ctx, x, y, 4 + 12 * pt.w, rgba(PT_COL[k], 0.85), "#ffffff", 2);
      tag(ctx, pt.cat.toFixed(2), x + 9 + 12 * pt.w, y - 10, PT_COL[k], 12, "left", 800);
      f.add({ id: `p${k}`, x, y, r: 16, move: (mx, my) => {
        const o = offs.current[k];
        offs.current[k] = { ...o, dx: clamp(U(L, mx), 0, IMG) - rp.current.x, dy: clamp(V(L, my), 0, IMG) - rp.current.y };
        if (!moved) setMoved(true);
      } });
    });
    cross(ctx, L, R.x, R.y, CAT, 7, 2.8);
    grip(ctx, X(L, R.x), Y(L, R.y), CAT, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, X(L, R.x) + 20, Y(L, R.y) + 4, CAT, 12, "left", 700);
    f.add({ id: "ref", x: X(L, R.x), y: Y(L, R.y), r: 18, move: (mx, my) => { rp.current = { x: clamp(U(L, mx), 4, IMG - 4), y: clamp(V(L, my), 4, IMG - 4) }; if (!moved) setMoved(true); } });
    // the panel
    let y = S.y + 6;
    head(ctx, T.head, S.x, y); y += 28;
    d.pts.forEach((pt, k) => {
      disc(ctx, S.x + 6, y, 5, PT_COL[k]);
      tag(ctx, `${T.pt} ${k + 1}`, S.x + 18, y, INK, 12.5, "left", 700);
      tag(ctx, `${T.w} ${pt.w.toFixed(2)}`, S.x + 74, y, MUTED, 12.5, "left", 600);
      tag(ctx, `${T.v} ${pt.cat.toFixed(3)}`, S.x + (S.wide ? 170 : 160), y, PT_COL[k], 12.5, "left", 700);
      y += 22;
    });
    y += 8;
    tag(ctx, `${T.gathered} ${d.out[0].toFixed(3)}`, S.x, y, CAT, 13.5, "left", 700); y += 16;
    y = probBar(ctx, S.x, y, S.pw, 26, d.p, NAMES3) + 28;
    tag(ctx, `${T.four} ${N.cat} ${d.p[0].toFixed(3)}   ·   ${K_POINTS}${T.times}`, S.x, y, INK, 13, "left", 700); y += 22;
    tag(ctx, `${T.all} ${N.cat} ${pd[0].toFixed(3)}   ·   ${TOKENS.length}${T.times}`, S.x, y, MUTED, 13, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={680}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { rp.current = { ...REF }; offs.current = OFFSETS.map((o) => ({ ...o })); setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · Reads per head as the map gets finer: N² against 4N             */
/* ------------------------------------------------------------------ */

const LX = [2, 4.7], LY = [2.8, 9];
const SUP: Record<string, string> = { "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "2": "²" };

export function CountFig() {
  const T = detrFig.count;
  const idx = useRef(1);
  const [, setTick] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, cx0 = wide ? 64 : 50, cx1 = wide ? w * 0.6 : w - 18, cy0 = 22, cy1 = wide ? h - 54 : h * 0.56;
    const PX = (lx: number) => cx0 + ((lx - LX[0]) / (LX[1] - LX[0])) * (cx1 - cx0), PY = (ly: number) => cy1 - ((ly - LY[0]) / (LY[1] - LY[0])) * (cy1 - cy0);
    for (let e = 3; e <= 9; e++) { seg(ctx, cx0, PY(e), cx1, PY(e), "rgba(15,23,42,0.07)", 1); text(ctx, `10${SUP[String(e)]}`, cx0 - 8, PY(e), MUTED, 11, "right", 600); }
    for (let e = 2; e <= 4; e++) { seg(ctx, PX(e), cy0, PX(e), cy1, "rgba(15,23,42,0.07)", 1); text(ctx, `10${SUP[String(e)]}`, PX(e), cy1 + 14, MUTED, 11, "center", 600); }
    seg(ctx, cx0, cy1, cx1, cy1, "rgba(15,23,42,0.3)", 1.2); seg(ctx, cx0, cy0, cx0, cy1, "rgba(15,23,42,0.3)", 1.2);
    text(ctx, T.xAxis, cx1, cy1 + 30, MUTED, 11.5, "right", 600);
    const line = (fy: (lx: number) => number, col: string, lw: number, dash?: number[]) => {
      ctx.save(); ctx.beginPath(); ctx.rect(cx0, cy0, cx1 - cx0, cy1 - cy0); ctx.clip();
      seg(ctx, PX(LX[0]), PY(fy(LX[0])), PX(LX[1]), PY(fy(LX[1])), col, lw, dash, "round"); ctx.restore();
    };
    line((lx) => 2 * lx, BAD, 2.6);
    line((lx) => Math.log10(K_POINTS) + lx, ATT, 2.6);
    line((lx) => Math.log10(4 * K_POINTS) + lx, rgba(ATT, 0.55), 1.6, [5, 4]);
    // legend in the empty top-left corner
    ([[T.dense, BAD, undefined], [T.deform, ATT, undefined], [T.deform4, rgba(ATT, 0.6), [5, 4]]] as [string, string, number[] | undefined][]).forEach(([lab, col, dash], i) => {
      const ly = cy0 + 12 + i * 20;
      seg(ctx, cx0 + 12, ly, cx0 + 36, ly, col, dash ? 1.6 : 2.6, dash);
      tag(ctx, lab, cx0 + 44, ly, col, 12.5, "left", 700);
    });
    const cur = COUNT_STOPS[idx.current];
    COUNT_STOPS.forEach((st, i) => {
      const x = PX(Math.log10(st.N)), on = i === idx.current;
      seg(ctx, x, cy1 - 5, x, cy1 + 4, on ? INK : MUTED, on ? 2 : 1.2);
      const lab = st.key === "4" ? T.four : `${st.key}`;
      tag(ctx, lab, x + (st.key === "4" ? 8 : 0), cy1 - 14, on ? INK : MUTED, 11.5, st.key === "4" ? "left" : "center", on ? 800 : 600);
      f.add({ id: `st${i}`, x, y: cy1 - 12, w: 30, hh: 26, tap: () => { idx.current = i; setTick((v) => v + 1); } });
    });
    const x = PX(Math.log10(cur.N)), yd = PY(Math.log10(densePairs(cur.N))), yk = PY(Math.log10(deformPairs(cur.N, cur.points)));
    seg(ctx, x, yd, x, cy1, rgba("#141821", 0.3), 1.2, [3, 3]);
    disc(ctx, x, yd, 6, BAD, "#ffffff", 2);
    disc(ctx, x, yk, 6, ATT, "#ffffff", 2);
    grip(ctx, x, cy1, INK, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, x + 18, cy1 - 30, INK, 12, "left", 700);
    f.add({ id: "drag", x, y: cy1, r: 22, move: (mx) => {
      const lx = LX[0] + ((mx - cx0) / (cx1 - cx0)) * (LX[1] - LX[0]);
      let bi = 0; COUNT_STOPS.forEach((st, i) => { if (Math.abs(Math.log10(st.N) - lx) < Math.abs(Math.log10(COUNT_STOPS[bi].N) - lx)) bi = i; });
      if (bi !== idx.current) { idx.current = bi; setTick((v) => v + 1); }
    } });
    // readouts
    const rx = wide ? w * 0.6 + 34 : 16, ry = wide ? 34 : cy1 + 56;
    head(ctx, cur.key === "4" ? T.fourHead : `stride ${cur.key} · ${T.one}`, rx, ry);
    tag(ctx, `${T.tokens} ${num(cur.N)}${T.unit}`, rx, ry + 28, INK, 13.5, "left", 700);
    tag(ctx, T.dense, rx, ry + 60, BAD, 12.5, "left", 700);
    tag(ctx, `${num(densePairs(cur.N))}${T.times}`, rx, ry + 82, BAD, 16, "left", 800);
    tag(ctx, cur.key === "4" ? T.deform4 : T.deform, rx, ry + 112, ATT, 12.5, "left", 700);
    tag(ctx, `${num(deformPairs(cur.N, cur.points))}${T.times}`, rx, ry + 134, ATT, 16, "left", 800);
    tag(ctx, `${T.ratio} ${num(densePairs(cur.N) / deformPairs(cur.N, cur.points))}${T.x}`, rx, ry + 164, INK, 13, "left", 700);
  });
  return <Figure canvasRef={ref} props={props} h={380} hm={600} />;
}

/* ------------------------------------------------------------------ */
/* 08 · DINO: noise the cat's box; small noise is positive, large is negative */
/* ------------------------------------------------------------------ */

export function DnFig() {
  const T = detrFig.dn;
  const n = useRef(0.5);
  const [di, setDi] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const S = split(w, h, { share: 0.38 }), L = S.L, b = dnBox(n.current, DN_DIRS[di]), pos = n.current < DN_L1, col = pos ? CAT : BAD, I = iou(b, GT_CAT);
    pic(ctx, L, { loading: T.loading });
    box(ctx, L, GT_CAT, GTC, 2.2, [6, 4]);
    box(ctx, L, b, col, 2.6);
    if (pos) {
      const pairs: [number, number, number, number][] = [[b[0], b[1], GT_CAT[0], GT_CAT[1]], [b[2], b[3], GT_CAT[2], GT_CAT[3]], [b[2], b[1], GT_CAT[2], GT_CAT[1]], [b[0], b[3], GT_CAT[0], GT_CAT[3]]];
      pairs.forEach(([a, c, d, e]) => { if (Math.hypot(d - a, e - c) > 2) seg(ctx, X(L, a), Y(L, c), X(L, d), Y(L, e), rgba(CAT, 0.9), 1.6, undefined, "round"); disc(ctx, X(L, d), Y(L, e), 2.6, CAT); });
    }
    boxTag(ctx, L, GT_CAT, T.gt, GTC, "bl");
    boxTag(ctx, L, b, pos ? T.posTag : T.negTag, col, "tr");
    // the noise axis
    let y = S.y + 6;
    head(ctx, T.head, S.x, y); y += 30;
    const ax = S.x + 8, aw = S.pw - 24, ay = y + 40, PX = (v: number) => ax + (v / DN_L2) * aw;
    ctx.save(); ctx.fillStyle = rgba(CAT, 0.2); ctx.fillRect(PX(0), ay - 8, PX(DN_L1) - PX(0), 16); ctx.fillStyle = rgba(BAD, 0.2); ctx.fillRect(PX(DN_L1), ay - 8, PX(DN_L2) - PX(DN_L1), 16); ctx.restore();
    text(ctx, T.posZone, (PX(0) + PX(DN_L1)) / 2, ay + 22, CAT, 12, "center", 700);
    text(ctx, T.negZone, (PX(DN_L1) + PX(DN_L2)) / 2, ay + 22, BAD, 12, "center", 700);
    seg(ctx, PX(DN_L1), ay - 12, PX(DN_L1), ay + 12, INK, 1.4);
    text(ctx, "λ1", PX(DN_L1), ay + 38, INK, 12, "center", 700);
    text(ctx, "λ2", PX(DN_L2), ay + 38, INK, 12, "center", 700);
    text(ctx, "0", PX(0), ay + 38, MUTED, 11, "center", 600);
    const hx = PX(n.current);
    seg(ctx, hx, ay - 16, hx, ay + 10, INK, 2.2);
    grip(ctx, hx, ay - 18, col, t, f.fresh && !f.reduce);
    tag(ctx, n.current.toFixed(2), hx, ay - 40, col, 14, "center", 800);
    if (f.fresh) note(ctx, T.hint, S.x, ay + 60, MUTED, 12);
    f.add({ id: "n", x: hx, y: ay - 6, w: 44, hh: 56, move: (px) => { n.current = clamp(((px - ax) / aw) * DN_L2, 0, DN_L2 - 0.01); } });
    y = ay + (f.fresh ? 92 : 70);
    tag(ctx, `${T.iou} ${I.toFixed(3)}`, S.x, y, INK, 13.5, "left", 700); y += 26;
    tag(ctx, pos ? T.toGt : T.toNone, S.x, y, col, 14, "left", 800); y += 28;
    wrap(ctx, T.noMatch, S.x, y, S.pw, MUTED, 12.5);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={640}>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => setDi((v) => (v + 1) % DN_DIRS.length)}>{T.redraw}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · RT-DETR: which maps' tokens attend to each other                */
/* ------------------------------------------------------------------ */

const SC_COL = ["#7c3aed", "#2a6fd6", "#c27300"];

export function RtFig() {
  const T = detrFig.rt;
  const image = useImg("/study/gukbap-table.webp");
  const [on, setOn] = useState([true, true, true]);
  const { ref, props } = useFig((ctx, w, h) => {
    const S = split(w, h, { share: 0.38 }), L = S.L, Nn = SCALES.reduce((a, s, i) => a + (on[i] ? s.n : 0), 0), tab = scaleTable(on), tab5 = SCALES[2].n ** 2;
    if (image.current) ctx.drawImage(image.current, L.px, L.py, L.s, L.s);
    SCALES.forEach((s, i) => { if (on[i]) grid(ctx, L, IMG / s.stride, rgba(SC_COL[i], i === 2 ? 0.9 : 0.55)); });
    let y = S.y + 6;
    head(ctx, T.head, S.x, y); y += 30;
    SCALES.forEach((s, i) => {
      tag(ctx, `${s.name} · stride ${s.stride} · ${s.n}${T.unit}`, S.x, y, on[i] ? SC_COL[i] : rgba("#6b7280", 0.6), 13, "left", on[i] ? 700 : 500);
      if (!on[i]) seg(ctx, S.x, y, S.x + textWidth(ctx, `${s.name} · stride ${s.stride} · ${s.n}${T.unit}`, 13, 500), y, rgba("#6b7280", 0.6), 1);
      y += 22;
    });
    y += 8;
    tag(ctx, `${T.tokens} ${Nn}${T.unit}  ·  ${T.table} ${num(tab)}${T.cells}`, S.x, y, INK, 13.5, "left", 800); y += 16;
    // squares to scale: side ∝ number of tokens
    const big = Math.min(S.wide ? 190 : 150, S.pw * 0.55, h - y - 46), side = big * (Nn / 525), s5 = big * (25 / 525);
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.18)"; ctx.setLineDash([4, 3]); ctx.strokeRect(S.x + 0.5, y + 0.5, big, big); ctx.restore();
    ctx.save(); ctx.fillStyle = rgba(ATT, 0.28); ctx.fillRect(S.x, y, side, side); ctx.restore();
    ctx.save(); ctx.fillStyle = rgba(CAT, 0.9); ctx.fillRect(S.x, y, Math.max(2, s5), Math.max(2, s5)); ctx.restore();
    const lx = S.x + big + 14;
    tag(ctx, `${T.all} ${num(SCALES.reduce((a, s) => a + s.n, 0) ** 2)}${T.cells}`, lx, y + 12, MUTED, 12.5, "left", 600);
    tag(ctx, `${T.s5} ${num(tab5)}${T.cells}`, lx, y + 36, CAT, 12.5, "left", 700);
    if (tab > tab5) tag(ctx, `${T.ratio} ${((tab5 / tab) * 100).toFixed(2)}%`, lx, y + 60, INK, 12.5, "left", 700);
    wrap(ctx, `${T.real} ${num(tokensAt(8) + tokensAt(16) + tokensAt(32))}${T.unit}`, S.x, y + big + 24, S.pw, MUTED, 12);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={700}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.maps}>
        <span>{T.maps}</span>
        {SCALES.map((s, i) => <button key={s.name} type="button" className={on[i] ? "on" : ""} onClick={() => setOn((o) => o.map((v, j) => (j === i ? !v : v)))}>{s.name}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09 · FRANCK's memory banks: matching or a score threshold; the teacher's threshold */
/* ------------------------------------------------------------------ */

const BANK_COL: Record<Bank, string> = { cat: CAT, cup: CUP, bg: NONE };
const WALL = 3;

function drawBanks(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, b: Bank[]) {
  const T = detrFig.bank, gap = 10, bw = (w - 2 * gap) / 3, per = bw > 150 ? 2 : 1;
  const most = Math.max(...(["cat", "cup", "bg"] as Bank[]).map((k) => b.filter((v) => v === k).length)), bh = Math.max(70, 38 + Math.ceil(most / per) * 26 + 4);
  (["cat", "cup", "bg"] as Bank[]).forEach((k, j) => {
    const bx = x + j * (bw + gap);
    ctx.save(); ctx.fillStyle = rgba(BANK_COL[k], 0.08); ctx.strokeStyle = rgba(BANK_COL[k], 0.7); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(bx, y, bw, bh, 8); ctx.fill(); ctx.stroke(); ctx.restore();
    text(ctx, T.banks[j], bx + bw / 2, y + 14, k === "bg" ? MUTED : BANK_COL[k], 12.5, "center", 800);
    const inside = b.map((v, i) => (v === k ? i : -1)).filter((i) => i >= 0);
    inside.forEach((i, m) => {
      const cw = per === 2 ? (bw - 24) / 2 : bw - 16, cx = bx + 8 + (m % per) * (cw + 8) + cw / 2, cy = y + 38 + Math.floor(m / per) * 26;
      const wrong = k === "cat" && i === WALL;
      chip(ctx, cx, cy, cw, 22, `${T.slot} ${i + 1}`, { fill: wrong ? rgba(BAD, 0.12) : "#ffffff", stroke: wrong ? BAD : rgba(BANK_COL[k], 0.8), color: wrong ? BAD : INK, size: 12, lw: wrong ? 2 : 1.4 });
    });
    if (k === "cat" && b[WALL] === "cat") text(ctx, T.wall, bx + bw / 2, y + bh + 14, BAD, 12, "center", 700);
    if (k === "cup" && !inside.length) text(ctx, T.empty, bx + bw / 2, y + bh / 2 + 8, MUTED, 12, "center", 600);
  });
  return y + bh + 22;
}

function drawFog(ctx: CanvasRenderingContext2D, L: Pic, b: Bank[], tthr: number) {
  const T = detrFig.bank, pl = pseudoLabels(tthr);
  pic(ctx, L, { fog: 0.5, loading: T.loading });
  pl.forEach((g) => box(ctx, L, g.box, GTC, 2.2, [6, 4]));
  STUDENT.forEach((s, i) => box(ctx, L, s.box, rgba(BANK_COL[b[i]], b[i] === "bg" ? 0.8 : 1), b[i] === "bg" ? 1.4 : 2.4));
  const corners: ("tl" | "tr" | "bl" | "br")[] = ["bl", "tl", "tl", "bl", "tl"];
  STUDENT.forEach((s, i) => boxTag(ctx, L, s.box, String(i + 1), i === WALL && b[i] === "cat" ? BAD : BANK_COL[b[i]], corners[i], 11));
  pl.forEach((g, j) => boxTag(ctx, L, g.box, `${T.pl} ${g.cls === "cat" ? N.cat : N.cup}`, GTC, g.cls === "cup" ? "bl" : pl.slice(0, j).some((o) => o.cls === "cat") ? "br" : "tr", 11));
}

export function BankFig() {
  const T = detrFig.bank;
  const [rule, setRule] = useState<"match" | "thr">("match");
  const { ref, props } = useFig((ctx, w, h) => {
    const S = split(w, h, { share: 0.34 }), L = S.L, b = banks(rule);
    drawFog(ctx, L, b, PSEUDO_THR);
    let y = S.y + 6;
    head(ctx, rule === "match" ? T.headMatch : T.headThr, S.x, y); y += 28;
    STUDENT.forEach((s, i) => {
      const k = argmax(s.p.slice(0, 2)), v = s.p[k], yy = y + i * 24;
      tag(ctx, `${T.slot} ${i + 1}`, S.x, yy, INK, 12.5, "left", 700);
      tag(ctx, `${NAMES3[k]} ${v.toFixed(2)}`, S.x + 58, yy, clsCol(k), 12.5, "left", 700);
      const bx = S.x + 140, bw = S.pw - 140 - 96;
      hbar(ctx, bx, yy - 5, bw, 10, v, rgba(clsCol(k), 0.75));
      if (rule === "thr") seg(ctx, bx + bw * PSEUDO_THR, yy - 9, bx + bw * PSEUDO_THR, yy + 9, INK, 1.6);
      const dest = T.banks[["cat", "cup", "bg"].indexOf(b[i])];
      tag(ctx, dest, bx + bw + 10, yy, i === WALL && b[i] === "cat" ? BAD : BANK_COL[b[i]] === NONE ? MUTED : BANK_COL[b[i]], 12, "left", 700);
    });
    y += 5 * 24 + 4;
    y = wrap(ctx, rule === "match" ? T.byMatch : T.byThr, S.x, y, S.pw, MUTED, 12, 17) + 2;
    drawBanks(ctx, S.x, y, S.pw, b);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={720}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.rule}>
        <span>{T.rule}</span>
        {T.rules.map((s, i) => <button key={s} type="button" className={(i === 0) === (rule === "match") ? "on" : ""} onClick={() => setRule(i === 0 ? "match" : "thr")}>{s}</button>)}
      </div>
    </Figure>
  );
}

export function TeacherFig() {
  const T = detrFig.bank;
  const thr = useRef(PSEUDO_THR);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const S = split(w, h, { share: 0.34 }), L = S.L, b = banks("match", PSEUDO_THR, thr.current), pl = pseudoLabels(thr.current);
    drawFog(ctx, L, b, thr.current);
    let y = S.y + 6;
    head(ctx, T.headTeacher, S.x, y); y += 30;
    const nameW = S.wide ? 70 : 22, bx = S.x + nameW + 76, bw = S.pw - nameW - 76 - (S.wide ? 70 : 34), lineX = bx + bw * thr.current;
    TEACHER.forEach((s, i) => {
      const k = argmax(s.p.slice(0, 2)), v = s.p[k], yy = y + i * 24, keep = v > thr.current;
      tag(ctx, S.wide ? `${T.tslot} ${i + 1}` : String(i + 1), S.x, yy, keep ? INK : MUTED, 12.5, "left", 700);
      tag(ctx, `${NAMES3[k]} ${v.toFixed(2)}`, S.x + nameW, yy, keep ? clsCol(k) : MUTED, 12.5, "left", 700);
      hbar(ctx, bx, yy - 5, bw, 10, v, keep ? rgba(GTC, 0.8) : "rgba(15,23,42,0.18)");
      if (keep) tag(ctx, T.plShort, bx + bw + 8, yy, GTC, 12, "left", 700);
    });
    const ly0 = y - 14, ly1 = y + 4 * 24 + 12;
    seg(ctx, lineX, ly0, lineX, ly1, INK, 2);
    grip(ctx, lineX, ly1 + 4, INK, t, f.fresh && !f.reduce);
    tag(ctx, `${T.keep} ${thr.current.toFixed(2)}`, lineX + 20, ly1 + 6, INK, 13, "left", 800);
    if (f.fresh) note(ctx, T.hintThr, S.x, ly1 + 30, MUTED, 12);
    f.add({ id: "thr", x: lineX, y: (ly0 + ly1) / 2, w: 40, hh: ly1 - ly0 + 30, move: (px) => { thr.current = clamp((px - bx) / bw, 0.05, 0.7); } });
    y = ly1 + (f.fresh ? 56 : 38);
    tag(ctx, `${T.plCount} ${pl.length}${T.unit}`, S.x, y, GTC, 12.5, "left", 700); y += 18;
    drawBanks(ctx, S.x, y, S.pw, b);
  });
  return <Figure canvasRef={ref} props={props} h={460} hm={710} />;
}

