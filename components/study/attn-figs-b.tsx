"use client";

/** Attention 03 and 04 as essays: where the table goes (standard against FlashAttention), the Q-tile size, masks, and how far a window reaches. */

import { useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { COL, INK, MUTED, clamp, ease, grip, lerp, rgba, seg, tag, text, textWidth, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { attnFig } from "./attn-essay-labels";
import {
  BR_STEPS, G, GLOBAL, GPU, KK16, MB, N_FLASH, TIP16, attnFlops, balanceBytes, flashBytes, gpuTime, hasGlobal2, keysOf2, pairs2, reach2,
  sramNeed, standardBytes, type Pattern2,
} from "./attn-math";
import { bytes, drawPhoto, usePhoto } from "./attn-draw";
import { Seg, axisText, box, comma, logMap } from "./attn-fig-util";

const TABLE = COL.b, PROB = "#7c3aed", HBM = "#64748b", CHIP = COL.win, RED = COL.neg;
const us = (s: number) => `${(s * 1e6).toFixed(1)}µs`;
const noise = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

/* ------------------------------------------------------------------ */
/* 03a · Where the table goes: standard writes it to HBM, Flash never does */
/* ------------------------------------------------------------------ */

const TILES = 8, PH = 2.1, STEP = 0.085;

export function WhereFig() {
  const T = attnFig.where;
  const [flash, setFlash] = useState(false);
  const [run, setRun] = useState(0);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.35);
  const clock = useRef({ key: "", t0: -1 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100) return;
    const wide = w >= 620, C = clock.current, key = `${flash}${run}`;
    if (inView && C.key !== key) { C.key = key; C.t0 = t; }
    const el = f.reduce ? 99 : C.t0 < 0 || C.key !== key ? 0 : t - C.t0;
    const N = N_FLASH, std = standardBytes(N), fl = flashBytes(N, 128), F = attnFlops(N), MiB = MB;

    // panels
    const hx = 16, hy = 34, hw = wide ? 460 : w - 32, hh = wide ? 342 : 296;
    const sx = wide ? hx + hw + 22 : 16, sy = wide ? hy : hy + hh + 14, sw = wide ? w - sx - 16 : w - 32, sh = wide ? hh : 136;
    box(ctx, hx, hy, hw, hh, 10, rgba(HBM, 0.06), rgba(HBM, 0.5), 1.2);
    box(ctx, sx, sy, sw, sh, 10, rgba(CHIP, 0.06), rgba(CHIP, 0.6), 1.2);
    tag(ctx, T.hbm, hx + 12, hy + 16, HBM, 12.5, "left", 800);
    tag(ctx, T.sram, sx + 12, sy + 16, CHIP, 12.5, "left", 800);

    const TS = wide ? 232 : 168, cs = TS / TILES, tx = hx + (wide ? 76 : 52), ty = hy + (wide ? 66 : 62);
    const qx = tx - 24, kvy = ty - 24, ox = tx + TS + 12, mlx = tx + TS + 32;
    text(ctx, "K, V", tx - 8, kvy + 7, MUTED, 11.5, "right", 700);
    text(ctx, "Q", qx - 6, ty + TS / 2, MUTED, 12, "right", 800);
    text(ctx, "O", ox + 7, ty - 10, MUTED, 12, "center", 800);

    // where the animation is
    let phase = 0, k = 0, done = false, band = 0, col = 0, movedB = 0;
    if (!flash) {
      const p = el / PH; phase = Math.min(2, Math.floor(p)); k = phase >= 2 && p >= 3 ? TILES * TILES : Math.floor((p - phase) * TILES * TILES); done = p >= 3;
      const fr = clamp(p - phase, 0, 1), base = [0, 33, 97], span3 = [33, 64, 33];
      movedB = done ? std.total : (base[phase] + span3[phase] * fr) * MiB;
    } else {
      const s = el / STEP; done = s >= TILES * TILES; const sc = Math.min(s, TILES * TILES - 0.001);
      band = Math.floor(sc / TILES); col = Math.floor(sc) % TILES; k = Math.floor(sc);
      movedB = done ? fl.total : fl.total * (s / (TILES * TILES));
    }

    // Q, K/V, O strips
    for (let i = 0; i < TILES; i++) {
      const qOn = flash ? i === band && !done : !done && i === Math.floor(k / TILES) && phase !== 1;
      box(ctx, qx, ty + i * cs + 1, 14, cs - 2, 2, qOn ? COL.q : rgba(COL.q, 0.35));
      const kvOn = flash ? i === col && !done : !done && i === k % TILES && phase !== 1;
      box(ctx, tx + i * cs + 1, kvy, cs - 2, 14, 2, kvOn ? TABLE : rgba(TABLE, 0.3));
      const oDone = flash ? (done || i < band) : (done || (phase === 2 && i < Math.floor(k / TILES)));
      box(ctx, ox, ty + i * cs + 1, 14, cs - 2, 2, oDone ? INK : "rgba(31,36,48,0.08)", "rgba(31,36,48,0.25)", 1);
      if (flash) box(ctx, mlx, ty + i * cs + 1, 7, cs - 2, 2, done || i <= band ? COL.q : "rgba(31,36,48,0.08)");
    }
    if (flash) text(ctx, "m, ℓ", mlx + 3, ty + TS + 12, MUTED, 11, "center", 700);

    // the table area
    ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(31,36,48,0.35)"; ctx.strokeRect(tx + 0.5, ty + 0.5, TS - 1, TS - 1); ctx.restore();
    let cur: [number, number] | null = null;
    for (let r = 0; r < TILES; r++) for (let c = 0; c < TILES; c++) {
      const idx = r * TILES + c, x = tx + c * cs, y = ty + r * cs;
      if (!flash) {
        let fill: string | null = null;
        if (phase === 0 && (done || idx < k)) fill = rgba(TABLE, 0.25 + 0.4 * noise(r, c));
        if (phase >= 1) fill = phase === 1 && idx >= k && !done ? rgba(TABLE, 0.25 + 0.4 * noise(r, c)) : rgba(PROB, 0.2 + 0.45 * noise(c, r));
        if (fill) { ctx.save(); ctx.fillStyle = fill; ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2); ctx.restore(); }
        if (!done && idx === k) cur = [x, y];
      } else if (!done && r === band) {
        const age = k - idx;
        if (age >= 0 && age < 3) { ctx.save(); ctx.fillStyle = rgba(TABLE, 0.45 * (1 - age / 3)); ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2); ctx.restore(); }
        if (idx === k) cur = [x, y];
      }
    }
    if (flash && !done) { ctx.save(); ctx.strokeStyle = COL.q; ctx.lineWidth = 1.5; ctx.strokeRect(tx, ty + band * cs, TS, cs); ctx.restore(); }
    if (flash) tag(ctx, T.table, tx + TS / 2, ty + TS / 2, "rgba(31,36,48,0.55)", 12, "center", 700);

    // the chip: Q tile, K/V tile, the score tile
    const tileS = wide ? 128 : 70, stx = wide ? sx + sw / 2 - tileS / 2 + 34 : sx + sw - tileS - 18, sty = wide ? sy + 120 : sy + 34;
    if (!done && el > 0) {
      const tileCol = flash ? TABLE : phase === 0 ? TABLE : PROB;
      for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { ctx.save(); ctx.fillStyle = rgba(tileCol, 0.15 + 0.6 * noise(a + k, b)); ctx.fillRect(stx + (b * tileS) / 6, sty + (a * tileS) / 6, tileS / 6 - 1, tileS / 6 - 1); ctx.restore(); }
      box(ctx, stx, sty, tileS, tileS, 2, null, tileCol, 1.5);
      tag(ctx, T.stile, stx + tileS / 2, sty - 12, tileCol, 12, "center", 800);
      if (flash) tag(ctx, T.gone, stx + tileS / 2, sty + tileS + 13, MUTED, 11.5, "center", 700);
      const chipX = wide ? sx + 20 : sx + 14, chipY = wide ? sy + 130 : sy + 36;
      box(ctx, chipX, chipY, 14, wide ? 60 : 44, 2, COL.q); text(ctx, T.qtile, chipX + 20, chipY + 10, COL.q, 11.5, "left", 700);
      box(ctx, chipX, chipY + (wide ? 72 : 52), wide ? 60 : 44, 14, 2, TABLE); text(ctx, T.kvtile, chipX, chipY + (wide ? 100 : 80), TABLE, 11.5, "left", 700);
      // the trip the tile makes, or does not make
      if (cur && !flash) {
        const [x, y] = cur, from = [stx, sty + tileS / 2], to = [x + cs / 2, y + cs / 2];
        seg(ctx, from[0], from[1], to[0], to[1], rgba(phase === 0 ? TABLE : PROB, 0.7), 2, [5, 4]);
        ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x, y, cs, cs); ctx.restore();
      }
      if (cur && flash) { const [x, y] = cur; ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.setLineDash([3, 2]); ctx.strokeRect(x, y, cs, cs); ctx.restore(); }
    }

    if (done || el <= 0) {
      const lines = el <= 0 ? [T.idle] : flash ? T.sramDoneFlash : T.sramDoneStd;
      lines.forEach((ln, i) => tag(ctx, ln, sx + sw / 2, sy + sh / 2 + (i - (lines.length - 1) / 2) * 20, done && flash ? CHIP : MUTED, 12.5, "center", 700));
    }
    // status line
    const statusY = wide ? ty + TS + 34 : ty + TS + 30, statusX = qx - 6;
    const status = done ? `${T.done}. ${T.left}: ${flash ? T.leftFlash : T.leftStd}` : flash ? T.flashPhase : `${phase + 1}. ${T.phases[phase]}`;
    if (el > 0 || done) tag(ctx, status, statusX, statusY, done ? (flash ? CHIP : RED) : INK, wide ? 13 : 12, "left", 800);

    // bytes moved and time
    const by = wide ? hy + hh + 34 : sy + sh + 32, bw = w - 32;
    tag(ctx, `${T.moved}`, 16, by - 12, INK, 13, "left", 800);
    box(ctx, 16, by, bw, 16, 3, "rgba(15,23,42,0.05)", "rgba(15,23,42,0.25)", 1);
    const fw = (movedB / std.total) * bw;
    box(ctx, 16, by, Math.max(0, fw), 16, 3, flash ? CHIP : rgba(TABLE, 0.85));
    tag(ctx, bytes(movedB), Math.min(16 + fw + 8, 16 + bw - 60), by + 8, flash ? CHIP : TABLE, 12.5, "left", 800);
    if (flash) { seg(ctx, 16 + bw, by - 4, 16 + bw, by + 20, RED, 2); tag(ctx, `${T.std} ${bytes(std.total)}`, 16 + bw, by - 12, RED, 11.5, "right", 700); }
    const tm = gpuTime(F, flash ? fl.total : std.total);
    const tline = `${T.bound}: ${T.compute} ${us(tm.compute)} · ${T.memory} ${us(tm.move)}`;
    tag(ctx, tline, 16, by + 36, INK, wide ? 12.5 : 11.5, "left", 700);
    tag(ctx, tm.memoryBound ? T.memBound : T.compBound, wide ? 16 + 330 : 16, wide ? by + 36 : by + 56, tm.memoryBound ? RED : CHIP, 12.5, "left", 800);
    if (wide) tag(ctx, T.flops, w - 16, by + 36, MUTED, 12, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={472} hm={600} wrapRef={wrapRef}>
      <Seg label={T.method} value={flash ? "flash" : "std"} options={["std", "flash"] as const} names={(o) => (o === "flash" ? T.flash : T.std)} onChange={(o) => setFlash(o === "flash")} />
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => setRun((r) => r + 1)}>{T.replay}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03b · The Q-tile size: K and V are read once per Q tile              */
/* ------------------------------------------------------------------ */

export function TileFig() {
  const T = attnFig.tile;
  const [bi, setBi] = useState(3);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100) return;
    const wide = w >= 620, N = N_FLASH, F = attnFlops(N), std = standardBytes(N).total, bal = balanceBytes(N), Br = BR_STEPS[bi];
    const px0 = wide ? 70 : 52, px1 = wide ? Math.round(w * 0.62) : w - 18, py0 = 30, py1 = wide ? h - 46 : 236;
    const lo = BR_STEPS[0], hi = BR_STEPS[BR_STEPS.length - 1], Xs = logMap(lo, hi, px0, px1), YMAX = 270 * MB;
    const Y = (b: number) => py1 - (b / YMAX) * (py1 - py0);
    const curve = (b: number) => flashBytes(N, b).total - (Math.ceil(N / b) - N / b) * 2 * N * 64 * 2;
    // regions: compute-bound below the balance line, SRAM overflow to the right
    const s0 = sramNeed(0), s1 = sramNeed(1) - s0, brMax = (GPU.sram - s0) / s1;
    ctx.save(); ctx.fillStyle = rgba(CHIP, 0.08); ctx.fillRect(px0, Y(bal), px1 - px0, py1 - Y(bal)); ctx.restore();
    ctx.save(); ctx.fillStyle = "rgba(31,36,48,0.07)"; ctx.fillRect(Xs(brMax), py0, px1 - Xs(brMax), py1 - py0); ctx.restore();
    tag(ctx, T.sramOver, px1 - 6, py0 + 12, MUTED, 11.5, "right", 700);
    // axes
    seg(ctx, px0, py1, px1, py1, "rgba(31,36,48,0.5)", 1); seg(ctx, px0, py0, px0, py1, "rgba(31,36,48,0.5)", 1);
    BR_STEPS.forEach((b) => { seg(ctx, Xs(b), py1, Xs(b), py1 + 4, "rgba(31,36,48,0.5)", 1); axisText(ctx, `${b}`, Xs(b), py1 + 13); });
    [0, 100, 200].forEach((v) => { seg(ctx, px0 - 4, Y(v * MB), px0, Y(v * MB), "rgba(31,36,48,0.5)", 1); axisText(ctx, `${v}MB`, px0 - 6, Y(v * MB), "right"); });
    if (wide) axisText(ctx, T.axisX, (px0 + px1) / 2, py1 + 30);
    tag(ctx, T.axisY, px0 + 6, py0 - 14, MUTED, 11.5, "left", 700);
    // reference lines
    seg(ctx, px0, Y(std), px1, Y(std), RED, 1.6, [6, 4]);
    tag(ctx, `${T.std} ${bytes(std)}`, px1 - 4, Y(std) - 11, RED, 12, "right", 800);
    seg(ctx, px0, Y(bal), px1, Y(bal), CHIP, 1.6, [6, 4]);
    tag(ctx, T.balance, px0 + 8, Y(bal) - 11, CHIP, 11.5, "left", 700);
    tag(ctx, T.compute, px0 + 8, Y(bal) + 13, CHIP, 11.5, "left", 700);
    // the curve
    ctx.save(); ctx.beginPath(); ctx.rect(px0, py0, px1 - px0, py1 - py0); ctx.clip();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const b = Math.exp(lerp(Math.log(lo), Math.log(hi), i / 120)), x = Xs(b), y = Y(curve(b)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke(); ctx.restore();
    const fb = flashBytes(N, Br), hx = Xs(Br), hy = Math.max(py0, Y(fb.total));
    grip(ctx, hx, hy, COL.q, t, f.fresh && !f.reduce);
    ctx.save(); ctx.fillStyle = COL.q; ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    if (f.fresh) tag(ctx, T.hint, hx + 18, hy - 18, COL.q, 12, "left", 700);
    f.add({ id: "plot", x: (px0 + px1) / 2, y: (py0 + py1) / 2, w: px1 - px0 + 30, hh: py1 - py0 + 20, move: (mx) => {
      const v = Math.exp(lerp(Math.log(lo), Math.log(hi), clamp((mx - px0) / (px1 - px0), 0, 1)));
      let best = 0; BR_STEPS.forEach((b, i) => { if (Math.abs(Math.log(b / v)) < Math.abs(Math.log(BR_STEPS[best] / v))) best = i; });
      if (best !== bi) setBi(best);
    } });

    // readouts
    const tm = gpuTime(F, fb.total), sr = sramNeed(Br), over = sr > GPU.sram;
    const rows: [string, string, string][] = [
      [T.br, `${Br}`, COL.q],
      [T.passes, `${fb.passes}${T.times}`, INK],
      [T.bytes, bytes(fb.total), INK],
      [T.sram, `${bytes(sr)} / ${bytes(GPU.sram)}`, over ? RED : INK],
    ];
    const x0 = wide ? px1 + 40 : 16, y0 = wide ? 40 : py1 + 44;
    rows.forEach(([a, b, c], i) => {
      if (wide) { text(ctx, a, x0, y0 + i * 46, MUTED, 12, "left", 700); text(ctx, b, x0, y0 + i * 46 + 20, c, 16, "left", 800); }
      else { const yy = y0 + Math.floor(i / 2) * 42, xx = i % 2 ? w / 2 + 6 : 16; text(ctx, a, xx, yy, MUTED, 11.5, "left", 700); text(ctx, b, xx, yy + 18, c, 14, "left", 800); }
    });
    const ty0 = wide ? y0 + 4 * 46 + 4 : y0 + 2 * 42 + 6, tw = wide ? w - x0 - 16 : w - 32, scale = 70e-6;
    text(ctx, T.time, x0, ty0, MUTED, 12, "left", 700);
    [[T.c, tm.compute, CHIP], [T.m, tm.move, tm.memoryBound ? RED : "rgba(31,36,48,0.45)"]].forEach(([nm, v, c], i) => {
      const yy = ty0 + 16 + i * 22, lw = 40;
      text(ctx, nm as string, x0, yy + 6, INK, 12, "left", 700);
      box(ctx, x0 + lw, yy, (tw - lw - 64) * Math.min(1, (v as number) / scale), 12, 2, c as string);
      text(ctx, us(v as number), x0 + lw + (tw - lw - 64) * Math.min(1, (v as number) / scale) + 6, yy + 6, INK, 12, "left", 700);
    });
    tag(ctx, tm.memoryBound ? T.memBound : T.compBound, x0, ty0 + 70, tm.memoryBound ? RED : CHIP, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={480}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.br} <b>{BR_STEPS[bi]}</b></span>
        <input type="range" min={0} max={BR_STEPS.length - 1} step={1} value={bi} onChange={(ev) => setBi(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04a · Masks over the 256 × 256 table                                 */
/* ------------------------------------------------------------------ */

const MASKS: Pattern2[] = ["full", "swin", "slide2", "strided", "slideGlobal"];
const KK_IDX = KK16[0] * G + KK16[1];

function maskCanvas(cache: Record<string, HTMLCanvasElement>, p: Pattern2) {
  if (cache[p]) return cache[p];
  const n = G * G + (hasGlobal2(p) ? 1 : 0), cv = document.createElement("canvas");
  cv.width = n; cv.height = n;
  const c2 = cv.getContext("2d");
  if (!c2) return cv;
  const im = c2.createImageData(n, n);
  for (let q = 0; q < n; q++) for (const k of keysOf2(p, q, 1)) { const o = (q * n + k) * 4; im.data[o] = 42; im.data[o + 1] = 111; im.data[o + 2] = 214; im.data[o + 3] = 230; }
  c2.putImageData(im, 0, 0);
  cache[p] = cv;
  return cv;
}

export function MaskFig() {
  const T = attnFig.mask;
  const [p, setP] = useState<Pattern2>("swin");
  const q = useRef(KK_IDX);
  const cache = useRef<Record<string, HTMLCanvasElement>>({});
  const img = usePhoto();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100) return;
    const wide = w >= 620, S = wide ? 300 : Math.floor((w - 48) / 2), cx = 16, cy = wide ? 44 : 40, mx = cx + S + (wide ? 46 : 16), my = cy;
    const c = S / G, keys = keysOf2(p, q.current, 1), qr = Math.floor(q.current / G), qc = q.current % G, glob = hasGlobal2(p);
    tag(ctx, T.photoTitle, cx, cy - 16, INK, 12.5, "left", 800);
    drawPhoto(ctx, img.current, cx, cy, S);
    ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(cx, cy, S, S); ctx.restore();
    keys.forEach((k) => { if (k < G * G) { ctx.save(); ctx.fillStyle = rgba(TABLE, 0.5); ctx.fillRect(cx + (k % G) * c, cy + Math.floor(k / G) * c, c, c); ctx.restore(); } });
    ctx.save(); ctx.strokeStyle = "rgba(20,24,33,0.18)"; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 1; i < G; i++) { ctx.moveTo(cx + i * c, cy); ctx.lineTo(cx + i * c, cy + S); ctx.moveTo(cx, cy + i * c); ctx.lineTo(cx + S, cy + i * c); }
    ctx.stroke(); ctx.restore();
    if (p === "swin") { ctx.save(); ctx.strokeStyle = "rgba(31,36,48,0.7)"; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 4; i < G; i += 4) { ctx.moveTo(cx + i * c, cy); ctx.lineTo(cx + i * c, cy + S); ctx.moveTo(cx, cy + i * c); ctx.lineTo(cx + S, cy + i * c); } ctx.stroke(); ctx.restore(); }
    box(ctx, cx, cy, S, S, 0, null, "rgba(15,23,42,0.3)", 1);
    ctx.save(); ctx.fillStyle = rgba(COL.q, 0.85); ctx.fillRect(cx + qc * c, cy + qr * c, c, c); ctx.restore();
    grip(ctx, cx + qc * c + c / 2, cy + qr * c + c / 2, COL.q, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, cx + 6, cy + S - 12, COL.q, 12, "left", 700);
    f.add({ id: "photo", x: cx + S / 2, y: cy + S / 2, w: S, hh: S, move: (px, py) => {
      const r = clamp(Math.floor((py - cy) / c), 0, G - 1), cc = clamp(Math.floor((px - cx) / c), 0, G - 1); q.current = r * G + cc;
    } });
    if (glob) { const gx = cx + S - 52, gy = cy - 16; box(ctx, gx - 4, gy - 9, 58, 18, 9, rgba(TABLE, 0.85)); text(ctx, T.global, gx + 25, gy, "#ffffff", 11.5, "center", 800); }

    // the mask
    const n = G * G + (glob ? 1 : 0), cv = maskCanvas(cache.current, p), MS = wide ? n : S, my2 = wide ? my + (S - MS) / 2 : my, cell = MS / n;
    tag(ctx, wide ? T.mask : T.maskShort, mx, my - 16, INK, 12.5, "left", 800);
    ctx.save(); ctx.fillStyle = "#ffffff"; ctx.fillRect(mx, my2, MS, MS); ctx.imageSmoothingEnabled = !wide; ctx.drawImage(cv, mx, my2, MS, MS); ctx.restore();
    box(ctx, mx, my2, MS, MS, 0, null, "rgba(15,23,42,0.3)", 1);
    const ry = my2 + q.current * cell;
    ctx.save(); ctx.fillStyle = rgba(COL.q, 0.25); ctx.fillRect(mx, ry - 3, MS, cell + 6); ctx.strokeStyle = COL.q; ctx.lineWidth = 1.5; ctx.strokeRect(mx, ry - 3, MS, cell + 6); ctx.restore();

    // readouts
    const pairs = pairs2(p), full = G * G * G * G;
    const lines: [string, string, string][] = [
      [T.reads, `${keys.filter((k) => k < G * G).length}${glob ? " + global" : ""}`, COL.q],
      [T.pairs, comma(pairs), INK],
      [T.of, `${Math.round((pairs / full) * 1000) / 10}%`, TABLE],
    ];
    if (wide) {
      const x0 = mx + MS + 30;
      lines.forEach(([a, b, col], i) => { text(ctx, a, x0, cy + 14 + i * 56, MUTED, 12, "left", 700); text(ctx, b, x0, cy + 38 + i * 56, col, 20, "left", 800); });
      text(ctx, `(${comma(full)})`, x0, cy + 14 + 2 * 56 + 50, MUTED, 12, "left", 600);
    } else {
      const y0 = cy + S + 22;
      lines.forEach(([a, b, col], i) => { text(ctx, a, 16, y0 + i * 22, MUTED, 12, "left", 700); text(ctx, b, w - 16, y0 + i * 22, col, 13.5, "right", 800); });
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={370} hm={300}>
      <Seg label={T.pattern} value={p} options={MASKS} names={(o) => T.names[o]} onChange={setP} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04b · How many layers until the 깍두기 reaches the spoon tip         */
/* ------------------------------------------------------------------ */

const REACH: Pattern2[] = ["swin", "swinShift", "slide2", "slideGlobal"];
const LMAX = 8;
const REACH_TABLE: Record<string, boolean[][]> = {};
const reachAt = (p: Pattern2, l: number) => {
  if (!REACH_TABLE[p]) REACH_TABLE[p] = Array.from({ length: LMAX + 1 }, (_, i) => reach2(p, i));
  return REACH_TABLE[p][l];
};
const TIP_IDX = TIP16[0] * G + TIP16[1];
const tipLayer = (p: Pattern2) => { for (let l = 1; l <= LMAX; l++) if (reachAt(p, l)[TIP_IDX]) return l; return null; };
const LINE_COL: Record<string, string> = { swin: "#7a828f", swinShift: COL.q, slide2: TABLE, slideGlobal: PROB };

export function ReachFig() {
  const T = attnFig.reach;
  const [p, setP] = useState<Pattern2>("swinShift");
  const [L, setL] = useState(1);
  const img = usePhoto();
  const stampR = useRef({ key: "", t0: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100) return;
    const wide = w >= 620, S = wide ? 320 : w - 32, cx = 16, cy = wide ? 44 : 36, c = S / G;
    const R = stampR.current, key = `${p}${L}`;
    if (R.key !== key) { R.key = key; R.t0 = t; }
    const e = f.reduce ? 1 : ease((t - R.t0) / 0.6);
    const now = reachAt(p, L), before = reachAt(p, L - 1);
    drawPhoto(ctx, img.current, cx, cy, S);
    ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.fillRect(cx, cy, S, S); ctx.restore();
    for (let i = 0; i < G * G; i++) {
      if (!now[i]) continue;
      const fresh = !before[i], a = fresh ? 0.55 * e : 0.55;
      ctx.save(); ctx.fillStyle = rgba(TABLE, a); ctx.fillRect(cx + (i % G) * c, cy + Math.floor(i / G) * c, c, c); ctx.restore();
    }
    ctx.save(); ctx.strokeStyle = "rgba(20,24,33,0.16)"; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 1; i < G; i++) { ctx.moveTo(cx + i * c, cy); ctx.lineTo(cx + i * c, cy + S); ctx.moveTo(cx, cy + i * c); ctx.lineTo(cx + S, cy + i * c); }
    ctx.stroke(); ctx.restore();
    if (p === "swin" || p === "swinShift") {
      const shift = p === "swinShift" && L % 2 === 0 ? 2 : 0;
      ctx.save(); ctx.strokeStyle = rgba(COL.q, 0.85); ctx.lineWidth = 2; ctx.beginPath();
      for (let b = 4 - shift; b < G; b += 4) { if (b <= 0) continue; ctx.moveTo(cx + b * c, cy); ctx.lineTo(cx + b * c, cy + S); ctx.moveTo(cx, cy + b * c); ctx.lineTo(cx + S, cy + b * c); }
      ctx.stroke(); ctx.restore();
    }
    box(ctx, cx, cy, S, S, 0, null, "rgba(15,23,42,0.3)", 1);
    const [kr, kc] = KK16, [tr, tc] = TIP16, got = now[TIP_IDX];
    ctx.save(); ctx.strokeStyle = COL.q; ctx.lineWidth = 3; ctx.strokeRect(cx + kc * c + 1.5, cy + kr * c + 1.5, c - 3, c - 3);
    ctx.strokeStyle = got ? CHIP : RED; ctx.strokeRect(cx + tc * c + 1.5, cy + tr * c + 1.5, c - 3, c - 3); ctx.restore();
    tag(ctx, T.kk, cx + kc * c + c / 2, cy + kr * c - 9, COL.q, 12, "center", 800);
    const tipLeft = tc >= G / 2;
    tag(ctx, T.tipName, tipLeft ? cx + tc * c - 4 : cx + tc * c + c + 4, cy + tr * c + c / 2, got ? CHIP : RED, 12, tipLeft ? "right" : "left", 800);
    if (p === "slideGlobal") { const gx = cx + S - 52, gy = cy - 16; box(ctx, gx - 4, gy - 9, 58, 18, 9, now[GLOBAL] ? rgba(TABLE, 0.85) : "rgba(31,36,48,0.15)"); text(ctx, T.global, gx + 25, gy, "#ffffff", 11.5, "center", 800); }

    // spread chart
    const ch = wide ? { x0: cx + S + 60, x1: w - 24, y0: 84, y1: 270 } : { x0: 52, x1: w - 20, y0: cy + S + 84, y1: cy + S + 194 };
    const Xl = (l: number) => ch.x0 + (l / LMAX) * (ch.x1 - ch.x0), Yc = (v: number) => ch.y1 - (v / (G * G)) * (ch.y1 - ch.y0);
    tag(ctx, T.chart, wide ? ch.x0 : 16, ch.y0 - (wide ? 50 : 56), INK, 12.5, "left", 800);
    seg(ctx, ch.x0, ch.y1, ch.x1, ch.y1, "rgba(31,36,48,0.5)", 1); seg(ctx, ch.x0, ch.y0, ch.x0, ch.y1, "rgba(31,36,48,0.5)", 1);
    for (let l = 0; l <= LMAX; l++) axisText(ctx, `${l}`, Xl(l), ch.y1 + 12);
    [0, 128, 256].forEach((v) => axisText(ctx, `${v}`, ch.x0 - 6, Yc(v), "right"));
    if (wide) axisText(ctx, T.layer, (ch.x0 + ch.x1) / 2, ch.y1 + 28);
    seg(ctx, Xl(L), ch.y0, Xl(L), ch.y1, rgba(COL.q, 0.5), 1.5, [4, 3]);
    REACH.forEach((pp) => {
      const on = pp === p, col = LINE_COL[pp];
      ctx.save(); ctx.strokeStyle = on ? col : rgba(col, 0.28); ctx.lineWidth = on ? 3 : 1.6; ctx.beginPath();
      for (let l = 0; l <= LMAX; l++) { const v = reachAt(pp, l).slice(0, G * G).filter(Boolean).length, x = Xl(l), y = Yc(v); if (l) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke(); ctx.restore();
    });
    let lgx = wide ? ch.x0 : 16, lgy = ch.y0 - (wide ? 26 : 34);
    REACH.forEach((pp) => {
      const nm = T.names[pp], on = pp === p, iw = 18 + textWidth(ctx, nm, 11, on ? 800 : 600) + 14;
      if (lgx + iw > w - 12) { lgx = wide ? ch.x0 : 16; lgy += 16; }
      seg(ctx, lgx, lgy, lgx + 14, lgy, on ? LINE_COL[pp] : rgba(LINE_COL[pp], 0.4), on ? 3 : 2);
      text(ctx, nm, lgx + 18, lgy, on ? INK : MUTED, 11, "left", on ? 800 : 600);
      lgx += iw;
    });
    const cnt = now.slice(0, G * G).filter(Boolean).length;
    ctx.save(); ctx.fillStyle = LINE_COL[p]; ctx.beginPath(); ctx.arc(Xl(L), Yc(cnt), 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();

    // readouts
    const tl = tipLayer(p), tipTxt = tl === null ? T.never : got ? `${tl}${T.at}` : T.notYet;
    const rx = wide ? ch.x0 : 16, ry = wide ? ch.y1 + 52 : ch.y1 + 40;
    text(ctx, T.reached, rx, ry, MUTED, 12, "left", 700);
    text(ctx, `${cnt} / ${G * G}`, wide ? rx : w - 16, wide ? ry + 24 : ry, TABLE, wide ? 20 : 14, wide ? "left" : "right", 800);
    text(ctx, T.tip, wide ? rx + 220 : 16, wide ? ry : ry + 26, MUTED, 12, "left", 700);
    text(ctx, tipTxt, wide ? rx + 220 : w - 16, wide ? ry + 24 : ry + 26, got ? CHIP : tl === null ? RED : INK, wide ? 20 : 14, wide ? "left" : "right", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={656}>
      <Seg label={T.pattern} value={p} options={REACH} names={(o) => T.names[o]} onChange={setP} />
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.layer} <b>{L}</b></span>
        <input type="range" min={1} max={LMAX} step={1} value={L} onChange={(ev) => setL(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}
