"use client";

/** ViT essay figures for 08 (DINO: one step, EMA, centering and sharpening) and 09 (memory bank, nearest normal patch, a cracked 뚝배기). */

import { useEffect, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { COL, INK, MUTED, clamp, clipTo, disc, fmt, grip, paper, pct, plane, rgba, seg, tag, text, useFig, type Bounds } from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { vitFig } from "./vit-essay-copy";
import { BANK, CLUSTERS, EMA_STEPS, LEAK, STUDENT_W, TAU_T, TEST_BAD, TEST_OK, entropy, nearest, studentAfter, teacherRows, teacherW } from "./vit-essay-math";
import { PHOTO_SRC, box, useFollow, useImg, useTween } from "./vit-figs-kit";

const TEACH = COL.win;
const STUD = COL.q;
const RED = COL.neg;

/** A crop of the 국밥 photo (fractions: left, top, side) into a box. */
function crop(ctx: Ctx, img: HTMLImageElement | null, cr: number[], x: number, y: number, s: number, color: string) {
  if (img) { const n = img.naturalWidth; ctx.drawImage(img, cr[0] * n, cr[1] * n, cr[2] * n, cr[2] * n, x, y, s, s); }
  else { ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x, y, s, s); }
  box(ctx, x, y, s, s, color, 2);
}

/** Six bars for a distribution; `target` draws another distribution as ticks over them. */
function bars(ctx: Ctx, x: number, y: number, w: number, h: number, p: number[], color: string, target?: number[], labels = true) {
  const bw = w / p.length;
  p.forEach((v, k) => {
    ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x + k * bw + 2, y, bw - 4, h);
    ctx.fillStyle = color; ctx.fillRect(x + k * bw + 2, y + h * (1 - v), bw - 4, h * v);
    if (target) seg(ctx, x + k * bw, y + h * (1 - target[k]), x + (k + 1) * bw, y + h * (1 - target[k]), TEACH, 2.4, [4, 3]);
    if (labels) text(ctx, pct(v), x + (k + 0.5) * bw, y + h + 11, MUTED, 11, "center", 600);
  });
}

/* ------------------------------------------------------------------ */
/* 08 · One photo, two crops; only the student is corrected             */
/* ------------------------------------------------------------------ */

/** Crops as fractions of the photo (left, top, side): the whole table, and the 깍두기 plate alone (meal-parts box 136–217 × 29–112). */
const BIG = [0.03, 0.03, 0.94], SMALL = [0.52, 0.1, 0.34];
const MAX_STEPS = 30;

export function DinoStepFig() {
  const T = vitFig.dino;
  const [k, setK] = useState(0);
  const [tau, setTau] = useState(TAU_T);
  const img = useImg();
  const D0 = studentAfter(0, TAU_T);
  const follow = useFollow([...D0.pt, ...D0.ps]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, D = studentAfter(k, tau), sm = follow([...D.pt, ...D.ps], t, 6, f.reduce), pt = sm.slice(0, 6), ps = sm.slice(6);
    const S = wide ? 150 : 110, px = wide ? 16 : (w - 110) / 2, py = 34, im = img.current;
    tag(ctx, T.photo, px, 16, INK, 12.5, "left", 700);
    if (im) ctx.drawImage(im, px, py, S, S);
    box(ctx, px + BIG[0] * S, py + BIG[1] * S, BIG[2] * S, BIG[2] * S, TEACH, 2.6);
    box(ctx, px + SMALL[0] * S, py + SMALL[1] * S, SMALL[2] * S, SMALL[2] * S, STUD, 2.6);
    const x0 = wide ? px + S + 34 : 12, top = wide ? 40 : py + S + 40, th = wide ? 64 : 54, rowH = wide ? 118 : 100, bx = x0 + th + 16, bw = (wide ? w * 0.68 : w - 12) - bx;
    const rows = [
      { name: T.teacher, does: T.tDoes, cr: BIG, col: TEACH, p: pt, target: undefined as number[] | undefined },
      { name: T.student, does: T.sDoes, cr: SMALL, col: STUD, p: ps, target: pt },
    ];
    rows.forEach((r, i) => {
      const y = top + i * rowH;
      tag(ctx, r.name, x0, y - 12, r.col, 13, "left", 800);
      tag(ctx, r.does, x0 + (wide ? 74 : 66), y - 12, i === 1 ? RED : MUTED, 11.5, "left", 700);
      crop(ctx, im, r.cr, x0, y, th, r.col);
      bars(ctx, bx, y, bw, th, r.p, r.col, r.target);
    });
    tag(ctx, T.dims, bx, top + 2 * rowH - 18, MUTED, 11.5, "left", 600);
    // the loss over the steps taken
    const lx = wide ? w * 0.68 + 30 : 12, ly = wide ? 40 : top + 2 * rowH + 26, lw = wide ? w - lx - 24 : w - 24, lh = wide ? 120 : 70;
    tag(ctx, T.loss, lx, ly - 12, MUTED, 12, "left", 600);
    tag(ctx, fmt(D.loss), lx + lw, ly - 10, RED, 22, "right", 800);
    const gy = ly + 20, Y = (v: number) => gy + lh - (v / 1.0) * lh, X = (s: number) => lx + (s / MAX_STEPS) * lw;
    ctx.fillStyle = "rgba(15,23,42,0.04)"; ctx.fillRect(lx, gy, lw, lh);
    const floor = entropy(D.pt);
    seg(ctx, lx, Y(floor), lx + lw, Y(floor), rgba(TEACH, 0.8), 1.4, [4, 4]);
    tag(ctx, `${T.floor} ${fmt(floor)}`, lx + lw - 4, Y(floor) - 10, TEACH, 11, "right", 700);
    ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 2.2; ctx.beginPath();
    D.hist.forEach((v, s) => (s === 0 ? ctx.moveTo(X(s), Y(v)) : ctx.lineTo(X(s), Y(v)))); ctx.stroke(); ctx.restore();
    disc(ctx, X(k), Y(D.loss), 4.5, RED, "#ffffff", 1.5);
    tag(ctx, `${T.step} ${k}`, lx, gy + lh + 14, MUTED, 11.5, "left", 600);
    if (wide) { tag(ctx, T.only1, lx, gy + lh + 44, INK, 12, "left", 700); tag(ctx, T.only2, lx, gy + lh + 64, MUTED, 12, "left", 600); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={290} hm={560}>
      <div className="ad-ctl ad-seg">
        <button type="button" disabled={k >= MAX_STEPS} onClick={() => setK((v) => Math.min(MAX_STEPS, v + 1))}>{vitFig.dino.stepBtn}</button>
        {k > 0 ? <button type="button" onClick={() => setK(0)}>{vitFig.dino.reset}</button> : null}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{vitFig.dino.temp} <b>{tau.toFixed(2)}</b></span>
        <input type="range" min={0.02} max={0.2} step={0.01} value={tau} onChange={(e) => setTau(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · The teacher is a slow average of the student                    */
/* ------------------------------------------------------------------ */

const MOMENTA = [0.9, 0.97, 0.99, 0.996];

export function EmaFig() {
  const T = vitFig.ema;
  const [mi, setMi] = useState(3);
  const [run, setRun] = useState(0);
  const tw = useTween();
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.4);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, m = MOMENTA[mi], teach = teacherW(m);
    const ph = inView ? tw(`${mi}:${run}`, t, 3.2, f.reduce) : 0, upto = Math.round(ph * EMA_STEPS);
    const x0 = wide ? 56 : 40, x1 = w - 20, y0 = 44, y1 = h - 40;
    const X = (s: number) => x0 + (s / EMA_STEPS) * (x1 - x0), Y = (v: number) => y1 - ((v + 0.5) / 2.3) * (y1 - y0);
    ctx.fillStyle = "rgba(15,23,42,0.03)"; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    seg(ctx, x0, Y(0), x1, Y(0), "rgba(15,23,42,0.18)", 1);
    text(ctx, "0", x0 - 8, Y(0), MUTED, 11, "right", 500);
    tag(ctx, T.title, x0, 18, INK, 13, "left", 700);
    tag(ctx, `${T.rule} ${m} × teacher + ${Number((1 - m).toFixed(3))} × student`, wide ? x1 : x0, wide ? 18 : 36, MUTED, 12, wide ? "right" : "left", 600);
    const path = (vals: number[], color: string, lw: number) => {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.beginPath();
      vals.slice(0, upto + 1).forEach((v, s) => (s === 0 ? ctx.moveTo(X(s), Y(v)) : ctx.lineTo(X(s), Y(v)))); ctx.stroke(); ctx.restore();
    };
    path(STUDENT_W, rgba(STUD, 0.75), 1.3);
    path(teach, TEACH, 3);
    if (upto > 4) {
      tag(ctx, T.s, X(Math.min(upto, EMA_STEPS)) + 6, Y(STUDENT_W[upto]) - 14, STUD, 12, upto > EMA_STEPS * 0.8 ? "right" : "left", 800);
      tag(ctx, T.t, X(Math.min(upto, EMA_STEPS)) + 6, Y(teach[upto]) + 16, TEACH, 12, upto > EMA_STEPS * 0.8 ? "right" : "left", 800);
    }
    tag(ctx, T.steps, x1, y1 + 20, MUTED, 11.5, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={330} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg" role="group" aria-label={vitFig.ema.m}>
        <span>{vitFig.ema.m}</span>
        {MOMENTA.map((m, i) => <button key={m} type="button" className={mi === i ? "on" : ""} onClick={() => setMi(i)}>{m}</button>)}
        <button type="button" onClick={() => setRun((r) => r + 1)}>{vitFig.ema.replay}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · Centering and sharpening on four crops' teacher outputs         */
/* ------------------------------------------------------------------ */

/** Four local crops: the 깍두기 plate, the rice bowl, the spoon's head, the scallions on the soup. */
const CROPS = [[0.52, 0.1, 0.34], [0.55, 0.52, 0.32], [0.82, 0.23, 0.18], [0.25, 0.36, 0.26]];

export function CenterFig() {
  const T = vitFig.center;
  const [center, setCenter] = useState(true);
  const [tau, setTau] = useState(TAU_T);
  const img = useImg();
  const init = teacherRows(true, TAU_T).flat();
  const follow = useFollow(init);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, rows = teacherRows(center, tau), sm = follow(rows.flat(), t, 6, f.reduce);
    const x0 = wide ? 20 : 12, y0 = 36, th = wide ? 52 : 44, gap = wide ? 18 : 22, cols = wide ? 2 : 1;
    const cw = wide ? (w - 40 - 30) / 2 : w - 24;
    tag(ctx, T.title, x0, 16, INK, 13, "left", 700);
    const peaks: number[] = [];
    rows.forEach((r, i) => {
      const cx = x0 + (i % cols) * (cw + 30), cy = y0 + Math.floor(i / cols) * (th + gap + 14);
      crop(ctx, img.current, CROPS[i], cx, cy, th, TEACH);
      const p = sm.slice(i * 6, i * 6 + 6), top = r.indexOf(Math.max(...r));
      peaks.push(top);
      bars(ctx, cx + th + 12, cy, cw - th - 12, th, p, rgba(TEACH, 0.85), undefined, false);
      tag(ctx, `${T.peak} ${top + 1} · ${pct(r[top])}`, cx + cw, cy - 7, MUTED, 11, "right", 700);
    });
    const same = peaks.every((v) => v === peaks[0]), flat = rows.every((r) => Math.max(...r) < 0.3);
    const msg = flat ? T.flat : same ? T.one : T.ok, color = flat || same ? RED : TEACH;
    const my = y0 + Math.ceil(4 / cols) * (th + gap + 14) + 6;
    tag(ctx, msg, x0, my, color, 13.5, "left", 800);
    const H = rows.reduce((s, r) => s + entropy(r), 0) / rows.length;
    tag(ctx, `${T.ent} ${fmt(H)} / ${fmt(Math.log(6))}`, wide ? w - 20 : x0, wide ? my : my + 24, MUTED, 12, wide ? "right" : "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={250} hm={420}>
      <div className="ad-ctl ad-seg" role="group" aria-label={vitFig.center.centering}>
        <span>{vitFig.center.centering}</span>
        <button type="button" className={center ? "on" : ""} onClick={() => setCenter(true)}>{vitFig.center.on}</button>
        <button type="button" className={!center ? "on" : ""} onClick={() => setCenter(false)}>{vitFig.center.off}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{vitFig.center.temp} <b>{tau.toFixed(2)}</b></span>
        <input type="range" min={0.02} max={1} step={0.01} value={tau} onChange={(e) => setTau(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09 · A memory of normal tokens; the score is the distance to the nearest */
/* ------------------------------------------------------------------ */

const MB_B: Bounds = [-2.7, 2.5, -2.2, 2.6];

export function BankFig() {
  const T = vitFig.bank;
  const z = useRef<number[]>([...TEST_OK]);
  const [leak, setLeak] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 80 || h < 80) return;
    const wide = w >= 620, bank = leak ? [...BANK, LEAK] : BANK, Z = z.current, nn = nearest(Z, bank);
    const P = wide ? plane(14, 14, w * 0.62 - 14, h - 28, MB_B) : plane(10, 10, w - 20, h - 140, MB_B);
    ctx.save(); clipTo(ctx, P);
    // the distance field: white near normal tokens, red far from all of them
    const step = 0.13;
    for (let u = MB_B[0]; u < MB_B[1]; u += step) for (let v = MB_B[2]; v < MB_B[3]; v += step) {
      const d = nearest([u + step / 2, v + step / 2], bank).score;
      ctx.fillStyle = rgba(RED, 0.4 * clamp((d - 0.25) / 1.6, 0, 1));
      ctx.fillRect(P.X(u), P.Y(v + step), step * P.k + 0.5, step * P.k + 0.5);
    }
    paper(ctx, P);
    BANK.forEach((m) => disc(ctx, P.X(m[0]), P.Y(m[1]), 3.6, TEACH, "#ffffff", 1));
    if (leak) disc(ctx, P.X(LEAK[0]), P.Y(LEAK[1]), 5, RED, "#ffffff", 1.5);
    const m = bank[nn.index];
    seg(ctx, P.X(Z[0]), P.Y(Z[1]), P.X(m[0]), P.Y(m[1]), INK, 1.8);
    ctx.beginPath(); ctx.arc(P.X(Z[0]), P.Y(Z[1]), Math.max(0.5, nn.score * P.k), 0, Math.PI * 2); ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
    ctx.restore();
    T.clusters.forEach((name, i) => tag(ctx, name, P.X(CLUSTERS[i][0]), P.Y(CLUSTERS[i][1]) - 34, TEACH, 12, "center", 700));
    if (leak) tag(ctx, T.leakTag, P.X(LEAK[0]) + 12, P.Y(LEAK[1]) + 2, RED, 11.5, "left", 700);
    const zx = P.X(Z[0]), zy = P.Y(Z[1]);
    disc(ctx, zx, zy, 6.5, STUD, "#ffffff", 2);
    grip(ctx, zx, zy, STUD, t, f.fresh && !f.reduce);
    tag(ctx, T.test, zx, zy - 24, STUD, 12.5, "center", 800);
    if (f.fresh) tag(ctx, T.hint, zx, zy + 26, STUD, 12, "center", 700);
    f.add({ id: "z", x: zx, y: zy, move: (mx, my) => { z.current = [clamp(P.U(mx), MB_B[0] + 0.1, MB_B[1] - 0.1), clamp(P.V(my), MB_B[2] + 0.1, MB_B[3] - 0.1)]; } });
    // readouts
    const rx = wide ? w * 0.62 + 24 : 14, ry = wide ? 50 : h - 116;
    tag(ctx, T.score, rx, ry, MUTED, 12.5);
    tag(ctx, fmt(nn.score), rx, ry + 30, nn.score > 0.8 ? RED : TEACH, wide ? 34 : 26, "left", 800);
    tag(ctx, T.scoreIs, rx, ry + (wide ? 66 : 58), MUTED, 12, "left", 600);
    tag(ctx, `${T.bankN} ${bank.length}`, rx, ry + (wide ? 94 : 80), MUTED, 12, "left", 600);
  });
  const go = (v: number[]) => { z.current = [...v]; };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={vitFig.bank.pick}>
        <span>{vitFig.bank.pick}</span>
        <button type="button" onClick={() => go(TEST_OK)}>{vitFig.bank.ok}</button>
        <button type="button" onClick={() => go(TEST_BAD)}>{vitFig.bank.bad}</button>
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={vitFig.bank.leak}>
        <span>{vitFig.bank.leak}</span>
        <button type="button" className={!leak ? "on" : ""} onClick={() => setLeak(false)}>{vitFig.bank.clean}</button>
        <button type="button" className={leak ? "on" : ""} onClick={() => setLeak(true)}>{vitFig.bank.dirty}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09 · The same rule on the photo: a cracked 뚝배기 against a normal one */
/* ------------------------------------------------------------------ */

const MG = 20, MP = 10, MR = MG * MP;

/** A deliberately simple patch descriptor: mean colour, brightness spread, edge strength. Stands in for a DINOv2 token. */
function describe(src: CanvasImageSource): number[][] | null {
  const off = document.createElement("canvas");
  off.width = MR; off.height = MR;
  const c = off.getContext("2d");
  if (!c) return null;
  c.drawImage(src, 0, 0, MR, MR);
  const d = c.getImageData(0, 0, MR, MR).data, lum = (x: number, y: number) => (0.3 * d[(y * MR + x) * 4] + 0.59 * d[(y * MR + x) * 4 + 1] + 0.11 * d[(y * MR + x) * 4 + 2]) / 255;
  const feats: number[][] = [];
  for (let pr = 0; pr < MG; pr++) for (let pc = 0; pc < MG; pc++) {
    let r = 0, g = 0, b = 0, s1 = 0, s2 = 0, ed = 0;
    for (let y = 0; y < MP; y++) for (let x = 0; x < MP; x++) {
      const px = pc * MP + x, py = pr * MP + y, o = (py * MR + px) * 4, L = lum(px, py);
      r += d[o]; g += d[o + 1]; b += d[o + 2]; s1 += L; s2 += L * L;
      if (px + 1 < MR && py + 1 < MR) ed += Math.abs(lum(px + 1, py) - L) + Math.abs(lum(px, py + 1) - L);
    }
    const n = MP * MP, mean = s1 / n;
    feats.push([r / n / 255, g / n / 255, b / n / 255, 2 * Math.sqrt(Math.max(0, s2 / n - mean * mean)), (3 * ed) / n]);
  }
  return feats;
}

/** The test photo: the normal one moved 1 px right and down (a second shot never lines up exactly), lit `gain` times brighter,
 *  with a crack drawn across the 뚝배기's left handle (path in 256-px coordinates). */
const CRACK: [number, number][] = [[16, 102], [21, 110], [16, 118], [22, 126], [17, 134], [22, 142], [17, 150]];
export const LIGHTS = [1, 1.15];
function cracked(img: HTMLImageElement, gain: number): HTMLCanvasElement | null {
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = 256;
  const c = cv.getContext("2d");
  if (!c) return null;
  c.fillStyle = "rgb(235,230,224)"; c.fillRect(0, 0, 256, 256);
  c.drawImage(img, 1, 1, 256, 256);
  if (gain !== 1) {
    const im = c.getImageData(0, 0, 256, 256), d = im.data;
    for (let i = 0; i < d.length; i += 4) { d[i] = Math.min(255, d[i] * gain); d[i + 1] = Math.min(255, d[i + 1] * gain); d[i + 2] = Math.min(255, d[i + 2] * gain); }
    c.putImageData(im, 0, 0);
  }
  c.strokeStyle = "rgb(222,214,198)"; c.lineWidth = 3; c.lineJoin = "round"; c.lineCap = "round";
  c.beginPath(); CRACK.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  return cv;
}

type Mem = { pic: HTMLCanvasElement; test: number[][]; score: number[]; near: number[]; median: number };
type Bank = { good: number[][]; mems: Mem[]; hi: number; lo: number };

export function CrackFig() {
  const T = vitFig.crack;
  const [sel, setSel] = useState<number | null>(null);
  const [light, setLight] = useState(0);
  const img = useRef<HTMLImageElement | null>(null);
  const bank = useRef<Bank | null>(null);
  useEffect(() => {
    const im = new window.Image();
    im.onload = () => {
      img.current = im;
      const good = describe(im);
      if (!good) return;
      const mems: Mem[] = [];
      for (const gain of LIGHTS) {
        const pic = cracked(im, gain), test = pic ? describe(pic) : null;
        if (!pic || !test) return;
        const score: number[] = [], near: number[] = [];
        for (const a of test) {
          let best = Infinity, bi = 0;
          good.forEach((m, j) => { let q = 0; for (let k = 0; k < a.length; k++) q += (a[k] - m[k]) ** 2; if (q < best) { best = q; bi = j; } });
          score.push(Math.sqrt(best)); near.push(bi);
        }
        const sorted = [...score].sort((x, y) => x - y);
        mems.push({ pic, test, score, near, median: sorted[Math.floor(sorted.length / 2)] });
      }
      // one colour scale for both lights, fixed by the normal light: faint from its 97.5th percentile, full at its highest score
      const s0 = [...mems[0].score].sort((x, y) => x - y);
      bank.current = { good, mems, lo: s0[Math.floor(s0.length * 0.975)], hi: s0[s0.length - 1] };
    };
    im.src = PHOTO_SRC;
  }, []);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, gap = wide ? 30 : 12;
    const S = wide ? Math.min(h - 70, (w * 0.7 - 40 - gap) / 2) : (w - 24 - gap) / 2, x0 = wide ? 20 : 12, y0 = 34, x1 = x0 + S + gap, c = S / MG;
    tag(ctx, wide ? T.test : T.testShort, x0, 16, INK, 12.5, "left", 700);
    tag(ctx, wide ? T.bank : T.bankShort, x1, 16, TEACH, 12.5, "left", 700);
    const B = bank.current, good = img.current;
    if (!B || !good) {
      ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x0, y0, S, S); ctx.fillRect(x1, y0, S, S);
      tag(ctx, T.loading, x0 + S / 2, y0 + S / 2, MUTED, 12, "center");
      return;
    }
    const M = B.mems[light];
    ctx.drawImage(M.pic, x0, y0, S, S);
    ctx.drawImage(good, x1, y0, S, S);
    for (let i = 0; i < MG * MG; i++) {
      const a = clamp((M.score[i] - B.lo) / (B.hi - B.lo), 0, 1);
      if (a < 0.04) continue;
      ctx.fillStyle = rgba(RED, 0.75 * a);
      ctx.fillRect(x0 + (i % MG) * c, y0 + Math.floor(i / MG) * c, c, c);
    }
    const s = sel ?? M.score.indexOf(Math.max(...M.score)), j = M.near[s];
    const sx = x0 + (s % MG) * c, sy = y0 + Math.floor(s / MG) * c, nx = x1 + (j % MG) * c, ny = y0 + Math.floor(j / MG) * c;
    seg(ctx, sx + c / 2, sy + c / 2, nx + c / 2, ny + c / 2, rgba(INK, 0.5), 1.5, [4, 4]);
    box(ctx, sx - 2, sy - 2, c + 4, c + 4, "#ffffff", 3.5); box(ctx, sx - 2, sy - 2, c + 4, c + 4, STUD, 2.2);
    box(ctx, nx - 2, ny - 2, c + 4, c + 4, "#ffffff", 3.5); box(ctx, nx - 2, ny - 2, c + 4, c + 4, TEACH, 2.2);
    for (let i = 0; i < MG * MG; i++) f.add({ id: `p${i}`, x: x0 + ((i % MG) + 0.5) * c, y: y0 + (Math.floor(i / MG) + 0.5) * c, w: c, hh: c, tap: () => setSel(i) });
    if (f.fresh) tag(ctx, T.hint, x0, y0 + S + 18, STUD, 12, "left", 700);
    // the five numbers of the picked patch next to its nearest normal patch
    const rx = wide ? x1 + S + 34 : 12, ry = wide ? 44 : y0 + S + (f.fresh ? 44 : 26), rw = wide ? w - rx - 20 : w - 24;
    const a = M.test[s], m = B.good[j], cw = rw / 5;
    tag(ctx, T.feats, rx, ry, MUTED, 12, "left", 600);
    T.heads.forEach((name, k) => {
      const bx = rx + k * cw, top = ry + 16, bh = wide ? 70 : 46, va = clamp(a[k], 0, 1), vm = clamp(m[k], 0, 1);
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(bx + 3, top, cw - 6, bh);
      ctx.fillStyle = STUD; ctx.fillRect(bx + 4, top + bh * (1 - va), (cw - 8) / 2, bh * va);
      ctx.fillStyle = TEACH; ctx.fillRect(bx + 4 + (cw - 8) / 2, top + bh * (1 - vm), (cw - 8) / 2, bh * vm);
      text(ctx, name, bx + cw / 2, top + bh + 12, MUTED, 11, "center", 600);
    });
    const dy = ry + (wide ? 130 : 96);
    tag(ctx, T.dist, rx, dy, MUTED, 12, "left", 600);
    const high = M.score[s] > B.lo;
    tag(ctx, M.score[s].toFixed(3), rx, dy + 26, high ? RED : TEACH, wide ? 26 : 20, "left", 800);
    tag(ctx, high ? T.high : T.low, rx + (wide ? 0 : 90), wide ? dy + 56 : dy + 26, high ? RED : TEACH, 12, "left", 700);
    tag(ctx, `${T.median} ${M.median.toFixed(3)}`, rx, wide ? dy + 84 : dy + 52, MUTED, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={440}>
      <div className="ad-ctl ad-seg" role="group" aria-label={vitFig.crack.light}>
        <span>{vitFig.crack.light}</span>
        {vitFig.crack.lights.map((name, i) => <button key={name} type="button" className={light === i ? "on" : ""} onClick={() => setLight(i)}>{name}</button>)}
      </div>
    </Figure>
  );
}
