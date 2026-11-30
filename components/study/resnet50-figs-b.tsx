"use client";

/** ResNet-50 essay figures for 04 (convolution), 05 (stage by stage), 06 (bottleneck cost) and 07 (1×1 conv as a projection). */

import { useMemo, useRef, useState } from "react";
import { COL, INK, MUTED, chip, clamp, clipTo, disc, fmt, grip, paper, plane, rgba, seg, tag, text, useFig, vec, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import { CAT_HEAD_GRAY_16, CAT_SRC } from "./cat-grids";
import { rnFig } from "./resnet50-essay-copy";
import { A_IDX, B_IDX, MAP2, STAGES, W1, bottleneck, cellPixels, midMacs, numbersIn, proj } from "./resnet50-essay-math";
import { grouped, rrect, useImg } from "./resnet50-fig-util";

const KEEP = COL.win;
const VAL = COL.b;
const NEG = COL.neg;
const TUNE = COL.q;
const A_COL = COL.word[1];
const B_COL = COL.word[2];

function Seg({ label, options, value, set }: { label: string; options: string[]; value: number; set: (i: number) => void }) {
  return (
    <div className="ad-ctl ad-seg" role="group" aria-label={label}>
      <span>{label}</span>
      {options.map((o, i) => <button key={o} type="button" className={value === i ? "on" : ""} onClick={() => set(i)}>{o}</button>)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · a 3×3 kernel slid over the cat                                  */
/* ------------------------------------------------------------------ */

const KERNEL = [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]];
const IMG = CAT_HEAD_GRAY_16;
const NOUT = IMG.length - 2;
const CONV: number[][] = Array.from({ length: NOUT }, (_, i) => Array.from({ length: NOUT }, (_, j) => {
  let s = 0;
  for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) s += KERNEL[u][v] * IMG[i + u][j + v];
  return s;
}));
const CONV_MAX = Math.max(...CONV.flat().map(Math.abs));
const START = (() => { let best = [0, 0], bv = -1; CONV.forEach((r, i) => r.forEach((v, j) => { if (i % 2 === 0 && j % 2 === 0 && Math.abs(v) > bv) { bv = Math.abs(v); best = [i, j]; } })); return best; })();

export function ConvFig() {
  const T = rnFig.conv;
  const [si, setSi] = useState(0);
  const pos = useRef<number[]>([...START]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, stride = si ? 2 : 1, n = IMG.length;
    const S = wide ? h - 54 : Math.min(w - 20, 300), cs = S / n, ix = wide ? 16 : (w - S) / 2, iy = 30;
    tag(ctx, T.input, ix, 14, INK, 12.5, "left", 800);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const g = Math.round(IMG[r][c] * 255);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect(ix + c * cs, iy + r * cs, cs + 0.5, cs + 0.5);
    }
    // snap the window to the stride
    const [pi, pj] = pos.current, i = Math.min(NOUT - 1, Math.round(pi / stride) * stride), j = Math.min(NOUT - 1, Math.round(pj / stride) * stride);
    ctx.save(); ctx.strokeStyle = TUNE; ctx.lineWidth = 3; ctx.strokeRect(ix + j * cs, iy + i * cs, 3 * cs, 3 * cs); ctx.restore();
    ctx.fillStyle = rgba(TUNE, 0.14); ctx.fillRect(ix + j * cs, iy + i * cs, 3 * cs, 3 * cs);
    const wx = ix + (j + 1.5) * cs, wy = iy + (i + 1.5) * cs;
    grip(ctx, wx, wy, TUNE, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, wx + 2 * cs, wy - 2 * cs, TUNE, 12, "left", 700);
    f.add({ id: "win", x: wx, y: wy, r: 3 * cs, move: (mx, my) => { pos.current = [clamp(Math.round((my - iy) / cs - 1.5), 0, NOUT - 1), clamp(Math.round((mx - ix) / cs - 1.5), 0, NOUT - 1)]; } });
    // the kernel and the sum
    const kc = wide ? 30 : 24, kx = wide ? ix + S + 34 : ix, ky = wide ? 70 : iy + S + 40;
    tag(ctx, T.kernel, kx, ky - 16, INK, 12.5, "left", 800);
    KERNEL.forEach((row, u) => row.forEach((v, q) => {
      ctx.fillStyle = v > 0 ? rgba(VAL, 0.22) : v < 0 ? rgba(NEG, 0.22) : "rgba(15,23,42,0.05)";
      ctx.fillRect(kx + q * kc, ky + u * kc, kc - 2, kc - 2);
      text(ctx, v > 0 ? "+1" : v < 0 ? "−1" : "0", kx + q * kc + kc / 2 - 1, ky + u * kc + kc / 2 - 1, INK, 12, "center", 700);
    }));
    const val = CONV[i][j];
    tag(ctx, T.sum, kx, ky + 3 * kc + 18, MUTED, 11.5, "left", 600);
    tag(ctx, fmt(val, 2), kx, ky + 3 * kc + 42, val > 0 ? VAL : val < 0 ? NEG : INK, wide ? 22 : 18, "left", 800);
    // the output map
    const no = Math.floor((NOUT - 1) / stride) + 1, OS = wide ? (n - 2) * cs : Math.min(w - kx - 3 * kc - 40, 200), oc = OS / no;
    const ox = wide ? kx + 3 * kc + 60 : w - OS - 12, oy = wide ? iy : ky - 8;
    tag(ctx, T.output(no), ox, oy - 16, INK, 12.5, "left", 800);
    for (let r = 0; r < no; r++) for (let c = 0; c < no; c++) {
      const v = CONV[r * stride][c * stride], a = 0.08 + 0.85 * Math.abs(v) / CONV_MAX;
      ctx.fillStyle = v >= 0 ? rgba(VAL, a) : rgba(NEG, a);
      ctx.fillRect(ox + c * oc, oy + r * oc, oc - 1, oc - 1);
    }
    const orr = i / stride, occ = j / stride;
    ctx.save(); ctx.strokeStyle = TUNE; ctx.lineWidth = 3; ctx.strokeRect(ox + occ * oc - 1, oy + orr * oc - 1, oc + 1, oc + 1); ctx.restore();
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={600}>
      <Seg label={T.stride} options={["1", "2"]} value={si} set={setSi} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · ResNet-50 stage by stage: coarser cells, more numbers per cell   */
/* ------------------------------------------------------------------ */

export function FlowFig() {
  const T = rnFig.flow;
  const [sel, setSel] = useState(3);
  const cell = useRef<number[]>([0.62, 0.38]);
  const img = useImg(CAT_SRC.square);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, st = STAGES[sel], H = st.H;
    const S = wide ? h - 110 : Math.min(w - 20, 250), ix = wide ? 16 : (w - S) / 2, iy = 14;
    // the photo with this stage's grid
    if (img.current) ctx.drawImage(img.current, ix, iy, S, S);
    else { ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(ix, iy, S, S); }
    const isFc = st.id === "fc";
    if (isFc) { ctx.fillStyle = "rgba(255,255,255,0.72)"; ctx.fillRect(ix, iy, S, S); }
    const step = S / H;
    if (step >= 4 && H > 1) {
      ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 1; ctx.beginPath();
      for (let q = 1; q < H; q++) { ctx.moveTo(ix + q * step, iy); ctx.lineTo(ix + q * step, iy + S); ctx.moveTo(ix, iy + q * step); ctx.lineTo(ix + S, iy + q * step); }
      ctx.stroke(); ctx.restore();
    }
    const cxI = Math.min(H - 1, Math.floor(cell.current[0] * H)), cyI = Math.min(H - 1, Math.floor(cell.current[1] * H));
    const hx = ix + cxI * step, hy = iy + cyI * step;
    if (!isFc) {
      ctx.save(); ctx.strokeStyle = TUNE; ctx.lineWidth = 2.6; ctx.strokeRect(hx - 1, hy - 1, Math.max(3, step) + 2, Math.max(3, step) + 2); ctx.restore();
      ctx.fillStyle = rgba(TUNE, 0.25); ctx.fillRect(hx, hy, Math.max(3, step), Math.max(3, step));
    }
    const gx = hx + Math.max(3, step) / 2, gy = hy + Math.max(3, step) / 2;
    if (H > 1) {
      grip(ctx, gx, gy, TUNE, t, f.fresh && !f.reduce);
      f.add({ id: "cell", x: gx, y: gy, r: Math.max(24, step), move: (mx, my) => { cell.current = [clamp((mx - ix) / S, 0, 0.999), clamp((my - iy) / S, 0, 0.999)]; } });
    }
    // the numbers written in that one cell, one dot each
    const pitch = wide ? 4.4 : 3.4, cols = 32, n = st.C;
    const dx = wide ? ix + S + 40 : ix, dy = wide ? 40 : iy + S + 40;
    tag(ctx, isFc ? T.scores(n) : T.perCell(grouped(n)), dx, dy - 18, TUNE, 12.5, "left", 800);
    ctx.fillStyle = rgba(isFc ? VAL : TUNE, 0.85);
    for (let q = 0; q < n; q++) ctx.fillRect(dx + (q % cols) * pitch, dy + Math.floor(q / cols) * pitch, pitch - 1, pitch - 1);
    if (H > 1) seg(ctx, gx, gy, dx - 4, dy + 2, rgba(TUNE, 0.5), 1.3, [4, 4]);
    // readouts
    const rx = wide ? dx + cols * pitch + 34 : dx + cols * pitch + 18, ry = dy + (wide ? 4 : 10), lh = wide ? 50 : 40, big = wide ? 18 : 14;
    const R: [string, string][] = [
      [T.shape, H > 1 ? `${H} × ${H} × ${st.C}` : `${st.C}`],
      [T.count, grouped(numbersIn(st))],
    ];
    if (H > 1) R.push([T.footprint, `${cellPixels(st)} × ${cellPixels(st)}`]);
    if (midMacs(st)) R.push([T.macs, grouped(midMacs(st))]);
    R.forEach(([a, b], q) => { tag(ctx, a, rx, ry + q * lh, MUTED, wide ? 12 : 11, "left", 600); tag(ctx, b, rx, ry + q * lh + (wide ? 22 : 18), INK, big, "left", 800); });
    if (st.id === "layer2" || st.id === "layer3") tag(ctx, T.patchcore, rx, ry + R.length * lh + 6, TUNE, 12, "left", 800);
    // the stage strip: tap a stage
    const rowsN = wide ? 1 : 2, per = Math.ceil(STAGES.length / rowsN), sw = (w - 24) / per, sy0 = wide ? h - 54 : h - 92;
    STAGES.forEach((s, q) => {
      const r = Math.floor(q / per), c = q % per, cx = 12 + c * sw + sw / 2, cy = sy0 + r * 44, on = q === sel;
      const pc = s.id === "layer2" || s.id === "layer3";
      chip(ctx, cx, cy, sw - 8, 26, T.names[q], { fill: on ? rgba(TUNE, 0.18) : "#ffffff", stroke: on ? TUNE : pc ? rgba(TUNE, 0.55) : "rgba(15,23,42,0.22)", color: on ? INK : MUTED, size: wide ? 12.5 : 11.5, lw: on ? 2 : 1.2 });
      text(ctx, s.H > 1 ? `${s.H}²×${s.C}` : `${s.C}`, cx, cy + 22, MUTED, 11, "center", 500);
      if (q < STAGES.length - 1 && c < per - 1) seg(ctx, cx + sw / 2 - 4, cy, cx + sw / 2 + 4, cy, "rgba(15,23,42,0.3)", 1.2);
      f.add({ id: `s${q}`, x: cx, y: cy + 6, w: sw - 4, hh: 40, tap: () => setSel(q) });
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={650}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => setSel((s) => Math.max(0, s - 1))}>{T.prev}</button>
        <button type="button" onClick={() => setSel((s) => Math.min(STAGES.length - 1, s + 1))}>{T.next}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · bottleneck: squeeze the waist, watch the weight areas            */
/* ------------------------------------------------------------------ */

const CH = [256, 512, 1024, 2048];
const RS = [1, 2, 4, 8, 16];

export function BottleneckFig() {
  const T = rnFig.bottle;
  const [ci, setCi] = useState(0);
  const [ri, setRi] = useState(2);
  const C = CH[ci], m = C / RS[ri];
  const cost = useMemo(() => bottleneck(C, m), [C, m]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    // the block: four bars centred like an hourglass, widths = channel counts, the shortcut on the left
    const bx = wide ? 56 : 44, bwFull = wide ? 200 : 120, cx = bx + bwFull / 2, by = wide ? 34 : 26, gap = wide ? 72 : 50, bh = 18;
    const widths = [C, m, m, C], names = [T.inC(C), T.mid(m), T.mid(m), T.outC(C)], convs = [T.reduce, T.mid3, T.expand];
    widths.forEach((cw, q) => {
      const ww = Math.max(4, (bwFull * cw) / C), y = by + q * gap;
      rrect(ctx, cx - ww / 2, y, ww, bh, 4, q === 1 || q === 2 ? rgba(TUNE, 0.6) : rgba(VAL, 0.6), null);
      if (ww >= 70) text(ctx, names[q], cx, y + bh / 2, "#ffffff", 11.5, "center", 700);
      else tag(ctx, names[q], cx + ww / 2 + 22, y + bh / 2, MUTED, 11.5, "left", 700);
      if (q < 3) {
        const nw = (bwFull * widths[q + 1]) / C;
        ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.beginPath();
        ctx.moveTo(cx - ww / 2, y + bh); ctx.lineTo(cx + ww / 2, y + bh); ctx.lineTo(cx + nw / 2, y + gap); ctx.lineTo(cx - nw / 2, y + gap); ctx.closePath(); ctx.fill(); ctx.restore();
        tag(ctx, convs[q], bx + bwFull + 14, y + bh + (gap - bh) / 2, INK, wide ? 12.5 : 11.5, "left", 700);
      }
    });
    // shortcut
    const sx = bx - (wide ? 28 : 22), ay = by + 3 * gap + bh + 18;
    ctx.save(); ctx.strokeStyle = KEEP; ctx.lineWidth = 2.6; ctx.beginPath();
    ctx.moveTo(bx - 2, by + bh / 2); ctx.lineTo(sx, by + bh / 2); ctx.lineTo(sx, ay); ctx.lineTo(cx - 12, ay); ctx.stroke(); ctx.restore();
    seg(ctx, cx, by + 3 * gap + bh, cx, ay - 11, rgba(VAL, 0.6), 2);
    disc(ctx, cx, ay, 11, "#ffffff", KEEP, 2);
    text(ctx, "+", cx, ay + 1, INK, 15, "center", 800);
    // the waist handle
    const wx = cx + (bwFull * m) / C / 2, wy = by + 1.5 * gap + bh / 2;
    seg(ctx, wx, by + gap, wx, by + 2 * gap + bh, rgba(TUNE, 0.7), 1.4, [3, 3]);
    grip(ctx, wx, wy, TUNE, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, cx, by + 2 * gap + bh + (gap - bh) / 2, TUNE, 12, "center", 700);
    f.add({ id: "waist", x: wx, y: wy, r: 28, move: (mx) => {
      const frac = clamp((2 * (mx - cx)) / bwFull, 1 / 16, 1), r = 1 / frac;
      let best = 0;
      RS.forEach((v, q) => { if (Math.abs(Math.log(v / r)) < Math.abs(Math.log(RS[best] / r))) best = q; });
      if (best !== ri) setRi(best);
    } });
    // the weights of each conv as areas: a 1×1 is a C × m sheet, a 3×3 is nine m × m sheets
    const big = wide ? 240 : 132, u = big / (3 * C);
    const px0 = wide ? 380 : 14, py0 = wide ? 64 : ay + 52;
    const pieces: [number, number, string, number][] = [[C * u, m * u, T.reduce, cost.reduce], [3 * m * u, 3 * m * u, T.mid3, cost.mid], [m * u, C * u, T.expand, cost.expand]];
    const baseY = py0 + C * u;
    tag(ctx, T.pieces, px0, py0 - 26, INK, 12.5, "left", 800);
    let px = px0;
    pieces.forEach(([pw, ph, nm, v], q) => {
      const y = baseY - ph;
      ctx.fillStyle = rgba(q === 1 ? TUNE : VAL, 0.6);
      ctx.fillRect(px, y, Math.max(1.5, pw), Math.max(1.5, ph));
      if (q === 1 && m * u > 6) {
        ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 1; ctx.beginPath();
        for (let z = 1; z < 3; z++) { ctx.moveTo(px + z * m * u, y); ctx.lineTo(px + z * m * u, y + ph); ctx.moveTo(px, y + z * m * u); ctx.lineTo(px + pw, y + z * m * u); }
        ctx.stroke(); ctx.restore();
      }
      text(ctx, nm, px, baseY + 14, MUTED, 11, "left", 600);
      text(ctx, grouped(v), px, baseY + 29, INK, wide ? 12.5 : 11, "left", 700);
      px += Math.max(pw, wide ? 60 : 50) + (wide ? 16 : 8);
    });
    // the plain 3×3 for comparison, with a square of the bottleneck's total area in its corner
    const nx = w - big - (wide ? 30 : 14), ny = py0;
    tag(ctx, T.naive, nx, ny - 26, INK, 12.5, "left", 800);
    ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(nx, ny, big, big);
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.35)"; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]); ctx.strokeRect(nx, ny, big, big); ctx.restore();
    const side = Math.min(big * 1.12, big * Math.sqrt(cost.total / cost.naive));
    let sxp = nx;
    [cost.reduce, cost.mid, cost.expand].forEach((v, q) => { const sw = (side * v) / cost.total; ctx.fillStyle = rgba(q === 1 ? TUNE : VAL, 0.6); ctx.fillRect(sxp, ny + big - side, sw, side); sxp += sw; });
    text(ctx, grouped(cost.naive), nx + big - 8, ny + 16, INK, wide ? 14 : 12, "right", 800);
    if (wide) tag(ctx, T.same, nx + Math.min(side, big) + 6, ny + big - Math.min(side, big) / 2, MUTED, 11, "left", 600);
    else tag(ctx, T.same, nx, ny + big + 13, MUTED, 11, "left", 600);
    // verdict
    const vx = wide ? px0 : 14, vy = wide ? baseY + 66 : h - 46;
    tag(ctx, `${T.total} ${grouped(cost.total)}`, vx, vy, INK, wide ? 14 : 12.5, "left", 800);
    tag(ctx, cost.saving >= 1 ? T.saving(fmt(cost.saving, cost.saving >= 10 ? 0 : 1)) : T.costlier(fmt(1 / cost.saving, 2)), vx, vy + 24, cost.saving >= 1 ? KEEP : NEG, wide ? 16 : 13.5, "left", 800);
    tag(ctx, T.share(Math.round(cost.midShare * 100)), wide ? vx : w - 14, wide ? vy + 50 : vy + 24, MUTED, 12, wide ? "left" : "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={470}>
      <Seg label={T.channels} options={CH.map(String)} value={ci} set={setCi} />
      <Seg label={T.ratio} options={RS.map((r) => `1/${r}`)} value={ri} set={setRi} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · a 1×1 conv: every position projected onto the same arrow         */
/* ------------------------------------------------------------------ */

const P_BOUNDS: Bounds = [-0.45, 3.6, -0.45, 3.6];
const yMax = Math.max(...MAP2.map((x) => Math.hypot(x[0], x[1]))) * 1.5;

export function ProjectFig() {
  const T = rnFig.proj;
  const wv = useRef<number[]>([...W1]);
  const [sel, setSel] = useState(A_IDX);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, W = wv.current, wl = Math.hypot(W[0], W[1]) || 1, d = [W[0] / wl, W[1] / wl];
    const ms = wide ? 150 : Math.min(150, (w - 40) / 2), mc = ms / 4;
    const P = wide ? plane(ms + 60, 10, w - ms - 70, h - 20, P_BOUNDS) : plane(10, 10, w - 20, h - ms - 120, P_BOUNDS);
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 1);
    seg(ctx, P.X(-5 * d[0]), P.Y(-5 * d[1]), P.X(8 * d[0]), P.Y(8 * d[1]), rgba(TUNE, 0.45), 1.3, [6, 5]);
    MAP2.forEach((x, q) => {
      const s = (proj(W, x) / (wl * wl)), foot = [s * W[0], s * W[1]], hl = q === A_IDX || q === B_IDX || q === sel;
      seg(ctx, P.X(x[0]), P.Y(x[1]), P.X(foot[0]), P.Y(foot[1]), hl ? rgba(INK, 0.45) : "rgba(15,23,42,0.13)", 1, [2, 3]);
      disc(ctx, P.X(foot[0]), P.Y(foot[1]), hl ? 4 : 2.5, hl ? (q === A_IDX ? A_COL : q === B_IDX ? B_COL : INK) : "rgba(15,23,42,0.35)", null);
    });
    MAP2.forEach((x, q) => {
      const col = q === A_IDX ? A_COL : q === B_IDX ? B_COL : q === sel ? INK : "rgba(15,23,42,0.45)";
      disc(ctx, P.X(x[0]), P.Y(x[1]), q === sel ? 7 : 5.5, col, "#ffffff", 1.6);
      f.add({ id: `d${q}`, x: P.X(x[0]), y: P.Y(x[1]), r: 12, tap: () => setSel(q) });
    });
    vec(ctx, P, [0, 0], W, TUNE, 3.4);
    ctx.restore();
    tag(ctx, "A", P.X(MAP2[A_IDX][0]) + 10, P.Y(MAP2[A_IDX][1]) - 10, A_COL, 13, "left", 800);
    tag(ctx, "B", P.X(MAP2[B_IDX][0]) + 10, P.Y(MAP2[B_IDX][1]) - 10, B_COL, 13, "left", 800);
    tag(ctx, T.ch1, P.X(3.5), P.Y(0) - 12, MUTED, 11.5, "right", 600);
    tag(ctx, T.ch2, P.X(0) + 8, P.Y(3.45), MUTED, 11.5, "left", 600);
    const tx = P.X(W[0]), ty = P.Y(W[1]);
    grip(ctx, tx, ty, TUNE, t, f.fresh && !f.reduce);
    tag(ctx, `w = (${fmt(W[0], 2)}, ${fmt(W[1], 2)})`, tx + 14, ty + 18, TUNE, 12.5, "left", 800);
    if (f.fresh) tag(ctx, T.hint, tx + 14, ty - 18, TUNE, 12, "left", 700);
    f.add({ id: "w", x: tx, y: ty, r: 24, move: (mx, my) => {
      const u = clamp(P.U(mx), -0.4, 1.6), v = clamp(P.V(my), -0.4, 1.6);
      if (Math.hypot(u, v) > 0.25) { wv.current = [Math.round(u * 20) / 20, Math.round(v * 20) / 20]; if (!moved) setMoved(true); }
    } });
    // the input map (two channels per position) and the output map (one number per position)
    const mx = wide ? 20 : 14, my1 = wide ? 30 : h - ms - 60, mx2 = wide ? 20 : w - ms - 14, my2 = wide ? my1 + ms + 44 : my1;
    tag(ctx, T.inMap, mx, my1 - 14, INK, 12, "left", 800);
    tag(ctx, T.outMap, mx2, my2 - 14, INK, 12, "left", 800);
    MAP2.forEach((x, q) => {
      const r = Math.floor(q / 4), c = q % 4, x0 = mx + c * mc, y0 = my1 + r * mc, x2 = mx2 + c * mc, y2 = my2 + r * mc, y = proj(W, x);
      ctx.fillStyle = "rgba(15,23,42,0.04)"; ctx.fillRect(x0 + 1, y0 + 1, mc - 2, mc - 2);
      const bh = (mc - 10) / 3.4;
      ctx.fillStyle = rgba(VAL, 0.7); ctx.fillRect(x0 + mc * 0.26, y0 + mc - 4 - x[0] * bh, mc * 0.18, x[0] * bh);
      ctx.fillStyle = rgba(COL.word[1], 0.55); ctx.fillRect(x0 + mc * 0.56, y0 + mc - 4 - x[1] * bh, mc * 0.18, x[1] * bh);
      ctx.fillStyle = y >= 0 ? rgba(TUNE, 0.1 + 0.8 * clamp(y / yMax, 0, 1)) : rgba(NEG, 0.1 + 0.8 * clamp(-y / yMax, 0, 1));
      ctx.fillRect(x2 + 1, y2 + 1, mc - 2, mc - 2);
      text(ctx, fmt(y, 1), x2 + mc / 2, y2 + mc / 2, y / yMax > 0.55 ? "#ffffff" : INK, 11, "center", 700);
      const mark = q === A_IDX ? ["A", A_COL] : q === B_IDX ? ["B", B_COL] : null;
      if (mark || q === sel) {
        ctx.save(); ctx.strokeStyle = mark ? mark[1] : INK; ctx.lineWidth = 2; ctx.strokeRect(x0 + 1, y0 + 1, mc - 2, mc - 2); ctx.strokeRect(x2 + 1, y2 + 1, mc - 2, mc - 2); ctx.restore();
      }
      if (mark) text(ctx, mark[0], x0 + 7, y0 + 9, mark[1], 11, "center", 800);
      f.add({ id: `m${q}`, x: x0 + mc / 2, y: y0 + mc / 2, w: mc, hh: mc, tap: () => setSel(q) });
      f.add({ id: `o${q}`, x: x2 + mc / 2, y: y2 + mc / 2, w: mc, hh: mc, tap: () => setSel(q) });
    });
    // A and B after the 1×1 conv
    const ya = proj(W, MAP2[A_IDX]), yb = proj(W, MAP2[B_IDX]), same = Math.abs(ya - yb) < 0.005;
    const rx = wide ? 20 : 14, ry = wide ? h - 20 : h - 26;
    tag(ctx, `A ${fmt(ya, 2)} · B ${fmt(yb, 2)}`, rx, ry, INK, wide ? 13.5 : 12.5, "left", 800);
    tag(ctx, same ? T.same : T.differ, wide ? rx + 150 : w - 14, ry, same ? NEG : KEEP, 12.5, wide ? "left" : "right", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={620}>
      <div className="ad-ctl ad-seg">
        {moved ? <button type="button" onClick={() => { wv.current = [...W1]; setMoved(false); }}>{T.reset}</button> : <span>{T.tap}</span>}
      </div>
    </Figure>
  );
}
