"use client";

/** YOLO essay figures for 03 (label assignment), 04 (YOLOv10's two heads) and 05 (where the remaining time went). */

import { useRef, useState } from "react";
import { chip, clamp, disc, fmt, grip, hbar, lerp, rgba, seg, tag, text, textWidth, useFig } from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { yoloFig } from "./yolo-essay-copy";
import { num } from "./yolo-draw";
import {
  ALPHA, BETA, BOXES, GRID, GT_CAT, IDX, O2M_SCORE, O2O_SCORE, SCORE_MIN, TRAIN_IDS, TRAIN_P, V10_ROAD_M, V10_ROAD_S, V10_TABLE3, V10_TABLE4, V10_TABLE6, V8S_HEADS,
  assignO2M, assignO2O, center, gap, inside, metric, trainIou, type CellId, type TrainId,
} from "./yolo-math";
import { change, contourP, crossBeta, downCost } from "./yolo-essay-math";
import { C_BAD, C_BG, C_CUP, C_GT, C_OUT, INK, MUTED, X, Y, approach, boxes, cellPill, letter, pic, ringCell, tintCell, track, type PicL, type TagBox } from "./yolo-fig-kit";

const n2 = (v: number) => fmt(v, 2);
const n3 = (v: number) => fmt(v, 3);
const sig = (v: number) => (v >= 0.01 ? v.toFixed(3) : v.toPrecision(2));
const IOU: Record<TrainId, number> = { A: trainIou("A"), B: trainIou("B"), C: trainIou("C"), D: trainIou("D") };
const rcOf = (k: CellId) => [Math.floor(IDX[k] / GRID), IDX[k] % GRID] as const;
const fill = (s: string, m: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => m[k] ?? "");

/* ---- the (IoU, p) plane shared by 03 and 04 ---- */

type Plot = { x: number; y: number; w: number; h: number; X: (u: number) => number; Y: (p: number) => number };
const U0 = 0.5, U1 = 1;
const plotOf = (x: number, y: number, w: number, h: number): Plot => ({ x, y, w, h, X: (u) => x + ((u - U0) / (U1 - U0)) * w, Y: (p) => y + h - p * h });

function axes(ctx: Ctx, P: Plot, xName: string, yName: string) {
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fillRect(P.x, P.y, P.w, P.h);
  ctx.strokeStyle = "rgba(15,23,42,0.07)"; ctx.lineWidth = 1; ctx.beginPath();
  for (let u = 0.6; u < 1; u += 0.1) { ctx.moveTo(P.X(u), P.y); ctx.lineTo(P.X(u), P.y + P.h); }
  for (let p = 0.25; p < 1; p += 0.25) { ctx.moveTo(P.x, P.Y(p)); ctx.lineTo(P.x + P.w, P.Y(p)); }
  ctx.stroke();
  ctx.strokeStyle = "rgba(15,23,42,0.3)"; ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(P.x, P.y + P.h); ctx.lineTo(P.x + P.w, P.y + P.h); ctx.stroke();
  ctx.restore();
  [0.5, 0.75, 1].forEach((u) => text(ctx, n2(u), P.X(u), P.y + P.h + 13, MUTED, 11, "center", 600));
  [0, 0.5, 1].forEach((p) => text(ctx, p === 0 ? "0" : n2(p).replace(/0$/, ""), P.x - 6, P.Y(p), MUTED, 11, "right", 600));
  tag(ctx, xName, P.x + P.w, P.y + P.h + 30, MUTED, 12, "right", 700);
  tag(ctx, yName, P.x + 4, P.y - 12, MUTED, 12, "left", 700);
}

/** The curve of points that reach metric level m: p = (m / IoU^β)^(1/α), clipped to the plot. */
function contour(ctx: Ctx, P: Plot, m: number, a: number, b: number, color: string, lw: number, dash?: number[]) {
  ctx.save();
  ctx.beginPath(); ctx.rect(P.x, P.y, P.w, P.h); ctx.clip();
  ctx.strokeStyle = color; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= 160; i++) {
    const u = U0 + ((U1 - U0) * i) / 160, p = contourP(m, u, a, b);
    const yy = P.Y(Math.min(p, 1.6));
    if (!started) { ctx.moveTo(P.X(u), yy); started = true; } else ctx.lineTo(P.X(u), yy);
  }
  ctx.stroke();
  ctx.restore();
}

function points(ctx: Ctx, P: Plot, win: TrainId | null, ring?: { id: TrainId; color: string }[]) {
  TRAIN_IDS.forEach((k) => {
    const x = P.X(IOU[k]), y = P.Y(TRAIN_P[k]);
    disc(ctx, x, y, k === win ? 7 : 5.5, k === win ? C_OUT : "#ffffff", k === win ? null : INK, 1.6);
    tag(ctx, k, x + (ring?.some((q) => q.id === k) ? 22 : 10), y - 1, k === win ? C_OUT : INK, 13.5, "left", 800);
  });
  (ring ?? []).forEach((r, i) => disc(ctx, P.X(IOU[r.id]), P.Y(TRAIN_P[r.id]), 12 + i * 5, null, r.color, 2.2));
}

/** The picture with the 16 anchor points; the four inside the answer box are the candidates. */
function anchorPic(ctx: Ctx, L: PicL, win: TrainId | null, loading: string) {
  pic(ctx, L, { loading, grid: 0.16 });
  boxes(ctx, L, [{ box: GT_CAT, color: C_GT, lw: 1.8, dash: [5, 4] }]);
  const items: TagBox[] = TRAIN_IDS.filter((k) => k !== win).map((k) => ({ box: BOXES[k], color: C_OUT, lw: 1.1, alpha: 0.4 }));
  if (win) items.push({ box: BOXES[win], color: C_OUT, lw: 2.8 });
  boxes(ctx, L, items);
  for (let r = 0; r < GRID; r++) for (let c = 0; c < GRID; c++) {
    const p = center(r, c), inn = inside(p, GT_CAT), x = X(L, p[0]), y = Y(L, p[1]);
    if (inn) disc(ctx, x, y, 5, C_OUT, "#ffffff", 1.5); else disc(ctx, x, y, 3.2, null, rgba(C_BG, 0.9), 1.4);
  }
  TRAIN_IDS.forEach((k) => { const [r, c] = rcOf(k); letter(ctx, L, r, c, k, k === win ? C_OUT : INK); });
}

/* ------------------------------------------------------------------ */
/* 03 · Slide β: the matching metric's contours bend until A wins        */
/* ------------------------------------------------------------------ */

const B_CROSS = crossBeta(TRAIN_P.A, IOU.A, TRAIN_P.B, IOU.B, ALPHA);

export function MetricFig() {
  const T = yoloFig.metric;
  const beta = useRef(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, b = beta.current;
    const ms = TRAIN_IDS.map((k) => metric(k, ALPHA, b)), order = [...TRAIN_IDS].sort((x, y) => metric(y, ALPHA, b) - metric(x, ALPHA, b)), win = order[0];
    const s = wide ? 286 : Math.min(w - 40, 214);
    const L: PicL = wide ? { px: 22, py: 44, s } : { px: (w - s) / 2, py: 30, s };
    if (wide) tag(ctx, T.picHead, L.px, L.py - 16, MUTED, 12, "left", 700);
    anchorPic(ctx, L, win, T.loading);
    const P = wide ? plotOf(L.px + s + 64, 44, 300, h - 150) : plotOf(46, L.py + s + 42, w - 70, 210);
    axes(ctx, P, T.xName, T.yName);
    TRAIN_IDS.forEach((k, i) => { if (k !== win) contour(ctx, P, ms[i], ALPHA, b, "rgba(91,100,116,0.5)", 1.3); });
    contour(ctx, P, ms[TRAIN_IDS.indexOf(win)], ALPHA, b, C_OUT, 2.8);
    points(ctx, P, win);

    // ranking
    const rx = wide ? P.x + P.w + 40 : 18, rw = wide ? w - rx - 24 : w - 36;
    let y = wide ? 50 : P.y + P.h + 52;
    tag(ctx, `m = s · p^${ALPHA} · IoU^${fmt(b, 1)}`, rx, y, INK, wide ? 14 : 13, "left", 800);
    y += wide ? 32 : 26;
    const top = Math.max(...ms);
    order.forEach((k, i) => {
      const v = metric(k, ALPHA, b), yy = y + i * (wide ? 30 : 24);
      tag(ctx, `${i + 1}${T.rank} ${k}`, rx, yy, i === 0 ? C_OUT : INK, 13, "left", 800);
      hbar(ctx, rx + 54, yy - 6, Math.max(30, rw - 54 - 60), 12, v / top, i === 0 ? C_OUT : rgba(C_BG, 0.7));
      tag(ctx, sig(v), rx + rw, yy, i === 0 ? C_OUT : MUTED, 12.5, "right", 700);
    });
    const kx = wide ? P.x : 30, ky = h - (wide ? 40 : 34), kw = wide ? w - P.x - 40 : w - 60;
    track(ctx, f, {
      id: "beta", x: kx, y: ky, w: kw, min: 0, max: 8, value: b, color: C_OUT, t, hint: T.hint, hintDy: -40,
      ticks: [{ v: B_CROSS, label: `${fmt(B_CROSS, 2)} ${T.cross}`, color: INK, up: false }, { v: BETA, label: `6 ${T.def}`, color: C_OUT, up: false, strong: true }],
      onMove: (nv) => { beta.current = Math.abs(nv - BETA) < 0.15 ? BETA : Math.round(nv * 10) / 10; },
    });
    tag(ctx, `β = ${fmt(b, 1)}`, kx + kw, ky - 24, C_OUT, 13, "right", 800);
  });
  return <Figure canvasRef={ref} props={props} h={400} hm={740} />;
}

/* ------------------------------------------------------------------ */
/* 03 · One-to-many or one-to-one: what each cell is taught, and what comes out */
/* ------------------------------------------------------------------ */

export function RuleFig() {
  const T = yoloFig.rule;
  const [rule, setRule] = useState(0);
  const tv = useRef<Record<TrainId, number>>({ ...assignO2M().target });
  const last = useRef(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const dt = Math.min(0.1, t - last.current); last.current = t;
    const asg = rule === 0 ? assignO2M() : assignO2O();
    TRAIN_IDS.forEach((k) => { tv.current[k] = f.reduce ? asg.target[k] : approach(tv.current[k], asg.target[k], dt, 6); });
    const wide = w >= 620, s = wide ? 292 : Math.min(w - 40, 226);
    const L1: PicL = wide ? { px: 22, py: 44, s } : { px: (w - s) / 2, py: 30, s };
    const L2: PicL = wide ? { px: w - 22 - s, py: 44, s } : { px: (w - s) / 2, py: L1.py + s + 214, s };
    // training: who is told "cat", and how strongly
    tag(ctx, T.train, L1.px, L1.py - 16, MUTED, 12, "left", 700);
    pic(ctx, L1, { loading: T.loading, grid: 0.18 });
    boxes(ctx, L1, [{ box: GT_CAT, color: C_GT, lw: 1.8, dash: [5, 4] }]);
    TRAIN_IDS.forEach((k) => {
      const [r, c] = rcOf(k), v = tv.current[k], pos = asg.target[k] > 0;
      tintCell(ctx, L1, r, c, C_OUT, 0.55 * v);
      if (pos) ringCell(ctx, L1, r, c, C_OUT, 2.4);
      letter(ctx, L1, r, c, k, pos ? C_OUT : INK);
      cellPill(ctx, L1, r, c, n3(v), pos ? C_OUT : MUTED, 12, 6);
    });
    // inference: what a model trained this way writes
    tag(ctx, T.infer, L2.px, L2.py - 16, MUTED, 12, "left", 700);
    pic(ctx, L2, { loading: T.loading, grid: 0.18 });
    const sc = rule === 0 ? O2M_SCORE : O2O_SCORE, ids: CellId[] = ["A", "B", "C", "D", "E"];
    const fire = ids.filter((k) => sc[k] > SCORE_MIN);
    boxes(ctx, L2, fire.map((k) => ({ box: BOXES[k], color: k === "E" ? C_CUP : C_OUT, lw: 2.2, tag: `${k} ${num(sc[k], 3)}`, at: ({ A: "br", B: "tr", C: "bl", D: "tl", E: "tl" } as const)[k] })));
    const onCat = fire.filter((k) => k !== "E").length;

    // the middle (wide) or the band between the pictures (phone)
    const mx = wide ? L1.px + s + 30 : 18, mw = wide ? L2.px - 30 - mx : w - 36;
    let y = wide ? L1.py + 8 : L1.py + s + 28;
    tag(ctx, T.rules[rule], mx, y, C_OUT, wide ? 16 : 14.5, "left", 800);
    y += wide ? 30 : 24;
    tag(ctx, T.target, mx, y, MUTED, 12, "left", 700);
    y += wide ? 24 : 20;
    TRAIN_IDS.forEach((k, i) => {
      const v = tv.current[k], yy = y + i * (wide ? 26 : 21);
      tag(ctx, k, mx, yy, asg.target[k] > 0 ? C_OUT : MUTED, 13, "left", 800);
      hbar(ctx, mx + 20, yy - 5, mw - 20 - 50, 10, v, C_OUT);
      tag(ctx, n3(v), mx + mw, yy, asg.target[k] > 0 ? C_OUT : MUTED, 12.5, "right", 700);
    });
    y += 4 * (wide ? 26 : 21) + (wide ? 10 : 4);
    if (wide) {
      tag(ctx, `${T.signal} ${asg.pos.length}${T.unit}`, mx, y, INK, 13, "left", 700);
      y += 46;
      seg(ctx, mx, y, mx + mw - 10, y, MUTED, 1.4);
      ctx.save(); ctx.fillStyle = MUTED; ctx.beginPath(); ctx.moveTo(mx + mw, y); ctx.lineTo(mx + mw - 10, y - 5); ctx.lineTo(mx + mw - 10, y + 5); ctx.closePath(); ctx.fill(); ctx.restore();
      tag(ctx, T.learned, mx + mw / 2, y - 14, MUTED, 12, "center", 700);
    } else tag(ctx, `${T.signal} ${asg.pos.length}${T.unit}`, mx, y, INK, 12.5, "left", 700);
    const vy = L2.py + s + (wide ? 26 : 24);
    tag(ctx, fill(T.out, { n: String(onCat) }), L2.px, vy, INK, wide ? 13.5 : 12.5, "left", 700);
    tag(ctx, onCat > 1 ? T.needNms : T.noNms, L2.px, vy + 24, onCat > 1 ? C_BAD : C_GT, wide ? 14 : 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={780}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.ruleLabel}>
        <span>{T.ruleLabel}</span>
        {T.rules.map((n, i) => <button key={n} type="button" className={rule === i ? "on" : ""} onClick={() => setRule(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · Three ways to train; YOLOv10 trains both heads, answers with one */
/* ------------------------------------------------------------------ */

const NET_F = 2.33, POST = 7.07 - 2.33;   // Table 1: YOLOv8-S forward pass, and the rest of its 7.07 ms

function block(ctx: Ctx, cx: number, cy: number, bw: number, bh: number, title: string, sub: string, color: string, on: boolean, cross?: string) {
  ctx.save();
  ctx.globalAlpha = on ? 1 : 0.4;
  chip(ctx, cx, cy, bw, bh, "", { fill: on ? rgba(color, 0.12) : "#ffffff", stroke: on ? color : "rgba(15,23,42,0.3)", lw: on ? 1.8 : 1.2, dash: on ? undefined : [4, 4] });
  text(ctx, title, cx, cy - (sub ? 8 : 0), INK, 12.5, "center", 700);
  if (sub) text(ctx, sub, cx, cy + 9, MUTED, 11, "center", 600);
  ctx.restore();
  if (cross) tag(ctx, cross, cx, cy + bh / 2 + 12, C_BAD, 11.5, "center", 700);
}
function arrowTo(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lw = 1.5) {
  seg(ctx, x1, y1, x2, y2, color, lw);
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 8 * Math.cos(a - 0.45), y2 - 8 * Math.sin(a - 0.45)); ctx.lineTo(x2 - 8 * Math.cos(a + 0.45), y2 - 8 * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill(); ctx.restore();
}

export function SchemeFig() {
  const T = yoloFig.scheme;
  const [mode, setMode] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const useM = mode !== 1, useO = mode !== 0;
    const tM = assignO2M().target, tO = assignO2O().target;
    // training (left or top)
    const tx = wide ? 20 : 12, tw = wide ? 440 : w - 24, ty = 26;
    tag(ctx, T.train, tx, ty, INK, 14, "left", 800);
    const cyM = ty + (wide ? 74 : 78), cyO = ty + (wide ? 196 : 178), cyB = (cyM + cyO) / 2;
    const xIn = tx + (wide ? 40 : 30), xBb = tx + tw * 0.38, xHd = tx + tw * 0.8;
    const hw = wide ? 112 : 92;
    block(ctx, xIn, cyB, wide ? 70 : 56, 40, T.input, "", C_BG, true);
    block(ctx, xBb, cyB, wide ? 116 : 92, 78, T.backbone, T.neck, C_BG, true);
    arrowTo(ctx, xIn + (wide ? 36 : 29), cyB, xBb - (wide ? 60 : 48), cyB, MUTED);
    const heads = [{ on: useM, cy: cyM, name: T.o2m, rule: T.o2mRule, col: C_OUT, tg: tM }, { on: useO, cy: cyO, name: T.o2o, rule: T.o2oRule, col: C_CUP, tg: tO }];
    heads.forEach((H) => {
      const bx = xBb + (wide ? 58 : 46), hx = xHd - hw / 2;
      seg(ctx, bx, cyB + (H.cy < cyB ? -10 : 10), hx, H.cy, H.on ? rgba(H.col, 0.6) : "rgba(15,23,42,0.15)", 1.6, H.on ? undefined : [4, 4]);
      block(ctx, xHd, H.cy, hw, 44, H.name, H.on ? H.rule : T.none, H.col, H.on);
      // the four candidate cells and the target each gets
      const sq = wide ? 20 : 17, sx = xHd - (4 * sq + 3 * 4) / 2, sy = H.cy + 30;
      TRAIN_IDS.forEach((k, i) => {
        const v = H.on ? H.tg[k] : 0, x = sx + i * (sq + 4);
        ctx.save(); ctx.fillStyle = rgba(H.col, 0.08 + 0.8 * v); ctx.fillRect(x, sy, sq, sq); ctx.strokeStyle = rgba(H.col, H.on ? 0.6 : 0.2); ctx.strokeRect(x + 0.5, sy + 0.5, sq - 1, sq - 1); ctx.restore();
        text(ctx, k, x + sq / 2, sy + sq / 2 + 0.5, v > 0.45 ? "#ffffff" : MUTED, 11, "center", 700);
      });
      // the gradient each positive cell sends back into the backbone
      if (H.on) TRAIN_IDS.filter((k) => H.tg[k] > 0).forEach((k, j, arr) => {
        const u = f.reduce ? 0.5 : ((t * 0.55 + j / arr.length) % 1);
        const x = lerp(hx, bx, u), y = lerp(H.cy, cyB + (H.cy < cyB ? -10 : 10), u);
        disc(ctx, x, y, 4.2, H.col, "#ffffff", 1.2);
      });
    });
    const nSig = (useM ? TRAIN_IDS.filter((k) => tM[k] > 0).length : 0) + (useO ? 1 : 0);
    const sigText = mode === 2 ? fill(T.sig2, { a: "3", b: "1" }) : fill(T.sig, { n: String(nSig) });
    tag(ctx, sigText, tx, cyO + (wide ? 76 : 66), INK, wide ? 13 : 12.5, "left", 700);

    // inference (right or below)
    const ix = wide ? 500 : 12, iw = wide ? w - 520 : w - 24, iy = wide ? 26 : cyO + 104;
    if (wide) seg(ctx, 480, 14, 480, h - 120, "rgba(15,23,42,0.08)", 1);
    tag(ctx, T.infer, ix, iy, INK, 14, "left", 800);
    const cy = iy + 46, bw = wide ? 104 : 88;
    const x1 = ix + bw / 2, x2 = x1 + bw + (wide ? 24 : 14), x3 = x2 + bw + (wide ? 24 : 14);
    block(ctx, x1, cy, bw, 44, T.backbone, T.neck, C_BG, true);
    block(ctx, x2, cy, bw, 44, useO ? T.o2o : T.o2m, mode === 2 ? T.only : "", useO ? C_CUP : C_OUT, true);
    block(ctx, x3, cy, bw, 44, T.nms, useO ? T.noNms : T.nmsWork, C_BAD, !useO);
    arrowTo(ctx, x1 + bw / 2 + 2, cy, x2 - bw / 2 - 3, cy, MUTED);
    arrowTo(ctx, x2 + bw / 2 + 2, cy, x3 - bw / 2 - 3, cy, useO ? "rgba(15,23,42,0.2)" : MUTED);
    if (mode === 2) tag(ctx, T.dropped, x2, cy - 34, C_OUT, 11.5, "center", 700);
    const ps = wide ? Math.min(230, h - 78 - 40 - (cy + 40)) : Math.min(w - 120, 190);
    const L: PicL = { px: wide ? ix + (iw - ps) / 2 : (w - ps) / 2, py: cy + 40, s: ps };
    arrowTo(ctx, L.px + ps / 2, cy + 24, L.px + ps / 2, L.py - 4, MUTED);
    pic(ctx, L, { loading: T.loading, grid: 0.16 });
    const sc = useO ? O2O_SCORE : O2M_SCORE, ids: CellId[] = ["A", "B", "C", "D", "E"], fire = ids.filter((k) => sc[k] > SCORE_MIN);
    const gone = useO ? [] : ["B", "C"];
    boxes(ctx, L, [
      ...fire.filter((k) => gone.includes(k)).map((k): TagBox => ({ box: BOXES[k], color: C_BAD, lw: 1.2, dash: [4, 4], alpha: 0.8 })),
      ...fire.filter((k) => !gone.includes(k)).map((k): TagBox => ({ box: BOXES[k], color: k === "E" ? C_CUP : C_OUT, lw: 2.2, tag: k, at: k === "A" ? "br" : "tl" })),
    ], 11);

    // results: latency (T4) and AP, from Table 3
    const row = [V10_TABLE3.o2m, V10_TABLE3.o2o, V10_TABLE3.dual][mode];
    const ry = wide ? h - 78 : L.py + ps + 34, rx = wide ? 20 : 12, rw = wide ? w - 40 : w - 24;
    const lx = rx + (wide ? 118 : 0), lw = wide ? rw - 118 - 170 : rw - 70, ly = wide ? ry : ry + 20;
    tag(ctx, T.lat, rx, ry, MUTED, 12, "left", 700);
    const k = lw / 7.5;
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(lx, ly - 7 + (wide ? 0 : 0), lw, 14); ctx.restore();
    if (mode === 0) {
      ctx.save(); ctx.fillStyle = rgba(C_BG, 0.75); ctx.fillRect(lx, ly - 7, NET_F * k, 14); ctx.fillStyle = rgba(C_BAD, 0.7); ctx.fillRect(lx + NET_F * k, ly - 7, POST * k, 14); ctx.restore();
      if (wide) { text(ctx, T.net, lx + (NET_F * k) / 2, ly, "#ffffff", 11, "center", 700); text(ctx, T.post, lx + NET_F * k + (POST * k) / 2, ly, "#ffffff", 11, "center", 700); }
    } else { ctx.save(); ctx.fillStyle = rgba(C_BG, 0.75); ctx.fillRect(lx, ly - 7, row.lat * k, 14); ctx.restore(); }
    tag(ctx, `${n2(row.lat)} ms`, lx + row.lat * k + 8, ly, INK, 13.5, "left", 800);
    const ay = wide ? ry + 34 : ly + 34;
    tag(ctx, T.ap, rx, ay, MUTED, 12, "left", 700);
    tag(ctx, `${fmt(row.ap, 1)} AP`, rx + (wide ? 118 : 90), ay, INK, 16, "left", 800);
    const d = row.ap - V10_TABLE3.o2m.ap;
    if (mode > 0) tag(ctx, `${T.vsO2m} ${fmt(d, 1)}`, rx + (wide ? 210 : 180), ay, d < -1 ? C_BAD : MUTED, 12.5, "left", 700);
    tag(ctx, T.src, rx + rw, ay + (wide ? 0 : 24), MUTED, 11.5, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={470} hm={760}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.modeLabel}>
        <span>{T.modeLabel}</span>
        {T.modes.map((n, i) => <button key={n} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · Scale α and β together: the o2o contours stay on the o2m ones    */
/* ------------------------------------------------------------------ */

const R_SNAP = [0.5, 1, 2];
function table4(a: number, b: number) { return V10_TABLE4.find((r) => Math.abs(r.a - a) < 1e-6 && Math.abs(r.b - b) < 1e-6)?.ap; }

export function ConsistFig() {
  const T = yoloFig.consist;
  const [broken, setBroken] = useState(false);
  const r = useRef(1);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, rv = r.current;
    const a = broken ? 0.5 : ALPHA * rv, b = broken ? 2 : BETA * rv;
    const o2m = assignO2M(), o2o = assignO2O(a, b), winM = o2m.pos[0], winO = o2o.pos[0] as TrainId;
    const P = wide ? plotOf(64, 44, 400, h - 150) : plotOf(46, 36, w - 70, 250);
    axes(ctx, P, T.xName, T.yName);
    TRAIN_IDS.forEach((k) => contour(ctx, P, metric(k), ALPHA, BETA, k === winM ? C_OUT : rgba(C_OUT, 0.45), k === winM ? 3 : 1.6));
    TRAIN_IDS.forEach((k) => contour(ctx, P, metric(k, a, b), a, b, k === winO ? C_CUP : rgba(C_CUP, 0.6), k === winO ? 2.2 : 1.4, [6, 5]));
    points(ctx, P, null, [{ id: winM as TrainId, color: C_OUT }, { id: winO, color: C_CUP }]);
    // readouts, starting with the legend: each head's metric and its winner
    const rx = wide ? P.x + P.w + 44 : 18, rw = wide ? w - rx - 24 : w - 36;
    let y = wide ? 40 : P.y + P.h + 56;
    const same = winO === winM;
    seg(ctx, rx, y, rx + 24, y, C_OUT, 2.8);
    tag(ctx, `${T.o2m}  α 0.5 · β 6`, rx + 32, y, C_OUT, 13, "left", 700);
    tag(ctx, `${T.first} ${winM}`, rx + rw, y, C_OUT, 14, "right", 800);
    y += wide ? 26 : 24;
    seg(ctx, rx, y, rx + 24, y, C_CUP, 2.4, [6, 5]);
    tag(ctx, `${T.o2o}  α ${fmt(a, 2)} · β ${fmt(b, 1)}`, rx + 32, y, C_CUP, 13, "left", 700);
    tag(ctx, `${T.first} ${winO}`, rx + rw, y, C_CUP, 14, "right", 800);
    y += wide ? 32 : 28;
    tag(ctx, same ? T.same : T.differ, rx, y, same ? C_GT : C_BAD, 13.5, "left", 800);
    y += wide ? 32 : 26;
    tag(ctx, T.gap, rx, y, MUTED, 12, "left", 700);
    tag(ctx, n2(gap(o2m, o2o)), rx + rw, y, same ? INK : C_BAD, wide ? 22 : 18, "right", 800);
    y += wide ? 34 : 28;
    tag(ctx, T.mO2o, rx, y, MUTED, 12, "left", 700);
    y += 22;
    const ms = TRAIN_IDS.map((k) => metric(k, a, b)), top = Math.max(...ms);
    TRAIN_IDS.forEach((k, i) => {
      const yy = y + i * (wide ? 24 : 21);
      tag(ctx, k, rx, yy, k === winO ? C_CUP : INK, 13, "left", 800);
      hbar(ctx, rx + 20, yy - 5, rw - 20 - 66, 10, ms[i] / top, k === winO ? C_CUP : rgba(C_CUP, 0.35));
      tag(ctx, sig(ms[i]), rx + rw, yy, k === winO ? C_CUP : MUTED, 12, "right", 700);
    });
    y += 4 * (wide ? 24 : 21) + 10;
    const ap = table4(a, b);
    tag(ctx, ap === undefined ? T.noAp : `${T.ap} ${fmt(ap, 1)} AP`, rx, y, ap === undefined ? MUTED : ap < 44 ? C_BAD : INK, 12.5, "left", 700);

    // r, the factor on both α and β
    const kx = wide ? P.x : 30, kw = wide ? P.w - 80 : w - 130, ky = wide ? h - 38 : h - 34;
    ctx.save(); ctx.globalAlpha = broken ? 0.35 : 1;
    track(ctx, broken ? { ...f, add: () => undefined } : f, {
      id: "r", x: kx, y: ky, w: kw, min: 0.25, max: 3, value: rv, color: C_CUP, t, hint: broken ? undefined : T.hint, hintDy: -40,
      ticks: R_SNAP.map((v) => ({ v, label: String(v), color: C_CUP, up: false, strong: v === 1 })),
      onMove: (nv) => { const s = R_SNAP.find((q) => Math.abs(q - nv) < 0.07); r.current = s ?? Math.round(nv * 20) / 20; },
    });
    ctx.restore();
    tag(ctx, `r = ${fmt(rv, 2)}`, kx + kw + 24, ky, broken ? MUTED : C_CUP, 14, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={410} hm={690}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.ruleLabel}>
        <span>{T.ruleLabel}</span>
        <button type="button" className={broken ? "" : "on"} onClick={() => setBroken(false)}>{T.keep}</button>
        <button type="button" className={broken ? "on" : ""} onClick={() => setBroken(true)}>{T.break}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · The roadmap on FLOPs × latency: one drop, then a long slide      */
/* ------------------------------------------------------------------ */

export function RoadFig() {
  const T = yoloFig.road;
  const [model, setModel] = useState(0);
  const step = useRef(1);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, road = model === 0 ? V10_ROAD_S : V10_ROAD_M, k = step.current, cur = road[k];
    const xMax = model === 0 ? 32 : 85, yMax = model === 0 ? 7.5 : 10;
    const px = wide ? 70 : 52, py = 34, pw = wide ? 470 : w - 70, ph = wide ? h - 110 : 250;
    const Xf = (v: number) => px + (v / xMax) * pw, Yl = (v: number) => py + ph - (v / yMax) * ph;
    // axes
    ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = "rgba(15,23,42,0.07)"; ctx.beginPath();
    const xs = model === 0 ? [10, 20, 30] : [20, 40, 60, 80], ys = model === 0 ? [2, 4, 6] : [2, 4, 6, 8, 10];
    xs.forEach((v) => { ctx.moveTo(Xf(v), py); ctx.lineTo(Xf(v), py + ph); });
    ys.forEach((v) => { ctx.moveTo(px, Yl(v)); ctx.lineTo(px + pw, Yl(v)); });
    ctx.stroke();
    ctx.strokeStyle = "rgba(15,23,42,0.3)"; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + ph); ctx.lineTo(px + pw, py + ph); ctx.stroke(); ctx.restore();
    xs.forEach((v) => text(ctx, String(v), Xf(v), py + ph + 13, MUTED, 11, "center", 600));
    ys.forEach((v) => text(ctx, String(v), px - 6, Yl(v), MUTED, 11, "right", 600));
    text(ctx, "0", px - 6, py + ph, MUTED, 11, "right", 600);
    tag(ctx, T.xName, px + pw, py + ph + 32, MUTED, 12, "right", 700);
    tag(ctx, T.yName, px + 4, py - 14, MUTED, 12, "left", 700);
    // what FLOPs alone would predict from the NMS-free point
    const f1 = road[1];
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    seg(ctx, Xf(0), Yl(0), Xf(xMax), Yl((f1.lat / f1.flops) * xMax), rgba(C_CUP, 0.55), 1.4, [6, 5]);
    ctx.restore();
    const lineAt = f1.flops * 0.55;
    tag(ctx, T.prop, Xf(lineAt) + 6, Yl((f1.lat / f1.flops) * lineAt) + 16, C_CUP, 12, "left", 700);
    // the path
    road.forEach((p, i) => { if (i > 0) seg(ctx, Xf(road[i - 1].flops), Yl(road[i - 1].lat), Xf(p.flops), Yl(p.lat), i <= k ? rgba(C_OUT, 0.8) : "rgba(15,23,42,0.18)", i <= k ? 2.4 : 1.4); });
    road.forEach((p, i) => {
      const x = Xf(p.flops), y = Yl(p.lat), on = i === k;
      disc(ctx, x, y, on ? 7.5 : 5, on ? C_OUT : i < k ? rgba(C_OUT, 0.55) : "#ffffff", on ? "#ffffff" : INK, 1.4);
      const off = [[12, 0], [12, 0], [0, -17], [0, 19], [0, -17], [0, -33]][i];
      tag(ctx, String(i + 1), x + off[0], y + off[1], on ? C_OUT : MUTED, 12.5, off[0] ? "left" : "center", 800);
      if (i !== k) f.add({ id: `p${i}`, x, y, r: 16, tap: () => { step.current = i; } });
    });
    const cx = Xf(cur.flops), cy = Yl(cur.lat);
    grip(ctx, cx, cy, C_OUT, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, cx - 8, cy + 34, C_OUT, 12, "right", 700);
    f.add({ id: "drag", x: cx, y: cy, r: 24, move: (mx, my) => {
      let best = 0, bd = Infinity;
      road.forEach((p, i) => { const d = Math.hypot(Xf(p.flops) - mx, Yl(p.lat) - my); if (d < bd) { bd = d; best = i; } });
      step.current = best;
    } });

    // readouts
    const rx = wide ? px + pw + 44 : 16, rw = wide ? w - rx - 24 : w - 32;
    let y = wide ? 46 : py + ph + 60;
    const name = model === 1 && k === road.length - 1 ? T.lastM : T.steps[k];
    tag(ctx, `${k + 1}. ${name}`, rx, y, C_OUT, wide ? 15 : 14, "left", 800);
    y += wide ? 32 : 26;
    const cells: [string, string][] = [[T.params, `${fmt(cur.params, 1)}M`], [T.flops, `${fmt(cur.flops, 1)}G`], [T.lat, `${n2(cur.lat)} ms`], [T.apName, fmt(cur.ap, 1)]];
    cells.forEach(([nm, v], i) => {
      const cxx = rx + (i % 2) * (rw / 2), cyy = y + Math.floor(i / 2) * (wide ? 46 : 40);
      tag(ctx, nm, cxx, cyy, MUTED, 12, "left", 700);
      tag(ctx, v, cxx, cyy + 20, INK, wide ? 18 : 16, "left", 800);
    });
    y += wide ? 100 : 86;
    if (k >= 2) {
      const base = road[1];
      tag(ctx, T.since2, rx, y, MUTED, 12, "left", 700);
      y += 22;
      const parts = [[T.params, change(base.params, cur.params)], [T.flops, change(base.flops, cur.flops)], [T.lat, change(base.lat, cur.lat)]] as const;
      parts.forEach(([nm, v], i) => tag(ctx, `${nm} ${v > 0 ? "+" : "−"}${fmt(Math.abs(v), 1)}%`, rx + i * (rw / 3), y, nm === T.lat ? C_CUP : C_GT, 13, "left", 800));
    } else if (k === 1) {
      tag(ctx, T.since1, rx, y, MUTED, 12, "left", 700);
      y += 22;
      tag(ctx, `${T.lat} −${fmt(-change(road[0].lat, cur.lat), 1)}% · ${T.flops} ±0`, rx, y, C_GT, 13, "left", 800);
    }
    if (wide) {
      y += 46;
      road.forEach((_, i) => tag(ctx, `${i + 1}. ${model === 1 && i === road.length - 1 ? T.lastM : T.steps[i]}`, rx, y + i * 21, i === k ? C_OUT : MUTED, 12, "left", i === k ? 800 : 600));
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={530}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.modelLabel}>
        <span>{T.modelLabel}</span>
        {T.models.map((n, i) => <button key={n} type="button" className={model === i ? "on" : ""} onClick={() => setModel(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Which branch's errors cost more AP?                               */
/* ------------------------------------------------------------------ */

export function HeadFig() {
  const T = yoloFig.head;
  const [which, setWhich] = useState(0);
  const shown = useRef<number>(V10_TABLE6.base.ap);
  const last = useRef(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const dt = Math.min(0.1, t - last.current); last.current = t;
    const B6 = V10_TABLE6.base, target = which === 0 ? B6.ap : which === 1 ? B6.woC : B6.woR;
    shown.current = f.reduce ? target : approach(shown.current, target, dt, 5);
    const wide = w >= 620;
    // the head: one feature in, two branches out, drawn with width ∝ FLOPs
    const hx = wide ? 24 : 14, hy = wide ? 60 : 54, unit = wide ? 44 : 34;
    tag(ctx, T.headName, hx, hy - 30, INK, 14, "left", 800);
    const bh = wide ? 64 : 54, gy = wide ? 30 : 24;
    const br = [
      { name: T.cls, sub: `${fmt(V8S_HEADS.cls.flops, 2)} GFLOPs · ${fmt(V8S_HEADS.cls.params, 2)}M`, flops: V8S_HEADS.cls.flops, col: C_OUT, on: which === 1 },
      { name: T.reg, sub: `${fmt(V8S_HEADS.reg.flops, 2)} GFLOPs · ${fmt(V8S_HEADS.reg.params, 2)}M`, flops: V8S_HEADS.reg.flops, col: C_CUP, on: which === 2 },
    ];
    br.forEach((b, i) => {
      const y = hy + i * (bh + gy), bw = b.flops * unit;
      ctx.save(); ctx.fillStyle = rgba(b.col, b.on ? 0.3 : 0.14); ctx.fillRect(hx, y, bw, bh); ctx.strokeStyle = b.col; ctx.lineWidth = b.on ? 2.4 : 1.4; ctx.strokeRect(hx + 0.5, y + 0.5, bw - 1, bh - 1); ctx.restore();
      const inside2 = textWidth(ctx, b.name, 13, 800) + 16 < bw;
      tag(ctx, b.name, inside2 ? hx + 10 : hx + bw + 10, y + bh / 2 - 9, b.col, 13, "left", 800);
      tag(ctx, b.on ? T.swapped : b.sub, inside2 ? hx + 10 : hx + bw + 10, y + bh / 2 + 10, b.on ? C_GT : MUTED, b.on ? 12 : 11.5, "left", b.on ? 800 : 600);
    });
    tag(ctx, fill(T.ratio, { f: fmt(V8S_HEADS.cls.flops / V8S_HEADS.reg.flops, 1), p: fmt(V8S_HEADS.cls.params / V8S_HEADS.reg.params, 1) }), hx, hy + 2 * bh + gy + 26, MUTED, 12, "left", 700);

    // AP
    const ax = wide ? w * 0.56 : 14, aw = wide ? w - ax - 30 : w - 28, ay = wide ? 76 : hy + 2 * bh + gy + 92;
    tag(ctx, T.apHead, ax, ay - 34, INK, 14, "left", 800);
    const k = aw / 70, v = shown.current;
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(ax, ay, aw, 26); ctx.fillStyle = rgba(C_BG, 0.65); ctx.fillRect(ax, ay, B6.ap * k, 26);
    if (v > B6.ap + 0.05) { ctx.fillStyle = rgba(which === 1 ? C_OUT : C_CUP, 0.75); ctx.fillRect(ax + B6.ap * k, ay, (v - B6.ap) * k, 26); }
    ctx.restore();
    text(ctx, fmt(B6.ap, 1), ax + B6.ap * k - 8, ay + 13, "#ffffff", 12, "right", 800);
    [0, 20, 40, 60].forEach((q) => text(ctx, String(q), ax + q * k, ay + 40, MUTED, 11, "center", 600));
    tag(ctx, `${fmt(v, 1)} AP`, ax, ay + 72, INK, wide ? 26 : 22, "left", 800);
    if (which > 0) tag(ctx, `+${fmt(target - B6.ap, 1)}`, ax + (wide ? 130 : 116), ay + 72, which === 1 ? C_OUT : C_CUP, wide ? 18 : 16, "left", 800);
    tag(ctx, T.say[which], ax, ay + 104, MUTED, 12.5, "left", 700);
    tag(ctx, T.src, ax, ay + 128, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={440}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.label}>
        <span>{T.label}</span>
        {T.opts.map((n, i) => <button key={n} type="button" className={which === i ? "on" : ""} onClick={() => setWhich(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Decoupled downsampling: slide C                                   */
/* ------------------------------------------------------------------ */

const DS_H = 80;
export function DownFig() {
  const T = yoloFig.down;
  const lc = useRef(6);   // log2 C
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, C = Math.round(2 ** lc.current), d = downCost(DS_H, DS_H, C);
    const x0 = wide ? 200 : 16, bw = wide ? w - x0 - 150 : w - 96, y0 = wide ? 52 : 60;
    const kk = bw / d.regular, M = (v: number) => `${fmt(v / 1e6, 1)}M`;
    const rows = [
      { name: T.reg, sub: T.regSub, parts: [{ v: d.regular, col: C_BAD }] },
      { name: T.dec, sub: T.decSub, parts: [{ v: d.point, col: C_OUT }, { v: d.depth, col: C_CUP }] },
    ];
    rows.forEach((r, i) => {
      const y = y0 + i * (wide ? 74 : 92);
      const lx = wide ? 20 : x0, ly = wide ? y + 2 : y - 30;
      tag(ctx, r.name, lx, ly - 8, INK, 13.5, "left", 800);
      tag(ctx, r.sub, lx, ly + 11, MUTED, 11.5, "left", 600);
      let cx = x0;
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x0, y - 12, bw, 26); ctx.restore();
      r.parts.forEach((p) => { ctx.save(); ctx.fillStyle = rgba(p.col, 0.6); ctx.fillRect(cx, y - 12, Math.max(1.5, p.v * kk), 26); ctx.restore(); cx += p.v * kk; });
      tag(ctx, M(r.parts.reduce((s, p) => s + p.v, 0)), Math.min(cx + 8, x0 + bw + 8), y + 1, INK, 13, "left", 800);
    });
    const ly = y0 + (wide ? 74 : 92) + 30;
    seg(ctx, x0, ly, x0 + 14, ly, C_OUT, 8); tag(ctx, T.pw, x0 + 22, ly, C_OUT, 12, "left", 700);
    const lx2 = x0 + 22 + textWidth(ctx, T.pw, 12, 700) + 20;
    seg(ctx, lx2, ly, lx2 + 14, ly, C_CUP, 8); tag(ctx, T.dw, lx2 + 22, ly, C_CUP, 12, "left", 700);
    // readouts and the C line
    const ry = ly + (wide ? 40 : 36);
    tag(ctx, T.ratio, x0, ry, MUTED, 12, "left", 700);
    tag(ctx, `× ${n2(d.ratio)}`, x0 + (wide ? 150 : 130), ry, INK, 18, "left", 800);
    tag(ctx, T.pRatio, x0 + (wide ? 280 : 0), ry + (wide ? 0 : 30), MUTED, 12, "left", 700);
    tag(ctx, `× ${n2(d.paramRatio)}`, x0 + (wide ? 420 : 130), ry + (wide ? 0 : 30), INK, 18, "left", 800);
    const ty = h - 36, tx = wide ? x0 : 30, tw = wide ? bw : w - 60;
    track(ctx, f, {
      id: "c", x: tx, y: ty, w: tw, min: 4, max: 9, value: lc.current, color: C_OUT, t, hint: T.hint, hintDy: -40,
      ticks: [16, 32, 64, 128, 256, 512].map((c) => ({ v: Math.log2(c), label: String(c), color: c === 64 ? INK : MUTED, strong: c === 64 })),
      onMove: (nv) => { lc.current = clamp(Math.round(nv * 4) / 4, 4, 9); },
    });
    if (wide) tag(ctx, `C = ${C} · H = W = ${DS_H}`, tx + tw, ty - 26, C_OUT, 13, "right", 800);
    else tag(ctx, `C = ${C} · H = W = ${DS_H}`, x0, ry + 60, C_OUT, 13, "left", 800);
  });
  return <Figure canvasRef={ref} props={props} h={330} hm={380} />;
}
