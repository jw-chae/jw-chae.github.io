"use client";

/** Open-vocabulary essay figures for 04 (one embedding per cell, compared with a name) and 05 (RepRTA's fold). */

import { useRef, useState } from "react";
import { Figure } from "./fig-frame";
import { INK, MUTED, clamp, fmt, grip, paper, plane, rgba, seg, tag, useFig, type Bounds, type Plane } from "./fig-kit";
import type { Ctx } from "./kit";
import { ovFig } from "./ov-essay-copy";
import {
  ALIGN_STEPS, ALIGN_TRAJ, EMB, FEAT, IDX, K, NAMES, NAME_DEG, TEXT, alignAt, dot, fTheta, foldRow, fromDeg, heatFor, idAt, matVec, score,
  type Name, type V,
} from "./ov-essay-math";
import { AMBER, GREEN, NCOL, arrowPx, cellDots, dAng, edgeR, feet, heatPic, letters, nameRay, usePlay, type Pic } from "./ov-figkit";

const NM = ovFig.names;
export const E_BOUNDS: Bounds = [-2.8, 9.2, -6.4, 9.8];
const F_BOUNDS: Bounds = [-1.8, 6.8, -1.8, 10.6];
const bw = (b: Bounds) => b[1] - b[0];
const bh = (b: Bounds) => b[3] - b[2];
/** A plane of the given height whose left edge is at x (so the space to its right stays free for readouts). */
const planeAt = (x: number, y: number, h: number, b: Bounds) => plane(x, y, (h * bw(b)) / bh(b), h, b);
const unitOf = (v: V) => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
const sideOf = (d: V): CanvasTextAlign => (d[0] > 0.3 ? "left" : d[0] < -0.3 ? "right" : "center");

/** Faint name directions at the rim of an embedding plane, so the reader sees where the names sit. */
function nameMarks(ctx: Ctx, P: Plane, skip: Name | null, only: Name[] = NAMES) {
  only.forEach((n) => {
    if (n === skip) return;
    const d = TEXT[n], r = edgeR(P, d, 1.1);
    arrowPx(ctx, P.X(0), P.Y(0), P.X(r * d[0]), P.Y(r * d[1]), rgba(NCOL[n], 0.3), 1.4, [3, 4]);
    tag(ctx, NM[n], P.X(r * d[0]) + d[0] * 12, P.Y(r * d[1]) - d[1] * 12, rgba(NCOL[n], 0.6), 11.5, sideOf(d), 700);
  });
}

const snapName = (deg: number): Name | null => NAMES.find((n) => Math.abs(dAng(deg, NAME_DEG[n])) < 2.5) ?? null;

/* ------------------------------------------------------------------ */
/* 04 · Drag a name around: the cells along it light up                 */
/* ------------------------------------------------------------------ */

export function RegionFig() {
  const T = ovFig.region;
  const ang = useRef(NAME_DEG.gukbap);
  const goal = useRef<number | null>(null);
  const last = useRef(0);
  const [picked, setPicked] = useState<Name | null>("gukbap");
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 120 || h < 120) return;
    const dt = clamp(t - last.current, 0, 0.1);
    last.current = t;
    if (goal.current !== null) {
      const d = dAng(goal.current, ang.current);
      ang.current += f.reduce ? d : d * Math.min(1, dt * 7);
      if (Math.abs(d) < 0.2) { ang.current = goal.current; goal.current = null; }
    }
    const wide = w >= 620, dir = fromDeg(ang.current), snap = snapName(ang.current);
    const col = snap ? NCOL[snap] : AMBER, vals = heatFor(dir);
    const s = wide ? Math.min(h - 58, w * 0.42) : Math.min(w - 32, 300);
    const L: Pic = wide ? { px: 16, py: 38, s } : { px: (w - s) / 2, py: 34, s };
    heatPic(ctx, L, vals, { color: AMBER, loading: ovFig.loading });
    letters(ctx, L);
    tag(ctx, `${T.paint}: ${snap ? NM[snap] : T.noName}`, L.px, L.py - 16, snap ? NCOL[snap] : AMBER, 13.5, "left", 800);

    const P = wide ? planeAt(L.px + s + 30, 12, h - 24, E_BOUNDS) : plane(12, L.py + s + 14, w - 24, h - L.py - s - 74, E_BOUNDS);
    paper(ctx, P, 2);
    nameMarks(ctx, P, snap);
    feet(ctx, P, EMB, dir, (i) => idAt(i) !== "");
    cellDots(ctx, P, EMB, { alpha: (i) => 0.35 + 0.65 * vals[i] });
    const r = edgeR(P, dir, 0.7);
    nameRay(ctx, P, dir, r, col, 3.2);
    const hx = P.X(r * dir[0]), hy = P.Y(r * dir[1]), al = dir[0] < -0.2 ? "right" : "left", ox = dir[0] < -0.2 ? -18 : 18;
    grip(ctx, hx, hy, col, t, f.fresh && !f.reduce);
    tag(ctx, snap ? NM[snap] : `${Math.round(((ang.current % 360) + 360) % 360)}°`, hx + ox, hy + (dir[1] > 0 ? 8 : -8), col, 13.5, al, 800);
    if (f.fresh) tag(ctx, T.hint, hx + ox, hy + (dir[1] > 0 ? 28 : 12), AMBER, 12, al, 700);
    f.add({ id: "t", x: hx, y: hy, r: 32, move: (px, py) => {
      goal.current = null;
      let a = (Math.atan2(P.V(py), P.U(px)) * 180) / Math.PI;
      const sn = snapName(a);
      if (sn) a = NAME_DEG[sn];
      ang.current = a;
      if (sn !== picked) setPicked(sn);
    } });
    // cell A's numbers
    const oA = EMB[IDX.A], z = dot(oA, dir);
    const rx = wide ? P.X(E_BOUNDS[1]) + 20 : 16, ry = wide ? 70 : h - 44;
    if (wide) {
      tag(ctx, T.cellA, rx, ry, MUTED, 12.5, "left", 700);
      tag(ctx, `o · t = ${fmt(z)}`, rx, ry + 24, INK, 14, "left", 700);
      tag(ctx, T.score, rx, ry + 60, MUTED, 12.5, "left", 700);
      tag(ctx, fmt(score(oA, dir)), rx, ry + 90, AMBER, 26, "left", 800);
    } else {
      tag(ctx, `${T.cellA}  o · t = ${fmt(z)}`, rx, ry, MUTED, 12.5, "left", 700);
      tag(ctx, `${T.score} ${fmt(score(oA, dir))}`, w - 16, ry, AMBER, 17, "right", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={720}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pick}>
        <span>{T.pick}</span>
        {NAMES.map((n) => <button key={n} type="button" className={picked === n ? "on" : ""} onClick={() => { goal.current = NAME_DEG[n]; setPicked(n); }}>{NM[n]}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · Training the detector side: the names stay, the cells move      */
/* ------------------------------------------------------------------ */

const FOLLOW = [IDX.A, IDX.B, IDX.C, IDX.D, IDX.E];
const A_SERIES: Record<"gukbap" | "deulkkae", number[]> = {
  gukbap: ALIGN_TRAJ.map((e) => score(e[IDX.A], TEXT.gukbap)),
  deulkkae: ALIGN_TRAJ.map((e) => score(e[IDX.A], TEXT.deulkkae)),
};

export function AlignFig() {
  const T = ovFig.align;
  const play = usePlay(6, 2.2);
  const [on, setOn] = useState(false);
  const [show, setShow] = useState<Name>("deulkkae");
  const { ref, props } = useFig((ctx, w, h, t) => {
    if (w < 120 || h < 120) return;
    const g = play.get(t);
    if (on && !g.on) setOn(false);
    const k = g.u * ALIGN_STEPS, emb = alignAt(k);
    const wide = w >= 620;
    const P = wide ? planeAt(10, 12, h - 24, E_BOUNDS) : plane(10, 30, w - 20, 300, E_BOUNDS);
    paper(ctx, P, 2);
    // trails of the followed cells
    FOLLOW.forEach((i) => {
      ctx.save(); ctx.strokeStyle = rgba(i === IDX.E ? NCOL.kkak : NCOL.gukbap, 0.3); ctx.lineWidth = 1.4; ctx.beginPath();
      for (let s = 0; s <= Math.floor(k); s += 2) { const o = ALIGN_TRAJ[s][i]; if (s) ctx.lineTo(P.X(o[0]), P.Y(o[1])); else ctx.moveTo(P.X(o[0]), P.Y(o[1])); }
      ctx.lineTo(P.X(emb[i][0]), P.Y(emb[i][1])); ctx.stroke(); ctx.restore();
    });
    (["gukbap", "kkak"] as Name[]).forEach((n) => {
      const d = TEXT[n], r = edgeR(P, d, 1.2);
      nameRay(ctx, P, d, r, NCOL[n], 2.8);
      tag(ctx, NM[n], P.X(r * d[0]) + 10, P.Y(r * d[1]) + (n === "gukbap" ? 4 : -10), NCOL[n], 12.5, "left", 800);
    });
    const ds = TEXT.deulkkae, rs = edgeR(P, ds, 1.2);
    arrowPx(ctx, P.X(0), P.Y(0), P.X(rs * ds[0]), P.Y(rs * ds[1]), NCOL.deulkkae, 2.2, [6, 4]);
    tag(ctx, NM.deulkkae, P.X(rs * ds[0]) - 8, P.Y(rs * ds[1]) + 2, NCOL.deulkkae, 12.5, "right", 800);
    tag(ctx, T.unseen, P.X(rs * ds[0]) - 8, P.Y(rs * ds[1]) + 20, NCOL.deulkkae, 11.5, "right", 700);
    cellDots(ctx, P, emb);
    tag(ctx, `${T.step} ${Math.round(k)} / ${ALIGN_STEPS}`, P.X(E_BOUNDS[0]) + 6, P.Y(E_BOUNDS[2]) - 34, INK, 13, "left", 800);
    tag(ctx, T.frozen, P.X(E_BOUNDS[0]) + 6, P.Y(E_BOUNDS[2]) - 12, MUTED, 11.5, "left", 700);

    // right: the picture, painted with the chosen name, and cell A's two scores over training
    const rx = wide ? P.X(E_BOUNDS[1]) + 30 : 14;
    const s = wide ? Math.min(h - 150, w - rx - 330) : (w - 40) / 2;
    const L: Pic = { px: rx, py: wide ? 40 : P.Y(E_BOUNDS[2]) + 34, s };
    heatPic(ctx, L, heatFor(TEXT[show], emb), { color: AMBER, loading: ovFig.loading });
    letters(ctx, L, ["A"], AMBER);
    tag(ctx, `${T.paint}: ${NM[show]}`, L.px, L.py - 16, NCOL[show], 13, "left", 800);
    const cx = rx + s + (wide ? 34 : 14), cy = L.py + 34, cw = w - cx - (wide ? 24 : 14), ch = s - 50;
    tag(ctx, T.chart, cx, L.py - 16, MUTED, 12, "left", 700);
    const vA = { gukbap: score(emb[IDX.A], TEXT.gukbap), deulkkae: score(emb[IDX.A], TEXT.deulkkae) };
    tag(ctx, `${NM.gukbap} ${fmt(vA.gukbap)}`, cx, L.py + 4, NCOL.gukbap, 12.5, "left", 800);
    tag(ctx, `${NM.deulkkae} ${fmt(vA.deulkkae)}`, cx + cw, L.py + 4, NCOL.deulkkae, 12.5, "right", 800);
    seg(ctx, cx, cy + ch, cx + cw, cy + ch, "rgba(15,23,42,0.25)", 1);
    seg(ctx, cx, cy, cx, cy + ch, "rgba(15,23,42,0.25)", 1);
    (["gukbap", "deulkkae"] as const).forEach((n) => {
      const ys = A_SERIES[n], kk = Math.min(ALIGN_STEPS, Math.floor(k));
      ctx.save(); ctx.strokeStyle = NCOL[n]; ctx.lineWidth = 2; ctx.setLineDash(n === "deulkkae" ? [5, 3] : []); ctx.beginPath();
      for (let i = 0; i <= kk; i++) { const px = cx + (i / ALIGN_STEPS) * cw, py = cy + ch - ys[i] * ch; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke(); ctx.restore();
    });
    tag(ctx, "1", cx - 6, cy, MUTED, 11, "right", 600);
    tag(ctx, "0", cx - 6, cy + ch, MUTED, 11, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={560}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={on ? "on" : ""} onClick={() => { if (on) { play.pause(); setOn(false); } else { play.play(); setOn(true); } }}>{on ? T.pause : T.play}</button>
        <button type="button" onClick={() => { play.reset(); setOn(false); }}>{T.reset}</button>
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.paint}>
        <span>{T.paint}</span>
        {(["gukbap", "kkak", "deulkkae"] as Name[]).map((n) => <button key={n} type="button" className={show === n ? "on" : ""} onClick={() => setShow(n)}>{NM[n]}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · RepRTA: the refined name pulled back through K is one row of    */
/*      a plain 1×1 convolution; both paths give the same score          */
/* ------------------------------------------------------------------ */

export function FoldFig() {
  const T = ovFig.fold;
  const ang = useRef(NAME_DEG.gukbap);
  const goal = useRef<number | null>(null);
  const last = useRef(0);
  const [picked, setPicked] = useState<Name | null>("gukbap");
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 120 || h < 120) return;
    const dt = clamp(t - last.current, 0, 0.1);
    last.current = t;
    if (goal.current !== null) {
      const d = dAng(goal.current, ang.current);
      ang.current += f.reduce ? d : d * Math.min(1, dt * 7);
      if (Math.abs(d) < 0.2) { ang.current = goal.current; goal.current = null; }
    }
    const wide = w >= 620, p = fromDeg(ang.current), pt = fTheta(p), row = foldRow(pt), snap = snapName(ang.current);
    const col = snap ? NCOL[snap] : AMBER;
    const ph = wide ? h - 110 : 236;
    const PF = wide ? planeAt(24, 40, ph, F_BOUNDS) : planeAt((w - (ph * bw(F_BOUNDS)) / bh(F_BOUNDS)) / 2, 34 + 262 + 40, ph, F_BOUNDS);
    const ewid = (ph * bw(E_BOUNDS)) / bh(E_BOUNDS);
    const PE = wide ? planeAt(w - 24 - ewid, 40, ph, E_BOUNDS) : planeAt((w - ewid) / 2, 34, ph, E_BOUNDS);
    [PE, PF].forEach((P) => paper(ctx, P, 2));
    tag(ctx, T.embPlane, PE.X(E_BOUNDS[0]) + 2, PE.Y(E_BOUNDS[3]) - 16, INK, 13, "left", 800);
    tag(ctx, T.featPlane, PF.X(F_BOUNDS[0]) + 2, PF.Y(F_BOUNDS[3]) - 16, INK, 13, "left", 800);
    cellDots(ctx, PE, EMB, { alpha: (i) => (i === IDX.A ? 1 : 0.45) });
    cellDots(ctx, PF, FEAT, { alpha: (i) => (i === IDX.A ? 1 : 0.45) });
    // P (dashed) and f_θ(P) (solid), drawn long: what matters is their direction
    const rp = edgeR(PE, p, 1.0), pd = unitOf(pt);
    arrowPx(ctx, PE.X(0), PE.Y(0), PE.X(rp * p[0]), PE.Y(rp * p[1]), rgba(col, 0.5), 1.8, [5, 4]);
    const rpt = Math.min(edgeR(PE, pd, 1.0), rp * Math.hypot(pt[0], pt[1]));
    nameRay(ctx, PE, pd, rpt, col, 3);
    const side = PE.X(rp * p[0]) + 150 > w ? -1 : p[0] < -0.2 ? -1 : 1;
    tag(ctx, "P", PE.X(rp * p[0]) - p[1] * 20, PE.Y(rp * p[1]) - p[0] * 20, rgba(col, 0.85), 13.5, "center", 800);
    tag(ctx, "f_θ(P)", PE.X(rpt * pd[0]) + pd[1] * 30, PE.Y(rpt * pd[1]) + pd[0] * 22, col, 12.5, "center", 800);
    // K′ row in the feature plane (direction only)
    const rd = unitOf(row), rr = edgeR(PF, rd, 1.0);
    nameRay(ctx, PF, rd, rr, col, 3);
    const kx = PF.X(rr * rd[0]), kl = kx < 190;
    tag(ctx, T.kRow, kx + (kl ? 12 : -12), PF.Y(rr * rd[1]) + (kl ? -12 : 4), col, 12.5, kl ? "left" : "right", 800);
    // the handle on P
    const hx = PE.X(rp * p[0]), hy = PE.Y(rp * p[1]);
    grip(ctx, hx, hy, col, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, hx + side * 22, hy - 16, AMBER, 12, side < 0 ? "right" : "left", 700);
    f.add({ id: "p", x: hx, y: hy, r: 32, move: (px, py) => {
      goal.current = null;
      let a = (Math.atan2(PE.V(py), PE.U(px)) * 180) / Math.PI;
      const sn = snapName(a);
      if (sn) a = NAME_DEG[sn];
      ang.current = a;
      if (sn !== picked) setPicked(sn);
    } });
    // K maps the left plane onto the right one
    if (wide) {
      const y = 40 + ph / 2, x1 = PF.X(F_BOUNDS[1]) + 20, x2 = PE.X(E_BOUNDS[0]) - 20;
      arrowPx(ctx, x1, y, x2, y, MUTED, 1.8);
      tag(ctx, T.kMap, (x1 + x2) / 2, y - 16, MUTED, 12.5, "center", 700);
    }
    // the two scores of cell A
    const two = dot(matVec(K, FEAT[IDX.A]), pt), one = dot(FEAT[IDX.A], row);
    if (wide) {
      const ry = h - 52;
      tag(ctx, `${T.one}  I_A · K′ = ${fmt(one, 3)}`, PF.X(F_BOUNDS[0]) + 2, ry, INK, 13.5, "left", 800);
      tag(ctx, `${T.two}  (K I_A) · f_θ(P) = ${fmt(two, 3)}`, PE.X(E_BOUNDS[1]) - 2, ry, INK, 13.5, "right", 800);
      tag(ctx, `${T.diff} ${fmt(Math.abs(two - one), 3)}`, w / 2, ry, GREEN, 15, "center", 800);
      tag(ctx, T.once, w / 2, ry + 26, MUTED, 12, "center", 600);
    } else {
      tag(ctx, `${T.two}  (K I_A) · f_θ(P) = ${fmt(two, 3)}`, 16, PE.Y(E_BOUNDS[2]) + 18, INK, 12.5, "left", 800);
      tag(ctx, `${T.one}  I_A · K′ = ${fmt(one, 3)}`, 16, PF.Y(F_BOUNDS[2]) + 18, INK, 12.5, "left", 800);
      tag(ctx, `${T.diff} ${fmt(Math.abs(two - one), 3)}`, w - 16, PF.Y(F_BOUNDS[2]) + 18, GREEN, 13.5, "right", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={480} hm={630}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pick}>
        <span>{T.pick}</span>
        {NAMES.map((n) => <button key={n} type="button" className={picked === n ? "on" : ""} onClick={() => { goal.current = NAME_DEG[n]; setPicked(n); }}>{NM[n]}</button>)}
      </div>
    </Figure>
  );
}
