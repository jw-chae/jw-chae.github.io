"use client";

/** Probability 01-03 as an essay: drawing bowls from the hundred, narrowing what we draw from, logits into shares, evidence on a
 *  balance, temperature, recounting among the red bowls, and the three denominators over the same eight bowls. */

import { useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { INK, MUTED, chip, clamp, disc, ease, fmt, grip, lerp, pct, rgba, seg, tag, text, textWidth } from "./fig-kit";
import { Figure } from "./fig-frame";
import { probFig } from "./prob-essay-copy";
import {
  BOWLS, DRAWS_ALL, DRAW_MAX, EVID_ON0, EVID_W, LOGIT_MARKS, OURS, S_TABLE, SHARE_ALL, SHARE_SPICY, SIDE, TH_STEPS, Z_RED,
  atTemp, cond, givenRed, isRed, mulberry, pickBy, sig, softmax, tally,
} from "./prob-math";
import {
  AMBER, BLUE, CCOL, CHILI, CTEXT, KCOL, bowlIcon, fit, pc1, ring, shareRows, slotAt, soupColor, table, tick, toward, useProbFig,
} from "./prob-figkit";

const F = probFig;
const NAMES = F.kinds;
const OUR = BOWLS[OURS];

/* ------------------------------------------------------------------ */
/* 01 · draw bowls and count                                            */
/* ------------------------------------------------------------------ */

export function DrawFig() {
  const T = F.draw;
  const st = useRef({ n: 0, target: 0, last: 0 });
  const [playing, setPlaying] = useState(false);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t);
    if (playing) {
      S0.target = Math.min(DRAW_MAX, S0.target + dt * Math.max(5, S0.target * 0.75));
      if (S0.target >= DRAW_MAX) setPlaying(false);
    }
    S0.n = f.reduce ? S0.target : Math.min(S0.target, S0.n + Math.max(dt * 22, (S0.target - S0.n) * Math.min(1, dt * 5)));
    const k = Math.floor(S0.n + 1e-6), counts = tally(k), shares = counts.map((c) => (k ? c / k : 0));
    const wide = w >= 620;
    const S = wide ? Math.min(h - 50, w * 0.4) : Math.min(w - 32, 240);
    const gx = wide ? 16 : (w - S) / 2, gy = wide ? 16 : 12;
    table(ctx, gx, gy, S);
    tag(ctx, F.legend, gx, gy + S + 16, MUTED, 11.5, "left", 600);
    // the last few draws as amber dots, the newest ringed
    const c = S / SIDE;
    for (let j = Math.max(0, k - 14); j < k; j++) {
      const b = BOWLS[DRAWS_ALL[j]], age = k - 1 - j, [cx, cy] = slotAt(gx, gy, S, b.slot);
      disc(ctx, cx, cy, c * 0.16, rgba(AMBER, 1 - age / 15), "#ffffff", 1.2);
      if (age === 0) ring(ctx, cx, cy, c * 0.55, null);
    }
    if (k === 0 && f.fresh) tag(ctx, T.hint, gx + S / 2, gy + S / 2, AMBER, 13, "center", 700);
    // the counted shares chasing the true ones
    const x0 = wide ? gx + S + 36 : 16, rw = w - x0 - 16;
    const top = wide ? 30 : gy + S + 46;
    tag(ctx, T.n, x0, top, MUTED, 13, "left", 600);
    tag(ctx, `${k.toLocaleString("en-US")}${T.times}`, x0 + (wide ? 92 : 80), top, INK, wide ? 22 : 18, "left", 800);
    if (wide) {
      tag(ctx, T.counted, w - 16 - 160, top + 34, INK, 12, "left", 700);
      tag(ctx, T.truth, w - 16 - 56, top + 34, MUTED, 12, "left", 600);
    }
    const ry = wide ? top + 50 : top + 18, rowH = wide ? Math.min(64, (h - ry - 14) / 4) : 34;
    shareRows(ctx, x0, ry, rw, rowH, shares, {
      names: NAMES, colors: KCOL, max: 1, nameW: wide ? 110 : 98, rightW: wide ? 170 : 58, under: SHARE_ALL, ghost: SHARE_ALL,
      right: (i) => (k ? pc1(shares[i]) : "−"), size: wide ? 13 : 12.5,
    });
    if (wide) SHARE_ALL.forEach((v, i) => tag(ctx, pc1(v), w - 16 - 56, ry + i * rowH + rowH / 2, MUTED, 13, "left", 600));
  });
  const add = (d: number) => { const s = st.current; s.target = Math.min(DRAW_MAX, Math.floor(s.target) + d); };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={460}>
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
/* 01 · narrow the scope to the spicy bowls                             */
/* ------------------------------------------------------------------ */

export function ScopeFig() {
  const T = F.scope;
  const [spicy, setSpicy] = useState(false);
  const st = useRef({ p: 0, last: 0 });
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t);
    S0.p = f.reduce ? (spicy ? 1 : 0) : toward(S0.p, spicy ? 1 : 0, dt, 4);
    const p = ease(S0.p), shares = SHARE_ALL.map((v, i) => lerp(v, SHARE_SPICY[i], p));
    const wide = w >= 620;
    const S = wide ? Math.min(h - 32, w * 0.36) : Math.min(w - 32, 220);
    const gx = wide ? 16 : (w - S) / 2, gy = wide ? (h - S) / 2 : 12;
    table(ctx, gx, gy, S, { alpha: (i) => (BOWLS[i].spicy ? 1 : 1 - p) });
    const x0 = wide ? gx + S + 36 : 16, rw = w - x0 - 16, top = wide ? 30 : gy + S + 24;
    const den = Math.round(lerp(100, 10, p));
    tag(ctx, T.denom, x0, top, MUTED, 13, "left", 600);
    tag(ctx, `${den}${T.bowls}`, x0 + 44, top, INK, wide ? 22 : 18, "left", 800);
    const rx = wide ? x0 + 170 : 16, ry0 = wide ? top : top + 30;
    tag(ctx, T.ratio, rx, ry0, MUTED, 13, "left", 600);
    tag(ctx, fmt(shares[0] / shares[1]), rx + textWidth(ctx, T.ratio, 13, 600) + 12, ry0, AMBER, wide ? 22 : 18, "left", 800);
    const ry = ry0 + (wide ? 30 : 22), rowH = wide ? Math.min(64, (h - ry - 14) / 4) : 32;
    shareRows(ctx, x0, ry, rw, rowH, shares, {
      names: NAMES, colors: KCOL, max: 1, nameW: wide ? 110 : 98, rightW: wide ? 70 : 58, ghost: p > 0.02 ? SHARE_ALL : undefined,
      right: (i) => pc1(shares[i]), size: wide ? 13 : 12.5,
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={430}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.scope}>
        <span>{T.scope}</span>
        <button type="button" className={!spicy ? "on" : ""} onClick={() => setSpicy(false)}>{T.all}</button>
        <button type="button" className={spicy ? "on" : ""} onClick={() => setSpicy(true)}>{T.spicy}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · drag the logits: e^z, divide by the sum, and the S-curve table  */
/* ------------------------------------------------------------------ */

const Z_LO = -3, Z_HI = 6;
const e2 = (v: number) => fmt(v, v >= 100 ? 0 : v >= 10 ? 1 : 2);

export function LogitFig() {
  const T = F.logit;
  const z = useRef<number[]>([...Z_RED]);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const wide = w >= 620, Z = z.current, q = softmax(Z), e = Z.map((v) => Math.exp(v)), sum = e[0] + e[1];
    const px0 = wide ? 92 : 64, px1 = wide ? w * 0.43 : w - 64, colW = (px1 - px0) / 2, colX = (i: number) => px0 + colW * (i + 0.5);
    const yT = wide ? 34 : 34, yB = wide ? 178 : 168, Yz = (v: number) => yB - ((v - Z_LO) / (Z_HI - Z_LO)) * (yB - yT);
    // logit grid
    for (let v = Z_LO; v <= Z_HI; v++) {
      seg(ctx, px0, Yz(v), px1, Yz(v), v === 0 ? "rgba(15,23,42,0.35)" : "rgba(15,23,42,0.07)", 1);
      if (v % 2 === 0 || wide) text(ctx, fmt(v, 0), px0 - 8, Yz(v), MUTED, 11.5, "right", 500);
    }
    tag(ctx, T.head, 16, yT - 16, INK, 12.5, "left", 700);
    const mean = (Z[0] + Z[1]) / 2, my = Yz(mean);
    seg(ctx, px0, my, px1 + 10, my, rgba(AMBER, 0.55), 1.4, [5, 5]);
    Z.forEach((v, i) => {
      const x = colX(i), y = Yz(v);
      seg(ctx, x, Yz(0), x, y, CCOL[i], 5, undefined, "round");
      disc(ctx, x, y, 8, CCOL[i], "#ffffff", 2);
      if (i === 0) grip(ctx, x, y, AMBER, t, f.fresh && !f.reduce);
      f.add({ id: `z${i}`, x, y, r: 22, move: (_px, py) => {
        z.current[i] = clamp(Math.round((Z_LO + ((yB - py) / (yB - yT)) * (Z_HI - Z_LO)) * 20) / 20, Z_LO, Z_HI);
        if (!moved) setMoved(true);
      } });
    });
    if (f.fresh) tag(ctx, T.hint, colX(0) + 16, Yz(Z[0]) + 2, AMBER, 12, "left", 700);
    // the shift handle moves both together
    const sx = px1 + (wide ? 34 : 30);
    grip(ctx, sx, my, AMBER, t, false);
    tag(ctx, wide ? T.shift : T.shiftShort, sx, my + 24, AMBER, 11.5, "center", 700);
    f.add({ id: "shift", x: sx, y: my, r: 22, move: (_px, py) => {
      const want = Z_LO + ((yB - py) / (yB - yT)) * (Z_HI - Z_LO), cur = (z.current[0] + z.current[1]) / 2;
      let d = Math.round((want - cur) * 20) / 20;
      d = clamp(d, Z_LO - Math.min(...z.current), Z_HI - Math.max(...z.current));
      z.current = z.current.map((v) => v + d);
      if (!moved) setMoved(true);
    } });
    // the three steps: z, e^z, e^z ÷ sum
    const r1 = yB + 20, r2 = r1 + 20, r3 = r2 + 20;
    text(ctx, "z", px0 - 8, r1, INK, 12, "right", 700);
    text(ctx, T.exp, px0 - 8, r2, MUTED, 12, "right", 700);
    text(ctx, T.div, px0 - 8, r3, MUTED, 12, "right", 700);
    Z.forEach((v, i) => {
      const x = colX(i);
      text(ctx, fmt(v, 2), x, r1, INK, 12.5, "center", 700);
      text(ctx, e2(e[i]), x, r2, CTEXT[i], 12.5, "center", 700);
      text(ctx, `${e2(e[i])} ÷ ${e2(sum)}`, x, r3, MUTED, 11.5, "center", 600);
    });
    // the shares as bars
    const pTop = r3 + 22, pBase = wide ? h - 66 : pTop + 120, ph = pBase - pTop;
    tag(ctx, T.prob, 16, pTop + 6, INK, 12.5, "left", 700);
    q.forEach((v, i) => {
      const x = colX(i), bw = Math.min(56, colW * 0.5), bh = ph * v;
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x - bw / 2, pTop, bw, ph);
      ctx.fillStyle = CCOL[i]; ctx.fillRect(x - bw / 2, pBase - bh, bw, bh);
      tag(ctx, pc1(v), x + bw / 2 + 6, pBase - bh, INK, wide ? 13 : 12, "left", 800);
      tag(ctx, F.classes[i], x, pBase + 14, CTEXT[i], 12.5, "center", 700);
    });
    // the two shares always make one whole
    const by = pBase + 38;
    let cx = px0;
    q.forEach((v, i) => { ctx.fillStyle = CCOL[i]; ctx.fillRect(cx, by - 6, Math.max(0, (px1 - px0) * v - 1), 12); cx += (px1 - px0) * v; });
    tag(ctx, T.cake, px1 + 8, by, MUTED, 11.5, "left", 600);

    // the S-curve: the spicy logit from 0 to 5 with the mild logit where it is now
    const tx0 = wide ? w * 0.5 : 16, tx1 = w - 16, ty0 = wide ? 30 : by + 46;
    tag(ctx, T.table, tx0, ty0, INK, 13, "left", 800);
    tag(ctx, `${T.tableNote} (${fmt(Z[1], 2)})`, tx0, ty0 + 20, MUTED, 11.5, "left", 600);
    const rows = S_TABLE.map((r) => ({ z: r.z, e: Math.exp(r.z), q: softmax([r.z, Z[1]])[0] }));
    const rowH = wide ? 25 : 22, tyR = ty0 + 48, cZ = tx0 + 8, cE = tx0 + (wide ? 58 : 50), cQ = tx0 + (wide ? 136 : 118);
    text(ctx, T.tZ, cZ, tyR, MUTED, 11.5, "left", 700);
    text(ctx, T.tE, cE, tyR, MUTED, 11.5, "left", 700);
    text(ctx, T.tQ, cQ, tyR, MUTED, 11.5, "left", 700);
    const nowRow = Math.abs(Z[0] - Math.round(Z[0])) < 0.03 ? Math.round(Z[0]) : -1;
    rows.forEach((r, j) => {
      const y = tyR + (j + 1) * rowH, on = r.z === nowRow;
      if (on) { ctx.fillStyle = rgba(AMBER, 0.14); ctx.fillRect(tx0, y - rowH / 2, cQ + 64 - tx0, rowH); }
      text(ctx, `${r.z}`, cZ, y, on ? INK : MUTED, 12.5, "left", 700);
      text(ctx, e2(r.e), cE, y, on ? INK : MUTED, 12.5, "left", 600);
      text(ctx, pc1(r.q), cQ, y, on ? CTEXT[0] : INK, 12.5, "left", 800);
    });
    // the same six points on the curve
    const gx0 = wide ? cQ + 92 : tx0 + 200, gx1 = tx1 - 6, gy0 = tyR - 4, gy1 = tyR + 6 * rowH + 6;
    const GX = (v: number) => gx0 + ((v + 1) / 7) * (gx1 - gx0), GY = (p: number) => gy1 - p * (gy1 - gy0);
    [0, 0.5, 1].forEach((p) => {
      seg(ctx, gx0, GY(p), gx1, GY(p), p === 0.5 ? "rgba(15,23,42,0.08)" : "rgba(15,23,42,0.3)", 1, p === 0.5 ? undefined : [4, 4]);
      text(ctx, `${p * 100}%`, gx0 - 4, GY(p), MUTED, 11, "right", 600);
    });
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const v = -1 + (i / 120) * 7, x = GX(v), y = GY(softmax([v, Z[1]])[0]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.strokeStyle = rgba(CCOL[0], 0.7); ctx.lineWidth = 2.2; ctx.stroke();
    rows.forEach((r) => disc(ctx, GX(r.z), GY(r.q), 3.2, "#ffffff", CCOL[0], 1.4));
    [0, 5].forEach((v) => text(ctx, `${v}`, GX(v), gy1 + 12, MUTED, 11, "center", 600));
    if (Z[0] >= -1 && Z[0] <= 6) disc(ctx, GX(Z[0]), GY(q[0]), 6, AMBER, "#ffffff", 2);
    // readouts
    const ry = gy1 + (wide ? 50 : 36), ratio = Math.exp(Z[0] - Z[1]);
    tag(ctx, `${T.ratio} = e^(${fmt(Z[0] - Z[1], 2)})`, tx0, ry, MUTED, 12.5, "left", 600);
    tag(ctx, fmt(ratio), tx0, ry + (wide ? 28 : 22), AMBER, wide ? 24 : 18, "left", 800);
    tag(ctx, T.sum, tx0 + (wide ? 220 : 180), ry, MUTED, 12.5, "left", 600);
    tag(ctx, fmt(sum), tx0 + (wide ? 220 : 180), ry + (wide ? 28 : 22), INK, wide ? 22 : 18, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={760}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { z.current = [...Z_RED]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · evidence on a balance: each clue is a weight on one pan          */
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
    S0.s = f.reduce ? target : toward(S0.s, target, dt, 6);
    const s = S0.s, p = sig(s), odds = Math.exp(s);
    const wide = w >= 620;
    // the clue chips
    const cw = wide ? 214 : (w - 40) / 2, chh = wide ? 34 : 34, gapY = wide ? 10 : 8;
    const chipXY = (i: number) => (wide ? [16 + cw / 2, 52 + i * (chh + gapY)] : [16 + (i % 2) * (cw + 8) + cw / 2, 16 + Math.floor(i / 2) * (chh + gapY) + chh / 2]);
    if (wide) tag(ctx, T.head, 16, 22, INK, 13, "left", 700);
    EVID_W.forEach((wt, i) => {
      const [x, y] = chipXY(i), col = wt > 0 ? CCOL[0] : CTEXT[1], active = on[i];
      chip(ctx, x, y, cw, chh, "", { fill: active ? rgba(col, 0.13) : "#ffffff", stroke: active ? col : "rgba(15,23,42,0.22)", lw: active ? 1.8 : 1.2, dash: active ? undefined : [4, 3] });
      text(ctx, fit(ctx, T.chips[i], T.chipsShort[i], cw - 52, wide ? 12.5 : 11.5, 700), x - cw / 2 + 10, y, active ? INK : MUTED, wide ? 12.5 : 11.5, "left", 700);
      text(ctx, signed(wt), x + cw / 2 - 10, y, active ? col : MUTED, wide ? 13.5 : 12.5, "right", 800);
      f.add({ id: `e${i}`, x, y, w: cw, hh: chh, tap: () => setOn((o) => o.map((v, j) => (j === i ? !v : v))) });
    });
    const [hx, hy] = chipXY(wide ? 5 : 4);
    if (f.fresh) tag(ctx, T.hint, wide ? hx - cw / 2 : 16, hy + chh / 2 + (wide ? 16 : 13), CCOL[0], 12, "left", 700);

    // the balance: the beam tips by the logit difference
    const mx0 = wide ? 16 + cw + 40 : 16, mx1 = wide ? w - 190 : w - 16;
    const bcx = (mx0 + mx1) / 2, bcy = wide ? 92 : 3 * (chh + gapY) + 86, arm = Math.min(wide ? 160 : 118, (mx1 - mx0) / 2 - 56);
    const th = (clamp(s, -7, 7) * 3.2 * Math.PI) / 180;
    const L = [bcx - arm * Math.cos(th), bcy + arm * Math.sin(th)], R = [bcx + arm * Math.cos(th), bcy - arm * Math.sin(th)];
    ctx.fillStyle = "#3b4150";
    ctx.beginPath(); ctx.moveTo(bcx, bcy + 3); ctx.lineTo(bcx - 16, bcy + 52); ctx.lineTo(bcx + 16, bcy + 52); ctx.closePath(); ctx.fill();
    seg(ctx, bcx - 38, bcy + 52.5, bcx + 38, bcy + 52.5, "rgba(15,23,42,0.35)", 2);
    seg(ctx, L[0], L[1], R[0], R[1], "#3b4150", 5, undefined, "round");
    disc(ctx, bcx, bcy, 5, "#ffffff", "#3b4150", 2);
    const pan = (P: number[], side: 0 | 1) => {
      const drop = 46, pw = wide ? 112 : 86, py = P[1] + drop;
      seg(ctx, P[0], P[1], P[0] - pw / 2 + 6, py, "rgba(59,65,80,0.6)", 1.2);
      seg(ctx, P[0], P[1], P[0] + pw / 2 - 6, py, "rgba(59,65,80,0.6)", 1.2);
      ctx.fillStyle = "#3b4150";
      ctx.beginPath(); ctx.moveTo(P[0] - pw / 2, py); ctx.quadraticCurveTo(P[0], py + 14, P[0] + pw / 2, py); ctx.closePath(); ctx.fill();
      // the weights on this pan, stacked
      let yy = py - 1;
      EVID_W.forEach((wt, i) => {
        if (!on[i] || (wt > 0 ? 0 : 1) !== side) return;
        const bw = 16 + Math.abs(wt) * (wide ? 15 : 11), bh = 15;
        ctx.fillStyle = side === 0 ? rgba(CCOL[0], 0.85) : rgba(CTEXT[1], 0.8);
        ctx.fillRect(P[0] - bw / 2, yy - bh, bw, bh);
        text(ctx, `${Math.abs(wt)}`, P[0], yy - bh / 2, "#ffffff", 11, "center", 800);
        yy -= bh + 1.5;
      });
      tag(ctx, T.pans[side], P[0], py + 22, CTEXT[side], 12.5, "center", 800);
    };
    pan(L, 0);
    pan(R, 1);
    tag(ctx, `${T.tilt} ${fmt(s, 1)}`, bcx, bcy + 70, INK, 13, "center", 800);

    // readouts
    const dig = (v: number) => (v >= 100 ? 0 : v >= 10 ? 1 : 2);
    const oddsTxt = odds >= 1 ? `${fmt(odds, dig(odds))} : 1` : `1 : ${fmt(1 / odds, dig(1 / odds))}`;
    if (wide) {
      const rx = w - 172;
      tag(ctx, T.prob, rx, 40, MUTED, 13, "left", 600);
      tag(ctx, pc1(p), rx, 70, AMBER, 26, "left", 800);
      tag(ctx, T.odds, rx, 112, MUTED, 13, "left", 600);
      tag(ctx, oddsTxt, rx, 140, INK, 20, "left", 800);
    } else {
      const ry = bcy + 100;
      tag(ctx, `${T.probShort} ${pc1(p)}`, 16, ry, AMBER, 14, "left", 800);
      tag(ctx, `${T.odds} ${oddsTxt}`, w - 16, ry, MUTED, 12.5, "right", 700);
    }

    // the curve: logit difference to probability
    const px0 = wide ? mx0 + 40 : 46, px1 = wide ? w - 30 : w - 16;
    const top = wide ? 236 : bcy + 132, yB = h - (wide ? 44 : 40);
    const X = (v: number) => px0 + ((v - E_LO) / (E_HI - E_LO)) * (px1 - px0), Y = (v: number) => yB - v * (yB - top);
    [0, 0.5, 1].forEach((v) => {
      seg(ctx, px0, Y(v), px1, Y(v), v === 0.5 ? "rgba(15,23,42,0.08)" : "rgba(15,23,42,0.35)", 1, v === 0.5 ? undefined : [5, 4]);
      text(ctx, `${v * 100}%`, px0 - 6, Y(v), MUTED, 11.5, "right", 600);
    });
    tag(ctx, T.cap, px0 + 6, Y(1) - 11, MUTED, 11.5, "left", 600);
    tag(ctx, T.floor, px1, Y(0) - 11, MUTED, 11.5, "right", 600);
    seg(ctx, X(0), top - 6, X(0), yB, "rgba(15,23,42,0.18)", 1);
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) { const v = E_LO + (i / 140) * (E_HI - E_LO), x = X(v), y = Y(sig(v)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.strokeStyle = rgba(AMBER, 0.6); ctx.lineWidth = 2.4; ctx.stroke();
    LOGIT_MARKS.forEach((v) => {
      const x = X(v), y = Y(sig(v));
      disc(ctx, x, y, 3.2, "#ffffff", rgba(AMBER, 0.8), 1.4);
      if (Math.abs(s - v) > 0.45) text(ctx, pct(sig(v)), x + (v < 0 ? 6 : -6), y + (v < 0 ? -10 : -11), MUTED, 11, v < 0 ? "left" : "right", 600);
    });
    const cx = X(s), cy = Y(p);
    seg(ctx, cx, cy, cx, yB, rgba(AMBER, 0.7), 1.4, [4, 3]);
    seg(ctx, px0, cy, cx, cy, rgba(AMBER, 0.7), 1.4, [4, 3]);
    disc(ctx, cx, cy, 7, AMBER, "#ffffff", 2);
    for (let v = E_LO; v <= E_HI; v += 2) text(ctx, fmt(v, 0), X(v), yB + 14, MUTED, 11.5, "center", 500);
    tag(ctx, T.axis, px1, yB + 30, MUTED, 11.5, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={470} hm={690}>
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
    const bx0 = wide ? 40 : 24, bx1 = wide ? w * 0.46 : w - 16, colW = (bx1 - bx0) / 2, colX = (i: number) => bx0 + colW * (i + 0.5);
    const top = wide ? 52 : 50, base = wide ? h - 70 : 214, ph = base - top;
    tag(ctx, `T = ${Tv.toFixed(2)}`, 16, 20, AMBER, wide ? 18 : 16, "left", 800);
    tag(ctx, T.ghost, bx1, 20, MUTED, 11.5, "right", 600);
    q.forEach((v, i) => {
      const x = colX(i), bw = Math.min(64, colW * 0.5), bh = ph * v, gy = base - ph * q1[i];
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x - bw / 2, top, bw, ph);
      ctx.fillStyle = CCOL[i]; ctx.fillRect(x - bw / 2, base - bh, bw, bh);
      seg(ctx, x - bw / 2 - 4, gy, x + bw / 2 + 4, gy, "rgba(31,36,48,0.55)", 2);
      tag(ctx, pc1(v), x, Math.min(base - bh, gy) - 11, INK, wide ? 13 : 12, "center", 700);
      tag(ctx, F.classes[i], x, base + 14, CTEXT[i], 12.5, "center", 700);
      text(ctx, fmt(Z_RED[i] / Tv, 2), x, base + 32, MUTED, 11.5, "center", 500);
    });
    text(ctx, T.zt, 16, base + 32, MUTED, 11, "left", 600);
    // 60 draws from the current shares; the same uniforms, so the strip recolours as T moves
    const picks = us.map((u) => pickBy(q, u)), spicyN = picks.filter((p) => p === 0).length;
    const sx0 = wide ? w * 0.46 + 40 : 16, sw = w - sx0 - 16, cols = wide ? 10 : 20, rows = 60 / cols;
    const cell = Math.min(wide ? 30 : 16, (sw - (cols - 1) * 3) / cols), sy0 = wide ? 70 : base + 76;
    tag(ctx, T.strip, sx0, sy0 - 22, INK, 12.5, "left", 700);
    picks.forEach((p, i) => {
      const cx = sx0 + (i % cols) * (cell + 3), cy = sy0 + Math.floor(i / cols) * (cell + 3);
      ctx.fillStyle = CCOL[p]; ctx.fillRect(cx, cy, cell, cell);
      ctx.strokeStyle = "rgba(20,24,33,0.2)"; ctx.lineWidth = 1; ctx.strokeRect(cx + 0.5, cy + 0.5, cell - 1, cell - 1);
    });
    const ly = sy0 + rows * (cell + 3) + 16;
    tag(ctx, `${F.classes[0]} ${spicyN} / 60`, sx0, ly, CTEXT[0], 13, "left", 800);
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
/* 03 · keep only the red bowls and recount                              */
/* ------------------------------------------------------------------ */

export function RedFig() {
  const T = F.red;
  const th = useRef(0.5);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const wide = w >= 620, TH = th.current, gr = givenRed(TH);
    const S = wide ? Math.min(h - 32, w * 0.37) : Math.min(w - 32, 220);
    const gx = wide ? 16 : (w - S) / 2, gy = wide ? (h - S) / 2 : 10;
    const red = (i: number) => isRed(BOWLS[i], TH);
    table(ctx, gx, gy, S, { alpha: (i) => (red(i) ? 1 : 0.35), edge: (i) => (red(i) ? BLUE : null) });
    const [tx, ty] = slotAt(gx, gy, S, OUR.slot);
    ring(ctx, tx, ty, (S / SIDE) * 0.62, F.ours, OUR.slot % SIDE < 4 ? "right" : "left");
    // the redness ruler with every bowl as a tick and the threshold handle
    const x0 = wide ? gx + S + 40 : 20, x1 = w - 20, ry = wide ? 58 : gy + S + 44;
    const X = (v: number) => x0 + v * (x1 - x0), U = (px: number) => (px - x0) / (x1 - x0);
    for (let i = 0; i < 40; i++) { const v0 = i / 40; ctx.fillStyle = soupColor(v0 + 0.0125); ctx.fillRect(X(v0), ry, (x1 - x0) / 40 + 0.5, 10); }
    ctx.fillStyle = rgba(BLUE, 0.14); ctx.fillRect(X(TH), ry - 16, x1 - X(TH), 26);
    BOWLS.forEach((b) => {
      const bx = X(b.red), on = isRed(b, TH);
      seg(ctx, bx, ry - 12, bx, ry - 2, on ? rgba(BLUE, 0.6) : "rgba(31,36,48,0.22)", 1.2);
      if (b.spicy) disc(ctx, bx, ry - 15, 2.6, CHILI, "#ffffff", 0.8);
    });
    text(ctx, T.pale, x0, ry + 22, MUTED, 11.5, "left", 600);
    text(ctx, T.deep, x1, ry + 22, MUTED, 11.5, "right", 600);
    const hx = X(TH);
    seg(ctx, hx, ry - 22, hx, ry + 12, BLUE, 2.4);
    grip(ctx, hx, ry + 5, BLUE, t, f.fresh && !f.reduce);
    tag(ctx, `${T.th} ${TH.toFixed(2)}`, hx, ry - 32, BLUE, 12.5, hx > x1 - 70 ? "right" : hx < x0 + 70 ? "left" : "center", 700);
    if (f.fresh) tag(ctx, T.hint, hx + 18, ry + 28, BLUE, 12, "left", 700);
    f.add({ id: "th", x: hx, y: ry + 5, r: 24, move: (px) => { th.current = clamp(Math.round(U(px) * 100) / 100, 0.2, 0.95); } });
    // recounted shares among the red bowls
    const top = ry + (wide ? 56 : 46);
    tag(ctx, `${T.count} ${gr.n}${T.bowls}`, x0, top, INK, wide ? 15 : 13.5, "left", 800);
    if (wide) tag(ctx, T.ghost, x1, top, MUTED, 11.5, "right", 600);
    const rowY = top + 14, rowH = wide ? Math.min(64, (h - rowY - 12) / 2) : 34;
    shareRows(ctx, x0 - (wide ? 0 : 4), rowY, x1 - x0 + (wide ? 0 : 8), rowH, gr.shares, {
      names: F.classes, colors: CCOL, max: 1, nameW: wide ? 80 : 70, rightW: wide ? 112 : 96, ghost: [0.1, 0.9],
      right: (i) => `${gr.counts[i]}/${gr.n} · ${pc1(gr.shares[i])}`, size: wide ? 13 : 12,
    });
  });
  return <Figure canvasRef={ref} props={props} h={360} hm={430} />;
}

/* ------------------------------------------------------------------ */
/* 03 · the bowls fly into piles; three questions, three denominators   */
/* ------------------------------------------------------------------ */

type Mode = 0 | 1 | 2;
/** Inside each pile, the reddest bowl at the bottom. */
const RANK: number[] = (() => {
  const r = Array(BOWLS.length).fill(0);
  [true, false].forEach((sp) => BOWLS.filter((b) => b.spicy === sp).sort((a, b) => b.red - a.red || a.i - b.i).forEach((b, j) => { r[b.i] = j; }));
  return r;
})();

export function PileFig() {
  const T = F.pile;
  const [mode, setMode] = useState<Mode>(2);
  const [thi, setThi] = useState(TH_STEPS.indexOf(0.5));
  const [choice, setChoice] = useState<boolean | null>(null);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.35);
  const gathered = choice ?? inView;
  const st = useRef({ p: 0, last: 0 });
  const TH = TH_STEPS[thi];
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t);
    S0.p = f.reduce ? (gathered ? 1 : 0) : clamp(S0.p + (gathered ? 1 : -1) * dt * 0.7, 0, 1);
    const wide = w >= 620, R = 10, gap = wide ? 34 : 18;
    const cols = [1, 9], nCols = 10;
    const s = Math.floor(Math.min(wide ? 26 : 24, (w - 40 - gap) / nCols)), pilesW = nCols * s + gap;
    const pileTop = wide ? 18 : 14, base = pileTop + R * s, S = R * s, picX = (w - S) / 2;
    const left = Math.max((w - pilesW) / 2, wide ? 0 : 72), starts = [left, left + s + gap];
    const c = cond(TH);
    const red = (i: number) => isRed(BOWLS[i], TH);
    const inDen = (i: number) => (mode === 0 ? true : mode === 1 ? BOWLS[i].spicy : red(i));
    const isNum = (i: number) => BOWLS[i].spicy && red(i);
    let ourXY = [0, 0], ourS = s;
    BOWLS.forEach((b, i) => {
      const pi = b.spicy ? 0 : 1, j = RANK[i], n = pi === 0 ? 10 : 90;
      const delay = pi * 0.3 + (j / n) * 0.2;
      const a = ease(clamp((S0.p - delay) / 0.5, 0, 1));
      const [sx, sy] = slotAt(picX, pileTop, S, b.slot);
      const xQ = starts[pi] + Math.floor(j / R) * s + s / 2, yQ = base - ((j % R) + 0.5) * s;
      const x = lerp(sx, xQ, a), y = lerp(sy, yQ, a);
      const den = inDen(i);
      if (isNum(i)) { ctx.fillStyle = rgba(AMBER, den ? 0.5 : 0.2); ctx.fillRect(x - s / 2 + 1, y - s / 2 + 1, s - 2, s - 2); }
      ctx.save(); ctx.globalAlpha = den ? 1 : 0.22;
      bowlIcon(ctx, x, y, s * 0.38, b);
      ctx.restore();
      if (red(i)) { ctx.strokeStyle = rgba(BLUE, den ? 1 : 0.3); ctx.lineWidth = 1.6; ctx.strokeRect(x - s / 2 + 1.3, y - s / 2 + 1.3, s - 2.6, s - 2.6); }
      if (i === OURS) { ourXY = [x, y]; ourS = s; }
    });
    ring(ctx, ourXY[0], ourXY[1], ourS * 0.62, S0.p > 0.5 ? null : F.ours, "left");
    // pile names, faded in as the bowls land
    const la = clamp((S0.p - 0.6) / 0.4, 0, 1);
    if (la > 0) {
      ctx.save(); ctx.globalAlpha = la;
      const ny = base + 14, cy1 = base + 32, cy2 = cy1 + 16;
      [0, 1].forEach((k) => {
        const cx = starts[k] + (cols[k] * s) / 2, n = k === 0 ? 10 : 90, nr = k === 0 ? c.both : c.mildRed;
        tag(ctx, F.classes[k], cx, ny, CTEXT[k], 13, "center", 800);
        tag(ctx, `${n}`, cx, cy1, MUTED, 11.5, "center", 700);
        tag(ctx, `${nr}`, cx, cy2, BLUE, 11.5, "center", 800);
      });
      tag(ctx, T.bowls, starts[0] - 10, cy1, MUTED, 11.5, "right", 600);
      tag(ctx, T.red, starts[0] - 10, cy2, BLUE, 11.5, "right", 700);
      ctx.restore();
    }
    // the three questions; the one in use is large
    const nums = [[c.both, 100, c.pJoint], [c.both, c.nSpicy, c.pRedGivenSpicy], [c.both, c.nRed, c.pSpicyGivenRed]] as const;
    const fy = base + (wide ? 76 : 80), fh = wide ? 30 : 27;
    nums.forEach(([n, d, v], m) => {
      const y = fy + m * fh, sel = m === mode, size = sel ? (wide ? 16 : 14) : (wide ? 13 : 12), wt = sel ? 800 : 600;
      const head = `${T.modes[m]} = `, sn = `${n}`, tail = ` ÷ ${d} = ${pc1(v)}`;
      const wHead = textWidth(ctx, head, size, wt), wN = textWidth(ctx, sn, size, 800), total = wHead + wN + textWidth(ctx, tail, size, wt);
      const left = wide ? (w - total) / 2 : 16;
      tag(ctx, head, left, y, sel ? INK : MUTED, size, "left", wt);
      tag(ctx, sn, left + wHead, y, sel ? AMBER : MUTED, size, "left", 800);
      tag(ctx, tail, left + wHead + wN, y, sel ? INK : MUTED, size, "left", wt);
      f.add({ id: `m${m}`, x: w / 2, y, w: w - 20, hh: fh, tap: () => setMode(m as Mode) });
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={400} wrapRef={wrapRef}>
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
