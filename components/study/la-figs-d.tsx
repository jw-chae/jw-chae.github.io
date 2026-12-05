"use client";

/** Linear-algebra essay figures added for the "why" rewrite: 04 (what a ReLU adds: |d| from two ReLUs, which no single row can
 *  compute; d is a cell's brightness minus the photo's mean brightness) and 06 (a 3 x 3 picture split into rank-1 sheets; tap a
 *  cell and a second sheet appears). */

import { useRef, useState } from "react";
import { COL, INK, MUTED, clamp, clipTo, disc, fmt, grip, hbar, paper, plane, rgba, seg, tag, text, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import samples from "./meal-grids.json";
const { rgb32: LA_RGB32 } = samples;
import { laFig } from "./la-essay-copy";
import { EYE_COL, blitMap, liveMap, mapSlot, rgbCss, signedRgb } from "./la-figkit";
import { CELLS, YCC, dot, svd } from "./la-math";

/* ------------------------------------------------------------------ */
/* 04 · one row gives f(−x) = −f(x); two ReLUs give |d|                 */
/* ------------------------------------------------------------------ */

/** d: a cell's brightness (the JPEG Y row) minus the mean brightness of all 1,024 cells, i.e. the Y row applied to the centred colour. */
const Y_OF: number[][] = LA_RGB32.map((row) => row.map((v) => dot(YCC[0], v)));
const Y_MEAN = Y_OF.flat().reduce((s, v) => s + v, 0) / 1024;
const CR: number[][] = Y_OF.map((row) => row.map((v) => v - Y_MEAN));
const CR_ALL = CR.flat();
/** The 파 cell sits 0.145 below the mean, the 밥 cell 0.144 above it. */
const EYE_RC = CELLS.ear, EAR_RC = CELLS.cream;
const CR_EYE = CR[EYE_RC[0]][EYE_RC[1]], CR_EAR = CR[EAR_RC[0]][EAR_RC[1]];
const EAR_COL = "#c2417a";
const AB: Bounds = [-0.21, 0.21, -0.2, 0.21];
const HX = 0.1;
const A0 = 1;
/** The output for a cell with this d: one row a·d, ReLU(d), or ReLU(d) + ReLU(−d) = |d|. */
const outOf = (mode: number, a: number, x: number) => (mode === 0 ? a * x : mode === 1 ? Math.max(0, x) : Math.max(0, x) + Math.max(0, -x));
const sgn = (v: number) => (v > 0.0005 ? `+${fmt(v, 3)}` : fmt(v, 3));

export function AbsFig() {
  const T = laFig.abs;
  const [mode, setMode] = useState(0);
  const slope = useRef(A0);
  const slot = useRef(mapSlot());
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, a = slope.current;
    const P = wide ? plane(12, 34, w * 0.5 - 12, h - 50, AB) : plane(8, 34, w - 16, 228, AB);
    const L = P.X(AB[0]), R = P.X(AB[1]), Y0 = P.Y(0);

    ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.05);
    // every cell's d as a tick on the axis (the darkest cells fall off the left edge)
    CR_ALL.forEach((x) => seg(ctx, P.X(x), Y0 - 4, P.X(x), Y0 + 4, "rgba(15,23,42,0.16)", 1));
    // the target |d|, dashed
    ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = rgba(COL.q, 0.75); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(L, P.Y(-AB[0])); ctx.lineTo(P.X(0), Y0); ctx.lineTo(R, P.Y(AB[1])); ctx.stroke(); ctx.restore();
    // the current output
    ctx.strokeStyle = COL.b; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const x = AB[0] + ((AB[1] - AB[0]) * i) / 140, y = outOf(mode, a, x);
      if (i === 0) ctx.moveTo(P.X(x), P.Y(y)); else ctx.lineTo(P.X(x), P.Y(y));
    }
    ctx.stroke();
    ctx.restore();
    // the 파 and the 밥 cell: d of opposite sign, nearly the same size
    const pts: [number, string, string][] = [[CR_EYE, T.eye, EYE_COL], [CR_EAR, T.ear, EAR_COL]];
    pts.forEach(([x, name, c], i) => {
      const y = outOf(mode, a, x), px = P.X(x), py = P.Y(y);
      seg(ctx, px, Y0, px, py, rgba(c, 0.6), 1.4, [3, 3]);
      disc(ctx, px, py, 5.5, c, "#ffffff", 1.6);
      tag(ctx, name, px + (i === 0 ? 8 : -8), py + (y < 0 ? 16 : -14), c, 12, i === 0 ? "left" : "right", 700);
    });
    tag(ctx, `${T.red}  ${T.xAxis}`, R - 4, Y0 + 15, MUTED, 11.5, "right", 700);
    tag(ctx, T.yAxis, P.X(0) + 6, P.Y(AB[3]) + 10, MUTED, 12, "left", 700);
    tag(ctx, T.cyan, L + 6, Y0 + 15, MUTED, 11.5, "left", 700);
    tag(ctx, T.target, P.X(-0.045) + 10, P.Y(0.045), COL.q, 12, "left", 700);

    // one row: drag the end of the line to change its slope
    if (mode === 0) {
      const hx = P.X(HX), hy = P.Y(a * HX);
      grip(ctx, hx, hy, COL.b, t, f.fresh && !f.reduce);
      if (f.fresh) tag(ctx, T.hint, hx - 22, hy - 4, COL.b, 12, "right", 700);
      f.add({ id: "a", x: hx, y: hy, r: 24, move: (_px, py) => { slope.current = clamp(P.V(py) / HX, -1.6, 2); } });
    }

    // the 1,024 cells painted by the output
    const ms = wide ? Math.min(186, h - 120) : 128;
    const mx = wide ? w * 0.53 : 16, my = wide ? 50 : 34 + 228 + 38;
    text(ctx, T.map, mx, my - 16, INK, 12.5, "left", 800);
    const cv = liveMap(slot.current, `${mode}:${a.toFixed(3)}`, 32, 32, (r, c) => signedRgb(outOf(mode, a, CR[r][c]), 0.2));
    blitMap(ctx, cv, mx, my, ms, ms);
    const k = ms / 32;
    ([[EYE_RC, EYE_COL], [EAR_RC, EAR_COL]] as [[number, number], string][]).forEach(([[r, c], col]) => {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeRect(mx + c * k - 1, my + r * k - 1, k + 2, k + 2); ctx.restore();
    });
    tag(ctx, T.legend, mx, my + ms + 14, MUTED, 11.5, "left", 600);

    // readouts
    const rx = mx + ms + (wide ? 22 : 14), ry = my + 6, size = wide ? 13 : 12;
    pts.forEach(([x, name, c], i) => {
      const yy = ry + i * (wide ? 58 : 52);
      text(ctx, `${name}  ${T.xAxis} ${sgn(x)}`, rx, yy, c, size, "left", 700);
      text(ctx, `${T.out} ${sgn(outOf(mode, a, x))}`, rx, yy + 22, INK, size + 2, "left", 800);
    });
    const vy = wide ? my + ms + 46 : ry + 2 * 52 + 4;
    const vx = wide ? mx : rx;
    T.verdict[mode].forEach((line, i) => text(ctx, line, vx, vy + i * 20, mode === 0 ? COL.neg : COL.win, wide ? 13 : 11.5, "left", 700));
    if (mode === 0) text(ctx, `${T.slope} ${fmt(a, 2)}`, vx, vy + 44, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={480}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        {T.modes.map((m, j) => <button type="button" key={m} className={mode === j ? "on" : ""} onClick={() => setMode(j)}>{m}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · a 3 x 3 picture as a sum of rank-1 sheets                       */
/* ------------------------------------------------------------------ */

const PIC0 = [[1, 2, 1], [2, 4, 2], [1, 2, 1]];
const SUB = ["₁", "₂", "₃"];

export function SheetFig() {
  const T = laFig.sheet;
  const [pic, setPic] = useState<number[][]>(() => PIC0.map((r) => [...r]));
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, d = svd(pic), S = d.S;
    const big = Math.max(1, ...pic.flat().map(Math.abs));
    const rank = S.filter((s) => s > 1e-9 * Math.max(1, S[0])).length;
    const sheet = (k: number) => pic.map((_, i) => pic[0].map((__, j) => S[k] * d.U[i][k] * d.V[j][k]));

    // the picture: tap a cell to raise it by one (6 wraps to 0)
    const c = wide ? 48 : 34, x0 = wide ? 24 : 16, y0 = wide ? 70 : 44;
    text(ctx, wide ? T.picture : T.pictureShort, x0, y0 - 28, INK, 12.5, "left", 800);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const v = pic[i][j], g = v / 6, x = x0 + j * c, y = y0 + i * c;
      ctx.fillStyle = rgbCss([g, g, g]); ctx.fillRect(x, y, c, c);
      text(ctx, String(v), x + c / 2, y + c / 2, g < 0.55 ? "#ffffff" : INK, wide ? 16 : 13.5, "center", 800);
      f.add({ id: `p${i}${j}`, x: x + c / 2, y: y + c / 2, w: c, hh: c, tap: () => setPic((p) => p.map((r, a) => r.map((q, b) => (a === i && b === j ? (q + 1) % 7 : q)))) });
    }
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.35)"; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, y0 + 0.5, 3 * c - 1, 3 * c - 1); ctx.restore();
    if (f.fresh) {
      const s = f.reduce ? 0 : 0.5 + 0.5 * Math.sin(t * 3.6);
      ctx.save(); ctx.strokeStyle = rgba(COL.q, 0.9 - 0.4 * s); ctx.lineWidth = 2 + s;
      ctx.strokeRect(x0 + c - 3 - 2 * s, y0 + c - 3 - 2 * s, c + 6 + 4 * s, c + 6 + 4 * s); ctx.restore();
      tag(ctx, T.hint, x0, y0 + 3 * c + 18, COL.q, wide ? 12 : 11.5, "left", 700);
    }

    // the three sheets σ_k u_k v_kᵀ, coloured on the picture's scale so a weak sheet looks faint
    const cs = wide ? 44 : 29, bt = wide ? 10 : 8, gap = wide ? 30 : 13, bw = bt + 4 + 3 * cs;
    const sx0 = wide ? x0 + 3 * c + 52 : 16, sy = wide ? y0 - 14 : y0 + 3 * c + 96;
    if (wide) text(ctx, "=", x0 + 3 * c + 24, y0 + 1.5 * c, INK, 22, "center", 700);
    for (let k = 0; k < 3; k++) {
      const sx = sx0 + k * (bw + gap), M = sheet(k), on = S[k] > 1e-9 * Math.max(1, S[0]);
      const mu = Math.max(1e-9, ...d.U.map((r) => Math.abs(r[k]))), mv = Math.max(1e-9, ...d.V.map((r) => Math.abs(r[k])));
      text(ctx, wide ? `${k + 1}${T.sheet}  σ${SUB[k]} ${fmt(S[k], 2)}` : `σ${SUB[k]} ${fmt(S[k], 2)}`, sx, sy - 16, on ? INK : MUTED, wide ? 12.5 : 11.5, "left", 800);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = on ? rgbCss(signedRgb(d.U[i][k], mu)) : "#f1f2f4"; ctx.fillRect(sx, sy + bt + 4 + i * cs, bt, cs - 1);
        ctx.fillStyle = on ? rgbCss(signedRgb(d.V[i][k], mv)) : "#f1f2f4"; ctx.fillRect(sx + bt + 4 + i * cs, sy, cs - 1, bt);
      }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const v = M[i][j], x = sx + bt + 4 + j * cs, y = sy + bt + 4 + i * cs;
        ctx.fillStyle = rgbCss(signedRgb(v, big)); ctx.fillRect(x, y, cs, cs);
        if (on) text(ctx, fmt(v, wide ? 2 : 1), x + cs / 2, y + cs / 2, Math.abs(v) / big > 0.6 ? "#ffffff" : INK, wide ? 12 : 11, "center", 700);
      }
      ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.2)"; ctx.lineWidth = 1; ctx.strokeRect(sx + bt + 4.5, sy + bt + 4.5, 3 * cs - 1, 3 * cs - 1); ctx.restore();
      if (k === 0) {
        tag(ctx, "u", sx - 4, sy + bt + 4 + 1.5 * cs, MUTED, 12, "right", 800);
        tag(ctx, "vᵀ", sx + bw + 4, sy + 4, MUTED, 12, "left", 800);
      }
      if (k < 2) text(ctx, "+", sx + bw + gap / 2, sy + bt + 4 + 1.5 * cs, MUTED, wide ? 20 : 15, "center", 700);
    }

    // readouts: the volume of each sheet and the rank
    const rx = wide ? sx0 + 3 * bw + 2 * gap + 26 : x0 + 3 * c + 18, ry = wide ? y0 - 2 : y0 - 4, rw = wide ? Math.max(90, w - rx - 70) : w - rx - 64;
    text(ctx, T.sigma, rx, ry - 26, MUTED, wide ? 12 : 11.5, "left", 700);
    for (let k = 0; k < 3; k++) {
      const yy = ry + k * 24;
      text(ctx, `σ${SUB[k]}`, rx, yy + 5, INK, 12.5, "left", 800);
      hbar(ctx, rx + 24, yy, rw, 10, S[k] / Math.max(1e-9, S[0], 1), COL.q);
      text(ctx, fmt(S[k], 2), rx + 30 + rw, yy + 5, INK, 12.5, "left", 800);
    }
    const ty = ry + 3 * 24 + 14, lx = wide ? rx : x0, ly = wide ? ty + 24 : y0 + 3 * c + 40;
    text(ctx, `${T.rank} ${rank}`, rx, ty, COL.q, wide ? 14 : 12.5, "left", 800);
    (rank <= 1 ? T.one : T.more).forEach((line, i) => text(ctx, line, lx, ly + i * 19, MUTED, wide ? 12.5 : 11.5, "left", 600));
  });
  return (
    <Figure canvasRef={ref} props={props} h={252} hm={362}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => setPic(PIC0.map((r) => [...r]))}>{T.reset}</button>
      </div>
    </Figure>
  );
}
