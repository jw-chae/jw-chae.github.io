"use client";

/** Generative 05, 06 and 07 as essay figures: patches of the 국밥 photo to code numbers, the codebook size, writing in order,
 *  a wisp of steam that barely moves, space-time patches, and frames that pool their evidence. */

import { useRef, useState } from "react";
import { INK, MUTED, chip, clamp, clipTo, disc, grip, plane, rgba, seg, tag, text, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import { genFig } from "./gen-essay-copy";
import { BAD, CL, GOOD, LEARN, ORANGE, Range, Seg, blobLabel, blobs, box, koBig, nf, paintImg, patch4, stackBar, useStamp } from "./gen-figkit";
import {
  NP, PATCHES, PICTURE, TRACK, steamFrame, clipHistory, codeDistances, fromPatches, looksOf, patchesOf,
  poolShares, quantize, sampleClip, spaceTimeToy, videoTokens, type ClipStep, type Codes, type Img, type P2,
} from "./gen-math";

const BOOKS = new Map<number, Codes>();
const bookOf = (K: number) => { let q = BOOKS.get(K); if (!q) { q = quantize(K); BOOKS.set(K, q); } return q; };
const LETTERS = ["A", "B", "C", "D", "E"];

/* ------------------------------------------------------------------ */
/* 05 · Tap a patch: its nearest codebook entry becomes its number      */
/* ------------------------------------------------------------------ */

export function QuantFig() {
  const T = genFig.quant;
  const [sel, setSel] = useState(TRACK);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, q = bookOf(16), code = q.ids[sel], ranked = codeDistances(PATCHES[sel], q.book);
    const S = wide ? Math.min(330, h - 50) : w - 32, sx = wide ? 24 : 16, sy = wide ? 34 : 30, cs = S / NP;
    tag(ctx, T.pic, sx, sy - 16, MUTED, 12, "left", 600);
    paintImg(ctx, PICTURE, sx, sy, S);
    // every patch that gets the same number, then the chosen one
    q.ids.forEach((id, n) => { if (id === code && n !== sel) box(ctx, sx + (n % NP) * cs + 1, sy + Math.floor(n / NP) * cs + 1, cs - 2, cs - 2, LEARN, 1.6); });
    box(ctx, sx + (sel % NP) * cs, sy + Math.floor(sel / NP) * cs, cs, cs, ORANGE, 2.6);
    for (let n = 0; n < NP * NP; n++) F.add({ id: `p${n}`, x: sx + (n % NP + 0.5) * cs, y: sy + (Math.floor(n / NP) + 0.5) * cs, w: cs, hh: cs, tap: () => setSel(n) });
    if (F.fresh) {
      const gx = sx + (sel % NP + 0.5) * cs, gy = sy + (Math.floor(sel / NP) + 0.5) * cs;
      grip(ctx, gx, gy, ORANGE, t, !F.reduce);
      const flip = gx > w - 170;
      tag(ctx, T.hint, gx + (flip ? -18 : 18), gy - 22, ORANGE, 12, flip ? "right" : "left", 600);
    }
    // the codebook: 16 tiles, each with its distance to the chosen patch
    const cols = wide ? 4 : 8, tsz = wide ? 44 : 30, stx = wide ? 64 : 41, sty = wide ? 70 : 64;
    const bx = wide ? sx + S + 40 : 16 + (w - 32 - cols * stx + (stx - tsz)) / 2, by = wide ? sy + 18 : sy + S + 56;
    tag(ctx, T.book, wide ? bx : 16, by - (wide ? 22 : 34), INK, 12.5, "left", 700);
    const dOf = new Map(ranked);
    q.book.forEach((c, k) => {
      const x = bx + (k % cols) * stx, y = by + Math.floor(k / cols) * sty, on = k === code;
      patch4(ctx, c, x, y, tsz / 4, { frame: on ? ORANGE : k === ranked[1][0] ? LEARN : "rgba(15,23,42,0.25)", lw: on ? 2.6 : k === ranked[1][0] ? 1.8 : 1 });
      if (wide) text(ctx, String(k), x - 3, y + 6, on ? ORANGE : MUTED, 11, "right", 700);
      else text(ctx, String(k), x + tsz / 2, y - 8, on ? ORANGE : MUTED, 11, "center", 700);
      text(ctx, (dOf.get(k) ?? 0).toFixed(2), x + tsz / 2, y + tsz + 10, on ? ORANGE : MUTED, 11, "center", on ? 800 : 500);
    });
    // the patch beside the entry that replaces it
    const zc = wide ? 20 : 15, zx = wide ? bx + cols * stx + 26 : 16, zy = wide ? by + 4 : by + 2 * sty + 14;
    tag(ctx, T.was, zx + 2 * zc, zy - 2, MUTED, 12, "center", 600);
    patch4(ctx, PATCHES[sel], zx, zy + 10, zc, { frame: ORANGE, lw: 2 });
    const z2x = wide ? zx : zx + 4 * zc + 18, z2y = wide ? zy + 4 * zc + 46 : zy;
    tag(ctx, `${code}${T.nth}`, z2x + 2 * zc, z2y - 2, ORANGE, 12, "center", 700);
    patch4(ctx, q.book[code], z2x, z2y + 10, zc, { frame: ORANGE, lw: 2 });
    const members = q.ids.filter((v) => v === code).length;
    const rx = wide ? zx : z2x + 4 * zc + 18, ry = wide ? z2y + 4 * zc + 40 : zy + 12;
    tag(ctx, `${T.dist} ${ranked[0][1].toFixed(2)}`, rx, ry, ORANGE, 13, "left", 800);
    tag(ctx, `${T.next} ${ranked[1][0]}${T.nth} ${ranked[1][1].toFixed(2)}`, rx, ry + 22, LEARN, 12, "left", 600);
    tag(ctx, `${wide ? T.members : T.membersS} ${members}${T.unit}`, rx, ry + 44, MUTED, 12, "left", 600);
  });
  return <Figure canvasRef={ref} props={props} h={380} hm={650} />;
}

/* ------------------------------------------------------------------ */
/* 05 · Codebook size: what the numbers can still say                   */
/* ------------------------------------------------------------------ */

const KS = [2, 4, 8, 16, 32, 64];
const hue = (k: number) => `hsl(${(k * 137.5 + 20) % 360},62%,${k % 2 ? 48 : 60}%)`;

export function BookFig() {
  const T = genFig.book;
  const [ki, setKi] = useState(3);
  const K = KS[ki];
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, q = bookOf(K);
    const sizes = q.book.map((_, k) => q.ids.filter((v) => v === k).length), big = sizes.indexOf(Math.max(...sizes));
    const S = wide ? Math.min(260, h - 60) : Math.floor((w - 32 - 14) / 2), y0 = wide ? 38 : 34, x0 = wide ? 24 : 16, x1 = x0 + S + (wide ? 30 : 14);
    tag(ctx, T.recon, x0 + S / 2, y0 - 16, INK, 12.5, "center", 700);
    paintImg(ctx, q.recon, x0, y0, S);
    tag(ctx, T.map, x1 + S / 2, y0 - 16, INK, 12.5, "center", 700);
    const cs = S / NP;
    q.ids.forEach((id, n) => { ctx.fillStyle = id === big ? "#e7e9ee" : hue(id); ctx.fillRect(x1 + (n % NP) * cs, y0 + Math.floor(n / NP) * cs, cs + 0.4, cs + 0.4); });
    box(ctx, x1, y0, S, S, "rgba(15,23,42,0.2)", 1);
    const tp = [(TRACK % NP) * cs, Math.floor(TRACK / NP) * cs];
    box(ctx, x0 + tp[0], y0 + tp[1], cs, cs, ORANGE, 2.2);
    box(ctx, x1 + tp[0], y0 + tp[1], cs, cs, ORANGE, 2.2);
    const d = codeDistances(PATCHES[TRACK], q.book)[0];
    const rows: [string, string, string][] = [
      [T.lost, `${(q.lost * 100).toFixed(1)}%`, q.lost > 0.1 ? BAD : INK],
      [T.big, `${sizes[big]}${T.unit}`, MUTED],
      [T.track, `${q.ids[TRACK]}${T.nth} · ${T.dist} ${d[1].toFixed(2)}`, ORANGE],
    ];
    if (wide) {
      const rx = x1 + S + 34;
      rows.forEach(([a, b, c], i) => { tag(ctx, a, rx, y0 + 8 + i * 64, MUTED, 12.5, "left", 600); tag(ctx, b, rx, y0 + 34 + i * 64, c, i ? 15 : 24, "left", 800); });
    } else {
      rows.forEach(([a, b, c], i) => { tag(ctx, a, 16, y0 + S + 30 + i * 24, MUTED, 12.5, "left", 600); tag(ctx, b, w - 16, y0 + S + 30 + i * 24, c, 14, "right", 800); });
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={300}>
      <Range name={T.slider} shown={`${K}`} min={0} max={KS.length - 1} value={ki} set={setKi} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Writing the picture one number at a time                        */
/* ------------------------------------------------------------------ */

const ALL = NP * NP;
const WRITTEN = new Map<number, Img>();
const writtenUpTo = (n: number): Img => {
  let r = WRITTEN.get(n);
  if (!r) { const q = bookOf(16); r = fromPatches(PATCHES.map((_, i) => (i < n ? q.book[q.ids[i]] : new Array<number>(16).fill(1.05)))); WRITTEN.set(n, r); }
  return r;
};

export function WriteFig() {
  const T = genFig.write;
  // open one row below the followed patch: the slot whose upper neighbour is the followed patch, already written
  const [n, setN] = useState(TRACK + NP);
  const play = useRef({ on: false, t0: -1, n0: 0 });
  const [playing, setPlaying] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, q = bookOf(16), pl = play.current;
    let cur = n;
    if (pl.on) {
      if (pl.t0 < 0) pl.t0 = t;
      cur = F.reduce ? ALL : Math.min(ALL, Math.floor(pl.n0 + (t - pl.t0) * 48));
      if (cur !== n) setN(cur);
      if (cur >= ALL) { pl.on = false; setPlaying(false); }
    }
    const S = wide ? Math.min(310, h - 60) : w - 32, sx = wide ? 24 : 16, sy = wide ? 34 : 30, cs = S / NP;
    tag(ctx, T.pic, sx, sy - 16, MUTED, 12, "left", 600);
    paintImg(ctx, writtenUpTo(cur), sx, sy, S, S, true);
    // slots not written yet are paper white
    ctx.save(); ctx.fillStyle = "#fbfbfd";
    for (let i = cur; i < ALL; i++) ctx.fillRect(sx + (i % NP) * cs, sy + Math.floor(i / NP) * cs, cs + 0.5, cs + 0.5);
    ctx.restore();
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.07)"; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 1; i < NP; i++) { ctx.moveTo(sx + i * cs, sy); ctx.lineTo(sx + i * cs, sy + S); ctx.moveTo(sx, sy + i * cs); ctx.lineTo(sx + S, sy + i * cs); }
    ctx.stroke(); ctx.restore();
    // the context already written is everything before the head; up and left neighbours are marked
    if (cur < ALL) {
      const r = Math.floor(cur / NP), c = cur % NP;
      if (r > 0) box(ctx, sx + c * cs + 1, sy + (r - 1) * cs + 1, cs - 2, cs - 2, LEARN, 2);
      if (c > 0) box(ctx, sx + (c - 1) * cs + 1, sy + r * cs + 1, cs - 2, cs - 2, LEARN, 2);
      box(ctx, sx + c * cs, sy + r * cs, cs, cs, ORANGE, 2.6);
    }
    // the sequence: prompt tokens, the last image tokens, then the slot being written
    const qx = wide ? sx + S + 40 : 16, qy = wide ? sy + 14 : sy + S + 40, qw = w - qx - 16;
    tag(ctx, T.seq, qx, qy - 4, INK, 12.5, "left", 700);
    let x = qx;
    const cy = qy + 30, chH = 28;
    T.prompt.forEach((wd) => { const cw = wide ? Math.max(40, wd.length * 14 + 18) : Math.max(32, wd.length * 12 + 12); chip(ctx, x + cw / 2, cy, cw, chH, wd, { size: wide ? 12.5 : 11.5, color: INK, fill: "#f3f4f6" }); x += cw + 6; });
    const stp = wide ? 32 : 30, room = Math.max(2, Math.floor((qw - (x - qx) - 54) / stp)), from = Math.max(0, cur - room);
    if (from > 0) { text(ctx, "…", x + 6, cy, MUTED, 13, "center", 700); x += 16; }
    for (let i = from; i < cur; i++) { chip(ctx, x + 13, cy, 26, chH, String(q.ids[i]), { size: 11.5, color: i === TRACK ? ORANGE : INK, stroke: i === TRACK ? ORANGE : undefined }); x += stp; }
    if (cur < ALL) chip(ctx, x + 16, cy, 32, chH, "?", { size: 13, color: ORANGE, stroke: ORANGE, lw: 2 });
    // what the next slot sees and what the answer is during training
    const ry = cy + 46;
    if (cur < ALL) {
      const r = Math.floor(cur / NP), c = cur % NP;
      tag(ctx, `${cur + 1}${T.slot}`, qx, ry, ORANGE, 13, "left", 800);
      tag(ctx, `${T.reads} ${T.prompt.length} + ${cur}${T.unit}`, qx, ry + 24, INK, 12.5, "left", 600);
      tag(ctx, `${T.up} ${r > 0 ? `${q.ids[cur - NP]}${T.nth}` : "−"} · ${T.left} ${c > 0 ? `${q.ids[cur - 1]}${T.nth}` : "−"}`, qx, ry + 48, LEARN, 12.5, "left", 700);
      const zc = wide ? 15 : 12;
      tag(ctx, `${T.answer} ${q.ids[cur]}${T.nth}`, qx, ry + 78, MUTED, 12.5, "left", 600);
      patch4(ctx, q.book[q.ids[cur]], qx + (wide ? 120 : 110), ry + 66, zc, { frame: ORANGE, lw: 1.6 });
    } else tag(ctx, T.done, qx, ry, GOOD, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={620}>
      <Range name={T.slider} shown={`${n} / ${ALL}`} min={0} max={ALL} value={n} set={(v) => { play.current.on = false; setPlaying(false); setN(v); }} />
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => {
          if (playing) { play.current.on = false; setPlaying(false); return; }
          play.current = { on: true, t0: -1, n0: 0 };
          setN(0);
          setPlaying(true);
        }}>{playing ? T.pause : T.play}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · Four frames, a rising wisp of steam: compress apart or together */
/* ------------------------------------------------------------------ */

const MS = [4, 8, 12, 16, 24, 32];
let TOY: { apart: number[]; joint: number[] } | null = null;
const toy = () => {
  if (!TOY) { const s = spaceTimeToy(); TOY = { apart: Array.from({ length: 8 }, (_, k) => s.apart(k + 1)), joint: Array.from({ length: 32 }, (_, m) => s.joint(m + 1)) }; }
  return TOY;
};
const FRAMES4 = [0, 1, 2, 3].map(steamFrame);
/** Patch positions whose numbers differ between the four frames. */
const MOVING = (() => {
  const ps = FRAMES4.map(patchesOf);
  return ps[0].map((_, n) => n).filter((n) => ps.some((p) => p[n].some((v, i) => Math.abs(v - ps[0][n][i]) > 1e-9)));
})();

export function TailFig() {
  const T = genFig.tail;
  const [mi, setMi] = useState(3);
  const M = MS[mi];
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, d = toy(), now = F.reduce ? 0 : Math.floor(t / 0.45) % 4;
    // the clip: four frames, the patches that change outlined
    const S = wide ? 110 : Math.floor((w - 32 - 3 * 8) / 4), gap = wide ? 10 : 8, fx = wide ? 24 : 16, fy = wide ? 44 : 38;
    tag(ctx, T.clip, fx, fy - 18, MUTED, 12, "left", 600);
    FRAMES4.forEach((img, f) => {
      const x = fx + (wide ? (f % 2) * (S + gap) : f * (S + gap)), y = fy + (wide ? Math.floor(f / 2) * (S + gap + 16) : 0), cs = S / NP;
      paintImg(ctx, img, x, y, S);
      MOVING.forEach((n) => box(ctx, x + (n % NP) * cs, y + Math.floor(n / NP) * cs, cs, cs, rgba(BAD, 0.55), 1));
      if (f === now) box(ctx, x - 2, y - 2, S + 4, S + 4, ORANGE, 2);
      text(ctx, `${f + 1}`, x + S / 2, y + S + 9, f === now ? ORANGE : MUTED, 11, "center", 700);
    });
    tag(ctx, `${T.moving} ${MOVING.length} / ${ALL}`, fx, wide ? fy + 2 * (S + gap + 16) + 4 : fy + S + 28, BAD, 12, "left", 600);
    // loss against the numbers kept for the whole clip
    const cx0 = wide ? fx + 2 * S + gap + 70 : 52, cx1 = w - 24, cy0 = wide ? 44 : fy + S + 70, cy1 = h - 50, top = 0.3;
    const X = (m: number) => cx0 + (Math.log2(m / 4) / 3) * (cx1 - cx0), Y = (v: number) => cy1 - (Math.min(v, top) / top) * (cy1 - cy0);
    [0, 0.1, 0.2, 0.3].forEach((v) => { seg(ctx, cx0, Y(v), cx1, Y(v), "rgba(15,23,42,0.07)", 1); text(ctx, `${Math.round(v * 100)}%`, cx0 - 8, Y(v), MUTED, 11, "right", 500); });
    [4, 8, 16, 32].forEach((m) => text(ctx, String(m), X(m), cy1 + 14, m === M ? INK : MUTED, 11.5, "center", m === M ? 800 : 500));
    tag(ctx, T.axis, (cx0 + cx1) / 2, cy1 + 32, MUTED, 12, "center", 600);
    seg(ctx, X(M), cy0, X(M), cy1, "rgba(194,115,0,0.45)", 1.5, [4, 4]);
    const line = (pts: [number, number][], col: string) => {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
      pts.forEach(([m, v], i) => (i ? ctx.lineTo(X(m), Y(v)) : ctx.moveTo(X(m), Y(v)))); ctx.stroke(); ctx.restore();
    };
    line(d.apart.map((v, k): [number, number] => [4 * (k + 1), v]), MUTED);
    line(d.joint.slice(3).map((v, m): [number, number] => [m + 4, v]), LEARN);
    const va = d.apart[M / 4 - 1], vj = d.joint[M - 1];
    disc(ctx, X(M), Y(va), 5.5, MUTED, "#ffffff", 1.5);
    disc(ctx, X(M), Y(vj), 5.5, LEARN, "#ffffff", 1.5);
    // the two values at this budget, as a legend in the empty top-right corner
    tag(ctx, `${T.apart} ${(va * 100).toFixed(1)}%`, cx1, cy0 + 6, INK, 13, "right", 800);
    tag(ctx, `${T.joint} ${(vj * 100).toFixed(1)}%`, cx1, cy0 + 30, LEARN, 13, "right", 800);
    tag(ctx, T.yaxis, cx0 - 40, cy0 - 20, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={480}>
      <Range name={T.slider} shown={`${M}`} min={0} max={MS.length - 1} value={mi} set={setMi} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · A video as a block of space-time patches                        */
/* ------------------------------------------------------------------ */

export function CubeFig() {
  const T = genFig.cube;
  const [sec, setSec] = useState(5);
  const [comp, setComp] = useState<0 | 1>(1);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, ft = comp ? 4 : 1, r = videoTokens(1280, 720, sec, 8, ft), el = F.reduce ? 9 : stamp(`${comp}`, t), g = clamp(el / 0.5, 0, 1);
    // the block: front face 16 : 9, depth grows with the length
    const fw = wide ? 250 : 190, fh = (fw * 9) / 16, dMax = wide ? 230 : 150, depth = (wide ? 40 : 30) + (dMax - (wide ? 40 : 30)) * (sec / 20), dx = 0.72, dy = -0.5;
    const fx = wide ? 40 : 24, fy = 42 + dMax * -dy;
    const Pt = (x: number, y: number, z: number): [number, number] => [fx + x + z * dx, fy + y + z * dy];
    const poly = (pts: [number, number][], fill: string, stroke = "rgba(15,23,42,0.35)") => {
      ctx.save(); ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    };
    poly([Pt(0, 0, 0), Pt(fw, 0, 0), Pt(fw, 0, depth), Pt(0, 0, depth)], "#eef0f4");
    poly([Pt(fw, 0, 0), Pt(fw, fh, 0), Pt(fw, fh, depth), Pt(fw, 0, depth)], "#e2e5eb");
    // slices along time: one per latent frame, drawn while they are far enough apart
    const slices = r.grid[2], dz = depth / slices;
    ctx.save(); ctx.strokeStyle = `rgba(194,115,0,${(0.25 + 0.3 * g) * Math.min(1, dz / 2.4)})`; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 1; i < slices; i++) {
      const a = Pt(0, 0, i * dz), b = Pt(fw, 0, i * dz), c = Pt(fw, fh, i * dz);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
    }
    ctx.stroke(); ctx.restore();
    // the front face: the first frame, letterboxed, with the token grid
    ctx.save(); ctx.fillStyle = "#f1ece8"; ctx.fillRect(fx, fy, fw, fh); ctx.restore();
    paintImg(ctx, PICTURE, fx + (fw - fh) / 2, fy, fh);
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.16)"; ctx.lineWidth = 0.6; ctx.beginPath();
    const gx = fw / r.grid[0];
    for (let i = 1; i < r.grid[0]; i += 2) { ctx.moveTo(fx + i * gx, fy); ctx.lineTo(fx + i * gx, fy + fh); }
    for (let j = 1; j < r.grid[1]; j += 2) { ctx.moveTo(fx, fy + j * gx); ctx.lineTo(fx + fw, fy + j * gx); }
    ctx.stroke(); ctx.restore();
    box(ctx, fx, fy, fw, fh, "rgba(15,23,42,0.4)", 1);
    tag(ctx, `${T.frames} ${r.frames}${T.sheet}`, Pt(fw / 2, 0, depth)[0], Pt(fw / 2, 0, depth)[1] - 14, MUTED, 12, "center", 700);
    tag(ctx, T.time, Pt(fw, fh, depth / 2)[0] + 10, Pt(fw, fh, depth / 2)[1] + 10, MUTED, 12, "left", 600);
    // one token, close up: 16 × 16 pixels by ft frames
    const ix = wide ? w * 0.53 : 24, iy = wide ? 64 : fy + fh + 44, s = wide ? 64 : 52, idp = (wide ? 22 : 18) * ft;
    const Q = (x: number, y: number, z: number): [number, number] => [ix + x + z * dx, iy + y + z * dy + idp * -dy];
    const qp = (pts: [number, number][], fill: string) => { ctx.save(); ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = ORANGE; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); };
    qp([Q(0, 0, 0), Q(s, 0, 0), Q(s, 0, idp), Q(0, 0, idp)], "rgba(194,115,0,0.18)");
    qp([Q(s, 0, 0), Q(s, s, 0), Q(s, s, idp), Q(s, 0, idp)], "rgba(194,115,0,0.28)");
    for (let i = 1; i < ft; i++) { const a = Q(0, 0, (i * idp) / ft), b = Q(s, 0, (i * idp) / ft), c = Q(s, s, (i * idp) / ft); seg(ctx, a[0], a[1], b[0], b[1], ORANGE, 1); seg(ctx, b[0], b[1], c[0], c[1], ORANGE, 1); }
    qp([Q(0, 0, 0), Q(s, 0, 0), Q(s, s, 0), Q(0, s, 0)], "rgba(194,115,0,0.12)");
    tag(ctx, T.token, ix, iy - 14, ORANGE, 12.5, "left", 800);
    tag(ctx, `16 × 16 ${T.px} × ${ft}${T.sheet}`, ix, Q(0, s, 0)[1] + 18, ORANGE, 12.5, "left", 700);
    // readouts
    const vsImg = r.tokens / 4096, rows: [string, string, string][] = [
      [T.numbers, koBig(r.numbers, T.u), MUTED],
      [T.tokens, nf(r.tokens), INK],
      [T.vsImage, `× ${vsImg.toFixed(1)}`, INK],
      [T.cost, `× ${nf(vsImg * vsImg)}`, BAD],
    ];
    const rx = wide ? w * 0.76 : 150, ry = wide ? 54 : iy + 2;
    rows.forEach(([a, b, c], i) => {
      if (wide) { tag(ctx, a, rx, ry + i * 62, MUTED, 12.5, "left", 600); tag(ctx, b, rx, ry + 24 + i * 62, c, 20, "left", 800); }
      else { tag(ctx, a, rx, ry + i * 26, MUTED, 12, "left", 600); tag(ctx, b, w - 16, ry + i * 26, c, 14, "right", 800); }
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={420}>
      <Range name={T.length} shown={`${sec}${T.sec}`} min={1} max={20} value={sec} set={setSec} />
      <Seg name={T.pack} value={comp} pick={setComp} opts={[{ v: 1, label: T.on }, { v: 0, label: T.off }]} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · Eight frames, walked apart or together                          */
/* ------------------------------------------------------------------ */

const FR = 8, WALK = 40;
const CB: Bounds = [-2.6, 2.6, -2.5, 2.5];
const STEADY = new Map<boolean, number>();
const meanSteady = (joint: boolean) => {
  let v = STEADY.get(joint);
  if (v === undefined) { let s = 0; for (let seed = 1; seed <= 300; seed++) s += sampleClip(joint, FR, seed, WALK).steady; v = s / 300; STEADY.set(joint, v); }
  return v;
};
const HIST = new Map<string, ClipStep[]>();
const histOf = (joint: boolean, seed: number) => { const k = `${joint}${seed}`; let r = HIST.get(k); if (!r) { r = clipHistory(joint, FR, seed, WALK); HIST.set(k, r); } return r; };

export function ClipWalkFig() {
  const T = genFig.clipWalk;
  const [joint, setJoint] = useState(false);
  const [seed, setSeed] = useState(1);
  const [step, setStep] = useState(WALK);
  const play = useRef({ on: false, t0: -1 });
  const run = () => { play.current = { on: true, t0: -1 }; setStep(0); };
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, hist = histOf(joint, seed), pl = play.current;
    let cur = step;
    if (pl.on) {
      if (pl.t0 < 0) pl.t0 = t;
      cur = F.reduce ? WALK : Math.min(WALK, Math.floor((t - pl.t0) * 17));
      if (cur !== step) setStep(cur);
      if (cur >= WALK) pl.on = false;
    }
    const now = hist[cur], { look, steady } = looksOf(now.pts);
    const P = wide ? plane(14, 14, w * 0.55 - 14, h - 28, CB) : plane(10, 10, w - 20, h - 240, CB);
    ctx.save(); clipTo(ctx, P);
    blobs(ctx, P, CL);
    for (let f = 0; f < FR; f++) {
      ctx.save(); ctx.strokeStyle = rgba(CL[look[f]], 0.45); ctx.lineWidth = 1.3; ctx.beginPath();
      for (let i = 0; i <= cur; i++) { const p = hist[i].pts[f]; if (i) ctx.lineTo(P.X(p[0]), P.Y(p[1])); else ctx.moveTo(P.X(p[0]), P.Y(p[1])); }
      ctx.stroke(); ctx.restore();
    }
    now.pts.forEach((p: P2, f) => {
      disc(ctx, P.X(p[0]), P.Y(p[1]), 9, CL[look[f]], f === 0 ? INK : "#ffffff", f === 0 ? 2.4 : 1.4);
      text(ctx, String(f + 1), P.X(p[0]), P.Y(p[1]) + 0.5, "#ffffff", 11, "center", 800);
    });
    ctx.restore();
    LETTERS.forEach((l, k) => blobLabel(ctx, P, k, l, CL[k], 14));
    // the clip as a film strip: each frame takes the colour of the look it is nearest to
    const sx = wide ? w * 0.55 + 24 : 16, sy = wide ? 62 : h - 214, tw = wide ? Math.min(42, (w - sx - 24 - 7 * 6) / 8) : (w - 32 - 7 * 6) / 8;
    tag(ctx, T.strip, sx, sy - 20, INK, 12.5, "left", 700);
    look.forEach((k, f) => {
      const x = sx + f * (tw + 6);
      ctx.save(); ctx.fillStyle = CL[k]; ctx.globalAlpha = 0.9; ctx.fillRect(x, sy, tw, tw); ctx.restore();
      text(ctx, LETTERS[k], x + tw / 2, sy + tw / 2, "#ffffff", 13, "center", 800);
      text(ctx, String(f + 1), x + tw / 2, sy + tw + 10, f === 0 ? INK : MUTED, 11, "center", 700);
      if (f > 0) seg(ctx, x - 5, sy + tw + 20, x - 1, sy + tw + 20, look[f] === look[f - 1] ? GOOD : BAD, 3, undefined, "round");
    });
    const ry = sy + tw + 50;
    tag(ctx, `${T.step} ${cur} / ${WALK}`, sx, ry, MUTED, 12.5, "left", 600);
    tag(ctx, `${T.steady} ${Math.round(steady * (FR - 1))} / ${FR - 1}`, sx, ry + 24, steady > 0.99 ? GOOD : INK, 13, "left", 800);
    tag(ctx, `${T.average} ${Math.round(meanSteady(joint) * 100)}%`, sx, ry + 48, MUTED, 12.5, "left", 600);
    const by = ry + 74, bw = wide ? w - sx - 24 : w - 32;
    if (joint) {
      tag(ctx, T.pooled, sx, by, LEARN, 12.5, "left", 700);
      stackBar(ctx, sx, by + 12, bw, 22, now.pooled, CL, LETTERS);
    } else tag(ctx, T.own, sx, by, MUTED, 12.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={600}>
      <Seg name={T.mode} value={joint ? 1 : 0} pick={(v) => { setJoint(v === 1); run(); }} opts={[{ v: 0, label: T.apart }, { v: 1, label: T.together }]} />
      <Range name={T.step} shown={`${step}`} min={0} max={WALK} value={step} set={(v) => { play.current.on = false; setStep(v); }} flex="1 1 160px" />
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={run}>{T.play}</button>
        <button type="button" onClick={() => { setSeed((s) => (s % 300) + 1); run(); }}>{T.again}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · Pooling: the shared shares are a product of the frames' shares   */
/* ------------------------------------------------------------------ */

let OWN12: number[][] | null = null;
const own12 = () => (OWN12 ??= clipHistory(true, FR, 1, WALK)[12].own);

export function ClipPoolFig() {
  const T = genFig.clipPool;
  const [use, setUse] = useState<boolean[]>(() => new Array<boolean>(FR).fill(true));
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, own = own12(), pooled = poolShares(own, use);
    const bw = wide ? 46 : 30, gap = wide ? 16 : 10, bx0 = wide ? 40 : (w - FR * bw - (FR - 1) * gap) / 2, by0 = wide ? 50 : 40, bh = wide ? h - 120 : 190;
    tag(ctx, T.own, bx0, by0 - 24, INK, 12.5, "left", 700);
    own.forEach((o, f) => {
      const x = bx0 + f * (bw + gap), on = use[f];
      let y = by0 + bh;
      o.forEach((s, k) => {
        const hh = s * bh;
        ctx.save(); ctx.globalAlpha = on ? 0.92 : 0.16; ctx.fillStyle = CL[k]; ctx.fillRect(x, y - hh, bw, Math.max(0, hh - 1)); ctx.restore();
        if (on && hh > 17) text(ctx, `${Math.round(s * 100)}`, x + bw / 2, y - hh / 2, "#ffffff", wide ? 11.5 : 11, "center", 700);
        y -= hh;
      });
      box(ctx, x, by0, bw, bh, f === 0 ? INK : "rgba(15,23,42,0.2)", f === 0 ? 2 : 1);
      text(ctx, String(f + 1), x + bw / 2, by0 + bh + 14, on ? INK : MUTED, 12, "center", 800);
      if (!on) tag(ctx, T.out, x + bw / 2, by0 + bh / 2, MUTED, 11.5, "center", 700);
      F.add({ id: `f${f}`, x: x + bw / 2, y: by0 + bh / 2, w: bw + gap, hh: bh + 30, tap: () => setUse((u) => u.map((v, i) => (i === f ? !v : v))) });
    });
    if (F.fresh) { grip(ctx, bx0 + 5 * (bw + gap) + bw / 2, by0 + bh / 2, ORANGE, t, !F.reduce); tag(ctx, T.hint, bx0 + 5 * (bw + gap) + bw / 2, by0 - 8, ORANGE, 12, "center", 600); }
    // the product of the frames that are in, renormalised
    const best = pooled.indexOf(Math.max(...pooled));
    if (wide) {
      const px = bx0 + FR * (bw + gap) + 60, pw = 70;
      text(ctx, "=", px - 30, by0 + bh / 2, INK, 22, "center", 700);
      tag(ctx, T.pooled, px, by0 - 24, LEARN, 12.5, "left", 700);
      let y = by0 + bh;
      const labels: [number, number][] = [];
      pooled.forEach((s, k) => {
        const hh = s * bh;
        ctx.save(); ctx.fillStyle = CL[k]; ctx.fillRect(px, y - hh, pw, Math.max(0, hh - 1)); ctx.restore();
        if (s > 0.025) labels.push([k, y - hh / 2]);
        y -= hh;
      });
      // labels from the top down, pushed apart so small shares do not overlap
      let last = -1e9;
      labels.reverse().forEach(([k, ly]) => {
        const yy = Math.max(ly, last + 16);
        tag(ctx, `${LETTERS[k]} ${Math.round(pooled[k] * 100)}%`, px + pw + 10, yy, CL[k], k === best ? 14 : 12.5, "left", 800);
        last = yy;
      });
      box(ctx, px, by0, pw, bh, LEARN, 2);
      tag(ctx, `${T.used}`, px, by0 + bh + 16, MUTED, 12, "left", 600);
    } else {
      const py = by0 + bh + 52;
      tag(ctx, T.pooled, 16, py - 14, LEARN, 12.5, "left", 700);
      stackBar(ctx, 16, py, w - 32, 24, pooled, CL, LETTERS);
      tag(ctx, T.used, 16, py + 48, MUTED, 12, "left", 600);
    }
    tag(ctx, `${T.lead} ${LETTERS[best]} ${Math.round(pooled[best] * 100)}%`, wide ? w - 24 : w - 16, wide ? h - 22 : h - 20, CL[best], 13.5, "right", 800);
  });
  const changed = use.some((v) => !v);
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={400}>
      {changed ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => setUse(new Array<boolean>(FR).fill(true))}>{T.reset}</button></div> : null}
    </Figure>
  );
}
