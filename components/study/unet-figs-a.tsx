"use client";

/** U-Net 01–04 as an essay: the 8×8 scallion crop of the 국밥 photo, one scallion cell ①, followed from one number to two, down and up, across the skip and through training. */

import { useEffect, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { INK, MUTED, chip, clamp, disc, ease, fmt, grip, lerp, rgba, seg, tag, text, textWidth, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { unetFig } from "./unet-essay-copy";
import {
  C, JIT, S_OF, TRACK_IDX, UB, U_OF, answerCells, box, cellsOf, clipLine, drawCrop, f2, greenOf, inkOn, marker, pc, pin, probCells, tintCatSide, useImage, uvAxes, uvPlane,
  type UVPlane,
} from "./unet-figs-kit";
import {
  CUT, DENSE_STEPS, P1, P2, PHOTO8, RULES, TRAIN_LAST, TRUTH8, UP8, WN, cutAt, decide, grow, lineRule, pixelLoss, pool, sigmoid, train, type Rule, type Source,
} from "./unet-walk-math";
import type { Ctx } from "./kit";

const D1 = pool(PHOTO8), D2 = pool(D1), UP4 = grow(D2, 2);
const isCat = (i: number) => TRUTH8.d[i] === 1;
/** Pooled values are means of two-decimal numbers, so they are shown to three decimals (0.275, not 0.28). */
const f3 = (v: number) => (Math.round(v * 1000 + 1e-9) / 1000).toFixed(3);

/** Dots of the 64 pixels at plane positions; tracked pixels as numbered pins ringed in their answer colour. */
function dots(ctx: Ctx, pos: (i: number) => [number, number], r: (i: number) => number = () => 4.6, ring?: (i: number) => string | null) {
  for (let i = 0; i < 64; i++) {
    if (TRACK_IDX.includes(i)) continue;
    const [x, y] = pos(i);
    disc(ctx, x, y, r(i), rgba(isCat(i) ? C.cat : C.bg, isCat(i) ? 0.85 : 0.6), "#ffffff", 1);
    const rg = ring?.(i);
    if (rg) disc(ctx, x, y, r(i) + 2.5, null, rg, 2);
  }
  TRACK_IDX.forEach((i, k) => {
    const [x, y] = pos(i), rr = Math.max(10.5, r(i) + 2);
    disc(ctx, x, y, rr, isCat(i) ? C.cat : C.bg, "#ffffff", 1.5);
    const rg = ring?.(i);
    if (rg) disc(ctx, x, y, rr + 2.5, null, rg, 2);
    pin(ctx, x, y, k, 7.5);
  });
}

/* ------------------------------------------------------------------ */
/* 01 · one number per pixel: drag the cut                              */
/* ------------------------------------------------------------------ */

export function CutFig() {
  const T = unetFig.cut;
  const [mode, setMode] = useState<0 | 1>(0);
  const cut = useRef(CUT.own);
  const st = useRef({ k: 0, last: 0 });
  const img = useImage();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const A = st.current, dt = clamp(t - A.last, 0, 0.1);
    A.last = t;
    A.k = f.reduce ? mode : A.k + (mode - A.k) * Math.min(1, dt * 5);
    if (Math.abs(A.k - mode) < 0.002) A.k = mode;
    const exact = mode === 0 ? PHOTO8.d : UP8.d;
    const mask = { n: WN, d: exact.map((v) => (v > cut.current ? 1 : 0)) };
    const wrong = mask.d.filter((v, i) => v !== TRUTH8.d[i]).length;
    const wide = w >= 620;
    const S = wide ? 168 : Math.floor((w - 52) / 2);
    const cx = wide ? 20 : 16, ax = wide ? w - 20 - S : w - 16 - S, py = wide ? 44 : 36;
    tag(ctx, T.crop, cx, py - 16, MUTED, 12, "left", 700);
    drawCrop(ctx, img.current, cx, py, S);
    [0, 1, 2].forEach((i) => marker(ctx, cx, py, S, i));
    tag(ctx, T.answer, ax, py - 16, MUTED, 12, "left", 700);
    answerCells(ctx, mask, TRUTH8, ax, py, S);
    TRACK_IDX.forEach((i) => box(ctx, ax + (i % WN) * (S / WN) + 1, py + Math.floor(i / WN) * (S / WN) + 1, S / WN - 2, S / WN - 2, INK, 1.4));

    // the strip: every pixel at its number, the cut across it
    const sx = wide ? cx + S + 46 : 26, sw = wide ? ax - 46 - sx : w - 52;
    const top = wide ? 62 : py + S + 62, bh = wide ? 128 : 84, axisY = top + bh + 14;
    const V0 = 0, V1 = 0.9, X = (v: number) => sx + ((v - V0) / (V1 - V0)) * sw, V = (px: number) => V0 + ((px - sx) / sw) * (V1 - V0);
    const cX = X(cut.current);
    ctx.save();
    ctx.fillStyle = rgba(C.cat, 0.07); ctx.fillRect(cX, top - 6, sx + sw - cX, bh + 12);
    ctx.restore();
    seg(ctx, sx, axisY, sx + sw, axisY, "rgba(15,23,42,0.35)", 1);
    for (let v = 0; v <= V1 + 1e-9; v += 0.2) { seg(ctx, X(v), axisY, X(v), axisY + 4, "rgba(15,23,42,0.35)", 1); text(ctx, v.toFixed(1), X(v), axisY + 14, MUTED, 10.5, "center", 500); }
    // the axis name sits at the end of the strip, or at its start when the cut's own label is near the end
    const nameRight = X(cut.current) < sx + sw - 150;
    tag(ctx, A.k < 0.5 ? T.own : T.wide, nameRight ? sx + sw : sx, axisY + 32, A.k < 0.5 ? C.skip : C.up, 12, nameRight ? "right" : "left", 700);
    const val = (i: number) => lerp(PHOTO8.d[i], UP8.d[i], ease(A.k));
    dots(ctx, (i) => [X(val(i)), top + bh / 2 + JIT[i][1] * (bh / 2 - 8)], () => (wide ? 4.6 : 4), (i) => ((exact[i] > cut.current ? 1 : 0) !== TRUTH8.d[i] ? C.fp : null));
    // cut line and its grip
    seg(ctx, cX, top - 12, cX, axisY, INK, 2);
    tag(ctx, T.catSide, cX + 8, top - 22, C.cat, 11.5, "left", 700);
    tag(ctx, T.bgSide, cX - 8, top - 22, MUTED, 11.5, "right", 700);
    grip(ctx, cX, axisY, INK, t, f.fresh && !f.reduce);
    tag(ctx, `${T.cutAt} ${cut.current.toFixed(2)}`, cX, axisY + 32, INK, 12, cX > sx + sw - 90 ? "right" : cX < sx + 90 ? "left" : "center", 700);
    if (f.fresh) tag(ctx, T.hint, cX, top - 42, rgba(INK, 0.85), 12, "center", 600);
    f.add({ id: "cut", x: cX, y: (top + axisY) / 2, w: 34, hh: axisY - top + 40, move: (px) => { cut.current = Math.round(clamp(V(px), 0.02, 0.88) * 100) / 100; } });

    // how many are wrong
    const msg = `${T.wrong} ${wrong}`;
    tag(ctx, msg, wide ? ax + S / 2 : w / 2, wide ? py + S + 30 : h - 22, wrong === 0 ? C.cat : C.fp, wide ? 18 : 16, "center", 800);
    if (wide) tag(ctx, T.legend, sx, axisY + 58, MUTED, 11, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={310} hm={440}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.by}>
        <span>{T.by}</span>
        {[T.own, T.wide].map((name, i) => <button key={name} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i as 0 | 1)}>{name}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · two numbers per pixel: the plane, and what squashing it loses   */
/* ------------------------------------------------------------------ */

export function PlaneFig() {
  const T = unetFig.plane;
  const [mode, setMode] = useState<0 | 1 | 2>(2);
  const st = useRef({ ku: 1, ks: 1, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const A = st.current, dt = clamp(t - A.last, 0, 0.1), rate = Math.min(1, dt * 5);
    A.last = t;
    const tu = mode === 1 ? 0 : 1, ts = mode === 0 ? 0 : 1;
    A.ku = f.reduce ? tu : A.ku + (tu - A.ku) * rate;
    A.ks = f.reduce ? ts : A.ks + (ts - A.ks) * rate;
    const wide = w >= 620;
    const P = wide ? uvPlane(70, 22, w * 0.6 - 90, h - 74) : uvPlane(56, 18, w - 74, 250);
    uvAxes(ctx, P, T.xName, T.yName);
    const ku = ease(A.ku), ks = ease(A.ks);
    const jit = (i: number) => { const k = TRACK_IDX.indexOf(i); return k === 0 ? [-0.9, 0.9] : k === 1 ? [0.9, -0.9] : JIT[i]; };
    const pos = (i: number): [number, number] => [
      lerp(P.x + 20, P.X(U_OF(i)), ku) + jit(i)[0] * (3 + 14 * (1 - ku)),
      lerp(P.y + P.h - 20, P.Y(S_OF(i)), ks) + jit(i)[1] * (3 + 14 * (1 - ks)),
    ];
    dots(ctx, pos);
    // readouts
    const x0 = wide ? w * 0.6 + 10 : 18, y0 = wide ? 52 : P.y + P.h + 60, rh = wide ? 34 : 28;
    tag(ctx, T.pairs, x0, y0 - 24, INK, 13, "left", 800);
    TRACK_IDX.forEach((i, k) => {
      const y = y0 + k * rh;
      pin(ctx, x0 + 9, y, k, 8.5);
      const a = `${f3(U_OF(i))}`, b = `${f2(S_OF(i))}`;
      const ca = mode === 1 ? "rgba(15,23,42,0.25)" : C.up, cb = mode === 0 ? "rgba(15,23,42,0.25)" : C.skip;
      tag(ctx, "(", x0 + 26, y, MUTED, 14, "left", 600);
      tag(ctx, a, x0 + 34, y, ca, 14, "left", 800);
      const wa = textWidth(ctx, a, 14, 800);
      tag(ctx, ",", x0 + 36 + wa, y, MUTED, 14, "left", 600);
      tag(ctx, b, x0 + 46 + wa, y, cb, 14, "left", 800);
      tag(ctx, ")", x0 + 48 + wa + textWidth(ctx, b, 14, 800), y, MUTED, 14, "left", 600);
      tag(ctx, T.names[k], x0 + (wide ? 150 : 150), y, MUTED, 12, "left", 600);
    });
    const sy = y0 + 3 * rh + 6;
    tag(ctx, T.say[mode], x0, sy, mode === 2 ? C.cat : C.fp, 12.5, "left", 700);
    const ly = sy + (wide ? 34 : 26);
    disc(ctx, x0 + 6, ly, 5, rgba(C.cat, 0.85)); tag(ctx, T.catDot, x0 + 16, ly, MUTED, 11.5, "left", 600);
    const lx = x0 + 26 + textWidth(ctx, T.catDot, 11.5, 600) + 14;
    disc(ctx, lx, ly, 5, rgba(C.bg, 0.6)); tag(ctx, T.bgDot, lx + 10, ly, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.use}>
        <span>{T.use}</span>
        {T.modes.map((name, i) => <button key={name} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i as 0 | 1 | 2)}>{name}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · down twice and back up: scrub, and watch ① and ② merge          */
/* ------------------------------------------------------------------ */

const STOPS = [PHOTO8, grow(D1, 2), grow(D2, 4), grow(D2, 4)];
/** The value at pixel i after `t` of the trip (0 photo, 1 pooled once, 2 pooled twice, 3 copied back up). */
const tripAt = (i: number, t: number) => (t <= 1 ? lerp(STOPS[0].d[i], STOPS[1].d[i], ease(t)) : t <= 2 ? lerp(STOPS[1].d[i], STOPS[2].d[i], ease(t - 1)) : STOPS[3].d[i]);
const IDX1 = P1[0] * WN + P1[1], IDX2 = P2[0] * WN + P2[1];

export function MergeFig() {
  const T = unetFig.merge;
  const tt = useRef(0);
  const play = useRef<{ on: boolean; t0: number; want: number; seen: number }>({ on: false, t0: 0, want: 0, seen: 0 });
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.45);
  useEffect(() => { if (inView && play.current.want === 0) play.current.want = 1; }, [inView]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const Pl = play.current;
    if (Pl.want !== Pl.seen) { Pl.seen = Pl.want; Pl.on = true; Pl.t0 = t; tt.current = 0; }
    if (Pl.on) {
      tt.current = f.reduce ? 3 : clamp((t - Pl.t0) / 4.2, 0, 1) * 3;
      if (tt.current >= 3) Pl.on = false;
    }
    const tv = tt.current, wide = w >= 620;
    const S = wide ? Math.min(h - 66, 290) : Math.min(230, w - 60), mx = wide ? 40 : (w - S) / 2, my = 36, c = S / WN;
    const stage = Math.min(3, Math.round(tv));
    tag(ctx, `${T.map} · ${T.stages[stage]}`, mx, my - 16, MUTED, 12, "left", 700);
    cellsOf(ctx, WN, mx, my, S, (r, k) => greenOf(tripAt(r * WN + k, tv)), 0);
    // grid lines: fine lines fade on the way down, all come back on the way up (the colours do not)
    const lineA = (i: number) => {
      if (i === 4) return 1;
      if (tv > 2) return ease(tv - 2);
      if (i % 2 === 1) return 1 - ease(tv);
      return tv <= 1 ? 1 : 1 - ease(tv - 1);
    };
    for (let i = 1; i < WN; i++) {
      const a = lineA(i) * 0.5;
      if (a < 0.01) continue;
      seg(ctx, mx + i * c, my, mx + i * c, my + S, `rgba(255,255,255,${a})`, 1.2);
      seg(ctx, mx, my + i * c, mx + S, my + i * c, `rgba(255,255,255,${a})`, 1.2);
    }
    box(ctx, mx, my, S, S, C.frame);
    // values at the stops
    const near = (s: number) => clamp(1 - Math.abs(tv - s) / 0.35, 0, 1);
    const showVals = (m: { n: number; d: number[] }, a: number, size: number) => {
      if (a <= 0) return;
      const cc = S / m.n;
      ctx.save(); ctx.globalAlpha = a;
      m.d.forEach((v, i) => text(ctx, f3(v), mx + (i % m.n + 0.5) * cc, my + (Math.floor(i / m.n) + 0.5) * cc, inkOn(v), size, "center", 700));
      ctx.restore();
    };
    showVals(D1, near(1), wide ? 14 : 12);
    showVals(D2, near(2), wide ? 20 : 17);
    [IDX1, IDX2].forEach((i) => {
      const a = Math.max(near(0), tv > 2.5 ? ease((tv - 2.5) * 2) : 0);
      if (a <= 0) return;
      const v = tripAt(i, tv);
      ctx.save(); ctx.globalAlpha = a;
      text(ctx, tv > 2.5 ? f3(v) : f2(v), mx + (i % WN + 0.5) * c, my + (Math.floor(i / WN) + 0.5) * c + (wide ? 8 : 7), inkOn(v), wide ? 11.5 : 9, "center", 700);
      ctx.restore();
    });
    // the block that ① now belongs to: its own cell, then its 2×2 block, then its 4×4 quarter
    const size = tv <= 1 ? lerp(1, 2, ease(tv)) : tv <= 2 ? lerp(2, 4, ease(tv - 1)) : 4;
    const o2 = [P1[0] - (P1[0] % 2), P1[1] - (P1[1] % 2)], o4 = [P1[0] - (P1[0] % 4), P1[1] - (P1[1] % 4)];
    const org = tv <= 1 ? [lerp(P1[0], o2[0], ease(tv)), lerp(P1[1], o2[1], ease(tv))] : tv <= 2 ? [lerp(o2[0], o4[0], ease(tv - 1)), lerp(o2[1], o4[1], ease(tv - 1))] : o4;
    const bx = mx + org[1] * c, by = my + org[0] * c;
    const fa = tv > 2 ? 1 - ease(tv - 2) : 1;
    if (fa > 0.02) box(ctx, bx, by, size * c, size * c, rgba(C.up, fa), 3);
    if (tv > 2) [P1, P2].forEach(([r, k]) => box(ctx, mx + k * c + 1.5, my + r * c + 1.5, c - 3, c - 3, rgba(C.up, ease(tv - 2)), 3));
    [0, 1].forEach((k) => { const [r, q] = k ? P2 : P1; pin(ctx, mx + q * c + 9, my + r * c + 9, k, 7); });

    // the chart of the numbers at ① and ②
    const gx = wide ? mx + S + 70 : 40, gw = wide ? w - gx - 46 : w - 72, gy = wide ? 54 : my + S + 50, gh = wide ? h - 150 : 128;
    const GX = (s: number) => gx + (s / 3) * gw, GY = (v: number) => gy + gh - (v / 0.9) * gh;
    tag(ctx, T.chart, gx - 8, gy - 22, INK, 13, "left", 800);
    for (let v = 0; v <= 0.9001; v += 0.2) { seg(ctx, gx, GY(v), gx + gw, GY(v), "rgba(15,23,42,0.07)", 1); text(ctx, v.toFixed(1), gx - 8, GY(v), MUTED, 10.5, "right", 500); }
    seg(ctx, gx, gy + gh, gx + gw, gy + gh, "rgba(15,23,42,0.35)", 1);
    T.stages.forEach((s, k) => {
      seg(ctx, GX(k), gy + gh, GX(k), gy + gh + 4, "rgba(15,23,42,0.35)", 1);
      const al = k === 0 ? "left" : k === 3 ? "right" : "center";
      tag(ctx, wide ? s : T.short[k], GX(k) + (k === 0 ? -4 : k === 3 ? 4 : 0), gy + gh + 26, k === stage ? INK : MUTED, wide ? 12 : 11, al, k === stage ? 800 : 600);
    });
    const series: [number, string][] = [[IDX2, "#5b6474"], [IDX1, C.up]];
    series.forEach(([i, col]) => {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.beginPath();
      for (let s = 0; s <= 3.0001; s += 0.05) { const x = GX(s), y = GY(tripAt(i, s)); if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke(); ctx.restore();
    });
    const curX = GX(tv);
    seg(ctx, curX, gy - 6, curX, gy + gh, "rgba(15,23,42,0.45)", 1.2, [4, 4]);
    const v1 = tripAt(IDX1, tv), v2 = tripAt(IDX2, tv);
    disc(ctx, curX, GY(v2), 5, "#5b6474", "#ffffff", 1.5);
    disc(ctx, curX, GY(v1), 5, C.up, "#ffffff", 1.5);
    const right = curX > gx + gw - 80, al = right ? "right" : "left", dx = right ? -12 : 12;
    if (Math.abs(GY(v1) - GY(v2)) > 16) {
      tag(ctx, `① ${tv > 0.05 ? f3(v1) : f2(v1)}`, curX + dx, GY(v1), C.up, 13, al, 800);
      tag(ctx, `② ${tv > 0.05 ? f3(v2) : f2(v2)}`, curX + dx, GY(v2), "#5b6474", 13, al, 800);
    } else {
      tag(ctx, `①② ${f3(v1)}`, curX + dx, GY(v1) - 14, INK, 13, al, 800);
    }
    grip(ctx, curX, gy + gh, INK, t, f.fresh && !f.reduce && !Pl.on);
    if (f.fresh && !Pl.on) tag(ctx, T.hint, curX + (right ? -18 : 18), gy + gh - 20, rgba(INK, 0.85), 12, al, 600);
    f.add({ id: "scrub", x: gx + gw / 2, y: gy + gh / 2, w: gw + 40, hh: gh + 40, move: (px) => { Pl.on = false; tt.current = clamp(((px - gx) / gw) * 3, 0, 3); } });
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={490} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { play.current.want += 1; }}>{T.play}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · move the dark pixel inside its 2×2 block: the pooled number stays */
/* ------------------------------------------------------------------ */

/** The 2×2 block that holds ①, read row by row, and where ① sits in it. */
const B0 = [P1[0] - (P1[0] % 2), P1[1] - (P1[1] % 2)];
const BLOCK = [0, 1, 2, 3].map((q) => PHOTO8.d[(B0[0] + (q >> 1)) * WN + B0[1] + (q & 1)]);   // 0.79 0.37 / 0.60 0.62
const TIP = (P1[0] - B0[0]) * 2 + (P1[1] - B0[1]);
const arrange = (pos: number) => { const b = [...BLOCK]; [b[TIP], b[pos]] = [b[pos], b[TIP]]; return b; };
const poolOf = (b: number[], max: boolean) => (max ? Math.max(...b) : b.reduce((s, v) => s + v, 0) / 4);

export function WhereFig() {
  const T = unetFig.where;
  const [pos, setPos] = useState(TIP);
  const [max, setMax] = useState(false);
  const [seen, setSeen] = useState<number[]>([TIP]);
  const fade = useRef({ key: "", t0: 0, from: arrange(TIP) });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const F = fade.current, key = String(pos);
    if (F.key !== key) { if (F.key) F.t0 = t; F.key = key; }
    const g = f.reduce ? 1 : ease((t - F.t0) / 0.35), now = arrange(pos);
    const vals = now.map((v, i) => lerp(F.from[i], v, g));
    if (g >= 1) F.from = now;
    const wide = w >= 620;
    const cw = wide ? 66 : 46, B = 2 * cw, pw = wide ? 84 : 56;
    const gap = wide ? (w - 2 * B - pw - 80) / 2 : (w - 2 * B - pw - 24) / 2;
    const x0 = wide ? 40 : 12, xp = x0 + B + gap, x1 = xp + pw + gap, y0 = wide ? 58 : 50;
    const pooled = poolOf(now, max), pf = max ? f2 : f3;   // a maximum keeps two decimals, a mean of four needs three
    tag(ctx, T.block, x0, y0 - 18, MUTED, wide ? 12 : 11, "left", 700);
    tag(ctx, max ? T.maxed : T.pooled, xp + pw / 2, y0 - 18, C.up, wide ? 12 : 11, "center", 700);
    tag(ctx, T.back, x1 + B, y0 - 18, MUTED, wide ? 12 : 11, "right", 700);
    vals.forEach((v, i) => {
      const x = x0 + (i % 2) * cw, y = y0 + Math.floor(i / 2) * cw;
      ctx.fillStyle = greenOf(v); ctx.fillRect(x + 1, y + 1, cw - 2, cw - 2);
      text(ctx, f2(v), x + cw / 2, y + cw / 2, inkOn(v), wide ? 15 : 13, "center", 700);
      if (i === pos) text(ctx, T.tip, x + cw / 2, y + cw / 2 + (wide ? 18 : 14), inkOn(v), 10.5, "center", 700);
      if (i !== pos) f.add({ id: `c${i}`, x: x + cw / 2, y: y + cw / 2, w: cw, hh: cw, tap: () => { setPos(i); setSeen((s) => (s.includes(i) ? s : [...s, i])); } });
    });
    box(ctx, x0, y0, B, B, C.frame);
    if (f.fresh && !f.reduce) {
      const a = 0.35 + 0.35 * Math.sin(t * 3.6);
      [0, 1, 2, 3].filter((i) => i !== pos).forEach((i) => box(ctx, x0 + (i % 2) * cw + 3, y0 + Math.floor(i / 2) * cw + 3, cw - 6, cw - 6, rgba(C.up, a), 2, [4, 3]));
    }
    // pooled
    const py = y0 + (B - pw) / 2;
    seg(ctx, x0 + B + 8, y0 + B / 2, xp - 8, y0 + B / 2, MUTED, 1.4);
    ctx.fillStyle = greenOf(pooled); ctx.fillRect(xp, py, pw, pw);
    box(ctx, xp, py, pw, pw, C.up, 2.5);
    text(ctx, pf(pooled), xp + pw / 2, py + pw / 2, inkOn(pooled), wide ? 20 : 15, "center", 800);
    seg(ctx, xp + pw + 8, y0 + B / 2, x1 - 8, y0 + B / 2, MUTED, 1.4);
    [0, 1, 2, 3].forEach((i) => {
      const x = x1 + (i % 2) * cw, y = y0 + Math.floor(i / 2) * cw;
      ctx.fillStyle = greenOf(pooled); ctx.fillRect(x + 1, y + 1, cw - 2, cw - 2);
      text(ctx, pf(pooled), x + cw / 2, y + cw / 2, inkOn(pooled), wide ? 14 : 11, "center", 700);
    });
    box(ctx, x1, y0, B, B, C.frame);
    // the four places the dark pixel can be, each with its pooled number
    const ty = y0 + B + (wide ? 44 : 44), tc = wide ? 15 : 13, tw = 2 * tc, sp = wide ? 120 : (w - 24) / 4;
    const tx0 = wide ? (w - 4 * sp) / 2 + (sp - tw) / 2 : 12 + (sp - tw) / 2;
    tag(ctx, f.fresh ? T.hint : T.all, w / 2, ty - 14, f.fresh ? C.up : MUTED, wide ? 12 : 11.5, "center", 700);
    [0, 1, 2, 3].forEach((p) => {
      const b = arrange(p), x = tx0 + p * sp, y = ty;
      b.forEach((v, i) => { ctx.fillStyle = greenOf(v); ctx.fillRect(x + (i % 2) * tc, y + Math.floor(i / 2) * tc, tc - 1, tc - 1); });
      box(ctx, x - 2, y - 2, tw + 3, tw + 3, p === pos ? C.up : "rgba(15,23,42,0.18)", p === pos ? 2.2 : 1);
      const done = seen.includes(p);
      tag(ctx, done ? pf(poolOf(b, max)) : "?", x + tw + 4, y + tc, done ? INK : MUTED, wide ? 13 : 11.5, "left", 800);
      f.add({ id: `t${p}`, x: x + tw / 2 + 14, y: y + tc, w: tw + 40, hh: tw + 8, tap: () => { setPos(p); setSeen((s) => (s.includes(p) ? s : [...s, p])); } });
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={300}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.how}>
        <span>{T.how}</span>
        <button type="button" className={!max ? "on" : ""} onClick={() => setMax(false)}>{T.avg}</button>
        <button type="button" className={max ? "on" : ""} onClick={() => setMax(true)}>{T.max}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · the mini U with its skip connection: off, skip only, both      */
/* ------------------------------------------------------------------ */

const VERDICT: Record<Source, ReturnType<typeof decide>> = { below: decide(RULES.below), bridge: decide(RULES.bridge), both: decide(RULES.both) };

/** "logit = 10 × 0.275 + 20 × 0.79 − 15.5 = 3.05" at cell ①, leaving out the number that is not given. */
function ruleLine(r: Rule, u: number, s: number, z: number) {
  const parts: string[] = [];
  const term = (wt: number, v: string, first: boolean) => `${first ? (wt < 0 ? "−" : "") : wt < 0 ? " − " : " + "}${Math.abs(wt)} × ${v}`;
  if (r.a !== 0) parts.push(term(r.a, f3(u), parts.length === 0));
  if (r.b !== 0) parts.push(term(r.b, f2(s), parts.length === 0));
  parts.push(`${r.c < 0 ? " − " : " + "}${Math.abs(r.c)}`);
  return `logit = ${parts.join("")} = ${fmt(z, 2)}`;
}

export function SkipToggleFig() {
  const T = unetFig.skip8;
  const [src, setSrc] = useState<Source>("below");
  const fade = useRef<{ key: Source | ""; t0: number; from: number[]; shown: number[] }>({ key: "", t0: 0, from: VERDICT.below.p, shown: VERDICT.below.p });
  const img = useImage();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const F = fade.current;
    if (F.key !== src) { F.from = F.shown; F.key = src; F.t0 = t; }
    const g = f.reduce ? 1 : ease((t - F.t0) / 0.45), v = VERDICT[src];
    F.shown = v.p.map((p, i) => lerp(F.from[i], p, g));
    const wide = w >= 620, useUp = src !== "bridge", useSkip = src !== "below";
    // geometry of the little U
    const A = wide ? 124 : 92, a1 = wide ? 70 : 52, a2 = wide ? 46 : 36;
    const L = wide ? 24 : 14, R = wide ? 262 : w - 14 - A, top = wide ? 44 : 38;
    const yMid = top + A + (wide ? 44 : 34), yBot = yMid + a1 + (wide ? 22 : 16);
    const xMidL = L + (A - a1) / 2, xMidR = R + (A - a1) / 2, xBot = (L + R + A) / 2 - a2 / 2;
    const upA = useUp ? 1 : 0.22;
    tag(ctx, T.input, L, top - 16, MUTED, 11.5, "left", 700);
    drawCrop(ctx, img.current, L, top, A);
    [0, 1, 2].forEach((i) => marker(ctx, L, top, A, i, wide ? 8 : 6.5));
    ctx.save(); ctx.globalAlpha = upA;
    cellsOf(ctx, 4, xMidL, yMid, a1, (r, k) => greenOf(D1.d[r * 4 + k]));
    cellsOf(ctx, 2, xBot, yBot, a2, (r, k) => greenOf(D2.d[r * 2 + k]));
    cellsOf(ctx, 4, xMidR, yMid, a1, (r, k) => greenOf(UP4.d[r * 4 + k]));
    const arrowDown = (x1: number, y1: number, x2: number, y2: number) => { seg(ctx, x1, y1, x2, y2, C.up, 2); disc(ctx, x2, y2, 3, C.up); };
    arrowDown(L + A / 2, top + A + 4, xMidL + a1 / 2, yMid - 4);
    arrowDown(xMidL + a1 / 2, yMid + a1 + 4, xBot + a2 / 2 - 8, yBot - 2);
    arrowDown(xBot + a2 / 2 + 8, yBot - 2, xMidR + a1 / 2, yMid + a1 + 4);
    arrowDown(xMidR + a1 / 2, yMid - 4, R + A / 2, top + A + 4);
    text(ctx, T.pool, (L + xMidL) / 2 + (wide ? -6 : -2), (top + A + yMid) / 2, C.up, 10.5, "right", 700);
    text(ctx, T.upName, (R + A + xMidR + a1) / 2 + (wide ? 6 : 2), (top + A + yMid) / 2, C.up, 10.5, "left", 700);
    ctx.restore();
    // the decoder map, with the skip copy stacked behind it when the skip is on
    if (useSkip && useUp) { drawCrop(ctx, img.current, R + 9, top - 9, A, 0.9); box(ctx, R + 9, top - 9, A, A, C.skip, 2); }
    ctx.save(); ctx.globalAlpha = useSkip ? 1 : upA;
    if (useUp) {
      cellsOf(ctx, WN, R, top, A, (r, k) => greenOf(UP8.d[r * WN + k]), 0);
      ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 1; i < WN; i++) { ctx.moveTo(R + (i * A) / WN, top); ctx.lineTo(R + (i * A) / WN, top + A); ctx.moveTo(R, top + (i * A) / WN); ctx.lineTo(R + A, top + (i * A) / WN); }
      ctx.stroke();
    } else {
      ctx.globalAlpha = upA;
      cellsOf(ctx, WN, R, top, A, (r, k) => greenOf(UP8.d[r * WN + k]), 0);
    }
    box(ctx, R, top, A, A, C.up, 2);
    ctx.restore();
    if (!useUp) { drawCrop(ctx, img.current, R, top, A, 0.95); box(ctx, R, top, A, A, C.skip, 2); }
    tag(ctx, useSkip && useUp ? T.stack : useSkip ? T.skipOnly : T.decoder, R + A, top - 16, useSkip && !useUp ? C.skip : C.up, 11.5, "right", 700);
    // the skip connection itself, tappable
    const by = top + A / 2, bx1 = L + A + 6, bx2 = R - 4;
    seg(ctx, bx1, by, bx2, by, useSkip ? C.skip : "rgba(124,58,237,0.3)", useSkip ? 3 : 2, useSkip ? undefined : [5, 5]);
    if (useSkip) disc(ctx, bx2, by, 4, C.skip);
    const chipW = Math.min(wide ? 96 : 80, bx2 - bx1 - 8), chipX = (bx1 + bx2) / 2;
    chip(ctx, chipX, by, chipW, 26, useSkip ? T.on : T.off, { fill: useSkip ? C.skip : "#ffffff", stroke: C.skip, color: useSkip ? "#ffffff" : C.skip, size: wide ? 12.5 : 11 });
    f.add({ id: "bridge", x: chipX, y: by, w: chipW + 8, hh: 34, tap: () => setSrc((s) => (s === "both" ? "below" : "both")) });
    if (f.fresh && src === "below") {
      const s = f.reduce ? 0 : 0.5 + 0.5 * Math.sin(t * 3.6);
      box(ctx, chipX - chipW / 2 - 4 - 3 * s, by - 17 - 3 * s, chipW + 8 + 6 * s, 34 + 6 * s, rgba(C.skip, 0.25 + 0.35 * (1 - s)), 1.6);
      tag(ctx, T.hint, chipX, by - 32, rgba(C.skip, 0.95), 11.5, "center", 700);
    }

    // output: probability per pixel, and the logit at ①
    const ox = wide ? R + A + 76 : 16, oy = wide ? top : yBot + a2 + 52, OS = wide ? 160 : 140;
    if (wide) { seg(ctx, R + A + 14, top + A / 2, ox - 10, top + A / 2, MUTED, 1.5); disc(ctx, ox - 10, top + A / 2, 3, MUTED); }
    tag(ctx, T.prob, ox, oy - 16, MUTED, 11.5, "left", 700);
    probCells(ctx, F.shown, ox, oy, OS);
    [0, 1, 2].forEach((i) => marker(ctx, ox, oy, OS, i, wide ? 8 : 7));
    const rx = wide ? ox + OS + 26 : ox + OS + 16, ry = oy + (wide ? 14 : 12), rh = wide ? 30 : 27;
    TRACK_IDX.forEach((i, k) => {
      const y = ry + k * rh, ok = (v.p[i] > 0.5 ? 1 : 0) === TRUTH8.d[i];
      pin(ctx, rx + 8, y, k, 8);
      tag(ctx, pc(v.p[i]), rx + 24, y, ok ? INK : C.fp, wide ? 15 : 14, "left", 800);
    });
    tag(ctx, `${T.wrong} ${v.wrong}`, rx, ry + 3 * rh + 6, v.wrong ? C.fp : C.cat, wide ? 15 : 14, "left", 800);
    const r = RULES[src], z1 = v.z[TRACK_IDX[0]];
    const line = ruleLine(r, UP8.d[TRACK_IDX[0]], PHOTO8.d[TRACK_IDX[0]], z1);
    const fy = wide ? oy + OS + 34 : oy + OS + 26;
    tag(ctx, `① ${line}`, wide ? ox : w / 2, fy, INK, wide ? 13 : 12, wide ? "left" : "center", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={530}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.given}>
        <span>{T.given}</span>
        {(["below", "bridge", "both"] as Source[]).map((s, i) => <button key={s} type="button" className={src === s ? "on" : ""} onClick={() => setSrc(s)}>{T.modes[i]}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · the logit's zero line in the plane: drag it                     */
/* ------------------------------------------------------------------ */

/** Two points on the hand-set line 10u + 20s − 15.5 = 0, i.e. s = 0.775 − u / 2. */
const HAND: [number, number][] = [[0.12, 0.775 - 0.5 * 0.12], [0.58, 0.775 - 0.5 * 0.58]];
const UB0 = [UB[0] + 0.01, UB[1] - 0.01, UB[2] + 0.01, UB[3] - 0.01];

/** Dashed guide from the axis up to where the line crosses the vertical of pixel i: that pixel's cut on its own brightness. */
function cutGuide(ctx: Ctx, P: UVPlane, r: Rule, i: number, label: string, below: boolean) {
  const u = U_OF(i), s = cutAt(r, u);
  if (!(s > UB[2] && s < UB[3])) return;
  const x = P.X(u), y = P.Y(s);
  seg(ctx, x, P.y + P.h, x, y, "rgba(15,23,42,0.4)", 1.2, [4, 4]);
  seg(ctx, x - 7, y, x + 7, y, INK, 2.2);
  const txt = `${label} ${f2(s)}`, room = x + 12 + textWidth(ctx, txt, 12, 800) < P.x + P.w;
  tag(ctx, txt, room ? x + 12 : x - 12, y + (below ? 16 : -16), INK, 12, room ? "left" : "right", 800);
}

export function LineFig() {
  const T = unetFig.line;
  const ends = useRef<[number, number][]>(HAND.map((p) => [...p] as [number, number]));
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const [[u1, s1], [u2, s2]] = ends.current;
    const r = lineRule(u1, s1, u2, s2);
    const z = PHOTO8.d.map((s, i) => r.a * UP8.d[i] + r.b * s + r.c), p = z.map(sigmoid);
    const wrong = p.filter((v, i) => (v > 0.5 ? 1 : 0) !== TRUTH8.d[i]).length;
    const wide = w >= 620;
    const P = wide ? uvPlane(70, 20, w * 0.58 - 84, h - 70) : uvPlane(56, 16, w - 74, 250);
    tintCatSide(ctx, P, r.a, r.b, r.c, rgba(C.cat, 0.1));
    uvAxes(ctx, P, T.xName, T.yName);
    const L = clipLine(P, r.a, r.b, r.c);
    if (L) seg(ctx, L[0], L[1], L[2], L[3], INK, 2.2);
    cutGuide(ctx, P, r, TRACK_IDX[0], T.cut, true);
    cutGuide(ctx, P, r, TRACK_IDX[2], T.cut, false);
    dots(ctx, (i) => [P.X(U_OF(i)) + JIT[i][0] * 3, P.Y(S_OF(i)) + JIT[i][1] * 3], () => 4.6, (i) => ((p[i] > 0.5 ? 1 : 0) !== TRUTH8.d[i] ? C.fp : null));
    tag(ctx, T.catSide, P.x + P.w - 10, P.y + 14, C.cat, 12, "right", 800);
    tag(ctx, T.bgSide, P.x + 10, P.y + P.h - 14, MUTED, 12, "left", 800);
    ends.current.forEach(([u, s], k) => {
      const x = P.X(u), y = P.Y(s);
      grip(ctx, x, y, INK, t, f.fresh && k === 0 && !f.reduce);
      f.add({ id: `e${k}`, x, y, move: (px, py) => {
        const nu = clamp(P.U(px), UB0[0], UB0[1]), ns = clamp(P.S(py), UB0[2], UB0[3]), o = ends.current[1 - k];
        if (Math.hypot(nu - o[0], (ns - o[1]) * 0.7) > 0.12) { ends.current[k] = [nu, ns]; if (!moved) setMoved(true); }
      } });
    });
    if (f.fresh) { const [u, s] = ends.current[0]; tag(ctx, T.hint, P.X(u), P.Y(s) - 26, rgba(INK, 0.85), 12, "center", 600); }
    // the answer map and the rule
    const ox = wide ? w * 0.58 + 16 : 16, oy = wide ? 40 : P.y + P.h + 56, OS = wide ? 150 : 128;
    tag(ctx, T.prob, ox, oy - 16, MUTED, 11.5, "left", 700);
    probCells(ctx, p, ox, oy, OS);
    [0, 1, 2].forEach((i) => marker(ctx, ox, oy, OS, i, 7.5));
    const rx = wide ? ox : ox + OS + 16, ry = wide ? oy + OS + 32 : oy + 10;
    tag(ctx, `${T.wrong} ${wrong}`, rx, ry, wrong ? C.fp : C.cat, wide ? 16 : 15, "left", 800);
    tag(ctx, `w↑ ${fmt(r.a, 1)}`, rx, ry + 28, C.up, 13, "left", 700);
    tag(ctx, `w→ ${fmt(r.b, 1)}`, rx + (wide ? 92 : 0), ry + (wide ? 28 : 50), C.skip, 13, "left", 700);
    tag(ctx, `b ${fmt(r.c, 1)}`, rx + (wide ? 184 : 0), ry + (wide ? 28 : 72), INK, 13, "left", 700);
    const i1 = TRACK_IDX[0];
    tag(ctx, `① logit ${fmt(z[i1], 2)} · ${pc(p[i1])}`, rx, ry + (wide ? 56 : 98), INK, 13, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={500}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { ends.current = HAND.map((q) => [...q] as [number, number]); setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · the three weights learned from zero: the line swings in          */
/* ------------------------------------------------------------------ */

const SNAPS = train(DENSE_STEPS);
const LAST = SNAPS.length - 1;
const LOGMAX = Math.log10(TRAIN_LAST) + 0.35;
const stepX = (s: number) => (s <= 0 ? 0 : (Math.log10(s) + 0.35) / LOGMAX);
const SERIES: [number, string][] = [[TRACK_IDX[1], "#5b6474"], [TRACK_IDX[2], "#0e7fc7"], [TRACK_IDX[0], C.up]];

export function TrainFig() {
  const T = unetFig.train;
  const k = useRef(0);
  const play = useRef<{ on: boolean; t0: number; want: number; seen: number }>({ on: false, t0: 0, want: 0, seen: 0 });
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.4);
  useEffect(() => { if (inView && play.current.want === 0) play.current.want = 1; }, [inView]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const Pl = play.current;
    if (Pl.want !== Pl.seen) { Pl.seen = Pl.want; Pl.on = true; Pl.t0 = t; }
    if (Pl.on) {
      const q = f.reduce ? 1 : clamp((t - Pl.t0 - 0.6) / 7, 0, 1);
      k.current = Math.round(q * LAST);
      if (q >= 1) Pl.on = false;
    }
    const s = SNAPS[k.current], r = s.rule, wide = w >= 620;
    const P = wide ? uvPlane(70, 20, w * 0.5 - 84, h - 70) : uvPlane(56, 16, w - 74, 236);
    const L = clipLine(P, r.a, r.b, r.c);
    if (L) tintCatSide(ctx, P, r.a, r.b, r.c, rgba(C.cat, 0.1));
    else if (r.a * (UB[0] + UB[1]) / 2 + r.b * (UB[2] + UB[3]) / 2 + r.c > 0) { ctx.fillStyle = rgba(C.cat, 0.1); ctx.fillRect(P.x, P.y, P.w, P.h); }
    uvAxes(ctx, P, T.xName, T.yName);
    if (L) seg(ctx, L[0], L[1], L[2], L[3], INK, 2.2);
    const loss = s.p.map((q, i) => pixelLoss(q, TRUTH8.d[i]));
    dots(ctx, (i) => [P.X(U_OF(i)) + JIT[i][0] * 3, P.Y(S_OF(i)) + JIT[i][1] * 3], (i) => 2.2 + 5.6 * Math.sqrt(Math.min(loss[i], 1.6) / 0.69), (i) => ((s.p[i] > 0.5 ? 1 : 0) !== TRUTH8.d[i] ? C.fp : null));
    tag(ctx, T.size, P.x, P.y + P.h + 27, MUTED, 11.5, "left", 600);

    // the answer map and the numbers of this step
    const ox = wide ? w * 0.5 + 24 : 16, oy = wide ? 40 : P.y + P.h + 66, OS = wide ? 124 : 112;
    tag(ctx, T.prob, ox, oy - 16, MUTED, 11.5, "left", 700);
    probCells(ctx, s.p, ox, oy, OS);
    [0, 1, 2].forEach((i) => marker(ctx, ox, oy, OS, i, 7));
    const rx = ox + OS + 18, ry = oy + 10;
    tag(ctx, `${T.step} ${s.step}`, rx, ry, INK, wide ? 18 : 16, "left", 800);
    tag(ctx, `${T.loss} ${s.loss.toFixed(3)}`, rx, ry + 28, MUTED, 13, "left", 700);
    tag(ctx, `${T.wrong} ${s.wrong}`, rx, ry + 50, s.wrong ? C.fp : C.cat, 13, "left", 800);
    tag(ctx, `w↑ ${fmt(r.a, 1)}  w→ ${fmt(r.b, 1)}  b ${fmt(r.c, 1)}`, rx, ry + 74, INK, wide ? 12.5 : 11.5, "left", 700);
    if (wide) tag(ctx, T.fixed, rx, ry + 96, MUTED, 11.5, "left", 600);

    // P(cat) of ①②③ against the step (log axis)
    const gx = wide ? ox + 30 : 46, gw = wide ? w - gx - 34 : w - 66, gy = wide ? oy + OS + 64 : oy + OS + 44, gh = wide ? h - gy - 46 : h - gy - 40;
    const GX = (st: number) => gx + stepX(st) * gw, GY = (v: number) => gy + gh - v * gh;
    tag(ctx, T.chart, gx - 30, gy - 16, INK, 12.5, "left", 800);
    seg(ctx, gx, GY(0.5), gx + gw, GY(0.5), "rgba(15,23,42,0.35)", 1, [4, 4]);
    text(ctx, "50%", gx - 6, GY(0.5), MUTED, 10.5, "right", 500);
    text(ctx, "100%", gx - 6, GY(1), MUTED, 10.5, "right", 500);
    text(ctx, "0%", gx - 6, GY(0), MUTED, 10.5, "right", 500);
    seg(ctx, gx, gy + gh, gx + gw, gy + gh, "rgba(15,23,42,0.35)", 1);
    [0, 1, 10, 100, 1000, 10000].forEach((st) => { seg(ctx, GX(st), gy + gh, GX(st), gy + gh + 4, "rgba(15,23,42,0.35)", 1); text(ctx, st >= 10000 ? "10⁴" : String(st), GX(st), gy + gh + 14, MUTED, 10.5, "center", 500); });
    SERIES.forEach(([i, col]) => {
      ctx.save(); ctx.strokeStyle = rgba(col, 0.9); ctx.lineWidth = 2.4; ctx.lineJoin = "round"; ctx.beginPath();
      SNAPS.forEach((q, j) => { const x = GX(q.step), y = GY(q.p[i]); if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke(); ctx.restore();
    });
    const cx = GX(s.step);
    seg(ctx, cx, gy - 4, cx, gy + gh, "rgba(15,23,42,0.45)", 1.2, [4, 4]);
    SERIES.forEach(([i, col]) => disc(ctx, cx, GY(s.p[i]), 4.5, col, "#ffffff", 1.4));
    // pins at the right end of each line
    const ends = SERIES.map(([i]) => GY(SNAPS[LAST].p[i]));
    SERIES.forEach(([i], j) => { const k2 = TRACK_IDX.indexOf(i); pin(ctx, gx + gw + 14, ends[j], k2, 7); });
    grip(ctx, cx, gy + gh, INK, t, f.fresh && !f.reduce && !Pl.on);
    f.add({ id: "scrub", x: gx + gw / 2, y: gy + gh / 2, w: gw + 30, hh: gh + 30, move: (px) => {
      Pl.on = false;
      const q = clamp((px - gx) / gw, 0, 1);
      let best = 0;
      SNAPS.forEach((sn, j) => { if (Math.abs(stepX(sn.step) - q) < Math.abs(stepX(SNAPS[best].step) - q)) best = j; });
      k.current = best;
    } });
    if (f.fresh && !Pl.on) { const late = cx > gx + gw * 0.7; tag(ctx, T.hint, cx + (late ? -16 : 16), gy + gh - 16, rgba(INK, 0.85), 11.5, late ? "right" : "left", 600); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={650} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { play.current.want += 1; }}>{T.play}</button>
      </div>
    </Figure>
  );
}

