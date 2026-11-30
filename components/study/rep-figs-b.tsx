"use client";

/** Re-parameterization essay figures for 04 (RepVGG), 05 (why train with branches), 06 (RepViT, PBConv), 07 (LSNet). */

import { useRef, useState } from "react";
import { INK, MUTED, chip, clamp, clipTo, disc, grip, lerp, paper, plane, rgba, seg, tag, text, textWidth, useFig, type Bounds } from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { repFig } from "./rep-essay-copy";
import {
  CENTER, K3, PAPER, SLICE_START, SMALL_SHAPES, X, lossGrad, lsAt, lsScale, lsWeightMap, lsWeights, padTo3, placeSmall, sliceKernel, slicePath, wideMean, withPixel,
  type Grid,
} from "./rep-math";
import { AMB, BAD, C1, C3, CID, OK, box, cap, fillBox, grid, num, signTint, updown, useGlide, useVDrag } from "./rep-fig-kit";

/* ------------------------------------------------------------------ */
/* A RepVGG block as boxes: 3×3, optional 1×1 and identity, add, ReLU   */
/* ------------------------------------------------------------------ */

/** Draws one block from (x0, ym), `s` scales it. `p` 0 = as trained, 1 = merged (branches slid into the 3×3 box). Returns the right end. */
function drawBlock(ctx: Ctx, x0: number, ym: number, s: number, o: { one: boolean; id: boolean; p: number; strong?: boolean }) {
  const L = (v: number) => v * s, p = o.p, keep = 1 - p;
  const mx = x0 + L(26), mw = L(84), mh = L(36), ax = x0 + L(140), rx = x0 + L(160), rw = L(44), end = x0 + L(210);
  const by = lerp(ym + L(44), ym, p), iy = lerp(ym + L(84), ym, p);
  seg(ctx, x0, ym, mx, ym, INK, 1.6);
  if (o.one && keep > 0.02) {
    ctx.save(); ctx.globalAlpha *= keep;
    seg(ctx, x0 + L(12), ym, x0 + L(12), by, C1, 1.6);
    seg(ctx, x0 + L(12), by, mx + L(12), by, C1, 1.6);
    seg(ctx, mx + mw - L(12), by, ax, by, C1, 1.6);
    seg(ctx, ax, by, ax, ym + L(11), C1, 1.6);
    chip(ctx, mx + mw / 2, by, mw - L(24), L(28), "1×1", { fill: "#ffffff", stroke: C1, color: C1, size: Math.max(11, 12.5 * s), lw: 1.8 });
    ctx.restore();
  }
  if (o.id && keep > 0.02) {
    ctx.save(); ctx.globalAlpha *= keep;
    seg(ctx, x0 + L(6), ym, x0 + L(6), iy, CID, 1.6, [5, 4]);
    seg(ctx, x0 + L(6), iy, ax + L(6), iy, CID, 1.6, [5, 4]);
    seg(ctx, ax + L(6), iy, ax + L(6), ym + L(11), CID, 1.6, [5, 4]);
    ctx.restore();
  }
  chip(ctx, mx + mw / 2, ym, mw, mh, "3×3", { fill: rgba(C3, 0.14 + 0.1 * p), stroke: p > 0.5 ? AMB : C3, color: C3, size: Math.max(11, 14 * s), lw: o.strong || p > 0.5 ? 2.4 : 1.8 });
  seg(ctx, mx + mw, ym, rx, ym, INK, 1.6);
  const branched = (o.one || o.id) && keep > 0.02;
  if (branched) {
    ctx.save(); ctx.globalAlpha *= keep;
    disc(ctx, ax, ym, L(11), "#ffffff", INK, 1.6);
    text(ctx, "+", ax, ym, INK, Math.max(11, 15 * s), "center", 700);
    ctx.restore();
  }
  chip(ctx, rx + rw / 2, ym, rw, L(26), "ReLU", { fill: "#ffffff", stroke: "rgba(31,36,48,0.45)", color: INK, size: 11, lw: 1.4 });
  seg(ctx, rx + rw, ym, end, ym, INK, 1.6);
  return end;
}

/* ------------------------------------------------------------------ */
/* 04a · One stage: the branches slide into the 3×3 boxes              */
/* ------------------------------------------------------------------ */

export function StackFig() {
  const T = repFig.stack;
  const [deploy, setDeploy] = useState(false);
  const glide = useGlide(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, p = glide(deploy ? 1 : 0, t, 3.2, f.reduce);
    const layers = [0, 1, 2, 3];
    if (wide) {
      const lw = (w - 40) / 4, s = Math.min(1, (lw - 14) / 210), ym = 112;
      layers.forEach((i) => {
        const x0 = 20 + i * lw;
        tag(ctx, `${T.layer} ${i + 1}${i === 0 ? ` · ${T.stride}` : ""}`, x0 + 26 * s, 40, INK, 12.5, "left", 700);
        drawBlock(ctx, x0, ym, s, { one: true, id: i > 0, p });
        if (i < 3) seg(ctx, x0 + 210 * s, ym, x0 + lw, ym, INK, 1.6);
      });
    } else {
      const s = Math.min(0.9, (w - 70) / 210), rh = 132;
      layers.forEach((i) => {
        const x0 = 34, ym = 60 + i * rh;
        tag(ctx, `${T.layer} ${i + 1}${i === 0 ? ` · ${T.stride}` : ""}`, x0 + 26 * s, ym - 30, INK, 12, "left", 700);
        const end = drawBlock(ctx, x0, ym, s, { one: true, id: i > 0, p });
        if (i < 3) {
          const ny = ym + rh, mid = ym + 90;
          seg(ctx, end, ym, end + 8, ym, INK, 1.4);
          seg(ctx, end + 8, ym, end + 8, mid, INK, 1.4);
          seg(ctx, end + 8, mid, 18, mid, INK, 1.4);
          seg(ctx, 18, mid, 18, ny, INK, 1.4);
          seg(ctx, 18, ny, x0, ny, INK, 1.4);
        }
      });
    }
    // readouts
    const ops = p < 0.5 ? 12 : 4, writes = p < 0.5 ? 12 : 4;
    const ry = wide ? h - 22 : h - 18;
    tag(ctx, T.note, wide ? 20 : 16, ry - (wide ? 0 : 26), MUTED, 11.5, "left", 500);
    const r1 = `${T.ops} ${ops}${T.times}`, r2 = `${T.writes} ${writes}${T.times}`;
    if (wide) {
      tag(ctx, r1, w - 20 - textWidth(ctx, r2, 14, 800) - 30, ry, p < 0.5 ? INK : AMB, 14, "right", 800);
      tag(ctx, r2, w - 20, ry, p < 0.5 ? INK : AMB, 14, "right", 800);
    } else {
      tag(ctx, r1, 16, ry + 4, p < 0.5 ? INK : AMB, 13, "left", 800);
      tag(ctx, r2, w - 16, ry + 4, p < 0.5 ? INK : AMB, 13, "right", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={270} hm={610}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        <button type="button" className={!deploy ? "on" : ""} onClick={() => setDeploy(false)}>{T.train}</button>
        <button type="button" className={deploy ? "on" : ""} onClick={() => setDeploy(true)}>{T.deploy}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04b · Accuracy against speed: B0 slides right when merged            */
/* ------------------------------------------------------------------ */

const PAIRS = PAPER.repvgg.pairs;
const VGG = PAPER.repvgg.vgg16;
const B0_ACC = PAPER.repvgg.ablation[3].acc;
const B0_BEFORE = PAPER.repvgg.ablation[3].speed, B0_AFTER = PAPER.repvgg.ablation[0].speed;

export function SpeedFig() {
  const T = repFig.speed;
  const [merged, setMerged] = useState(false);
  const [sel, setSel] = useState(-1);
  const glide = useGlide(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, p = glide(merged ? 1 : 0, t, 3, f.reduce);
    const x0 = wide ? 64 : 44, x1 = wide ? w - 290 : w - 14, y0 = 26, y1 = wide ? h - 50 : 300;
    const XS = (v: number) => x0 + (v / 3500) * (x1 - x0), YA = (a: number) => y1 - ((a - 70.5) / (78.2 - 70.5)) * (y1 - y0);
    for (let v = 0; v <= 3000; v += 1000) { seg(ctx, XS(v), y0, XS(v), y1, "rgba(15,23,42,0.06)", 1); text(ctx, `${v}`, XS(v), y1 + 12, MUTED, 11, "center", 500); }
    for (let a = 71; a <= 78; a++) { seg(ctx, x0, YA(a), x1, YA(a), "rgba(15,23,42,0.06)", 1); text(ctx, `${a}`, x0 - 8, YA(a), MUTED, 11, "right", 500); }
    tag(ctx, T.x, x1, y1 + 30, MUTED, 11.5, "right", 600);
    tag(ctx, T.y, x0 + 4, y0 - 10, MUTED, 11.5, "left", 600);
    // pairs
    PAIRS.forEach((q, i) => {
      const on = sel === i, ax = XS(q.spA), ay = YA(q.accA), bx = XS(q.spB), by = YA(q.accB);
      seg(ctx, bx, by, ax, ay, on ? INK : "rgba(15,23,42,0.25)", on ? 1.8 : 1.2, [4, 4]);
      disc(ctx, bx, by, on ? 6.5 : 5, on ? "#4b5563" : "#9aa1ad");
      disc(ctx, ax, ay, on ? 7 : 5.5, C3);
      tag(ctx, q.b, bx, by + 15, on ? INK : MUTED, 11.5, "center", on ? 800 : 600);
      tag(ctx, q.a, ax, ay - 14, on ? C3 : rgba(C3, 0.85), 11.5, "center", on ? 800 : 650);
      f.add({ id: `a${i}`, x: ax, y: ay, r: 16, tap: () => setSel(i) });
      f.add({ id: `b${i}`, x: bx, y: by, r: 16, tap: () => setSel(i) });
    });
    disc(ctx, XS(VGG.speed), YA(VGG.acc), 5.5, BAD);
    tag(ctx, "VGG-16", XS(VGG.speed) + 8, YA(VGG.acc) + 12, BAD, 11.5, "left", 700);
    // B0, before and after
    const bx0 = XS(B0_BEFORE), bx1 = XS(B0_AFTER), byy = YA(B0_ACC), bxp = lerp(bx0, bx1, p);
    seg(ctx, bx0, byy, bx1, byy, rgba(AMB, 0.45), 2, [3, 4]);
    disc(ctx, merged ? bx0 : bx1, byy, 5.5, null, rgba(AMB, 0.6), 1.6);
    disc(ctx, bxp, byy, 8, AMB, "#ffffff", 2);
    tag(ctx, T.b0, bxp, byy - 16, AMB, 12.5, "center", 800);
    f.add({ id: "b0", x: bxp, y: byy, r: 18, tap: () => { setSel(-1); setMerged((m) => !m); } });
    if (f.fresh) tag(ctx, T.tap, x1, y0 + 4, MUTED, 11.5, "right", 600);

    // readout
    const rx = wide ? w - 260 : 16, ry = wide ? 44 : y1 + 58;
    if (sel < 0) {
      const sp = Math.round(lerp(B0_BEFORE, B0_AFTER, p));
      cap(ctx, `${T.b0} · ${merged ? T.after : T.before}`, rx, ry, AMB, 13);
      tag(ctx, `${sp}${T.per}`, rx, ry + (wide ? 36 : 28), AMB, wide ? 30 : 24, "left", 800);
      tag(ctx, T.same, rx, ry + (wide ? 74 : 58), INK, 12.5, "left", 650);
      if (p > 0.5) tag(ctx, `${(B0_AFTER / B0_BEFORE).toFixed(2)}배`, wide ? rx : w - 16, wide ? ry + 118 : ry + 28, AMB, wide ? 26 : 20, wide ? "left" : "right", 800);
    } else {
      const q = PAIRS[sel];
      cap(ctx, `${q.a} · ${q.b}`, rx, ry, INK, 13);
      tag(ctx, `${num(q.accA)}% · ${q.spA}${T.per}`, rx, ry + 28, C3, wide ? 16 : 14, "left", 800);
      tag(ctx, `${num(q.accB)}% · ${q.spB}${T.per}`, rx, ry + (wide ? 54 : 50), "#4b5563", wide ? 16 : 14, "left", 800);
      tag(ctx, `${(q.spA / q.spB).toFixed(2)}배`, wide ? rx : w - 16, wide ? ry + 92 : ry + 28, AMB, wide ? 26 : 22, wide ? "left" : "right", 800);
    }
    tag(ctx, T.src, wide ? rx : 16, wide ? h - 50 : h - 14, MUTED, 11, "left", 500);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={450}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.seg}>
        <span>{T.seg}</span>
        <button type="button" className={!merged ? "on" : ""} onClick={() => { setSel(-1); setMerged(false); }}>{T.before}</button>
        <button type="button" className={merged ? "on" : ""} onClick={() => { setSel(-1); setMerged(true); }}>{T.after}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05a · Two coordinates of the kernel: two ways down the same bowl     */
/* ------------------------------------------------------------------ */

const PB: Bounds = [-3.2, 4.2, -1.0, 4.2];
const TARGET: [number, number] = [1, 1];
// the bowl is quadratic: its Hessian from two gradients one unit off the target
const GA = lossGrad(sliceKernel(2, 1)).g, GB = lossGrad(sliceKernel(1, 2)).g;
const HAA = GA[1][1], HAB = GA[0][1], HBB = GB[0][1];
const TR = HAA + HBB, DET = HAA * HBB - HAB * HAB, DISC = Math.sqrt(Math.max(0, (TR * TR) / 4 - DET));
const L1 = TR / 2 + DISC, L2 = TR / 2 - DISC, THETA = Math.atan2(L1 - HAA, HAB);
const LEVELS = [0.05, 0.25, 0.7, 1.4, 2.4, 3.7, 5.4, 7.5];
const MAXSTEP = 200;

export function PathFig() {
  const T = repFig.path;
  const start = useRef<[number, number]>([...SLICE_START]);
  const [n, setN] = useState(20);
  const [moved, setMoved] = useState(false);
  const [, setTick] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620;
    const P = wide ? plane(14, 14, w * 0.62 - 14, h - 28, PB) : plane(10, 10, w - 20, 300, PB);
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 1);
    LEVELS.forEach((lv, i) => {
      ctx.save();
      ctx.strokeStyle = `rgba(15,23,42,${0.09 + 0.02 * (LEVELS.length - i)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(P.X(TARGET[0]), P.Y(TARGET[1]), Math.sqrt((2 * lv) / L1) * P.k, Math.sqrt((2 * lv) / L2) * P.k, -THETA, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
    const [a0, b0] = start.current;
    const paths = [slicePath(a0, b0, MAXSTEP, false), slicePath(a0, b0, MAXSTEP, true)], cols = [C3, AMB];
    paths.forEach((pp, k) => {
      ctx.save(); ctx.strokeStyle = rgba(cols[k], 0.25); ctx.lineWidth = 1.5; ctx.beginPath();
      pp.forEach((q, i) => (i ? ctx.lineTo(P.X(q.a), P.Y(q.b)) : ctx.moveTo(P.X(q.a), P.Y(q.b)))); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.strokeStyle = cols[k]; ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.beginPath();
      pp.slice(0, n + 1).forEach((q, i) => (i ? ctx.lineTo(P.X(q.a), P.Y(q.b)) : ctx.moveTo(P.X(q.a), P.Y(q.b)))); ctx.stroke(); ctx.restore();
      pp.slice(1, Math.min(n, 30) + 1).forEach((q) => disc(ctx, P.X(q.a), P.Y(q.b), 2.4, cols[k]));
      const e = pp[n];
      disc(ctx, P.X(e.a), P.Y(e.b), 6, "#ffffff", cols[k], 2.6);
    });
    ctx.restore();
    disc(ctx, P.X(TARGET[0]), P.Y(TARGET[1]), 6, OK);
    tag(ctx, T.target, P.X(TARGET[0]) + 10, P.Y(TARGET[1]) + 14, OK, 12, "left", 800);
    tag(ctx, T.x, P.X(PB[1]) - 6, P.Y(PB[2]) - 12, MUTED, 11.5, "right", 600);
    tag(ctx, T.y, P.X(PB[0]) + 6, P.Y(PB[3]) + 12, MUTED, 11.5, "left", 600);
    const sx = P.X(a0), sy = P.Y(b0);
    disc(ctx, sx, sy, 6, INK);
    grip(ctx, sx, sy, INK, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, sx + 18, sy - 14, INK, 12, "left", 700);
    f.add({ id: "s", x: sx, y: sy, move: (px, py) => {
      start.current = [Math.round(clamp(P.U(px), PB[0] + 0.2, PB[1] - 0.2) * 20) / 20, Math.round(clamp(P.V(py), PB[2] + 0.2, PB[3] - 0.2) * 20) / 20];
      setMoved(true); setTick((v) => v + 1);
    } });

    // readouts
    const rx = wide ? w * 0.62 + 24 : 16, ry = wide ? 40 : 330;
    tag(ctx, `${T.step} ${n}`, rx, ry, INK, 15, "left", 800);
    const first = paths.map((pp) => Math.abs(pp[1].a - pp[0].a));
    const rows: [string, number, number][] = [[T.merged, paths[0][n].loss, first[0]], [T.branch, paths[1][n].loss, first[1]]];
    rows.forEach(([name, loss, d1], k) => {
      const y = ry + (wide ? 44 + k * 92 : 30 + k * 50);
      seg(ctx, rx, y, rx + 22, y, cols[k], 4, undefined, "round");
      tag(ctx, name, rx + 30, y, cols[k], 13, "left", 800);
      tag(ctx, `${T.loss} ${loss < 0.0005 ? "0.000" : loss.toFixed(loss < 0.1 ? 3 : 2)}`, wide ? rx + 30 : w - 16, wide ? y + 26 : y, INK, wide ? 18 : 15, wide ? "left" : "right", 800);
      if (wide) tag(ctx, `${T.first} ${d1.toFixed(2)}`, rx + 30, y + 50, MUTED, 12, "left", 600);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={440}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.step} <b>{n}</b></span>
        <input type="range" min={0} max={MAXSTEP} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </label>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { start.current = [...SLICE_START]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · Table 6: switch the training branches; the deployed net stays  */
/* ------------------------------------------------------------------ */

const ABL = PAPER.repvgg.ablation;

export function AblationFig() {
  const T = repFig.abl;
  const [id, setId] = useState(true);
  const [one, setOne] = useState(true);
  const accG = useGlide(ABL[3].acc), spG = useGlide(ABL[3].speed);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, row = ABL.find((r) => r.id === id && r.one === one) ?? ABL[3];
    const acc = accG(row.acc, t, 6, f.reduce), sp = spG(row.speed, t, 6, f.reduce);
    const s = wide ? 1.15 : 1.05, bx = wide ? 30 : 20;
    cap(ctx, T.train, bx, 26, INK, 13);
    drawBlock(ctx, bx, wide ? 72 : 66, s, { one, id, p: 0 });
    const dy = wide ? 244 : 228;
    cap(ctx, `${T.deploy} · ${T.same}`, bx, dy - 36, AMB, 13);
    drawBlock(ctx, bx, dy, s, { one: false, id: false, p: 1, strong: true });

    // accuracy on a 72..76 axis, with the four cases as ticks
    const ax0 = wide ? 360 : 20, ax1 = wide ? w - 40 : w - 20, ay = wide ? 74 : 318;
    const XA = (a: number) => ax0 + ((a - 72) / 4) * (ax1 - ax0);
    cap(ctx, `${T.acc} %`, ax0, ay - 34, MUTED, 12.5);
    seg(ctx, ax0, ay, ax1, ay, "rgba(15,23,42,0.25)", 1.2);
    [72, 73, 74, 75, 76].forEach((a) => { seg(ctx, XA(a), ay - 3, XA(a), ay + 3, MUTED, 1); text(ctx, `${a}`, XA(a), ay + 14, MUTED, 11, "center", 500); });
    ABL.forEach((r) => disc(ctx, XA(r.acc), ay, 4.5, r === row ? AMB : "rgba(107,114,128,0.45)"));
    disc(ctx, XA(acc), ay, 9, AMB, "#ffffff", 2);
    tag(ctx, `${acc.toFixed(2)}%`, XA(acc), ay - 20, AMB, wide ? 20 : 18, "center", 800);
    // speed before merging
    const sy = ay + (wide ? 90 : 70), sw = ax1 - ax0;
    cap(ctx, T.speed, ax0, sy - 16, MUTED, 12.5);
    fillBox(ctx, ax0, sy, sw, 14, "rgba(15,23,42,0.06)");
    fillBox(ctx, ax0, sy, (sp / 2000) * sw, 14, rgba(C3, 0.8));
    seg(ctx, ax0 + (ABL[0].speed / 2000) * sw, sy - 4, ax0 + (ABL[0].speed / 2000) * sw, sy + 18, AMB, 2);
    tag(ctx, `${Math.round(sp)}`, ax0 + (sp / 2000) * sw + 6, sy + 7, INK, 13, "left", 800);
    tag(ctx, `${ABL[0].speed}`, ax0 + (ABL[0].speed / 2000) * sw, sy + 30, AMB, 11.5, "center", 700);
    tag(ctx, T.src, wide ? ax0 : 20, h - 16, MUTED, 11, "left", 500);
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.id}>
        <span>{T.id}</span>
        <button type="button" className={!id ? "on" : ""} onClick={() => setId(false)}>{T.off}</button>
        <button type="button" className={id ? "on" : ""} onClick={() => setId(true)}>{T.on}</button>
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.one}>
        <span>{T.one}</span>
        <button type="button" className={!one ? "on" : ""} onClick={() => setOne(false)}>{T.off}</button>
        <button type="button" className={one ? "on" : ""} onClick={() => setOne(true)}>{T.on}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06b · A small kernel anywhere: inside the 3×3 window it merges       */
/* ------------------------------------------------------------------ */

const SMALL_START: [number, number][] = [[0, 0], [0, 1], [1, 0], [0, 0]];

export function SmallFig() {
  const T = repFig.small;
  const [si, setSi] = useState(1);
  const off = useRef<[number, number]>([...SMALL_START[1]]);
  const [, setTick] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, k = SMALL_SHAPES[si], kh = k.length, kw = k[0].length, [pt, pl] = off.current;
    const q = placeSmall(k, pt, pl);
    const ic = wide ? 40 : 32, ix = wide ? 24 : 16, iy = wide ? 44 : 40;
    cap(ctx, `${T.win} · ${T.centre}`, ix, iy - 14, C3, 12.5);
    const top = CENTER[0] - pt, left = CENTER[1] - pl;
    grid(ctx, X, ix, iy, ic, {
      fill: (r, c) => (r >= top && r < top + kh && c >= left && c < left + kw ? rgba(AMB, 0.24) : Math.abs(r - 2) <= 1 && Math.abs(c - 2) <= 1 ? rgba(C3, 0.06) : "#ffffff"),
      color: () => INK,
    });
    box(ctx, ix + ic, iy + ic, 3 * ic, 3 * ic, C3, 2.6);
    box(ctx, ix + 2 * ic + 3, iy + 2 * ic + 3, ic - 6, ic - 6, rgba(C3, 0.6), 1.2, [3, 3]);
    box(ctx, ix + left * ic, iy + top * ic, kw * ic, kh * ic, q.inside ? AMB : BAD, 3);
    const hx = ix + (left + kw / 2) * ic, hy = iy + (top + kh / 2) * ic;
    grip(ctx, ix + (left + kw) * ic, iy + (top + kh) * ic, AMB, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, ix, iy + 5 * ic + 18, AMB, 12, "left", 700);
    f.add({ id: "small", x: hx, y: hy, w: kw * ic + 8, hh: kh * ic + 8, move: (px, py) => {
      const nt = clamp(Math.round((py - iy) / ic - kh / 2), 0, 5 - kh), nl = clamp(Math.round((px - ix) / ic - kw / 2), 0, 5 - kw);
      const np: [number, number] = [CENTER[0] - nt, CENTER[1] - nl];
      if (np[0] !== off.current[0] || np[1] !== off.current[1]) { off.current = np; setTick((v) => v + 1); }
    } });

    // the small kernel, written into the 3×3, the 3×3 branch, the merged kernel
    const rx = wide ? ix + 5 * ic + 44 : 16, ry = wide ? 58 : iy + 5 * ic + 58, kc = wide ? 30 : 24;
    const op = (x: number, y: number, s: string) => text(ctx, s, x, y, MUTED, 18, "center", 600);
    if (wide) { cap(ctx, T.pick, rx, ry - 14, AMB, 12.5); grid(ctx, k, rx, ry, kc, { frame: AMB, fill: (r, c) => signTint(k[r][c]) }); }
    else { cap(ctx, T.pick, ix + 5 * ic + 16, iy + 6, AMB, 12); grid(ctx, k, ix + 5 * ic + 16, iy + 20, 24, { frame: AMB, fill: (r, c) => signTint(k[r][c]) }); }
    const gx = wide ? rx + 3 * kc + 30 : rx;
    if (q.inside) {
      const placed = padTo3(k, pt, pl);
      cap(ctx, T.placed, gx, ry - 14, AMB, 12);
      grid(ctx, placed, gx, ry, kc, { frame: AMB, fill: (r, c) => (Math.abs(placed[r][c]) > 0 ? signTint(placed[r][c]) : "#ffffff"), color: (r, c) => (placed[r][c] === 0 ? "rgba(107,114,128,0.55)" : INK) });
      op(gx + 3 * kc + 14, ry + 1.5 * kc, "+");
      cap(ctx, T.base, gx + 3 * kc + 28, ry - 14, C3, 12);
      grid(ctx, K3, gx + 3 * kc + 28, ry, kc, { frame: C3, fill: (r, c) => signTint(K3[r][c]) });
      op(gx + 6 * kc + 42, ry + 1.5 * kc, "=");
      cap(ctx, T.merged, gx + 6 * kc + 56, ry - 14, AMB, 12);
      grid(ctx, q.merged, gx + 6 * kc + 56, ry, kc, { frame: AMB, fill: (r, c) => signTint(q.merged[r][c]) });
    } else {
      const c5 = wide ? 26 : 20;
      cap(ctx, T.merged5, gx, ry - 14, BAD, 12);
      grid(ctx, q.merged, gx, ry, c5, { frame: BAD, fill: (r, c) => (r >= 1 && r <= 3 && c >= 1 && c <= 3 ? signTint(q.merged[r][c]) : Math.abs(q.merged[r][c]) > 0 ? rgba(BAD, 0.16) : "#ffffff"), color: (r, c) => (q.merged[r][c] === 0 ? "rgba(107,114,128,0.5)" : INK), size: 11 });
      box(ctx, gx + c5, ry + c5, 3 * c5, 3 * c5, C3, 1.6, [4, 3]);
      tag(ctx, T.out, gx + 5 * c5 + 16, ry + 16, BAD, 13, "left", 800);
      tag(ctx, T.outNote, gx + 5 * c5 + 16, ry + 40, BAD, 12, "left", 650);
    }
    // both ways at the centre
    const vy = wide ? ry + 5 * 26 + 34 : ry + (q.inside ? 3 * kc : 5 * 20) + 34;
    const vals: [string, number][] = [[T.sep, q.sep], [T.one, q.one]];
    vals.forEach(([name, v], i) => {
      const x = wide ? gx + i * 200 : rx + i * ((w - 32) / 2);
      cap(ctx, name, x, vy, MUTED, 12);
      tag(ctx, num(v), x, vy + 26, AMB, wide ? 24 : 20, "left", 800);
    });
    const gy = vy + (wide ? 26 : 26), gxx = wide ? gx + 420 : rx;
    if (wide) { cap(ctx, T.gap, gxx, vy, MUTED, 12); tag(ctx, num(q.gap), gxx, gy, OK, 24, "left", 800); }
    else { tag(ctx, `${T.gap} ${num(q.gap)}`, rx, vy + 56, OK, 13, "left", 800); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={480}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pick}>
        <span>{T.pick}</span>
        {T.shapes.map((s, i) => (
          <button key={s} type="button" className={si === i ? "on" : ""} onClick={() => { setSi(i); off.current = [...SMALL_START[i]]; }}>{s}</button>
        ))}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07a · A pixel outside the 3×3 window moves the LS output              */
/* ------------------------------------------------------------------ */

const W_BASE = lsWeightMap(X);

export function FarFig() {
  const T = repFig.far;
  const v = useRef(X[0][0]);
  const [edited, setEdited] = useState(false);
  const vd = useVDrag();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, img = withPixel(0, 0, v.current), [cr, cc] = CENTER;
    const Wt = lsWeights(img, cr, cc), out = lsAt(img, cr, cc), mean = wideMean(img, cr, cc), wmap = lsWeightMap(img);
    const ic = wide ? 44 : 36, ix = wide ? 24 : 16, iy = wide ? 46 : 42;
    cap(ctx, T.wide, ix, iy - 16, MUTED, 12);
    grid(ctx, img, ix, iy, ic, { fill: (r, c) => (r === 0 && c === 0 ? rgba(BAD, 0.14) : Math.abs(r - cr) <= 1 && Math.abs(c - cc) <= 1 ? rgba(AMB, 0.12) : "#ffffff") });
    box(ctx, ix - 5, iy - 5, 5 * ic + 10, 5 * ic + 10, MUTED, 1.4, [5, 4]);
    box(ctx, ix + ic, iy + ic, 3 * ic, 3 * ic, AMB, 2.8);
    tag(ctx, T.narrow, ix, iy + 5 * ic + 20, AMB, 11.5, "left", 700);
    if (f.fresh) updown(ctx, ix + ic / 2, iy + ic / 2, ic, BAD, t, !f.reduce);
    if (f.fresh) tag(ctx, T.hint, ix, iy + 5 * ic + 40, BAD, 12, "left", 700);
    f.add({ id: "corner", x: ix + ic / 2, y: iy + ic / 2, w: ic, hh: ic, move: (_px, py) => {
      const nv = clamp(vd.value("corner", py, v.current, 16), 0, 9);
      if (nv !== v.current) { v.current = nv; setEdited(nv !== X[0][0]); }
    } });

    // the two ways to get the centre output
    const mx = wide ? ix + 5 * ic + 50 : 16, my = wide ? 52 : iy + 5 * ic + 70, kc = wide ? 28 : 24;
    const panel = (g: Grid, x: number, y: number, name: string, col: string, val: number, hi: boolean) => {
      cap(ctx, name, x, y - 12, col, 12.5);
      grid(ctx, g, x, y, kc, { frame: col, fill: (r, c) => (hi && r === 0 && c === 1 ? rgba(AMB, 0.3) : signTint(g[r][c])), label: (r, c) => num(g[r][c], 2), size: g === K3 ? undefined : 11 });
      tag(ctx, `${T.out} ${num(val, 2)}`, x + 3 * kc + 14, y + 1.5 * kc, col, wide ? 20 : 17, "left", 800);
    };
    panel(K3, mx, my, `${T.fixed}`, C3, 7, false);
    panel(Wt, mx, my + 3 * kc + 44, `${T.ls}`, AMB, out, true);
    tag(ctx, `${T.mean} ${num(mean, 2)}`, mx, my + 6 * kc + 70, MUTED, 12.5, "left", 650);

    // the map of the top-middle weight at every position
    const pc = wide ? 30 : 26, px0 = wide ? w - 24 - 5 * pc : w - 16 - 5 * pc, py0 = wide ? 62 : my + 6 * kc + 120;
    if (wide) { cap(ctx, T.map, w - 24, py0 - 16, MUTED, 12, "right"); }
    else cap(ctx, T.map, 16, py0 - 16, MUTED, 12);
    const px1 = wide ? px0 : 16;
    grid(ctx, wmap, px1, py0, pc, {
      label: (r, c) => num(wmap[r][c], 1), size: 11,
      fill: (r, c) => rgba(AMB, clamp((wmap[r][c] - 1.5) / 2.5, 0, 1) * 0.45),
      color: (r, c) => (Math.abs(wmap[r][c] - W_BASE[r][c]) > 1e-9 ? BAD : INK),
    });
    wmap.forEach((row, r) => row.forEach((val, c) => { if (Math.abs(val - W_BASE[r][c]) > 1e-9) box(ctx, px1 + c * pc + 2, py0 + r * pc + 2, pc - 4, pc - 4, BAD, 1.5); }));
    if (edited) tag(ctx, T.changed, px1, py0 + 5 * pc + 16, BAD, 11.5, "left", 700);
  });
  const props2 = { ...props, onPointerDown: (e: Parameters<typeof props.onPointerDown>[0]) => { vd.reset(); props.onPointerDown(e); } };
  return (
    <Figure canvasRef={ref} props={props2} h={330} hm={720}>
      {edited ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { v.current = X[0][0]; setEdited(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07b · Scale the whole image: the fixed conv is a line, LS bends       */
/* ------------------------------------------------------------------ */

export function ScaleFig() {
  const T = repFig.scale;
  const [s, setS] = useState(1);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, at1 = lsScale(1).ls;
    const x0 = wide ? 56 : 40, x1 = wide ? w - 290 : w - 16, y0 = 24, y1 = wide ? h - 44 : 250;
    const XS = (v: number) => x0 + (v / 2) * (x1 - x0), YV = (v: number) => y1 - (v / 46) * (y1 - y0);
    for (let v = 0; v <= 2; v += 0.5) { seg(ctx, XS(v), y0, XS(v), y1, "rgba(15,23,42,0.06)", 1); text(ctx, num(v), XS(v), y1 + 12, MUTED, 11, "center", 500); }
    for (let v = 0; v <= 40; v += 10) { seg(ctx, x0, YV(v), x1, YV(v), "rgba(15,23,42,0.06)", 1); text(ctx, `${v}`, x0 - 8, YV(v), MUTED, 11, "right", 500); }
    tag(ctx, T.s, x1, y1 + 30, MUTED, 11.5, "right", 600);
    tag(ctx, T.out, x0 + 4, y0 - 8, MUTED, 11.5, "left", 600);
    const curve = (fn: (v: number) => number, col: string, lw: number, dash?: number[]) => {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.beginPath();
      for (let i = 0; i <= 60; i++) { const v = (i / 60) * 2, y = YV(fn(v)); if (i) ctx.lineTo(XS(v), y); else ctx.moveTo(XS(v), y); }
      ctx.stroke(); ctx.restore();
    };
    curve((v) => at1 * v, "rgba(107,114,128,0.7)", 1.6, [5, 4]);
    curve((v) => lsScale(v).fixed, C3, 2.8);
    curve((v) => lsScale(v).ls, AMB, 2.8);
    const cur = lsScale(s);
    seg(ctx, XS(s), y0, XS(s), y1, "rgba(31,36,48,0.25)", 1.2, [3, 4]);
    disc(ctx, XS(s), YV(cur.fixed), 5.5, C3, "#ffffff", 1.6);
    disc(ctx, XS(s), YV(at1 * s), 4.5, "#9aa1ad", "#ffffff", 1.4);
    disc(ctx, XS(s), YV(cur.ls), 7, AMB, "#ffffff", 2);
    grip(ctx, XS(s), YV(cur.ls), AMB, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, XS(s) - 16, YV(cur.ls) - 18, AMB, 12, "right", 700);
    f.add({ id: "s", x: XS(s), y: YV(cur.ls), move: (px) => setS(Math.round(clamp(((px - x0) / (x1 - x0)) * 2, 0, 2) * 20) / 20) });
    // labels at the right end of each curve
    tag(ctx, T.ls, XS(1.7) - 10, YV(lsScale(1.7).ls) - 8, AMB, 12, "right", 800);
    tag(ctx, T.fixed, XS(1.7), YV(lsScale(1.7).fixed) + 16, C3, 12, "center", 800);

    const rx = wide ? w - 260 : 16, ry = wide ? 44 : y1 + 50;
    const rows: [string, number, string][] = [[T.fixed, cur.fixed, C3], [T.ls, cur.ls, AMB], [T.line, at1 * s, "#6b7280"]];
    if (wide) {
      tag(ctx, `s = ${s.toFixed(2)}`, rx, ry, INK, 16, "left", 800);
      rows.forEach(([name, val, col], i) => { cap(ctx, name, rx, ry + 36 + i * 58, col, 12); tag(ctx, num(val, 2), rx, ry + 60 + i * 58, col, 22, "left", 800); });
    } else {
      tag(ctx, `s = ${s.toFixed(2)}`, 16, ry, INK, 14, "left", 800);
      rows.forEach(([name, val, col], i) => { tag(ctx, name, 16, ry + 28 + i * 26, col, 12, "left", 700); tag(ctx, num(val, 2), w - 16, ry + 28 + i * 26, col, 15, "right", 800); });
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={320} hm={420}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.s} <b>{s.toFixed(2)}</b></span>
        <input type="range" min={0} max={2} step={0.05} value={s} onChange={(e) => setS(Number(e.target.value))} />
      </label>
    </Figure>
  );
}
