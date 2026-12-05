"use client";

/** U-Net 05–10 as an essay: the patch dilemma, receptive field and lost outline, the stamp, skip fusion, the U itself, overlap-tile and elastic deformation. */

import { useEffect, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { INK, MUTED, clamp, disc, ease, grip, rgba, seg, tag, text, textWidth, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { unetFig } from "./unet-essay-copy";
import mealParts from "./meal-parts.json";
import { C, answerCells, box, cellsOf, f2, greenOf, inkOn, marker, outline, useImage } from "./unet-figs-kit";
import {
  PATCH_PICKS, PATCH_SIZES, PHOTO, STAMP_COPY, STAMP_LEARNED, TILE, TRUTH, UN, bestStamp, bilinearUp, NODE_POS, displaceAt, downThenUp, encoderRF,
  iou, partMask, patchMean, patchPredict, randomNodes, rmse, skipFusion, transposedUp, uStages, type Grid,
} from "./unet-math";
import { CROP, P1, PHOTO8, WN, pool } from "./unet-walk-math";
import type { Ctx } from "./kit";

/* ------------------------------------------------------------------ */
/* 05 · sliding window: one patch size for every pixel                  */
/* ------------------------------------------------------------------ */

const PRED = PATCH_SIZES.map((k) => patchPredict(PHOTO, k));
const PIOU = PRED.map((p) => iou(p, TRUTH));
const word = (v: number, T: { cell: string; bg: string }) => (v ? T.cell : T.bg);

export function PatchFig() {
  const T = unetFig.patch;
  const [ki, setKi] = useState(1);
  const at = useRef<[number, number]>([...PATCH_PICKS.arm]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const k = PATCH_SIZES[ki], half = (k - 1) / 2, [pr, pcl] = at.current, wide = w >= 620;
    const S = wide ? 250 : Math.floor((w - 46) / 2), c = S / UN;
    const x0 = wide ? 24 : 16, x1 = x0 + S + (wide ? 26 : 14), y0 = wide ? 40 : 34;
    tag(ctx, T.photo, x0, y0 - 16, MUTED, 11.5, "left", 700);
    cellsOf(ctx, UN, x0, y0, S, (r, q) => greenOf(PHOTO.d[r * UN + q]), 0.5);
    box(ctx, x0, y0, S, S, C.frame);
    const fx = Math.max(0, pcl - half), fy = Math.max(0, pr - half), fx2 = Math.min(UN, pcl + half + 1), fy2 = Math.min(UN, pr + half + 1);
    ctx.save(); ctx.fillStyle = rgba(C.up, 0.18); ctx.fillRect(x0 + fx * c, y0 + fy * c, (fx2 - fx) * c, (fy2 - fy) * c); ctx.restore();
    box(ctx, x0 + fx * c, y0 + fy * c, (fx2 - fx) * c, (fy2 - fy) * c, C.up, 2.5);
    const hx = x0 + (pcl + 0.5) * c, hy = y0 + (pr + 0.5) * c;
    grip(ctx, hx, hy, C.up, t, f.fresh && !f.reduce);
    if (f.fresh) {
      const room = hx - 16 - textWidth(ctx, T.hint, 11.5, 700) > 2;
      tag(ctx, T.hint, room ? hx - 16 : hx + 16, hy + 26, rgba(C.up, 0.95), 11.5, room ? "right" : "left", 700);
    }
    f.add({ id: "patch", x: hx, y: hy, r: 30, move: (px, py) => {
      at.current = [clamp(Math.floor((py - y0) / c), 0, UN - 1), clamp(Math.floor((px - x0) / c), 0, UN - 1)];
    } });
    tag(ctx, `${T.pred} · ${k}×${k}`, x1, y0 - 16, MUTED, 11.5, "left", 700);
    answerCells(ctx, PRED[ki], TRUTH, x1, y0, S, 0.5);
    box(ctx, x1 + pcl * c - 1.5, y0 + pr * c - 1.5, c + 3, c + 3, C.up, 2.2);
    // the followed pixel
    const mean = patchMean(PHOTO, k, pr, pcl), said = mean > 0.5 ? 1 : 0, truth = TRUTH.d[pr * UN + pcl], ok = said === truth;
    const rx = wide ? x1 + S + 34 : 16, ry = wide ? y0 + 8 : y0 + S + 26;
    tag(ctx, `${T.mean} ${f2(mean)}`, rx, ry, C.up, wide ? 16 : 14, "left", 800);
    tag(ctx, `${T.says} ${word(said, T)} · ${T.truth} ${word(truth, T)}`, rx, ry + (wide ? 26 : 22), ok ? C.cat : C.fp, 12.5, "left", 700);
    // IoU for every size
    const bx = wide ? rx : 30, bw = wide ? w - rx - 30 : w - 50, by = wide ? y0 + 110 : ry + 70, bh = wide ? S - 130 : 118;
    tag(ctx, T.iouHead, bx - (wide ? 0 : 14), by - 6, INK, 12.5, "left", 800);
    const top = by + 22, base = top + bh, slot = bw / PATCH_SIZES.length;
    seg(ctx, bx, top, bx + bw, top, "rgba(15,23,42,0.3)", 1, [4, 4]);
    if (wide) text(ctx, "1.00", bx + bw + 4, top, MUTED, 10.5, "left", 500);
    else tag(ctx, "1.00", bx + bw, top - 9, MUTED, 10.5, "right", 600);
    PIOU.forEach((v, i) => {
      const x = bx + i * slot + slot * 0.2, bwi = slot * 0.6, y = base - v * bh, on = i === ki;
      ctx.fillStyle = on ? C.up : "rgba(15,23,42,0.18)"; ctx.fillRect(x, y, bwi, base - y);
      text(ctx, f2(v), x + bwi / 2, y - 9, on ? INK : MUTED, on ? 12 : 10.5, "center", on ? 800 : 600);
      text(ctx, `${PATCH_SIZES[i]}`, x + bwi / 2, base + 12, on ? INK : MUTED, 11, "center", on ? 800 : 600);
      f.add({ id: `b${i}`, x: x + bwi / 2, y: (top + base) / 2, w: slot, hh: bh + 30, tap: () => setKi(i) });
    });
    seg(ctx, bx, base, bx + bw, base, "rgba(15,23,42,0.35)", 1);
    tag(ctx, T.sizeAxis, bx + bw, base + 28, MUTED, 11, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={480}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.size} <b>{PATCH_SIZES[ki]}×{PATCH_SIZES[ki]}</b></span>
        <input type="range" min={0} max={PATCH_SIZES.length - 1} step={1} value={ki} onChange={(e) => setKi(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.follow}>
        <span>{T.follow}</span>
        <button type="button" onClick={() => { at.current = [...PATCH_PICKS.arm]; }}>{T.arm}</button>
        <button type="button" onClick={() => { at.current = [...PATCH_PICKS.speck]; }}>{T.speck}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · receptive field: layer by layer through the encoder             */
/* ------------------------------------------------------------------ */

const RF = encoderRF();
/** Cell ① in the 256×256 photo: cell (row 28, column 19) of the 64-grid, 4 px per cell. */
const CELL_PX = CROP.src / CROP.grid;
const TIP = [(CROP.col + P1[1] + 0.5) * CELL_PX, (CROP.row + P1[0] + 0.5) * CELL_PX];

export function FieldFig() {
  const T = unetFig.field;
  const idx = useRef(RF.length - 1);
  const shown = useRef({ rf: 1, cell: 1 });
  const play = useRef<{ want: number; seen: number; t0: number; on: boolean }>({ want: 0, seen: 0, t0: 0, on: false });
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.4);
  useEffect(() => { if (inView && play.current.want === 0) play.current.want = 1; }, [inView]);
  const img = useImage();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const Pl = play.current;
    if (Pl.want !== Pl.seen) { Pl.seen = Pl.want; Pl.on = true; Pl.t0 = t; }
    if (Pl.on) { const q = f.reduce ? 1 : clamp((t - Pl.t0 - 0.4) / 5.5, 0, 1); idx.current = Math.round(q * (RF.length - 1)); if (q >= 1) Pl.on = false; }
    const st = RF[idx.current], cellPx = 256 / st.res, wide = w >= 620;
    const sh = shown.current, rate = f.reduce ? 1 : 0.14;
    sh.rf += (st.rf - sh.rf) * rate; sh.cell += (cellPx - sh.cell) * rate;
    const S = wide ? Math.min(h - 40, 360) : w - 32, x0 = wide ? 24 : 16, y0 = wide ? 20 : 14, k = S / 256;
    if (img.current) ctx.drawImage(img.current, x0, y0, S, S); else { ctx.fillStyle = C.track; ctx.fillRect(x0, y0, S, S); }
    box(ctx, x0, y0, S, S, C.frame);
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0, S, S); ctx.clip();
    // the feature-map grid at this layer, when it is coarse enough to see
    if (cellPx * k >= 6) {
      ctx.strokeStyle = "rgba(20,24,33,0.16)"; ctx.lineWidth = 1; ctx.beginPath();
      for (let g = cellPx; g < 256; g += cellPx) { ctx.moveTo(x0 + g * k, y0); ctx.lineTo(x0 + g * k, y0 + S); ctx.moveTo(x0, y0 + g * k); ctx.lineTo(x0 + S, y0 + g * k); }
      ctx.stroke();
    }
    const cc = sh.cell, cx = (Math.floor(TIP[0] / cellPx) + 0.5) * cellPx, cy = (Math.floor(TIP[1] / cellPx) + 0.5) * cellPx;
    const rf = sh.rf;
    ctx.fillStyle = rgba(C.up, 0.12); ctx.fillRect(x0 + (cx - rf / 2) * k, y0 + (cy - rf / 2) * k, rf * k, rf * k);
    box(ctx, x0 + (cx - rf / 2) * k, y0 + (cy - rf / 2) * k, rf * k, rf * k, C.up, 2.5);
    ctx.fillStyle = rgba(INK, 0.28); ctx.fillRect(x0 + (cx - cc / 2) * k, y0 + (cy - cc / 2) * k, Math.max(2, cc * k), Math.max(2, cc * k));
    box(ctx, x0 + (cx - cc / 2) * k, y0 + (cy - cc / 2) * k, Math.max(2, cc * k), Math.max(2, cc * k), INK, 2);
    ctx.restore();

    // readouts
    const rx = wide ? x0 + S + 36 : 16, ry = wide ? 44 : y0 + S + 30;
    tag(ctx, wide ? T.rf : T.rfShort, rx, ry, C.up, 12.5, "left", 700);
    tag(ctx, `${st.rf} × ${st.rf}`, rx, ry + (wide ? 30 : 24), C.up, wide ? 28 : 22, "left", 800);
    const r2 = wide ? rx : rx + (w - 32) / 2;
    tag(ctx, wide ? T.cell : T.cellShort, r2, wide ? ry + 70 : ry, INK, 12.5, "left", 700);
    tag(ctx, `${cellPx} × ${cellPx}`, r2, wide ? ry + 100 : ry + 24, INK, wide ? 28 : 22, "left", 800);
    tag(ctx, `${T.map} ${st.res}×${st.res} · ${st.ch === 1 ? T.input : `${st.ch} ${T.ch}`}`, rx, wide ? ry + 140 : ry + 52, MUTED, 12, "left", 600);

    // the encoder's layers as a track
    const tx = wide ? rx : 26, tw = wide ? w - rx - 40 : w - 52, ty = wide ? h - 92 : h - 52, n = RF.length;
    const TX = (i: number) => tx + (i / (n - 1)) * tw;
    seg(ctx, tx, ty, tx + tw, ty, "rgba(15,23,42,0.2)", 2);
    RF.forEach((s, i) => {
      const x = TX(i), on = i <= idx.current;
      if (s.op === "pool") { ctx.save(); ctx.fillStyle = on ? INK : "rgba(15,23,42,0.25)"; ctx.beginPath(); ctx.moveTo(x - 5, ty - 4); ctx.lineTo(x + 5, ty - 4); ctx.lineTo(x, ty + 5); ctx.closePath(); ctx.fill(); ctx.restore(); }
      else disc(ctx, x, ty, s.op === "in" ? 3 : 4, on ? C.up : "#ffffff", on ? C.up : "rgba(15,23,42,0.3)", 1.4);
      f.add({ id: `l${i}`, x, y: ty, w: Math.max(14, tw / (n - 1)), hh: 34, tap: () => { Pl.on = false; idx.current = i; } });
    });
    for (let l = 0; l <= 4; l++) {
      const a = RF.findIndex((s) => s.level === l && s.op === "conv"), b = RF.findLastIndex((s) => s.level === l);
      tag(ctx, l === 4 ? T.bottom : `${T.level} ${l + 1}`, (TX(a) + TX(b)) / 2, ty + 20, MUTED, wide ? 11.5 : 10.5, "center", 600);
    }
    const hx = TX(idx.current);
    grip(ctx, hx, ty, INK, t, f.fresh && !f.reduce && !Pl.on);
    tag(ctx, st.op === "pool" ? T.pool : st.op === "conv" ? T.conv : T.input, hx, ty - 22, INK, 12, hx > tx + tw - 50 ? "right" : hx < tx + 40 ? "left" : "center", 700);
    f.add({ id: "track", x: tx + tw / 2, y: ty, w: tw + 24, hh: 40, move: (px) => { Pl.on = false; idx.current = clamp(Math.round(((px - tx) / tw) * (n - 1)), 0, n - 1); } });
    if (wide) tag(ctx, T.legend, rx, ty - 50, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={520} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { play.current.want += 1; }}>{T.play}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · a mask from the photo, shrunk and copied back                   */
/* ------------------------------------------------------------------ */

/** The 뚝배기 (bowl, soup and scallions together) and the scallions alone, as 64 × 64 masks from meal-parts.json parts64. */
const LABELS64 = mealParts.parts64 as number[][];
const PART_MASKS = [partMask(LABELS64, [1, 2, 3]), partMask(LABELS64, [3])];
const MASKS = PART_MASKS.map((m) => [0, 1, 2, 3].map((d) => downThenUp(m, d)));
const MIOU = PART_MASKS.map((m, k) => MASKS[k].map((x) => iou(x.back, m)));

function maskOverlay(ctx: Ctx, back: Grid, truth: Grid, x: number, y: number, S: number, a: number) {
  const n = back.n, c = S / n;
  ctx.save(); ctx.globalAlpha = a;
  for (let i = 0; i < n * n; i++) {
    const v = back.d[i], tr = truth.d[i];
    if (!v && !tr) continue;
    ctx.fillStyle = v && tr ? rgba(C.cat, 0.32) : v ? rgba(C.fp, 0.72) : rgba(C.fn, 0.72);
    ctx.fillRect(x + (i % n) * c, y + Math.floor(i / n) * c, c + 0.3, c + 0.3);
  }
  outline(ctx, back, x, y, S, C.up, 2.2);
  ctx.restore();
}

export function MaskFig() {
  const T = unetFig.mask;
  const [d, setD] = useState(0);
  const [part, setPart] = useState(0);
  const fade = useRef({ key: -1, prev: 0, t0: 0 });
  const img = useImage();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const F = fade.current, key = part * 10 + d;
    if (F.key !== key) { F.prev = F.key < 0 ? key : F.key; F.key = key; F.t0 = t; }
    const prevPart = Math.floor(F.prev / 10), prevD = F.prev % 10;
    const g = f.reduce ? 1 : ease((t - F.t0) / 0.5), wide = w >= 620;
    const S = wide ? Math.min(h - 40, 340) : w - 32, x0 = wide ? 30 : 16, y0 = wide ? 20 : 12;
    ctx.save(); ctx.globalAlpha = 0.33;
    if (img.current) ctx.drawImage(img.current, x0, y0, S, S);
    ctx.restore();
    box(ctx, x0, y0, S, S, C.frame);
    if (g < 1) maskOverlay(ctx, MASKS[prevPart][prevD].back, PART_MASKS[prevPart], x0, y0, S, 1 - g);
    maskOverlay(ctx, MASKS[part][d].back, PART_MASKS[part], x0, y0, S, g);
    // the small map it went through
    const sm = MASKS[part][d].small, rx = wide ? x0 + S + 40 : 16, ry = wide ? 56 : y0 + S + 34, S2 = wide ? 150 : 104;
    tag(ctx, `${T.small} ${sm.n}×${sm.n}`, rx, ry - 18, MUTED, 11.5, "left", 700);
    cellsOf(ctx, sm.n, rx, ry, S2, (r, q) => rgba(C.cat, 0.06 + 0.8 * sm.d[r * sm.n + q]), sm.n > 16 ? 0 : 1);
    box(ctx, rx, ry, S2, S2, C.frame);
    const ix = wide ? rx : rx + S2 + 22, iy = wide ? ry + S2 + 44 : ry + 8;
    tag(ctx, "IoU", ix, iy, MUTED, 12.5, "left", 700);
    tag(ctx, f2(MIOU[part][d]), ix, iy + (wide ? 30 : 26), d ? INK : C.cat, wide ? 30 : 24, "left", 800);
    const ly = wide ? iy + 72 : iy + 60;
    [[rgba(C.fp, 0.72), T.extra], [rgba(C.fn, 0.72), T.missed]].forEach(([col, s], i) => {
      ctx.fillStyle = col; ctx.fillRect(ix, ly + i * 22 - 6, 12, 12);
      tag(ctx, s, ix + 18, ly + i * 22, MUTED, 11.5, "left", 600);
    });
    seg(ctx, ix, ly + 44, ix + 12, ly + 44, C.up, 2.2);
    tag(ctx, T.edge, ix + 18, ly + 44, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={392} hm={510}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.part}>
        <span>{T.part}</span>
        {T.parts.map((name, i) => <button key={name} type="button" className={part === i ? "on" : ""} onClick={() => setPart(i)}>{name}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.depth}>
        <span>{T.depth}</span>
        {T.depths.map((name, i) => <button key={name} type="button" className={d === i ? "on" : ""} onClick={() => setD(i)}>{name}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · transposed convolution: one stamp for every cell                 */
/* ------------------------------------------------------------------ */

const SMALL = pool(PHOTO8);
/** Pooled and stamped values are shown to three decimals, so 0.595 is not read as 0.60. */
const f3 = (v: number) => (Math.round(v * 1000 + 1e-9) / 1000).toFixed(3);
const BEST = bestStamp(SMALL, PHOTO8);
/** The highest weight a kernel cell can be dragged to. */
const KMAX = 1.6;
type Preset = "copy" | "bilinear" | "hand" | "best" | "custom";
const P1I = P1[0] * WN + P1[1];

export function StampFig() {
  const T = unetFig.stamp;
  const [preset, setPreset] = useState<Preset>("copy");
  const kern = useRef<number[]>([...STAMP_COPY]);
  const choose = (p: Preset) => {
    setPreset(p);
    if (p === "copy") kern.current = [...STAMP_COPY];
    if (p === "hand") kern.current = [...STAMP_LEARNED];
    if (p === "best") kern.current = [...BEST];
  };
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, bil = preset === "bilinear";
    const out = bil ? bilinearUp(SMALL) : transposedUp(SMALL, kern.current);
    const err = rmse(out, PHOTO8);
    const S1 = wide ? 140 : 120, KC = wide ? 58 : 50, S2 = wide ? 210 : 178, S3 = wide ? 130 : 110;
    const x1 = wide ? 24 : 16, y1 = wide ? 52 : 36;
    const xk = wide ? x1 + S1 + 46 : w - 16 - 2 * KC, yk = y1 + (S1 - 2 * KC) / 2;
    const x2 = wide ? xk + 2 * KC + 50 : 16, y2 = wide ? 36 : y1 + S1 + 44;
    const x3 = wide ? x2 + S2 + 40 : w - 16 - S3, y3 = y2;
    // the small map, with ①'s cell
    tag(ctx, T.small, x1, y1 - 16, MUTED, 11.5, "left", 700);
    cellsOf(ctx, 4, x1, y1, S1, (r, q) => greenOf(SMALL.d[r * 4 + q]));
    SMALL.d.forEach((v, i) => text(ctx, f3(v), x1 + (i % 4 + 0.5) * (S1 / 4), y1 + (Math.floor(i / 4) + 0.5) * (S1 / 4), inkOn(v), wide ? 11.5 : 9.5, "center", 700));
    const sr = Math.floor(P1[0] / 2), sc = Math.floor(P1[1] / 2), c1 = S1 / 4;
    box(ctx, x1 + sc * c1, y1 + sr * c1, c1, c1, C.up, 3);
    // the kernel: four cells to drag up and down
    tag(ctx, T.kernel, xk, yk - 16, bil ? MUTED : C.up, 11.5, "left", 700);
    [0, 1, 2, 3].forEach((q) => {
      const x = xk + (q & 1) * KC, y = yk + (q >> 1) * KC, v = kern.current[q];
      ctx.fillStyle = "#ffffff"; ctx.fillRect(x + 1, y + 1, KC - 2, KC - 2);
      if (!bil) { const fh = (clamp(v, 0, KMAX) / KMAX) * (KC - 4); ctx.fillStyle = rgba(C.up, 0.35); ctx.fillRect(x + 2, y + KC - 2 - fh, KC - 4, fh); }
      box(ctx, x + 0.5, y + 0.5, KC - 1, KC - 1, bil ? "rgba(15,23,42,0.15)" : rgba(C.up, 0.8), 1.4);
      text(ctx, bil ? "–" : v.toFixed(2), x + KC / 2, y + KC * 0.66, bil ? MUTED : INK, wide ? 14 : 12.5, "center", 800);
      f.add({ id: `k${q}`, x: x + KC / 2, y: y + KC / 2, w: KC, hh: KC, move: (_px, py) => {
        kern.current[q] = Math.round(clamp(((y + KC - 2 - py) / (KC - 4)) * KMAX, 0, KMAX) * 100) / 100;
        if (preset !== "custom") setPreset("custom");
      } });
    });
    if (bil) text(ctx, T.noKernel, xk + KC, yk + 2 * KC + 16, MUTED, 11, "center", 600);
    if (f.fresh && !bil) {
      const fh = (clamp(kern.current[3], 0, KMAX) / KMAX) * (KC - 4);
      grip(ctx, xk + 2 * KC - (wide ? 0 : 12), yk + 2 * KC - 2 - fh, C.up, t, !f.reduce);
      tag(ctx, T.hint, xk + KC, yk + 2 * KC + 18, rgba(C.up, 0.95), 11.5, "center", 700);
    }
    // lines from ①'s cell through the stamp to its 2×2 in the output
    const c2 = S2 / WN, ox = x2 + sc * 2 * c2, oy = y2 + sr * 2 * c2;
    if (wide) {
      seg(ctx, x1 + (sc + 1) * c1, y1 + (sr + 0.5) * c1, xk - 4, yk + KC, rgba(C.up, 0.5), 1.4, [4, 4]);
      seg(ctx, xk + 2 * KC + 4, yk + KC, ox - 3, oy + c2, rgba(C.up, 0.5), 1.4, [4, 4]);
    }
    tag(ctx, bil ? T.outBil : T.out, x2, y2 - 16, MUTED, 11.5, "left", 700);
    cellsOf(ctx, WN, x2, y2, S2, (r, q) => greenOf(out.d[r * WN + q]));
    box(ctx, x2, y2, S2, S2, C.frame);
    box(ctx, ox, oy, 2 * c2, 2 * c2, C.up, 3);
    marker(ctx, x2, y2, S2, 0, wide ? 8 : 7);
    // the original, to compare
    tag(ctx, T.orig, x3, y3 - 16, MUTED, 11.5, "left", 700);
    cellsOf(ctx, WN, x3, y3, S3, (r, q) => greenOf(PHOTO8.d[r * WN + q]), 0);
    box(ctx, x3, y3, S3, S3, C.frame);
    marker(ctx, x3, y3, S3, 0, 7);
    // readouts
    const rx = wide ? x3 : 16, ry = wide ? y3 + S3 + 30 : y2 + S2 + 28;
    tag(ctx, `${T.at1} ${f3(out.d[P1I])} · ${T.was} ${f2(PHOTO8.d[P1I])}`, rx, ry, INK, wide ? 14 : 13, "left", 800);
    tag(ctx, `${T.err} ${err.toFixed(3)}`, rx, ry + (wide ? 28 : 24), err > 0.2 ? C.fp : INK, wide ? 14 : 13, "left", 800);
    if (wide) tag(ctx, T.errNote, rx, ry + 50, MUTED, 11, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={500}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.method}>
        <span>{T.method}</span>
        {(["copy", "bilinear", "hand", "best"] as Preset[]).map((p, i) => <button key={p} type="button" className={preset === p ? "on" : ""} onClick={() => choose(p)}>{T.presets[i]}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · the 24×24 cell picture: coarse from below, fine across, both      */
/* ------------------------------------------------------------------ */

const SF = skipFusion(PHOTO);
type Src = "below" | "bridge" | "both";
const OUT: Record<Src, Grid> = { below: SF.coarse, bridge: SF.fine, both: SF.fused };

export function FuseFig() {
  const T = unetFig.fuse;
  const [src, setSrc] = useState<Src>("below");
  const fade = useRef<{ key: Src | ""; prev: Src; t0: number }>({ key: "", prev: "below", t0: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const F = fade.current;
    if (F.key !== src) { F.prev = F.key || src; F.key = src; F.t0 = t; }
    const g = f.reduce ? 1 : ease((t - F.t0) / 0.45), wide = w >= 620;
    const S = wide ? Math.min(196, (w - 48 - 3 * 30) / 4) : Math.floor((w - 46) / 2);
    const gap = wide ? (w - 4 * S) / 5 : 14;
    const pos = (i: number): [number, number] => wide ? [gap + i * (S + gap), 44] : [16 + (i % 2) * (S + gap), 34 + Math.floor(i / 2) * (S + 66)];
    const useUp = src !== "bridge", useSkip = src !== "below";
    const panel = (i: number, title: string, col: string, a: number, draw: (x: number, y: number) => void, sub?: string) => {
      const [x, y] = pos(i);
      tag(ctx, title, x, y - 16, col, 11.5, "left", 700);
      ctx.save(); ctx.globalAlpha = a; draw(x, y); ctx.restore();
      box(ctx, x, y, S, S, C.frame);
      if (sub) tag(ctx, sub, x, y + S + 18, col === MUTED ? INK : col, 12.5, "left", 800);
    };
    panel(0, T.photo, MUTED, 1, (x, y) => cellsOf(ctx, UN, x, y, S, (r, q) => greenOf(PHOTO.d[r * UN + q]), 0.5));
    panel(1, T.coarse, C.up, useUp ? 1 : 0.25, (x, y) => cellsOf(ctx, UN, x, y, S, (r, q) => (SF.coarse.d[r * UN + q] ? rgba(C.up, 0.75) : C.track), 0.5), `IoU ${f2(iou(SF.coarse, TRUTH))}`);
    panel(2, T.fine, C.skip, useSkip ? 1 : 0.25, (x, y) => cellsOf(ctx, UN, x, y, S, (r, q) => (SF.fine.d[r * UN + q] ? rgba(C.skip, 0.7) : C.track), 0.5), `IoU ${f2(iou(SF.fine, TRUTH))}`);
    const [ox, oy] = pos(3);
    tag(ctx, T.out, ox, oy - 16, INK, 11.5, "left", 800);
    if (g < 1) { ctx.save(); ctx.globalAlpha = 1 - g; answerCells(ctx, OUT[F.prev], TRUTH, ox, oy, S, 0.5); ctx.restore(); }
    ctx.save(); ctx.globalAlpha = g; answerCells(ctx, OUT[src], TRUTH, ox, oy, S, 0.5); ctx.restore();
    const v = iou(OUT[src], TRUTH);
    tag(ctx, `IoU ${f2(v)}`, ox, oy + S + 20, v > 0.99 ? C.cat : INK, 15, "left", 800);
    if (wide) {
      const [ax] = pos(1), [bx] = pos(2);
      text(ctx, "+", (ax + S + bx) / 2, oy + S / 2, useUp && useSkip ? INK : "rgba(15,23,42,0.2)", 22, "center", 800);
      seg(ctx, bx + S + 8, oy + S / 2, ox - 10, oy + S / 2, MUTED, 1.5); disc(ctx, ox - 10, oy + S / 2, 3, MUTED);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.given}>
        <span>{T.given}</span>
        {(["below", "bridge", "both"] as Src[]).map((s, i) => <button key={s} type="button" className={src === s ? "on" : ""} onClick={() => setSrc(s)}>{T.modes[i]}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09 · the whole U: walk down and up                                    */
/* ------------------------------------------------------------------ */

const U9 = uStages("same");
const ENC = "#64748b";

export function UWalkFig() {
  const T = unetFig.walk;
  const at = useRef(0);
  const play = useRef<{ want: number; seen: number; t0: number; on: boolean }>({ want: 0, seen: 0, t0: 0, on: false });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const Pl = play.current;
    if (Pl.want !== Pl.seen) { Pl.seen = Pl.want; Pl.on = true; Pl.t0 = t; }
    if (Pl.on) { const q = f.reduce ? 1 : clamp((t - Pl.t0) / 8, 0, 1); at.current = Math.round(q * (U9.length - 1)); if (q >= 1) Pl.on = false; }
    const cur = at.current, wide = w >= 620;
    const x0 = wide ? 64 : 26, dx = (w - 2 * x0) / 9, Hm = wide ? 150 : 118, Wm = wide ? 56 : 26, dy = wide ? 56 : 44, top = wide ? 34 : 30;
    const bh = (res: number) => Hm * (res / 256) ** 0.7, bw = (ch: number) => Math.max(wide ? 6 : 4, Wm * Math.sqrt(ch / 1024));
    const lv = (i: number) => (U9[i].side === "out" ? 0 : U9[i].level);
    const yc = (l: number) => top + Hm / 2 + l * dy;
    const X = (i: number) => x0 + i * dx;
    // the path, centre to centre, under the boxes
    for (let i = 0; i < U9.length - 1; i++) {
      const done = cur > i, col = i < 4 ? ENC : C.up;
      seg(ctx, X(i), yc(lv(i)), X(i + 1), yc(lv(i + 1)), rgba(col, done ? 0.8 : 0.28), done ? 2.4 : 1.4);
    }
    // the skip connections, one per height
    for (let l = 0; l < 4; l++) {
      const e = l, d = 8 - l, on = cur === d, y = yc(l), fired = cur >= d;
      seg(ctx, X(e) + bw(U9[e].ch) / 2 + 3, y, X(d) - bw(U9[d].ch) / 2 - (on ? bw(U9[d].ch) + 8 : 4), y, on ? C.skip : rgba(C.skip, fired ? 0.6 : 0.25), on ? 3 : 1.6, on || fired ? undefined : [5, 5]);
      if (on) tag(ctx, `skip ${U9[e].ch} ${T.ch}`, (X(e) + X(d)) / 2, y - 12, C.skip, 12.5, "center", 800);
    }
    U9.forEach((st, i) => {
      const x = X(i), y = yc(lv(i)), H = bh(st.res), W = bw(st.ch), on = i === cur;
      const col = st.side === "down" ? ENC : st.side === "bottom" ? INK : st.side === "out" ? C.cat : C.up;
      ctx.fillStyle = "#ffffff"; ctx.fillRect(x - W / 2, y - H / 2, W, H);
      ctx.fillStyle = rgba(col, on ? 0.9 : i < cur ? 0.5 : 0.18);
      ctx.fillRect(x - W / 2, y - H / 2, W, H);
      if (on) box(ctx, x - W / 2 - 2, y - H / 2 - 2, W + 4, H + 4, INK, 1.6);
      if (on && st.side === "up") {
        ctx.fillStyle = rgba(C.skip, 0.85); ctx.fillRect(x - W / 2 - W - 4, y - H / 2, W, H);
      }
      const fs = on ? 12 : wide ? 10.5 : 10;
      tag(ctx, `${st.res}²`, x, y + H / 2 + 12, on ? INK : MUTED, fs, "center", on ? 800 : 600);
      tag(ctx, `${st.ch}`, x, y - H / 2 - 10, on ? INK : MUTED, fs, "center", on ? 800 : 600);
    });
    // the probe and the scrub handle
    const px = X(cur), py = yc(lv(cur));
    grip(ctx, px, py, INK, t, f.fresh && !f.reduce && !Pl.on);
    f.add({ id: "walk", x: w / 2, y: (top + yc(4) + 20) / 2, w: w - 20, hh: yc(4) + 30 - top, move: (mx) => { Pl.on = false; at.current = clamp(Math.round((mx - x0) / dx), 0, U9.length - 1); } });
    if (f.fresh && !Pl.on) tag(ctx, T.hint, px > w / 2 ? px - 20 : px + 20, py - (wide ? 46 : 38), rgba(INK, 0.85), 12, px > w / 2 ? "right" : "left", 600);
    // what happens at this stage
    const [l1, l2] = T.lines[cur], ly = wide ? h - 50 : h - 52;
    tag(ctx, l1, w / 2, ly, INK, wide ? 14.5 : 13, "center", 800);
    tag(ctx, l2, w / 2, ly + (wide ? 24 : 22), MUTED, wide ? 12.5 : 11.5, "center", 600);
    if (wide) tag(ctx, T.axisH, 16, h - 12, MUTED, 11, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={400}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { play.current.want += 1; }}>{T.play}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09 · overlap-tile: a 388 output tile needs a 572 input tile           */
/* ------------------------------------------------------------------ */

const IMG_PX = TILE.out * TILE.tiles;
/** The part of the photo used as the big picture (x, y, side in the 256 square): the whole table, so the mirrored border shows. */
const PIC = [0, 0, 256];
function picture(ctx: Ctx, img: HTMLImageElement, x: number, y: number, s: number) {
  const k = img.naturalWidth / 256;
  ctx.drawImage(img, PIC[0] * k, PIC[1] * k, PIC[2] * k, PIC[2] * k, x, y, s, s);
}

/** The photo drawn so that `rect` of image space (in px of the 1164 picture) lands on screen box (bx, by, bs); outside the picture it is mirrored. */
function tileView(ctx: Ctx, img: HTMLImageElement | null, rect: [number, number, number], bx: number, by: number, bs: number, mirrorAlpha: number) {
  const [rx, ry, rs] = rect, k = bs / rs;
  ctx.save();
  ctx.beginPath(); ctx.rect(bx, by, bs, bs); ctx.clip();
  ctx.translate(bx - rx * k, by - ry * k);
  ctx.scale(k, k);
  if (img) {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      ctx.save();
      ctx.globalAlpha = a === 0 && b === 0 ? 1 : mirrorAlpha;
      ctx.translate(a === 0 ? 0 : a < 0 ? 0 : 2 * IMG_PX, b === 0 ? 0 : b < 0 ? 0 : 2 * IMG_PX);
      ctx.scale(a === 0 ? 1 : -1, b === 0 ? 1 : -1);
      picture(ctx, img, 0, 0, IMG_PX);
      ctx.restore();
    }
  } else { ctx.fillStyle = C.track; ctx.fillRect(0, 0, IMG_PX, IMG_PX); }
  ctx.restore();
}

export function TileFig() {
  const T = unetFig.tile;
  const [tile, setTile] = useState<[number, number]>([0, 0]);
  const [seen, setSeen] = useState<string[]>(["0,0"]);
  const img = useImage();
  const pick = (r: number, c: number) => { setTile([r, c]); setSeen((s) => (s.includes(`${r},${c}`) ? s : [...s, `${r},${c}`])); };
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const S = wide ? Math.min(h - 100, 290) : 250, x0 = wide ? 60 : (w - S) / 2, y0 = wide ? 58 : 54, k = S / IMG_PX;
    const [tr, tc] = tile, os = TILE.out * k, ins = TILE.in * k, bd = TILE.border * k;
    const ox = x0 + tc * os, oy = y0 + tr * os;
    // the picture, the input tile reaching past its edge (mirrored there)
    tag(ctx, T.picture, x0 - 20, 16, MUTED, 11.5, "left", 700);
    ctx.save(); ctx.globalAlpha = 0.55;
    if (img.current) picture(ctx, img.current, x0, y0, S);
    ctx.restore();
    tileView(ctx, img.current, [tc * TILE.out - TILE.border, tr * TILE.out - TILE.border, TILE.in], ox - bd, oy - bd, ins, 0.5);
    box(ctx, x0, y0, S, S, C.frame);
    for (let i = 1; i < 3; i++) { seg(ctx, x0 + i * os, y0, x0 + i * os, y0 + S, "rgba(15,23,42,0.2)", 1, [3, 4]); seg(ctx, x0, y0 + i * os, x0 + S, y0 + i * os, "rgba(15,23,42,0.2)", 1, [3, 4]); }
    seen.forEach((key) => { const [r, c] = key.split(",").map(Number); ctx.fillStyle = rgba(C.cat, 0.16); ctx.fillRect(x0 + c * os, y0 + r * os, os, os); });
    box(ctx, ox - bd, oy - bd, ins, ins, C.up, 2.4, [6, 4]);
    box(ctx, ox, oy, os, os, C.cat, 3);
    const hx = ox + os / 2, hy = oy + os / 2;
    grip(ctx, hx, hy, C.cat, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, hx, hy + 30, rgba(INK, 0.9), 12, "center", 700);
    f.add({ id: "tile", x: hx, y: hy, w: os, hh: os, move: (mx, my) => {
      const c = clamp(Math.floor((mx - x0) / os), 0, 2), r = clamp(Math.floor((my - y0) / os), 0, 2);
      if (r !== tr || c !== tc) pick(r, c);
    } });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (r !== tr || c !== tc) f.add({ id: `t${r}${c}`, x: x0 + (c + 0.5) * os, y: y0 + (r + 0.5) * os, w: os, hh: os, tap: () => pick(r, c) });
    // what the network is given
    const px = wide ? x0 + S + 90 : 16, py = wide ? y0 : y0 + S + 64, PS = wide ? Math.min(250, w - px - 200) : 180;
    tag(ctx, T.given, px, py - 24, C.up, 11.5, "left", 800);
    tileView(ctx, img.current, [tc * TILE.out - TILE.border, tr * TILE.out - TILE.border, TILE.in], px, py, PS, 1);
    // shade what is mirrored
    const kk = PS / TILE.in, lx = tc * TILE.out - TILE.border, ly = tr * TILE.out - TILE.border;
    ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.55)";
    const L = Math.max(0, -lx) * kk, Rr = Math.max(0, lx + TILE.in - IMG_PX) * kk, Tt = Math.max(0, -ly) * kk, B = Math.max(0, ly + TILE.in - IMG_PX) * kk;
    if (L) ctx.fillRect(px, py, L, PS); if (Rr) ctx.fillRect(px + PS - Rr, py, Rr, PS);
    if (Tt) ctx.fillRect(px + L, py, PS - L - Rr, Tt); if (B) ctx.fillRect(px + L, py + PS - B, PS - L - Rr, B);
    ctx.restore();
    if (L || Rr || Tt || B) tag(ctx, T.mirror, px + PS / 2, py + PS + 18, MUTED, 11.5, "center", 700);
    box(ctx, px, py, PS, PS, C.up, 2.4, [6, 4]);
    const ob = TILE.border * kk;
    box(ctx, px + ob, py + ob, PS - 2 * ob, PS - 2 * ob, C.cat, 2.6);
    tag(ctx, `${TILE.border}`, px + ob / 2, py + PS / 2, C.up, 11.5, "center", 800);
    const rx = wide ? px + PS + 22 : px + PS + 14, ry = wide ? py + 20 : py + 14;
    tag(ctx, `${T.inTile} ${TILE.in}×${TILE.in}`, rx, ry, C.up, wide ? 13.5 : 12, "left", 800);
    tag(ctx, `${T.outTile} ${TILE.out}×${TILE.out}`, rx, ry + 24, C.cat, wide ? 13.5 : 12, "left", 800);
    tag(ctx, `${T.border} ${TILE.border}`, rx, ry + 48, MUTED, wide ? 12.5 : 11.5, "left", 700);
    tag(ctx, `${T.done} ${seen.length}/9`, rx, ry + 80, INK, wide ? 13 : 12, "left", 800);
  });
  return <Figure canvasRef={ref} props={props} h={380} hm={600} />;
}

/* ------------------------------------------------------------------ */
/* 10 · elastic deformation: pull the grid, the outline follows            */
/* ------------------------------------------------------------------ */

const R = 256;
type Src2 = { data: Uint8ClampedArray; mask: Uint8Array };

/** The photo at R×R and its 파 mask: meal-parts.json parts64, one 4 × 4 px cell per label. */
function prepare(img: HTMLImageElement): Src2 | null {
  const cv = document.createElement("canvas");
  cv.width = R; cv.height = R;
  const cx = cv.getContext("2d");
  if (!cx) return null;
  cx.drawImage(img, 0, 0, R, R);
  const data = cx.getImageData(0, 0, R, R).data, mask = new Uint8Array(R * R), n = LABELS64.length;
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) mask[y * R + x] = LABELS64[Math.floor((y * n) / R)][Math.floor((x * n) / R)] === 3 ? 1 : 0;
  return { data, mask };
}

const mirror = (v: number) => { let x = v; if (x < 0) x = -x; if (x > R - 1) x = 2 * (R - 1) - x; return clamp(x, 0, R - 1); };

/** Warp the picture and its mask by the node displacements; the mask's edge is painted pink so it shows on green scallions. */
function render(src: Src2, nodes: [number, number][], into: HTMLCanvasElement) {
  const cx = into.getContext("2d");
  if (!cx) return;
  const outImg = cx.createImageData(R, R), o = outImg.data, m = new Uint8Array(R * R), D = src.data;
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
    const [dx, dy] = displaceAt(nodes, x / (R - 1), y / (R - 1));
    const sx = mirror(x - dx * (R - 1)), sy = mirror(y - dy * (R - 1));
    const x0 = Math.floor(sx), y0 = Math.floor(sy), x1 = Math.min(R - 1, x0 + 1), y1 = Math.min(R - 1, y0 + 1), fx = sx - x0, fy = sy - y0;
    const j = 4 * (y * R + x);
    for (let ch = 0; ch < 3; ch++) {
      o[j + ch] = D[4 * (y0 * R + x0) + ch] * (1 - fx) * (1 - fy) + D[4 * (y0 * R + x1) + ch] * fx * (1 - fy) + D[4 * (y1 * R + x0) + ch] * (1 - fx) * fy + D[4 * (y1 * R + x1) + ch] * fx * fy;
    }
    o[j + 3] = 255;
    m[y * R + x] = src.mask[Math.round(sy) * R + Math.round(sx)];
  }
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
    const i = y * R + x;
    if (!m[i]) continue;
    const edge = x === 0 || y === 0 || x === R - 1 || y === R - 1 || !m[i - 1] || !m[i + 1] || !m[i - R] || !m[i + R];
    if (edge) { o[4 * i] = 219; o[4 * i + 1] = 39; o[4 * i + 2] = 119; }
  }
  cx.putImageData(outImg, 0, 0);
}

const ZERO: [number, number][] = Array.from({ length: 9 }, () => [0, 0]);
const NODE_AT = (k: number): [number, number] => [NODE_POS[k % 3], NODE_POS[Math.floor(k / 3)]];
const BASE0 = randomNodes(4, 1);
const NODES0: [number, number][] = BASE0.map(([a, b]) => [(a * 20) / 512, (b * 20) / 512]);

export function WarpFig() {
  const T = unetFig.warp;
  const [sd, setSd] = useState(20);
  const seed = useRef(4);
  const base = useRef<[number, number][]>(BASE0);
  const nodes = useRef<[number, number][]>(NODES0);
  const cache = useRef<{ src: Src2 | null; warped: HTMLCanvasElement | null; plain: HTMLCanvasElement | null; ver: number; drawn: number }>({ src: null, warped: null, plain: null, ver: 1, drawn: 0 });
  const img = useImage();
  const setFromBase = (s: number) => { nodes.current = base.current.map(([a, b]) => [(a * s) / 512, (b * s) / 512]); cache.current.ver += 1; };
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const Cc = cache.current;
    if (!Cc.src && img.current) {
      Cc.src = prepare(img.current);
      Cc.warped = document.createElement("canvas"); Cc.warped.width = R; Cc.warped.height = R;
      Cc.plain = document.createElement("canvas"); Cc.plain.width = R; Cc.plain.height = R;
      if (Cc.src) render(Cc.src, ZERO, Cc.plain);
    }
    if (Cc.src && Cc.warped && Cc.drawn !== Cc.ver) { render(Cc.src, nodes.current, Cc.warped); Cc.drawn = Cc.ver; }
    const wide = w >= 620;
    const S = wide ? Math.min(h - 100, 320) : w - 32, xw = wide ? w - 60 - S : 16, yw = wide ? 52 : 40;
    const S0 = wide ? S : 112, x0 = wide ? 60 : 16, y0 = wide ? 52 : yw + S + 40;
    // the original with its grid
    tag(ctx, T.before, x0, y0 - 16, MUTED, 11.5, "left", 700);
    if (Cc.plain) { ctx.imageSmoothingEnabled = true; ctx.drawImage(Cc.plain, x0, y0, S0, S0); } else { ctx.fillStyle = C.track; ctx.fillRect(x0, y0, S0, S0); }
    box(ctx, x0, y0, S0, S0, C.frame);
    for (let k = 0; k < 9; k++) { const [u, v] = NODE_AT(k); disc(ctx, x0 + u * S0, y0 + v * S0, wide ? 4 : 3, rgba(C.up, 0.8)); }
    // the warped picture, its bent grid and the handles
    tag(ctx, T.after, xw, yw - 16, INK, 11.5, "left", 800);
    if (Cc.warped) ctx.drawImage(Cc.warped, xw, yw, S, S); else { ctx.fillStyle = C.track; ctx.fillRect(xw, yw, S, S); }
    box(ctx, xw, yw, S, S, C.frame);
    const fwd = (u: number, v: number): [number, number] => { const [dx, dy] = displaceAt(nodes.current, u, v); return [xw + (u + dx) * S, yw + (v + dy) * S]; };
    ctx.save(); ctx.beginPath(); ctx.rect(xw, yw, S, S); ctx.clip();
    ctx.strokeStyle = rgba(C.up, 0.75); ctx.lineWidth = 1.4;
    for (let g = 0; g <= 6; g++) {
      const q = g / 6;
      ctx.beginPath();
      for (let j = 0; j <= 30; j++) { const [x, y] = fwd(j / 30, q); if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.beginPath();
      for (let j = 0; j <= 30; j++) { const [x, y] = fwd(q, j / 30); if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.restore();
    for (let k = 0; k < 9; k++) {
      const [u, v] = NODE_AT(k), [x, y] = fwd(u, v);
      grip(ctx, x, y, C.up, t, f.fresh && k === 4 && !f.reduce);
      f.add({ id: `n${k}`, x, y, r: 22, move: (mx, my) => {
        const moved: [number, number] = [clamp((mx - xw) / S - u, -0.22, 0.22), clamp((my - yw) / S - v, -0.22, 0.22)];
        nodes.current = nodes.current.map((q, j) => (j === k ? moved : q));
        Cc.ver += 1;
      } });
    }
    if (f.fresh) { const [x, y] = fwd(0.5, 0.5); tag(ctx, T.hint, x + 18, y - 22, rgba(INK, 0.9), 12, "left", 700); }
    if (wide) {
      const mx = (x0 + S0 + xw) / 2;
      seg(ctx, x0 + S0 + 16, yw + S / 2, xw - 16, yw + S / 2, MUTED, 1.5); disc(ctx, xw - 16, yw + S / 2, 3, MUTED);
      tag(ctx, T.same, mx, yw + S / 2 - 16, MUTED, 11.5, "center", 700);
    }
    const big = Math.max(...nodes.current.map(([a, b]) => Math.hypot(a, b))) * 512;
    const rx = wide ? xw : x0 + S0 + 18, ry = wide ? yw + S + 22 : y0 + 14;
    tag(ctx, `${T.biggest} ${Math.round(big)}${T.px}`, rx, ry, INK, wide ? 13 : 12, "left", 800);
    tag(ctx, T.outline, rx, ry + 22, "#db2777", wide ? 12 : 11.5, "left", 700);
    if (!wide) tag(ctx, T.paper, rx, ry + 44, MUTED, 11, "left", 600);
    else tag(ctx, T.paper, x0, ry, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={444} hm={540}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.sd} <b>{sd}{T.px}</b></span>
        <input type="range" min={0} max={40} step={1} value={sd} onChange={(e) => { const v = Number(e.target.value); setSd(v); setFromBase(v); }} />
      </label>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { seed.current += 1; base.current = randomNodes(seed.current, 1); setFromBase(sd); }}>{T.again}</button>
        <button type="button" onClick={() => { setSd(10); setFromBase(10); }}>{T.paperBtn}</button>
        <button type="button" onClick={() => { nodes.current = ZERO.map(() => [0, 0]); cache.current.ver += 1; }}>{T.reset}</button>
      </div>
    </Figure>
  );
}


