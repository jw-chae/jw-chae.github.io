"use client";

/** Generative 01 and 02 as essay figures: shrinking the 국밥 photo, one patch through an encoder, its latent numbers, the budget, then tokens and their cost. */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, grip, lerp, seg, tag, text, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { genFig } from "./gen-essay-copy";
import {
  AVG, BAD, GOOD, LEARN, ORANGE, Range, Seg, box, hArrow, koBig, nf, paintImg, patch4, signedCss, tile4, useStamp,
} from "./gen-figkit";
import {
  DIRS, IMG, PATCHES, PICTURE, TRACK, TRACK_COL, TRACK_ROW, cellError, decodeLearned, decodeShrink, encodeLearned, encodeShrink,
  imageTokens, learnedRecon, lost, pool, shrinkRecon, type Img,
} from "./gen-math";

const TP = PATCHES[TRACK];
const PY = TRACK_ROW * 4, PX = TRACK_COL * 4;       // top-left pixel of the followed patch
const cut = (img: Img) => Array.from({ length: 16 }, (_, i) => img[PY + Math.floor(i / 4)][PX + (i % 4)]);
const SUB = ["₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈"];

/* ------------------------------------------------------------------ */
/* 01 · Plain shrinking: slide f, watch the count fall and the edge go */
/* ------------------------------------------------------------------ */

const FS = [1, 2, 4, 8, 16];
const POOLS = new Map<number, ReturnType<typeof pool>>();
const poolOf = (f: number) => { let p = POOLS.get(f); if (!p) { p = pool(f); POOLS.set(f, p); } return p; };

export function PoolFig() {
  const T = genFig.pool;
  const [fi, setFi] = useState(0);
  const f = FS[fi];
  const { ref, props } = useFig((ctx, w) => {
    const P = poolOf(f), n = IMG / f, wide = w >= 620;
    const S = wide ? Math.min(250, (w - 48 - 2 * 96) / 3) : Math.floor((w - 32 - 20) / 3);
    const gap = wide ? (w - 48 - 3 * S) / 2 : 10, x0 = wide ? 24 : (w - 3 * S - 2 * gap) / 2, y0 = wide ? 44 : 36;
    const xs = [x0, x0 + S + gap, x0 + 2 * (S + gap)], px = S / IMG;
    const titles = [T.orig, `${T.small} ${n} × ${n}`, T.back];
    titles.forEach((s, i) => tag(ctx, s, xs[i] + S / 2, y0 - 16, i === 1 ? INK : MUTED, wide ? 13 : 12, "center", 700));
    // original, the small grid at the same pixel scale, and the block-painted reconstruction
    paintImg(ctx, PICTURE, xs[0], y0, S);
    const ls = n * px, lx = xs[1] + (S - ls) / 2, ly = y0 + (S - ls) / 2;
    paintImg(ctx, P.grid, lx, ly, ls);
    paintImg(ctx, P.recon, xs[2], y0, S);
    // the followed patch, and the latent cells that hold it
    box(ctx, xs[0] + PX * px, y0 + PY * px, 4 * px, 4 * px, ORANGE, 2);
    box(ctx, xs[2] + PX * px, y0 + PY * px, 4 * px, 4 * px, ORANGE, 2);
    const c0 = Math.floor(PX / f), c1 = Math.floor((PX + 3) / f), r0 = Math.floor(PY / f), r1 = Math.floor((PY + 3) / f);
    box(ctx, lx + c0 * px - 1, ly + r0 * px - 1, (c1 - c0 + 1) * px + 2, (r1 - r0 + 1) * px + 2, ORANGE, 2);
    if (wide) {
      hArrow(ctx, xs[0] + S + 12, xs[1] - 12, y0 + S / 2, T.down);
      hArrow(ctx, xs[1] + S + 12, xs[2] - 12, y0 + S / 2, T.up);
    }
    // the followed patch up close, before and after
    const cell = wide ? Math.min(26, Math.floor(S / 4)) : 30, zy = y0 + S + (wide ? 30 : 28);
    const zx0 = wide ? xs[0] + (S - 4 * cell) / 2 : 16, zx2 = wide ? xs[2] + (S - 4 * cell) / 2 : w - 16 - 4 * cell;
    tag(ctx, T.patch, zx0 + 2 * cell, zy - 12, ORANGE, 12, "center", 700);
    tag(ctx, T.patch, zx2 + 2 * cell, zy - 12, ORANGE, 12, "center", 700);
    patch4(ctx, TP, zx0, zy, cell, { numbers: true, frame: ORANGE, lw: 1.5 });
    const back = cut(P.recon);
    patch4(ctx, back, zx2, zy, cell, { numbers: true, frame: ORANGE, lw: 1.5, bad: (i) => Math.abs(back[i] - TP[i]) > 0.1 });
    if (!wide) hArrow(ctx, zx0 + 4 * cell + 10, zx2 - 10, zy + 2 * cell, "");
    // readouts
    const lostV = lost(P.recon);
    if (wide) {
      const cx = xs[1] + S / 2;
      tag(ctx, T.count, cx, zy, MUTED, 12, "center");
      tag(ctx, `${nf(n * n)}${T.unit}`, cx, zy + 26, INK, 22, "center", 800);
      tag(ctx, `${T.big} ${nf((1024 * 1024 * 3) / (f * f))}${T.unit}`, cx, zy + 54, MUTED, 12, "center");
      tag(ctx, `${T.lost} ${(lostV * 100).toFixed(1)}%`, cx, zy + 84, lostV > 0.005 ? BAD : MUTED, 15, "center", 800);
    } else {
      const ry = zy + 4 * cell + 26;
      tag(ctx, `${T.count} ${nf(n * n)}${T.unit}`, 16, ry, INK, 14, "left", 800);
      tag(ctx, `${T.lost} ${(lostV * 100).toFixed(1)}%`, w - 16, ry, lostV > 0.005 ? BAD : MUTED, 14, "right", 800);
      tag(ctx, `${T.big} ${nf((1024 * 1024 * 3) / (f * f))}${T.unit}`, 16, ry + 24, MUTED, 12, "left");
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={370}>
      <Range name={T.slider} shown={`${f}`} min={0} max={FS.length - 1} value={fi} set={setFi} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · One patch, eight numbers: averaging or learned weights          */
/* ------------------------------------------------------------------ */

/** The 16 weights behind each of the eight numbers plain averaging keeps: 0.5 on two neighbours. */
const AVG_W: number[][] = Array.from({ length: 8 }, (_, n) => Array.from({ length: 16 }, (__, i) => (Math.floor(i / 4) === Math.floor(n / 2) && Math.floor((i % 4) / 2) === n % 2 ? 0.5 : 0)));
const Z_AVG = encodeShrink(TP, 8), Z_LRN = encodeLearned(TP, 8);
const R_AVG = decodeShrink(Z_AVG), R_LRN = decodeLearned(Z_LRN);

export function PatchFig() {
  const T = genFig.patch;
  const [mode, setMode] = useState<0 | 1>(0);
  const m = useRef(0), last = useRef(-1);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const dt = last.current < 0 ? 0 : Math.min(0.05, t - last.current);
    last.current = t;
    m.current = F.reduce ? mode : clamp(m.current + (mode ? 1 : -1) * dt * 2.6, 0, 1);
    const k = m.current, wide = w >= 620, col = k > 0.5 ? LEARN : AVG;
    const rec = R_AVG.map((v, i) => lerp(v, R_LRN[i], k)), err = cellError(rec, TP);
    const zs = k > 0.5 ? Z_LRN : Z_AVG;
    const cell = wide ? 34 : 28, ps = 4 * cell, tc = 9, ts = 4 * tc;
    const inX = wide ? 24 : 16, inY = wide ? 64 : 40;
    const outX = wide ? w - 24 - 196 - ps : w - 16 - ps, outY = inY;
    const gx = wide ? inX + ps + 66 : (w - 4 * 80) / 2 + 22, gy = wide ? inY + 4 : inY + ps + 54, cw = wide ? Math.max(ts + 14, (outX - 60 - gx) / 4) : 80, rh = wide ? 72 : 74;
    tag(ctx, T.input, inX + ps / 2, inY - 18, MUTED, 12.5, "center", 700);
    tag(ctx, T.output, outX + ps / 2, outY - 18, MUTED, 12.5, "center", 700);
    tag(ctx, T.weights, wide ? gx + (4 * cw) / 2 - (cw - ts) / 2 : w / 2, gy - 22, MUTED, 12.5, "center", 700);
    patch4(ctx, TP, inX, inY, cell, { numbers: true, frame: ORANGE, lw: 2 });
    // eight tiles: the weights of each kept number and the number it gives, cross-fading between the two encoders
    for (let n = 0; n < 8; n++) {
      const x = gx + (n % 4) * cw, y = gy + Math.floor(n / 4) * rh;
      tile4(ctx, AVG_W[n], x, y, tc, 0.6, 1 - k);
      if (k > 0.01) tile4(ctx, DIRS[n], x, y, tc, 0.6, k);
      tag(ctx, `z${SUB[n]} ${zs[n].toFixed(2).replace("-", "−")}`, x + ts / 2, y + ts + 13, col, 12, "center", 700);
    }
    if (wide) {
      hArrow(ctx, inX + ps + 10, gx - 14, inY + ps / 2, T.enc);
      hArrow(ctx, gx + 4 * cw - (cw - ts) + 8, outX - 12, inY + ps / 2, T.dec);
    }
    patch4(ctx, rec, outX, outY, cell, { numbers: true, frame: col, lw: 2, bad: (i) => Math.abs(rec[i] - TP[i]) > 0.1 });
    // readouts
    const rx = wide ? outX + ps + 26 : 16, ry = wide ? inY + 6 : gy + 2 * rh + 16;
    tag(ctx, T.err, rx, ry, MUTED, 12.5, "left", 600);
    tag(ctx, err.toFixed(2), wide ? rx : w - 16, wide ? ry + 30 : ry, col, wide ? 28 : 22, wide ? "left" : "right", 800);
    tag(ctx, T.badNote, rx, wide ? ry + 64 : ry + 26, BAD, 12, "left", 600);
    tag(ctx, k > 0.5 ? T.meanNote : T.avgNote, rx, wide ? ry + 88 : ry + 48, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={236} hm={480}>
      <Seg name={T.mode} value={mode} pick={setMode} opts={[{ v: 0, label: T.modes[0] }, { v: 1, label: T.modes[1] }]} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · Drag a latent number: the whole patch moves in a pattern        */
/* ------------------------------------------------------------------ */

const ZMAX = 3;

export function CodeFig() {
  const T = genFig.code;
  const z = useRef<number[]>([...Z_LRN]);
  const sel = useRef(0);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, zz = z.current, rec = decodeLearned(zz);
    // the eight numbers as bars on a track from −3 to 3
    const bw = wide ? 38 : 30, step = wide ? 54 : (w - 32) / 8, bx0 = wide ? 30 : 16 + (step - bw) / 2;
    const top = wide ? 52 : 44, bot = wide ? h - 54 : 236, mid = (top + bot) / 2, k = (bot - top) / 2 / ZMAX;
    tag(ctx, T.bars, wide ? bx0 : 16, top - 26, MUTED, 12.5, "left", 700);
    seg(ctx, bx0 - 6, mid, bx0 + 7 * step + bw + 6, mid, "rgba(15,23,42,0.35)", 1);
    zz.forEach((v, j) => {
      const x = bx0 + j * step, y = mid - v * k, on = j === sel.current;
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x, top, bw, bot - top);
      ctx.fillStyle = signedCss(v, 1.6); ctx.fillRect(x, Math.min(mid, y), bw, Math.abs(y - mid));
      if (on) box(ctx, x - 2, top - 2, bw + 4, bot - top + 4, ORANGE, 1.6);
      seg(ctx, x - 3, y, x + bw + 3, y, INK, 2);
      tag(ctx, v.toFixed(2).replace("-", "−"), x + bw / 2, v >= 0 ? y - (j === 0 ? 24 : 12) : y + (j === 0 ? 26 : 13), INK, 11.5, "center", 700);
      tag(ctx, `z${SUB[j]}`, x + bw / 2, bot + 14, on ? ORANGE : MUTED, 12.5, "center", 700);
      if (j === 0) grip(ctx, x + bw / 2, y, ORANGE, t, F.fresh && !F.reduce);
      F.add({ id: `z${j}`, x: x + bw / 2, y: (top + bot) / 2, w: bw + 10, hh: bot - top + 20, move: (_px, py) => {
        zz[j] = Math.round(clamp((mid - py) / k, -ZMAX, ZMAX) * 100) / 100;
        sel.current = j;
        if (!moved) setMoved(true);
      } });
    });
    // the hint sits past the end of z₁'s bar and its value, on whichever side the bar points
    if (F.fresh) tag(ctx, T.hint, bx0 + bw + 14, zz[0] < 0 ? mid - zz[0] * k + 50 : mid - zz[0] * k - 24, ORANGE, 12, "left", 600);
    // the patch they rebuild, the dragged number's pattern, and the original for comparison
    const cell = wide ? 40 : 30, px = wide ? bx0 + 8 * step + 36 : 16, py = wide ? 64 : bot + 52;
    tag(ctx, T.rebuilt, px + 2 * cell, py - 18, INK, 12.5, "center", 700);
    patch4(ctx, rec, px, py, cell, { numbers: true, frame: LEARN, lw: 2 });
    const tx = px + 4 * cell + (wide ? 34 : 22), tc = wide ? 16 : 14;
    tag(ctx, `z${SUB[sel.current]}${T.pattern}`, tx, py - 18, ORANGE, 12.5, "left", 700);
    tile4(ctx, DIRS[sel.current], tx, py, tc, 0.6);
    tag(ctx, T.orig, tx, py + 4 * tc + 22, MUTED, 12, "left", 600);
    patch4(ctx, TP, tx, py + 4 * tc + 36, tc, { frame: ORANGE });
    const fy = wide ? h - 22 : h - 18;
    tag(ctx, T.rule, wide ? px : 16, fy, MUTED, wide ? 12 : 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={480}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { z.current = [...Z_LRN]; sel.current = 0; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · How few numbers: loss against the budget, both encoders         */
/* ------------------------------------------------------------------ */

const KS = [1, 2, 4, 8, 16];
const LRN_LOST = Array.from({ length: 16 }, (_, i) => lost(learnedRecon(i + 1)));
const RECS = new Map<string, Img>();
const recOf = (kind: "a" | "l", k: number): Img => {
  const key = kind + k;
  let r = RECS.get(key);
  if (!r) { r = k === 16 ? PICTURE : kind === "a" ? shrinkRecon(k) : learnedRecon(k); RECS.set(key, r); }
  return r;
};
const AVG_LOST = KS.map((k) => lost(recOf("a", k)));

export function BudgetFig() {
  const T = genFig.budget;
  const [ki, setKi] = useState(3);
  const k = KS[ki];
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620;
    // the chart: loss (share of the picture's variation) against the numbers each patch keeps, on a doubling axis
    const cx0 = wide ? 64 : 52, cx1 = wide ? w * 0.47 : w - 18, cy0 = wide ? 44 : 40, cy1 = wide ? h - 46 : 210;
    const X = (kk: number) => cx0 + (Math.log2(kk) / 4) * (cx1 - cx0), Y = (v: number) => cy1 - (v / 0.3) * (cy1 - cy0);
    [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3].forEach((v) => { seg(ctx, cx0, Y(v), cx1, Y(v), "rgba(15,23,42,0.07)", 1); text(ctx, `${Math.round(v * 100)}%`, cx0 - 8, Y(v), MUTED, 11, "right", 500); });
    KS.forEach((kk) => text(ctx, String(kk), X(kk), cy1 + 14, kk === k ? INK : MUTED, 11.5, "center", kk === k ? 800 : 500));
    tag(ctx, T.axis, (cx0 + cx1) / 2, cy1 + 32, MUTED, 12, "center", 600);
    tag(ctx, T.yaxis, cx0 - 40, cy0 - 20, MUTED, 12, "left", 600);
    seg(ctx, X(k), cy0, X(k), cy1, "rgba(194,115,0,0.45)", 1.5, [4, 4]);
    const line = (pts: [number, number][], col: string) => {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
      pts.forEach(([a, b], i) => (i ? ctx.lineTo(X(a), Y(b)) : ctx.moveTo(X(a), Y(b)))); ctx.stroke(); ctx.restore();
      pts.forEach(([a, b]) => { ctx.beginPath(); ctx.arc(X(a), Y(b), a === k ? 5.5 : 3, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); });
    };
    line(KS.map((kk, i): [number, number] => [kk, AVG_LOST[i]]), AVG);
    line(LRN_LOST.map((v, i): [number, number] => [i + 1, v]), LEARN);
    const la = AVG_LOST[ki], ll = LRN_LOST[k - 1];
    tag(ctx, `${(la * 100).toFixed(1)}%`, X(k) + 9, Y(la) - 10, AVG, 12.5, "left", 800);
    tag(ctx, `${(ll * 100).toFixed(1)}%`, X(k) + 9, Y(ll) + 12, LEARN, 12.5, "left", 800);
    // the two reconstructions at this budget
    const S = wide ? Math.min(200, (w - cx1 - 70) / 2) : Math.floor((w - 32 - 14) / 2), gy = wide ? 62 : cy1 + 70;
    const gx = wide ? cx1 + 40 : 16;
    [["a", T.avg, AVG, la], ["l", T.learned, LEARN, ll]].forEach(([kind, name, col, v], i) => {
      const x = gx + i * (S + 14);
      tag(ctx, name as string, x + S / 2, gy - 16, col as string, 12.5, "center", 700);
      paintImg(ctx, recOf(kind as "a" | "l", k), x, gy, S);
      const p = S / IMG;
      box(ctx, x + PX * p, gy + PY * p, 4 * p, 4 * p, ORANGE, 2);
      tag(ctx, `${T.lost} ${((v as number) * 100).toFixed(1)}%`, x + S / 2, gy + S + 16, col as string, 13, "center", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={480}>
      <Range name={T.slider} shown={`${k} / 16`} min={0} max={KS.length - 1} value={ki} set={setKi} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Latent positions grouped into tokens                            */
/* ------------------------------------------------------------------ */

const PS_ = [1, 2, 4];
const LAT = PATCHES.map((p) => encodeLearned(p, 8));       // 16 × 16 positions, 8 numbers each
const W_TOK = (() => {                                       // a fixed random projection to a 12-wide token vector
  let a = 99;
  const r = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648 - 0.5; };
  return Array.from({ length: 12 }, () => Array.from({ length: 128 }, r));
})();

export function TokensFig() {
  const T = genFig.tokens;
  const [pi, setPi] = useState(0);
  const p = PS_[pi];
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, el = F.reduce ? 9 : stamp(String(p), t), g = clamp(el / 0.45, 0, 1);
    const S = wide ? Math.min(300, h - 60) : Math.min(240, w - 32), sx = wide ? 24 : (w - S) / 2, sy = wide ? 36 : 30;
    paintImg(ctx, PICTURE, sx, sy, S);
    ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(sx, sy, S, S); ctx.restore();
    const nTok = 16 / p, cs = S / nTok;
    ctx.save(); ctx.strokeStyle = `rgba(15,23,42,${0.18 + 0.2 * g})`; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 1; i < nTok; i++) { ctx.moveTo(sx + i * cs, sy); ctx.lineTo(sx + i * cs, sy + S); ctx.moveTo(sx, sy + i * cs); ctx.lineTo(sx + S, sy + i * cs); }
    ctx.stroke(); ctx.restore();
    const tr = Math.floor(TRACK_ROW / p), tc = Math.floor(TRACK_COL / p);
    ctx.save(); ctx.fillStyle = "rgba(194,115,0,0.22)"; ctx.fillRect(sx + tc * cs, sy + tr * cs, cs, cs); ctx.restore();
    box(ctx, sx + tc * cs, sy + tr * cs, cs, cs, ORANGE, 2.2);
    tag(ctx, T.grid, sx, sy - 16, MUTED, 12, "left", 600);
    // the numbers this token carries: p × p positions of 8 numbers, then one projection to a vector of fixed width
    const xs: number[] = [];
    for (let j = 0; j < p; j++) for (let i = 0; i < p; i++) xs.push(...LAT[(tr * p + j) * 16 + tc * p + i]);
    const rows = p * p, nc = wide ? Math.min(20, 190 / rows) : Math.min(18, 150 / rows);
    const gx = wide ? sx + S + 50 : 16, gy = wide ? sy + 26 : sy + S + 46;
    tag(ctx, `${T.carries} ${xs.length}${T.unit}`, gx, gy - 18, ORANGE, 12.5, "left", 700);
    for (let r = 0; r < rows; r++) for (let c = 0; c < 8; c++) {
      ctx.fillStyle = signedCss(xs[r * 8 + c], 1.6); ctx.globalAlpha = g;
      ctx.fillRect(gx + c * nc, gy + r * nc, nc - 1, nc - 1);
      ctx.globalAlpha = 1;
    }
    box(ctx, gx - 1, gy - 1, 8 * nc + 1, rows * nc + 1, "rgba(15,23,42,0.3)", 1);
    const vx = gx + 8 * nc + (wide ? 92 : 70), vc = wide ? 15 : 13;
    hArrow(ctx, gx + 8 * nc + 10, vx - 10, gy + 6 * vc, T.proj);
    const vecv = W_TOK.map((row) => row.slice(0, xs.length).reduce((s, wv, i) => s + wv * xs[i], 0) / Math.sqrt(xs.length) * 2.4);
    vecv.forEach((v, i) => { ctx.fillStyle = signedCss(v, 1); ctx.fillRect(vx, gy + i * vc, vc * 1.6, vc - 1); });
    box(ctx, vx - 1, gy - 1, vc * 1.6 + 2, 12 * vc + 1, "rgba(15,23,42,0.3)", 1);
    tag(ctx, T.vector, vx + vc * 1.6 + 10, gy + 6, INK, 12.5, "left", 700);
    const nx = wide ? vx + vc * 1.6 + 10 : 16, ny = wide ? gy + 26 : h - 104;
    tag(ctx, T.same, nx, ny, MUTED, 12, "left", 600);
    tag(ctx, T.pe, nx, ny + 20, MUTED, 12, "left", 600);
    // readouts
    const n = imageTokens(64, 4, p), ry = wide ? h - 74 : h - 52, rx = wide ? gx : 16;
    tag(ctx, T.tokens, rx, ry, MUTED, 12.5, "left", 600);
    tag(ctx, nf(n), rx, ry + 26, INK, wide ? 26 : 22, "left", 800);
    const ox = wide ? rx + 150 : w / 2 + 10;
    tag(ctx, T.pairs, ox, ry, MUTED, 12.5, "left", 600);
    tag(ctx, nf(n * n), ox, ry + 26, ORANGE, wide ? 26 : 22, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={600}>
      <Seg name={T.size} value={pi} pick={setPi} opts={PS_.map((q, i) => ({ v: i, label: `${q} × ${q}` }))} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · The attention square at 1024 × 1024: compression against N²     */
/* ------------------------------------------------------------------ */

const FC = [1, 2, 4, 8, 16];

export function CostFig() {
  const T = genFig.cost;
  const [fi, setFi] = useState(3);
  const f = FC[fi];
  const shown = useRef({ v: -1, t: -1 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620;
    const S = wide ? Math.min(290, h - 90) : Math.floor((w - 32 - 16) / 2), y0 = wide ? 48 : 40;
    const ax = wide ? 24 : 16, mx = wide ? ax + S + 70 : ax + S + 16;
    const n = imageTokens(1024, f, 2), nMax = imageTokens(1024, 1, 2), per = 1024 / (2 * f), sp = S / per;
    // the picture with its token grid
    tag(ctx, T.pic, ax, y0 - 18, MUTED, 12, "left", 600);
    paintImg(ctx, PICTURE, ax, y0, S);
    if (sp >= 2.2) {
      ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.32)"; ctx.lineWidth = sp > 6 ? 1 : 0.6; ctx.beginPath();
      for (let i = 1; i < per; i++) { ctx.moveTo(ax + i * sp, y0); ctx.lineTo(ax + i * sp, y0 + S); ctx.moveTo(ax, y0 + i * sp); ctx.lineTo(ax + S, y0 + i * sp); }
      ctx.stroke(); ctx.restore();
    } else {
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.3)"; ctx.fillRect(ax, y0, S, S); ctx.restore();
      tag(ctx, T.dense, ax + S / 2, y0 + S / 2, INK, 12, "center", 700);
    }
    // the N × N square of Q·K pairs, drawn to scale inside the frame of the uncompressed case
    tag(ctx, wide ? T.matrix : T.matrixS, mx, y0 - 18, MUTED, 12, "left", 600);
    box(ctx, mx, y0, S, S, "rgba(15,23,42,0.25)", 1, [4, 4]);
    // the side eases in log scale, so a jump from 5 px to 290 px reads as growth rather than a flash
    const side = S * (n / nMax), sh = shown.current, dt = sh.t < 0 ? 1 : Math.min(0.05, t - sh.t);
    sh.t = t;
    const goal = Math.log(Math.max(1, side));
    sh.v = sh.v < 0 || !Number.isFinite(sh.v) || F.reduce ? goal : sh.v + (goal - sh.v) * Math.min(1, dt * 7);
    const cur = Math.max(1.2, Math.exp(sh.v));
    ctx.save(); ctx.fillStyle = "rgba(194,115,0,0.35)"; ctx.fillRect(mx, y0, cur, cur); ctx.restore();
    box(ctx, mx, y0, cur, cur, ORANGE, 1.5);
    // a square of a few pixels gets a ring so it can be found
    if (cur < 12) {
      ctx.save(); ctx.strokeStyle = ORANGE; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(mx + cur / 2, y0 + cur / 2, 11, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      tag(ctx, wide ? T.here : T.hereS, mx + 18, y0 + 22, ORANGE, 12, "left", 700);
    }
    if (f !== 8) {
      const s8 = S * (imageTokens(1024, 8, 2) / nMax);
      box(ctx, mx, y0, Math.max(1.5, s8), Math.max(1.5, s8), GOOD, 1.6);
      tag(ctx, T.ref8, mx + (s8 < 12 ? 18 : 10), y0 + (s8 < 12 ? (cur < 12 ? 44 : 22) : Math.max(14, s8 + 12)), GOOD, 11.5, "left", 700);
    }
    if (side > 60) tag(ctx, `${nf(n)} × ${nf(n)}`, mx + side / 2, y0 + side / 2, INK, 13, "center", 800);
    tag(ctx, T.full, mx + S, y0 + S + 14, MUTED, 11.5, "right", 600);
    // readouts
    const pairs = n * n, r8 = pairs / imageTokens(1024, 8, 2) ** 2;
    const rows: [string, string, string][] = [
      [T.tokens, nf(n), INK],
      [T.pairs, koBig(pairs, T.u), ORANGE],
      [T.vs8, r8 >= 1 ? `× ${nf(r8)}` : `÷ ${nf(1 / r8)}`, r8 > 1 ? BAD : r8 < 1 ? GOOD : MUTED],
    ];
    if (wide) {
      const rx = mx + S + 34;
      rows.forEach(([a, b, c], i) => { tag(ctx, a, rx, y0 + 8 + i * 70, MUTED, 12.5, "left", 600); tag(ctx, b, rx, y0 + 36 + i * 70, c, 24, "left", 800); });
    } else {
      rows.forEach(([a, b, c], i) => { tag(ctx, a, 16, y0 + S + 34 + i * 26, MUTED, 12.5, "left", 600); tag(ctx, b, w - 16, y0 + S + 34 + i * 26, c, 15, "right", 800); });
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={330}>
      <Seg name={T.comp} value={fi} pick={setFi} opts={FC.map((q, i) => ({ v: i, label: q === 1 ? T.raw : `${q}${T.times}` }))} />
    </Figure>
  );
}
