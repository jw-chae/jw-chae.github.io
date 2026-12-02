"use client";

/** Probability 01-03 as an essay: drawing cells from the cat, narrowing what we draw from, logits into shares,
 *  temperature, recounting among the dark cells, and the three denominators over the same four cells. */

import { useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { INK, MUTED, chip, clamp, disc, ease, fmt, grip, lerp, pct, rgba, seg, tag, text, textWidth } from "./fig-kit";
import { Figure } from "./fig-frame";
import { gray } from "./kit";
import { probFig } from "./prob-essay-copy";
import {
  CELLS, DRAWS_ALL, DRAW_MAX, EVID_ON0, EVID_W, LOGIT_MARKS, PARTS, PART_COUNT, PILE_ORDER, SHARE_ALL, SHARE_CAT, TH_STEPS, TRACK, TRACK_INDEX, Z_DARK,
  atTemp, catProb, cond, givenDark, mulberry, pickBy, softmax, tally,
} from "./prob-math";
import { AMBER, BLUE, GREEN, PCOL, PTEXT, RED, catCells, cellAt, partRows, pc1, ring, tick, toward, useCatImage, useProbFig } from "./prob-figkit";

const F = probFig;
const NAMES = F.parts;

/* ------------------------------------------------------------------ */
/* 01 · draw cells and count                                            */
/* ------------------------------------------------------------------ */

export function DrawFig() {
  const T = F.draw;
  const img = useCatImage();
  const st = useRef({ n: 0, target: 0, last: 0 });
  const [playing, setPlaying] = useState(false);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t);
    if (playing) {
      S0.target = Math.min(DRAW_MAX, S0.target + dt * Math.max(5, S0.target * 0.75));
      if (S0.target >= DRAW_MAX) setPlaying(false);
    }
    S0.n = f.reduce ? S0.target : Math.min(S0.target, S0.n + Math.max(dt * 22, (S0.target - S0.n) * Math.min(1, dt * 5)));
    const k = Math.floor(S0.n + 1e-6), counts = tally(k, false), shares = counts.map((c) => (k ? c / k : 0));
    const wide = w >= 620;
    const S = wide ? Math.min(h - 32, w * 0.4) : Math.min(w - 32, 230);
    const gx = wide ? 16 : (w - S) / 2, gy = wide ? (h - S) / 2 : 12;
    catCells(ctx, img.current, gx, gy, S, { tint: true });
    // the last few draws as amber dots, the newest ringed
    const c = S / 16;
    for (let j = Math.max(0, k - 14); j < k; j++) {
      const cell = CELLS[DRAWS_ALL[j]], age = k - 1 - j, [cx, cy] = cellAt(gx, gy, S, cell.r, cell.c);
      disc(ctx, cx, cy, c * 0.26, rgba(AMBER, 1 - age / 15), "#ffffff", 1.2);
      if (age === 0) ring(ctx, cx, cy, c * 0.62, null);
    }
    if (k === 0 && f.fresh) tag(ctx, T.hint, gx + S / 2, gy + S / 2, AMBER, 13, "center", 700);
    // the counted shares chasing the true ones
    const x0 = wide ? gx + S + 36 : 16, rw = w - x0 - 16;
    const top = wide ? 26 : gy + S + 22;
    tag(ctx, T.n, x0, top, MUTED, 13, "left", 600);
    tag(ctx, `${k.toLocaleString("en-US")}${T.times}`, x0 + (wide ? 92 : 80), top, INK, wide ? 22 : 18, "left", 800);
    if (wide) {
      tag(ctx, T.counted, w - 16 - 160, top + 32, INK, 12, "left", 700);
      tag(ctx, T.truth, w - 16 - 56, top + 32, MUTED, 12, "left", 600);
    }
    const ry = wide ? top + 46 : top + 18, rowH = wide ? (h - ry - 14) / 6 : 31;
    partRows(ctx, x0, ry, rw, rowH, shares, {
      names: NAMES, max: 1, nameW: wide ? 96 : 84, rightW: wide ? 170 : 64, under: SHARE_ALL, ghost: SHARE_ALL,
      right: (i) => (k ? pc1(shares[i]) : "−"), size: wide ? 13 : 12.5,
    });
    if (wide) SHARE_ALL.forEach((v, i) => tag(ctx, pc1(v), w - 16 - 56, ry + i * rowH + rowH / 2, MUTED, 13, "left", 600));
  });
  const add = (d: number) => { const s = st.current; s.target = Math.min(DRAW_MAX, Math.floor(s.target) + d); };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={500}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => add(1)}>{T.one}</button>
        <button type="button" onClick={() => add(10)}>{T.ten}</button>
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (st.current.target >= DRAW_MAX) { st.current.n = 0; st.current.target = 0; } setPlaying(!playing); }}>{playing ? T.pause : T.play}</button>
        <button type="button" onClick={() => { st.current.n = 0; st.current.target = 0; setPlaying(false); }}>{T.reset}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · narrow the scope to the cat cells                                */
/* ------------------------------------------------------------------ */

export function ScopeFig() {
  const T = F.scope;
  const img = useCatImage();
  const [cat, setCat] = useState(false);
  const st = useRef({ p: 0, last: 0 });
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t);
    S0.p = f.reduce ? (cat ? 1 : 0) : toward(S0.p, cat ? 1 : 0, dt, 4);
    const p = ease(S0.p), shares = SHARE_ALL.map((v, i) => lerp(v, SHARE_CAT[i], p));
    const wide = w >= 620;
    const S = wide ? Math.min(h - 32, w * 0.36) : Math.min(w - 32, 210);
    const gx = wide ? 16 : (w - S) / 2, gy = wide ? (h - S) / 2 : 12;
    catCells(ctx, img.current, gx, gy, S, { tint: true, alpha: (i) => (CELLS[i].part === "bg" ? 1 - p : 1) });
    const x0 = wide ? gx + S + 36 : 16, rw = w - x0 - 16, top = wide ? 30 : gy + S + 24;
    const den = Math.round(lerp(256, 74, p));
    tag(ctx, T.denom, x0, top, MUTED, 13, "left", 600);
    tag(ctx, `${den}${T.cells}`, x0 + 44, top, INK, wide ? 22 : 18, "left", 800);
    const rx = wide ? x0 + 170 : w / 2 + 8;
    tag(ctx, T.ratio, rx, top, MUTED, 13, "left", 600);
    tag(ctx, fmt(shares[1] / shares[2]), rx + (wide ? 118 : 104), top, AMBER, wide ? 22 : 18, "left", 800);
    const ry = top + (wide ? 24 : 18), rowH = wide ? (h - ry - 14) / 6 : 30;
    partRows(ctx, x0, ry, rw, rowH, shares, {
      names: NAMES, max: 0.75, nameW: wide ? 96 : 84, rightW: wide ? 70 : 60, ghost: p > 0.02 ? SHARE_ALL : undefined,
      right: (i) => pc1(shares[i]), size: wide ? 13 : 12.5,
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.scope}>
        <span>{T.scope}</span>
        <button type="button" className={!cat ? "on" : ""} onClick={() => setCat(false)}>{T.all}</button>
        <button type="button" className={cat ? "on" : ""} onClick={() => setCat(true)}>{T.cat}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · drag the logits, watch the shares                                */
/* ------------------------------------------------------------------ */

const Z_LO = -3, Z_HI = 5;

export function LogitFig() {
  const T = F.logit;
  const z = useRef<number[]>([...Z_DARK]);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const wide = w >= 620, Z = z.current, q = softmax(Z), e = Z.map((v) => Math.exp(v)), sum = e.reduce((a, b) => a + b, 0);
    const px0 = wide ? 64 : 40, px1 = wide ? w - 262 : w - 50, colW = (px1 - px0) / 6, colX = (i: number) => px0 + colW * (i + 0.5);
    const yT = wide ? 26 : 50, yB = wide ? 176 : 176, Yz = (v: number) => yB - ((v - Z_LO) / (Z_HI - Z_LO)) * (yB - yT);
    // logit grid
    for (let v = Z_LO; v <= Z_HI; v++) {
      seg(ctx, px0, Yz(v), px1, Yz(v), v === 0 ? "rgba(15,23,42,0.35)" : "rgba(15,23,42,0.07)", 1);
      if (v % 2 === 0) text(ctx, fmt(v, 0), px0 - 8, Yz(v), MUTED, 11.5, "right", 500);
    }
    tag(ctx, T.head, px0 - 8, yT - 14, INK, 12.5, "left", 700);
    const mean = Z.reduce((a, b) => a + b, 0) / 6, my = Yz(mean);
    seg(ctx, px0, my, px1 + 10, my, rgba(AMBER, 0.55), 1.4, [5, 5]);
    Z.forEach((v, i) => {
      const x = colX(i), y = Yz(v);
      seg(ctx, x, Yz(0), x, y, PCOL[i], 4, undefined, "round");
      disc(ctx, x, y, 7.5, PCOL[i], "#ffffff", 2);
      if (i === 4) grip(ctx, x, y, AMBER, t, f.fresh && !f.reduce);
      f.add({ id: `z${i}`, x, y, r: 20, move: (_px, py) => {
        z.current[i] = clamp(Math.round((Z_LO + ((yB - py) / (yB - yT)) * (Z_HI - Z_LO)) * 20) / 20, Z_LO, Z_HI);
        if (!moved) setMoved(true);
      } });
      text(ctx, fmt(v, 2), x, yB + 16, INK, 12, "center", 700);
      text(ctx, fmt(e[i], e[i] >= 10 ? 1 : 2), x, yB + 33, MUTED, 11.5, "center", 500);
    });
    text(ctx, "z", px0 - 8, yB + 16, INK, 12, "right", 700);
    text(ctx, T.exp, px0 - 8, yB + 33, MUTED, 11.5, "right", 600);
    if (f.fresh) tag(ctx, T.hint, colX(4), Yz(Z[4]) + 28, AMBER, 12, "center", 700);
    // the shift handle moves all six together
    const sx = px1 + (wide ? 30 : 26);
    grip(ctx, sx, my, AMBER, t, false);
    tag(ctx, wide ? T.shift : T.shiftShort, sx, my + 24, AMBER, 11.5, "center", 700);
    f.add({ id: "shift", x: sx, y: my, r: 22, move: (_px, py) => {
      const want = Z_LO + ((yB - py) / (yB - yT)) * (Z_HI - Z_LO), cur = z.current.reduce((a, b) => a + b, 0) / 6;
      let d = Math.round((want - cur) * 20) / 20;
      d = clamp(d, Z_LO - Math.min(...z.current), Z_HI - Math.max(...z.current));
      z.current = z.current.map((v) => v + d);
      if (!moved) setMoved(true);
    } });
    // the shares as bars
    const pTop = yB + 62, pBase = h - (wide ? 58 : 66), ph = pBase - pTop;
    tag(ctx, T.prob, px0 - 8, pTop - 10, INK, 12.5, "left", 700);
    q.forEach((v, i) => {
      const x = colX(i), bw = Math.min(46, colW * 0.62), bh = ph * v;
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x - bw / 2, pTop, bw, ph);
      ctx.fillStyle = PCOL[i]; ctx.fillRect(x - bw / 2, pBase - bh, bw, bh);
      tag(ctx, pc1(v), x, pBase - bh - 10, INK, wide ? 12.5 : 11.5, "center", 700);
      tag(ctx, NAMES[i], x, pBase + 14, PTEXT[i], wide ? 12.5 : 11.5, "center", 700);
    });
    // the six shares always make one whole
    const by = h - (wide ? 22 : 26);
    let cx = px0;
    q.forEach((v, i) => { ctx.fillStyle = PCOL[i]; ctx.fillRect(cx, by - 6, Math.max(0, (px1 - px0) * v - 1), 12); cx += (px1 - px0) * v; });
    if (wide) tag(ctx, T.cake, px1 + 8, by, MUTED, 11.5, "left", 600);
    else tag(ctx, T.cake, px1, by + 16, MUTED, 11.5, "right", 600);
    // readouts
    const ratio = Math.exp(Z[2] - Z[3]);
    if (wide) {
      const rx = w - 172;
      tag(ctx, T.ratio, rx, 40, MUTED, 13, "left", 600);
      tag(ctx, fmt(ratio), rx, 70, AMBER, 26, "left", 800);
      tag(ctx, `= e^${fmt(Z[2] - Z[3])}`, rx, 98, MUTED, 12.5, "left", 600);
      tag(ctx, T.sum, rx, 140, MUTED, 13, "left", 600);
      tag(ctx, fmt(sum), rx, 168, INK, 22, "left", 800);
    } else {
      tag(ctx, `${T.ratio} ${fmt(ratio)}`, 14, 16, AMBER, 12.5, "left", 700);
      tag(ctx, `${T.sum} ${fmt(sum)}`, w - 14, 16, MUTED, 12, "right", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={520}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { z.current = [...Z_DARK]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · evidence adds in logits; the probability stays inside 0..1       */
/* ------------------------------------------------------------------ */

const E_LO = -6, E_HI = 8;
const signed = (v: number) => `${v > 0 ? "+" : "−"}${Math.abs(v)}`;

export function EvidenceFig() {
  const T = F.evid;
  const [on, setOn] = useState<boolean[]>([...EVID_ON0]);
  const st = useRef({ s: EVID_W.reduce((a, w, i) => a + (EVID_ON0[i] ? w : 0), 0), last: 0 });
  const changed = on.some((v, i) => v !== EVID_ON0[i]);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t);
    const target = EVID_W.reduce((a, wt, i) => a + (on[i] ? wt : 0), 0);
    S0.s = f.reduce ? target : toward(S0.s, target, dt, 7);
    const s = S0.s, p = catProb(s), odds = Math.exp(s);
    const wide = w >= 620;
    // the clue chips
    const cw = wide ? 188 : (w - 40) / 2, chh = wide ? 34 : 32, gapY = wide ? 10 : 8;
    const chipXY = (i: number) => (wide ? [16 + cw / 2, 52 + i * (chh + gapY)] : [16 + (i % 2) * (cw + 8) + cw / 2, 16 + Math.floor(i / 2) * (chh + gapY) + chh / 2]);
    if (wide) tag(ctx, T.head, 16, 22, INK, 13, "left", 700);
    EVID_W.forEach((wt, i) => {
      const [x, y] = chipXY(i), col = wt > 0 ? GREEN : RED, active = on[i];
      chip(ctx, x, y, cw, chh, "", { fill: active ? rgba(col, 0.14) : "#ffffff", stroke: active ? col : "rgba(15,23,42,0.22)", lw: active ? 1.8 : 1.2, dash: active ? undefined : [4, 3] });
      text(ctx, T.chips[i], x - cw / 2 + 12, y, active ? INK : MUTED, wide ? 13 : 12.5, "left", 700);
      text(ctx, signed(wt), x + cw / 2 - 12, y, active ? col : MUTED, wide ? 13.5 : 12.5, "right", 800);
      f.add({ id: `e${i}`, x, y, w: cw, hh: chh, tap: () => setOn((o) => o.map((v, j) => (j === i ? !v : v))) });
    });
    const [hx, hy] = chipXY(wide ? 5 : 4);
    if (f.fresh) tag(ctx, T.hint, wide ? hx - cw / 2 : 16, hy + chh / 2 + (wide ? 16 : 13), GREEN, 12, "left", 700);
    // readouts
    const dig = (v: number) => (v >= 100 ? 0 : v >= 10 ? 1 : 2);
    const oddsTxt = odds >= 1 ? `${fmt(odds, dig(odds))} : 1` : `1 : ${fmt(1 / odds, dig(1 / odds))}`;
    if (wide) {
      const rx = w - 168;
      tag(ctx, T.sum, rx, 40, MUTED, 13, "left", 600);
      tag(ctx, fmt(s), rx, 70, INK, 26, "left", 800);
      tag(ctx, T.prob, rx, 112, MUTED, 13, "left", 600);
      tag(ctx, pc1(p), rx, 142, AMBER, 26, "left", 800);
      tag(ctx, T.odds, rx, 184, MUTED, 13, "left", 600);
      tag(ctx, oddsTxt, rx, 212, INK, 20, "left", 800);
    } else {
      const ry = 16 + 3 * (chh + gapY) + 34;
      tag(ctx, `${T.sumShort} ${fmt(s)}`, 16, ry, INK, 13.5, "left", 800);
      tag(ctx, `${T.probShort} ${pc1(p)}`, w - 16, ry, AMBER, 13.5, "right", 800);
      tag(ctx, `${T.odds} ${oddsTxt}`, 16, ry + 22, MUTED, 12.5, "left", 700);
    }
    // the curve: summed logit to probability
    const px0 = wide ? 16 + cw + 64 : 46, px1 = wide ? w - 200 : w - 16;
    const top = wide ? 40 : 16 + 3 * (chh + gapY) + 90, yB = h - (wide ? 124 : 118);
    const X = (v: number) => px0 + ((v - E_LO) / (E_HI - E_LO)) * (px1 - px0), Y = (v: number) => yB - v * (yB - top);
    [0, 0.5, 1].forEach((v) => {
      seg(ctx, px0, Y(v), px1, Y(v), v === 0.5 ? "rgba(15,23,42,0.08)" : "rgba(15,23,42,0.35)", 1, v === 0.5 ? undefined : [5, 4]);
      text(ctx, `${v * 100}%`, px0 - 6, Y(v), MUTED, 11.5, "right", 600);
    });
    // the curve hugs 0% on the left and 100% on the right, so each label sits on the empty side
    tag(ctx, T.cap, px0 + 6, Y(1) - 11, MUTED, 11.5, "left", 600);
    tag(ctx, T.floor, px1, Y(0) - 11, MUTED, 11.5, "right", 600);
    seg(ctx, X(0), top - 6, X(0), yB, "rgba(15,23,42,0.18)", 1);
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) { const v = E_LO + (i / 140) * (E_HI - E_LO), x = X(v), y = Y(catProb(v)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.strokeStyle = rgba(AMBER, 0.6); ctx.lineWidth = 2.4; ctx.stroke();
    LOGIT_MARKS.forEach((v) => {
      const x = X(v), y = Y(catProb(v));
      disc(ctx, x, y, 3.2, "#ffffff", rgba(AMBER, 0.8), 1.4);
      // the moving point carries its own readout, so a mark it sits on drops its label
      if (Math.abs(s - v) > 0.45) text(ctx, pct(catProb(v)), x + (v < 0 ? 6 : -6), y + (v < 0 ? -10 : -11), MUTED, 11, v < 0 ? "left" : "right", 600);
    });
    // the current point, with guides to both axes
    const cx = X(s), cy = Y(p);
    seg(ctx, cx, cy, cx, yB, rgba(AMBER, 0.7), 1.4, [4, 3]);
    seg(ctx, px0, cy, cx, cy, rgba(AMBER, 0.7), 1.4, [4, 3]);
    disc(ctx, cx, cy, 7, AMBER, "#ffffff", 2);
    // logit axis and the clues laid tip to tail
    for (let v = E_LO; v <= E_HI; v += 2) text(ctx, fmt(v, 0), X(v), yB + 14, MUTED, 11.5, "center", 500);
    tag(ctx, T.axis, px1, yB + 32, MUTED, 11.5, "right", 600);
    const ry0 = yB + 46, rowH = 11;
    tag(ctx, T.stack, wide ? px0 - 6 : px0, ry0 - 2, MUTED, 11.5, wide ? "right" : "left", 600);
    let acc = 0, row = 0;
    EVID_W.forEach((wt, i) => {
      if (!on[i]) return;
      const y = ry0 + 10 + row * rowH, col = wt > 0 ? GREEN : RED, a = X(acc), b = X(acc + wt);
      seg(ctx, a, y, b - Math.sign(wt) * 4, y, col, 4, undefined, "round");
      ctx.beginPath(); ctx.moveTo(b, y); ctx.lineTo(b - Math.sign(wt) * 7, y - 4.5); ctx.lineTo(b - Math.sign(wt) * 7, y + 4.5); ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
      acc += wt; row++;
    });
    seg(ctx, X(target), ry0 + 2, X(target), ry0 + 12 + Math.max(1, row) * rowH, rgba(INK, 0.45), 1.2, [3, 3]);
  });
  return (
    <Figure canvasRef={ref} props={props} h={410} hm={590}>
      {changed ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => setOn([...EVID_ON0])}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · temperature on the bars, and a strip of draws                    */
/* ------------------------------------------------------------------ */

export function TempFig() {
  const T = F.temp;
  const [s, setS] = useState(0);
  const [seed, setSeed] = useState(0);
  const Tv = 2 ** s;
  const { ref, props } = useProbFig((ctx, w, h) => {
    const wide = w >= 620, q = atTemp(Tv), q1 = atTemp(1);
    const r = mulberry(29 + seed), us = Array.from({ length: 60 }, () => r());
    const bx0 = wide ? 24 : 16, bx1 = wide ? w * 0.56 : w - 16, colW = (bx1 - bx0) / 6, colX = (i: number) => bx0 + colW * (i + 0.5);
    const top = wide ? 52 : 50, base = wide ? h - 70 : 214, ph = base - top;
    tag(ctx, `T = ${Tv.toFixed(2)}`, bx0, 20, AMBER, wide ? 18 : 16, "left", 800);
    tag(ctx, T.ghost, bx1, 20, MUTED, 11.5, "right", 600);
    q.forEach((v, i) => {
      const x = colX(i), bw = Math.min(48, colW * 0.6), bh = ph * v, gy = base - ph * q1[i];
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x - bw / 2, top, bw, ph);
      ctx.fillStyle = PCOL[i]; ctx.fillRect(x - bw / 2, base - bh, bw, bh);
      seg(ctx, x - bw / 2 - 4, gy, x + bw / 2 + 4, gy, "rgba(31,36,48,0.55)", 2);
      tag(ctx, pc1(v), x, Math.min(base - bh, gy) - 11, INK, wide ? 12.5 : 11.5, "center", 700);
      tag(ctx, NAMES[i], x, base + 14, PTEXT[i], wide ? 12.5 : 11.5, "center", 700);
      text(ctx, fmt(Z_DARK[i] / Tv, 1), x, base + 31, MUTED, 11.5, "center", 500);
    });
    text(ctx, T.zt, bx0 - 2, base + 31, MUTED, 11, "left", 600);
    // 60 draws from the current shares; the same uniforms, so the strip recolours as T moves
    const picks = us.map((u) => pickBy(q, u)), legN = picks.filter((p) => p === 2).length;
    const sx0 = wide ? w * 0.56 + 36 : 16, sw = w - sx0 - 16, cols = wide ? 10 : 20, rows = 60 / cols;
    const cell = Math.min(wide ? 30 : 16, (sw - (cols - 1) * 3) / cols), sy0 = wide ? 70 : base + 76;
    tag(ctx, T.strip, sx0, sy0 - 22, INK, 12.5, "left", 700);
    picks.forEach((p, i) => {
      const cx = sx0 + (i % cols) * (cell + 3), cy = sy0 + Math.floor(i / cols) * (cell + 3);
      ctx.fillStyle = PCOL[p]; ctx.fillRect(cx, cy, cell, cell);
      ctx.strokeStyle = "rgba(20,24,33,0.2)"; ctx.lineWidth = 1; ctx.strokeRect(cx + 0.5, cy + 0.5, cell - 1, cell - 1);
    });
    const ly = sy0 + rows * (cell + 3) + 16;
    tag(ctx, `${NAMES[2]} ${legN} / 60`, sx0, ly, PTEXT[2], 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={384}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.T} <b>{Tv.toFixed(2)}</b></span>
        <input type="range" min={-2} max={2} step={0.05} value={s} onChange={(e) => setS(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg">
        <button type="button" className={s === 0 ? "on" : ""} onClick={() => setS(0)}>{T.back}</button>
        <button type="button" onClick={() => setSeed(seed + 1)}>{T.resample}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · keep only the dark cells and recount                             */
/* ------------------------------------------------------------------ */

const R_LO = 0.1, R_HI = 1.0;

export function DarkFig() {
  const T = F.dark;
  const th = useRef(0.55);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const wide = w >= 620, TH = th.current, gd = givenDark(TH);
    const S = wide ? Math.min(h - 32, w * 0.37) : Math.min(w - 32, 214);
    const gx = wide ? 16 : (w - S) / 2, gy = wide ? (h - S) / 2 : 10;
    const dark = (i: number) => CELLS[i].x < TH;
    catCells(ctx, null, gx, gy, S, { tint: false, alpha: (i) => (dark(i) ? 1 : 0.42), edge: (i) => (dark(i) ? BLUE : null) });
    const [tx, ty] = cellAt(gx, gy, S, TRACK.r, TRACK.c);
    ring(ctx, tx, ty, S / 16 * 0.85, F.track, "left");
    // the brightness ruler with every cell as a tick and the threshold handle
    const x0 = wide ? gx + S + 40 : 20, x1 = w - 20, ry = wide ? 54 : gy + S + 40;
    const X = (v: number) => x0 + ((v - R_LO) / (R_HI - R_LO)) * (x1 - x0), U = (px: number) => R_LO + ((px - x0) / (x1 - x0)) * (R_HI - R_LO);
    for (let i = 0; i < 40; i++) { const v0 = R_LO + (i / 40) * (R_HI - R_LO); ctx.fillStyle = gray(v0); ctx.fillRect(X(v0), ry, (x1 - x0) / 40 + 0.5, 10); }
    ctx.fillStyle = rgba(BLUE, 0.16); ctx.fillRect(x0, ry - 16, X(TH) - x0, 26);
    CELLS.forEach((k) => seg(ctx, X(k.x), ry - 12, X(k.x), ry - 2, k.x < TH ? rgba(BLUE, 0.55) : "rgba(31,36,48,0.22)", 1.2));
    text(ctx, T.dark0, x0, ry + 22, MUTED, 11.5, "left", 600);
    text(ctx, T.bright1, x1, ry + 22, MUTED, 11.5, "right", 600);
    const hx = X(TH);
    seg(ctx, hx, ry - 20, hx, ry + 12, BLUE, 2.4);
    grip(ctx, hx, ry + 5, BLUE, t, f.fresh && !f.reduce);
    tag(ctx, `${T.th} ${TH.toFixed(2)}`, hx, ry - 30, BLUE, 12.5, hx > x1 - 70 ? "right" : hx < x0 + 70 ? "left" : "center", 700);
    if (f.fresh) tag(ctx, T.hint, hx + 18, ry + 26, BLUE, 12, "left", 700);
    f.add({ id: "th", x: hx, y: ry + 5, r: 24, move: (px) => { th.current = clamp(Math.round(U(px) * 100) / 100, 0.2, 0.9); } });
    // recounted shares
    const top = ry + (wide ? 50 : 44);
    tag(ctx, `${T.count} ${gd.n}${T.cells}`, x0, top, INK, wide ? 15 : 13.5, "left", 800);
    if (wide) tag(ctx, T.ghost, x1, top, MUTED, 11.5, "right", 600);
    const rowY = top + 14, rowH = wide ? (h - rowY - 12) / 6 : 30;
    partRows(ctx, x0 - (wide ? 0 : 4), rowY, x1 - x0 + (wide ? 0 : 8), rowH, gd.shares, {
      names: NAMES, max: 1, nameW: wide ? 96 : 84, rightW: wide ? 112 : 92, ghost: SHARE_ALL,
      right: (i) => `${gd.counts[i]}/${gd.n} · ${pc1(gd.shares[i])}`, size: wide ? 13 : 12,
    });
  });
  return <Figure canvasRef={ref} props={props} h={400} hm={530} />;
}

/* ------------------------------------------------------------------ */
/* 03 · the cells fly into piles; three questions, three denominators    */
/* ------------------------------------------------------------------ */

type Mode = 0 | 1 | 2;
const RANK: number[] = (() => { const r = Array(CELLS.length).fill(0); PARTS.forEach((p) => PILE_ORDER[p].forEach((ci, j) => { r[ci] = j; })); return r; })();

export function PileFig() {
  const T = F.pile;
  const [mode, setMode] = useState<Mode>(2);
  const [thi, setThi] = useState(TH_STEPS.indexOf(0.55));
  const [choice, setChoice] = useState<boolean | null>(null);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.35);
  const gathered = choice ?? inView;
  const st = useRef({ p: 0, last: 0 });
  const TH = TH_STEPS[thi];
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t);
    S0.p = f.reduce ? (gathered ? 1 : 0) : clamp(S0.p + (gathered ? 1 : -1) * dt * 0.7, 0, 1);
    const wide = w >= 620, R = wide ? 8 : 16, gap = wide ? 22 : 9;
    const cols = PARTS.map((p) => Math.ceil(PART_COUNT[p] / R)), nCols = cols.reduce((a, b) => a + b, 0);
    const s = Math.floor(Math.min(wide ? 20 : 14, (w - 24 - 5 * gap) / nCols)), pilesW = nCols * s + 5 * gap;
    const pileTop = wide ? 22 : 14, base = pileTop + R * s, S = R * s, picX = (w - S) / 2;
    const starts: number[] = [];
    PARTS.reduce((x, _, i) => { starts.push(x); return x + cols[i] * s + gap; }, (w - pilesW) / 2);
    const c = cond("ear", TH);
    const isDark = (i: number) => CELLS[i].x < TH;
    const inDen = (i: number) => (mode === 0 ? true : mode === 1 ? CELLS[i].part === "ear" : isDark(i));
    const isNum = (i: number) => CELLS[i].part === "ear" && isDark(i);
    let trackXY = [0, 0], trackS = s;
    CELLS.forEach((k, i) => {
      const pi = PARTS.indexOf(k.part), j = RANK[i];
      const delay = (pi / 5) * 0.35 + (j / Math.max(1, PART_COUNT[k.part])) * 0.15;
      const a = ease(clamp((S0.p - delay) / 0.5, 0, 1));
      const xP = picX + k.c * (S / 16), yP = pileTop + k.r * (S / 16), sP = S / 16;
      const xQ = starts[pi] + Math.floor(j / R) * s, yQ = base - ((j % R) + 1) * s;
      const x = lerp(xP, xQ, a), y = lerp(yP, yQ, a), sz = lerp(sP, s, a);
      ctx.fillStyle = gray(k.x); ctx.fillRect(x, y, sz - 1, sz - 1);
      const den = inDen(i);
      if (!den) { ctx.fillStyle = "rgba(250,250,252,0.78)"; ctx.fillRect(x, y, sz - 1, sz - 1); }
      if (isNum(i)) { ctx.fillStyle = rgba(AMBER, den ? 0.62 : 0.25); ctx.fillRect(x, y, sz - 1, sz - 1); }
      if (isDark(i)) { ctx.strokeStyle = rgba(BLUE, den ? 1 : 0.3); ctx.lineWidth = 1.6; ctx.strokeRect(x + 1.3, y + 1.3, sz - 3.6, sz - 3.6); }
      if (i === TRACK_INDEX) { trackXY = [x + sz / 2 - 0.5, y + sz / 2 - 0.5]; trackS = sz; }
    });
    ring(ctx, trackXY[0], trackXY[1], trackS * 0.85, S0.p > 0.5 ? null : F.track, "left");
    if (S0.p > 0.5) tag(ctx, F.track, trackXY[0], base - Math.min(R, PART_COUNT.ear) * s - 12, AMBER, 12, "center", 700);
    // pile names, faded in as the cells land
    const la = clamp((S0.p - 0.6) / 0.4, 0, 1);
    if (la > 0) {
      ctx.save(); ctx.globalAlpha = la;
      const ny = base + 14, cy1 = base + (wide ? 31 : 44), cy2 = cy1 + 16;
      PARTS.forEach((p, i) => {
        const cx = starts[i] + (cols[i] * s) / 2;
        tag(ctx, NAMES[i], cx, ny + (wide ? 0 : (i % 2) * 14), PTEXT[i], wide ? 13 : 12, "center", 700);
        tag(ctx, `${PART_COUNT[p]}`, cx, cy1, MUTED, 11.5, "center", 700);
        tag(ctx, `${CELLS.filter((k) => k.part === p && k.x < TH).length}`, cx, cy2, BLUE, 11.5, "center", 800);
      });
      if (wide) {
        tag(ctx, T.cells, starts[0] - 8, cy1, MUTED, 11.5, "right", 600);
        tag(ctx, T.dark, starts[0] - 8, cy2, BLUE, 11.5, "right", 700);
      } else {
        tag(ctx, T.cells, 16, cy2 + 20, MUTED, 11.5, "left", 600);
        tag(ctx, T.dark, 16 + 46, cy2 + 20, BLUE, 11.5, "left", 700);
      }
      ctx.restore();
    }
    // the three questions; the one in use is large
    const nums = [[c.both, 256, c.pJoint], [c.both, c.nPart, c.pDarkGivenPart], [c.both, c.nDark, c.pPartGivenDark]] as const;
    const fy = base + (wide ? 74 : 104), fh = wide ? 30 : 27;
    nums.forEach(([n, d, v], m) => {
      const y = fy + m * fh, on = m === mode, size = on ? (wide ? 16 : 14) : (wide ? 13 : 12), wt = on ? 800 : 600;
      const head = `${T.modes[m]} = `, sn = `${n}`, tail = ` ÷ ${d} = ${pc1(v)}`;
      const wHead = textWidth(ctx, head, size, wt), wN = textWidth(ctx, sn, size, 800), total = wHead + wN + textWidth(ctx, tail, size, wt);
      const left = wide ? (w - total) / 2 : 16;
      tag(ctx, head, left, y, on ? INK : MUTED, size, "left", wt);
      tag(ctx, sn, left + wHead, y, on ? AMBER : MUTED, size, "left", 800);
      tag(ctx, tail, left + wHead + wN, y, on ? INK : MUTED, size, "left", wt);
      f.add({ id: `m${m}`, x: w / 2, y, w: w - 20, hh: fh, tap: () => setMode(m as Mode) });
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={430} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.ask}>
        {T.modes.map((m, i) => <button key={m} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i as Mode)}>{m}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.th} <b>{TH.toFixed(2)}</b></span>
        <input type="range" min={0} max={TH_STEPS.length - 1} step={1} value={thi} onChange={(e) => setThi(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => setChoice(!gathered)}>{gathered ? T.back : T.gather}</button>
      </div>
    </Figure>
  );
}
