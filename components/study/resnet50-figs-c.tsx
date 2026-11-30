"use client";

/** ResNet-50 essay figures for 08 (wide trunk, narrow branch), 09 (solid and dashed shortcuts), 10 (BatchNorm) and 11 (where the last ReLU sits). */

import { useMemo, useRef, useState } from "react";
import { COL, INK, MUTED, chip, clamp, clipTo, disc, ease, fmt, grip, lerp, paper, plane, rgba, seg, tag, text, textWidth, useFig, vec, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import { rnFig } from "./resnet50-essay-copy";
import { A_IDX, B_IDX, BN_CHANNELS, MAP2, MID, U1, W1, W2, X0, batchNorm, block1, channelValues, moments, proj, reluAfter, reluBefore, resnet50Blocks } from "./resnet50-essay-math";
import { axes, drawAxes, grouped, head, rrect, useGlide } from "./resnet50-fig-util";
import type { Ctx } from "./kit";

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
/* 08 · two positions through one block, on a wide or a narrow trunk     */
/* ------------------------------------------------------------------ */

const T_BOUNDS: Bounds = [-1.0, 4.1, -1.9, 3.7];
const lerp2 = (a: number[], b: number[], k: number) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const onLine = (w: number[], x: number[]) => { const s = proj(w, x) / proj(w, w); return [s * w[0], s * w[1]]; };

export function TrunkFig() {
  const T = rnFig.trunk;
  const [narrow, setNarrow] = useState(0);
  const w2 = useRef<number[]>([...W2]);
  const [moved, setMoved] = useState(false);
  const glide = useGlide(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, k = ease(glide(narrow, t, 1.8, f.reduce));
    const A = MAP2[A_IDX], B = MAP2[B_IDX], a1 = block1(A), b1 = block1(B);
    // on a one-channel trunk only the value read by block 1 exists: a point on block 1's line
    const rN = a1.r, yN = rN + U1[0] * Math.max(0, MID * rN), pN = [rN * W1[0] / proj(W1, W1), rN * W1[1] / proj(W1, W1)], qN = [yN * W1[0] / proj(W1, W1), yN * W1[1] / proj(W1, W1)];
    const Ad = lerp2(A, pN, k), Bd = lerp2(B, pN, k), Ay = lerp2(a1.y, qN, k), By = lerp2(b1.y, qN, k);
    const P = wide ? plane(10, 10, w * 0.6 - 10, h - 20, T_BOUNDS) : plane(10, 8, w - 20, h - 196, T_BOUNDS);
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 1);
    const W = w2.current, wl = Math.hypot(W[0], W[1]), d2 = [W[0] / wl, W[1] / wl], d1 = [W1[0] / Math.hypot(W1[0], W1[1]), W1[1] / Math.hypot(W1[0], W1[1])];
    // block 1's reading line, block 2's reading line
    seg(ctx, P.X(-6 * d1[0]), P.Y(-6 * d1[1]), P.X(8 * d1[0]), P.Y(8 * d1[1]), rgba(INK, 0.5), 1.5, [6, 5]);
    seg(ctx, P.X(-6 * d2[0]), P.Y(-6 * d2[1]), P.X(8 * d2[0]), P.Y(8 * d2[1]), rgba(VAL, 0.55), 1.5, [6, 5]);
    // inputs dropping onto block 1's line
    [[Ad, A_COL], [Bd, B_COL]].forEach(([p, col]) => { const ft = onLine(W1, p as number[]); seg(ctx, P.X((p as number[])[0]), P.Y((p as number[])[1]), P.X(ft[0]), P.Y(ft[1]), rgba(col as string, 0.6), 1.2, [2, 3]); });
    disc(ctx, P.X(pN[0]), P.Y(pN[1]), 6, INK, "#ffffff", 1.6);
    // the same correction F added to both
    vec(ctx, P, Ad, Ay, TUNE, 2.8);
    vec(ctx, P, Bd, By, TUNE, 2.8);
    // after the block, dropping onto block 2's line
    [[Ay, A_COL], [By, B_COL]].forEach(([p, col]) => { const ft = onLine(W, p as number[]); seg(ctx, P.X((p as number[])[0]), P.Y((p as number[])[1]), P.X(ft[0]), P.Y(ft[1]), rgba(col as string, 0.55), 1.2, [2, 3]); disc(ctx, P.X(ft[0]), P.Y(ft[1]), 4.5, col as string, null); });
    vec(ctx, P, [0, 0], W, VAL, 3);
    [[Ad, A_COL, 0.45], [Bd, B_COL, 0.45], [Ay, A_COL, 1], [By, B_COL, 1]].forEach(([p, col, a]) => disc(ctx, P.X((p as number[])[0]), P.Y((p as number[])[1]), 6.5, rgba(col as string, a as number), "#ffffff", 1.6));
    ctx.restore();
    if (k < 0.5) {
      tag(ctx, "A", P.X(A[0]) + 10, P.Y(A[1]) + 12, A_COL, 13, "left", 800);
      tag(ctx, "B", P.X(B[0]) + 10, P.Y(B[1]) - 10, B_COL, 13, "left", 800);
      tag(ctx, "A + F", P.X(Ay[0]) + 10, P.Y(Ay[1]) + 2, A_COL, 12.5, "left", 800);
      tag(ctx, "B + F", P.X(By[0]) + 10, P.Y(By[1]) - 12, B_COL, 12.5, "left", 800);
    } else tag(ctx, T.merged, P.X(Ay[0]) + 12, P.Y(Ay[1]) + 16, INK, 12.5, "left", 800);
    if (wide) tag(ctx, T.line1, P.X(4.75 * d1[0]) + 8, P.Y(4.75 * d1[1]) + 14, rgba(INK, 0.8), 11.5, "left", 700);
    else tag(ctx, T.line1, P.X(4.3 * d1[0]) - 10, P.Y(4.3 * d1[1]) - 2, rgba(INK, 0.8), 11.5, "right", 700);
    const tx = P.X(W[0]), ty = P.Y(W[1]);
    tag(ctx, T.line2, tx + 14, ty + 16, VAL, 12, "left", 800);
    grip(ctx, tx, ty, VAL, t, f.fresh && !f.reduce);
    f.add({ id: "w2", x: tx, y: ty, r: 24, move: (mx, my) => {
      const u = clamp(P.U(mx), -1.6, 1.6), v = clamp(P.V(my), -1.3, 1.6);
      if (Math.hypot(u, v) > 0.4) { w2.current = [Math.round(u * 20) / 20, Math.round(v * 20) / 20]; if (!moved) setMoved(true); }
    } });
    // readouts: what each block reads, row by row
    const ra = proj(W1, A), rb = proj(W1, B), na = narrow ? proj(W, qN) : proj(W, a1.y), nb = narrow ? proj(W, qN) : proj(W, b1.y);
    const rows: [string, string, boolean][] = [
      [T.read1, `A ${fmt(ra, 2)} · B ${fmt(rb, 2)}`, Math.abs(ra - rb) < 0.005],
      [T.addF, narrow ? `A +${fmt(yN - rN, 2)} · B +${fmt(yN - rN, 2)}` : `(${fmt(a1.F[0], 2)}, ${fmt(a1.F[1], 2)})`, true],
      [T.read2, `A ${fmt(na, 2)} · B ${fmt(nb, 2)}`, Math.abs(na - nb) < 0.005],
    ];
    const rx = wide ? w * 0.6 + 26 : 14, ry = wide ? 56 : h - 150, lh = wide ? 70 : 52;
    tag(ctx, narrow ? T.narrowTitle : T.wideTitle, rx, ry - 30, INK, 13, "left", 800);
    rows.forEach(([a, b, same], q) => {
      tag(ctx, a, rx, ry + q * lh, MUTED, 12, "left", 600);
      tag(ctx, b, rx, ry + q * lh + 22, INK, wide ? 15 : 13.5, "left", 800);
      const st = q === 1 ? T.bothSame : same ? T.same : T.differ;
      tag(ctx, st, wide ? w - 16 : w - 14, ry + q * lh + (wide ? 22 : 0), q === 1 ? TUNE : same ? NEG : KEEP, 12, "right", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={560}>
      <Seg label={T.width} options={[T.wide, T.narrow]} value={narrow} set={setNarrow} />
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { w2.current = [...W2]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09 · the sixteen blocks: identity shortcuts and projection shortcuts  */
/* ------------------------------------------------------------------ */

const BLOCKS = resnet50Blocks();

/** A feature map as a slab: the front square grows with H, the depth with C. */
function slab(ctx: Ctx, x: number, y: number, H: number, C: number, sc: number, col: string, label: string) {
  const s = 6 + H * sc, d = 4 + (26 * sc * C) / 2048 * 1.4;
  ctx.save();
  ctx.fillStyle = rgba(col, 0.16); ctx.strokeStyle = rgba(col, 0.85); ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + d, y - s - d); ctx.lineTo(x + s + d, y - s - d); ctx.lineTo(x + s, y - s); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x + s + d, y - d); ctx.lineTo(x + s + d, y - s - d); ctx.lineTo(x + s, y - s); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = rgba(col, 0.28); ctx.fillRect(x, y - s, s, s); ctx.strokeRect(x, y - s, s, s);
  ctx.restore();
  text(ctx, label, x + s / 2, y + 13, INK, 11, "center", 700);
  return { s, d };
}

/** Greedy word wrap for canvas labels. */
function wrap(ctx: Ctx, s: string, maxW: number, size: number) {
  const words = s.split(" "), lines: string[] = [];
  let cur = "";
  words.forEach((wd) => { const nx = cur ? `${cur} ${wd}` : wd; if (cur && textWidth(ctx, nx, size) > maxW) { lines.push(cur); cur = wd; } else cur = nx; });
  if (cur) lines.push(cur);
  return lines;
}

export function SkipFig() {
  const T = rnFig.skip;
  const [sel, setSel] = useState(3);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, b = BLOCKS[sel];
    // the strip of sixteen blocks, grouped by stage, each with its shortcut arc
    const gapG = wide ? 22 : 8, cw = (w - 24 - 3 * gapG) / 16, y0 = 52;
    BLOCKS.forEach((bk, q) => {
      const x = 12 + q * cw + bk.stage * gapG, cx = x + cw / 2, on = q === sel;
      rrect(ctx, x + 2, y0, cw - 4, 22, 4, on ? rgba(TUNE, 0.22) : "#ffffff", on ? TUNE : "rgba(15,23,42,0.25)", on ? 2 : 1.1);
      if (cw > 30) text(ctx, String(bk.i + 1), cx, y0 + 11, on ? INK : MUTED, 11, "center", 700);
      ctx.save(); ctx.strokeStyle = bk.proj ? rgba(TUNE, 0.95) : rgba(KEEP, 0.85); ctx.lineWidth = bk.proj ? 2 : 1.8;
      if (bk.proj) ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(x + 4, y0 - 2); ctx.quadraticCurveTo(cx, y0 - 22, x + cw - 4, y0 - 2); ctx.stroke(); ctx.restore();
      if (bk.i === 0) tag(ctx, `layer${bk.stage + 1}`, x + 2, y0 - 30, MUTED, 11.5, "left", 700);
      f.add({ id: `b${q}`, x: cx, y: y0 + 4, w: cw, hh: 50, tap: () => setSel(q) });
    });
    if (wide) tag(ctx, T.count, w - 14, 16, MUTED, 11.5, "right", 600);
    else tag(ctx, T.count, 14, y0 + 38, MUTED, 11.5, "left", 600);
    if (f.fresh) tag(ctx, T.hint, w - 14, y0 + (wide ? 40 : 38), TUNE, 12, "right", 700);
    // why it adds up, wrapped
    const why = b.proj ? (b.stride === 2 ? T.whyS2(b.inH, b.inC, b.outH, b.outC) : T.why1(b.inC, b.outC)) : T.whySame;
    const wy0 = wide ? y0 + 66 : y0 + 64;
    wrap(ctx, why, w - (wide ? 80 : 28), wide ? 12.5 : 11.5).forEach((ln, q) => tag(ctx, ln, wide ? 40 : 14, wy0 + q * 18, INK, wide ? 12.5 : 11.5, "left", 600));
    // the selected block: input slab, a split, the branch on top, the shortcut below, plus, output slab
    const sc = wide ? 1.05 : 0.55, yTop = wide ? 196 : 200, yBot = wide ? 330 : 300, yMid = (yTop + yBot) / 2;
    const xIn = wide ? 40 : 26;
    const sIn = slab(ctx, xIn, yMid + 22, b.inH, b.inC, sc, VAL, wide ? T.shape(b.inH, b.inC) : T.shortShape(b.inH, b.inC));
    const xs = xIn + sIn.s + sIn.d + (wide ? 16 : 6);
    const xPlus = wide ? w - 160 : w - 70;
    const line = "rgba(15,23,42,0.35)";
    seg(ctx, xIn + sIn.s, yMid, xs, yMid, line, 1.6);
    disc(ctx, xs, yMid, 3, INK, null);
    // branch
    const m = b.outC / 4, bwid = wide ? 132 : 62, x1 = xs + (wide ? 34 : 12), gapB = (xPlus - 20 - x1 - 3 * bwid) / 2;
    const boxes = wide ? [T.c1(m), b.stride === 2 ? T.c3s(m) : T.c3(m), T.c1(b.outC)] : [T.c1s, b.stride === 2 ? T.c3ss : T.c3short, T.c1s];
    const chans = [m, m, b.outC];
    seg(ctx, xs, yMid, xs, yTop, line, 1.6); seg(ctx, xs, yTop, x1, yTop, line, 1.6);
    boxes.forEach((s, q) => {
      const bx = x1 + q * (bwid + gapB), hot = q === 1 && b.stride === 2;
      rrect(ctx, bx, yTop - 16, bwid, 32, 6, "#ffffff", hot ? TUNE : "rgba(15,23,42,0.35)", 1.3);
      if (hot) rrect(ctx, bx, yTop - 16, bwid, 32, 6, rgba(TUNE, 0.16), null);
      text(ctx, s, bx + bwid / 2, yTop, INK, wide ? 12.5 : 11.5, "center", 700);
      if (!wide) text(ctx, String(chans[q]), bx + bwid / 2, yTop + 26, MUTED, 11, "center", 600);
      if (q < 2) seg(ctx, bx + bwid, yTop, bx + bwid + gapB, yTop, line, 1.6);
    });
    const xe = x1 + 3 * bwid + 2 * gapB;
    seg(ctx, xe, yTop, xPlus, yTop, line, 1.6); seg(ctx, xPlus, yTop, xPlus, yMid - 14, line, 1.6);
    tag(ctx, T.branch, x1, yTop - 30, MUTED, 11.5, "left", 700);
    tag(ctx, `F: ${wide ? T.shape(b.outH, b.outC) : T.shortShape(b.outH, b.outC)}`, xPlus, yTop - 30, INK, 12, "right", 700);
    // shortcut
    ctx.save(); ctx.strokeStyle = KEEP; ctx.lineWidth = 2.8; if (b.proj) ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.moveTo(xs, yMid); ctx.lineTo(xs, yBot); ctx.lineTo(xPlus, yBot); ctx.lineTo(xPlus, yMid + 14); ctx.stroke(); ctx.restore();
    head(ctx, xPlus, yMid + 14, -Math.PI / 2, KEEP, 9);
    if (b.proj) {
      const pw = wide ? 190 : 120, pcx = (xs + xPlus) / 2;
      rrect(ctx, pcx - pw / 2, yBot - 15, pw, 30, 6, "#ffffff", TUNE, 1.6);
      rrect(ctx, pcx - pw / 2, yBot - 15, pw, 30, 6, rgba(TUNE, 0.16), null);
      text(ctx, b.stride === 2 ? T.projS2 : T.proj1, pcx, yBot, INK, wide ? 12.5 : 11.5, "center", 700);
    }
    tag(ctx, b.proj ? T.dashed : T.solid, xs + 8, yBot + 22, b.proj ? TUNE : KEEP, 12, "left", 800);
    // plus and output
    disc(ctx, xPlus, yMid, 14, "#ffffff", KEEP, 2.2);
    text(ctx, "+", xPlus, yMid + 1, INK, 17, "center", 800);
    seg(ctx, xPlus + 14, yMid, xPlus + (wide ? 30 : 20), yMid, line, 1.6);
    head(ctx, xPlus + (wide ? 34 : 24), yMid, 0, line, 8);
    slab(ctx, xPlus + (wide ? 40 : 28), yMid + 14, b.outH, b.outC, sc, KEEP, wide ? T.shape(b.outH, b.outC) : T.shortShape(b.outH, b.outC));
  });
  return <Figure canvasRef={ref} props={props} h={380} hm={356} />;
}

/* ------------------------------------------------------------------ */
/* 10 · BatchNorm: two channels of very different size, one place after  */
/* ------------------------------------------------------------------ */

const RAW: [number, number] = [-5, 80];
const NORM: [number, number] = [-6, 6];

function histogram(v: number[], lo: number, hi: number, bins: number) {
  const out = new Array<number>(bins).fill(0), bw = (hi - lo) / bins;
  v.forEach((x) => { const i = Math.floor((x - lo) / bw); if (i >= 0 && i < bins) out[i] += 1; });
  return out;
}

function drawHist(ctx: Ctx, x: number, y: number, w: number, h: number, counts: number[], col: string) {
  const top = Math.max(...counts, 1), bw = w / counts.length;
  ctx.fillStyle = rgba(col, 0.6);
  counts.forEach((c, i) => { const hh = (c / top) * h; ctx.fillRect(x + i * bw + 0.5, y + h - hh, Math.max(1, bw - 1), hh); });
}

export function BatchNormFig() {
  const T = rnFig.bn;
  const [ch, setCh] = useState(0);
  const gb = useRef({ g: 1, b: 0 });
  const [moved, setMoved] = useState(false);
  const data = useMemo(() => [channelValues(0), channelValues(1)], []);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, v = data[ch], m = moments(v), { g, b } = gb.current, y = batchNorm(v, g, b), mn = moments(y);
    const x0 = wide ? 40 : 18, x1 = w - (wide ? 230 : 18), ww = x1 - x0;
    // before: on the raw axis shared by both channels
    const hy0 = wide ? 40 : 56, hh = wide ? 110 : 92;
    tag(ctx, T.before, x0, hy0 - (wide ? 22 : 40), INK, 12.5, "left", 800);
    drawHist(ctx, x0, hy0, ww, hh, histogram(v, RAW[0], RAW[1], 68), ch ? VAL : COL.word[1]);
    seg(ctx, x0, hy0 + hh, x1, hy0 + hh, "rgba(15,23,42,0.35)", 1);
    [0, 20, 40, 60, 80].forEach((u) => text(ctx, String(u), x0 + ((u - RAW[0]) / (RAW[1] - RAW[0])) * ww, hy0 + hh + 12, MUTED, 11, "center", 500));
    const Xr = (u: number) => x0 + ((u - RAW[0]) / (RAW[1] - RAW[0])) * ww;
    seg(ctx, Xr(m.mu), hy0 - 4, Xr(m.mu), hy0 + hh, INK, 1.4, [3, 3]);
    // after: y = γ x̂ + β, on the normalised axis
    const ay0 = hy0 + hh + (wide ? 74 : 64), ah = wide ? 110 : 96, Xn = (u: number) => x0 + ((u - NORM[0]) / (NORM[1] - NORM[0])) * ww;
    tag(ctx, T.after, x0, ay0 - (wide ? 22 : 40), INK, 12.5, "left", 800);
    drawHist(ctx, x0, ay0, ww, ah, histogram(y, NORM[0], NORM[1], 60), ch ? VAL : COL.word[1]);
    seg(ctx, x0, ay0 + ah, x1, ay0 + ah, "rgba(15,23,42,0.35)", 1);
    [-6, -4, -2, 0, 2, 4, 6].forEach((u) => text(ctx, String(u).replace("-", "−"), Xn(u), ay0 + ah + 12, MUTED, 11, "center", 500));
    // handles: β at the centre, γ one standard deviation to the right
    const bx = Xn(b), gx = Xn(b + g), hy = ay0 + ah;
    seg(ctx, bx, ay0 - 6, bx, hy, TUNE, 1.6);
    seg(ctx, bx, hy - ah * 0.45, gx, hy - ah * 0.45, TUNE, 1.6);
    grip(ctx, bx, hy, TUNE, t, f.fresh && !f.reduce);
    grip(ctx, gx, hy - ah * 0.45, TUNE, t, false);
    tag(ctx, "β", bx - 8, ay0 - 8, TUNE, 13, "right", 800);
    tag(ctx, "γ", (bx + gx) / 2, hy - ah * 0.45 - 12, TUNE, 13, "center", 800);
    if (f.fresh) tag(ctx, T.hint, bx + 18, hy + 26, TUNE, 12, "left", 700);
    f.add({ id: "beta", x: bx, y: hy, r: 22, move: (mx) => { gb.current.b = Math.round(clamp((mx - x0) / ww * (NORM[1] - NORM[0]) + NORM[0], -3, 3) * 10) / 10; if (!moved) setMoved(true); } });
    f.add({ id: "gamma", x: gx, y: hy - ah * 0.45, r: 22, move: (mx) => { const u = (mx - x0) / ww * (NORM[1] - NORM[0]) + NORM[0]; gb.current.g = Math.round(clamp(u - gb.current.b, 0.3, 2.5) * 10) / 10; if (!moved) setMoved(true); } });
    // readouts
    const R: [string, string][] = [
      [T.raw(BN_CHANNELS[ch].id), `μ ${fmt(m.mu, 2)} · σ ${fmt(m.sd, 2)}`],
      [T.norm, `${T.mean} ${fmt(mn.mu, 2)} · ${T.sd} ${fmt(mn.sd, 2)}`],
    ];
    if (wide) R.forEach(([a, c], q) => { tag(ctx, a, w - 214, (q ? ay0 : hy0) + 22, MUTED, 12, "left", 600); tag(ctx, c, w - 214, (q ? ay0 : hy0) + 46, INK, 14, "left", 800); });
    else R.forEach(([a, c], q) => { tag(ctx, `${a} · ${c}`, x0, (q ? ay0 : hy0) - 20, MUTED, 11.5, "left", 700); });
    if (!wide) return;
    tag(ctx, `γ ${fmt(g, 1)} · β ${fmt(b, 1)}`, w - 214, ay0 + 76, TUNE, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={372}>
      <Seg label={T.channel} options={BN_CHANNELS.map((c) => c.id)} value={ch} set={setCh} />
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { gb.current = { g: 1, b: 0 }; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 10 · which numbers are pooled: BatchNorm vs LayerNorm                 */
/* ------------------------------------------------------------------ */

const NN = 4, NC = 4, NS = 4;

export function NormAxesFig() {
  const T = rnFig.axes;
  const [mode, setMode] = useState(0);
  const [pick, setPick] = useState([1, 0]);   // [channel, image]
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, cell = wide ? 13 : 8, off = wide ? 13 : 9, sheet = NS * cell, blockW = sheet + (NC - 1) * off;
    const gap = wide ? 34 : (w - 24 - NN * blockW) / (NN - 1), bx0 = wide ? 40 : 12, by0 = wide ? 70 + (NC - 1) * off : 46 + (NC - 1) * off;
    for (let n = 0; n < NN; n++) {
      const bx = bx0 + n * (blockW + gap);
      for (let c = NC - 1; c >= 0; c--) {
        const sx = bx + c * off, sy = by0 - c * off;
        const on = mode === 0 ? c === pick[0] : n === pick[1];
        ctx.fillStyle = on ? rgba(TUNE, 0.55) : "#ffffff"; ctx.fillRect(sx, sy, sheet, sheet);
        ctx.save(); ctx.strokeStyle = on ? TUNE : "rgba(15,23,42,0.3)"; ctx.lineWidth = on ? 1.6 : 1; ctx.strokeRect(sx, sy, sheet, sheet);
        ctx.strokeStyle = on ? "rgba(255,255,255,0.7)" : "rgba(15,23,42,0.1)"; ctx.lineWidth = 1; ctx.beginPath();
        for (let q = 1; q < NS; q++) { ctx.moveTo(sx + q * cell, sy); ctx.lineTo(sx + q * cell, sy + sheet); ctx.moveTo(sx, sy + q * cell); ctx.lineTo(sx + sheet, sy + q * cell); }
        ctx.stroke(); ctx.restore();
        f.add({ id: `s${n}${c}`, x: sx + sheet - off / 2, y: sy + off / 2, w: off + 2, hh: off + 2, tap: () => setPick(mode === 0 ? [c, pick[1]] : [pick[0], n]) });
      }
      f.add({ id: `img${n}`, x: bx + sheet / 2, y: by0 + sheet / 2, w: sheet, hh: sheet, tap: () => setPick(mode === 0 ? [0, pick[1]] : [pick[0], n]) });
      text(ctx, T.image(n + 1), bx + sheet / 2, by0 + sheet + 14, mode === 1 && n === pick[1] ? TUNE : MUTED, 11.5, "center", 700);
    }
    // channel names along the first block
    for (let c = 0; c < NC; c++) tag(ctx, `c${c + 1}`, bx0 + c * off + sheet + 3, by0 - c * off + sheet - 4, mode === 0 && c === pick[0] ? TUNE : MUTED, 11, "left", 700);
    tag(ctx, mode === 0 ? T.bnTitle(pick[0] + 1) : T.lnTitle(pick[1] + 1), bx0, 18, INK, 12.5, "left", 800);
    // what gets pooled
    const rx = wide ? bx0 + NN * (blockW + gap) + 10 : 14, ry = wide ? 64 : by0 + sheet + 50;
    const lines = mode === 0 ? [T.bnCount(NN, NS * NS), T.bnReal(grouped(32 * 56 * 56)), T.bnPairs] : [T.lnCount(NC, NS * NS), T.lnReal(grouped(256 * 56 * 56)), T.lnPairs];
    lines.forEach((s, q) => tag(ctx, s, rx, ry + q * (wide ? 30 : 24), q === 0 ? INK : MUTED, q === 0 ? (wide ? 13.5 : 12.5) : wide ? 12.5 : 11.5, "left", q === 0 ? 800 : 600));
    if (f.fresh) tag(ctx, T.hint, wide ? bx0 : 14, wide ? h - 18 : h - 14, TUNE, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={230} hm={290}>
      <Seg label={T.mode} options={[T.bn, T.ln]} value={mode} set={setMode} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 11 · the last ReLU: after the add, or before it                      */
/* ------------------------------------------------------------------ */

export function ReluFig() {
  const T = rnFig.relu;
  const [mode, setMode] = useState(0);
  const wRef = useRef(-0.25);
  const glide = useGlide(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, k = ease(glide(mode, t, 2.4, f.reduce)), wv = wRef.current;
    // the block's order as chips; the last ReLU slides between before and after the add
    const ops = T.ops;
    const slots = (i: number) => (wide ? [30, 30 + i * 32] : [12 + (i % 5) * ((w - 24) / 5), 12 + Math.floor(i / 5) * 32]);
    const cwid = wide ? 150 : (w - 24) / 5 - 6;
    ops.forEach((s, i) => { const [x, y] = slots(i); chip(ctx, x + cwid / 2, y + 12, cwid, 24, s, { fill: s.startsWith("ReLU") ? rgba(NEG, 0.08) : s.includes("BN") ? rgba(VAL, 0.08) : "#ffffff", size: wide ? 12.5 : 11, color: INK }); });
    const iRelu = lerp(ops.length + 1, ops.length, k), iAdd = lerp(ops.length, ops.length + 1, k);
    const [rx, ry] = wide ? [30, 30 + iRelu * 32] : slots(Math.round(iRelu));
    const [ax, ay] = wide ? [30, 30 + iAdd * 32] : slots(Math.round(iAdd));
    chip(ctx, ax + cwid / 2, ay + 12, cwid, 24, T.add, { fill: rgba(KEEP, 0.14), stroke: KEEP, size: wide ? 12.5 : 11, color: INK, lw: 1.8 });
    chip(ctx, rx + cwid / 2, ry + 12, cwid, 24, "ReLU", { fill: rgba(NEG, 0.16), stroke: NEG, size: wide ? 12.5 : 11, color: INK, lw: 1.8 });
    if (wide) {
      ctx.save(); ctx.strokeStyle = KEEP; ctx.lineWidth = 2.4; ctx.beginPath();
      ctx.moveTo(30 - 2, 22); ctx.lineTo(16, 22); ctx.lineTo(16, ay + 12); ctx.lineTo(28, ay + 12); ctx.stroke(); ctx.restore();
      tag(ctx, "x", 12, 14, KEEP, 12, "left", 800);
    }

    // y against w for x = 2: the current placement solid, the other dashed
    const Ax = wide ? axes(300, 40, w - 330, h - 86, [-1.2, 0.8, -0.3, 3.9]) : axes(40, 162, w - 56, h - 216, [-1.2, 0.8, -0.3, 3.9]);
    drawAxes(ctx, Ax, [-1, -0.5, 0, 0.5], [0, 1, 2, 3], (u) => fmt(u, 1), (v) => fmt(v, 0));
    text(ctx, T.axisW, Ax.x + Ax.w, Ax.y + Ax.h + 28, MUTED, 11.5, "right", 600);
    text(ctx, T.axisY, Ax.x, Ax.y - 14, MUTED, 11.5, "left", 600);
    if (mode === 1) { ctx.fillStyle = rgba(NEG, 0.07); ctx.fillRect(Ax.X(-1.2), Ax.y, Ax.X(0) - Ax.X(-1.2), Ax.h); tag(ctx, T.cannot, Ax.X(-0.6), Ax.Y(X0) - 16, NEG, 12, "center", 700); }
    seg(ctx, Ax.x, Ax.Y(X0), Ax.x + Ax.w, Ax.Y(X0), rgba(KEEP, 0.75), 1.6, [6, 5]);
    tag(ctx, T.equal, Ax.x + Ax.w - 4, Ax.Y(X0) + 14, KEEP, 12, "right", 700);
    const curve = (fn: (u: number) => number, col: string, lw: number, dash?: number[]) => {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.beginPath();
      for (let q = 0; q <= 80; q++) { const u = -1.2 + (2 * q) / 80, px = Ax.X(u), py = Ax.Y(fn(u)); if (q === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.stroke(); ctx.restore();
    };
    const fa = (u: number) => reluAfter(u, X0), fb = (u: number) => reluBefore(u, X0);
    curve(mode ? fa : fb, "rgba(42,111,214,0.25)", 1.4, [4, 4]);
    curve((u) => lerp(fa(u), fb(u), k), VAL, 2.6);
    const yv = lerp(fa(wv), fb(wv), k), px = Ax.X(wv), py = Ax.Y(yv);
    grip(ctx, px, py, TUNE, t, f.fresh && !f.reduce);
    disc(ctx, px, py, 5, TUNE, null);
    if (f.fresh) tag(ctx, T.hint, wide ? px + 18 : px, wide ? py + 20 : py + 32, TUNE, 12, wide ? "left" : "center", 700);
    f.add({ id: "w", x: px, y: py, r: 30, move: (mx) => { wRef.current = Math.round(clamp(Ax.U(mx), -1.2, 0.8) * 20) / 20; } });
    // readout
    const F = wv * X0, y = mode ? fb(wv) : fa(wv);
    const eq = mode ? `y = 2 + ReLU(${fmt(F, 2)}) = ${fmt(y, 2)}` : `y = ReLU(2 + ${fmt(F, 2)}) = ${fmt(y, 2)}`;
    const ex = wide ? Ax.x + 12 : 14, ey = wide ? Ax.y + 18 : 94;
    tag(ctx, `F = ${fmt(wv, 2)} × 2 = ${fmt(F, 2)}`, ex, ey, MUTED, 12.5, "left", 700);
    tag(ctx, eq, ex, ey + 22, INK, wide ? 14.5 : 13, "left", 800);

  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={536}>
      <Seg label={T.place} options={[T.after, T.before]} value={mode} set={setMode} />
    </Figure>
  );
}
