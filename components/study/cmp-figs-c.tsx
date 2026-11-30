"use client";

/** Compression 07-09 as essays: six weights snapping to a grid, one outlier stretching everyone's grid,
 *  the straight-through estimator, QAT choosing a different combination, and K-Means levels. */

import { useRef, useState } from "react";
import { COL, INK, MUTED, clamp, disc, grip, rgba, seg, tag, text, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { ROLE, bar, mn, pc1 } from "./cmp-figkit";
import {
  NORMAL_SET, PROBS_A, QAT_SCALE, QAT_STEPS, W_LAST, levelsFor, maxAbs, mseOn, otherRowsError, quantize, quantizeTable, setLoss, snapTo,
  tableProbs, trainQat, withOutlier,
} from "./cmp-math";
import { cmpFig } from "./cmp-essay-copy";

const N = cmpFig.classes;
const ROW = W_LAST[0];

/** Grid ticks on a number line; a dense grid becomes a faint band of hairlines. */
function ticks(ctx: Ctx, X: (v: number) => number, levels: number[], y: number, color: string, lo: number, hi: number, used?: (i: number) => boolean) {
  const dense = levels.length > 40;
  levels.forEach((v, i) => {
    if (v < lo - 1e-9 || v > hi + 1e-9) return;
    const on = used ? used(i) : true;
    seg(ctx, X(v), y - (dense ? 7 : 9), X(v), y + (dense ? 7 : 9), dense ? rgba(color, 0.35) : on ? color : rgba(color, 0.3), dense ? 0.8 : 1.6);
  });
}

/* ------------------------------------------------------------------ */
/* 07 · Six weights, one grid; fewer bits, wider spacing                 */
/* ------------------------------------------------------------------ */

export function SnapFig() {
  const T = cmpFig.snap;
  const [bits, setBits] = useState(8);
  const [zp, setZp] = useState(false);
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, q = quantize(ROW, bits, zp ? "zp" : "sym");
    const levels = zp ? Array.from({ length: q.levels }, (_, k) => q.scale * (k - q.zero)) : Array.from({ length: q.levels }, (_, k) => q.scale * (k - (q.levels - 1) / 2));
    const codesUsed = new Set(q.q), firstCode = zp ? 0 : -(q.levels - 1) / 2;
    const minUsed = Math.min(...q.q);
    const ax0 = wide ? 50 : 20, ax1 = w - (wide ? 50 : 20), ay = wide ? 128 : 130;
    const X = (v: number) => ax0 + ((v + 1) / 2) * (ax1 - ax0);
    tag(ctx, wide ? T.row : T.rowShort, ax0 - (wide ? 30 : 4), 22, INK, 13, "left", 800);
    seg(ctx, X(-1), ay, X(1), ay, "rgba(15,23,42,0.3)", 1.2);
    [-1, -0.5, 0, 0.5, 1].forEach((v) => text(ctx, mn(v, 1), X(v), ay + 26, MUTED, 11, "center", 500));
    // the grid: levels the codes can stand for; in the symmetric scheme the ones left of the smallest weight go unused
    ticks(ctx, X, levels, ay, ROLE.teacher, -1, 1, (i) => codesUsed.has(i + firstCode) || i + firstCode > minUsed || zp);
    const unused = zp ? 0 : minUsed - firstCode;
    if (unused > 0 && levels.length <= 40) {
      const xa = X(levels[0]), xb = X(levels[unused - 1]);
      ctx.save(); ctx.fillStyle = rgba(COL.neg, 0.08); ctx.fillRect(xa - 6, ay - 14, xb - xa + 12, 28); ctx.restore();
      tag(ctx, `${T.unused} ${unused}`, (xa + xb) / 2, ay + 44, COL.neg, 12, "center", 700);
    }
    if (zp) {
      const z0 = X(0);
      seg(ctx, z0, ay + 10, z0, ay + 34, rgba(ROLE.teacher, 0.7), 1.2);
      tag(ctx, `${T.zero} = ${q.zero}`, z0, ay + 44, ROLE.teacher, 12, "center", 800);
    }
    // the six weights above the line, and where each one lands
    const order = ROW.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
    ROW.forEach((v, i) => {
      const r = order.indexOf(i), fy = ay - 46 - (r % 2) * (wide ? 0 : 22), main = i === 0;
      seg(ctx, X(v), fy + 6, X(q.deq[i]), ay - 3, main ? INK : rgba(INK, 0.35), main ? 1.8 : 1.1);
      disc(ctx, X(q.deq[i]), ay, main ? 6 : 4.5, ROLE.teacher, "#ffffff", 1.4);
      disc(ctx, X(v), fy, main ? 7 : 5.5, ROLE.student, "#ffffff", 1.5);
      tag(ctx, mn(v, 2), X(v), fy - 15, main ? ROLE.student : rgba(ROLE.student, 0.75), main ? 13 : 11.5, "center", main ? 800 : 600);
    });
    // the number being followed: float, stored integer, restored value
    const rx = wide ? 50 : 16, ry = wide ? h - 62 : h - 110;
    const chain: [string, string, string][] = [[T.float, "0.42", ROLE.student], [T.code, String(q.q[0]), INK], [T.deq, q.deq[0].toFixed(4), ROLE.teacher]];
    let cx = rx;
    chain.forEach(([name, val, col], k) => {
      tag(ctx, name, cx, ry, MUTED, 12, "left", 600);
      tag(ctx, val, cx, ry + 24, col, wide ? 22 : 18, "left", 800);
      cx += wide ? 120 : 98;
      if (k < 2) tag(ctx, "›", cx - (wide ? 26 : 20), ry + 24, MUTED, 18, "center", 700);
    });
    // the largest error never passes half a grid step
    const ex = wide ? w * 0.6 : 16, ey = wide ? h - 62 : h - 46, ew = wide ? w - ex - 50 : w - 32, half = q.scale / 2, me = maxAbs(q.err), full = 0.45;
    tag(ctx, `${T.maxErr} ${me.toFixed(4)}`, ex, ey, COL.neg, 12.5, "left", 800);
    bar(ctx, ex, ey + 12, ew, 8, me / full, rgba(COL.neg, 0.75));
    seg(ctx, ex + (half / full) * ew, ey + 6, ex + (half / full) * ew, ey + 26, INK, 1.6);
    tag(ctx, `${T.half} ${half.toFixed(4)}`, ex + Math.min(ew, (half / full) * ew), ey + 36, MUTED, 11.5, (half / full) > 0.6 ? "right" : "left", 600);
    tag(ctx, `${T.scale} ${q.scale.toFixed(4)} · ${T.levels} ${q.levels}`, w - (wide ? 50 : 16), wide ? 22 : ay + 66, MUTED, 12, "right", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={290} hm={380}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.bits} <b>{bits}</b></span>
        <input type="range" min={2} max={8} step={1} value={bits} onChange={(e) => setBits(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.scheme}>
        <span>{T.scheme}</span>
        {T.schemes.map((s, i) => <button key={s} type="button" className={zp === (i === 1) ? "on" : ""} onClick={() => setZp(i === 1)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · One outlier stretches the grid of every row that shares its scale */
/* ------------------------------------------------------------------ */

const V_LO = 0.4, V_HI = 3.0;
const SWEEP = Array.from({ length: 53 }, (_, i) => V_LO + (i * (V_HI - V_LO)) / 52);
const ERRS: Record<string, number[]> = Object.fromEntries([4, 8].flatMap((b) => [false, true].map((pc) => [`${b}${pc}`, SWEEP.map((v) => otherRowsError(withOutlier(v), b, pc))])));
const E_MAX = 0.11;

export function OutlierFig() {
  const T = cmpFig.outlier;
  const [perCh, setPerCh] = useState(false);
  const [bits, setBits] = useState(4);
  const v = useRef(W_LAST[2][2]);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, W = withOutlier(v.current), tq = tableProbs(W, bits, perCh);
    const ax0 = wide ? 112 : 18, ax1 = wide ? w * 0.6 : w - 18;
    const X = (u: number) => ax0 + ((u + 0.6) / 3.7) * (ax1 - ax0);
    const ys = wide ? [62, 132, 202] : [60, 128, 196];
    N.forEach((name, r) => {
      const y = ys[r], row = tq.rows[r];
      if (wide) { tag(ctx, `${name} 행`, 16, y - 8, INK, 13, "left", 800); tag(ctx, `s ${row.scale.toFixed(3)}`, 16, y + 12, ROLE.teacher, 12, "left", 700); }
      else { tag(ctx, `${name} 행`, ax0, y - 34, INK, 12.5, "left", 800); tag(ctx, `s ${row.scale.toFixed(3)}`, ax0 + 64, y - 34, ROLE.teacher, 12, "left", 700); }
      seg(ctx, X(-0.6), y, X(3.1), y, "rgba(15,23,42,0.25)", 1);
      const qmax = 2 ** (bits - 1) - 1, levels = Array.from({ length: 2 * qmax + 1 }, (_, k) => (k - qmax) * row.scale);
      ticks(ctx, X, levels, y, ROLE.teacher, -0.6, 3.1);
      W[r].forEach((wv, j) => {
        const d = row.deq[j], e = Math.abs(d - wv), out = r === 2 && j === 2;
        seg(ctx, X(wv), y - 14, X(d), y, rgba(COL.neg, 0.25 + 0.7 * Math.min(1, e / 0.15)), 1.6);
        disc(ctx, X(d), y, 3.6, ROLE.teacher, null);
        disc(ctx, X(wv), y - 14, out ? 6.5 : 3.8, out ? COL.neg : ROLE.student, "#ffffff", 1.1);
      });
    });
    // the outlier can be dragged
    const ox = X(v.current), oy = ys[2] - 14;
    grip(ctx, ox, oy, COL.neg, t, F.fresh && !F.reduce);
    tag(ctx, `${T.outlier} ${v.current.toFixed(2)}`, ox, oy - 22, COL.neg, 12.5, ox > ax1 - 60 ? "right" : "center", 800);
    if (F.fresh) tag(ctx, T.drag, ox - 22, oy, rgba(COL.neg, 0.85), 12, "right", 600);
    F.add({ id: "out", x: ox, y: oy, move: (px) => { v.current = Math.round(clamp(-0.6 + ((px - ax0) / (ax1 - ax0)) * 3.7, V_LO, V_HI) * 100) / 100; if (!moved) setMoved(true); } });
    text(ctx, "0", X(0), ys[2] + 22, MUTED, 10.5, "center", 500);
    [1, 2, 3].forEach((u) => text(ctx, String(u), X(u), ys[2] + 22, MUTED, 10.5, "center", 500));
    // the error of the two other rows across outlier values
    const cx = wide ? w * 0.66 : 46, cy = wide ? 44 : 262, cw = (wide ? w - 24 : w - 18) - cx, ch = wide ? 150 : 120;
    const CX = (u: number) => cx + ((u - V_LO) / (V_HI - V_LO)) * cw, CY = (e: number) => cy + ch - (e / E_MAX) * ch;
    tag(ctx, T.curve, cx - (wide ? 0 : 30), cy - 18, INK, 12.5, "left", 800);
    seg(ctx, cx, cy, cx, cy + ch, "rgba(15,23,42,0.25)", 1); seg(ctx, cx, cy + ch, cx + cw, cy + ch, "rgba(15,23,42,0.25)", 1);
    [0, 0.05, 0.1].forEach((e) => text(ctx, e.toFixed(2), cx - 5, CY(e), MUTED, 10.5, "right", 500));
    [1, 2, 3].forEach((u) => text(ctx, String(u), CX(u), cy + ch + 13, MUTED, 10.5, "center", 500));
    [false, true].forEach((pc) => {
      const arr = ERRS[`${bits}${pc}`], on = pc === perCh;
      ctx.save(); ctx.strokeStyle = on ? (pc ? COL.win : COL.neg) : rgba(pc ? COL.win : COL.neg, 0.3); ctx.lineWidth = on ? 2.4 : 1.4; ctx.beginPath();
      arr.forEach((e, i) => { if (i === 0) ctx.moveTo(CX(SWEEP[i]), CY(e)); else ctx.lineTo(CX(SWEEP[i]), CY(e)); });
      ctx.stroke(); ctx.restore();
      const li = 16;
      tag(ctx, T.units[pc ? 1 : 0], CX(SWEEP[li]), CY(arr[li]) + (pc ? 13 : -13), rgba(pc ? COL.win : COL.neg, on ? 1 : 0.55), 11, "center", 700);
    });
    const eNow = otherRowsError(W, bits, perCh);
    seg(ctx, CX(v.current), cy, CX(v.current), cy + ch, "rgba(15,23,42,0.3)", 1, [3, 3]);
    disc(ctx, CX(v.current), CY(eNow), 5, perCh ? COL.win : COL.neg, "#ffffff", 1.5);
    const late = CX(v.current) > cx + cw * 0.75;
    tag(ctx, eNow.toFixed(3), CX(v.current) + (late ? -8 : 8), CY(eNow) - 12, perCh ? COL.win : COL.neg, 12, late ? "right" : "left", 800);
    // photo A, through the float table and the quantized one
    const py = wide ? h - 92 : 452, pw = (wide ? w - 24 : w - 18) - ax0;
    tag(ctx, T.probs, wide ? 16 : ax0, py - 22, INK, 12.5, "left", 800);
    [[T.fromFloat, tq.floatProbs], [T.fromQuant, tq.probs]].forEach(([name, p], k) => {
      const yy = py + k * (wide ? 34 : 44), pr = p as number[];
      if (wide) tag(ctx, name as string, 16, yy + 8, MUTED, 12, "left", 600);
      else tag(ctx, name as string, ax0, yy - 4, MUTED, 11.5, "left", 600);
      const by = wide ? yy : yy + 6;
      let bx = ax0;
      pr.forEach((s, i) => {
        const sw = s * pw;
        ctx.save(); ctx.fillStyle = [rgba(ROLE.teacher, 0.85), rgba("#7c3aed", 0.75), "rgba(91,100,116,0.5)"][i]; ctx.fillRect(bx, by, Math.max(0, sw - 1.5), 18); ctx.restore();
        if (sw > 76) text(ctx, `${N[i]} ${pc1(s)}`, bx + sw / 2, by + 9.5, "#ffffff", 12, "center", 700);
        else if (sw > 44) text(ctx, pc1(s), bx + sw / 2, by + 9.5, "#ffffff", 11.5, "center", 700);
        bx += sw;
      });
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.unit}>
        <span>{T.unit}</span>
        {T.units.map((s, i) => <button key={s} type="button" className={perCh === (i === 1) ? "on" : ""} onClick={() => setPerCh(i === 1)}>{s}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.bits}>
        {[4, 8].map((b) => <button key={b} type="button" className={bits === b ? "on" : ""} onClick={() => setBits(b)}>{`${b}${T.bitUnit}`}</button>)}
        {moved ? <button type="button" onClick={() => { v.current = W_LAST[2][2]; setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09a · Rounding is a staircase; the backward pass pretends it is a line */
/* ------------------------------------------------------------------ */

const S = QAT_SCALE;

export function SteFig() {
  const T = cmpFig.ste;
  const wv = useRef(0.88);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, x0 = wide ? 56 : 42, x1 = wide ? w * 0.58 : w - 18, y0 = 26, y1 = wide ? h - 44 : h - 150;
    const lo = 0, hi = 1.45, X = (u: number) => x0 + ((u - lo) / (hi - lo)) * (x1 - x0), Y = (u: number) => y1 - ((u - lo) / (hi - lo)) * (y1 - y0);
    seg(ctx, x0, y1, x1, y1, "rgba(15,23,42,0.35)", 1.2); seg(ctx, x0, y0, x0, y1, "rgba(15,23,42,0.35)", 1.2);
    [0, 0.5, 1].forEach((u) => { text(ctx, mn(u, 1), X(u), y1 + 14, MUTED, 10.5, "center", 500); text(ctx, mn(u, 1), x0 - 6, Y(u), MUTED, 10.5, "right", 500); });
    tag(ctx, T.w, x1, y1 + 30, MUTED, 12, "right", 600);
    tag(ctx, T.what, x0 + 6, y0 - 8, MUTED, 12, "left", 600);
    // the boundaries between codes
    for (let k = 0; k <= 4; k++) { const b = (k + 0.5) * S; if (b < hi) seg(ctx, X(b), y0, X(b), y1, "rgba(15,23,42,0.07)", 1); }
    const bnd = 2.5 * S;
    seg(ctx, X(bnd), y0 + 14, X(bnd), y1, rgba(COL.neg, 0.5), 1.3, [4, 3]);
    tag(ctx, `${T.boundary} ${bnd.toFixed(3)}`, X(bnd) - 6, y0 + 10, COL.neg, 11.5, "right", 700);
    // STE's straight line and the real staircase
    seg(ctx, X(0), Y(0), X(hi), Y(hi), rgba(ROLE.student, 0.55), 1.6, [6, 4]);
    tag(ctx, T.ident, X(0.3), Y(0.3) - 16, ROLE.student, 12, "right", 700);
    ctx.save(); ctx.strokeStyle = ROLE.teacher; ctx.lineWidth = 2.6; ctx.beginPath();
    for (let k = 0; k <= 4; k++) {
      const a = Math.max(lo, (k - 0.5) * S), b = Math.min(hi, (k + 0.5) * S);
      ctx.moveTo(X(a), Y(k * S)); ctx.lineTo(X(b), Y(k * S));
    }
    ctx.stroke(); ctx.restore();
    tag(ctx, T.stair, X(1.25), Y(4 * S) - 16, ROLE.teacher, 12, "center", 700);
    // the point being dragged
    const u = wv.current, code = Math.round(u / S), d = code * S;
    seg(ctx, X(u), y1, X(u), Y(d), "rgba(15,23,42,0.3)", 1, [3, 3]);
    seg(ctx, X(u) - 26, Y(d), X(u) + 26, Y(d), COL.neg, 3, undefined, "round");
    const dy = 22 * ((y1 - y0) / (x1 - x0));
    seg(ctx, X(u) - 22, Y(d) + dy, X(u) + 22, Y(d) - dy, rgba(ROLE.student, 0.9), 2.4, undefined, "round");
    disc(ctx, X(u), Y(d), 6, ROLE.teacher, "#ffffff", 1.6);
    const gx = X(u), gy = y1;
    grip(ctx, gx, gy, ROLE.student, t, F.fresh && !F.reduce);
    if (F.fresh) tag(ctx, T.hint, gx + 18, gy - 18, rgba(ROLE.student, 0.9), 12, "left", 600);
    F.add({ id: "w", x: gx, y: gy, r: 24, move: (px) => { wv.current = Math.round(clamp(lo + ((px - x0) / (x1 - x0)) * (hi - lo), 0.02, 1.4) * 1000) / 1000; } });
    // readouts
    const rx = wide ? w * 0.62 : 16, ry = wide ? 44 : h - 104;
    tag(ctx, `w ${u.toFixed(3)}`, rx, ry, ROLE.student, 15, "left", 800);
    tag(ctx, `${T.code} ${code}`, rx + (wide ? 0 : 108), ry + (wide ? 28 : 0), INK, 15, "left", 800);
    tag(ctx, `ŵ ${d.toFixed(3)}`, rx + (wide ? 0 : 196), ry + (wide ? 56 : 0), ROLE.teacher, 15, "left", 800);
    const sy = ry + (wide ? 104 : 34);
    seg(ctx, rx, sy, rx + 22, sy, COL.neg, 3, undefined, "round");
    tag(ctx, `${T.trueSlope} 0`, rx + 30, sy, COL.neg, 12.5, "left", 700);
    seg(ctx, rx, sy + 26, rx + 22, sy + 18, ROLE.student, 2.4, undefined, "round");
    tag(ctx, `${T.steSlope} 1`, rx + 30, sy + 22, ROLE.student, 12.5, "left", 700);
    tag(ctx, T.note, rx, sy + (wide ? 62 : 50), MUTED, 11.5, "left", 600);
  });
  return <Figure canvasRef={ref} props={props} h={300} hm={430} />;
}

/* ------------------------------------------------------------------ */
/* 09b · QAT: the codes settle on a different combination                */
/* ------------------------------------------------------------------ */

const SNAPS = trainQat();
const PTQ_PC = setLoss(quantizeTable(W_LAST, 4, true).deq);
const L_MAX = 0.03;
const CELL = [0, 4];

export function QatTrainFig() {
  const T = cmpFig.qat;
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const A = useRef({ pos: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const dt = clamp(t - A.current.last, 0, 0.1);
    A.current.last = t;
    if (playing) {
      A.current.pos = Math.min(QAT_STEPS, A.current.pos + dt * (F.reduce ? 300 : 14));
      const s = Math.round(A.current.pos);
      if (s !== step) setStep(s);
      if (A.current.pos >= QAT_STEPS) setPlaying(false);
    } else A.current.pos = step;
    const wide = w >= 620, sn = SNAPS[step], s0 = SNAPS[0];
    // the stored integers, changed ones in amber
    const gx = 16 + (wide ? 64 : 58), gy = 44, c = wide ? 38 : 40;
    tag(ctx, T.codes, 16, 20, INK, 12.5, "left", 800);
    sn.codes.forEach((row, i) => {
      text(ctx, N[i], gx - 10, gy + i * c + c / 2, INK, 12.5, "right", 700);
      row.forEach((k, j) => {
        const ch = k !== s0.codes[i][j], focus = i === CELL[0] && j === CELL[1];
        ctx.save(); ctx.fillStyle = ch ? rgba(ROLE.teacher, 0.25) : "#ffffff"; ctx.fillRect(gx + j * c + 1, gy + i * c + 1, c - 2, c - 2);
        ctx.strokeStyle = focus ? INK : "rgba(15,23,42,0.18)"; ctx.lineWidth = focus ? 2 : 1; ctx.strokeRect(gx + j * c + 1.5, gy + i * c + 1.5, c - 3, c - 3); ctx.restore();
        text(ctx, mn(k, 0), gx + j * c + c / 2, gy + i * c + c / 2 + 0.5, ch ? ROLE.teacher : INK, 13, "center", 800);
      });
    });
    // the 0.88 cell on a zoomed line: its float copy moves; crossing the boundary flips the code
    const ly = gy + 3 * c + (wide ? 56 : 52), lx0 = 26, lx1 = wide ? w * 0.46 : w - 26, lo = 0.62, hi = 1.08;
    const LX = (u: number) => lx0 + ((u - lo) / (hi - lo)) * (lx1 - lx0);
    tag(ctx, T.cell, 16, ly - 34, INK, 12.5, "left", 800);
    seg(ctx, lx0, ly, lx1, ly, "rgba(15,23,42,0.3)", 1.2);
    [2, 3].forEach((k) => { seg(ctx, LX(k * S), ly - 10, LX(k * S), ly + 10, ROLE.teacher, 2); text(ctx, `${T.code} ${k} = ${(k * S).toFixed(3)}`, LX(k * S), ly + 22, ROLE.teacher, 11, "center", 700); });
    seg(ctx, LX(2.5 * S), ly - 16, LX(2.5 * S), ly + 8, rgba(COL.neg, 0.7), 1.4, [3, 3]);
    tag(ctx, `${T.boundary} ${(2.5 * S).toFixed(3)}`, LX(2.5 * S), ly + 22, COL.neg, 11, "center", 700);
    for (let s = 0; s < step; s++) disc(ctx, LX(SNAPS[s].master[0][4]), ly, 2.2, rgba(ROLE.student, 0.25), null);
    const mv = sn.master[0][4];
    disc(ctx, LX(mv), ly, 6, ROLE.student, "#ffffff", 1.5);
    tag(ctx, `float ${mv.toFixed(3)} · ${T.code} ${sn.codes[0][4]} · ŵ ${(sn.codes[0][4] * S).toFixed(3)}`, 16, ly + 44, INK, 12, "left", 700);
    // photo A's dog share: float, PTQ, now
    const by = ly + (wide ? 86 : 92), bx = 16 + 54, bw = (wide ? w * 0.46 : w - 60) - bx;
    tag(ctx, T.probs, 16, by - 20, INK, 12.5, "left", 800);
    [[T.float, PROBS_A[1], "rgba(91,100,116,0.6)"], [T.ptq, s0.probsA[1], rgba(COL.neg, 0.7)], [T.now, sn.probsA[1], rgba(ROLE.student, 0.85)]].forEach(([name, p, col], k) => {
      const yy = by + k * 26;
      text(ctx, name as string, 16, yy + 7, MUTED, 12, "left", 600);
      bar(ctx, bx, yy, bw, 14, (p as number) / 0.4, col as string);
      text(ctx, pc1(p as number), bx + ((p as number) / 0.4) * bw + 6, yy + 7, INK, 12, "left", 700);
    });
    // the loss over the steps
    const cx = wide ? w * 0.56 : 46, cy = wide ? 44 : by + 112, cw = (w - 22) - cx, chh = wide ? h - 96 : h - cy - 40;
    const CX = (s: number) => cx + (s / QAT_STEPS) * cw, CY = (v: number) => cy + chh - (v / L_MAX) * chh;
    tag(ctx, T.loss, wide ? cx : 16, cy - 20, INK, 12.5, "left", 800);
    seg(ctx, cx, cy, cx, cy + chh, "rgba(15,23,42,0.25)", 1); seg(ctx, cx, cy + chh, cx + cw, cy + chh, "rgba(15,23,42,0.25)", 1);
    [0, 0.01, 0.02, 0.03].forEach((v) => text(ctx, v.toFixed(2), cx - 5, CY(v), MUTED, 10.5, "right", 500));
    seg(ctx, cx, CY(PTQ_PC), cx + cw, CY(PTQ_PC), rgba(COL.win, 0.8), 1.4, [5, 4]);
    tag(ctx, `${T.perCh} ${PTQ_PC.toFixed(4)}`, cx + 8, CY(PTQ_PC) + 12, COL.win, 11.5, "left", 700);
    ctx.save(); ctx.strokeStyle = rgba(ROLE.student, 0.2); ctx.lineWidth = 1.4; ctx.beginPath();
    SNAPS.forEach((sn2, s) => { if (s === 0) ctx.moveTo(CX(s), CY(sn2.loss)); else ctx.lineTo(CX(s), CY(sn2.loss)); });
    ctx.stroke(); ctx.strokeStyle = ROLE.student; ctx.lineWidth = 2.4; ctx.beginPath();
    SNAPS.forEach((sn2, s) => { if (s > step) return; if (s === 0) ctx.moveTo(CX(s), CY(sn2.loss)); else ctx.lineTo(CX(s), CY(sn2.loss)); });
    ctx.stroke(); ctx.restore();
    seg(ctx, CX(step), cy, CX(step), cy + chh, "rgba(15,23,42,0.3)", 1, [3, 3]);
    disc(ctx, CX(step), CY(sn.loss), 5, ROLE.student, "#ffffff", 1.5);
    tag(ctx, sn.loss.toFixed(4), CX(step) + (step > 45 ? -8 : 8), CY(sn.loss) - 14, ROLE.student, 12.5, step > 45 ? "right" : "left", 800);
    text(ctx, `${T.step} ${step}${step === 0 ? ` · ${T.ptqStep}` : ""}`, cx + cw / 2, cy + chh + 16, MUTED, 11, "center", 600);
    F.add({ id: "scrub", x: cx + cw / 2, y: cy + chh / 2, w: cw + 20, hh: chh + 20, move: (px) => { setPlaying(false); setStep(Math.round(clamp((px - cx) / cw, 0, 1) * QAT_STEPS)); } });
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={720}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (step >= QAT_STEPS) { setStep(0); A.current.pos = 0; } setPlaying((p) => !p); }}>{playing ? T.pause : T.play}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.step} <b>{step}</b></span>
        <input type="range" min={0} max={QAT_STEPS} step={1} value={step} onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09c · Uniform levels against K-Means levels on a bell-shaped set      */
/* ------------------------------------------------------------------ */

const H_LO = -3, H_HI = 3, BIN = 0.25;
const HIST = Array.from({ length: (H_HI - H_LO) / BIN }, (_, i) => NORMAL_SET.filter((x) => x >= H_LO + i * BIN && x < H_LO + (i + 1) * BIN).length);

export function KmeansFig() {
  const T = cmpFig.kmeans;
  const [bits, setBits] = useState(2);
  const [km, setKm] = useState(false);
  const { ref, props } = useFig((ctx, w) => {
    const wide = w >= 620, lv = levelsFor(NORMAL_SET, bits, km ? "kmeans" : "uniform");
    const x0 = wide ? 30 : 16, x1 = wide ? w * 0.68 : w - 16, top = 40, base = wide ? 170 : 150, base2 = base + (wide ? 66 : 60);
    const X = (u: number) => x0 + ((u - H_LO) / (H_HI - H_LO)) * (x1 - x0), hmax = Math.max(...HIST);
    tag(ctx, T.hist, x0, 18, INK, 12.5, "left", 800);
    HIST.forEach((n, i) => {
      const a = X(H_LO + i * BIN), b = X(H_LO + (i + 1) * BIN), hh = (n / hmax) * (base - top);
      ctx.save(); ctx.fillStyle = rgba(ROLE.student, 0.35); ctx.fillRect(a + 0.5, base - hh, b - a - 1, hh); ctx.restore();
    });
    seg(ctx, x0, base, x1, base, "rgba(15,23,42,0.3)", 1);
    [-2, -1, 0, 1, 2].forEach((u) => text(ctx, mn(u, 0), X(u), base + 12, MUTED, 10.5, "center", 500));
    // the cells each level owns
    lv.slice(1).forEach((c, i) => { const m = (lv[i] + c) / 2; seg(ctx, X(m), top, X(m), base2, "rgba(15,23,42,0.14)", 1, [3, 3]); });
    // the levels, and how many numbers land on each one
    const counts = lv.map((c) => NORMAL_SET.filter((x) => snapTo(x, lv) === c).length), cmax = NORMAL_SET.length / 2;
    tag(ctx, T.after, x0, base + 30, MUTED, 11.5, "left", 600);
    lv.forEach((c, i) => {
      if (c < H_LO || c > H_HI) return;
      seg(ctx, X(c), top - 6, X(c), base, rgba(ROLE.teacher, 0.85), 2);
      const sh = (counts[i] / cmax) * (base2 - base - 22);
      seg(ctx, X(c), base2, X(c), base2 - sh, ROLE.teacher, 6, undefined, "butt");
      text(ctx, String(counts[i]), X(c), base2 + 11, ROLE.teacher, 10.5, "center", 700);
    });
    // readouts
    const rx = wide ? w * 0.72 : 16, ry = wide ? 48 : base2 + 40;
    tag(ctx, T.mse, rx, ry, MUTED, 12.5, "left", 700);
    tag(ctx, mseOn(NORMAL_SET, lv).toFixed(3), rx, ry + 26, km ? COL.win : COL.neg, wide ? 24 : 20, "left", 800);
    const other = mseOn(NORMAL_SET, levelsFor(NORMAL_SET, bits, km ? "uniform" : "kmeans"));
    tag(ctx, `${km ? T.grids[0] : T.grids[1]} ${other.toFixed(3)}`, rx + (wide ? 0 : 120), ry + (wide ? 58 : 26), MUTED, 12.5, "left", 600);
    tag(ctx, `${T.levels} ${lv.map((c) => mn(c, 2)).join(", ")}`, wide ? rx : 16, wide ? ry + 96 : ry + 56, ROLE.teacher, 11.5, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={270} hm={335}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.bits}>
        <span>{T.bits}</span>
        {[1, 2, 3].map((b) => <button key={b} type="button" className={bits === b ? "on" : ""} onClick={() => setBits(b)}>{String(b)}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.grid}>
        <span>{T.grid}</span>
        {T.grids.map((s, i) => <button key={s} type="button" className={km === (i === 1) ? "on" : ""} onClick={() => setKm(i === 1)}>{s}</button>)}
      </div>
    </Figure>
  );
}

