"use client";

/** ResNet-50 essay figures for 01 (one layer), 02 (a deep stack, unrolled paths) and 03 (training three stacks). */

import { useMemo, useRef, useState } from "react";
import { COL, INK, MUTED, chip, clamp, disc, ease, fmt, grip, rgba, seg, span, tag, text, textWidth, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { rnFig } from "./resnet50-essay-copy";
import { X0, depthWeights, heStd, identityCount, layerY, mosaicInit, pathBars, stack } from "./resnet50-essay-math";
import { TRAIN_STEPS, stepsToLearn, trainChain, type NetKind, type TrainSnap } from "./resnet50-math";
import { axes, drawAxes, grouped, head, rrect, sci, sup, useGlide, useStamp } from "./resnet50-fig-util";
import type { Ctx } from "./kit";

const KEEP = COL.win;      // the shortcut, and "output = input"
const VAL = COL.b;         // a value moving forward
const GRAD = COL.neg;      // the gradient coming back
const TUNE = COL.q;        // what the reader moves

function Seg({ label, options, value, set }: { label: string; options: string[]; value: number; set: (i: number) => void }) {
  return (
    <div className="ad-ctl ad-seg" role="group" aria-label={label}>
      <span>{label}</span>
      {options.map((o, i) => <button key={o} type="button" className={value === i ? "on" : ""} onClick={() => set(i)}>{o}</button>)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · one layer: where w = 0 points                                   */
/* ------------------------------------------------------------------ */

/** Input chip, branch box, plus, output: the shortcut arc fades in with k. Vertical on wide canvases. */
function layerDiagram(ctx: Ctx, x: number, y: number, w: number, h: number, wv: number, k: number, vertical: boolean) {
  const T = rnFig.line;
  const F = wv * X0, y0 = layerY(wv, X0, k > 0.5);
  const P = vertical
    ? { inp: [x + w * 0.62, y + 26], box: [x + w * 0.62, y + h * 0.42], add: [x + w * 0.62, y + h * 0.7], out: [x + w * 0.62, y + h - 24] }
    : { inp: [x + 34, y + h * 0.66], box: [x + w * 0.4, y + h * 0.66], add: [x + w * 0.66, y + h * 0.66], out: [x + w - 44, y + h * 0.66] };
  const wire = (a: number[], b: number[], col: string, lw = 2) => seg(ctx, a[0], a[1], b[0], b[1], col, lw);
  wire(P.inp, P.box, rgba(VAL, 0.6));
  wire(P.box, k > 0.5 ? P.add : P.out, rgba(VAL, 0.6));
  if (k > 0.02) wire(P.add, P.out, rgba(VAL, 0.6 * k));
  // the shortcut: an arc from the input around the box to the plus
  if (k > 0.02) {
    ctx.save();
    ctx.strokeStyle = rgba(KEEP, k);
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (vertical) {
      const sx = x + w * 0.2;
      ctx.moveTo(P.inp[0] - 36, P.inp[1]); ctx.lineTo(sx, P.inp[1]); ctx.lineTo(sx, P.add[1]); ctx.lineTo(P.add[0] - 15, P.add[1]);
    } else {
      const sy = y + 16;
      ctx.moveTo(P.inp[0], P.inp[1] - 16); ctx.lineTo(P.inp[0], sy); ctx.lineTo(P.add[0], sy); ctx.lineTo(P.add[0], P.add[1] - 15);
    }
    ctx.stroke();
    ctx.restore();
    if (vertical) head(ctx, P.add[0] - 15, P.add[1], 0, rgba(KEEP, k), 9);
    else head(ctx, P.add[0], P.add[1] - 15, Math.PI / 2, rgba(KEEP, k), 9);
    if (vertical) { ctx.save(); ctx.translate(x + w * 0.2 - 12, (P.inp[1] + P.add[1]) / 2); ctx.rotate(-Math.PI / 2); tag(ctx, T.line, 0, 0, rgba(KEEP, k), 12, "center", 700); ctx.restore(); }
    else tag(ctx, T.line, (P.inp[0] + P.add[0]) / 2, y + 16, rgba(KEEP, k), 12, "center", 700);
    disc(ctx, P.add[0], P.add[1], 15, "#ffffff", rgba(KEEP, k), 2.4);
    text(ctx, "+", P.add[0], P.add[1] + 1, rgba(INK, k), 18, "center", 800);
  }
  chip(ctx, P.inp[0], P.inp[1], vertical ? 76 : 64, 32, `x = ${fmt(X0, 0)}`, { stroke: rgba(VAL, 0.7), color: VAL, size: 14 });
  chip(ctx, P.box[0], P.box[1], vertical ? 84 : 74, 36, `× ${fmt(wv, 2)}`, { fill: rgba(TUNE, 0.12), stroke: TUNE, color: TUNE, size: 15 });
  tag(ctx, k > 0.5 ? T.bodyF : T.body, P.box[0] + (vertical ? 50 : 0), P.box[1] + (vertical ? 0 : 30), MUTED, 11.5, vertical ? "left" : "center", 600);
  const same = Math.abs(y0 - X0) < 0.005, gone = Math.abs(y0) < 0.005;
  const oc = same ? KEEP : gone ? GRAD : INK;
  chip(ctx, P.out[0], P.out[1], vertical ? 92 : 82, 34, `y = ${fmt(y0, 2)}`, { stroke: oc, color: oc, size: vertical ? 15 : 14, lw: 2 });
  if (vertical && k > 0.5) tag(ctx, `F = ${fmt(F, 2)}`, (P.box[0] + P.add[0]) / 2 + 52, (P.box[1] + P.add[1]) / 2 + 4, MUTED, 12, "left", 600);
}

export function OneLineFig() {
  const T = rnFig.line;
  const [short, setShort] = useState(0);
  const wRef = useRef(0.4);
  const glide = useGlide(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, k = ease(glide(short, t, 2.4, f.reduce)), wv = wRef.current;
    if (wide) layerDiagram(ctx, 8, 14, 250, h - 28, wv, k, true);
    else layerDiagram(ctx, 6, 4, w - 12, 112, wv, k, false);
    const A = wide ? axes(320, 44, w - 350, h - 88, [-1, 2, -2.5, 6.5]) : axes(42, 176, w - 58, h - 230, [-1, 2, -2.5, 6.5]);
    drawAxes(ctx, A, [-1, 0, 1, 2], [-2, 0, 2, 4, 6], (u) => fmt(u, 0), (v) => fmt(v, 0));
    text(ctx, T.axisW, A.x + A.w, A.y + A.h + 28, MUTED, 11.5, "right", 600);
    text(ctx, T.axisY, A.x, A.y - 14, MUTED, 11.5, "left", 600);
    // where the weights start
    ctx.save(); ctx.fillStyle = "rgba(107,114,128,0.14)"; ctx.fillRect(A.X(-0.12), A.y, A.X(0.12) - A.X(-0.12), A.h); ctx.restore();
    tag(ctx, T.start, A.X(0.14), A.y + 12, MUTED, 11.5, "left", 600);
    // output = input
    seg(ctx, A.x, A.Y(X0), A.x + A.w, A.Y(X0), rgba(KEEP, 0.75), 1.6, [6, 5]);
    tag(ctx, T.equal, A.x + A.w - 4, A.Y(X0) - 12, KEEP, 12, "right", 700);
    // the other mode as a ghost, the current one solid; with the shortcut the line slides left by 1
    const line = (kk: number, col: string, lw: number, dash?: number[]) => seg(ctx, A.X(-1), A.Y(X0 * (-1 + kk)), A.X(2), A.Y(X0 * (2 + kk)), col, lw, dash);
    ctx.save(); ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.clip();
    line(1 - Math.round(k), "rgba(42,111,214,0.22)", 1.4, [4, 4]);
    line(k, VAL, 2.6);
    ctx.restore();
    const cross = 1 - k;
    disc(ctx, A.X(cross), A.Y(X0), 6, KEEP, "#ffffff", 2);
    tag(ctx, `w = ${fmt(cross, 0)}`, A.X(cross) + 8, A.Y(X0) + 16, KEEP, 12.5, "left", 800);
    // the point the reader drags
    const py = X0 * (wv + k), px = A.X(wv);
    grip(ctx, px, A.Y(py), TUNE, t, f.fresh && !f.reduce);
    disc(ctx, px, A.Y(py), 5, TUNE, null);
    if (f.fresh) tag(ctx, T.hint, px + 16, A.Y(py) + 26, TUNE, 12, "left", 700);
    f.add({ id: "w", x: px, y: A.Y(py), r: 30, move: (mx) => { wRef.current = Math.round(clamp(A.U(mx), -1, 2) * 20) / 20; } });
    // readout
    const y0 = layerY(wv, X0, short === 1);
    const eq = short ? `y = ${fmt(X0, 0)} + ${fmt(wv, 2)} × ${fmt(X0, 0)} = ${fmt(y0, 2)}` : `y = ${fmt(wv, 2)} × ${fmt(X0, 0)} = ${fmt(y0, 2)}`;
    const st = Math.abs(y0 - X0) < 0.005 ? [T.same, KEEP] : Math.abs(y0) < 0.005 ? [T.erased, GRAD] : [T.differs, MUTED];
    const rx = wide ? A.x + 12 : A.x, ry = wide ? A.y + 40 : 132;
    if (wide) { tag(ctx, eq, rx, ry, INK, 14, "left", 800); tag(ctx, st[0], rx, ry + 22, st[1], 12.5, "left", 700); }
    else { tag(ctx, eq, 12, ry, INK, 13, "left", 800); tag(ctx, st[0], w - 12, ry, st[1], 12, "right", 700); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={540}>
      <Seg label={T.shortcut} options={[T.off, T.on]} value={short} set={setShort} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · the same idea for a real 3×3 conv: the identity is a pattern     */
/* ------------------------------------------------------------------ */

const MOSAIC_C = [4, 8, 16];

export function MosaicFig() {
  const T = rnFig.mosaic;
  const [short, setShort] = useState(0);
  const [ci, setCi] = useState(1);
  const C = MOSAIC_C[ci];
  const init = useMemo(() => mosaicInit(C), [C]);
  const glide = useGlide(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, k = ease(glide(short, t, 2.4, f.reduce)), N = 3 * C, s = heStd(C);
    const side = wide ? Math.min(h - 30, w * 0.48) : Math.min(w - 20, 330), mx = wide ? 16 : (w - side) / 2, my = wide ? 15 : 12, cs = side / N;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const o = Math.floor(r / 3), i = Math.floor(c / 3), v = init[(o * C + i) * 9 + (r % 3) * 3 + (c % 3)];
      const a = clamp(Math.abs(v) / (2.5 * s), 0, 1) * 0.55;
      ctx.fillStyle = v >= 0 ? rgba(VAL, a) : rgba(GRAD, a);
      ctx.fillRect(mx + c * cs, my + r * cs, cs, cs);
      if (o === i && r % 3 === 1 && c % 3 === 1 && k < 0.99) {
        ctx.fillStyle = rgba(TUNE, 1 - k);
        ctx.fillRect(mx + c * cs + 0.5, my + r * cs + 0.5, cs - 1, cs - 1);
      }
    }
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.22)"; ctx.lineWidth = 1; ctx.beginPath();
    for (let q = 0; q <= C; q++) { ctx.moveTo(mx + q * 3 * cs, my); ctx.lineTo(mx + q * 3 * cs, my + side); ctx.moveTo(mx, my + q * 3 * cs); ctx.lineTo(mx + side, my + q * 3 * cs); }
    ctx.stroke(); ctx.restore();
    const id = identityCount(C), real = identityCount(256);
    const x0 = wide ? mx + side + 28 : 14, y0 = wide ? 34 : my + side + 26, lh = wide ? 27 : 23, sz = wide ? 13 : 12;
    const lines: [string, string, number][] = [
      [T.title(C), INK, 800],
      [T.cells(grouped(id.total)), MUTED, 600],
      [short ? T.targetShort : T.targetPlain(id.ones), short ? KEEP : TUNE, 800],
      [T.start(fmt(s, 2)), MUTED, 600],
      [short ? T.realShort(grouped(real.total)) : T.realPlain(grouped(real.total), real.ones, fmt(1 / heStd(256), 0)), INK, 700],
    ];
    lines.forEach(([s0, col, wt], j) => tag(ctx, s0, x0, y0 + j * lh + (j > 3 ? 8 : 0), col, j === 0 ? sz + 0.5 : sz, "left", wt));
    // legend
    const ly = y0 + lines.length * lh + 22;
    ctx.fillStyle = TUNE; ctx.fillRect(x0, ly - 6, 12, 12);
    tag(ctx, T.legendOne, x0 + 18, ly, MUTED, 11.5, "left", 600);
    const lx2 = x0 + 18 + textWidth(ctx, T.legendOne, 11.5) + 18;
    if (wide || lx2 + 120 < w) {
      ctx.fillStyle = rgba(VAL, 0.45); ctx.fillRect(lx2, ly - 6, 6, 12); ctx.fillStyle = rgba(GRAD, 0.45); ctx.fillRect(lx2 + 6, ly - 6, 6, 12);
      tag(ctx, T.legendInit, lx2 + 18, ly, MUTED, 11.5, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={370} hm={560}>
      <Seg label={T.shortcut} options={[T.off, T.on]} value={short} set={setShort} />
      <Seg label={T.channels} options={MOSAIC_C.map(String)} value={ci} set={setCi} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · a deep stack: the value forward and the gradient backward       */
/* ------------------------------------------------------------------ */

const LOG_LO = -14, LOG_HI = 1.2;
const lg = (v: number) => (v === 0 ? -Infinity : Math.log10(Math.abs(v)));

export function DepthFig() {
  const T = rnFig.depth;
  const [L, setL] = useState(8);
  const [short, setShort] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [runs, setRuns] = useState(0);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, S = stack(depthWeights(L), X0, short === 1);
    const el = playing && !f.reduce ? stamp(`p${runs}-${L}-${short}`, t) : 99;
    if (playing && el > 3.4) setPlaying(false);
    const fw = span(el, 0.1, 1.5) * L, bw = L - span(el, 1.8, 3.2) * L;
    const A = wide ? axes(64, 58, w - 330, h - 104, [0, L, LOG_LO, LOG_HI]) : axes(46, 58, w - 62, h - 200, [0, L, LOG_LO, LOG_HI]);
    const xt = L <= 12 ? Array.from({ length: L + 1 }, (_, i) => i) : [0, ...[10, 20, 30, 40, 50].filter((v) => v < L), L];
    drawAxes(ctx, A, xt, [0, -4, -8, -12], (u) => String(u), (v) => (v === 0 ? "1" : `10${sup(v)}`));
    text(ctx, T.axisX, A.x + A.w, A.y + A.h + 28, MUTED, 11.5, "right", 600);
    // the layers as a row of boxes on top, each with its multiplier and an arc when the shortcut is on
    const bwPx = A.w / L;
    for (let l = 0; l < L; l++) {
      const cx = A.X(l + 0.5), wl = depthWeights(L)[l], fct = short ? 1 + wl : wl;
      rrect(ctx, cx - Math.min(17, bwPx * 0.45), A.y - 34, Math.min(34, bwPx * 0.9), 18, 4, rgba(TUNE, 0.12), rgba(TUNE, 0.6), 1);
      if (bwPx > 32) text(ctx, `×${fmt(fct, 1)}`, cx, A.y - 25, TUNE, 11, "center", 700);
      if (short) {
        ctx.save(); ctx.strokeStyle = rgba(KEEP, 0.75); ctx.lineWidth = 1.6; ctx.beginPath();
        ctx.moveTo(A.X(l) + 1, A.y - 30); ctx.quadraticCurveTo(cx, A.y - 52, A.X(l + 1) - 1, A.y - 30); ctx.stroke(); ctx.restore();
      }
    }
    // the two curves on a log scale; values below the floor sit on the floor
    const Yc = (v: number) => A.Y(clamp(lg(v), LOG_LO, LOG_HI));
    const curve = (vals: number[], col: string, from: number, to: number) => {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.beginPath();
      let started = false;
      vals.forEach((v, l) => { if (l < from - 1e-9 || l > to + 1e-9) return; const x = A.X(l), y = Yc(v); if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y); });
      ctx.stroke(); ctx.restore();
      vals.forEach((v, l) => { if (l >= from - 1e-9 && l <= to + 1e-9 && L <= 24) disc(ctx, A.X(l), Yc(v), 3.2, col, "#ffffff", 1.2); });
    };
    curve(S.h, VAL, 0, fw);
    if (el > 1.7) curve(S.d, GRAD, bw, L);
    if (playing && el < 1.6) disc(ctx, A.X(fw), Yc(S.h[Math.min(L, Math.floor(fw))]), 7, VAL, "#ffffff", 2);
    if (playing && el > 1.7 && el < 3.3) disc(ctx, A.X(bw), Yc(S.d[Math.max(0, Math.ceil(bw))]), 7, GRAD, "#ffffff", 2);
    const floorHit = S.h[L] !== 0 && lg(S.h[L]) < LOG_LO;
    if (floorHit) tag(ctx, T.floor, A.x + A.w - 6, A.y + A.h - 12, MUTED, 11.5, "right", 600);
    // legend
    const lx = wide ? w - 236 : A.x, ly = wide ? A.y + A.h - 34 : A.y + A.h + 30;
    tag(ctx, `● ${T.value}`, lx, ly, VAL, 12, "left", 700);
    if (wide) tag(ctx, `● ${T.grad}`, lx, ly + 22, GRAD, 12, "left", 700);
    else tag(ctx, `● ${T.grad}`, lx + textWidth(ctx, `● ${T.value}`, 12, 700) + 16, ly, GRAD, 12, "left", 700);
    // readouts
    const R: [string, string, string][] = [
      [T.out(L), sci(S.h[L]), VAL],
      [T.d1, sci(S.d[1]), GRAD],
      [T.upd, sci(S.upd[0]), INK],
    ];
    if (wide) {
      const rx = w - 236;
      R.forEach(([a, b, col], i) => { tag(ctx, a, rx, 76 + i * 72, MUTED, 12.5, "left", 600); tag(ctx, b, rx, 102 + i * 72, col, 22, "left", 800); });
    } else {
      R.forEach(([a, b, col], i) => { tag(ctx, a, 14, h - 98 + i * 30, MUTED, 12, "left", 600); tag(ctx, b, w - 14, h - 98 + i * 30, col, 15, "right", 800); });
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={540}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.depth} <b>{L}</b></span>
        <input type="range" min={2} max={56} step={1} value={L} onChange={(e) => setL(Number(e.target.value))} />
      </label>
      <Seg label={T.shortcut} options={[T.off, T.on]} value={short} set={setShort} />
      <div className="ad-ctl ad-seg"><button type="button" className={playing ? "on" : ""} onClick={() => { setRuns((r) => r + 1); setPlaying((p) => !p); }}>{T.play}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · unrolling (1 + w)^8 into paths                                   */
/* ------------------------------------------------------------------ */

const NB = 8;
function combos(n: number, k: number): number[][] {
  const out: number[][] = [];
  const rec = (start: number, acc: number[]) => {
    if (acc.length === k) { out.push(acc.slice()); return; }
    for (let i = start; i < n; i++) { acc.push(i); rec(i + 1, acc); acc.pop(); }
  };
  rec(0, []);
  return out;
}
const COMBOS = Array.from({ length: NB + 1 }, (_, k) => combos(NB, k));
const BAR_LO = -10, BAR_HI = 2.2;

export function PathsFig() {
  const T = rnFig.paths;
  const [wv, setW] = useState(0.1);
  const [short, setShort] = useState(1);
  const [sel, setSel] = useState(1);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, bars = pathBars(NB, wv), k = short ? sel : NB;
    // the stack, unrolled: upper lane = shortcut, lower lane = branch boxes
    const x0 = wide ? 70 : 24, x1 = w - (wide ? 70 : 24), gx = (x1 - x0) / NB, yS = 30, yB = 84;
    text(ctx, T.inp, wide ? x0 - 10 : x0, wide ? yS : yS - 16, MUTED, 11.5, wide ? "right" : "left", 600);
    text(ctx, T.out, wide ? x1 + 10 : x1, wide ? yS : yS - 16, MUTED, 11.5, wide ? "left" : "right", 600);
    for (let j = 0; j < NB; j++) {
      const a = x0 + j * gx, b = a + gx, c = (a + b) / 2;
      if (short) seg(ctx, a, yS, b, yS, rgba(KEEP, 0.4), 2.4);
      seg(ctx, a + gx * 0.18, yS, c - 14, yB, "rgba(15,23,42,0.18)", 1.4);
      seg(ctx, c + 14, yB, b - gx * 0.18, yS, "rgba(15,23,42,0.18)", 1.4);
      rrect(ctx, c - 16, yB - 13, 32, 26, 5, "#ffffff", "rgba(15,23,42,0.3)", 1.2);
      text(ctx, "w", c, yB, MUTED, 12.5, "center", 700);
    }
    if (!short) seg(ctx, x0, yS, x0 + gx * 0.18, yS, "rgba(15,23,42,0.18)", 1.4);
    // one of the C(8, k) paths, cycling
    const list = COMBOS[k], pick = list[Math.floor((f.reduce ? 0 : t) / 0.9) % list.length];
    ctx.save(); ctx.strokeStyle = TUNE; ctx.lineWidth = 3.4; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x0, yS);
    for (let j = 0; j < NB; j++) {
      const a = x0 + j * gx, b = a + gx, c = (a + b) / 2;
      if (pick.includes(j)) { ctx.lineTo(a + gx * 0.18, yS); ctx.lineTo(c - 14, yB); ctx.lineTo(c + 14, yB); ctx.lineTo(b - gx * 0.18, yS); ctx.lineTo(b, yS); }
      else ctx.lineTo(b, yS);
    }
    ctx.stroke(); ctx.restore();
    pick.forEach((j) => { const c = x0 + (j + 0.5) * gx; rrect(ctx, c - 16, yB - 13, 32, 26, 5, rgba(TUNE, 0.16), TUNE, 1.8); text(ctx, "w", c, yB, TUNE, 12.5, "center", 800); });
    tag(ctx, short ? T.pathOf(k, list.length) : T.onlyPath, w / 2, yB + 30, TUNE, 12.5, "center", 700);
    // bars on a log scale, one per k
    const A = wide ? axes(70, 150, w - 300, h - 196, [-0.5, NB + 0.5, BAR_LO, BAR_HI]) : axes(44, 150, w - 58, h - 250, [-0.5, NB + 0.5, BAR_LO, BAR_HI]);
    drawAxes(ctx, A, [], [0, -4, -8], undefined, (v) => (v === 0 ? "1" : `10${sup(v)}`));
    const bwid = Math.min(46, (A.w / (NB + 1)) * 0.66);
    bars.forEach((b) => {
      const cx = A.X(b.k), exists = short === 1 || b.k === NB, on = b.k === k;
      if (exists && b.sum !== 0) {
        const top = A.Y(clamp(lg(b.sum), BAR_LO, BAR_HI)), col = b.sum < 0 ? GRAD : b.k === 0 ? KEEP : VAL;
        ctx.fillStyle = rgba(col, on ? 0.9 : 0.45);
        ctx.fillRect(cx - bwid / 2, top, bwid, A.Y(BAR_LO) - top);
        if (wide || on || b.k === 0) tag(ctx, sci(b.sum), cx, top - 10, on ? INK : MUTED, wide ? 11.5 : 11, "center", on ? 800 : 600);
      } else if (!exists) {
        rrect(ctx, cx - bwid / 2, A.Y(-1) , bwid, A.Y(BAR_LO) - A.Y(-1), 3, null, "rgba(15,23,42,0.2)", 1, [3, 3]);
      }
      text(ctx, `k=${b.k}`, cx, A.y + A.h + 12, on ? INK : MUTED, 11, "center", on ? 800 : 500);
      if (wide) text(ctx, T.count(grouped(b.count)), cx, A.y + A.h + 27, MUTED, 11, "center", 500);
      f.add({ id: `k${b.k}`, x: cx, y: A.y + A.h / 2, w: Math.max(bwid, A.w / (NB + 1)), hh: A.h, tap: () => setSel(b.k) });
    });
    if (f.fresh) tag(ctx, T.hint, A.X(sel) + bwid / 2 + 6, A.y + 20, TUNE, 12, "left", 700);
    // the sum
    const total = short ? Math.pow(1 + wv, NB) : Math.pow(wv, NB);
    const rx = wide ? w - 210 : 14, ry = wide ? 176 : h - 70;
    tag(ctx, short ? T.sumShort : T.sumPlain, rx, ry, MUTED, 12.5, "left", 600);
    tag(ctx, sci(total), wide ? rx : w - 14, wide ? ry + 28 : ry, INK, wide ? 24 : 16, wide ? "left" : "right", 800);
    tag(ctx, T.outVal(sci(X0 * total)), rx, ry + (wide ? 62 : 26), MUTED, 12, "left", 600);
    if (wide) tag(ctx, T.axisBars, rx, ry + 100, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={520}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.weight} <b>{fmt(wv, 2)}</b></span>
        <input type="range" min={-0.5} max={1} step={0.05} value={wv} onChange={(e) => setW(Number(e.target.value))} />
      </label>
      <Seg label={T.shortcut} options={[T.off, T.on]} value={short} set={setShort} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · three stacks trained the same way                               */
/* ------------------------------------------------------------------ */

const KINDS: NetKind[] = ["plain2", "plain8", "res8"];
const KIND_COL: Record<NetKind, string> = { plain2: VAL, plain8: GRAD, res8: KEEP };
const GOALS = [1.5, 1];
const RUNS: Record<string, TrainSnap[]> = {};
const run = (kind: NetKind, gi: number) => (RUNS[`${kind}${gi}`] ??= trainChain(kind, GOALS[gi]));
const LOSS_LO = -4, LOSS_HI = 1;

export function TrainFig() {
  const T = rnFig.train;
  const [gi, setGi] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clock = useRef({ v: 0, last: -1 });
  const learned = useMemo(() => KINDS.map((kd) => (kd === "plain8" ? -1 : stepsToLearn(kd, GOALS[gi]))), [gi]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, C = clock.current, dt = C.last < 0 ? 0 : clamp(t - C.last, 0, 0.1);
    C.last = t;
    if (playing) {
      C.v = Math.min(TRAIN_STEPS, C.v + dt * (f.reduce ? 200 : 14));
      if (Math.floor(C.v) !== step) setStep(Math.floor(C.v));
      if (C.v >= TRAIN_STEPS) setPlaying(false);
    } else C.v = step;
    const s = Math.round(C.v), target = GOALS[gi] * X0;
    // lanes: each net's output as a dot on a number line, the target as a flag
    const nx0 = wide ? 200 : 16, nx1 = w - (wide ? 150 : 16), U = (v: number) => nx0 + ((v + 0.3) / 3.9) * (nx1 - nx0);
    const laneY = (i: number) => (wide ? 40 + i * 44 : 46 + i * 58);
    seg(ctx, U(target), laneY(0) - 22, U(target), laneY(2) + 16, rgba(TUNE, 0.8), 1.6, [5, 4]);
    tag(ctx, T.target(fmt(target, 0)), U(target), wide ? laneY(0) - 28 : laneY(2) + 30, TUNE, 12, "center", 800);
    KINDS.forEach((kd, i) => {
      const r = run(kd, gi), y = laneY(i), col = KIND_COL[kd];
      seg(ctx, nx0, y, nx1, y, "rgba(15,23,42,0.14)", 1.2);
      [0, 1, 2, 3].forEach((v) => { seg(ctx, U(v), y - 4, U(v), y + 4, "rgba(15,23,42,0.25)", 1); if (i === 2) text(ctx, String(v), U(v), y + 15, MUTED, 11, "center", 500); });
      for (let q = 0; q < s; q += 1) disc(ctx, U(r[q].out), y, 2.2, rgba(col, 0.25), null);
      const o = r[s].out;
      disc(ctx, U(clamp(o, -0.3, 3.6)), y, 8, col, "#ffffff", 2);
      if (wide) {
        tag(ctx, T.nets[i], 16, y, col, 12.5, "left", 700);
        tag(ctx, `${fmt(o, 2)} · loss ${sci(r[s].loss)}`, w - 16, y, INK, 12, "right", 700);
      } else {
        tag(ctx, T.nets[i], 16, y - 17, col, 12, "left", 700);
        tag(ctx, `${fmt(o, 2)} · loss ${sci(r[s].loss)}`, w - 16, y - 17, INK, 11.5, "right", 700);
      }
    });
    // loss curves on a log scale, with a cursor the reader can drag
    const A = wide ? axes(70, 196, w - 110, h - 236, [0, TRAIN_STEPS, LOSS_LO, LOSS_HI]) : axes(46, 252, w - 62, h - 340, [0, TRAIN_STEPS, LOSS_LO, LOSS_HI]);
    drawAxes(ctx, A, [0, 20, 40, 60, 80], [0, -2, -4], (u) => String(u), (v) => (v === 0 ? "1" : `10${sup(v)}`));
    text(ctx, T.stepAxis, A.x + A.w, A.y + A.h + 28, MUTED, 11.5, "right", 600);
    text(ctx, T.lossAxis, A.x, A.y - 12, MUTED, 11.5, "left", 600);
    KINDS.forEach((kd) => {
      const r = run(kd, gi), col = KIND_COL[kd];
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
      r.forEach((q, i) => { const x = A.X(i), y = A.Y(clamp(lg(q.loss || 1e-30), LOSS_LO, LOSS_HI)); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke(); ctx.restore();
    });
    seg(ctx, A.X(s), A.y, A.X(s), A.y + A.h, INK, 1.4);
    grip(ctx, A.X(s), A.y, TUNE, t, f.fresh && !f.reduce && !playing);
    f.add({ id: "scrub", x: A.x + A.w / 2, y: A.y + A.h / 2, w: A.w + 20, hh: A.h + 20, move: (mx) => { setPlaying(false); setStep(Math.round(clamp(A.U(mx), 0, TRAIN_STEPS))); } });
    // when each net gets below 0.01
    const note = KINDS.map((kd, i) => `${T.short[i]} ${learned[i] < 0 ? T.never[gi] : T.steps(learned[i])}`).join(" · ");
    if (wide) tag(ctx, `${T.below} ${note}`, A.x, A.y + A.h + 28, MUTED, 12, "left", 600);
    else { tag(ctx, T.below, 14, h - 30, MUTED, 11.5, "left", 700); tag(ctx, note, 14, h - 12, MUTED, 11, "left", 600); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={600}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (step >= TRAIN_STEPS) { clock.current.v = 0; setStep(0); } setPlaying((p) => !p); }}>{playing ? T.pause : T.play}</button>
      </div>
      <Seg label={T.goal} options={T.goals} value={gi} set={(i) => { setGi(i); setPlaying(false); setStep(0); }} />
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.step} <b>{step}</b></span>
        <input type="range" min={0} max={TRAIN_STEPS} step={1} value={step} onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}
