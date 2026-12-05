"use client";

/** Token-reduction essay figures for 01 (cost), 02 (prune) and 03 (merge): the 국밥 crop as tokens, a layer's work as an area,
 *  [CLS] attention as importance, dropping and merging, proportional attention, bipartite soft matching. */

import { useRef, useState } from "react";
import { Figure } from "./fig-frame";
import {
  INK, MUTED, clamp, clipTo, disc, fmt, grip, plane, rgba, ruler, seg, tag, text, textWidth, unit, useFig, vec, type Plane,
} from "./fig-kit";
import type { Ctx } from "./kit";
import { mealCrop, tint, useMealImage } from "./tok-draw";
import { tokFig } from "./tok-essay-copy";
import {
  AMBER, BLUE, GRAY, GREEN, KCOL, PB, RED, cell, cellRing, cropGrid, kindNames, patchPaper, track, useTween, veil,
} from "./tok-figs-kit";
import {
  CLS, KK, FAR, FULL, KIND, ORDER, PRESETS, Q_CLS, X, bipartite, clsRead, clsReadWith, dist, mergeTo, patches, presetCost, propRows, prune,
  quadPart, representation, stripWidth, totalCost, type Token,
} from "./tok-math";

const pc1 = (v: number) => `${(v * 100).toFixed(1)}%`;

/** The patch dots of the plane, coloured by kind. */
function patchDots(ctx: Ctx, P: Plane, alpha: (i: number) => number, r = 5) {
  X.forEach((v, i) => disc(ctx, P.X(v[0]), P.Y(v[1]), r, rgba(KCOL[KIND[i]], alpha(i)), alpha(i) > 0.5 ? "#ffffff" : null, 1.2));
}

/* ------------------------------------------------------------------ */
/* 01 · The table crop as 17 tokens                                     */
/* ------------------------------------------------------------------ */

export function TokensFig() {
  const T = tokFig.tokens;
  const [sel, setSel] = useState(KK);
  const img = useMealImage();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620;
    const S = wide ? 220 : 150, x0 = wide ? 24 : 12, y0 = wide ? 44 : 36;
    tag(ctx, T.crop, x0, y0 - 18, INK, 13, "left", 800);
    mealCrop(ctx, img.current, x0, y0, S);
    cropGrid(ctx, x0, y0, S);
    for (let i = 0; i < 16; i++) {
      const c = cell(i, x0, y0, S);
      if (i === sel) cellRing(ctx, c.x, c.y, c.c, AMBER, 3);
      F.add({ id: `c${i}`, x: c.cx, y: c.cy, w: c.c, hh: c.c, tap: () => setSel(i) });
    }
    if (F.fresh) {
      const c = cell(2, x0, y0, S);
      grip(ctx, c.cx, c.cy, AMBER, t, !F.reduce);
      tag(ctx, T.hint, x0, y0 + S + 16, rgba(AMBER, 0.95), 12, "left", 700);
    }

    // the plane of the two numbers
    const P = wide ? plane(268, 12, 400, h - 112, PB) : plane(12, y0 + S + 14, w - 24, h - (y0 + S + 14) - 92, PB);
    ctx.save(); clipTo(ctx, P); patchPaper(ctx, P, T.ax, T.ay); ctx.restore();
    kindNames(ctx, P, T.kinds, 0.9);
    patchDots(ctx, P, () => 0.9, 6);
    disc(ctx, P.X(CLS[0]), P.Y(CLS[1]), 5, AMBER, "#ffffff", 1.4);
    tag(ctx, "[CLS]", P.X(0) + 8, P.Y(0) + 11, AMBER, 11.5, "left", 700);
    const sv = X[sel];
    disc(ctx, P.X(sv[0]), P.Y(sv[1]), 11, null, AMBER, 2.4);
    X.forEach((v, i) => F.add({ id: `d${i}`, x: P.X(v[0]), y: P.Y(v[1]), r: 10, tap: () => setSel(i) }));

    // what the chosen patch is
    const rx = wide ? 700 : x0 + S + 16, ry = wide ? 40 : y0 + 6, Z = wide ? 96 : 60;
    tag(ctx, T.chosen, rx, ry, MUTED, 12, "left", 600);
    mealCrop(ctx, img.current, rx, ry + 14, Z, false, sel);
    ctx.save(); ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.strokeRect(rx + 1, ry + 15, Z - 2, Z - 2); ctx.restore();
    const ty = ry + Z + 34;
    tag(ctx, T.kinds[KIND[sel]], rx, ty, KCOL[KIND[sel]], wide ? 16 : 14, "left", 800);
    tag(ctx, `${T.ax} ${fmt(sv[0])}`, rx, ty + (wide ? 26 : 22), INK, wide ? 13.5 : 12.5, "left", 600);
    tag(ctx, `${T.ay} ${fmt(sv[1])}`, rx, ty + (wide ? 48 : 42), INK, wide ? 13.5 : 12.5, "left", 600);

    // the sequence: [CLS] and the 16 patches in a row
    const cy = h - (wide ? 40 : 34), n = 17, gap = wide ? 6 : 2, cw = (w - 2 * x0 - (n - 1) * gap) / n, ch = Math.min(cw, wide ? 44 : 26);
    tag(ctx, T.row, x0, cy - ch / 2 - 14, MUTED, 12, "left", 600);
    for (let j = 0; j < n; j++) {
      const x = x0 + j * (cw + gap), y = cy - ch / 2, on = j - 1 === sel;
      if (j === 0) {
        ctx.save(); ctx.fillStyle = rgba(AMBER, 0.16); ctx.fillRect(x, y, cw, ch); ctx.restore();
        if (wide) text(ctx, "CLS", x + cw / 2, cy, AMBER, 11, "center", 800);
        else disc(ctx, x + cw / 2, cy, 3, AMBER);
      } else {
        const sx = cw / ch;
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip();
        mealCrop(ctx, img.current, x + cw / 2 - (ch * Math.max(1, sx)) / 2, y + ch / 2 - (ch * Math.max(1, sx)) / 2, ch * Math.max(1, sx), false, j - 1);
        ctx.restore();
        F.add({ id: `s${j}`, x: x + cw / 2, y: cy, w: cw + gap, hh: ch + 6, tap: () => setSel(j - 1) });
      }
      ctx.save(); ctx.strokeStyle = on ? AMBER : "rgba(15,23,42,0.25)"; ctx.lineWidth = on ? 2.5 : 1; ctx.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1); ctx.restore();
    }
  });
  return <Figure canvasRef={ref} props={props} h={390} hm={600} />;
}

/* ------------------------------------------------------------------ */
/* 01 · A layer's work as an area: N × strip plus N × N                 */
/* ------------------------------------------------------------------ */

export function AreaFig() {
  const T = tokFig.area;
  const [pi, setPi] = useState(0);
  const frac = useRef(1);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, p = PRESETS[pi], N0 = p.N, u = stripWidth(p);
    const N = Math.max(1, Math.round(frac.current * N0));
    const full = totalCost(presetCost(p)), now = presetCost(p, N), ratio = totalCost(now) / full;
    const x0 = wide ? 24 : 12, W = w - 2 * x0;

    // readouts
    tag(ctx, `${T.names[p.key]} · d = ${p.d.toLocaleString("en-US")}`, x0, 22, INK, wide ? 14 : 13, "left", 800);
    tag(ctx, `${T.tokens} ${N.toLocaleString("en-US")} / ${N0.toLocaleString("en-US")} (${Math.round((N / N0) * 100)}%)`, x0, 46, MUTED, 12.5, "left", 600);
    tag(ctx, T.cost, w - x0, 18, MUTED, 12, "right", 600);
    tag(ctx, pc1(ratio), w - x0, 44, AMBER, wide ? 28 : 24, "right", 800);
    if (wide) tag(ctx, `${T.share} ${pc1(quadPart(now) / totalCost(now))}`, w - x0 - 130, 46, BLUE, 12.5, "right", 600);

    // the rectangle: N rows; a strip u cells wide (per token) and an N × N square (between tokens)
    const by = wide ? 74 : 70, bh = wide ? h - 74 - 118 : h - 70 - 150;
    const s0 = Math.min(W / (u + N0), bh / N0), mag = N0 * s0 < 40, Zm = wide ? 96 : 84;
    const s = mag ? Math.min(W / (u + N0), (bh - Zm - 28) / N0) : s0, gw = (u + N0) * s, ox = x0 + (W - gw) / 2;
    const oy = by + Math.max(0, (bh - (N0 * s + (mag ? Zm + 28 : 0))) / 2);
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = "rgba(15,23,42,0.35)"; ctx.lineWidth = 1;
    ctx.strokeRect(ox + 0.5, oy + 0.5, gw - 1, N0 * s - 1); ctx.restore();
    const sw = u * s, nh = N * s;
    ctx.fillStyle = rgba(GRAY, 0.55); ctx.fillRect(ox, oy, sw, nh);
    ctx.fillStyle = rgba(BLUE, 0.75); ctx.fillRect(ox + sw, oy, nh, nh);
    if (s >= 5) {
      ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1; ctx.beginPath();
      for (let r = 1; r < N; r++) { ctx.moveTo(ox, oy + r * s); ctx.lineTo(ox + sw + nh, oy + r * s); }
      for (let c = 1; c < u + N; c++) { if (c === u) continue; ctx.moveTo(ox + c * s, oy); ctx.lineTo(ox + c * s, oy + nh); }
      ctx.stroke(); ctx.restore();
    }
    seg(ctx, ox + sw, oy - 4, ox + sw, oy + Math.max(nh, 8) + 4, INK, 1.2);
    if (sw > 90 && nh > 22) text(ctx, T.per, ox + sw / 2, oy + nh / 2, "#ffffff", 12.5, "center", 700);
    if (nh > 90) text(ctx, T.between, ox + sw + nh / 2, oy + nh / 2, "#ffffff", 12.5, "center", 700);
    // a magnifier when the square is too small to see
    if (mag) {
      const Z = Zm, zx = Math.min(w - x0 - Z, ox + gw - Z * 0.75), zy = oy + N0 * s + 14, z = (Z * 0.62) / (N0 * s);
      ctx.save(); ctx.fillStyle = "#ffffff"; ctx.fillRect(zx, zy, Z, Z); ctx.strokeStyle = "rgba(15,23,42,0.3)"; ctx.strokeRect(zx + 0.5, zy + 0.5, Z - 1, Z - 1);
      ctx.beginPath(); ctx.rect(zx, zy, Z, Z); ctx.clip();
      const qx = zx + Z - 8 - N0 * s * z, qy = zy + 8;
      ctx.fillStyle = rgba(GRAY, 0.55); ctx.fillRect(zx, qy, qx - zx, nh * z);
      ctx.fillStyle = rgba(BLUE, 0.75); ctx.fillRect(qx, qy, nh * z, nh * z);
      ctx.setLineDash([4, 3]); ctx.strokeStyle = "rgba(15,23,42,0.4)"; ctx.strokeRect(qx + 0.5, qy + 0.5, N0 * s * z - 1, N0 * s * z - 1);
      ctx.restore();
      seg(ctx, ox + sw + nh / 2, oy + nh, zx + Z * 0.7, zy, "rgba(15,23,42,0.3)", 1);
      tag(ctx, T.zoom, zx + 4, zy + Z + 12, MUTED, 11, "left", 600);
    }

    // legend
    const ly = wide ? h - 94 : h - 132;
    ctx.fillStyle = rgba(GRAY, 0.55); ctx.fillRect(x0, ly - 6, 12, 12);
    tag(ctx, `${T.perLong} · ${T.strip} ${Math.round(u).toLocaleString("en-US")}${T.cells}`, x0 + 18, ly, INK, 12, "left", 600);
    const lx = wide ? x0 + W / 2 : x0, ly2 = wide ? ly : ly + 22;
    ctx.fillStyle = rgba(BLUE, 0.75); ctx.fillRect(lx, ly2 - 6, 12, 12);
    tag(ctx, `${T.betweenLong} · N × N`, lx + 18, ly2, INK, 12, "left", 600);
    if (!wide) tag(ctx, `${T.share} ${pc1(quadPart(now) / totalCost(now))}`, x0, ly2 + 22, BLUE, 12, "left", 600);

    // the handle
    const ticks = [{ v: N0 / 2, s: T.half }];
    if (6 * p.d < N0) ticks.push({ v: 6 * p.d, s: "6d" });
    track(ctx, F, t, {
      id: "n", x: x0 + 6, y: h - (wide ? 40 : 44), w: W - 12, v: N, min: 1, max: N0, step: 1, color: AMBER,
      label: T.track, value: `N = ${N.toLocaleString("en-US")}`, hint: T.hint, ticks,
      onMove: (v) => { frac.current = v / N0; },
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={470}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.model}>
        <span>{T.model}</span>
        {PRESETS.map((q, i) => <button key={q.key} type="button" className={pi === i ? "on" : ""} onClick={() => setPi(i)}>{T.names[q.key]}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · [CLS]'s Q decides where the attention weight goes               */
/* ------------------------------------------------------------------ */

export function AttnFig() {
  const T = tokFig.attn;
  const q = useRef<number[]>([...Q_CLS]);
  const [moved, setMoved] = useState(false);
  const img = useMealImage();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, Q = q.current, r = clsReadWith(Q, patches()), wmax = Math.max(...r.weights);
    const S = wide ? 230 : 160, x0 = wide ? 24 : 12, y0 = wide ? 44 : 36;
    tag(ctx, T.crop, x0, y0 - 18, INK, 13, "left", 800);
    mealCrop(ctx, img.current, x0, y0, S);
    for (let i = 0; i < 16; i++) {
      const c = cell(i, x0, y0, S), a = r.weights[i] / wmax;
      ctx.fillStyle = rgba(BLUE, 0.08 + 0.5 * a); ctx.fillRect(c.x, c.y, c.c, c.c);
      tag(ctx, pc1(r.weights[i]), c.cx, c.y + c.c - 10, a > 0.5 ? INK : MUTED, wide ? 12 : 11, "center", a > 0.5 ? 800 : 600);
    }
    cropGrid(ctx, x0, y0, S);
    cellRing(ctx, cell(KK, x0, y0, S).x, cell(KK, x0, y0, S).y, S / 4, rgba(KCOL.kkak, 0.9), 2);

    // the plane: dot size is the weight
    const P = wide ? plane(x0 + S + 26, 14, 380, h - 28, PB) : plane(12, y0 + S + 14, w - 24, h - (y0 + S + 14) - 10, PB);
    ctx.save(); clipTo(ctx, P); patchPaper(ctx, P, T.ax, T.ay); ruler(ctx, P, unit(Q), rgba(AMBER, 0.35));
    X.forEach((v, i) => disc(ctx, P.X(v[0]), P.Y(v[1]), 4 + 20 * Math.sqrt(r.weights[i]), rgba(KCOL[KIND[i]], 0.8), "#ffffff", 1.2));
    vec(ctx, P, [0, 0], Q, AMBER, 3.4);
    ctx.restore();
    kindNames(ctx, P, T.kinds, 0.85);
    const qx = P.X(Q[0]), qy = P.Y(Q[1]);
    grip(ctx, qx, qy, AMBER, t, F.fresh && !F.reduce);
    const uq = unit(Q);
    tag(ctx, "Q", qx + uq[0] * 22, qy - uq[1] * 22, AMBER, 15, "center", 800);
    if (F.fresh) tag(ctx, T.hint, P.X(PB[0]) + 8, P.Y(PB[2]) - 14, rgba(AMBER, 0.95), 12, "left", 700);
    F.add({ id: "q", x: qx, y: qy, move: (px, py) => {
      const u = clamp(P.U(px), PB[0] + 0.15, PB[1] - 0.15), v = clamp(P.V(py), PB[2] + 0.15, PB[3] - 0.15);
      if (Math.hypot(u, v) > 0.3) { q.current = [u, v]; if (!moved) setMoved(true); }
    } });

    // readouts: the three most-read patches and the 깍두기
    const rank = r.weights.map((v, i) => i).sort((a, b) => r.weights[b] - r.weights[a]);
    const rx = wide ? P.X(PB[1]) + 24 : x0 + S + 14, ry = wide ? 44 : y0 + 4, lh = wide ? 24 : 21;
    tag(ctx, T.top, rx, ry, MUTED, 12, "left", 600);
    rank.slice(0, 3).forEach((i, j) => tag(ctx, `${T.kinds[KIND[i]]} ${pc1(r.weights[i])}`, rx, ry + (j + 1) * lh, KCOL[KIND[i]], wide ? 14 : 12.5, "left", 800));
    const er = rank.indexOf(KK) + 1;
    tag(ctx, T.kk, rx, ry + 4.4 * lh, MUTED, 12, "left", 600);
    tag(ctx, `${pc1(r.weights[KK])} · ${er}${T.rank}`, rx, ry + 5.4 * lh, KCOL.kkak, wide ? 15 : 13, "left", 800);
    tag(ctx, `${T.self} ${pc1(r.self)}`, rx, ry + 6.6 * lh, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={560}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { q.current = [...Q_CLS]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Drop the smallest weights: the cut line on the sorted bars       */
/* ------------------------------------------------------------------ */

export function KeepFig() {
  const T = tokFig.keep;
  const kRef = useRef(16);
  const fade = useRef<number[]>(Array(16).fill(0));
  const tween = useTween(10);
  const img = useMealImage();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, k = kRef.current, pr = prune(k), a = tween(t, F.reduce);
    for (let i = 0; i < 16; i++) fade.current[i] += ((pr.kept.includes(i) ? 0 : 1) - fade.current[i]) * a;
    const S = wide ? 200 : 140, x0 = wide ? 24 : 12, y0 = wide ? 44 : 36;
    tag(ctx, `${T.kept} ${k} / 16`, x0, y0 - 18, INK, 13, "left", 800);
    mealCrop(ctx, img.current, x0, y0, S);
    for (let i = 0; i < 16; i++) { const c = cell(i, x0, y0, S); if (fade.current[i] > 0.02) veil(ctx, c.x, c.y, c.c, c.c, fade.current[i]); }
    cropGrid(ctx, x0, y0, S);
    const kkIn = pr.kept.includes(KK);
    { const c = cell(KK, x0, y0, S); cellRing(ctx, c.x, c.y, c.c, kkIn ? rgba(KCOL.kkak, 0.9) : RED, 2.5); }

    // the sorted weights with the cut line
    const bx = wide ? x0 + S + 28 : 12, bx1 = wide ? bx + 300 : w - 12, by = wide ? y0 : y0 + S + 26, rh = wide ? 20 : 16;
    const nameW = 52, barX = bx + nameW, barW = bx1 - barX - 50, wmax = FULL.weights[ORDER[0]];
    tag(ctx, T.bars, bx, by - 18, MUTED, 12, "left", 600);
    ORDER.forEach((j, rI) => {
      const y = by + rI * rh, on = rI < k;
      tag(ctx, T.kinds[KIND[j]], bx, y + rh / 2, on ? KCOL[KIND[j]] : MUTED, 11.5, "left", on ? 700 : 500);
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(barX, y + 3, barW, rh - 6);
      ctx.fillStyle = on ? (j === KK ? KCOL.kkak : BLUE) : "rgba(15,23,42,0.2)";
      ctx.fillRect(barX, y + 3, Math.max(2, (FULL.weights[j] / wmax) * barW), rh - 6);
      tag(ctx, pc1(FULL.weights[j]), bx1, y + rh / 2, on ? INK : MUTED, 11.5, "right", on ? 700 : 500);
    });
    const yc = by + k * rh;
    seg(ctx, bx, yc, bx1, yc, AMBER, 2, [5, 3]);
    grip(ctx, wide ? bx1 + 16 : barX + barW * 0.62, yc, AMBER, t, F.fresh && !F.reduce);
    if (F.fresh) tag(ctx, T.hint, barX + 10, yc + 14, rgba(AMBER, 0.95), 12, "left", 700);
    F.add({ id: "cut", x: (bx + bx1) / 2 + 8, y: by + 8 * rh, w: bx1 - bx + 40, hh: 16 * rh + 24, move: (_px, py) => { kRef.current = clamp(Math.round((py - by) / rh), 1, 16); } });

    // the plane: what [CLS] reads with all patches and with what is left
    const P = wide ? plane(bx1 + 40, 14, w - (bx1 + 40) - 14, h - 96, PB) : plane(12, by + 16 * rh + 30, w - 24, h - (by + 16 * rh + 30) - 64, PB);
    ctx.save(); clipTo(ctx, P); patchPaper(ctx, P, T.ax, T.ay);
    X.forEach((v, i) => disc(ctx, P.X(v[0]), P.Y(v[1]), 5, rgba(KCOL[KIND[i]], 0.85 - 0.6 * fade.current[i]), fade.current[i] > 0.5 ? rgba(KCOL[KIND[i]], 0.6) : "#ffffff", 1.2));
    vec(ctx, P, [0, 0], FULL.read, rgba(INK, 0.35), 2.6);
    vec(ctx, P, [0, 0], pr.read.read, BLUE, 3.2);
    ctx.restore();
    const g = dist(pr.read.read, FULL.read);
    // both reads point left along the brightness axis: name them above the middle of each arrow, clear of the dots
    tag(ctx, T.full, P.X(FULL.read[0] / 2), P.Y(FULL.read[1]) - 30, MUTED, 11.5, "center", 600);
    tag(ctx, T.now, P.X(pr.read.read[0] / 2), P.Y(pr.read.read[1]) - 14, BLUE, 12, "center", 700);

    // readouts
    const ry = h - (wide ? 52 : 46);
    tag(ctx, `${T.dropped} ${pc1(pr.droppedShare)}`, wide ? P.X(PB[0]) : 12, ry, INK, 13, "left", 800);
    tag(ctx, `${T.gap} ${fmt(g)}`, wide ? P.X(PB[0]) : 12, ry + 22, MUTED, 12, "left", 600);
    tag(ctx, `${T.kk}: ${kkIn ? T.in : T.out}`, w - (wide ? 14 : 12), ry, kkIn ? GREEN : RED, 13, "right", 800);
  });
  return <Figure canvasRef={ref} props={props} h={420} hm={770} />;
}

/* ------------------------------------------------------------------ */
/* 03 · Merge the most alike pair, again and again (or drop, to compare) */
/* ------------------------------------------------------------------ */

type Method = "merge" | "prune";

export function MergeFig() {
  const T = tokFig.merge;
  const [method, setMethod] = useState<Method>("merge");
  const kRef = useRef(16);
  const pos = useRef<number[][]>(X.map((v) => [...v]));
  const gone = useRef<number[]>(Array(16).fill(0));
  const tween = useTween(8);
  const img = useMealImage();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, k = kRef.current, a = tween(t, F.reduce);
    const tokens: Token[] = method === "merge" ? mergeTo(k) : prune(k).tokens;
    const groups = tokens.filter((tk) => tk.s > 1);
    for (let i = 0; i < 16; i++) {
      const rep = representation(tokens, i), target = rep.token ? rep.token.v : X[i];
      pos.current[i] = [pos.current[i][0] + (target[0] - pos.current[i][0]) * a, pos.current[i][1] + (target[1] - pos.current[i][1]) * a];
      gone.current[i] += ((rep.token ? 0 : 1) - gone.current[i]) * a;
    }
    const S = wide ? 210 : 150, x0 = wide ? 24 : 12, y0 = wide ? 44 : 36;
    tag(ctx, `${T.tokens} ${tokens.length}`, x0, y0 - 18, INK, 13, "left", 800);
    mealCrop(ctx, img.current, x0, y0, S);
    for (let i = 0; i < 16; i++) {
      const c = cell(i, x0, y0, S), rep = representation(tokens, i);
      if (gone.current[i] > 0.02) veil(ctx, c.x, c.y, c.c, c.c, gone.current[i]);
      if (rep.token && rep.token.s > 1) { ctx.fillStyle = tint(groups.indexOf(rep.token), 0.16); ctx.fillRect(c.x, c.y, c.c, c.c); }
    }
    cropGrid(ctx, x0, y0, S);
    for (let i = 0; i < 16; i++) {
      const c = cell(i, x0, y0, S), rep = representation(tokens, i);
      if (rep.err !== null && rep.err > FAR) cellRing(ctx, c.x, c.y, c.c, RED, 3);
      else if (rep.token && rep.token.s > 1) cellRing(ctx, c.x, c.y, c.c, tint(groups.indexOf(rep.token), 0.95), 2);
    }

    // the plane: faint dots for the patches, circles for the tokens left
    const P = wide ? plane(x0 + S + 24, 14, 350, h - 100, PB) : plane(12, y0 + S + 14, w - 24, (w - 24) * 0.83, PB);
    ctx.save(); clipTo(ctx, P); patchPaper(ctx, P, T.ax, T.ay);
    patchDots(ctx, P, (i) => 0.35 * (1 - gone.current[i]), 4);
    tokens.forEach((tk) => {
      if (tk.s < 2) return;
      const m = tk.members.map((i) => pos.current[i]), cx = m.reduce((s, v) => s + v[0], 0) / m.length, cy = m.reduce((s, v) => s + v[1], 0) / m.length;
      tk.members.forEach((i) => seg(ctx, P.X(X[i][0]), P.Y(X[i][1]), P.X(cx), P.Y(cy), "rgba(20,24,33,0.16)", 1));
    });
    ctx.restore();
    const dots = tokens.map((tk) => {
      const m = tk.members.map((i) => pos.current[i]);
      return { x: P.X(m.reduce((s, v) => s + v[0], 0) / m.length), y: P.Y(m.reduce((s, v) => s + v[1], 0) / m.length), r: 5 + 2.2 * Math.sqrt(tk.s), tk };
    });
    dots.forEach((d) => {
      const off = d.tk.members.some((i) => dist(d.tk.v, X[i]) > FAR);
      disc(ctx, d.x, d.y, d.r, d.tk.s > 1 ? tint(groups.indexOf(d.tk), 0.55) : rgba(KCOL[KIND[d.tk.members[0]]], 0.9), off ? RED : INK, off ? 2.4 : 1.2);
    });
    dots.forEach((d, i) => {
      if (d.tk.s < 2) return;
      const clear = dots.every((o, j) => j === i || Math.hypot(o.x - d.x, o.y - d.y) > o.r + d.r + 2);
      if (clear) text(ctx, `${d.tk.s}`, d.x, d.y + 0.5, INK, 11, "center", 800);
    });
    kindNames(ctx, P, T.kinds, 0.85);

    // the score table shrinking as a square, the per-token work as a line
    const N = tokens.length + 1, N0 = 17;
    const tx = wide ? P.X(PB[1]) + 30 : x0 + S + 18, ty = y0, side = wide ? 150 : Math.min(118, w - tx - 12), cs = side / N0;
    tag(ctx, T.table, tx, ty - 18, MUTED, 12, "left", 600);
    ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = "rgba(15,23,42,0.3)"; ctx.strokeRect(tx + 0.5, ty + 0.5, side - 1, side - 1); ctx.restore();
    ctx.fillStyle = rgba(BLUE, 0.7); ctx.fillRect(tx, ty, N * cs, N * cs);
    ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 1; ctx.beginPath();
    for (let r = 1; r < N; r++) { ctx.moveTo(tx, ty + r * cs); ctx.lineTo(tx + N * cs, ty + r * cs); ctx.moveTo(tx + r * cs, ty); ctx.lineTo(tx + r * cs, ty + N * cs); }
    ctx.stroke(); ctx.restore();
    tag(ctx, `${N * N} / ${N0 * N0}${T.cells}`, tx, ty + side + 16, BLUE, wide ? 14 : 12.5, "left", 800);
    tag(ctx, `${T.perToken} ${N} / ${N0}`, tx, ty + side + (wide ? 40 : 36), MUTED, 12, "left", 600);
    const rep = representation(tokens, KK);
    const state = !rep.token ? T.gone : rep.err !== null && rep.err > FAR ? `${T.buried} ${fmt(rep.err)}` : T.alone;
    const ey = wide ? ty + side + 78 : y0 + S + 14 + (w - 24) * 0.83 + 22;
    tag(ctx, T.kk, wide ? tx : x0, ey, MUTED, 12, "left", 600);
    tag(ctx, state, wide ? tx : x0 + textWidth(ctx, T.kk, 12) + 10, wide ? ey + 22 : ey, !rep.token || (rep.err ?? 0) > FAR ? RED : GREEN, wide ? 14 : 13, "left", 800);
    if (wide) tag(ctx, `${T.read} ${fmt(dist(clsRead(tokens).read, FULL.read))}`, tx, ey + 50, MUTED, 12, "left", 600);

    track(ctx, F, t, {
      id: "k", x: x0 + 6, y: h - 36, w: w - 2 * x0 - 12, v: k, min: 2, max: 16, step: 1, color: AMBER,
      label: T.track, value: `${k}`, hint: T.hint, onMove: (v) => { kRef.current = v; },
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={592}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.method}>
        <span>{T.method}</span>
        <button type="button" className={method === "merge" ? "on" : ""} onClick={() => setMethod("merge")}>{T.merge}</button>
        <button type="button" className={method === "prune" ? "on" : ""} onClick={() => setMethod("prune")}>{T.prune}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · log s: a merged token keeps the share its patches had            */
/* ------------------------------------------------------------------ */

/** Six tokens: the last count at which 깍두기 still stands alone, so switching log s off shows a single patch swelling. */
const PROP = propRows(6);

export function PropFig() {
  const T = tokFig.prop;
  const [on, setOn] = useState(true);
  const shown = useRef<number[]>(PROP.rows.map((r) => r.on));
  const readNow = useRef<number[]>([...PROP.readOn]);
  const tween = useTween(7);
  const img = useMealImage();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, a = tween(t, F.reduce);
    PROP.rows.forEach((r, i) => { shown.current[i] += ((on ? r.on : r.off) - shown.current[i]) * a; });
    const target = on ? PROP.readOn : PROP.readOff;
    readNow.current = [readNow.current[0] + (target[0] - readNow.current[0]) * a, readNow.current[1] + (target[1] - readNow.current[1]) * a];
    const x0 = wide ? 24 : 12, rw = wide ? 560 : w - 24, rh = wide ? 52 : 50, y0 = wide ? 44 : 40, Z = wide ? 46 : 44;
    tag(ctx, T.head, x0, y0 - 22, INK, 13, "left", 800);
    const bx = x0 + Z + 14, bw = rw - Z - 14 - 58, max = 0.7;
    PROP.rows.forEach((r, i) => {
      const y = y0 + i * rh, tk = r.token, kind = KIND[tk.members[0]];
      mealCrop(ctx, img.current, x0, y, Z);
      for (let p = 0; p < 16; p++) { if (!tk.members.includes(p)) { const c = cell(p, x0, y, Z); ctx.fillStyle = "rgba(250,250,252,0.82)"; ctx.fillRect(c.x, c.y, c.c, c.c); } }
      ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.25)"; ctx.strokeRect(x0 + 0.5, y + 0.5, Z - 1, Z - 1); ctx.restore();
      tag(ctx, `${T.kinds[kind]} · s = ${tk.s}`, bx, y + 8, KCOL[kind], 12.5, "left", 800);
      const yb = y + 22;
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(bx, yb, bw, 18);
      ctx.fillStyle = rgba(KCOL[kind], 0.75); ctx.fillRect(bx, yb, (shown.current[i] / max) * bw, 18);
      ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.strokeRect(bx + 0.5, yb - 2.5, (r.before / max) * bw, 23); ctx.restore();
      tag(ctx, pc1(shown.current[i]), bx + bw + 52, yb + 9, INK, 13, "right", 800);
    });
    const ly = y0 + PROP.rows.length * rh + 2;
    ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.strokeRect(x0 + 0.5, ly - 6, 22, 12); ctx.restore();
    tag(ctx, T.before, x0 + 30, ly, MUTED, 12, "left", 600);
    tag(ctx, T.after, x0 + 30 + textWidth(ctx, T.before, 12) + 24, ly, MUTED, 12, "left", 600);
    ctx.fillStyle = rgba(BLUE, 0.6); ctx.fillRect(x0 + 30 + textWidth(ctx, T.before, 12) + 8, ly - 6, 12, 12);

    // what [CLS] reads: the unmerged read and the read now
    const P = wide ? plane(x0 + rw + 30, 30, w - (x0 + rw + 30) - 14, h - 90, PB) : plane(12, ly + 22, w - 24, h - (ly + 22) - 56, PB);
    ctx.save(); clipTo(ctx, P); patchPaper(ctx, P, T.ax, T.ay);
    patchDots(ctx, P, () => 0.35, 4);
    vec(ctx, P, [0, 0], FULL.read, rgba(INK, 0.35), 2.6);
    vec(ctx, P, [0, 0], readNow.current, BLUE, 3.2);
    ctx.restore();
    tag(ctx, T.full, P.X(FULL.read[0]) - 10, P.Y(FULL.read[1]) - 12, MUTED, 11.5, "right", 600);
    const g = dist(readNow.current, FULL.read);
    tag(ctx, `${T.gap} ${fmt(g)}`, wide ? P.X(PB[0]) : x0, h - (wide ? 34 : 30), on ? GREEN : RED, 14, "left", 800);
    tag(ctx, on ? T.onNote : T.offNote, wide ? P.X(PB[0]) : x0, h - (wide ? 12 : 8), MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={680}>
      <div className="ad-ctl ad-seg" role="group" aria-label="log s">
        <span>log s</span>
        <button type="button" className={on ? "on" : ""} onClick={() => setOn(true)}>{T.on}</button>
        <button type="button" className={!on ? "on" : ""} onClick={() => setOn(false)}>{T.off}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · Bipartite soft matching: every A draws one edge, keep the best r */
/* ------------------------------------------------------------------ */

const EDGES = bipartite(8).edges.slice().sort((p, q) => q.sim - p.sim);

export function MatchFig() {
  const T = tokFig.match;
  const rRef = useRef(0);
  const img = useMealImage();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, r = rRef.current, kept = new Set(EDGES.slice(0, r).map((e) => e.a));
    const S = wide ? 300 : Math.min(300, w - 24), x0 = wide ? 24 : (w - S) / 2, y0 = wide ? 44 : 40;
    tag(ctx, `${T.tokens} ${16 - r}`, x0, y0 - 18, INK, 13, "left", 800);
    mealCrop(ctx, img.current, x0, y0, S);
    // B patches that absorb something share a tint with the A patches they absorb
    const absorbers = [...new Set(EDGES.slice(0, r).map((e) => e.b))].sort((p, q) => p - q);
    for (let i = 0; i < 16; i++) {
      const c = cell(i, x0, y0, S);
      const e = EDGES.find((q) => q.a === i), g = kept.has(i) && e ? absorbers.indexOf(e.b) : absorbers.indexOf(i);
      if (g >= 0) { ctx.fillStyle = tint(g, 0.22); ctx.fillRect(c.x, c.y, c.c, c.c); }
    }
    cropGrid(ctx, x0, y0, S);
    for (let i = 0; i < 16; i++) {
      const c = cell(i, x0, y0, S), isA = i % 2 === 0;
      ctx.save(); ctx.fillStyle = isA ? AMBER : BLUE; ctx.fillRect(c.x + 3, c.y + 3, 16, 16); ctx.restore();
      text(ctx, isA ? "A" : "B", c.x + 11, c.y + 11.5, "#ffffff", 11, "center", 800);
      if (kept.has(i)) cellRing(ctx, c.x, c.y, c.c, tint(absorbers.indexOf(EDGES.find((q) => q.a === i)!.b), 0.95), 2.5);
    }
    cellRing(ctx, cell(KK, x0, y0, S).x, cell(KK, x0, y0, S).y, S / 4, rgba(KCOL.kkak, 0.9), 2);
    // edges: each A to its most similar B
    EDGES.forEach((e, rank) => {
      const A = cell(e.a, x0, y0, S), B = cell(e.b, x0, y0, S), on = rank < r;
      const dx = B.cx - A.cx, dy = B.cy - A.cy, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      const sx = A.cx + ux * 10, sy = A.cy + uy * 10, ex = B.cx - ux * 14, ey = B.cy - uy * 14;
      seg(ctx, sx, sy, ex, ey, on ? AMBER : "rgba(15,23,42,0.35)", on ? 3 : 1.4, on ? undefined : [4, 4], "round");
      if (on) {
        ctx.save(); ctx.fillStyle = AMBER; ctx.beginPath();
        ctx.moveTo(ex + ux * 6, ey + uy * 6); ctx.lineTo(ex - uy * 6 - ux * 6, ey + ux * 6 - uy * 6); ctx.lineTo(ex + uy * 6 - ux * 6, ey - ux * 6 - uy * 6);
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
    });

    // the edges ranked by similarity, cut at r
    const lx = wide ? x0 + S + 40 : 12, lx1 = wide ? w - 24 : w - 12, ly = wide ? y0 + 4 : y0 + S + 34, lh = wide ? 27 : 23;
    tag(ctx, T.list, lx, ly - 18, MUTED, 12, "left", 600);
    EDGES.forEach((e, rank) => {
      const y = ly + 6 + rank * lh, on = rank < r;
      tag(ctx, `${rank + 1}`, lx, y, on ? AMBER : MUTED, 12, "left", 800);
      tag(ctx, `A ${T.kinds[KIND[e.a]]} · B ${T.kinds[KIND[e.b]]}`, lx + 24, y, on ? INK : MUTED, wide ? 13 : 12, "left", on ? 700 : 500);
      tag(ctx, e.sim.toFixed(3), lx1, y, on ? INK : MUTED, wide ? 13 : 12, "right", on ? 700 : 500);
    });
    if (r > 0 && r < 8) seg(ctx, lx, ly + 6 + (r - 0.5) * lh, lx1, ly + 6 + (r - 0.5) * lh, AMBER, 1.6, [5, 3]);
    const out = bipartite(r).out, kk = representation(out, KK);
    tag(ctx, `${T.kk}: ${kk.err !== null && kk.err > FAR ? T.buried : T.alone}`, lx, ly + 6 + 8 * lh + 6, GREEN, 13, "left", 800);

    track(ctx, F, t, {
      id: "r", x: (wide ? lx : 12) + 6, y: h - 36, w: (wide ? lx1 - lx : w - 24) - 12, v: r, min: 0, max: 8, step: 1, color: AMBER,
      label: T.track, value: `r = ${r}`, hint: T.hint, onMove: (v) => { rRef.current = v; },
    });
  });
  return <Figure canvasRef={ref} props={props} h={420} hm={664} />;
}
