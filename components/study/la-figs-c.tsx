"use client";

/** Linear-algebra essay figures for 06 (SVD: rotate, stretch, rotate; the cat rebuilt from rank-1 sheets) and
 *  07 (PCA: the colour cloud, the direction of greatest spread, what one direction keeps). */

import { useRef, useState } from "react";
import { COL, INK, MUTED, clamp, clipTo, disc, fmt, grip, hbar, paper, plane, rgba, seg, tag, text, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import samples from "./meal-grids.json";
const { gray64: LA_GRAY64, rgb32: LA_RGB32 } = samples;
import { CELLS32, GRAY_SHUFFLED, NO_BG, approx, pcaOf, recon, svdOf, useHeadImage } from "./la-draw";
import { laFig } from "./la-essay-copy";
import { mul2, spreadAt, spreadOf, svd2, svdStage, type M, type V } from "./la-essay-math";
import {
  EYE_COL, arrowPx, blitMap, cam3, catOn, clipPoly, drawCube, liveMap, mapSlot, rgbCss, signedRgb, stageOf, stages, swatchPx, turnHandle, view3,
} from "./la-figkit";
import { CELLS, EYE64, cell, coords, keepK, rms, stored } from "./la-math";
import { vtxt } from "./la-figs-a";

const EYE = cell(LA_RGB32, "eyeL");

/* ------------------------------------------------------------------ */
/* 06 · any 2 x 2 matrix is rotate, stretch, rotate                     */
/* ------------------------------------------------------------------ */

const RB: Bounds = [-2.3, 2.3, -1.75, 1.75];
const RSR_M0: M = [[1.2, 0.7], [0.3, 0.8]];
const CIRCLE: V[] = Array.from({ length: 73 }, (_, i) => [Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)]);

export function RsrFig() {
  const T = laFig.rsr;
  const img = useHeadImage();
  const Mx = useRef<M>(RSR_M0.map((r) => [...r]));
  const [sv, setS] = useState(0);
  const [edited, setEdited] = useState(false);
  const play = useRef({ on: false, t0: -1, at: -1 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    let s = sv;
    const A = play.current;
    if (A.on) {
      if (A.t0 < 0) A.t0 = t;
      s = f.reduce ? 3 : clamp((t - A.t0) / 1.3, 0, 3);
      if (s >= 3) { A.on = false; setS(3); } else if (Math.floor(s) !== A.at) { A.at = Math.floor(s); setS(A.at + 0.5); }
    }
    const m = Mx.current, d = svd2(m), Tm = svdStage(m, s), wide = w >= 620;
    const rh = (w - 16) * 0.76, P = wide ? plane(10, 34, w * 0.62 - 10, h - 44, RB) : plane(8, 34, w - 16, rh, RB);
    stages(ctx, T.stages, s, 16, 18, wide ? 28 : 16, wide ? 13 : 11.5);
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.5);
    // where the circle ends up, dashed, and the circle with the cat on it now
    const target = CIRCLE.map((p) => mul2(m, p)), now = CIRCLE.map((p) => mul2(Tm, p));
    ctx.save(); ctx.strokeStyle = rgba(INK, 0.35); ctx.lineWidth = 1.2; ctx.setLineDash([5, 5]); ctx.beginPath();
    target.forEach((p, i) => (i ? ctx.lineTo(P.X(p[0]), P.Y(p[1])) : ctx.moveTo(P.X(p[0]), P.Y(p[1])))); ctx.stroke(); ctx.restore();
    ctx.save(); clipPoly(ctx, P, now); catOn(ctx, P, img.current, Tm, [-1, 1, -1, 1], 0.95); ctx.restore();
    ctx.save(); ctx.strokeStyle = COL.q; ctx.lineWidth = 2; ctx.beginPath();
    now.forEach((p, i) => (i ? ctx.lineTo(P.X(p[0]), P.Y(p[1])) : ctx.moveTo(P.X(p[0]), P.Y(p[1])))); ctx.stroke(); ctx.restore();
    ctx.restore();
    // the two input directions that end up as the axes of the ellipse
    const v1 = [Math.cos(d.theta), -Math.sin(d.theta)], v2 = [Math.sin(d.theta), Math.cos(d.theta)];
    const a1 = mul2(Tm, v1), a2 = mul2(Tm, v2);
    arrowPx(ctx, P.X(0), P.Y(0), P.X(a1[0]), P.Y(a1[1]), COL.q, 3.2, "#ffffff");
    arrowPx(ctx, P.X(0), P.Y(0), P.X(a2[0]), P.Y(a2[1]), COL.b, 3.2, "#ffffff");
    const late = s > 2.5;
    tag(ctx, late ? "σ₁u₁" : "v₁", P.X(a1[0]) + 10 * Math.sign(a1[0] || 1), P.Y(a1[1]) - 12, COL.q, 13, a1[0] >= 0 ? "left" : "right", 800);
    tag(ctx, late ? "σ₂u₂" : "v₂", P.X(a2[0]) + 10 * Math.sign(a2[0] || 1), P.Y(a2[1]) - 12, COL.b, 13, a2[0] >= 0 ? "left" : "right", 800);
    // at the end, the matrix's own columns can be dragged
    if (s > 2.98) {
      [0, 1].forEach((j) => {
        const c = [m[0][j], m[1][j]], x = P.X(c[0]), y = P.Y(c[1]), col = j ? COL.neg : COL.win;
        arrowPx(ctx, P.X(0), P.Y(0), x, y, rgba(col, 0.75), 1.8);
        grip(ctx, x, y, col, t, f.fresh && j === 0 && !f.reduce);
        f.add({ id: `c${j}`, x, y, move: (mx, my) => {
          Mx.current[0][j] = Math.round(clamp(P.U(mx), -2.1, 2.1) * 20) / 20;
          Mx.current[1][j] = Math.round(clamp(P.V(my), -1.6, 1.6) * 20) / 20;
          if (!edited) setEdited(true);
        } });
      });
      if (f.fresh) tag(ctx, T.hint, Math.min(P.X(m[0][0]) + 16, w - 130), P.Y(m[1][0]) + 26, COL.win, 12, "left", 700);
    } else if (f.fresh && s < 0.01 && !A.on) tag(ctx, T.playHint, P.X(0), P.Y(-1.35), EYE_COL, 12, "center", 700);

    // readouts
    const rx = wide ? w * 0.62 + 22 : 16, ry = wide ? 70 : 34 + rh + 26;
    text(ctx, `W = [ ${fmt(m[0][0])}  ${fmt(m[0][1])} ; ${fmt(m[1][0])}  ${fmt(m[1][1])} ]`, rx, ry, INK, 13.5, "left", 700);
    text(ctx, `σ₁ ${fmt(d.s1, 3)}`, rx, ry + 34, COL.q, 20, "left", 800);
    text(ctx, `σ₂ ${fmt(Math.abs(d.s2), 3)}`, rx + (wide ? 130 : 150), ry + 34, COL.b, 20, "left", 800);
    text(ctx, T.what[clamp(Math.floor(s), 0, 2)], rx, ry + 66, MUTED, 12.5, "left", 700);
    if (d.s2 < 0) text(ctx, T.flip, rx, ry + 88, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={440}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.progress} <b>{T.stages[stageOf(sv)]}</b></span>
        <input type="range" min={0} max={3} step={0.01} value={sv} onChange={(e) => { play.current.on = false; setS(Number(e.target.value)); }} />
      </label>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { play.current = { on: true, t0: -1, at: -1 }; setS(0); }}>{T.play}</button>
        {edited ? <button type="button" onClick={() => { Mx.current = RSR_M0.map((r) => [...r]); setEdited(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · the photo rebuilt from its strongest rank-1 sheets              */
/* ------------------------------------------------------------------ */

const g3 = (v: number): V => [v, v, v];

export function StackFig() {
  const T = laFig.stack;
  const [k, setK] = useState(1);
  const [shuf, setShuf] = useState(false);
  const slots = useRef([mapSlot(), mapSlot(), mapSlot()]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const d = svdOf(shuf), A = shuf ? GRAY_SHUFFLED : LA_GRAY64, Ak = approx(shuf, k), wide = w >= 620, i = k - 1;
    const maxU = Math.max(...d.U.map((r) => Math.abs(r[i]))), maxV = Math.max(...d.V.map((r) => Math.abs(r[i])));
    const cvA = liveMap(slots.current[0], `A${shuf}`, 64, 64, (r, c) => g3(A[r][c]));
    const cvK = liveMap(slots.current[1], `K${shuf}:${k}`, 64, 64, (r, c) => g3(Ak[r][c]));
    const cvS = liveMap(slots.current[2], `S${shuf}:${k}`, 64, 64, (r, c) => signedRgb(d.U[r][i] * d.V[c][i], maxU * maxV));
    const S1 = wide ? 150 : 96, S2 = wide ? 232 : w - 32 - S1 - 12, S3 = wide ? 150 : 96, top = 30;
    const xA = 16, xK = wide ? xA + S1 + 26 : xA + S1 + 12, xS = wide ? xK + S2 + 40 : xA + 14, yS = wide ? top + 14 : top + Math.max(S1, S2) + 44;
    text(ctx, wide ? T.orig : T.origShort, xA, top - 12, MUTED, 12, "left", 700);
    blitMap(ctx, cvA, xA, top, S1);
    text(ctx, `${T.sum} ${k}${T.sheets}`, xK, top - 12, INK, 12.5, "left", 800);
    blitMap(ctx, cvK, xK, top, S2);
    if (!shuf) {
      const kk = S2 / 64;
      ctx.save(); ctx.strokeStyle = EYE_COL; ctx.lineWidth = 2;
      ctx.strokeRect(xK + EYE64.c0 * kk - 1, top + EYE64.r0 * kk - 1, (EYE64.c1 - EYE64.c0) * kk + 2, (EYE64.r1 - EYE64.r0) * kk + 2);
      ctx.restore();
    }
    // the k-th sheet alone: a column profile u times a row profile v
    text(ctx, `${k}${T.kth}`, xS + 12, yS - 14, MUTED, 12, "left", 700);
    const bt = 8;
    blitMap(ctx, cvS, xS + bt + 4, yS + bt + 4, S3);
    for (let r = 0; r < 64; r++) {
      const kk = S3 / 64;
      ctx.fillStyle = rgbCss(signedRgb(d.U[r][i], maxU)); ctx.fillRect(xS, yS + bt + 4 + r * kk, bt, kk + 0.5);
      ctx.fillStyle = rgbCss(signedRgb(d.V[r][i], maxV)); ctx.fillRect(xS + bt + 4 + r * kk, yS, kk + 0.5, bt);
    }
    tag(ctx, "u", xS - 4, yS + bt + 4 + S3 / 2, MUTED, 12, "right", 800);
    tag(ctx, "vᵀ", xS + bt + 10 + S3, yS + 4, MUTED, 12, "left", 800);
    tag(ctx, `σ ${fmt(d.S[i], 2)}`, xS + bt + 4, yS + bt + S3 + 18, COL.q, 12.5, "left", 800);

    // readouts
    const rx = wide ? xS + bt + S3 + 30 : xS + bt + S3 + 26, ry = wide ? top + 10 : yS + 8;
    text(ctx, T.err, rx, ry, MUTED, 12, "left", 700);
    text(ctx, fmt(rms(A, Ak), 3), rx, ry + 24, INK, 22, "left", 800);
    if (!shuf) {
      text(ctx, T.eyeErr, rx, ry + 56, EYE_COL, 12, "left", 700);
      text(ctx, fmt(rms(A, Ak, EYE64.r0, EYE64.r1, EYE64.c0, EYE64.c1), 3), rx, ry + 80, EYE_COL, 22, "left", 800);
    }
    text(ctx, T.stored, rx, ry + 112, MUTED, 12, "left", 700);
    text(ctx, `${stored(k).toLocaleString("en-US")} / 4,096`, rx, ry + 134, stored(k) > 4096 ? COL.neg : INK, 15, "left", 800);

    // the spectrum, log scale; drag along it to choose k
    const sx = 16, sw = w - 32, sy = h - (wide ? 96 : 92), sh = wide ? 62 : 56, bwid = sw / 64;
    const lo = Math.log10(0.1), hi = Math.log10(50);
    text(ctx, T.sigma, sx, sy - 12, MUTED, 12, "left", 700);
    d.S.forEach((v, j) => {
      const hh = (sh * (Math.log10(Math.max(v, 0.1)) - lo)) / (hi - lo);
      ctx.fillStyle = j < k ? rgba(COL.q, 0.9) : "rgba(15,23,42,0.18)";
      ctx.fillRect(sx + j * bwid + 0.5, sy + sh - hh, Math.max(1, bwid - 1), hh);
    });
    const kx = sx + k * bwid;
    seg(ctx, kx, sy - 4, kx, sy + sh + 4, COL.q, 1.6);
    grip(ctx, kx, sy + sh + 12, COL.q, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, kx + 18, sy + sh + 12, COL.q, 12, "left", 700);
    f.add({ id: "k", x: sx + sw / 2, y: sy + sh / 2 + 6, w: sw + 20, hh: sh + 30, move: (mx) => {
      const nk = clamp(Math.round((mx - sx) / bwid), 1, 64);
      if (nk !== k) setK(nk);
    } });
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={560}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.k} <b>{k}</b></span>
        <input type="range" min={1} max={64} step={1} value={k} onChange={(e) => setK(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.order}>
        <span>{T.order}</span>
        {T.orders.map((o, j) => <button type="button" key={o} className={shuf === (j === 1) ? "on" : ""} onClick={() => setShuf(j === 1)}>{o}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · the colour cloud with its principal axes; keep k of them        */
/* ------------------------------------------------------------------ */

const PC_COL = [COL.q, COL.b, "#8a8f99"];

export function CloudFig({ keep = false }: { keep?: boolean }) {
  const T = laFig.cloud;
  const [kk, setKk] = useState(3);
  const [noBg, setNoBg] = useState(false);
  const view = useRef(view3(-1.05, 0.22));
  const st = useRef<{ shown: V[]; key: string; last: number }>({ shown: [], key: "", last: 0 });
  const slot = useRef(mapSlot());
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const nb = keep && noBg, p = pcaOf(nb), pts = nb ? NO_BG : CELLS32, wide = w >= 620, S = st.current, dt = clamp(t - S.last, 0, 0.1);
    S.last = t;
    if (S.key !== String(nb)) { S.shown = pts.map((v) => [...v]); S.key = String(nb); }
    const k = keep ? kk : 3, a = f.reduce ? 1 : Math.min(1, dt * 5);
    pts.forEach((v, i) => { const g = k < 3 ? keepK(p, v, k) : v; S.shown[i] = S.shown[i].map((x, j) => x + (g[j] - x) * a); });
    if (!keep && f.fresh && !f.reduce) view.current.yaw += dt * 0.22;
    const bx = 8, by = 8, bw = !keep ? w - 16 : wide ? w * 0.58 : w - 16, bh = !keep ? h - 16 : wide ? h - 16 : h * 0.58;
    const C = cam3(view.current, bx + bw / 2, by + bh / 2 + 4, Math.min(bw, bh) / 1.9);
    drawCube(ctx, C, T.ch, { gray: true, black: T.black, white: T.white });
    S.shown.forEach((q, i) => { const s = C(q); disc(ctx, s[0], s[1], keep ? 2 : 2.4, rgbCss(pts[i], 0.9), "rgba(15,23,42,0.22)", 0.6); });
    // principal axes from the mean, 2.5 standard deviations each way (only once the essay has named them)
    if (keep) {
      p.dirs.forEach((u, j) => {
        const L = (j ? 2.5 : 1.5) * Math.sqrt(Math.max(p.vals[j], 0)), a1 = C(p.mean.map((m, i) => m - L * u[i])), a2 = C(p.mean.map((m, i) => m + L * u[i]));
        seg(ctx, a1[0], a1[1], a2[0], a2[1], rgba(PC_COL[j], j >= k ? 0.3 : 0.95), j === 0 ? 2.6 : 2.2, undefined, "round");
        if (j < 2) tag(ctx, `PC${j + 1}`, Math.min(a2[0] + 8, bx + bw - 34), Math.max(a2[1] - 8, by + 10), PC_COL[j], 12.5, "left", 800);
      });
      const mu = C(p.mean); disc(ctx, mu[0], mu[1], 4, "#ffffff", INK, 1.6);
    }
    const ei = pts.indexOf(EYE);
    if (ei >= 0) { const q = C(S.shown[ei]); disc(ctx, q[0], q[1], 6.5, rgbCss(EYE), EYE_COL, 2.4); }
    turnHandle(f, view.current, bx, by, bw, bh);
    if (f.fresh) tag(ctx, T.turn, bx + bw - 6, by + bh - 4, MUTED, 11.5, "right", 600);

    if (!keep) return;
    // readouts
    const rx = wide ? bx + bw + 18 : 16, ry = wide ? 34 : by + bh + 24, rw = w - 16 - rx;
    text(ctx, T.share, rx, ry, MUTED, 12, "left", 700);
    let sx0 = rx;
    p.share.forEach((v, j) => { ctx.fillStyle = PC_COL[j]; ctx.fillRect(sx0, ry + 12, Math.max(2, rw * v - 1), 18); sx0 += rw * v; });
    text(ctx, p.share.map((v, j) => `PC${j + 1} ${fmt(v * 100, 1)}%`).join("  ·  "), rx, ry + 44, INK, 12.5, "left", 700);
    const ms = wide ? Math.min(rw * 0.55, 150) : Math.min(120, rw * 0.36), my = ry + 76;
    const rec = recon(nb, k);
    const cv = liveMap(slot.current, `${nb}:${k}`, 32, 32, (r, c) => rec[r * 32 + c]);
    text(ctx, `${k}${T.kept}`, rx, my - 4, INK, 12.5, "left", 800);
    blitMap(ctx, cv, rx, my + 6, ms, ms);
    const kz = ms / 32;
    ctx.save(); ctx.strokeStyle = EYE_COL; ctx.lineWidth = 2; ctx.strokeRect(rx + CELLS.eyeL[1] * kz - 1, my + 6 + CELLS.eyeL[0] * kz - 1, kz + 2, kz + 2); ctx.restore();
    const sx = rx + ms + 16, re = keepK(p, EYE, k);
    if (sx + 80 < w) {
      [[EYE, T.eye], [re, T.eyeRec]].forEach(([v, n], j) => {
        const yy = my + 6 + j * 58;
        swatchPx(ctx, v as V, sx, yy, 36, 36);
        text(ctx, n as string, sx + 44, yy + 10, j ? EYE_COL : MUTED, 12, "left", 700);
        text(ctx, vtxt(v as V), sx + 44, yy + 28, INK, 12, "left", 700);
      });
    }
    const c = coords(p, EYE);
    text(ctx, `${T.coords} ${fmt(c[0], 3)}, ${fmt(c[1], 3)}`, rx, my + ms + 26, MUTED, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={keep ? 400 : 420} hm={keep ? 640 : 380}>
      {keep ? (
        <>
          <div className="ad-ctl ad-seg" role="group" aria-label={T.k}>
            <span>{T.k}</span>
            {[1, 2, 3].map((n) => <button type="button" key={n} className={kk === n ? "on" : ""} onClick={() => setKk(n)}>{n}</button>)}
          </div>
          <div className="ad-ctl ad-seg" role="group" aria-label={T.set}>
            <span>{T.set}</span>
            {T.sets.map((s, j) => <button type="button" key={s} className={noBg === (j === 1) ? "on" : ""} onClick={() => setNoBg(j === 1)}>{s}</button>)}
          </div>
        </>
      ) : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · turn a line through the cloud: where do the shadows spread most */
/* ------------------------------------------------------------------ */

const PALL = pcaOf(false);
const PTS = CELLS32.map((v) => coords(PALL, v).slice(0, 2));
const EYE_PT = coords(PALL, EYE).slice(0, 2);
const SB: Bounds = [-1.1, 0.45, -0.5, 0.32];

export function SpinFig() {
  const T = laFig.spin;
  const phi = useRef(1.05);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, ph = phi.current, u = [Math.cos(ph), Math.sin(ph)], n = [-u[1], u[0]];
    const sh0 = (w - 16) * 0.5, P = wide ? plane(10, 10, w * 0.62 - 10, h - 20, SB) : plane(8, 8, w - 16, sh0, SB);
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.25);
    seg(ctx, P.X(-3 * u[0]), P.Y(-3 * u[1]), P.X(3 * u[0]), P.Y(3 * u[1]), rgba(COL.q, 0.75), 1.6);
    PTS.forEach((q, i) => { disc(ctx, P.X(q[0]), P.Y(q[1]), 2, rgbCss(CELLS32[i], 0.9), "rgba(15,23,42,0.22)", 0.6); });
    // every point's shadow on the line, as a tick across it
    PTS.forEach((q, i) => {
      const s = q[0] * u[0] + q[1] * u[1], x = P.X(s * u[0]), y = P.Y(s * u[1]);
      seg(ctx, x - n[0] * 6, y + n[1] * 6, x + n[0] * 6, y - n[1] * 6, rgbCss(CELLS32[i], 0.55), 1.2);
    });
    const es = EYE_PT[0] * u[0] + EYE_PT[1] * u[1];
    seg(ctx, P.X(EYE_PT[0]), P.Y(EYE_PT[1]), P.X(es * u[0]), P.Y(es * u[1]), EYE_COL, 1.4, [3, 3]);
    disc(ctx, P.X(EYE_PT[0]), P.Y(EYE_PT[1]), 5.5, rgbCss(EYE), EYE_COL, 2);
    ctx.restore();
    tag(ctx, T.ax1, P.X(SB[1]) - 6, P.Y(0) + 14, MUTED, 11.5, "right", 700);
    tag(ctx, T.ax2, P.X(0) - 6, P.Y(SB[3]) + 12, MUTED, 11.5, "right", 700);
    const R = 0.27, hx = P.X(R * u[0]), hy = P.Y(R * u[1]);
    grip(ctx, hx, hy, COL.q, t, f.fresh && !f.reduce);
    if (f.fresh) { const left = hx > w - 130; tag(ctx, T.hint, left ? hx - 16 : hx + 18, left ? hy + 26 : hy + 4, COL.q, 12, left ? "right" : "left", 700); }
    f.add({ id: "line", x: hx, y: hy, move: (mx, my) => {
      const a = Math.atan2(P.V(my), P.U(mx));
      phi.current = a < 0 ? a + Math.PI : a;
    } });

    // readout: spread of the shadows, and how it changes with the angle
    const rx = wide ? w * 0.62 + 22 : 16, ry = wide ? 40 : sh0 + 36, rw = w - 16 - rx, deg = (ph * 180) / Math.PI;
    const sp = spreadOf(PTS, ph);
    text(ctx, `${T.angle} ${fmt(deg, 0)}°`, rx, ry, MUTED, 12.5, "left", 700);
    text(ctx, T.spread, rx, ry + 24, MUTED, 12, "left", 700);
    text(ctx, fmt(sp, 4), rx, ry + 50, COL.q, 24, "left", 800);
    const cx = rx, cy = ry + 82, cw = rw, chh = wide ? 120 : 92, vmax = PALL.vals[0] * 1.08;
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.25)"; ctx.lineWidth = 1; ctx.strokeRect(cx, cy, cw, chh); ctx.restore();
    ctx.save(); ctx.strokeStyle = COL.q; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI, x = cx + (i / 90) * cw, y = cy + chh - (chh * spreadAt(PALL.vals[0], PALL.vals[1], a)) / vmax;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke(); ctx.restore();
    const mx = cx + (ph / Math.PI) * cw, my = cy + chh - (chh * sp) / vmax;
    seg(ctx, mx, cy, mx, cy + chh, rgba(COL.q, 0.5), 1, [3, 3]);
    disc(ctx, mx, my, 5, COL.q, "#ffffff", 1.6);
    ["0°", "90°", "180°"].forEach((s, i) => text(ctx, s, cx + (i * cw) / 2, cy + chh + 12, MUTED, 11, i === 0 ? "left" : i === 2 ? "right" : "center", 600));
    hbar(ctx, rx, cy + chh + 30, cw, 8, sp / PALL.vals[0], rgba(COL.q, 0.7));
    text(ctx, `${T.ofMax} ${fmt((sp / PALL.vals[0]) * 100, 1)}%`, rx, cy + chh + 50, MUTED, 12, "left", 700);
  });
  return <Figure canvasRef={ref} props={props} h={380} hm={450} />;
}
