"use client";

/** Linear-algebra essay figures for 01 (a cell is an arrow in the colour cube), 02 (dot product, cosine, distance) and
 *  03 (a layer: rows that score every cell, columns that move the whole plane). */

import { useEffect, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { COL, INK, MUTED, clamp, clipTo, disc, ease, fmt, grip, hbar, paper, plane, rgba, seg, tag, text, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import samples from "./meal-grids.json";
const { rgb32: LA_RGB32 } = samples;
import { useHeadImage } from "./la-draw";
import { laFig } from "./la-essay-copy";
import { I2, fromCols, lerpM, mul2, nearest, polar, polarDist, scoreGrid, type M, type Polar, type V } from "./la-essay-math";
import {
  CH_COL, EYE_COL, anchor, arrow3, arrowPx, blitMap, cam3, catOn, dragDelta, drawCube, gridAfter, liveMap, mapSlot, rgbCss, signedRgb, swatchPx,
  turnHandle, view3,
} from "./la-figkit";
import { CELLS, COMPARE, QUAD, YCC, cell, norm, scale } from "./la-math";

const EYE = cell(LA_RGB32, "eyeL");
const [ER, EC] = CELLS.eyeL;
const ALL: V[] = LA_RGB32.flat();
export const vtxt = (v: V, d = 2) => `[${v.map((x) => fmt(x, d)).join(", ")}]`;

/* ------------------------------------------------------------------ */
/* 01 · drag over the photo: the cell under the lens is an arrow        */
/* ------------------------------------------------------------------ */

export function CubeFig() {
  const T = laFig.cube;
  const img = useHeadImage();
  const sel = useRef<number[]>([ER, EC]);
  const view = useRef(view3(-1.1, 0.38));
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const S = wide ? Math.min(h - 76, w * 0.32) : Math.min(168, (w - 40) * 0.5), px0 = 16, py0 = wide ? 42 : 34;
    tag(ctx, T.picture, px0, py0 - 16, MUTED, 12, "left", 600);
    ctx.save();
    ctx.fillStyle = "#ece7e1"; ctx.fillRect(px0, py0, S, S);
    if (img.current) ctx.drawImage(img.current, px0, py0, S, S);
    ctx.strokeStyle = "rgba(15,23,42,0.08)"; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 1; i < 32; i++) {
      const q = (i * S) / 32;
      ctx.moveTo(px0 + q, py0); ctx.lineTo(px0 + q, py0 + S); ctx.moveTo(px0, py0 + q); ctx.lineTo(px0 + S, py0 + q);
    }
    ctx.stroke();
    ctx.restore();
    const [r, c] = sel.current, k = S / 32, v = LA_RGB32[r][c], isEye = r === ER && c === EC;
    ctx.save(); ctx.strokeStyle = EYE_COL; ctx.lineWidth = 2.4; ctx.strokeRect(px0 + c * k - 1, py0 + r * k - 1, k + 2, k + 2); ctx.restore();
    grip(ctx, px0 + (c + 0.5) * k, py0 + (r + 0.5) * k, EYE_COL, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, px0, py0 + S + 15, EYE_COL, 12, "left", 700);
    f.add({ id: "lens", x: px0 + S / 2, y: py0 + S / 2, w: S, hh: S, move: (mx, my) => {
      sel.current = [clamp(Math.floor((my - py0) / k), 0, 31), clamp(Math.floor((mx - px0) / k), 0, 31)];
    } });

    // the colour cube: every cell faint, the chosen one as an arrow walked out along the three axes
    const bx = wide ? px0 + S + 24 : 8, by = wide ? 8 : py0 + S + 30;
    const bw = wide ? w * 0.36 : w - 16, bh = wide ? h - 16 : h - by - 44;
    const C = cam3(view.current, bx + bw / 2, by + bh / 2 + 6, Math.min(bw, bh) / 1.95);
    drawCube(ctx, C, T.ch, { black: T.black, white: T.white });
    ALL.forEach((u) => { const p = C(u); disc(ctx, p[0], p[1], 1.8, rgbCss(u, 0.8), "rgba(15,23,42,0.2)", 0.6); });
    const o = C([0, 0, 0]), a1 = C([v[0], 0, 0]), a2 = C([v[0], v[1], 0]), a3 = C(v);
    seg(ctx, o[0], o[1], a1[0], a1[1], CH_COL[0], 2.4, [5, 4]);
    seg(ctx, a1[0], a1[1], a2[0], a2[1], CH_COL[1], 2.4, [5, 4]);
    seg(ctx, a2[0], a2[1], a3[0], a3[1], CH_COL[2], 2.4, [5, 4]);
    arrowPx(ctx, o[0], o[1], a3[0], a3[1], rgbCss(v), 3.4, INK);
    disc(ctx, a3[0], a3[1], 7, rgbCss(v), isEye ? EYE_COL : INK, 2.2);
    turnHandle(f, view.current, bx, by, bw, bh);
    if (f.fresh) tag(ctx, T.turn, bx + bw - 6, by + bh - 4, MUTED, 11.5, "right", 600);

    // readouts
    const rx = wide ? bx + bw + 14 : px0 + S + 14, ry = wide ? 48 : py0 + 6, rw = w - 16 - rx;
    tag(ctx, isEye ? T.eye : `${r + 1}${T.row} ${c + 1}${T.col}`, rx, ry, isEye ? EYE_COL : INK, 13.5, "left", 800);
    swatchPx(ctx, v, rx, ry + 14, wide ? 60 : 46, wide ? 52 : 34);
    const y0 = ry + (wide ? 92 : 66), step = wide ? 28 : 23, bwid = rw - (wide ? 84 : 70);
    v.forEach((x, i) => {
      const yy = y0 + i * step;
      text(ctx, T.ch[i], rx, yy, CH_COL[i], 12, "left", 700);
      hbar(ctx, rx + (wide ? 40 : 34), yy - 6, bwid, 12, x, rgba(CH_COL[i], 0.8));
      text(ctx, fmt(x), rx + (wide ? 46 : 38) + bwid, yy, INK, 12.5, "left", 700);
    });
    text(ctx, vtxt(v), rx, y0 + 3 * step + 6, INK, wide ? 16 : 13.5, "left", 800);
    const cy0 = wide ? h - 54 : h - 32;
    tag(ctx, T.count1, wide ? rx : 16, cy0, MUTED, 12, "left", 600);
    tag(ctx, T.count2, wide ? rx : 16, cy0 + 20, MUTED, 12, "left", 600);
  });
  return <Figure canvasRef={ref} props={props} h={390} hm={600} />;
}

/* ------------------------------------------------------------------ */
/* 01 · scaling an arrow, adding arrows tip to tail                     */
/* ------------------------------------------------------------------ */

export function OpsFig() {
  const T = laFig.ops;
  const [mode, setMode] = useState(0);
  const [shade, setShade] = useState(1);
  const on = useRef([true, true, true, true]);
  const view = useRef(view3(-1.1, 0.34));
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const bx = 8, by = 8, bw = wide ? w * 0.54 : w - 16, bh = wide ? h - 16 : h * 0.56;
    const C = cam3(view.current, bx + bw / 2, by + bh / 2 + 6, Math.min(bw, bh) / 1.95);
    drawCube(ctx, C, T.ch, { gray: true });
    turnHandle(f, view.current, bx, by, bw, bh);
    const rx = wide ? bx + bw + 18 : 16, ry = wide ? 40 : by + bh + 22, sw = wide ? 54 : 40;
    if (mode === 0) {
      const v = scale(EYE, shade), edge = scale(EYE, 1 / Math.max(...EYE)), o = C([0, 0, 0]), e = C(edge);
      seg(ctx, o[0], o[1], e[0], e[1], rgba(COL.b, 0.45), 1.4, [5, 5]);
      arrow3(ctx, C, [0, 0, 0], EYE, rgbCss(EYE, 0.4), 2.2);
      arrow3(ctx, C, [0, 0, 0], v, rgbCss(v), 3.4, INK);
      const p = C(v);
      disc(ctx, p[0], p[1], 7, rgbCss(v), EYE_COL, 2.2);
      tag(ctx, T.line, e[0] + 8, e[1] - 10, rgba(COL.b, 0.9), 12, "left", 600);
      // the two swatches and what stays the same
      [[EYE, T.orig, 1], [v, `× ${fmt(shade)}`, shade]].forEach(([u, name], i) => {
        const yy = ry + i * (wide ? 92 : 64), uu = u as V;
        swatchPx(ctx, uu, rx, yy, sw, sw * 0.8);
        tag(ctx, name as string, rx + sw + 12, yy + 8, i ? INK : MUTED, 13, "left", 800);
        text(ctx, vtxt(uu), rx + sw + 12, yy + 30, INK, wide ? 14 : 12.5, "left", 700);
        text(ctx, `${T.ratio} ${fmt(uu[2] / uu[0], 3)}`, rx + sw + 12, yy + (wide ? 52 : 48), MUTED, 12, "left", 600);
      });
      if (wide) tag(ctx, T.same, rx, ry + 196, COL.win, 13, "left", 700);
    } else {
      // tip to tail: each chosen cell shrunk by 1/n, so the chain ends on their average colour
      const pick = QUAD.map((q, i) => ({ v: LA_RGB32[q[0]][q[1]], i })).filter((q) => on.current[q.i]), n = pick.length;
      let cur = [0, 0, 0];
      pick.forEach((q) => {
        const nx = cur.map((x, j) => x + q.v[j] / n);
        arrow3(ctx, C, cur, nx, rgbCss(q.v), 2.6, INK);
        cur = nx;
      });
      const avg = cur, p = C(avg), o = C([0, 0, 0]);
      seg(ctx, o[0], o[1], p[0], p[1], rgba(EYE_COL, 0.9), 2, [6, 4]);
      disc(ctx, p[0], p[1], 7.5, rgbCss(avg), EYE_COL, 2.4);
      tag(ctx, T.mixTip, p[0] + 12, p[1] - 12, EYE_COL, 12.5, "left", 700);
      // the four cells, tap to leave one out
      tag(ctx, T.block, rx, ry - 4, MUTED, 12, "left", 600);
      QUAD.forEach((q, i) => {
        const cx = rx + (i % 2) * (sw + 10), cy = ry + 10 + Math.floor(i / 2) * (sw + 10), u = LA_RGB32[q[0]][q[1]];
        swatchPx(ctx, u, cx, cy, sw, sw, on.current[i] ? INK : "rgba(15,23,42,0.2)", on.current[i] ? 2 : 1);
        if (!on.current[i]) { seg(ctx, cx + 6, cy + 6, cx + sw - 6, cy + sw - 6, MUTED, 1.6); seg(ctx, cx + sw - 6, cy + 6, cx + 6, cy + sw - 6, MUTED, 1.6); }
        if (i === 0) disc(ctx, cx + sw - 7, cy + 7, 4, EYE_COL);
        f.add({ id: `q${i}`, x: cx + sw / 2, y: cy + sw / 2, w: sw, hh: sw, tap: () => {
          const nx = [...on.current]; nx[i] = !nx[i];
          if (nx.some(Boolean)) on.current = nx;
        } });
      });
      if (f.fresh) tag(ctx, T.tapHint, rx + 2 * sw + 26, ry + 10 + sw / 2, EYE_COL, 12, "left", 700);
      const ax = wide ? rx : rx + 2 * sw + 26, ay = wide ? ry + 2 * sw + 50 : ry + sw + 34;
      swatchPx(ctx, avg, ax, ay, sw, sw * 0.8);
      tag(ctx, `${n}${T.avgOf}`, ax + sw + 12, ay + 8, EYE_COL, 13, "left", 800);
      text(ctx, vtxt(avg, n === 4 ? 4 : 3), ax + sw + 12, ay + 30, INK, wide ? 14 : 12.5, "left", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={500}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        {T.modes.map((m, i) => <button type="button" key={m} className={mode === i ? "on" : ""} onClick={() => setMode(i)}>{m}</button>)}
      </div>
      {mode === 0 ? (
        <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
          <span>{T.light} <b>× {fmt(shade)}</b></span>
          <input type="range" min={0.2} max={1} step={0.01} value={shade} onChange={(e) => setShade(Number(e.target.value))} />
        </label>
      ) : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · the five compared cells laid out by length and angle to 깍두기  */
/* ------------------------------------------------------------------ */

const POL = COMPARE.map((k) => polar(EYE, cell(LA_RGB32, k)));
const A_LEN = norm(EYE);
const PB: Bounds = [-0.1, 1.62, -0.12, 0.98];
const deg = (r: number) => (r * 180) / Math.PI;

/** The eye's axis, the compared arrows and their coloured tips; returns the tip positions. */
function polarScene(ctx: CanvasRenderingContext2D, P: ReturnType<typeof plane>, names: Record<string, string>, opts: { pick?: number; r?: number[]; eye: number; labels?: number; keep?: number }) {
  ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.25); ctx.restore();
  seg(ctx, P.X(0), P.Y(0), P.X(PB[1]), P.Y(0), rgba(COL.b, 0.35), 1.2, [5, 5]);
  const tips = POL.map((p, i) => {
    const r = opts.r ? opts.r[i] : p.len, x = r * Math.cos(p.ang), y = r * Math.sin(p.ang);
    return [P.X(x), P.Y(y)];
  });
  POL.forEach((p, i) => {
    const sel = opts.pick === i, [x, y] = tips[i];
    arrowPx(ctx, P.X(0), P.Y(0), x, y, sel ? INK : "rgba(31,36,48,0.32)", sel ? 2.4 : 1.4);
  });
  arrowPx(ctx, P.X(0), P.Y(0), P.X(opts.eye), P.Y(0), COL.b, 3.4);
  POL.forEach((_, i) => {
    const [x, y] = tips[i], u = cell(LA_RGB32, COMPARE[i]);
    disc(ctx, x, y, 6.5, rgbCss(u), opts.pick === i ? INK : "rgba(15,23,42,0.55)", opts.pick === i ? 2 : 1.2);
    const la = opts.keep === i ? 1 : opts.labels ?? 1;
    // 밥 sits just under 바탕 (both nearly white), so its name goes below its tip
    const below = COMPARE[i] === "cream";
    if (la > 0.05) tag(ctx, names[COMPARE[i]], x + 9, below ? y + 15 : y - 13, rgba(opts.pick === i || opts.keep === i ? INK : MUTED, la), 12, "left", 700);
  });
  disc(ctx, P.X(opts.eye), P.Y(0), 6.5, rgbCss(scale(EYE, opts.eye / A_LEN)), EYE_COL, 2.2);
  return tips;
}

export function PolarFig() {
  const T = laFig.polar;
  const [pick, setPick] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, ph = wide ? 214 : 170;
    const P = wide ? plane(12, 10, w * 0.6 - 12, ph, PB) : plane(8, 8, w - 16, ph, PB);
    const q = POL[pick];
    // b's projection on the eye's line, the drop, the angle
    seg(ctx, P.X(0), P.Y(0), P.X(q.x), P.Y(0), rgba(COL.win, 0.5), 9, undefined, "round");
    seg(ctx, P.X(q.x), P.Y(q.y), P.X(q.x), P.Y(0), MUTED, 1.2, [3, 4]);
    const tips = polarScene(ctx, P, T.names, { pick, eye: A_LEN });
    ctx.save(); ctx.strokeStyle = "rgba(31,36,48,0.45)"; ctx.lineWidth = 1.2; ctx.beginPath();
    ctx.arc(P.X(0), P.Y(0), 46, -q.ang, 0); ctx.stroke(); ctx.restore();
    tag(ctx, `θ ${fmt(deg(q.ang), 1)}°`, P.X(0) + 52, P.Y(0) - 10, MUTED, 12, "left", 700);
    tag(ctx, T.eyeTip, P.X(A_LEN), P.Y(0) + 18, COL.b, 12.5, "center", 800);
    tag(ctx, T.proj, P.X(q.x / 2), P.Y(0) + 18, COL.win, 12, "center", 700);
    tips.forEach(([x, y], i) => f.add({ id: `c${i}`, x, y, r: 22, tap: () => setPick(i) }));
    if (f.fresh) { const [x, y] = tips[1]; grip(ctx, x, y, EYE_COL, t, !f.reduce); tag(ctx, T.hint, x + 16, y + 18, EYE_COL, 12, "left", 700); }

    // readouts: the selected product under the plane, all five dot products and angles beside it
    const sy = ph + (wide ? 40 : 30);
    text(ctx, `${T.names[COMPARE[pick]]}`, 16, sy, INK, 14, "left", 800);
    text(ctx, `${T.projOf} ${fmt(q.x, 3)} × ‖a‖ ${fmt(A_LEN, 3)} = ${T.dot} ${fmt(q.dot, 3)}`, 16, sy + 24, INK, wide ? 14 : 12.5, "left", 700);
    text(ctx, `cos θ = ${fmt(q.cos, 4)}  (θ ${fmt(deg(q.ang), 1)}°)`, 16, sy + 46, MUTED, 12.5, "left", 600);
    const rx = wide ? w * 0.6 + 18 : 16, ry = wide ? 26 : sy + 78, rw = w - 16 - rx;
    const maxDot = Math.max(...POL.map((p) => p.dot)), minAng = Math.min(...POL.map((p) => p.ang));
    const groups: [string, (p: Polar) => number, number, (p: Polar) => string, (p: Polar) => boolean][] = [
      [T.dotCol, (p) => p.dot / 2.3, 0, (p) => fmt(p.dot), (p) => p.dot === maxDot],
      [T.angCol, (p) => deg(p.ang) / 36, 1, (p) => `${fmt(deg(p.ang), 1)}°`, (p) => p.ang === minAng],
    ];
    groups.forEach(([name, val, gi, show, best]) => {
      const gx = wide ? rx : rx + gi * (rw / 2 + 6), gy = wide ? ry + gi * 142 : ry, gw = wide ? rw : rw / 2 - 6;
      text(ctx, name, gx, gy, MUTED, 12, "left", 700);
      POL.forEach((p, i) => {
        const yy = gy + 20 + i * 20, lw = wide ? 74 : 58, bw = gw - lw - 44;
        text(ctx, T.names[COMPARE[i]], gx, yy, i === pick ? INK : MUTED, 11.5, "left", i === pick ? 800 : 600);
        hbar(ctx, gx + lw, yy - 5, bw, 10, val(p), best(p) ? COL.win : rgba(INK, i === pick ? 0.7 : 0.3));
        text(ctx, show(p), gx + lw + bw + 6, yy, best(p) ? COL.win : INK, 11.5, "left", 700);
      });
    });
  });
  return <Figure canvasRef={ref} props={props} h={330} hm={430} />;
}

export function ShadeFig() {
  const T = laFig.shade;
  const [unitOn, setUnit] = useState(false);
  const st = useRef({ c: 1, k: 0, last: 0 });
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const S = st.current, dt = clamp(t - S.last, 0, 0.1);
    S.last = t;
    S.k = f.reduce ? (unitOn ? 1 : 0) : clamp(S.k + (unitOn ? 1 : -1) * dt * 2.2, 0, 1);
    const k = ease(S.k), wide = w >= 620;
    const P = wide ? plane(12, 10, w * 0.6 - 12, 214, PB) : plane(8, 8, w - 16, 170, PB);
    const radii = POL.map((p) => p.len + (1 - p.len) * k), eye = S.c * A_LEN + (1 - S.c * A_LEN) * k;
    if (k > 0.02 && P.k > 0) {
      ctx.save(); ctx.strokeStyle = rgba(COL.b, 0.4 * k); ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]); ctx.beginPath();
      ctx.arc(P.X(0), P.Y(0), P.k, -0.62, 0.12); ctx.stroke(); ctx.restore();
    }
    const near = nearest(A_LEN, S.c, POL, unitOn), ex = P.X(eye), ey = P.Y(0);
    // distances from the eye's tip to every tip; the nearest one solid
    const tips = POL.map((p, i) => [P.X(radii[i] * Math.cos(p.ang)), P.Y(radii[i] * Math.sin(p.ang))]);
    tips.forEach(([x, y], i) => { if (i !== near) seg(ctx, ex, ey, x, y, "rgba(31,36,48,0.28)", 1.2, [4, 4]); });
    polarScene(ctx, P, T.names, { r: radii, eye, labels: 1 - k, keep: near });
    const [nx, ny] = tips[near];
    seg(ctx, ex, ey, nx, ny, COL.win, 2.6, undefined, "round");
    const dNear = polarDist(A_LEN, S.c, POL[near], unitOn);
    tag(ctx, fmt(dNear, 3), (ex + nx) / 2 + 6, (ey + ny) / 2 + 12, COL.win, 12.5, "left", 800);
    grip(ctx, ex, ey, EYE_COL, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, ex - 6, ey + 24, EYE_COL, 12, "right", 700);
    f.add({ id: "eye", x: ex, y: ey, move: (mx) => {
      S.c = clamp(P.U(mx) / A_LEN, 0.15, 1);
      if (!moved) setMoved(true);
    } });

    // readouts
    const rx = wide ? w * 0.6 + 18 : 16, ry = wide ? 30 : 206, rw = w - 16 - rx;
    text(ctx, `${T.light} × ${fmt(S.c)}`, rx, ry, INK, 15, "left", 800);
    text(ctx, `${T.byDist} ${T.names[COMPARE[near]]}`, rx, ry + 26, COL.win, 13, "left", 800);
    text(ctx, `${T.byAngle} ${T.names[COMPARE[nearest(A_LEN, S.c, POL, true)]]}`, rx, ry + 48, MUTED, 13, "left", 700);
    const gy = ry + 76;
    text(ctx, unitOn ? T.unitDist : T.dist, rx, gy, MUTED, 12, "left", 700);
    POL.forEach((p, i) => {
      const yy = gy + 20 + i * 21, lw = 74, bw = rw - lw - 48, d = polarDist(A_LEN, S.c, p, unitOn);
      text(ctx, T.names[COMPARE[i]], rx, yy, i === near ? INK : MUTED, 11.5, "left", i === near ? 800 : 600);
      hbar(ctx, rx + lw, yy - 5, bw, 10, d / 1.2, i === near ? COL.win : "rgba(31,36,48,0.3)");
      text(ctx, fmt(d, 3), rx + lw + bw + 6, yy, i === near ? COL.win : INK, 11.5, "left", 700);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={250} hm={430}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        <button type="button" className={!unitOn ? "on" : ""} onClick={() => setUnit(false)}>{T.raw}</button>
        <button type="button" className={unitOn ? "on" : ""} onClick={() => setUnit(true)}>{T.unit}</button>
      </div>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { st.current.c = 1; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · each row of W scores every cell of the cat                      */
/* ------------------------------------------------------------------ */

const W0: M = YCC.map((r) => r.map((v) => Math.round(v * 1000) / 1000));

export function RowFig() {
  const T = laFig.rows;
  const W = useRef<M>(W0.map((r) => [...r]));
  const sel = useRef(1);
  const drag = useRef(anchor());
  const slots = useRef([mapSlot(), mapSlot(), mapSlot()]);
  const [edited, setEdited] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, Wm = W.current;
    const cw = wide ? 76 : Math.floor((w - 32 - 64) / 3), ch = wide ? 46 : 38, mx0 = wide ? 92 : 80, my0 = wide ? 52 : 42;
    T.cols.forEach((name, j) => text(ctx, name, mx0 + j * (cw + 6) + cw / 2, my0 - 14, CH_COL[j], 12, "center", 700));
    Wm.forEach((row, i) => {
      const yy = my0 + i * (ch + 6);
      text(ctx, T.rowNames[i], mx0 - 10, yy + ch / 2, i === sel.current ? INK : MUTED, 12.5, "right", 800);
      row.forEach((v, j) => {
        const xx = mx0 + j * (cw + 6), col = signedRgb(v, 0.7);
        ctx.save(); ctx.fillStyle = rgbCss(col); ctx.fillRect(xx, yy, cw, ch);
        ctx.strokeStyle = i === sel.current ? INK : "rgba(15,23,42,0.18)"; ctx.lineWidth = i === sel.current ? 1.8 : 1; ctx.strokeRect(xx + 0.5, yy + 0.5, cw - 1, ch - 1); ctx.restore();
        text(ctx, fmt(v, 3), xx + cw / 2, yy + ch / 2, INK, wide ? 15 : 13, "center", 800);
        f.add({ id: `w${i}${j}`, x: xx + cw / 2, y: yy + ch / 2, w: cw, hh: ch, move: (_, py) => {
          const d = dragDelta(drag.current, 0, py);
          sel.current = i;
          if (!d) return;
          Wm[i][j] = Math.round(clamp(Wm[i][j] - d[1] * 0.004, -1, 1) * 1000) / 1000;
          if (!edited) setEdited(true);
        } });
      });
    });
    if (f.fresh) {
      tag(ctx, T.hint, wide ? mx0 : 16, my0 + 3 * (ch + 6) + 8, EYE_COL, 12, "left", 700);
    }
    // x and y = Wx for the eye cell, with the selected row's products spelled out
    const y = Wm.map((row) => row.reduce((s, v, j) => s + v * EYE[j], 0)), i0 = sel.current;
    const ly = my0 + 3 * (ch + 6) + (wide ? 34 : 30);
    swatchPx(ctx, EYE, 16, ly - 12, 24, 24);
    text(ctx, `x = ${T.eye} ${vtxt(EYE)}`, 48, ly, INK, 13, "left", 700);
    const terms = Wm[i0].map((v, j) => `${fmt(v, 3)}×${fmt(EYE[j])}`).join(" + ");
    text(ctx, `${T.rowNames[i0]}: ${terms} = ${fmt(y[i0], 4)}`, 16, ly + 26, INK, wide ? 13 : 11.5, "left", 700);
    text(ctx, `y = Wx = ${vtxt(y, 4)}`, 16, ly + 50, INK, wide ? 15 : 13, "left", 800);

    // three maps: one row's dot product with every cell
    const mapsX = wide ? 400 : 16, mapsY = wide ? 40 : ly + 82, gap = wide ? 16 : 8;
    const ms = wide ? Math.min((w - mapsX - 16 - 2 * gap) / 3, h - 90) : (w - 32 - 2 * gap) / 3;
    Wm.forEach((row, i) => {
      const g = scoreGrid(LA_RGB32, row), mx = Math.max(...g.flat().map(Math.abs));
      const cv = liveMap(slots.current[i], row.join(","), 32, 32, (r, c) => signedRgb(g[r][c], mx));
      const xx = mapsX + i * (ms + gap);
      text(ctx, (wide ? T.mapNames : T.rowNames)[i], xx, mapsY - 2, i === i0 ? INK : MUTED, 12, "left", 800);
      blitMap(ctx, cv, xx, mapsY + 8, ms, ms);
      if (i === i0) { ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(xx - 1, mapsY + 7, ms + 2, ms + 2); ctx.restore(); }
      const k = ms / 32;
      ctx.save(); ctx.strokeStyle = EYE_COL; ctx.lineWidth = 2; ctx.strokeRect(xx + EC * k - 1, mapsY + 8 + ER * k - 1, k + 2, k + 2); ctx.restore();
      tag(ctx, fmt(y[i], 4), xx + ms / 2, mapsY + 8 + ms + 14, y[i] >= 0 ? COL.b : COL.neg, 12.5, "center", 800);
    });
    if (wide) tag(ctx, T.legend, mapsX, h - 14, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={450}>
      {edited ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { W.current = W0.map((r) => [...r]); setEdited(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · seen by columns, a matrix moves the whole plane                 */
/* ------------------------------------------------------------------ */

const GB: Bounds = [-2.5, 2.5, -1.75, 1.75];
const CAT_BOX = [-1, 1, -1, 1];
const GRID_M0: M = fromCols([1.1, 0.35], [-0.5, 0.9]);
const PROBE: V = [1, 0.5];

export function GridFig() {
  const T = laFig.grid;
  const img = useHeadImage();
  const Mx = useRef<M>(GRID_M0.map((r) => [...r]));
  const [sv, setS] = useState(0);
  const [edited, setEdited] = useState(false);
  const intro = useRef({ want: false, t0: -1, done: false });
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.45);
  useEffect(() => { if (inView) intro.current.want = true; }, [inView]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const I = intro.current;
    let s = sv;
    if (I.want && !I.done) {
      if (I.t0 < 0) I.t0 = t;
      const k = f.reduce ? 1 : ease((t - I.t0 - 0.3) / 1.8);
      s = Math.max(sv, k);
      if (k >= 1) { I.done = true; setS(1); }
    }
    const wide = w >= 620, Mt = lerpM(I2, Mx.current, s);
    const gh = (w - 16) * 0.7, P = wide ? plane(10, 10, w * 0.64 - 10, h - 20, GB) : plane(8, 8, w - 16, gh, GB);
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.5);
    catOn(ctx, P, img.current, Mt, CAT_BOX, 0.92);
    gridAfter(ctx, P, (p) => mul2(Mt, p), rgba(COL.q, 0.32), 4, 0.5);
    const c1 = [Mt[0][0], Mt[1][0]], c2 = [Mt[0][1], Mt[1][1]];
    // x = 1·(1, 0) + 0.5·(0, 1) goes to 1·c1 + 0.5·c2
    const a = [PROBE[0] * c1[0], PROBE[0] * c1[1]], b = mul2(Mt, PROBE);
    seg(ctx, P.X(0), P.Y(0), P.X(a[0]), P.Y(a[1]), rgba(COL.win, 0.9), 2.2, [5, 4]);
    seg(ctx, P.X(a[0]), P.Y(a[1]), P.X(b[0]), P.Y(b[1]), rgba(COL.neg, 0.9), 2.2, [5, 4]);
    ctx.restore();
    arrowPx(ctx, P.X(0), P.Y(0), P.X(c1[0]), P.Y(c1[1]), COL.win, 3.2, "#ffffff");
    arrowPx(ctx, P.X(0), P.Y(0), P.X(c2[0]), P.Y(c2[1]), COL.neg, 3.2, "#ffffff");
    disc(ctx, P.X(PROBE[0]), P.Y(PROBE[1]), 4.5, "rgba(31,36,48,0.35)");
    disc(ctx, P.X(b[0]), P.Y(b[1]), 6, INK, "#ffffff", 2);
    tag(ctx, "Wx", P.X(b[0]) + 10, P.Y(b[1]) - 10, INK, 13, "left", 800);
    if (s > 0.98) {
      ([[c1, COL.win, 0], [c2, COL.neg, 1]] as [V, string, number][]).forEach(([c, col, j]) => {
        const x = P.X(c[0]), y = P.Y(c[1]);
        grip(ctx, x, y, col, t, f.fresh && j === 0 && !f.reduce);
        f.add({ id: `c${j}`, x, y, move: (mx, my) => {
          const u = Math.round(clamp(P.U(mx), -2.3, 2.3) * 20) / 20, v = Math.round(clamp(P.V(my), -1.6, 1.6) * 20) / 20;
          Mx.current[0][j] = u; Mx.current[1][j] = v;
          if (!edited) setEdited(true);
        } });
      });
      if (f.fresh) tag(ctx, T.hint, Math.min(P.X(c1[0]) + 16, w - 100), P.Y(c1[1]) + 44, COL.win, 12, "left", 700);
    }
    ([[c1, T.i, COL.win], [c2, T.j, COL.neg]] as [V, string, string][]).forEach(([c, name, col]) => {
      const x = P.X(c[0]), y = P.Y(c[1]), left = x < P.X(0), edge = !left && x > (wide ? w * 0.64 : w) - 120;
      tag(ctx, name, left || edge ? x - 8 : x + 8, edge ? y + 22 : y - 16, col, 13, left || edge ? "right" : "left", 800);
    });

    // readouts: the matrix with its columns coloured, and Wx as a mix of the columns
    const rx = wide ? w * 0.64 + 22 : 16, ry = wide ? 44 : gh + 34, m = Mx.current;
    text(ctx, T.matrix, rx, ry, MUTED, 12, "left", 700);
    const cx = rx + 34, cwid = wide ? 62 : 56;
    text(ctx, "W =", rx, ry + 38, INK, 15, "left", 800);
    [0, 1].forEach((i) => [0, 1].forEach((j) => text(ctx, fmt(lerpM(I2, m, s)[i][j]), cx + 18 + j * cwid + cwid / 2, ry + 24 + i * 28, j ? COL.neg : COL.win, 15, "center", 800)));
    seg(ctx, cx + 14, ry + 10, cx + 14, ry + 66, INK, 1.4); seg(ctx, cx + 22 + 2 * cwid, ry + 10, cx + 22 + 2 * cwid, ry + 66, INK, 1.4);
    const yy = ry + (wide ? 110 : 98);
    text(ctx, `x = (${fmt(PROBE[0], 1)}, ${fmt(PROBE[1], 1)})`, rx, yy, MUTED, 13, "left", 700);
    text(ctx, `Wx = ${fmt(PROBE[0], 1)} × ${T.green} + ${fmt(PROBE[1], 1)} × ${T.red}`, rx, yy + 24, INK, 13, "left", 700);
    text(ctx, `= (${fmt(b[0])}, ${fmt(b[1])})`, rx, yy + 46, INK, 14, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={440} wrapRef={wrapRef}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.apply} <b>{Math.round(sv * 100)}%</b></span>
        <input type="range" min={0} max={1} step={0.01} value={sv} onChange={(e) => { intro.current.done = true; setS(Number(e.target.value)); }} />
      </label>
      {edited ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { Mx.current = GRID_M0.map((r) => [...r]); setEdited(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}
