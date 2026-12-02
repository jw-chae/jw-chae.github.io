"use client";

/** SVM essay figures for 05 (lifting the ring, the kernel trick), 06 (the RBF bump, γ from underfit to overfit),
 *  07 (the classifier as a vote of similarities) and 08 (the n × n matrix, the neural tangent kernel). */

import { useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { COL, INK, MUTED, clamp, clipTo, disc, fmt, grip, paper, plane, rgba, seg, tag, vec, type Bounds, type Plane } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { svmFig } from "./svm-essay-copy";
import {
  GPU_BYTES, IMAGENET_TRAIN, NTK_STEPS, NTK_WIDTHS, RING, RING_TEST, VOTE_GAMMA, binom, decide, featureCount, halfWidth, kernelBytes, liftedSvm,
  maxN, netOut, ntkTrainer, rbfK, rbfSvm, ringLinear, type Fit, type P,
} from "./svm-essay-math";
import { SC, big, box, bytes, chart, contour, cookie, drawHeat, frame, heatImage, polyline, sampleGrid, scoreColor, useSvmFig, wrapTag, type Grid } from "./svm-figkit";

const BR: Bounds = [-3.9, 3.9, -3.9, 3.9];
const AX = svmFig.axes;
/** A square plane across the top of a phone-width figure. */
const topPlane = (w: number, B: Bounds = BR) => plane(8, 8, w - 16, ((w - 16) * (B[3] - B[2])) / (B[1] - B[0]), B);
const pctTxt = (v: number) => `${(100 * v).toFixed(1)}%`;
/** A share as a percent: one decimal below 10%, whole numbers above. */
const pctN = (v: number) => `${(100 * v).toFixed(v < 0.1 ? 1 : 0)}%`;

function ringBase(ctx: Ctx, P: Plane) {
  ctx.save(); clipTo(ctx, P); paper(ctx, P, 1); ctx.restore();
  frame(ctx, P);
}

/* ------------------------------------------------------------------ */
/* 05a · Lift every cookie by its squared distance from spec           */
/* ------------------------------------------------------------------ */

const LIFTED = liftedSvm();
const FLAT = ringLinear(1);
const FLAT_WRONG = RING.filter(({ p, y }) => y * (FLAT.w[0] * p[0] + FLAT.w[1] * p[1] + FLAT.b) <= 0).length;
const ZS = 0.26;

export function LiftFig() {
  const T = svmFig.lift;
  const [lift, setLift] = useState(0);
  const [az, setAz] = useState(-20);
  const { ref, props } = useSvmFig((ctx, w, h) => {
    const wide = w >= 620, t = lift;
    const el = ((90 - 62 * t) * Math.PI) / 180, a = (az * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), se = Math.sin(el), ce = Math.cos(el);
    const pw = wide ? w * 0.62 : w, ph = wide ? h : h - 150;
    const zTop = t * ZS * Math.max(...RING.map((q) => q.p[0] ** 2 + q.p[1] ** 2));
    const k = Math.min((pw - 28) / 11.2, (ph - 28) / (11.2 * se + zTop * ce + 0.4));
    const cx = pw / 2, cy = 14 + (ph - 28) / 2 + (k * zTop * ce) / 2;
    const pr = (x: number, y: number, z: number) => {
      const xr = x * ca - y * sa, yr = x * sa + y * ca;
      return { X: cx + k * xr, Y: cy - k * (yr * se + z * ce), d: -yr * ce + z * se };
    };
    const zOf = (x: number, y: number) => t * ZS * (x * x + y * y);
    const poly = (pts: number[][], color: string, lw: number, dash?: number[], fill?: string) => {
      ctx.save();
      ctx.beginPath();
      pts.forEach((q, i) => { const s = pr(q[0], q[1], q[2]); if (i) ctx.lineTo(s.X, s.Y); else ctx.moveTo(s.X, s.Y); });
      if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
      ctx.strokeStyle = color; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.stroke();
      ctx.restore();
    };
    const E = 3.9;
    // the floor and its grid
    poly([[-E, -E, 0], [E, -E, 0], [E, E, 0], [-E, E, 0], [-E, -E, 0]], "rgba(15,23,42,0.25)", 1, undefined, "rgba(15,23,42,0.02)");
    for (let g = -3; g <= 3; g++) { poly([[g, -E, 0], [g, E, 0]], "rgba(15,23,42,0.06)", 1); poly([[-E, g, 0], [E, g, 0]], "rgba(15,23,42,0.06)", 1); }
    const circ = (c: P, r: number, z: (x: number, y: number) => number) => Array.from({ length: 73 }, (_, i) => { const th = (i / 72) * 2 * Math.PI, x = c[0] + r * Math.cos(th), y = c[1] + r * Math.sin(th); return [x, y, z(x, y)]; });
    // the bowl the cookies rise onto
    if (t > 0.02) [1, 2, 3].forEach((r) => poly(circ([0, 0], r, zOf), rgba(SC.sv, 0.3 * Math.min(1, t * 3)), 1.2));
    // the straight line on the flat floor
    if (t < 0.5) {
      const al = 1 - t * 2, n2 = FLAT.w[0] ** 2 + FLAT.w[1] ** 2, p0 = [(-FLAT.b * FLAT.w[0]) / n2, (-FLAT.b * FLAT.w[1]) / n2], dd = [-FLAT.w[1] / Math.sqrt(n2), FLAT.w[0] / Math.sqrt(n2)];
      const ends = [-1, 1].map((s) => { let L = 6; while (L > 0 && (Math.abs(p0[0] + s * L * dd[0]) > E || Math.abs(p0[1] + s * L * dd[1]) > E)) L -= 0.05; return [p0[0] + s * L * dd[0], p0[1] + s * L * dd[1], 0]; });
      poly(ends, rgba(SC.perc, 0.9 * al), 2.4);
    }
    // the decision circle on the floor
    poly(circ(LIFTED.center, LIFTED.radius, () => 0), t > 0.02 ? "rgba(31,36,48,0.55)" : rgba(INK, 0), 1.6, [6, 4]);
    // points sorted far to near; the plane between the ones below it and the ones above it
    const plz = (x: number, y: number) => (t * ZS * (-LIFTED.b - LIFTED.w[0] * x - LIFTED.w[1] * y)) / LIFTED.w[2];
    const items = RING.map((q) => ({ q, s: pr(q.p[0], q.p[1], zOf(q.p[0], q.p[1])), above: zOf(q.p[0], q.p[1]) > plz(q.p[0], q.p[1]) }));
    const drawPts = (above: boolean) => items.filter((o) => o.above === above).sort((u, v) => u.s.d - v.s.d).forEach(({ q, s }) => {
      const f = pr(q.p[0], q.p[1], 0);
      if (t > 0.02) seg(ctx, f.X, f.Y, s.X, s.Y, "rgba(15,23,42,0.18)", 1);
      cookie(ctx, { X: () => s.X, Y: () => s.Y, U: () => 0, V: () => 0, k: 1, b: BR }, [0, 0], q.y, { r: 5.5 });
    });
    drawPts(false);
    if (t > 0.08) {
      const al = Math.min(1, (t - 0.08) * 3);
      poly([[-E, -E, plz(-E, -E)], [E, -E, plz(E, -E)], [E, E, plz(E, E)], [-E, E, plz(-E, E)], [-E, -E, plz(-E, -E)]], rgba(SC.win, 0.55 * al), 1.2, undefined, rgba(SC.win, 0.13 * al));
      poly(circ(LIFTED.center, LIFTED.radius, zOf), rgba(INK, 0.9 * al), 2.4);
    }
    drawPts(true);
    if (t < 0.02) {
      // flat: mark the cookies the straight line gets wrong
      RING.forEach(({ p, y }) => { if (y * (FLAT.w[0] * p[0] + FLAT.w[1] * p[1] + FLAT.b) <= 0) { const s = pr(p[0], p[1], 0); disc(ctx, s.X, s.Y, 11, null, SC.perc, 2); } });
    }

    // readouts
    const x0 = wide ? w * 0.62 + 16 : 14, pw2 = wide ? w - x0 - 16 : w - 28;
    let y = wide ? 40 : ph + 16;
    const flat = t < 0.5;
    tag(ctx, T.flat, x0, y, flat ? SC.perc : MUTED, wide ? 13.5 : 12.5, "left", 800);
    tag(ctx, `${RING.length}${T.of} ${FLAT_WRONG}${T.wrongTail}`, x0, y + (wide ? 24 : 20), flat ? SC.perc : MUTED, wide ? 13 : 12, "left", 700);
    y += wide ? 66 : 50;
    tag(ctx, T.up, x0, y, !flat ? INK : MUTED, wide ? 13.5 : 12.5, "left", 800);
    tag(ctx, `${RING.length}${T.allRight}`, x0, y + (wide ? 24 : 20), !flat ? SC.win : MUTED, wide ? 13 : 12, "left", 700);
    if (wide) {
      y += 66;
      wrapTag(ctx, `${T.circle} ${fmt(LIFTED.radius)}${T.circleTail}`, x0, y, pw2, INK, 13, 19, 700);
      wrapTag(ctx, T.rings, x0, h - 60, pw2, MUTED, 12, 17, 600);
    } else {
      tag(ctx, `${T.circle} ${fmt(LIFTED.radius)}${T.circleTail}`, x0, y + 46, INK, 12, "left", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={540}>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.lift} <b>{lift.toFixed(2)}</b></span>
        <input type="range" min={0} max={1} step={0.01} value={lift} onChange={(e) => setLift(Number(e.target.value))} />
      </label>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.view} <b>{az}°</b></span>
        <input type="range" min={-180} max={180} step={1} value={az} onChange={(e) => setAz(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · (x·z)^d without ever building φ                                */
/* ------------------------------------------------------------------ */

const B_TRICK: Bounds = [-2.2, 2.2, -2.2, 2.2];
const IMG_N = 256;
/** φ_d on two numbers: √C(d, a) x1^a x2^(d−a), a = d … 0. Its dot product is (x·z)^d. */
const phiD = (x: P, d: number) => Array.from({ length: d + 1 }, (_, i) => { const a = d - i; return Math.sqrt(binom(d, a)) * x[0] ** a * x[1] ** (d - a); });

export function TrickFig() {
  const T = svmFig.trick;
  const v = useRef<[P, P]>([[1.2, 0.6], [0.5, 1.3]]);
  const [d, setD] = useState(2);
  const { ref, props } = useSvmFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const P = wide ? plane(12, 12, Math.min(w * 0.4, h - 24) , h - 24, B_TRICK) : plane(8, 8, w - 16, 230, B_TRICK);
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.5); ctx.restore();
    frame(ctx, P);
    const [x, z] = v.current, cols = [COL.q, SC.good];
    [x, z].forEach((q, i) => {
      vec(ctx, P, [0, 0], q, cols[i], 3);
      const tx = P.X(q[0]), ty = P.Y(q[1]);
      tag(ctx, i ? "z" : "x", tx + 10, ty - 12, cols[i], 15, "left", 800);
      grip(ctx, tx, ty, cols[i], t, f.fresh && !f.reduce && i === 0);
      f.add({ id: `v${i}`, x: tx, y: ty, move: (px, py) => {
        const u = clamp(P.U(px), -2.1, 2.1), vv = clamp(P.V(py), -2.1, 2.1);
        if (Math.hypot(u, vv) > 0.15) v.current[i] = [u, vv];
      } });
    });
    if (f.fresh) tag(ctx, T.hint, P.X(x[0]) + 16, P.Y(x[1]) + 20, COL.q, 12, "left", 700);

    const px = phiD(x, d), pz = phiD(z, d), viaPhi = px.reduce((s, a, i) => s + a * pz[i], 0), xz = x[0] * z[0] + x[1] * z[1], viaK = xz ** d;
    const x0 = wide ? P.X(B_TRICK[1]) + 30 : 14, pw = wide ? w - x0 - 18 : w - 28;
    let y = wide ? 40 : P.Y(B_TRICK[2]) + 24;
    const fs = wide ? 13 : 11.5, list = (a: number[]) => `(${a.map((q) => fmt(q, 2)).join(", ")})`;
    tag(ctx, T.phiRow, x0, y, INK, wide ? 14 : 13, "left", 800);
    tag(ctx, `φ(x) = ${list(px)}`, x0, y + 24, COL.q, fs, "left", 700);
    tag(ctx, `φ(z) = ${list(pz)}`, x0, y + 46, SC.good, fs, "left", 700);
    tag(ctx, `φ(x) · φ(z) = ${fmt(viaPhi, 3)}`, x0, y + 70, INK, wide ? 15 : 13, "left", 800);
    y += wide ? 108 : 98;
    tag(ctx, T.kRow, x0, y, INK, wide ? 14 : 13, "left", 800);
    tag(ctx, `x · z = ${fmt(xz, 3)}`, x0, y + 24, INK, fs, "left", 700);
    tag(ctx, `(x · z)${sup(d)} = ${fmt(viaK, 3)}`, x0, y + 48, INK, wide ? 15 : 13, "left", 800);
    tag(ctx, Math.abs(viaPhi - viaK) < 1e-9 ? T.same : "", x0 + pw, y + 48, SC.win, wide ? 15 : 13, "right", 800);
    y += wide ? 92 : 80;
    box(ctx, x0 - 8, y - 16, pw + 8, wide ? 100 : 84, "rgba(194,115,0,0.06)", "rgba(194,115,0,0.3)", 1);
    tag(ctx, `${Math.sqrt(IMG_N)} × ${Math.sqrt(IMG_N)} ${T.img} (n = ${IMG_N})`, x0, y, INK, wide ? 13 : 12, "left", 800);
    tag(ctx, `${T.phiLen} C(n + d − 1, d) = ${big(featureCount(IMG_N, d))}`, x0, y + 24, SC.sv, fs, "left", 700);
    tag(ctx, `${T.kCost} ${IMG_N}${T.kCostTail}`, x0, y + 46, SC.win, fs, "left", 700);
    if (wide) tag(ctx, `${T.phi2} ${d + 1}${T.unit}`, x0, y + 68, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={530}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.d}>
        <span>{T.d}</span>
        {[2, 3, 4, 5].map((k) => <button key={k} type="button" className={d === k ? "on" : ""} onClick={() => setD(k)}>{k}</button>)}
      </div>
    </Figure>
  );
}
const sup = (d: number) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d] ?? `^${d}`;

/* ------------------------------------------------------------------ */
/* 06a · The RBF kernel: similarity as a bump around one cookie         */
/* ------------------------------------------------------------------ */

export function BumpFig() {
  const T = svmFig.bump;
  const zc = useRef<P>([1.75, 1.85]);
  const [lg, setLg] = useState(0);
  const cache = useRef<{ key: string; g: Grid | null; img: HTMLCanvasElement | null }>({ key: "", g: null, img: null });
  const gamma = 10 ** lg;
  const { ref, props } = useSvmFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const P = wide ? plane(12, 12, w * 0.56 - 12, h - 24, BR) : topPlane(w);
    ringBase(ctx, P);
    const z = zc.current, k = rbfK(gamma), key = `${z[0].toFixed(3)},${z[1].toFixed(3)},${lg}`;
    if (cache.current.key !== key) {
      const g = sampleGrid(BR, 90, 90, (x, y) => k([x, y], z));
      cache.current = { key, g, img: heatImage(g, (v) => [194, 115, 0, Math.round(v * 0.55 * 255)]) };
    }
    if (cache.current.g) drawHeat(ctx, P, cache.current.img, cache.current.g);
    const r = halfWidth(gamma);
    ctx.save(); clipTo(ctx, P); ctx.beginPath(); ctx.arc(P.X(z[0]), P.Y(z[1]), r * P.k, 0, Math.PI * 2); ctx.strokeStyle = SC.sv; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
    let inside = 0;
    RING.forEach((q) => { const s = k(q.p, z); if (s > 0.5) inside++; cookie(ctx, P, q.p, q.y, { r: 5, alpha: 0.25 + 0.75 * s }); });
    const zx = P.X(z[0]), zy = P.Y(z[1]);
    disc(ctx, zx, zy, 5, INK);
    grip(ctx, zx, zy, SC.sv, t, f.fresh && !f.reduce);
    tag(ctx, T.center, zx + 14, zy - 14, INK, 12, "left", 700);
    if (f.fresh) tag(ctx, T.hint, zx + 14, zy + 18, SC.sv, 12, "left", 700);
    f.add({ id: "z", x: zx, y: zy, move: (px, py) => { zc.current = [clamp(P.U(px), -3.7, 3.7), clamp(P.V(py), -3.7, 3.7)]; } });

    // the profile: similarity against distance
    const cx = wide ? w * 0.56 + 34 : 40, cw = wide ? w - cx - 20 : w - 56, cy = wide ? 52 : P.Y(BR[2]) + 40, ch = wide ? h - 170 : 92;
    const C = chart(ctx, cx, cy, cw, ch, [0, 4], [0, 1.05], [0.5, 1]);
    tag(ctx, T.profile, cx, cy - 22, INK, 13, "left", 800);
    polyline(ctx, Array.from({ length: 121 }, (_, i) => { const dd = (4 * i) / 120; return [C.X(dd), C.Y(Math.exp(-gamma * dd * dd))]; }), SC.sv, 2.4);
    if (r < 4) { seg(ctx, C.X(r), C.Y(0.5), C.X(r), cy + ch, rgba(SC.sv, 0.6), 1.2, [3, 3]); disc(ctx, C.X(r), C.Y(0.5), 4, SC.sv, "#fff", 1.2); }
    tag(ctx, "0.5", cx - 5, C.Y(0.5), MUTED, 10.5, "right", 600);
    tag(ctx, "1", cx - 5, C.Y(1), MUTED, 10.5, "right", 600);
    tag(ctx, T.dist, cx + cw, cy + ch + 13, MUTED, 11.5, "right", 600);
    const ry = cy + ch + (wide ? 44 : 38);
    tag(ctx, `γ = ${gamma < 0.1 ? gamma.toFixed(3) : gamma < 10 ? gamma.toFixed(2) : gamma.toFixed(0)}`, cx, ry, INK, wide ? 14 : 13, "left", 800);
    tag(ctx, `${T.half} ${r < 10 ? fmt(r) : fmt(r, 1)}`, cx, ry + (wide ? 28 : 24), SC.sv, wide ? 13.5 : 12.5, "left", 700);
    tag(ctx, `${T.inside} ${inside}${T.unit} / ${RING.length}`, cx, ry + (wide ? 54 : 46), INK, wide ? 13.5 : 12.5, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={600}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>γ <b>{gamma < 0.1 ? gamma.toFixed(3) : gamma < 10 ? gamma.toFixed(2) : gamma.toFixed(0)}</b></span>
        <input type="range" min={-2} max={2} step={0.05} value={lg} onChange={(e) => setLg(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06b · γ from underfit to overfit                                      */
/* ------------------------------------------------------------------ */

const LG_STEPS = Array.from({ length: 33 }, (_, i) => -2 + i * 0.125);
type GFit = { fit: Fit; sv: number[]; train: number; test: number; g?: Grid; img?: HTMLCanvasElement | null };
const G_CACHE: (GFit | null)[] = LG_STEPS.map(() => null);
const gfit = (i: number) => { if (!G_CACHE[i]) G_CACHE[i] = rbfSvm(10 ** LG_STEPS[i]); return G_CACHE[i] as GFit; };

export function GammaFig() {
  const T = svmFig.gamma;
  const [gi, setGi] = useState(16);
  const [showTest, setShowTest] = useState(false);
  const { ref, props } = useSvmFig((ctx, w, h) => {
    const wide = w >= 620;
    const P = wide ? plane(12, 12, w * 0.54 - 12, h - 24, BR) : topPlane(w);
    ringBase(ctx, P);
    const G = gfit(gi);
    if (!G.g) { G.g = sampleGrid(BR, 72, 72, (x, y) => decide(G.fit, [x, y])); G.img = heatImage(G.g, scoreColor(1.2, 0.32)); }
    drawHeat(ctx, P, G.img ?? null, G.g);
    contour(ctx, P, G.g, -1, rgba(SC.good, 0.8), 1.3, [5, 4]);
    contour(ctx, P, G.g, 1, rgba(SC.bad, 0.8), 1.3, [5, 4]);
    contour(ctx, P, G.g, 0, INK, 2.2);
    if (showTest) RING_TEST.forEach(({ p, y }) => {
      const bad = y * decide(G.fit, p) <= 0;
      disc(ctx, P.X(p[0]), P.Y(p[1]), bad ? 3.2 : 1.8, rgba(y > 0 ? SC.bad : SC.good, bad ? 1 : 0.35), bad ? INK : null, 1);
    });
    const sv = new Set(G.sv);
    RING.forEach((q, i) => cookie(ctx, P, q.p, q.y, { r: 5, ring: sv.has(i) ? 1.8 : 0, alpha: showTest ? 0.5 : 1 }));

    // error against γ
    const cx = wide ? w * 0.54 + 36 : 40, cw = wide ? w - cx - 20 : w - 56, cy = wide ? 52 : P.Y(BR[2]) + 40, ch = wide ? h - 170 : 104;
    const C = chart(ctx, cx, cy, cw, ch, [-2, 2], [0, 0.5], [0.1, 0.2, 0.3, 0.4]);
    tag(ctx, T.chart, cx, cy - 22, INK, 13, "left", 800);
    const all = LG_STEPS.map((_, i) => gfit(i));
    polyline(ctx, all.map((q, i) => [C.X(LG_STEPS[i]), C.Y(q.train)]), "rgba(31,36,48,0.4)", 1.8, [4, 3]);
    polyline(ctx, all.map((q, i) => [C.X(LG_STEPS[i]), C.Y(q.test)]), SC.bad, 2.4);
    [0.1, 0.2, 0.3, 0.4].forEach((v) => tag(ctx, `${Math.round(v * 100)}%`, cx - 5, C.Y(v), MUTED, 10.5, "right", 600));
    ["0.01", "1", "100"].forEach((s, i) => tag(ctx, s, C.X(-2 + 2 * i), cy + ch + 13, MUTED, 11, "center", 600));
    tag(ctx, T.under, cx + 4, cy + 12, MUTED, 12, "left", 700);
    tag(ctx, T.over, cx + cw - 4, cy + 12, MUTED, 12, "right", 700);
    tag(ctx, T.testLine, C.X(0.9), C.Y(0.25), SC.bad, 11.5, "left", 700);
    tag(ctx, T.trainLine, C.X(-1.3), C.Y(0.1), MUTED, 11.5, "left", 700);
    const mx = C.X(LG_STEPS[gi]);
    seg(ctx, mx, cy, mx, cy + ch, rgba(SC.sv, 0.7), 1.4, [3, 3]);
    disc(ctx, mx, C.Y(G.test), 5, SC.bad, "#fff", 1.4);
    const gamma = 10 ** LG_STEPS[gi];
    const ry = cy + ch + (wide ? 44 : 38);
    tag(ctx, `γ = ${gamma < 0.1 ? gamma.toFixed(3) : gamma < 10 ? gamma.toFixed(2) : gamma.toFixed(0)}`, cx, ry, INK, wide ? 14 : 13, "left", 800);
    tag(ctx, `${T.sv} ${G.sv.length} / ${RING.length}`, cx + (wide ? 110 : 100), ry, SC.sv, wide ? 13.5 : 12.5, "left", 700);
    tag(ctx, `${T.train} ${pctTxt(G.train)}`, cx, ry + (wide ? 28 : 24), MUTED, wide ? 13.5 : 12.5, "left", 700);
    tag(ctx, `${T.test} ${pctTxt(G.test)}`, cx + (wide ? 150 : 140), ry + (wide ? 28 : 24), SC.bad, wide ? 13.5 : 12.5, "left", 800);
  });
  const gamma = 10 ** LG_STEPS[gi];
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={580}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>γ <b>{gamma < 0.1 ? gamma.toFixed(3) : gamma < 10 ? gamma.toFixed(2) : gamma.toFixed(0)}</b></span>
        <input type="range" min={0} max={LG_STEPS.length - 1} step={1} value={gi} onChange={(e) => setGi(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.showTest}>
        <span>{T.showTest} {RING_TEST.length}{T.unit}</span>
        {[T.off, T.on].map((s, i) => <button key={s} type="button" className={Number(showTest) === i ? "on" : ""} onClick={() => setShowTest(i === 1)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · A new cookie: a vote of similarities to the stored ones         */
/* ------------------------------------------------------------------ */

let VOTE: { fit: Fit; sv: number[]; g: Grid; img: HTMLCanvasElement | null } | null = null;
const voteFit = () => {
  if (!VOTE) {
    const r = rbfSvm(VOTE_GAMMA), g = sampleGrid(BR, 72, 72, (x, y) => decide(r.fit, [x, y]));
    VOTE = { fit: r.fit, sv: r.sv, g, img: heatImage(g, scoreColor(1.2, 0.18)) };
  }
  return VOTE;
};
export const Q0: P = [1.15, 1.2];

export function VoteFig() {
  const T = svmFig.vote;
  const q = useRef<P>([...Q0]);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useSvmFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const P = wide ? plane(12, 12, w * 0.56 - 12, h - 24, BR) : topPlane(w);
    ringBase(ctx, P);
    const V = voteFit(), x = q.current;
    drawHeat(ctx, P, V.img, V.g);
    contour(ctx, P, V.g, 0, "rgba(31,36,48,0.45)", 1.6, [6, 4]);
    const parts = V.sv.map((i) => ({ i, v: V.fit.alpha[i] * V.fit.ys[i] * V.fit.k(V.fit.xs[i], x) }));
    const top = Math.max(1e-9, ...parts.map((p) => Math.abs(p.v)));
    const qx = P.X(x[0]), qy = P.Y(x[1]);
    parts.forEach(({ i, v }) => {
      const s = Math.abs(v) / top, p = V.fit.xs[i];
      if (s > 0.01) seg(ctx, qx, qy, P.X(p[0]), P.Y(p[1]), rgba(v > 0 ? SC.bad : SC.good, 0.15 + 0.8 * s), 0.6 + 6 * s, undefined, "round");
    });
    const sv = new Set(V.sv);
    RING.forEach((c, i) => cookie(ctx, P, c.p, c.y, { r: 5, ring: sv.has(i) ? 1.6 : 0, alpha: sv.has(i) ? 1 : 0.35 }));
    const pos = parts.filter((p) => p.v > 0).reduce((s, p) => s + p.v, 0), neg = parts.filter((p) => p.v < 0).reduce((s, p) => s + p.v, 0), fx = pos + neg + V.fit.b;
    disc(ctx, qx, qy, 8, fx > 0 ? SC.bad : SC.good, INK, 2);
    grip(ctx, qx, qy, INK, t, f.fresh && !f.reduce);
    tag(ctx, T.query, qx + 14, qy - 16, INK, 12.5, "left", 800);
    if (f.fresh) tag(ctx, T.hint, qx - 14, qy + 22, INK, 12, "right", 700);
    f.add({ id: "q", x: qx, y: qy, move: (px, py) => { q.current = [clamp(P.U(px), -3.7, 3.7), clamp(P.V(py), -3.7, 3.7)]; if (!moved) setMoved(true); } });

    // the tug of war
    const x0 = wide ? w * 0.56 + 24 : 14, pw = wide ? w - x0 - 20 : w - 28;
    let y = wide ? 44 : P.Y(BR[2]) + 30;
    tag(ctx, T.tug, x0, y - 4, INK, 13, "left", 800);
    const mid = x0 + pw / 2, sc = (pw / 2 - 10) / 2.6;
    y += 24;
    seg(ctx, mid, y - 8, mid, y + 70, "rgba(15,23,42,0.35)", 1.2);
    ctx.save();
    ctx.fillStyle = rgba(SC.bad, 0.85); ctx.fillRect(mid, y, Math.min(pos, 2.6) * sc, 16);
    ctx.fillStyle = rgba(SC.good, 0.85); ctx.fillRect(mid + Math.max(neg, -2.6) * sc, y + 22, -Math.max(neg, -2.6) * sc, 16);
    ctx.fillStyle = "rgba(31,36,48,0.55)"; ctx.fillRect(mid + Math.min(0, V.fit.b) * sc, y + 44, Math.abs(V.fit.b) * sc, 10);
    ctx.restore();
    tag(ctx, `${T.pos} +${fmt(pos)}`, mid + Math.min(pos, 2.6) * sc + 6 > x0 + pw - 90 ? mid - 6 : mid + Math.min(pos, 2.6) * sc + 6, y + 8, SC.bad, 12, mid + Math.min(pos, 2.6) * sc + 6 > x0 + pw - 90 ? "right" : "left", 700);
    tag(ctx, `${T.neg} ${fmt(neg)}`, mid + Math.max(neg, -2.6) * sc - 6 < x0 + 90 ? mid + 6 : mid + Math.max(neg, -2.6) * sc - 6, y + 30, SC.good, 12, mid + Math.max(neg, -2.6) * sc - 6 < x0 + 90 ? "left" : "right", 700);
    tag(ctx, `b ${fmt(V.fit.b)}`, V.fit.b < 0 ? mid + 6 : mid - 6, y + 49, MUTED, 11.5, V.fit.b < 0 ? "left" : "right", 700);
    y += 92;
    tag(ctx, `f(x) = ${fmt(fx)}`, x0, y, fx > 0 ? SC.bad : SC.good, wide ? 22 : 18, "left", 800);
    tag(ctx, fx > 0 ? T.verdict[1] : T.verdict[0], x0 + pw, y, fx > 0 ? SC.bad : SC.good, wide ? 15 : 13, "right", 800);
    if (wide) {
      y += 40;
      tag(ctx, T.top, x0, y, MUTED, 12, "left", 700);
      [...parts].sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 3).forEach((p, k) => {
        const kk = V.fit.k(V.fit.xs[p.i], x);
        tag(ctx, `${V.fit.ys[p.i] > 0 ? AX.bad : AX.good}  α ${fmt(V.fit.alpha[p.i])} × k ${fmt(kk)} = ${p.v > 0 ? "+" : ""}${fmt(p.v)}`, x0, y + 22 + k * 20, p.v > 0 ? SC.bad : SC.good, 12, "left", 700);
      });
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={520}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { q.current = [...Q0]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08a · The n × n matrix against one GPU                               */
/* ------------------------------------------------------------------ */

const LN_MIN = Math.log10(36), LN_MAX = Math.log10(IMAGENET_TRAIN);
const N_FIT = maxN(GPU_BYTES);

export function CostFig() {
  const T = svmFig.cost;
  const [ln, setLn] = useState(LN_MIN);
  const n = Math.round(10 ** ln);
  const { ref, props } = useSvmFig((ctx, w, h) => {
    const wide = w >= 620;
    const S = wide ? h - 70 : w - 60, sx = wide ? 30 : 30, sy = wide ? 40 : 40;
    // the largest square: ImageNet's matrix; the GPU's square; the current one, all with side ∝ n
    box(ctx, sx, sy, S, S, "rgba(15,23,42,0.025)", "rgba(15,23,42,0.35)", 1.2, 2);
    const side = (m: number) => (S * m) / IMAGENET_TRAIN;
    const gS = side(N_FIT), cS = Math.max(1.5, side(n)), over = n > N_FIT;
    ctx.save(); ctx.fillStyle = over ? rgba(SC.bad, 0.55) : rgba(SC.sv, 0.7); ctx.fillRect(sx, sy, cS, cS); ctx.restore();
    ctx.save(); ctx.strokeStyle = SC.perc; ctx.lineWidth = 2; ctx.setLineDash([5, 3]); ctx.strokeRect(sx, sy, gS, gS); ctx.restore();
    tag(ctx, `${T.imagenet} ${T.about} ${IMAGENET_TRAIN / 1e4}${T.manJang}: ${bytes(kernelBytes(IMAGENET_TRAIN))}`, sx + S - 6, sy + S - 14, MUTED, wide ? 12.5 : 11.5, "right", 700);
    tag(ctx, `${T.gpu} ${bytes(GPU_BYTES)}`, sx + gS + 8, sy + gS - 8, SC.perc, wide ? 12.5 : 11.5, "left", 700);
    if (cS < 6) tag(ctx, `${T.here} (n = ${big(n)})`, sx + gS + 8, sy + 12, SC.sv, 12, "left", 700);
    tag(ctx, T.square, sx, sy - 18, INK, wide ? 13 : 12, "left", 800);

    const x0 = wide ? sx + S + 34 : 16, pw = wide ? w - x0 - 18 : w - 32;
    let y = wide ? 50 : sy + S + 30;
    tag(ctx, `n = ${big(n)}`, x0, y, INK, wide ? 22 : 18, "left", 800);
    y += wide ? 40 : 32;
    tag(ctx, `${T.cells} n² = ${big(n * n)}${T.cellUnit}`, x0, y, INK, wide ? 13.5 : 12.5, "left", 700);
    tag(ctx, `${T.bytesLabel} ${bytes(kernelBytes(n))}`, x0, y + (wide ? 26 : 22), over ? SC.bad : SC.sv, wide ? 15 : 13.5, "left", 800);
    y += wide ? 66 : 54;
    tag(ctx, `${T.maxFit} ${big(N_FIT)}`, x0, y, SC.perc, wide ? 13 : 12, "left", 700);
    y += wide ? 40 : 30;
    // the network reads each picture once per epoch: a bar that grows like n
    tag(ctx, T.net, x0, y, MUTED, wide ? 12.5 : 11.5, "left", 700);
    const bw = pw - 4;
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x0, y + 14, bw, 12); ctx.fillStyle = rgba(SC.win, 0.8); ctx.fillRect(x0, y + 14, Math.max(1.5, (bw * n) / IMAGENET_TRAIN), 12); ctx.restore();
    if (wide) wrapTag(ctx, T.note, x0, y + 56, pw, MUTED, 12, 17, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={560}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>n <b>{big(n)}</b></span>
        <input type="range" min={LN_MIN} max={LN_MAX} step={0.005} value={ln} onChange={(e) => setLn(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08b · Wide networks barely move their kernel                          */
/* ------------------------------------------------------------------ */

type NtkState = { m: number; tr: ReturnType<typeof ntkTrainer> | null; hist: number[][]; g: Grid | null; img: HTMLCanvasElement | null; lastG: number };

export function NtkFig() {
  const T = svmFig.ntk;
  const [m, setM] = useState(NTK_WIDTHS[0]);
  const [, setTick] = useState(0);
  const run = useRef<NtkState>({ m: -1, tr: null, hist: [], g: null, img: null, lastG: -1 });
  const finals = useRef<Map<number, number[][]>>(new Map());
  const { ref: wrap, inView } = useInView<HTMLDivElement>(0.2);
  const { ref, props } = useSvmFig((ctx, w, h) => {
    const wide = w >= 620;
    const R = run.current;
    if (R.m !== m) {
      R.m = m; R.tr = ntkTrainer(m); R.hist = [[0, 0]]; R.g = null; R.lastG = -1;
    }
    const tr = R.tr;
    if (tr && inView && tr.st.steps < NTK_STEPS) {
      const t0 = performance.now();
      while (tr.st.steps < NTK_STEPS && performance.now() - t0 < 7) {
        tr.step();
        if (tr.st.steps % 10 === 0) R.hist.push([tr.st.steps, tr.change()]);
      }
      if (tr.st.steps >= NTK_STEPS) { finals.current.set(m, R.hist.slice()); setTick((v) => v + 1); }
    }
    if (tr && (R.g === null || (tr.st.steps - R.lastG >= 50) || (tr.st.steps >= NTK_STEPS && R.lastG < NTK_STEPS))) {
      R.g = sampleGrid(BR, 44, 44, (x, y) => netOut(tr.st.net, [x, y]));
      R.img = heatImage(R.g, scoreColor(1, 0.3));
      R.lastG = tr.st.steps;
    }
    const P = wide ? plane(12, 12, w * 0.5 - 12, h - 24, BR) : topPlane(w);
    ringBase(ctx, P);
    if (R.g) { drawHeat(ctx, P, R.img, R.g); contour(ctx, P, R.g, 0, INK, 2); }
    RING.forEach((q) => cookie(ctx, P, q.p, q.y, { r: 5 }));

    const cx = wide ? w * 0.5 + 40 : 40, cw = wide ? w - cx - 22 : w - 56, cy = wide ? 62 : P.Y(BR[2]) + 52, ch = wide ? h - 200 : 100;
    const C = chart(ctx, cx, cy, cw, ch, [0, NTK_STEPS], [0, 1.25], [0.25, 0.5, 0.75, 1]);
    tag(ctx, T.chart, cx - 30, cy - 34, INK, 12.5, "left", 800);
    tag(ctx, T.formula, cx - 30, cy - 15, MUTED, 11.5, "left", 700);
    [0.5, 1].forEach((v) => tag(ctx, `${Math.round(v * 100)}%`, cx - 5, C.Y(v), MUTED, 10.5, "right", 600));
    tag(ctx, `${NTK_STEPS}`, cx + cw, cy + ch + 13, MUTED, 11, "right", 600);
    tag(ctx, "0", cx, cy + ch + 13, MUTED, 11, "center", 600);
    // widths already trained stay as faint curves, so the comparison builds up
    finals.current.forEach((hs, k) => {
      if (k === m) return;
      polyline(ctx, hs.map(([s, v]) => [C.X(s), C.Y(Math.min(1.25, v))]), rgba(SC.perc, 0.3), 1.6);
      const e = hs[hs.length - 1];
      tag(ctx, `m = ${k}`, C.X(e[0]) - 4, C.Y(Math.min(1.25, e[1])) - 10, rgba(SC.perc, 0.75), 11, "right", 700);
    });
    polyline(ctx, R.hist.map(([s, v]) => [C.X(s), C.Y(Math.min(1.25, v))]), SC.perc, 2.4);
    const last = R.hist[R.hist.length - 1];
    disc(ctx, C.X(last[0]), C.Y(Math.min(1.25, last[1])), 4.5, SC.perc, "#fff", 1.2);
    const done = !!tr && tr.st.steps >= NTK_STEPS;
    const ry = cy + ch + (wide ? 42 : 36);
    tag(ctx, `${T.width} ${m}  ·  ${T.step} ${tr ? tr.st.steps : 0} / ${NTK_STEPS}`, cx - 30, ry, INK, wide ? 13.5 : 12.5, "left", 800);
    tag(ctx, `${T.change} ${pctN(last[1])}`, cx - 30, ry + (wide ? 26 : 22), SC.perc, wide ? 14 : 13, "left", 800);
    if (done && tr) tag(ctx, `${T.wrong} ${tr.wrong()} / ${RING.length}`, cx - 30 + (wide ? 200 : 170), ry + (wide ? 26 : 22), MUTED, wide ? 12.5 : 11.5, "left", 700);
    const fl = NTK_WIDTHS.filter((k) => finals.current.has(k)).map((k) => { const hs = finals.current.get(k) ?? [[0, 0]]; return `${k}: ${pctN(hs[hs.length - 1][1])}`; });
    if (fl.length) wrapTag(ctx, `${T.finals} ${fl.join(",  ")}`, cx - 30, ry + (wide ? 54 : 46), cw + 30, MUTED, wide ? 12 : 11.5, 17, 700);
    else if (!inView) tag(ctx, T.wait, cx - 30, ry + (wide ? 54 : 46), MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={620} wrapRef={wrap}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.width}>
        <span>{T.width}</span>
        {NTK_WIDTHS.map((k) => <button key={k} type="button" className={m === k ? "on" : ""} onClick={() => setM(k)}>{k}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => { run.current.m = -1; setTick((v) => v + 1); }}>{T.retrain}</button></div>
    </Figure>
  );
}

