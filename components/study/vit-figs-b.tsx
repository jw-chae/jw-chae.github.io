"use client";

/** ViT essay figures for 04 ([CLS]), 05 (shuffled patches), 06 (position embeddings) and 07 (CNN vs attention). */

import { useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { CAT_HEAD_GRAY_16, CAT_HEAD_PARTS_16, CAT_HEAD_RGB_16 } from "./cat-grids";
import {
  COL, INK, MUTED, chip, clamp, clipTo, fmt, grip, hbar, lerp, paper, pct, plane, rgba, seg, span, tag, text, textWidth, tipLabel, useFig, vec,
  type Bounds,
} from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { vitFig } from "./vit-essay-copy";
import { CLASSES, CLS0, KERNEL, ORIG, PG, POS, SWAP, arrange, cellWeights, clsPass, conv3, dist, layer, layersTo, paintOver, posSim, reach } from "./vit-essay-math";
import { BG_RGB, CLS_COL, MARKS, P_COL, badge, box, chain, photo4, quarter, ringAt, useFollow, useImg, useTween, vfmt, wbar } from "./vit-figs-kit";
import { spotlight } from "./vit-figs-a";

const Q_COL = COL.q;
const N16 = 16;

/* ------------------------------------------------------------------ */
/* 04 · [CLS] has no pixels; it reads the four patches and gives the answer */
/* ------------------------------------------------------------------ */

const CLS_B: Bounds = [-0.45, 0.75, -0.15, 1.0];

export function ClsFig() {
  const T = vitFig.cls;
  const [bg, setBg] = useState(0);
  const [run, setRun] = useState(0);
  const img = useImg();
  const tw = useTween();
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.4);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, C = clsPass(layer(bg)), R = C.read;
    const ph = inView ? tw(`${bg}:${run}`, t, 2.6, f.reduce) : 0;
    const flowA = span(ph, 0, 0.35), chainA = (i: number) => span(ph, 0.3 + 0.1 * i, 0.45 + 0.1 * i), ansA = span(ph, 0.85, 1);
    // photo with [CLS] above it
    const S = wide ? 180 : 150, px = wide ? 30 : 16, py = wide ? 92 : 84, cx = px + S / 2, cy = py - 50;
    photo4(ctx, img.current, px, py, S, [0, 1, 2, 3], { fade: [0, 0, bg, 0] });
    R.w.slice(0, 4).forEach((wi, i) => {
      const sx = px + ((i % 2) + 0.5) * (S / 2), sy = py + (Math.floor(i / 2) + 0.5) * (S / 2);
      const ex = cx + (i % 2 ? 14 : -14), ey = cy + 14;
      ctx.save(); ctx.strokeStyle = rgba(P_COL[i], 0.75 * flowA); ctx.lineWidth = 1.2 + 16 * wi; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + (i % 2 ? 28 : -28), (sy + ey) / 2, lerp(sx, ex, flowA), lerp(sy, ey, flowA)); ctx.stroke(); ctx.restore();
      if (flowA > 0.6) tag(ctx, pct(wi), sx + (i % 2 ? 16 : -16), sy + 18, P_COL[i], 13, "center", 800);
    });
    chip(ctx, cx, cy, 70, 28, "[CLS]", { fill: "#ffffff", stroke: CLS_COL, color: CLS_COL, size: 14, lw: 2 });
    tag(ctx, T.noPix, cx + 44, cy - 2, MUTED, 11.5, "left", 600);
    if (flowA > 0.6) tag(ctx, `${T.self} ${pct(R.w[4])}`, cx + 44, cy + 15, CLS_COL, 12, "left", 700);
    // the weights against plain averaging
    const by = py + S + 30, bw = S + (wide ? 40 : 0);
    tag(ctx, T.bar, px, by - 12, INK, 11.5, "left", 700);
    wbar(ctx, px, by, bw, 20, R.w, [...P_COL, CLS_COL], [...MARKS, "C"], flowA);
    tag(ctx, T.mean, px, by + 42, MUTED, 11.5, "left", 600);
    wbar(ctx, px, by + 54, bw, 16, [0.25, 0.25, 0.25, 0.25], P_COL.map((c) => rgba(c, 0.5)), MARKS);
    // the plane: [CLS]'s vector before and after
    const pl = wide ? plane(px + bw + 30, 14, w * 0.36, h - 28, CLS_B) : plane(10, by + 84, w - 20, h - by - 84 - 150, CLS_B);
    ctx.save(); clipTo(ctx, pl); paper(ctx, pl);
    R.vals.forEach((v, i) => vec(ctx, pl, [0, 0], v, rgba(i < 4 ? P_COL[i] : CLS_COL, 0.18), 1.6));
    vec(ctx, pl, [0, 0], CLS0, CLS_COL, 3.2);
    const end = chain(ctx, pl, CLS0, R.vals, R.w, [...P_COL, CLS_COL], chainA, 2.8);
    ctx.restore();
    tipLabel(ctx, pl, CLS0, `${T.start} [0, 0.5]`, CLS_COL, 12.5, 12);
    if (chainA(4) > 0.95) ringAt(ctx, pl, end, CLS_COL, `${T.after} ${vfmt(R.out)}`, end[0] > 0.3 ? "left" : "right");
    // the answer
    const ax = wide ? pl.X(CLS_B[1]) + 26 : 16, ay = wide ? 56 : h - 124, aw = wide ? w - ax - 26 : w - 32;
    tag(ctx, T.answer, ax, ay - 22, INK, 12.5, "left", 700);
    const top = C.probs.indexOf(Math.max(...C.probs));
    CLASSES.forEach((name, k) => {
      const y = ay + k * (wide ? 44 : 34);
      tag(ctx, name, ax, y, k === top ? COL.win : MUTED, 13, "left", k === top ? 800 : 600);
      hbar(ctx, ax, y + 10, aw - 46, 10, C.probs[k] * ansA, k === top ? COL.win : "rgba(91,100,116,0.55)");
      tag(ctx, ansA > 0.5 ? pct(C.probs[k]) : "", ax + aw - 40, y + 15, k === top ? COL.win : MUTED, 13, "left", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={720} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg" role="group" aria-label={vitFig.cls.third}>
        <span>{vitFig.cls.third}</span>
        <button type="button" className={bg === 0 ? "on" : ""} onClick={() => setBg(0)}>{vitFig.cls.eye}</button>
        <button type="button" className={bg === 1 ? "on" : ""} onClick={() => setBg(1)}>{vitFig.cls.bg}</button>
        <button type="button" onClick={() => setRun((r) => r + 1)}>{vitFig.cls.replay}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Swap the ear and the eye: without positions nothing moves       */
/* ------------------------------------------------------------------ */

const SH_B: Bounds = [-0.5, 0.65, -0.1, 1.0];

export function ShuffleFig() {
  const T = vitFig.shuffle;
  const [swapped, setSwapped] = useState(false);
  const [pos, setPos] = useState(false);
  const img = useImg();
  const follow = useFollow([0, 0]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, [s, pe] = follow([swapped ? 1 : 0, pos ? 1 : 0], t, 6, f.reduce);
    const A = arrange(ORIG, pos), B = arrange(SWAP, pos), cur = swapped ? B : A, other = swapped ? A : B;
    // photo: ② and ④ stay, ① and ③ slide past each other
    const S = wide ? 200 : 160, px = wide ? 24 : 12, py = 34, c = S / 2;
    tag(ctx, T.photo, px, 14, INK, 13, "left", 700);
    photo4(ctx, img.current, px, py, S, [-2, 1, -2, 3], { badges: false });
    const off = Math.sin(Math.PI * s) * c * 0.35;
    const tiles: [number, number, number][] = [[0, px - off, py + s * c], [2, px + off, py + c - s * c]];
    tiles.forEach(([q, x, y]) => { quarter(ctx, img.current, q, x, y, c); box(ctx, x, y, c, c, "#ffffff", 2); });
    [[0, tiles[0][1], tiles[0][2]], [1, px + c, py], [2, tiles[1][1], tiles[1][2]], [3, px + c, py + c]].forEach(([q, x, y]) => badge(ctx, x + 15, y + 15, q));
    box(ctx, tiles[0][1], tiles[0][2], c, c, P_COL[0], 3);
    if (f.fresh) grip(ctx, tiles[0][1] + c / 2, tiles[0][2] + c / 2, Q_COL, t, !f.reduce);
    [0, 1, 2, 3].forEach((i) => {
      const x = px + (i % 2) * c, y = py + Math.floor(i / 2) * c;
      tag(ctx, `${T.slot}${i + 1}`, x + c - 6, y + c - 12, MUTED, 11, "right", 700);
      if (pe > 0.05) tag(ctx, `+[${POS[i].map((v) => fmt(v, 1).replace(".0", "")).join(", ")}]`, x + c / 2, y + c - 32, rgba(COL.word[1], pe), 12, "center", 800);
      if (i === 0 || i === 2) f.add({ id: `t${i}`, x: x + c / 2, y: y + c / 2, w: c, hh: c, tap: () => setSwapped((v) => !v) });
    });
    if (f.fresh) tag(ctx, T.hint, px, py + S + 18, Q_COL, 12, "left", 700);
    // plane: the ear's input and output in the current layout, the other layout as a ghost
    const pl = wide ? plane(px + S + 30, 14, w * 0.38, h - 28, SH_B) : plane(10, py + S + 34, w - 20, h - py - S - 34 - 150, SH_B);
    ctx.save(); clipTo(ctx, pl); paper(ctx, pl);
    vec(ctx, pl, [0, 0], other.x[other.earSlot], rgba(P_COL[0], 0.3), 2);
    vec(ctx, pl, [0, 0], cur.x[cur.earSlot], P_COL[0], 3.2);
    ctx.restore();
    const gap = dist(A.ear.out, B.ear.out);
    ringAt(ctx, pl, other.ear.out, Q_COL, gap > 0.02 ? (swapped ? T.orig : T.swap) : undefined, "right", 0.45);
    ringAt(ctx, pl, cur.ear.out, Q_COL, gap > 0.02 ? T.out : `${T.out} = ${T.same}`, "right");
    const et = cur.x[cur.earSlot];
    const el = `${T.earIn} ${vfmt(et)}`, elw = textWidth(ctx, el, 12, 700), toLeft = pl.X(et[0]) - 10 - elw > 4;
    tag(ctx, el, toLeft ? pl.X(et[0]) - 10 : 6, toLeft ? pl.Y(et[1]) - 8 : pl.Y(et[1]) - 26, P_COL[0], 12, toLeft ? "right" : "left", 700);
    // two columns of numbers: original and swapped
    const rx = wide ? pl.X(SH_B[1]) + 24 : 14, ry = wide ? 48 : h - 124, cw = wide ? (w - rx - 20) / 2 : (w - 28 - 118) / 2, nx = wide ? rx : rx + 118;
    const head = [T.colOrig, T.colSwap];
    head.forEach((s2, j) => tag(ctx, s2, nx + (j + (wide ? 0 : 0.5)) * cw + (wide ? 0 : 0), ry, (j === 1) === swapped ? INK : MUTED, 12.5, wide ? "left" : "center", 800));
    const rows: [string, (a: typeof A) => string][] = [
      [T.rowW, (a) => pct(a.ear.w[a.slots.indexOf(2)])],
      [T.rowOut, (a) => vfmt(a.ear.out)],
      [T.rowCat, (a) => pct(a.cls.probs[0])],
    ];
    rows.forEach(([name, val], i) => {
      const y = ry + 26 + i * (wide ? 52 : 30);
      tag(ctx, name, wide ? rx : rx, wide ? y : y, MUTED, wide ? 12 : 11.5, "left", 600);
      [A, B].forEach((a, j) => tag(ctx, val(a), nx + (j + (wide ? 0 : 0.5)) * cw, wide ? y + 22 : y, (j === 1) === swapped ? INK : MUTED, wide ? 16 : 13, wide ? "left" : "center", 800));
    });
    tag(ctx, `${T.gap} ${fmt(gap)}`, wide ? rx : 14, wide ? ry + 26 + 3 * 52 + 6 : h - 14, gap > 0.02 ? COL.neg : COL.win, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={660}>
      <div className="ad-ctl ad-seg" role="group" aria-label={vitFig.shuffle.arr}>
        <span>{vitFig.shuffle.arr}</span>
        <button type="button" className={!swapped ? "on" : ""} onClick={() => setSwapped(false)}>{vitFig.shuffle.orig}</button>
        <button type="button" className={swapped ? "on" : ""} onClick={() => setSwapped(true)}>{vitFig.shuffle.swap}</button>
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={vitFig.shuffle.pe}>
        <span>{vitFig.shuffle.pe}</span>
        <button type="button" className={!pos ? "on" : ""} onClick={() => setPos(false)}>{vitFig.shuffle.off}</button>
        <button type="button" className={pos ? "on" : ""} onClick={() => setPos(true)}>{vitFig.shuffle.on}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · Similarity of position embeddings: one number vs. learned 2-D   */
/* ------------------------------------------------------------------ */

const PE_COL = COL.word[1];

export function PosFig() {
  const T = vitFig.pos;
  const q = useRef<number[]>([4, 9]);
  const [twoD, setTwoD] = useState(false);
  const img = useImg();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, Q = q.current;
    const S = wide ? h - 36 : w - 24, x0 = wide ? 20 : 12, y0 = wide ? 18 : 14, c = S / PG;
    const sims: number[] = [];
    for (let r = 0; r < PG; r++) for (let cc = 0; cc < PG; cc++) sims.push(posSim(Q[0], Q[1], r, cc, twoD));
    const lo = Math.min(...sims);
    if (img.current) { ctx.save(); ctx.globalAlpha = 0.22; ctx.drawImage(img.current, x0, y0, S, S); ctx.restore(); }
    sims.forEach((v, i) => {
      const a = Math.pow((v - lo) / (1 - lo), 2.4);
      ctx.fillStyle = rgba(PE_COL, 0.05 + 0.85 * a);
      ctx.fillRect(x0 + (i % PG) * c + 0.5, y0 + Math.floor(i / PG) * c + 0.5, c - 1, c - 1);
    });
    // the raster order: the next number after the end of a row is the start of the next row
    if (!twoD) {
      const yR = y0 + (Q[0] + 0.5) * c;
      seg(ctx, x0 + (PG - 0.5) * c, yR, x0 + 0.5 * c, yR + c, rgba(INK, 0.45), 1.4, [4, 4]);
      tag(ctx, T.raster, x0 + S / 2, yR + c / 2 + 1, INK, 11.5, "center", 700);
    }
    box(ctx, x0 + Q[1] * c, y0 + Q[0] * c, c, c, "#ffffff", 4);
    box(ctx, x0 + Q[1] * c, y0 + Q[0] * c, c, c, INK, 2.2);
    const gx = x0 + (Q[1] + 0.5) * c, gy = y0 + (Q[0] + 0.5) * c;
    grip(ctx, gx, gy, PE_COL, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, gx + 22, gy + 30, PE_COL, 12.5, "left", 700);
    f.add({ id: "q", x: gx, y: gy, r: 24, move: (mx, my) => {
      const r = clamp(Math.floor((my - y0) / c), 0, PG - 2), cc = clamp(Math.floor((mx - x0) / c), 0, PG - 2);
      if (r !== Q[0] || cc !== Q[1]) q.current = [r, cc];
    } });
    // readouts: right neighbour, the one below, and their numbers in the raster order
    const n = Q[0] * PG + Q[1] + 1, rx = wide ? x0 + S + 40 : 14, ry = wide ? 44 : y0 + S + 26;
    tag(ctx, `${T.ref} ${Q[0] + 1}${T.row} ${Q[1] + 1}${T.col} · ${T.num} ${n}`, rx, ry, INK, wide ? 15 : 13, "left", 800);
    const rows: [string, number][] = [
      [`${T.right} (${T.num} ${n + 1})`, posSim(Q[0], Q[1], Q[0], Q[1] + 1, twoD)],
      [`${T.below} (${T.num} ${n + PG})`, posSim(Q[0], Q[1], Q[0] + 1, Q[1], twoD)],
    ];
    rows.forEach(([name, v], i) => {
      const y = ry + (wide ? 44 : 30) + i * (wide ? 56 : 36);
      tag(ctx, name, rx, y, MUTED, 12.5);
      const bw = wide ? w - rx - 90 : w - 28 - 70;
      hbar(ctx, rx, y + (wide ? 16 : 12), bw, 10, clamp((v - lo) / (1 - lo), 0, 1), PE_COL);
      tag(ctx, fmt(v), rx + bw + 10, y + (wide ? 21 : 17), INK, 15, "left", 800);
    });
    if (wide) tag(ctx, twoD ? T.note2 : T.note1, rx, ry + 44 + 2 * 56 + 12, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={540}>
      <div className="ad-ctl ad-seg" role="group" aria-label={vitFig.pos.mode}>
        <span>{vitFig.pos.mode}</span>
        <button type="button" className={!twoD ? "on" : ""} onClick={() => setTwoD(false)}>{vitFig.pos.one}</button>
        <button type="button" className={twoD ? "on" : ""} onClick={() => setTwoD(true)}>{vitFig.pos.two}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · How far one cell reaches per layer: a 3 × 3 stack vs attention  */
/* ------------------------------------------------------------------ */

function panelTitle(ctx: Ctx, s: string, x: number, y: number, color: string) { tag(ctx, s, x, y, color, 13, "left", 800); }

export function ReachFig() {
  const T = vitFig.reach;
  const q = useRef<number[]>([10, 7]);
  const [L, setL] = useState(1);
  const img = useImg();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, Q = q.current, wt = cellWeights(CAT_HEAD_PARTS_16, CAT_HEAD_RGB_16, Q[0], Q[1]);
    const S = wide ? Math.min(h - 84, (w - 80) / 2) : Math.min(w - 24, (h - 170) / 2), c = S / N16;
    const ax = wide ? (w - 2 * S - 40) / 2 : 12, ay = 34, bx = wide ? ax + S + 40 : 12, by = wide ? ay : ay + S + 74;
    const im = img.current, r = reach(L), lo = Math.floor(r / 2);
    // CNN: only the window survives the veil
    if (im) ctx.drawImage(im, ax, ay, S, S);
    let seen = 0;
    for (let i = 0; i < N16 * N16; i++) {
      const rr = Math.floor(i / N16), cc = i % N16, inside = Math.abs(rr - Q[0]) <= lo && Math.abs(cc - Q[1]) <= lo;
      if (inside) seen++;
      else { ctx.fillStyle = "rgba(255,255,255,0.72)"; ctx.fillRect(ax + cc * c, ay + rr * c, c, c); }
    }
    const x1 = Math.max(0, Q[1] - lo), y1 = Math.max(0, Q[0] - lo), x2 = Math.min(N16, Q[1] + lo + 1), y2 = Math.min(N16, Q[0] + lo + 1);
    box(ctx, ax + x1 * c, ay + y1 * c, (x2 - x1) * c, (y2 - y1) * c, COL.b, 2.6);
    box(ctx, ax + Q[1] * c, ay + Q[0] * c, c, c, Q_COL, 2.4);
    panelTitle(ctx, `CNN · 3×3, layer ${L}${T.layer}`, ax, 16, COL.b);
    // attention: weights from content, over the whole picture at layer 1
    spotlight(ctx, im, bx, by, S, wt, Q, 0.68);
    box(ctx, bx, by, S, S, Q_COL, 2.6);
    panelTitle(ctx, T.attn, bx, by - 18, Q_COL);
    // handle on both panels
    [[ax, ay], [bx, by]].forEach(([gx0, gy0], k) => {
      const gx = gx0 + (Q[1] + 0.5) * c, gy = gy0 + (Q[0] + 0.5) * c;
      if (k === 0) grip(ctx, gx, gy, Q_COL, t, f.fresh && !f.reduce);
      f.add({ id: `q${k}`, x: gx, y: gy, r: 22, move: (mx, my) => {
        const rr = clamp(Math.floor((my - gy0) / c), 0, N16 - 1), cc = clamp(Math.floor((mx - gx0) / c), 0, N16 - 1);
        if (rr !== Q[0] || cc !== Q[1]) q.current = [rr, cc];
      } });
    });
    let full = 0;
    for (let i = 0; i < N16 * N16; i++) full = Math.max(full, layersTo(Q[0], Q[1], Math.floor(i / N16), i % N16));
    const ty = wide ? ay + S + 22 : by + S + 18;
    tag(ctx, `${T.sees} ${seen} / 256`, ax, wide ? ty : ay + S + 16, COL.b, 13, "left", 800);
    tag(ctx, `${T.sees} 256 / 256`, bx, ty, Q_COL, 13, "left", 800);
    tag(ctx, `${T.full} ${full}${T.layer}`, ax, wide ? ty + 22 : ay + S + 35, MUTED, 12, "left", 600);
    tag(ctx, T.one, bx, ty + (wide ? 22 : 19), MUTED, 12, "left", 600);
    if (f.fresh) tag(ctx, T.hint, wide ? ax + S : w - 14, wide ? 16 : by - 18, Q_COL, 12, "right", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={740}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{vitFig.reach.layers} <b>{L}</b></span>
        <input type="range" min={1} max={12} step={1} value={L} onChange={(e) => setL(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/** Paint the right eye's cells with the background colour. */
const RIGHT_EYE = (r: number, c: number) => CAT_HEAD_PARTS_16[r][c] === "eye" && c >= 10;
const PARTS_P = paintOver(CAT_HEAD_PARTS_16, CAT_HEAD_PARTS_16, "eye", 10, "bg");
const RGB_P = paintOver(CAT_HEAD_RGB_16, CAT_HEAD_PARTS_16, "eye", 10, [253 / 255, 236 / 255, 226 / 255]);
const GRAY_P = paintOver(CAT_HEAD_GRAY_16, CAT_HEAD_PARTS_16, "eye", 10, 0.94);
const BASE = [10, 7];

export function FixedFig() {
  const T = vitFig.fixed;
  const [painted, setPainted] = useState(false);
  const img = useImg();
  const follow = useFollow([0]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, a = follow([painted ? 1 : 0], t, 6, f.reduce)[0];
    const wt = painted ? cellWeights(PARTS_P, RGB_P, BASE[0], BASE[1]) : cellWeights(CAT_HEAD_PARTS_16, CAT_HEAD_RGB_16, BASE[0], BASE[1]);
    const w0 = cellWeights(CAT_HEAD_PARTS_16, CAT_HEAD_RGB_16, BASE[0], BASE[1]);
    const S = wide ? Math.min(h - 96, (w - 80) / 2 - 60) : Math.min(w - 24, (h - 210) / 2), c = S / N16;
    const ax = wide ? 20 : 12, ay = 34, bx = wide ? w / 2 + 30 : 12, by = wide ? ay : ay + S + 96;
    const im = img.current;
    const paint = (x0: number, y0: number) => {
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = BG_RGB;
      for (let r = 0; r < N16; r++) for (let cc = 0; cc < N16; cc++) if (RIGHT_EYE(r, cc)) ctx.fillRect(x0 + cc * c - 0.5, y0 + r * c - 0.5, c + 1, c + 1);
      ctx.restore();
    };
    // CNN: the window and its fixed kernel
    if (im) ctx.drawImage(im, ax, ay, S, S);
    paint(ax, ay);
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.fillRect(ax, ay, S, S);
    if (im) ctx.drawImage(im, (BASE[1] - 1) * (im.naturalWidth / N16), (BASE[0] - 1) * (im.naturalWidth / N16), 3 * im.naturalWidth / N16, 3 * im.naturalWidth / N16, ax + (BASE[1] - 1) * c, ay + (BASE[0] - 1) * c, 3 * c, 3 * c);
    box(ctx, ax + (BASE[1] - 1) * c, ay + (BASE[0] - 1) * c, 3 * c, 3 * c, COL.b, 2.6);
    panelTitle(ctx, T.cnn, ax, 16, COL.b);
    const kx = wide ? ax + S + 16 : ax + S + 12, ky = ay + 10, kc = wide ? 26 : 22;
    tag(ctx, T.kernel, kx, ky - 2, MUTED, 11.5, "left", 600);
    KERNEL.forEach((row, i) => row.forEach((v, j) => {
      const x = kx + j * kc, y = ky + 10 + i * kc;
      ctx.fillStyle = v > 0 ? rgba(COL.b, 0.18 + 0.2 * v) : v < 0 ? rgba(COL.neg, 0.18 - 0.1 * v) : "rgba(15,23,42,0.05)";
      ctx.fillRect(x, y, kc - 2, kc - 2);
      text(ctx, v > 0 ? String(v) : v < 0 ? `−${-v}` : "0", x + (kc - 2) / 2, y + (kc - 2) / 2, INK, 12, "center", 700);
    }));
    const convNow = conv3(painted ? GRAY_P : CAT_HEAD_GRAY_16, BASE[0], BASE[1]);
    if (wide) {
      tag(ctx, T.kSame, kx, ky + 10 + 3 * kc + 12, COL.b, 11.5, "left", 700);
      tag(ctx, `${T.cnnOut} ${fmt(convNow)}`, kx, ky + 10 + 3 * kc + 34, INK, 13, "left", 800);
    } else {
      tag(ctx, T.kSame, ax, ay + S + 16, COL.b, 11.5, "left", 700);
      tag(ctx, `${T.cnnOut} ${fmt(convNow)}`, w - 12, ay + S + 16, INK, 12.5, "right", 800);
    }
    // attention: the weights are computed again from the new picture
    spotlight(ctx, im, bx, by, S, wt, BASE, 0.7);
    paint(bx, by);
    panelTitle(ctx, T.attn, bx, by - 18, Q_COL);
    let eyeA = 0, eyeB = 0;
    w0.forEach((v, i) => { if (RIGHT_EYE(Math.floor(i / N16), i % N16)) eyeA += v; });
    wt.forEach((v, i) => { if (RIGHT_EYE(Math.floor(i / N16), i % N16) && !painted) eyeB += v; });
    const self = BASE[0] * N16 + BASE[1];
    const tx = wide ? bx + S + 16 : bx + S + 14, tyy = by + 10;
    if (wide || w > 360) {
      tag(ctx, T.eyeW, tx, tyy, MUTED, 11.5, "left", 600);
      tag(ctx, pct(painted ? eyeB : eyeA), tx, tyy + 22, P_COL[2], 18, "left", 800);
      tag(ctx, T.selfW, tx, tyy + 56, MUTED, 11.5, "left", 600);
      tag(ctx, pct(wt[self]), tx, tyy + 78, Q_COL, 18, "left", 800);
    }
    const ty = wide ? ay + S + 24 : by + S + 20;
    tag(ctx, painted ? T.moved : T.hint, wide ? w / 2 : w / 2, wide ? ty + 10 : ty, painted ? Q_COL : MUTED, 12.5, "center", 700);
    if (!wide) {
      tag(ctx, `${T.eyeW} ${pct(painted ? eyeB : eyeA)} · ${T.selfW} ${pct(wt[self])}`, 12, by + S + 42, INK, 12, "left", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={vitFig.fixed.toggle}>
        <span>{vitFig.fixed.toggle}</span>
        <button type="button" className={!painted ? "on" : ""} onClick={() => setPainted(false)}>{vitFig.fixed.keep}</button>
        <button type="button" className={painted ? "on" : ""} onClick={() => setPainted(true)}>{vitFig.fixed.paint}</button>
      </div>
    </Figure>
  );
}
