"use client";

/** Efficiency essay figures for 04 (same MACs, other layer), 05 (batch), 06 (RepViT), 07 (YOLOv10), 08 (shortcut). */

import { useRef, useState } from "react";
import {
  BATCH_ALL, BRANCH, DEVICE, L1, L4, N_MAX, REPVIT_TABLE, REP_SAME_MACS, REP_TIE, STAGE_C, STAGE_COST, STAGE_RATIO, STAGE_SIDE,
  YOLO_PAIRS, YOLO_TABLE, cost, yoloChange, yoloRow, type RepRow,
} from "./eff-math";
import { COL, INK, MUTED, chip, clamp, disc, grip, lerp, rgba, seg, tag, text, textWidth, useFig } from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { effFig } from "./eff-essay-copy";
import { C, RX, RY, follow, hatch, int, logMap, mb, ridgeMark, roofBox, roofGrid, roofLine, signedPct, times, tween, us } from "./eff-figkit";

const PEAK = DEVICE.peak, BW = DEVICE.bw;

function track(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x, y, w, h); ctx.restore();
}
function box(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  if (w <= 0) return;
  ctx.save(); ctx.fillStyle = color; ctx.fillRect(x, y, w, h); ctx.restore();
}

/* ------------------------------------------------------------------ */
/* 04 · Through the four stages: MACs stay, the rest come apart          */
/* ------------------------------------------------------------------ */

const STAGE_LINES = [
  { key: "params" as const, color: C.par },
  { key: "macs" as const, color: C.cmp },
  { key: "acts" as const, color: C.mem },
  { key: "time" as const, color: C.time },
];

/** An oblique box: front face side × side, depth receding up and to the right. */
function mapBox(ctx: Ctx, x: number, y: number, side: number, depth: number) {
  const dx = depth * 0.62, dy = depth * 0.46;
  ctx.save();
  ctx.fillStyle = rgba(C.mem, 0.12);
  ctx.beginPath(); ctx.moveTo(x, y - side); ctx.lineTo(x + dx, y - side - dy); ctx.lineTo(x + side + dx, y - side - dy); ctx.lineTo(x + side, y - side); ctx.closePath(); ctx.fill();
  ctx.fillStyle = rgba(C.mem, 0.2);
  ctx.beginPath(); ctx.moveTo(x + side, y - side); ctx.lineTo(x + side + dx, y - side - dy); ctx.lineTo(x + side + dx, y - dy); ctx.lineTo(x + side, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = rgba(C.mem, 0.3); ctx.fillRect(x, y - side, side, side);
  ctx.strokeStyle = rgba(C.mem, 0.9); ctx.lineWidth = 1.4;
  ctx.strokeRect(x, y - side, side, side);
  ctx.beginPath();
  ctx.moveTo(x, y - side); ctx.lineTo(x + dx, y - side - dy); ctx.lineTo(x + side + dx, y - side - dy); ctx.lineTo(x + side + dx, y - dy); ctx.lineTo(x + side, y);
  ctx.moveTo(x + side, y - side); ctx.lineTo(x + side + dx, y - side - dy);
  ctx.stroke();
  ctx.restore();
}

export function StagesFig() {
  const T = effFig.stages;
  const [st, setSt] = useState(0);
  const tw = useRef({ H: tween(56), C: tween(64), x: tween(0) });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, k = tw.current;
    const Hs = follow(k.H, STAGE_SIDE[st], t, F.reduce), Cs = follow(k.C, STAGE_C[st], t, F.reduce), xs = follow(k.x, st, t, F.reduce);
    const cst = STAGE_COST[st], ratio = STAGE_RATIO[st];
    // the feature map as a box: face = positions, depth = channels
    const k1 = wide ? 2.2 : 1.35, k2 = wide ? 0.25 : 0.16;
    const bx = wide ? 30 : 18, by = wide ? 236 : 196;
    mapBox(ctx, bx, by, Hs * k1, Cs * k2);
    tag(ctx, `${STAGE_SIDE[st]}×${STAGE_SIDE[st]}×${STAGE_C[st]}`, bx, by + 18, INK, 13.5, "left", 800);
    tag(ctx, `${T.uses} ${int(ratio.uses)}`, bx, by + 38, MUTED, wide ? 12 : 11, "left", 700);
    // the ratio chart
    const cx0 = wide ? w * 0.33 : 40, cx1 = wide ? w * 0.6 : w - 78, cy0 = wide ? 36 : 292, cy1 = wide ? h - 72 : h - 64;
    const cxs = cx0 + 26, sx = (i: number) => lerp(cxs, cx1, i / 3), sy = (r: number) => logMap(r, 1 / 8, 64, cy1, cy0);
    [1 / 8, 1, 8, 64].forEach((r) => {
      seg(ctx, cx0, sy(r), cx1, sy(r), r === 1 ? "rgba(15,23,42,0.25)" : "rgba(15,23,42,0.07)", 1);
      text(ctx, times(r), cx0 - 6, sy(r), MUTED, 11, "right", 600);
    });
    T.names.forEach((s, i) => text(ctx, s, sx(i), cy1 + 14, i === st ? INK : MUTED, 11.5, "center", i === st ? 800 : 600));
    const curX = lerp(cxs, cx1, xs / 3);
    seg(ctx, curX, cy0 - 6, curX, cy1 + 4, rgba(INK, 0.35), 1.5, [4, 3]);
    [3, 0, 1, 2].map((i) => STAGE_LINES[i]).forEach((L) => {
      const pts = STAGE_RATIO.map((r, i) => [sx(i), sy(r[L.key])]);
      ctx.save(); ctx.lineWidth = L.key === "time" ? 6 : 2.6; ctx.lineJoin = "round";
      ctx.strokeStyle = L.color;
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      ctx.restore();
      pts.forEach(([x, y], i) => disc(ctx, x, y, i === st ? 5.5 : 3.5, i === st ? L.color : "#ffffff", L.color, 2));
      const [ex, ey] = pts[3];
      const dyl = L.key === "time" ? -9 : L.key === "macs" ? 9 : 0;
      tag(ctx, T.lines[STAGE_LINES.indexOf(L)], ex + 10, ey + dyl, L.color, 12, "left", 800);
    });
    const gy = cy1 + 36;
    seg(ctx, curX, cy1 + 4, curX, gy - 12, rgba(INK, 0.35), 1.5, [4, 3]);
    grip(ctx, curX, gy, INK, t, F.fresh && !F.reduce);
    if (F.fresh && st === 0) tag(ctx, T.hint, curX + 20, gy, INK, 12, "left", 700);
    F.add({
      id: "scrub", x: (cx0 + cx1) / 2, y: (cy0 + cy1 + 50) / 2, w: cx1 - cx0 + 60, hh: cy1 - cy0 + 60,
      move: (px) => { const ns = clamp(Math.round(((px - cxs) / (cx1 - cxs)) * 3), 0, 3); if (ns !== st) setSt(ns); },
    });
    // readouts under the box: each count against layer1
    const vals = [times(ratio.params), times(ratio.macs), times(ratio.acts), times(ratio.time)];
    if (wide) {
      STAGE_LINES.forEach((L, i) => {
        const y = 300 + Math.floor(i / 2) * 26, x = bx + (i % 2) * 118;
        tag(ctx, `${T.lines[i]} ${vals[i]}`, x, y, L.color, 12.5, "left", 800);
      });
      tag(ctx, `${T.timeIs} ${us(cst.time)}`, bx, 352, MUTED, 12, "left", 700);
    } else {
      let x = 16;
      STAGE_LINES.forEach((L, i) => {
        const s = `${T.lines[i]} ${vals[i]}`;
        tag(ctx, s, x, 256, L.color, 11.5, "left", 800);
        x += textWidth(ctx, s, 11.5, 800) + 12;
      });
    }
    // the same layer on the roofline
    const R = wide ? roofBox(w * 0.7 + 28, 36, w - w * 0.7 - 46, h - 96) : roofBox(w / 2 + 34, 30, w / 2 - 46, 150);
    roofGrid(ctx, R, T.rx, T.ry, true);
    roofLine(ctx, R, PEAK, BW, 1, 2.6);
    ridgeMark(ctx, R, PEAK, BW, `${T.ridge} 100`, "left");
    STAGE_COST.forEach((c, i) => {
      if (i === st) return;
      const x = RX(R, c.intensity), y = RY(R, Math.min(PEAK, BW * c.intensity));
      disc(ctx, x, y, 3.5, "#ffffff", rgba(INK, 0.4), 1.4);
    });
    const lo = Math.floor(xs), hi = Math.min(3, lo + 1), f = xs - lo;
    const Ii = Math.exp(lerp(Math.log(STAGE_COST[lo].intensity), Math.log(STAGE_COST[hi].intensity), f));
    const px = RX(R, Ii), py = RY(R, Math.min(PEAK, BW * Ii)), memb = cst.bound === "memory";
    disc(ctx, px, py, 7, memb ? C.mem : C.cmp, "#ffffff", 2);
    tag(ctx, `I = ${cst.intensity.toFixed(1)}`, R.x + 8, R.y + 29, INK, 11.5, "left", 800);
    tag(ctx, memb ? T.mb : T.cb, R.x + 8, R.y + 12, memb ? C.mem : C.cmp, 11.5, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={540}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.stage}>
        {T.names.map((s, i) => <button key={s} type="button" className={st === i ? "on" : ""} onClick={() => setSt(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05a · Batch: the weights come once, the maps come per image          */
/* ------------------------------------------------------------------ */

const LANE_N = 8, LANE_T = 500;

export function LanesFig() {
  const T = effFig.lanes;
  const [n, setN] = useState(1);
  const [li, setLi] = useState(1);
  const tw = useRef({ c: tween(0), m: tween(0), w: tween(0) });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, s = li === 0 ? L1 : L4, cs = cost(s, n), one = cost(s, 1), r = BATCH_ALL[li][n - 1];
    const perC = one.compute, wMem = (cs.wBytes / BW) * 1e6, perM = (one.aBytes / BW) * 1e6;
    const cT = follow(tw.current.c, cs.compute, t, F.reduce), mT = follow(tw.current.m, cs.memory, t, F.reduce), wT = follow(tw.current.w, wMem, t, F.reduce);
    const ax0 = wide ? 150 : 16, ax1 = wide ? w * 0.68 : w - 16, X = (v: number) => ax0 + (Math.min(v, LANE_T) / LANE_T) * (ax1 - ax0);
    const lh = wide ? 32 : 26, y1 = wide ? 58 : 58, y2 = wide ? 122 : 124, ya = y2 + lh + 16;
    if (wide) {
      tag(ctx, T.compute, 24, y1 + lh / 2, C.cmp, 14, "left", 800);
      tag(ctx, T.memory, 24, y2 + lh / 2, C.mem, 14, "left", 800);
    } else {
      tag(ctx, T.compute, ax0, y1 - 11, C.cmp, 12.5, "left", 800);
      tag(ctx, T.memory, ax0, y2 - 11, C.mem, 12.5, "left", 800);
    }
    track(ctx, ax0, y1, ax1 - ax0, lh);
    track(ctx, ax0, y2, ax1 - ax0, lh);
    // one block of computing per image
    const nc = cT / perC;
    for (let i = 0; i < Math.ceil(nc - 1e-6); i++) {
      const a = X(i * perC), b = X(Math.min(nc, i + 1) * perC);
      box(ctx, a, y1, b - a - (b - a > 4 ? 1.5 : 0), lh, i % 2 ? rgba(C.cmp, 0.78) : C.cmp);
    }
    // the weights once, then a sliver of feature maps per image
    box(ctx, ax0, y2, X(wT) - ax0 - 1, lh, C.memW);
    const nm = Math.max(0, (mT - wT) / perM);
    for (let i = 0; i < Math.ceil(nm - 1e-6); i++) {
      const a = X(wT + i * perM), b = X(wT + Math.min(nm, i + 1) * perM);
      box(ctx, a, y2, Math.max(0.8, b - a - (b - a > 4 ? 1 : 0)), lh, i % 2 ? C.memOut : C.memIn);
    }
    if (X(wT) - ax0 > textWidth(ctx, T.weights, 12, 700) + 12) text(ctx, T.weights, ax0 + (X(wT) - ax0) / 2, y2 + lh / 2, "#ffffff", 12, "center", 700);
    const end = Math.max(cs.compute, cs.memory), xe = X(Math.max(cT, mT));
    if (cs.memory > cs.compute + 0.05) {
      hatch(ctx, X(cT), y1, X(mT) - X(cT), lh, rgba(C.cmp, 0.45));
    } else if (cs.compute > cs.memory + 0.05) {
      hatch(ctx, X(mT), y2, X(cT) - X(mT), lh, rgba(C.mem, 0.4));
    }
    seg(ctx, xe, y1 - 10, xe, y2 + lh + 6, INK, 2, [5, 4]);
    tag(ctx, `${T.lat} ${us(end)}`, xe, y1 - (wide ? 20 : 26), INK, 13, xe > ax1 - 70 ? "right" : xe < ax0 + 70 ? "left" : "center", 800);
    const hx = X(cs.compute), hy = y1 + lh / 2;
    grip(ctx, hx, hy, C.cmp, t, F.fresh && !F.reduce);
    if (F.fresh) tag(ctx, T.hint, hx + 22, wide ? (y1 + lh + y2) / 2 : y1 - 11, C.cmp, 12, "left", 700);
    F.add({
      id: "n", x: hx, y: hy, r: 24,
      move: (px) => { const nn = clamp(Math.round((((px - ax0) / (ax1 - ax0)) * LANE_T) / perC), 1, LANE_N); if (nn !== n) setN(nn); },
    });
    for (let v = 0; v <= LANE_T; v += 100) {
      const x = X(v);
      seg(ctx, x, ya - 6, x, ya - 1, rgba(INK, 0.4), 1);
      text(ctx, v === LANE_T ? `${v} µs` : String(v), x, ya + 7, MUTED, 11.5, v === LANE_T ? "right" : "center", 600);
    }
    // legend of the memory lane
    const ly = ya + 28;
    [[T.weights, C.memW], [T.maps, C.memIn]].forEach(([s2, col], i) => {
      const lx = ax0 + i * (wide ? 110 : 96);
      box(ctx, lx, ly - 6, 12, 12, col);
      tag(ctx, s2, lx + 17, ly, MUTED, 12, "left", 600);
    });
    // readouts
    const rx = wide ? w * 0.72 : 16, ry = wide ? 54 : ly + 34, lh2 = wide ? 52 : 30, memb = r.bound === "memory";
    const rows: [string, string, string][] = [
      [T.lat, us(r.time), INK],
      [T.thr, `${int(r.perSec)} ${T.perSec}`, memb ? C.mem : C.cmp],
    ];
    rows.forEach(([k, v, col], i) => {
      tag(ctx, k, rx, ry + i * lh2, MUTED, 12.5, "left", 700);
      tag(ctx, v, wide ? w - 22 : w - 16, ry + i * lh2, col, wide ? 18 : 15, "right", 800);
    });
    tag(ctx, memb ? T.mb : T.cb, rx, ry + 2 * lh2 - (wide ? 8 : 4), memb ? C.mem : C.cmp, 13, "left", 800);
    tag(ctx, `${T.held} ${mb(r.held)}`, rx, ry + 2 * lh2 + (wide ? 18 : 18), MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={250} hm={370}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.layer}>
        {T.layers.map((s, i) => <button key={s} type="button" className={li === i ? "on" : ""} onClick={() => setLi(i)}>{s}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.n} <b>{n}</b></span>
        <input type="range" min={1} max={LANE_N} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · Latency against throughput as the batch grows                   */
/* ------------------------------------------------------------------ */

const LAT_LO = 40, LAT_HI = 1300, THR_HI = 20000;

export function CurveFig() {
  const T = effFig.curve;
  const [n, setN] = useState(1);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620;
    const x0 = wide ? 78 : 52, x1 = wide ? w * 0.64 : w - 16, y0 = 30, y1 = wide ? h - 52 : h - 150;
    const X = (v: number) => logMap(v, LAT_LO, LAT_HI, x0, x1), Y = (v: number) => lerp(y1, y0, v / THR_HI);
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.025)"; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
    [50, 100, 200, 500, 1000].forEach((v) => { seg(ctx, X(v), y0, X(v), y1, "rgba(15,23,42,0.07)", 1); text(ctx, String(v), X(v), y1 + 12, MUTED, 11.5, "center", 600); });
    [0, 5000, 10000, 15000, 20000].forEach((v) => { seg(ctx, x0, Y(v), x1, Y(v), "rgba(15,23,42,0.07)", 1); text(ctx, v === 0 ? "0" : `${v / 1000}k`, x0 - 6, Y(v), MUTED, 11.5, "right", 600); });
    text(ctx, T.x, x1, y1 + 30, MUTED, 11.5, "right", 600);
    ctx.save(); ctx.translate(x0 - (wide ? 40 : 34), (y0 + y1) / 2); ctx.rotate(-Math.PI / 2); text(ctx, T.y, 0, 0, MUTED, 11.5, "center", 600); ctx.restore();
    // the ceiling: the compute units never wait
    const ceil = BATCH_ALL[0][0].perSec;
    seg(ctx, x0, Y(ceil), x1, Y(ceil), rgba(C.cmp, 0.6), 1.4, [5, 4]);
    tag(ctx, T.ceiling, x1 - 6, y1 - 14, C.cmp, 11.5, "right", 700);
    // both layers, batch 1..16
    const pts = BATCH_ALL.map((rows) => rows.map((r) => [X(r.time), Y(r.perSec)]));
    const cols = [rgba(INK, 0.55), C.mem];
    pts.forEach((P, li) => {
      ctx.save(); ctx.strokeStyle = cols[li]; ctx.lineWidth = li ? 2.6 : 2; ctx.lineJoin = "round";
      ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
      P.forEach(([x, y]) => disc(ctx, x, y, li ? 2.6 : 4.2, li ? cols[li] : "#ffffff", li ? null : cols[li], 1.4));
    });
    tag(ctx, T.layers[0], pts[0][0][0] - 8, pts[0][0][1] + 16, rgba(INK, 0.75), 12, "left", 800);
    tag(ctx, T.layers[1], pts[1][0][0] - 16, pts[1][0][1], C.mem, 12, "right", 800);
    // the chosen batch on both curves
    const [ax, ay] = pts[0][n - 1], [bx, by] = pts[1][n - 1];
    disc(ctx, ax, ay, 8.5, "#ffffff", rgba(INK, 0.7), 2.4);
    disc(ctx, bx, by, 6, C.mem, "#ffffff", 2);
    grip(ctx, bx, by, C.mem, t, F.fresh && !F.reduce);
    tag(ctx, `${T.batch} ${n}`, bx + (n <= 2 ? 12 : 0), by + (n <= 2 ? 18 : -20), INK, 12.5, n <= 2 ? "left" : "center", 800);
    if (F.fresh) tag(ctx, T.hint, bx + 18, by - 22, C.mem, 12, "left", 700);
    F.add({
      id: "n", x: bx, y: by, r: 26,
      move: (mx, my) => {
        let best = n, bd = Infinity;
        pts[1].forEach(([x, y], i) => { const d = Math.hypot(mx - x, (my - y) * 0.6); if (d < bd) { bd = d; best = i + 1; } });
        if (best !== n) setN(best);
      },
    });
    // readouts
    const rx = wide ? w * 0.68 + 10 : 16, ry = wide ? 52 : y1 + 54, lh = wide ? 26 : 22;
    tag(ctx, `${T.batch} ${n}`, rx, ry, INK, 15, "left", 800);
    BATCH_ALL.forEach((rows, li) => {
      const r = rows[n - 1], y = wide ? ry + 30 + li * (lh * 2 + 12) : ry + 28 + li * 26;
      tag(ctx, T.layers[li], rx, y, li ? C.mem : rgba(INK, 0.75), 13, "left", 800);
      tag(ctx, `${T.lat} ${us(r.time)}`, wide ? rx : rx + 72, wide ? y + lh : y, MUTED, 12.5, "left", 700);
      tag(ctx, `${int(r.perSec)} ${T.perSec}`, wide ? w - 22 : w - 16, wide ? y + lh : y, r.bound === "memory" ? C.mem : C.cmp, 13, "right", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={520}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.batch} <b>{n}</b></span>
        <input type="range" min={1} max={N_MAX} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · RepViT's table: the same dots under two measures                */
/* ------------------------------------------------------------------ */

const FLIP = ["EfficientFormer-L1", "EfficientFormerV2-S1"];
const MARKS: string[][] = [[], REP_SAME_MACS, REP_TIE, FLIP];
const famCol = (r: RepRow) => (r.family === "RepViT" ? COL.win : r.family === "EfficientFormerV2" ? COL.b : "#8a909c");
const G_LO = 0.3, G_HI = 12, MS_LO = 0.7, MS_HI = 8, THR_LO = 300, THR_HI2 = 6000;
const up01 = (r: RepRow, mode: number) => mode === 0
  ? (Math.log(MS_HI) - Math.log(r.ms)) / (Math.log(MS_HI) - Math.log(MS_LO))
  : (Math.log(r.thr) - Math.log(THR_LO)) / (Math.log(THR_HI2) - Math.log(THR_LO));

export function RepFig() {
  const T = effFig.rep;
  const [mode, setMode] = useState(0);
  const [mk, setMk] = useState(0);
  const [sel, setSel] = useState(-1);
  const ty = useRef(REPVIT_TABLE.map(() => tween(0)));
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620;
    const x0 = wide ? 70 : 50, x1 = wide ? w * 0.66 : w - 18, y0 = 34, y1 = wide ? h - 52 : h - 150;
    const X = (g: number) => logMap(g, G_LO, G_HI, x0, x1), Y = (u: number) => lerp(y1, y0, u);
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.025)"; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
    [0.5, 1, 2, 4, 8].forEach((g) => { seg(ctx, X(g), y0, X(g), y1, "rgba(15,23,42,0.07)", 1); text(ctx, String(g), X(g), y1 + 12, MUTED, 11.5, "center", 600); });
    text(ctx, T.x, x1, y1 + 30, MUTED, 11.5, "right", 600);
    const ticks = mode === 0 ? [1, 2, 4, 8] : [500, 1000, 2000, 4000];
    ticks.forEach((v) => {
      const u = mode === 0 ? (Math.log(MS_HI) - Math.log(v)) / (Math.log(MS_HI) - Math.log(MS_LO)) : (Math.log(v) - Math.log(THR_LO)) / (Math.log(THR_HI2) - Math.log(THR_LO));
      seg(ctx, x0, Y(u), x1, Y(u), "rgba(15,23,42,0.07)", 1);
      text(ctx, mode === 0 ? `${v}ms` : v >= 1000 ? `${v / 1000}k` : String(v), x0 - 6, Y(u), MUTED, 11, "right", 600);
    });
    tag(ctx, T.up[mode], x0 + 8, y0 + 12, INK, 12, "left", 700);
    // the dots
    const marked = MARKS[mk];
    const pos = REPVIT_TABLE.map((r, i) => [X(r.gmacs), Y(follow(ty.current[i], up01(r, mode), t, F.reduce, 5))]);
    REPVIT_TABLE.forEach((r, i) => {
      const on = marked.includes(r.name) || sel === i, dim = (marked.length > 0 || sel >= 0) && !on;
      const [x, y] = pos[i];
      disc(ctx, x, y, on ? 7 : 5, rgba(famCol(r), dim ? 0.22 : 0.9), on ? INK : "#ffffff", on ? 1.8 : 1.2);
      F.add({ id: `p${i}`, x, y, r: 12, tap: () => setSel(sel === i ? -1 : i) });
    });
    // names of the marked dots, pushed apart vertically
    const lab = REPVIT_TABLE.map((r, i) => ({ r, i, y: pos[i][1] })).filter((o) => marked.includes(o.r.name) || sel === o.i).sort((a, b) => a.y - b.y);
    for (let k = 1; k < lab.length; k++) if (lab[k].y - lab[k - 1].y < 16) lab[k].y = lab[k - 1].y + 16;
    lab.forEach((o) => {
      const [x, y] = pos[o.i], right = x < x1 - 150;
      if (Math.abs(o.y - y) > 2) seg(ctx, x + (right ? 8 : -8), y, x + (right ? 14 : -14), o.y, rgba(INK, 0.35), 1);
      tag(ctx, `${o.r.name}  ${mode === 0 ? `${o.r.ms}ms` : `${int(o.r.thr)}`}`, x + (right ? 16 : -16), o.y, INK, 12, right ? "left" : "right", 800);
    });
    // info: the tapped model, or the legend
    const rx = wide ? w * 0.69 : 16, ry = wide ? 50 : y1 + 50;
    if (sel >= 0) {
      const r = REPVIT_TABLE[sel], lh = wide ? 24 : 20;
      tag(ctx, r.name, rx, ry, famCol(r), 14, "left", 800);
      const rows = [`${r.gmacs} GMACs · ${r.params}M ${T.params}`, `iPhone 12 ${r.ms}ms`, `RTX 3090 ${int(r.thr)} ${T.perSec}`, `ImageNet top-1 ${r.top1}%`];
      rows.forEach((s, i) => tag(ctx, s, rx, ry + (i + 1) * lh + 4, i === mode + 1 ? INK : MUTED, 12.5, "left", 700));
    } else {
      T.legend.forEach((s, i) => {
        const col = i === 0 ? COL.win : i === 1 ? COL.b : "#8a909c", y = ry + i * (wide ? 24 : 20), x = wide ? rx : rx + (i % 3) * 0;
        disc(ctx, x + 6, y, 5, col, "#ffffff", 1.2);
        tag(ctx, s, x + 18, y, MUTED, 12.5, "left", 700);
      });
      tag(ctx, T.tap, rx, ry + 3 * (wide ? 24 : 20) + 6, MUTED, 12, "left", 600);
    }
    tag(ctx, T.source, wide ? w - 20 : w - 16, wide ? h - 18 : h - 14, MUTED, 11, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.y}>
        <span>{T.y}</span>
        {T.ys.map((s, i) => <button key={s} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i)}>{s}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mark}>
        {T.marks.map((s, i) => <button key={s} type="button" className={mk === i ? "on" : ""} onClick={() => { setMk(i); setSel(-1); }}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07a · YOLOv10 against the older model, four measures                  */
/* ------------------------------------------------------------------ */

export function YoloPairFig() {
  const T = effFig.yolo;
  const [pi, setPi] = useState(0);
  const tw = useRef([tween(1), tween(1), tween(1), tween(1), tween(0), tween(0), tween(0), tween(0)]);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, [na, nb] = YOLO_PAIRS[pi], a = yoloRow(na), b = yoloRow(nb), ch = yoloChange(na, nb);
    const target = [1 + ch.params, 1 + ch.gflops, 1 + ch.msF, 1 + ch.ms];
    const r = target.map((v, i) => follow(tw.current[i], v, t, F.reduce));
    const ax0 = wide ? 190 : 16, ax1 = wide ? w * 0.66 : w - 70, X = (v: number) => ax0 + (v / 1.2) * (ax1 - ax0);
    const y0 = wide ? 50 : 56, gap = wide ? 38 : 46;
    const x1 = X(1);
    seg(ctx, x1, y0 - 22, x1, y0 + 3 * gap + 12, rgba(INK, 0.45), 1.4, [4, 3]);
    tag(ctx, T.base, x1, y0 - 30, MUTED, 11.5, "center", 700);
    const cols = [C.par, C.cmp, C.cmp, INK];
    const absA = [`${a.params}M`, `${a.gflops}G`, `${a.msF}ms`, `${a.ms}ms`], absB = [`${b.params}M`, `${b.gflops}G`, `${b.msF}ms`, `${b.ms}ms`];
    r.forEach((v, i) => {
      const y = y0 + i * gap;
      if (wide) tag(ctx, T.rows[i], 24, y, cols[i], 13, "left", 800);
      else tag(ctx, T.rows[i], ax0, y - 15, cols[i], 12.5, "left", 800);
      seg(ctx, ax0, y, ax1, y, "rgba(15,23,42,0.08)", 6, undefined, "round");
      seg(ctx, x1, y, X(v), y, rgba(cols[i], 0.85), 6, undefined, "round");
      disc(ctx, X(v), y, 7, cols[i], "#ffffff", 2);
      tag(ctx, signedPct(target[i] - 1), X(Math.min(v, 1)) - 12, y - (wide ? 0 : 0), cols[i], 13, "right", 800);
      tag(ctx, wide ? `${absA[i]} → ${absB[i]}` : absB[i], wide ? w - 22 : w - 14, y, MUTED, 12, "right", 700);
    });
    // the two times, split into forward and post-processing
    const by = y0 + 4 * gap + (wide ? 8 : 4), bh = wide ? 24 : 20, tx = (v: number) => ax0 + (v / 11) * (ax1 - ax0);
    [a, b].forEach((m, i) => {
      const y = by + i * (bh + (wide ? 14 : 28));
      if (wide) tag(ctx, m.name, 24, y + bh / 2, i ? COL.win : INK, 13, "left", 800);
      else tag(ctx, m.name, ax0, y - 9, i ? COL.win : INK, 12, "left", 800);
      track(ctx, ax0, y, ax1 - ax0, bh);
      const fw = follow(tw.current[4 + i * 2], m.msF, t, F.reduce), pw = follow(tw.current[5 + i * 2], m.ms - m.msF, t, F.reduce);
      box(ctx, ax0, y, tx(fw) - ax0 - 1, bh, C.cmp);
      box(ctx, tx(fw), y, tx(fw + pw) - tx(fw), bh, C.post);
      if (tx(fw) - ax0 > 70) text(ctx, `${T.forward} ${m.msF}`, ax0 + 8, y + bh / 2, "#ffffff", 12, "left", 700);
      if (tx(fw + pw) - tx(fw) > 70) text(ctx, `${T.post} ${(m.ms - m.msF).toFixed(2)}`, tx(fw) + 8, y + bh / 2, "#ffffff", 12, "left", 700);
      tag(ctx, `${m.ms}ms`, tx(fw + pw) + 8, y + bh / 2, INK, 13, "left", 800);
    });
    tag(ctx, `${T.ap} ${a.ap} · ${b.ap}`, wide ? w - 22 : 16, wide ? 20 : h - 34, MUTED, 12, wide ? "right" : "left", 700);
    tag(ctx, T.source, wide ? w - 22 : w - 14, h - 14, MUTED, 11, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={316} hm={410}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pair}>
        {T.pairs.map((s, i) => <button key={s} type="button" className={pi === i ? "on" : ""} onClick={() => setPi(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07b · Forward against end-to-end: the older models float above        */
/* ------------------------------------------------------------------ */

const OLD = ["YOLOv9-C", "YOLOv8-S", "YOLOv8-N"];

export function YoloOffsetFig() {
  const T = effFig.offset;
  const [drop, setDrop] = useState(false);
  const td = useRef(tween(0));
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, d = follow(td.current, drop ? 1 : 0, t, F.reduce, 5);
    const x0 = wide ? 64 : 46, x1 = wide ? w * 0.6 : w - 18, y0 = 26, y1 = wide ? h - 50 : h - 150;
    const X = (v: number) => lerp(x0, x1, v / 7), Y = (v: number) => lerp(y1, y0, v / 11);
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.025)"; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.restore();
    [0, 2, 4, 6].forEach((v) => { seg(ctx, X(v), y0, X(v), y1, "rgba(15,23,42,0.07)", 1); text(ctx, String(v), X(v), y1 + 12, MUTED, 11.5, "center", 600); });
    [0, 2, 4, 6, 8, 10].forEach((v) => { seg(ctx, x0, Y(v), x1, Y(v), "rgba(15,23,42,0.07)", 1); text(ctx, String(v), x0 - 6, Y(v), MUTED, 11.5, "right", 600); });
    text(ctx, T.x, x1, y1 + 30, MUTED, 11.5, "right", 600);
    ctx.save(); ctx.translate(x0 - (wide ? 34 : 30), (y0 + y1) / 2); ctx.rotate(-Math.PI / 2); text(ctx, T.y, 0, 0, MUTED, 11.5, "center", 600); ctx.restore();
    // the diagonal: no post-processing
    seg(ctx, X(0), Y(0), X(7), Y(7), rgba(COL.win, 0.7), 1.8, [6, 4]);
    tag(ctx, T.diag, X(4.3), Y(4.3) + 16, COL.win, 11.5, "left", 700);
    YOLO_TABLE.forEach((m) => {
      const old = OLD.includes(m.name), post = m.ms - m.msF, yv = m.msF + post * (old ? 1 - d : 1);
      const x = X(m.msF), y = Y(yv);
      if (old && post * (1 - d) > 0.05) {
        seg(ctx, x, Y(m.msF), x, y, rgba(C.post, 0.8), 3, undefined, "round");
        if (d < 0.5) { const left = m.name === "YOLOv8-N"; tag(ctx, `${post.toFixed(2)}ms`, x + (left ? -10 : 10), (Y(m.msF) + y) / 2, C.post, 12, left ? "right" : "left", 800); }
      }
      if (old && d > 0) disc(ctx, x, Y(m.ms), 4, null, rgba(C.post, 0.3 * d), 1.2);
      disc(ctx, x, y, 6.5, old ? C.post : COL.win, "#ffffff", 2);
      const nm = m.name.replace("YOLO", "");
      if (old) tag(ctx, nm, x - 11, y - (d > 0.5 ? 12 : 0), C.post, 12, "right", 800);
      else tag(ctx, nm, x + 10, y + 14, COL.win, 12, "left", 800);
    });
    // what each older model spends after the network
    const rx = wide ? w * 0.64 : 16, ry = wide ? 52 : y1 + 56, lh = wide ? 30 : 24;
    tag(ctx, T.head, rx, ry, INK, 13.5, "left", 800);
    OLD.forEach((nm, i) => {
      const m = yoloRow(nm), post = m.ms - m.msF;
      tag(ctx, nm, rx, ry + (i + 1) * lh + 4, C.post, 12.5, "left", 800);
      tag(ctx, `${post.toFixed(2)}ms · ${Math.round((post / m.ms) * 100)}%`, wide ? w - 22 : w - 16, ry + (i + 1) * lh + 4, INK, 12.5, "right", 700);
    });
    tag(ctx, T.share, rx, ry + 4 * lh + 10, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={540}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.toggle}>
        <span>{T.toggle}</span>
        <button type="button" className={!drop ? "on" : ""} onClick={() => setDrop(false)}>{T.keep}</button>
        <button type="button" className={drop ? "on" : ""} onClick={() => setDrop(true)}>{T.drop}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · The shortcut: one more step that only moves bytes                */
/* ------------------------------------------------------------------ */

export function BranchFig() {
  const T = effFig.branch;
  const [two, setTwo] = useState(false);
  const [li, setLi] = useState(0);
  const tw = useRef({ a: tween(0), c: tween(BRANCH.one.parts[0].compute), m: tween(BRANCH.one.parts[0].memory) });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, k = tw.current;
    const a = follow(k.a, two ? 1 : 0, t, F.reduce, 6);
    const one = li === 0 ? BRANCH.one : BRANCH.sepOne, both = li === 0 ? BRANCH.two : BRANCH.sepTwo;
    const cv = one.parts[0], ad = both.parts[1];
    const cc = follow(k.c, cv.compute, t, F.reduce), cm = follow(k.m, cv.memory, t, F.reduce), t1 = Math.max(cc, cm);
    // the block
    const dy = wide ? 52 : 44, cw = wide ? 110 : 80;
    const xs = wide ? [70, w * 0.3, w * 0.5, w * 0.64] : [28, w * 0.36, w * 0.66, w - 28];
    const xIn = xs[0], xConv = xs[1], xAdd = xs[2], xOut = xs[3];
    seg(ctx, xIn + 18, dy, xConv - cw / 2, dy, rgba(INK, 0.6), 1.8);
    seg(ctx, xConv + cw / 2, dy, xAdd - 13, dy, rgba(INK, 0.6), 1.8);
    seg(ctx, xAdd + 13, dy, xOut - 18, dy, rgba(INK, 0.6), 1.8);
    chip(ctx, xIn, dy, 34, 28, T.x, { color: INK, size: 14 });
    chip(ctx, xConv, dy, cw, 32, li === 0 ? T.conv : T.sep, { color: C.cmp, stroke: rgba(C.cmp, 0.6), size: wide ? 14 : 12.5 });
    disc(ctx, xAdd, dy, 13, "#ffffff", rgba(C.mem, 0.25 + 0.75 * a), 2);
    text(ctx, "+", xAdd, dy + 0.5, rgba(C.mem, 0.25 + 0.75 * a), 17, "center", 800);
    chip(ctx, xOut, dy, 34, 28, T.y, { color: INK, size: 14 });
    if (a > 0.02) {
      ctx.save(); ctx.strokeStyle = rgba(C.mem, a); ctx.lineWidth = 2.2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(xIn + 4, dy - 14); ctx.bezierCurveTo(xIn + 30, dy - 40, xAdd - 30, dy - 40, xAdd - 4, dy - 12); ctx.stroke(); ctx.restore();
      tag(ctx, T.shortcut, (xIn + xAdd) / 2, dy - 36, rgba(C.mem, a), 12, "center", 700);
    }
    // the steps on one time axis
    const ax0 = wide ? 150 : 16, ax1 = wide ? w * 0.7 : w - 16, tMax = 100, X = (v: number) => ax0 + (Math.min(v, tMax) / tMax) * (ax1 - ax0);
    const lh = wide ? 28 : 24, y1 = wide ? 132 : 128, y2 = y1 + lh + (wide ? 18 : 28), ya = y2 + lh + 14;
    if (wide) {
      tag(ctx, T.compute, 24, y1 + lh / 2, C.cmp, 13.5, "left", 800);
      tag(ctx, T.memory, 24, y2 + lh / 2, C.mem, 13.5, "left", 800);
    } else {
      tag(ctx, T.compute, ax0, y1 - 10, C.cmp, 12, "left", 800);
      tag(ctx, T.memory, ax0, y2 - 10, C.mem, 12, "left", 800);
    }
    track(ctx, ax0, y1, ax1 - ax0, lh);
    track(ctx, ax0, y2, ax1 - ax0, lh);
    box(ctx, ax0, y1, X(cc) - ax0, lh, C.cmp);
    box(ctx, ax0, y2, X(cm) - ax0, lh, C.mem);
    if (cm > cc + 0.05) hatch(ctx, X(cc), y1, X(cm) - X(cc), lh, rgba(C.cmp, 0.45));
    const t2 = t1 + ad.time * a;
    if (a > 0.02) {
      box(ctx, X(t1) + 1, y1, Math.max(1.5, X(t1 + ad.compute * a) - X(t1)), lh, rgba(C.cmp, a));
      box(ctx, X(t1) + 1, y2, X(t1 + ad.memory * a) - X(t1) - 1, lh, rgba(C.memOut, a));
      hatch(ctx, X(t1 + ad.compute * a) + 1, y1, X(t2) - X(t1 + ad.compute * a) - 1, lh, rgba(C.cmp, 0.45 * a));
      seg(ctx, X(t1), y1 - 8, X(t1), y2 + lh + 4, rgba(INK, 0.4 * a), 1.2);
      if (a > 0.6) tag(ctx, T.stepAdd, (X(t1) + X(t2)) / 2, y1 - (wide ? 14 : 30), C.mem, 12, "center", 800);
    }
    tag(ctx, T.stepConv, (ax0 + X(t1)) / 2, y1 - (wide ? 14 : 30), C.cmp, 12, "center", 800);
    seg(ctx, X(t2), y1 - 6, X(t2), y2 + lh + 6, INK, 2, [5, 4]);
    tag(ctx, `${T.total} ${us(t2)}`, Math.min(X(t2) + 8, ax1 - 70), y2 + lh + (wide ? 18 : 18), INK, 13, "left", 800);
    for (let v = 0; v <= tMax; v += 20) {
      const x = X(v);
      seg(ctx, x, ya + 10, x, ya + 15, rgba(INK, 0.4), 1);
      if (!wide && v % 40 !== 0 && v !== tMax) continue;
      text(ctx, v === tMax ? `${v} µs` : String(v), x, ya + 24, MUTED, 11, v === tMax ? "right" : "center", 600);
    }
    // what changed against no shortcut
    const cur = two ? both : one;
    const rows: [string, string, number, string][] = [
      [T.rows[0], `${(cur.flops / 1e6).toFixed(1)}M`, cur.flops / one.flops - 1, C.cmp],
      [T.rows[1], mb(cur.bytes), cur.bytes / one.bytes - 1, C.mem],
      [T.rows[2], us(cur.time), cur.time / one.time - 1, INK],
    ];
    const rx = wide ? w * 0.74 : 16, ry = wide ? 112 : ya + 50, lh2 = wide ? 44 : 26;
    if (wide) tag(ctx, T.vsOne, rx, ry - 30, MUTED, 12, "left", 700);
    rows.forEach(([k2, v, d, col], i) => {
      const y = ry + i * lh2;
      tag(ctx, k2, rx, y, col, 13, "left", 800);
      tag(ctx, v, rx + (wide ? 118 : 130), y, INK, 13, "left", 700);
      tag(ctx, two ? signedPct(d, d < 0.01 ? 2 : 0) : "", wide ? w - 22 : w - 16, y, d > 0.2 ? COL.neg : MUTED, 13, "right", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={290} hm={430}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.branches}>
        <span>{T.branches}</span>
        {T.opts.map((s, i) => <button key={s} type="button" className={two === (i === 1) ? "on" : ""} onClick={() => setTwo(i === 1)}>{s}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.layer}>
        {T.layers.map((s, i) => <button key={s} type="button" className={li === i ? "on" : ""} onClick={() => setLi(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}
