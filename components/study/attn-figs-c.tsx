"use client";

/** Attention 05, 06 and 07 as essays: the order of multiplication, softmax's sharpness against a kernel, Linformer's pooled keys,
 *  sharing K, V heads, the cache against context length, and a map of every method by what it leaves. */

import { useRef, useState } from "react";
import { COL, INK, MUTED, clamp, disc, ease, fmt, grip, lerp, paper, pct, plane, rgba, seg, tag, text, textWidth, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import { attnFig } from "./attn-essay-labels";
import {
  CROP_OUT, DEC_BATCH, DEC_CTX, GPU, KIND, KK_CELL, KV_STEPS, LIN_KS, LMS, SITUATIONS, X, cacheBytes, chooseRows, cropSharesAt, kvPerToken, linformer,
  quadShare, stateFirst, stepBytes, tableFirst, weightBytes, withKv, type MethodKey,
} from "./attn-math";
import { KIND_DOT, TINTS, bytes, drawCrop, usePhoto } from "./attn-draw";
import { Seg, axisText, box, comma, logMap } from "./attn-fig-util";
import type { Ctx } from "./kit";

const TABLE = COL.b, PROB = "#7c3aed", CHIP = COL.win, RED = COL.neg;
const DH = 64;
/** A share with as many decimals as it needs to be read. */
const share = (v: number) => (v >= 0.095 ? `${Math.round(v * 100)}%` : v >= 0.0095 ? `${fmt(v * 100, 1)}%` : v >= 0.00095 ? `${fmt(v * 100, 2)}%` : `${fmt(v * 100, 3)}%`);
const big = (v: number) => (v >= 1e9 ? `${fmt(v / 1e9, 1)}G` : v >= 1e6 ? `${fmt(v / 1e6, 1)}M` : v >= 1e3 ? `${fmt(v / 1e3, 1)}K` : `${v}`);

/** Words wrapped to a width; returns the lines. */
function wrap(ctx: Ctx, s: string, maxW: number, size: number, weight = 600) {
  const out: string[] = [];
  let line = "";
  for (const word of s.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(ctx, next, size, weight) > maxW && line) { out.push(line); line = word; } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/* ------------------------------------------------------------------ */
/* 05a · (QKᵀ)V against Q(KᵀV): what the middle product is              */
/* ------------------------------------------------------------------ */

const NS = [64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384];

export function OrderFig() {
  const T = attnFig.order;
  const [ni, setNi] = useState(6);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100) return;
    const wide = w >= 620, N = NS[ni], L = wide ? 110 : 62, dL = Math.max(2, (L * DH) / N);
    const ops = wide ? 30 : 20;
    const rect = (x: number, y: number, ww: number, hh: number, fill: string, name: string, dims: string, below = true) => {
      ctx.save(); ctx.fillStyle = fill; ctx.fillRect(x, y, ww, hh); ctx.strokeStyle = "rgba(31,36,48,0.55)"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, Math.max(1, ww - 1), Math.max(1, hh - 1)); ctx.restore();
      if (name) tag(ctx, name, x + ww / 2, y - 10, INK, wide ? 12.5 : 11.5, "center", 800);
      if (dims && below) axisText(ctx, dims, x + ww / 2, y + hh + 11, "center", 11);
    };
    const op = (s: string, x: number, y: number) => text(ctx, s, x, y, MUTED, wide ? 18 : 14, "center", 700);
    const rowY = wide ? [62, 248] : [56, 194];
    // row 1: Q × Kᵀ = S (N × N), then × V
    let x = 16;
    const y1 = rowY[0];
    tag(ctx, T.tableFirst, 16, y1 - 34, TABLE, 13.5, "left", 800);
    rect(x, y1, dL, L, rgba(COL.q, 0.5), "Q", ""); x += dL + ops / 2;
    op("×", x, y1 + L / 2); x += ops / 2;
    rect(x, y1 + L / 2 - dL / 2, L, dL, rgba(TABLE, 0.4), "Kᵀ", ""); x += L + ops / 2;
    op("=", x, y1 + L / 2); x += ops / 2;
    rect(x, y1, L, L, rgba(TABLE, 0.75), "", "");
    text(ctx, "N × N", x + L / 2, y1 + L / 2, "#ffffff", wide ? 14 : 12, "center", 800);
    x += L + ops / 2; op("→", x, y1 + L / 2); x += ops / 2 + 2;
    text(ctx, wide ? T.thenV : "× V", x, y1 + L / 2, MUTED, wide ? 13 : 12, "left", 700);
    // row 2: Kᵀ × V = d × d, then Q ×
    x = 16;
    const y2 = rowY[1];
    tag(ctx, T.stateFirst, 16, y2 - 34, CHIP, 13.5, "left", 800);
    rect(x, y2 + L / 2 - dL / 2, L, dL, rgba(TABLE, 0.4), "Kᵀ", ""); x += L + ops / 2;
    op("×", x, y2 + L / 2); x += ops / 2;
    rect(x, y2, dL, L, rgba(PROB, 0.45), "V", ""); x += dL + ops / 2;
    op("=", x, y2 + L / 2); x += ops / 2;
    rect(x, y2 + L / 2 - dL / 2, dL, dL, rgba(CHIP, 0.85), "", "");
    if (dL > 46) { text(ctx, "d × d", x + dL / 2, y2 + L / 2, "#ffffff", wide ? 14 : 12, "center", 800); x += dL; }
    else { tag(ctx, "d × d", x + dL + 6, y2 + L / 2, CHIP, 12.5, "left", 800); x += dL + 6 + textWidth(ctx, "d × d", 12.5, 800); }
    x += ops / 2; op("→", x, y2 + L / 2); x += ops / 2 + 2;
    text(ctx, wide ? T.thenQ : "Q ×", x, y2 + L / 2, MUTED, wide ? 13 : 12, "left", 700);
    // counts under each row
    const a = tableFirst(N, DH), b = stateFirst(N, DH);
    tag(ctx, `${T.madds} 2N²d = ${big(a)}`, 16, y1 + L + 20, TABLE, 12.5, "left", 800);
    tag(ctx, `${T.madds} 2Nd² = ${big(b)}`, 16, y2 + L + 20, CHIP, 12.5, "left", 800);

    // cost lines on log axes
    const P = wide ? { x0: 640, x1: w - 24, y0: 40, y1: h - 54 } : { x0: 52, x1: w - 16, y0: rowY[1] + L + 56, y1: h - 40 };
    const Xn = logMap(NS[0], NS[NS.length - 1], P.x0, P.x1), Yc = logMap(1e5, 1e11, P.y1, P.y0);
    seg(ctx, P.x0, P.y1, P.x1, P.y1, "rgba(31,36,48,0.5)", 1); seg(ctx, P.x0, P.y0, P.x0, P.y1, "rgba(31,36,48,0.5)", 1);
    [64, 1024, 16384].forEach((n) => axisText(ctx, !wide && n > 9999 ? `${n / 1024}K` : comma(n), Xn(n), P.y1 + 12));
    [1e6, 1e8, 1e10].forEach((v) => axisText(ctx, big(v), P.x0 - 5, Yc(v), "right"));
    axisText(ctx, T.axisX, (P.x0 + P.x1) / 2, P.y1 + 28);
    const line = (fn: (n: number) => number, col: string) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath(); NS.forEach((n, i) => { const yy = Yc(fn(n)); if (i) ctx.lineTo(Xn(n), yy); else ctx.moveTo(Xn(n), yy); }); ctx.stroke(); ctx.restore(); };
    line((n) => tableFirst(n, DH), TABLE); line((n) => stateFirst(n, DH), CHIP);
    tag(ctx, "∝ N²", P.x1 - 4, Yc(tableFirst(NS[NS.length - 1], DH)) + 14, TABLE, 12, "right", 800);
    tag(ctx, "∝ N", P.x1 - 4, Yc(stateFirst(NS[NS.length - 1], DH)) - 14, CHIP, 12, "right", 800);
    const hx = Xn(N);
    seg(ctx, hx, P.y0, hx, P.y1, rgba(COL.q, 0.6), 1.5, [4, 3]);
    disc(ctx, hx, Yc(a), 5, TABLE); disc(ctx, hx, Yc(b), 5, CHIP);
    grip(ctx, hx, P.y0 + 8, COL.q, t, f.fresh && !f.reduce);
    f.add({ id: "n", x: (P.x0 + P.x1) / 2, y: (P.y0 + P.y1) / 2, w: P.x1 - P.x0 + 24, hh: P.y1 - P.y0, move: (px) => {
      const v = Math.exp(lerp(Math.log(NS[0]), Math.log(NS[NS.length - 1]), clamp((px - P.x0) / (P.x1 - P.x0), 0, 1)));
      let best = 0; NS.forEach((n, i) => { if (Math.abs(Math.log(n / v)) < Math.abs(Math.log(NS[best] / v))) best = i; });
      if (best !== ni) setNi(best);
    } });
    const r = a / b;
    tag(ctx, `N/d = ${r >= 1 ? `${comma(r)}${T.ratio}` : `1/${comma(1 / r)}`}`, P.x0 + 8, P.y0 + 6, COL.q, 13, "left", 800);
    tag(ctx, T.d, P.x0 + 8, P.y0 + 26, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={396} hm={570}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.n} <b>{comma(NS[ni])}</b></span>
        <input type="range" min={0} max={NS.length - 1} step={1} value={ni} onChange={(ev) => setNi(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · Lengthen q: softmax piles onto the 깍두기, the kernel barely moves */
/* ------------------------------------------------------------------ */

function weightCrop(ctx: Ctx, img: HTMLImageElement | null, x: number, y: number, S: number, wts: number[], col: string) {
  drawCrop(ctx, img, x, y, S);
  ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.fillRect(x, y, S, S); ctx.restore();
  const cs = S / 4;
  for (let k = 1; k < 4; k++) { seg(ctx, x, y + k * cs, x + S, y + k * cs, "rgba(31,36,48,0.18)", 1); seg(ctx, x + k * cs, y, x + k * cs, y + S, "rgba(31,36,48,0.18)", 1); }
  wts.forEach((v, j) => {
    const cx = x + (j % 4) * cs + cs / 2, cy = y + Math.floor(j / 4) * cs + cs / 2, r = Math.sqrt(v) * (cs / 2 - 2);
    if (r > 0.4) disc(ctx, cx, cy, r, rgba(col, 0.75));
    if (v >= 0.005) tag(ctx, pct(v), cx, cy + cs / 2 - 9, INK, 11, "center", 700);
  });
  ctx.save(); ctx.strokeStyle = COL.q; ctx.lineWidth = 2; ctx.setLineDash([3, 2]); ctx.strokeRect(x + (KK_CELL % 4) * cs + 2, y + Math.floor(KK_CELL / 4) * cs + 2, cs - 4, cs - 4); ctx.restore();
  box(ctx, x, y, S, S, 0, null, "rgba(15,23,42,0.3)", 1);
}

export function SharpFig() {
  const T = attnFig.sharp;
  const [c, setC] = useState(1);
  const img = usePhoto();
  const { ref, props } = useFig((ctx, w) => {
    if (w < 100) return;
    const wide = w >= 620, S = wide ? 230 : Math.floor((w - 48) / 2), gap = wide ? 110 : 16;
    const x1 = wide ? (w - 2 * S - gap) / 2 : 16, x2 = x1 + S + gap, y = 46;
    const s = cropSharesAt(c), tableSum = (v: number[]) => v.reduce((a, b, j) => a + (KIND[j] === "table" ? b : 0), 0);
    [[x1, s.soft, TABLE, T.soft], [x2, s.kern, PROB, T.kern]].forEach(([xx, wts, col, name]) => {
      const x = xx as number, v = wts as number[];
      tag(ctx, name as string, x, y - 18, col as string, 13.5, "left", 800);
      weightCrop(ctx, img.current, x, y, S, v, col as string);
      text(ctx, `${T.kk} ${fmt(v[KK_CELL] * 100, 1)}%`, x, y + S + 22, COL.q, wide ? 18 : 14, "left", 800);
      text(ctx, `${T.table} ${fmt(tableSum(v) * 100, 1)}%`, x, y + S + (wide ? 46 : 42), MUTED, 12.5, "left", 700);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={290}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.scale} <b>{fmt(c, 2)}</b></span>
        <input type="range" min={0} max={4} step={0.05} value={c} onChange={(ev) => setC(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05c · Linformer: pool the keys along the sequence                    */
/* ------------------------------------------------------------------ */

const OUT_B: Bounds = [-2.1, 1.75, -1.05, 3.05];

export function PoolFig() {
  const T = attnFig.pool;
  const [ki, setKi] = useState(0);
  const img = usePhoto();
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 100) return;
    const wide = w >= 620, k = LIN_KS[ki], L = linformer(k), S = wide ? 250 : Math.floor((w - 48) / 2), cx = 16, cy = 46, cs = S / 4;
    const kkG = L.groups.findIndex((g) => g.includes(KK_CELL)), top = L.w.indexOf(Math.max(...L.w));
    tag(ctx, `${T.keys} 16 → ${k}`, cx, cy - 18, INK, 13.5, "left", 800);
    drawCrop(ctx, img.current, cx, cy, S);
    ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(cx, cy, S, S); ctx.restore();
    if (k < 16) L.groups.forEach((g, gi) => g.forEach((j) => { ctx.save(); ctx.fillStyle = `rgba(${TINTS[gi % TINTS.length]},0.28)`; ctx.fillRect(cx + (j % 4) * cs, cy + Math.floor(j / 4) * cs, cs, cs); ctx.restore(); }));
    // borders between groups
    ctx.save(); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.beginPath();
    for (let j = 0; j < 16; j++) {
      const r = Math.floor(j / 4), c = j % 4, gj = L.groups.findIndex((g) => g.includes(j));
      if (c < 3 && L.groups.findIndex((g) => g.includes(j + 1)) !== gj) { ctx.moveTo(cx + (c + 1) * cs, cy + r * cs); ctx.lineTo(cx + (c + 1) * cs, cy + (r + 1) * cs); }
      if (r < 3 && L.groups.findIndex((g) => g.includes(j + 4)) !== gj) { ctx.moveTo(cx + c * cs, cy + (r + 1) * cs); ctx.lineTo(cx + (c + 1) * cs, cy + (r + 1) * cs); }
    }
    ctx.stroke(); ctx.restore();
    // one disc per pooled key, area by its weight
    L.groups.forEach((g, gi) => {
      const mxx = g.reduce((a, j) => a + (j % 4), 0) / g.length, myy = g.reduce((a, j) => a + Math.floor(j / 4), 0) / g.length;
      const px = cx + (mxx + 0.5) * cs, py = cy + (myy + 0.5) * cs, r = Math.max(0, Math.sqrt(L.w[gi]) * (cs / 2 - 2) * (k <= 2 ? 1.6 : 1));
      disc(ctx, px, py, r, rgba(TABLE, 0.7), gi === top ? INK : null, 2);
      tag(ctx, pct(L.w[gi]), px, py, gi === kkG ? COL.q : INK, 11.5, "center", 800);
    });
    ctx.save(); ctx.strokeStyle = COL.q; ctx.lineWidth = 2; ctx.setLineDash([3, 2]); ctx.strokeRect(cx + (KK_CELL % 4) * cs + 2, cy + Math.floor(KK_CELL / 4) * cs + 2, cs - 4, cs - 4); ctx.restore();
    box(ctx, cx, cy, S, S, 0, null, "rgba(15,23,42,0.3)", 1);

    // the plane: pooled keys drift to the middle, the output drifts off
    const P = wide ? plane(cx + S + 40, 30, 300, h - 60, OUT_B) : plane(cx + S + 12, 30, w - cx - S - 28, S + 6, OUT_B);
    ctx.save(); ctx.beginPath(); ctx.rect(P.X(OUT_B[0]), P.Y(OUT_B[3]), (OUT_B[1] - OUT_B[0]) * P.k, (OUT_B[3] - OUT_B[2]) * P.k); ctx.clip();
    paper(ctx, P, 1);
    X.forEach((v, j) => disc(ctx, P.X(v[0]), P.Y(v[1]), 3.5, rgba(KIND_DOT[KIND[j]], 0.45)));
    L.keys.forEach((v, gi) => { ctx.save(); ctx.fillStyle = k < 16 ? `rgba(${TINTS[gi % TINTS.length]},0.9)` : KIND_DOT[KIND[gi]]; ctx.fillRect(P.X(v[0]) - 4.5, P.Y(v[1]) - 4.5, 9, 9); ctx.restore(); });
    ctx.restore();
    text(ctx, T.lum, P.X(OUT_B[1]) - 2, P.Y(0) + 11, MUTED, 11, "right", 600);
    text(ctx, T.red, P.X(0) + 5, P.Y(OUT_B[3]) + 9, MUTED, 11, "left", 600);
    ctx.save(); ctx.strokeStyle = CHIP; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(P.X(CROP_OUT[0]), P.Y(CROP_OUT[1]), 11, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    seg(ctx, P.X(CROP_OUT[0]), P.Y(CROP_OUT[1]), P.X(L.out[0]), P.Y(L.out[1]), rgba(TABLE, 0.6), 1.5, [3, 3]);
    disc(ctx, P.X(L.out[0]), P.Y(L.out[1]), 6.5, TABLE, "#ffffff", 1.5);

    // readouts
    const rows: [string, string, string][] = [
      [T.kkKey, pct(L.w[kkG]), kkG === top ? COL.q : RED],
      [T.top, `${pct(L.w[top])}${top === kkG ? ` (${T.names.kkak})` : ""}`, INK],
      [T.err, fmt(L.err), L.err > 0.01 ? RED : CHIP],
    ];
    if (wide) {
      const x0 = P.X(OUT_B[1]) + 26;
      rows.forEach(([a, b, col], i) => { text(ctx, a, x0, cy + 10 + i * 56, MUTED, 12, "left", 700); text(ctx, b, x0, cy + 34 + i * 56, col, 19, "left", 800); });
      disc(ctx, x0 + 6, cy + 10 + 3 * 56, 5.5, TABLE); text(ctx, T.lin, x0 + 18, cy + 10 + 3 * 56, INK, 12, "left", 700);
      ctx.save(); ctx.strokeStyle = CHIP; ctx.lineWidth = 2; ctx.setLineDash([3, 2]); ctx.beginPath(); ctx.arc(x0 + 6, cy + 32 + 3 * 56, 6, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      text(ctx, T.exact, x0 + 18, cy + 32 + 3 * 56, INK, 12, "left", 700);
    } else {
      const y0 = cy + S + 24;
      rows.forEach(([a, b, col], i) => { text(ctx, a, 16, y0 + i * 22, MUTED, 12, "left", 700); text(ctx, b, w - 16, y0 + i * 22, col, 13.5, "right", 800); });
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={330}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.k} <b>{LIN_KS[ki]}</b></span>
        <input type="range" min={0} max={LIN_KS.length - 1} step={1} value={ki} onChange={(ev) => setKi(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06a · Share K, V heads: MHA, GQA, MQA                                */
/* ------------------------------------------------------------------ */

export function HeadsFig() {
  const T = attnFig.heads;
  const [kvi, setKvi] = useState(0);
  const prev = useRef({ H: KV_STEPS[0], from: KV_STEPS[0], t0: -10 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100) return;
    const wide = w >= 620, H = KV_STEPS[kvi], Q = 32, R = prev.current;
    if (R.H !== H) { R.from = R.H; R.H = H; R.t0 = t; }
    const e = f.reduce ? 1 : ease((t - R.t0) / 0.7);
    const pw = (w - 32) / Q, qy = wide ? 58 : 50, ky = wide ? 150 : 128, bh = wide ? 26 : 22;
    const center = (i: number, hh: number) => { const gs = Q / hh, g = Math.floor(i / gs); return 16 + (g + 0.5) * gs * pw; };
    tag(ctx, T.q, 16, qy - 16, COL.q, 12.5, "left", 800);
    tag(ctx, `${T.kvRow} ${H}개`, 16, ky + bh + 16, TABLE, 12.5, "left", 800);
    tag(ctx, T.names[H], w - 16, qy - 16, INK, wide ? 16 : 14, "right", 800);
    for (let i = 0; i < Q; i++) {
      const x = 16 + i * pw, cxq = x + pw / 2, cxk = lerp(center(i, R.from), center(i, H), e);
      seg(ctx, cxq, qy + bh, cxk, ky, rgba(INK, 0.35), 1.2);
      box(ctx, x + 1.5, qy, pw - 3, bh, 3, rgba(COL.q, 0.85));
    }
    const gs = Q / H;
    for (let g = 0; g < H; g++) box(ctx, 16 + g * gs * pw + 1.5, ky, gs * pw - 3, bh, 3, rgba(TABLE, 0.55 + 0.3 * e));

    // what one token and one sequence keep, and the intensity
    const m = withKv(H), per = kvPerToken(m), seq = cacheBytes(m, DEC_CTX), inten = 32 / H;
    const ry = ky + bh + (wide ? 54 : 46);
    const cols: [string, string, string][] = [[T.perToken, bytes(per), TABLE], [T.perSeq, bytes(seq), TABLE], [T.intensity, `${inten}`, COL.q]];
    if (wide) cols.forEach(([a, b, col], i) => { const x = 16 + i * ((w - 32) / 3); text(ctx, a, x, ry, MUTED, 12, "left", 700); text(ctx, b, x, ry + 24, col, 20, "left", 800); });
    else cols.forEach(([a, b, col], i) => { text(ctx, a, 16, ry + i * 22, MUTED, 12, "left", 700); text(ctx, b, w - 16, ry + i * 22, col, 13.5, "right", 800); });

    // bytes one decoding step reads
    const sb = stepBytes(m, DEC_CTX, DEC_BATCH), maxB = stepBytes(withKv(32), DEC_CTX, DEC_BATCH), by = wide ? h - 44 : h - 62, bw = w - 32;
    tag(ctx, T.read, 16, by - 14, INK, 12.5, "left", 800);
    box(ctx, 16, by, bw, 22, 3, "rgba(15,23,42,0.05)", "rgba(15,23,42,0.25)", 1);
    const ww = (weightBytes / maxB) * bw;
    box(ctx, 16, by, ww, 22, 3, "rgba(31,36,48,0.45)");
    text(ctx, `${T.weights} ${bytes(weightBytes)}`, 16 + ww / 2, by + 11, "#ffffff", wide ? 12 : 11, "center", 800);
    const cw = (cacheBytes(m, DEC_CTX) / maxB) * bw;
    for (let s = 0; s < DEC_BATCH; s++) { ctx.save(); ctx.fillStyle = rgba(TABLE, s % 2 ? 0.55 : 0.85); ctx.fillRect(16 + ww + s * cw, by, cw, 22); ctx.restore(); }
    const cacheTxt = `${T.cache} ${bytes(DEC_BATCH * cacheBytes(m, DEC_CTX))}`;
    if (DEC_BATCH * cw > textWidth(ctx, cacheTxt, 12, 800) + 12) text(ctx, cacheTxt, 16 + ww + (DEC_BATCH * cw) / 2, by + 11, "#ffffff", 12, "center", 800);
    else tag(ctx, cacheTxt, 16 + ww + DEC_BATCH * cw + 6, by + 11, TABLE, 12, "left", 800);
    tag(ctx, `${T.step} ${fmt((sb / GPU.bw) * 1e3, 1)}ms`, w - 16, wide ? by - 14 : by + 38, COL.q, 12.5, "right", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={356} hm={372}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.kv} <b>{KV_STEPS[kvi]}</b></span>
        <input type="range" min={0} max={KV_STEPS.length - 1} step={1} value={kvi} onChange={(ev) => setKvi(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06b · The cache against context length                               */
/* ------------------------------------------------------------------ */

const LM_COL: Record<string, string> = { llama2: RED, llama3: TABLE, mistral: PROB, mqa: CHIP };
const GiB = 1024 ** 3;

export function CacheFig() {
  const T = attnFig.cache;
  const [lg, setLg] = useState(15);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100) return;
    const wide = w >= 620, n = 2 ** lg;
    const P = wide ? { x0: 70, x1: Math.round(w * 0.62), y0: 30, y1: h - 46 } : { x0: 50, x1: w - 16, y0: 26, y1: 250 };
    const Xn = logMap(1024, 131072, P.x0, P.x1), Yb = logMap(GiB / 64, 128 * GiB, P.y1, P.y0);
    seg(ctx, P.x0, P.y1, P.x1, P.y1, "rgba(31,36,48,0.5)", 1); seg(ctx, P.x0, P.y0, P.x0, P.y1, "rgba(31,36,48,0.5)", 1);
    [1024, 4096, 16384, 65536, 131072].forEach((v) => axisText(ctx, `${v / 1024}K`, Xn(v), P.y1 + 12));
    [GiB / 32, GiB / 2, 8 * GiB, 64 * GiB].forEach((v) => axisText(ctx, bytes(v), P.x0 - 5, Yb(v), "right"));
    if (wide) axisText(ctx, T.axisX, (P.x0 + P.x1) / 2, P.y1 + 28);
    seg(ctx, P.x0, Yb(GPU.mem), P.x1, Yb(GPU.mem), "rgba(31,36,48,0.55)", 1.5, [6, 4]);
    tag(ctx, T.gpu, P.x0 + 6, Yb(GPU.mem) - 10, INK, 11.5, "left", 700);
    LMS.forEach((m) => {
      const col = LM_COL[m.key];
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let i = 0; i <= 70; i++) { const v = 2 ** lerp(10, 17, i / 70), x = Xn(v), y = Yb(cacheBytes(m, v)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke(); ctx.restore();
      if (m.trained < 131072) { const x = Xn(m.trained); disc(ctx, x, Yb(cacheBytes(m, m.trained)), 3.5, "#ffffff", col, 1.5); }
    });
    const hx = Xn(n);
    seg(ctx, hx, P.y0, hx, P.y1, rgba(COL.q, 0.6), 1.5, [4, 3]);
    LMS.forEach((m) => disc(ctx, hx, Yb(cacheBytes(m, n)), 5, LM_COL[m.key], "#ffffff", 1.5));
    grip(ctx, hx, P.y1 - 10, COL.q, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, hx + 18, P.y1 - 26, COL.q, 12, "left", 700);
    f.add({ id: "ctx", x: (P.x0 + P.x1) / 2, y: (P.y0 + P.y1) / 2, w: P.x1 - P.x0 + 24, hh: P.y1 - P.y0, move: (px) => {
      const v = clamp(lerp(10, 17, (px - P.x0) / (P.x1 - P.x0)), 10, 17); setLg(Math.round(v * 4) / 4);
    } });

    // readouts
    const x0 = wide ? P.x1 + 36 : 16, y0 = wide ? 40 : P.y1 + 44, ctxTxt = n >= 1024 ? `${fmt(n / 1024, n % 1024 ? 1 : 0)}K` : `${n}`;
    text(ctx, `${T.ctx} ${ctxTxt}`, x0, y0 - (wide ? 6 : 10), COL.q, 14, "left", 800);
    LMS.forEach((m, i) => {
      const yy = y0 + 20 + i * (wide ? 50 : 40), out = !m.window && n > m.trained;
      text(ctx, T.names[m.key], x0, yy, LM_COL[m.key], 12, "left", 800);
      text(ctx, `${bytes(cacheBytes(m, n))}${out ? `  · ${T.outside}` : ""}`, x0, yy + 20, out ? MUTED : INK, wide ? 15 : 13, "left", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={470}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.ctx} <b>{comma(2 ** lg)}</b></span>
        <input type="range" min={10} max={17} step={0.25} value={lg} onChange={(ev) => setLg(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · A map: what each method leaves of compute and memory            */
/* ------------------------------------------------------------------ */

const EXACT: Record<MethodKey, boolean> = { flash: true, window: false, sparse: false, linformer: false, linear: false, gqa: false };
const M_COL: Record<MethodKey, string> = { flash: CHIP, window: COL.q, sparse: "#9a6b3f", linformer: "#0e7fc7", linear: PROB, gqa: TABLE };
const FLOOR = 1e-5;

export function MapFig() {
  const T = attnFig.map;
  const [si, setSi] = useState(1);
  const [sel, setSel] = useState<MethodKey>("flash");
  const pos = useRef<Record<string, { x: number; y: number; a: number }>>({});
  const last = useRef(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100) return;
    const wide = w >= 620, s = SITUATIONS[si], R = chooseRows(s);
    const dt = clamp(t - last.current, 0, 0.1); last.current = t;
    const P = wide ? { x0: 84, x1: Math.round(w * 0.6), y0: 34, y1: h - 50 } : { x0: 58, x1: w - 24, y0: 30, y1: 300 };
    const Xc = (v: number) => P.x0 + v * (P.x1 - P.x0), Ym = logMap(FLOOR, 1, P.y1, P.y0);
    // grid and axes
    [0, 0.5, 1].forEach((v) => { seg(ctx, Xc(v), P.y0, Xc(v), P.y1, "rgba(15,23,42,0.07)", 1); axisText(ctx, `${v * 100}%`, Xc(v), P.y1 + 12); });
    [1, 1e-1, 1e-2, 1e-3, 1e-4, 1e-5].forEach((v) => { seg(ctx, P.x0, Ym(v), P.x1, Ym(v), "rgba(15,23,42,0.07)", 1); axisText(ctx, v >= 1e-2 ? `${v * 100}%` : `${fmt(v * 100, v >= 1e-3 ? 1 : v >= 1e-4 ? 2 : 3)}%`, P.x0 - 6, Ym(v), "right"); });
    axisText(ctx, T.axisX, (P.x0 + P.x1) / 2, P.y1 + 30);
    if (wide) { ctx.save(); ctx.translate(16, (P.y0 + P.y1) / 2); ctx.rotate(-Math.PI / 2); axisText(ctx, T.axisY, 0, 0); ctx.restore(); }
    else axisText(ctx, T.axisY, 16, 12, "left");
    // dots, easing toward their targets
    const targets: { key: MethodKey; x: number; y: number; zero: boolean }[] = [];
    R.rows.forEach((r) => {
      if (r.compute === null || r.memory === null) return;
      const mem = r.memory / R.baseMemory;
      targets.push({ key: r.key, x: r.compute, y: Math.max(FLOOR, mem), zero: mem <= 0 });
    });
    const k = f.reduce ? 1 : 1 - Math.exp(-dt * 7);
    (Object.keys(EXACT) as MethodKey[]).forEach((key) => {
      const tg = targets.find((q) => q.key === key), p = pos.current[key] ?? (pos.current[key] = { x: tg?.x ?? 1, y: tg?.y ?? 1, a: 0 });
      if (tg) { p.x = lerp(p.x, tg.x, k); p.y = Math.exp(lerp(Math.log(p.y), Math.log(tg.y), k)); }
      p.a = lerp(p.a, tg ? 1 : 0, k);
    });
    // labels dodge vertically
    const placed: { key: MethodKey; px: number; py: number; ly: number }[] = (Object.keys(EXACT) as MethodKey[])
      .filter((key) => pos.current[key].a > 0.05)
      .map((key) => ({ key, px: Xc(pos.current[key].x), py: Ym(pos.current[key].y), ly: Ym(pos.current[key].y) }))
      .sort((a, b) => a.py - b.py);
    for (let i = 1; i < placed.length; i++) for (let j = 0; j < i; j++) {
      const a = placed[j], b = placed[i];
      if (Math.abs(a.px - b.px) < 150 && b.ly - a.ly < 17) b.ly = a.ly + 17;
    }
    placed.forEach(({ key, px, py, ly }) => {
      const p = pos.current[key], col = M_COL[key], on = key === sel;
      ctx.save(); ctx.globalAlpha = p.a;
      if (EXACT[key]) disc(ctx, px, py, on ? 9 : 7.5, col, "#ffffff", 1.5);
      else disc(ctx, px, py, on ? 8.5 : 7, "#ffffff", col, on ? 3.2 : 2.6);
      const zero = targets.find((q) => q.key === key)?.zero, name = `${key === "window" && s.decode ? T.windowGen : T.methods[key]}${zero ? ` (${T.zero})` : ""}`, right = wide ? px < P.x1 - 150 : px < P.x0 + (P.x1 - P.x0) * 0.55;
      const lx = right ? px + 14 : px - 14;
      if (Math.abs(ly - py) > 3) seg(ctx, px, py, lx, ly, rgba(col, 0.5), 1);
      tag(ctx, name, lx, ly, col, on ? 13 : 12, right ? "left" : "right", on ? 800 : 700);
      ctx.restore();
      f.add({ id: key, x: px, y: py, r: 16, tap: () => setSel(key) });
    });
    // legend
    const lgx = wide ? P.x1 + 40 : 16, lgy = wide ? 40 : P.y1 + 48;
    disc(ctx, lgx + 6, lgy, 6.5, INK, "#ffffff", 1.5); text(ctx, T.exact, lgx + 18, lgy, INK, 12, "left", 700);
    disc(ctx, lgx + 120 + 6, lgy, 6, "#ffffff", INK, 2.4); text(ctx, T.approx, lgx + 120 + 18, lgy, INK, 12, "left", 700);
    // baseline of the situation
    const base = s.decode ? [[T.base.cache, bytes(R.baseMemory)]] : [[T.base.share, share(quadShare(s.N))], [s.train ? T.base.tables : T.base.layer, bytes(R.baseMemory)]];
    base.forEach(([a, b], i) => { text(ctx, a, lgx, lgy + 32 + i * 22, MUTED, 12, "left", 700); text(ctx, b, wide ? w - 16 : w - 16, lgy + 32 + i * 22, INK, 13, "right", 800); });
    // what the selected method gives up
    const ly0 = lgy + 32 + base.length * 22 + 16, selRow = R.rows.find((r) => r.key === sel), shown = selRow && selRow.compute !== null && selRow.memory !== null;
    const nm = sel === "window" && s.decode ? T.windowGen : T.methods[sel];
    text(ctx, nm, lgx, ly0, M_COL[sel], 14, "left", 800);
    if (shown && selRow) text(ctx, `${T.cShort} ${share(selRow.compute ?? 0)} · ${T.mShort} ${selRow.memory && selRow.memory > 0 ? share(selRow.memory / R.baseMemory) : T.zero}`, w - 16, ly0, INK, 12, "right", 700);
    text(ctx, T.loseLabel, lgx, ly0 + 24, MUTED, 12, "left", 700);
    wrap(ctx, T.loses[sel], w - lgx - 16, 12.5).forEach((ln, i) => text(ctx, ln, lgx, ly0 + 46 + i * 19, INK, 12.5, "left", 700));
    if (f.fresh) tag(ctx, T.tap, wide ? lgx : 16, h - 18, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={530}>
      <Seg label={T.situation} value={si} options={[0, 1, 2, 3] as const} names={(o) => T.names[SITUATIONS[o].key]} onChange={setSi} />
    </Figure>
  );
}
