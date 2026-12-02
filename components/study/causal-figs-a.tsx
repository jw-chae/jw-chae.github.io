"use client";

/** Causal-inference figures for 01 (Simpson's paradox), 02 (potential outcomes), 03 (randomization) and 04 (three graph shapes). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, clipTo, disc, fmt, grip, lerp, paper, plane, rgba, seg, tag, text, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { causalFig } from "./causal-essay-copy";
import { C, approach, binCounts, edge, gnode, histBars, pc, pp, tween, wrapTag, type GNode } from "./causal-figkit";
import {
  CLOSE, KIDNEY, P_LARGE, POP, S_MAX, TRUE_ATE, WORLDS, WORLD_PTS, armN, armS, assignRank, coinArms, coinEstimates, fitLine, largeShare, mean, mixRate, overall, rate, rng, sd,
  splitStats, worldStats, type Arm, type Size,
} from "./causal-essay-math";

const T0 = causalFig;
const REAL = assignRank(1);          // the hospital's own assignment, which is exactly the table

/* ------------------------------------------------------------------ */
/* 01a · 700 patients, merged and split by stone size                   */
/* ------------------------------------------------------------------ */

type Dot = { large: boolean; y: 0 | 1 };
const ARM_DOTS: Record<Arm, Dot[]> = { A: [], B: [] };
POP.forEach((p, i) => { const x = REAL[i]; ARM_DOTS[x].push({ large: p.large, y: x === "A" ? p.yA : p.yB }); });
function ranks(d: Dot[]) {
  const merged = new Array<number>(d.length), within = new Array<number>(d.length);
  d.map((_, i) => i).sort((a, b) => d[b].y - d[a].y || Number(d[a].large) - Number(d[b].large) || a - b).forEach((i, r) => { merged[i] = r; });
  for (const big of [false, true]) {
    d.map((_, i) => i).filter((i) => d[i].large === big).sort((a, b) => d[b].y - d[a].y || a - b).forEach((i, r) => { within[i] = r; });
  }
  return { merged, within };
}
const RANKS = { A: ranks(ARM_DOTS.A), B: ranks(ARM_DOTS.B) };

export function SplitFig() {
  const T = T0.split;
  const [split, setSplit] = useState(false);
  const tw = useRef(tween(0));
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 240) return;
    const v = approach(tw.current, split ? 1 : 0, t, 5, f.reduce);
    const wide = w >= 620, mx = wide ? 20 : 10, gut = wide ? 40 : 14;
    const pw = (w - 2 * mx - gut) / 2, pitch = wide ? 9 : 7, cols = Math.floor(pw / pitch);
    const top = wide ? 62 : 54;
    const rowsOf = (n: number) => Math.ceil(n / cols);
    const smallTop = top + 20, smallRows = Math.max(rowsOf(KIDNEY.A.small.n), rowsOf(KIDNEY.B.small.n));
    const largeTop = smallTop + smallRows * pitch + 34;
    const lgRows = Math.max(rowsOf(KIDNEY.A.large.n), rowsOf(KIDNEY.B.large.n));
    const bottom = largeTop + lgRows * pitch, mTop = top + Math.max(0, (bottom - top - rowsOf(350) * pitch) / 2);
    (["A", "B"] as Arm[]).forEach((x, k) => {
      const x0 = mx + k * (pw + gut), col = C[x];
      const d = ARM_DOTS[x], R = RANKS[x];
      // header
      tag(ctx, T0.arm[x], x0, 16, col, wide ? 14 : 12.5, "left", 800);
      tag(ctx, `${armN(x)}${T.people} · ${T.ok} ${armS(x)}`, x0, 36, rgba(INK, 1 - v * 0.6), wide ? 12.5 : 11, "left", 600);
      tag(ctx, pc(overall(x)), x0 + pw, wide ? 22 : 20, rgba(col, Math.max(0.25, 1 - v)), wide ? 26 : 19, "right", 800);
      // sub-labels when split
      if (v > 0.02) {
        (["small", "large"] as Size[]).forEach((z) => {
          const y = z === "small" ? smallTop - 11 : largeTop - 11, cell = KIDNEY[x][z];
          const other: Arm = x === "A" ? "B" : "A", win = rate(x, z) > rate(other, z);
          tag(ctx, `${T0.size[z]} ${cell.n}${T.people}`, x0, y, rgba(INK, v), wide ? 12.5 : 11, "left", 700);
          tag(ctx, pc(rate(x, z)), x0 + pw, y - (wide ? 2 : 0), rgba(win ? col : MUTED, v), wide ? 17 : 13.5, "right", 800);
        });
      }
      d.forEach((p, i) => {
        const rm = R.merged[i], rw = R.within[i];
        const mxp = x0 + (rm % cols) * pitch + pitch / 2, myp = mTop + Math.floor(rm / cols) * pitch + pitch / 2;
        const sTop = p.large ? largeTop : smallTop;
        const sxp = x0 + (rw % cols) * pitch + pitch / 2, syp = sTop + Math.floor(rw / cols) * pitch + pitch / 2;
        disc(ctx, lerp(mxp, sxp, v), lerp(myp, syp, v), p.large ? pitch * 0.42 : pitch * 0.25, p.y ? C.ok : rgba(C.bad, 0.85));
      });
    });
    // verdict
    const ds = rate("A", "small") - rate("B", "small"), dl = rate("A", "large") - rate("B", "large"), dm = overall("B") - overall("A");
    const yv = bottom + (wide ? 30 : 26);
    const msg = v > 0.5 ? T.splitV(pp(ds), pp(dl)) : T.merged("B", pp(dm).replace("+", ""));
    wrapTag(ctx, msg, w / 2, yv, w - 24, INK, wide ? 14 : 12.5, 18, 700, "center");
    // legend
    const ly = h - 14;
    const items: [string, string, number][] = [[T.ok, C.ok, 0], [T.bad, C.bad, 0]];
    let lx = mx;
    items.forEach(([s, c]) => { disc(ctx, lx + 4, ly, 3.4, c); tag(ctx, s, lx + 12, ly, MUTED, 11.5, "left", 600); lx += 52; });
    tag(ctx, T.bigDot, lx + 4, ly, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={350}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.view}>
        <span>{T.view}</span>
        {T.views.map((n, i) => (
          <button key={n} type="button" className={(i === 1) === split ? "on" : ""} onClick={() => setSplit(i === 1)}>{n}</button>
        ))}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b, 04b · success rate as a mix of the two stone sizes              */
/* ------------------------------------------------------------------ */

type Box = { L: number; R: number; T: number; B: number };
const MIX_LO = 0.6, MIX_HI = 1.0;
const mixX = (b: Box, m: number) => b.L + m * (b.R - b.L);
const mixY = (b: Box, v: number) => b.B - ((v - MIX_LO) / (MIX_HI - MIX_LO)) * (b.B - b.T);
function mixChart(ctx: Ctx, b: Box, xLabel: string, wide: boolean, lowHigh?: [string, string]) {
  for (let v = MIX_LO; v <= MIX_HI + 1e-9; v += 0.1) {
    seg(ctx, b.L, mixY(b, v), b.R, mixY(b, v), "rgba(15,23,42,0.07)", 1);
    tag(ctx, `${Math.round(v * 100)}%`, b.L - 6, mixY(b, v), MUTED, 11, "right", 600);
  }
  seg(ctx, b.L, b.B, b.R, b.B, "rgba(15,23,42,0.3)", 1);
  [0, 0.25, 0.5, 0.75, 1].forEach((m) => { seg(ctx, mixX(b, m), b.B, mixX(b, m), b.B + 4, "rgba(15,23,42,0.3)", 1); tag(ctx, `${m * 100}%`, mixX(b, m), b.B + 13, MUTED, 11, "center", 600); });
  tag(ctx, xLabel, (b.L + b.R) / 2, b.B + 31, MUTED, wide ? 12 : 11.5, "center", 600);
  if (lowHigh) {
    tag(ctx, lowHigh[0], b.L + 2, b.B - 10, MUTED, 11, "left", 600);
    tag(ctx, lowHigh[1], b.R - 2, b.B - 10, MUTED, 11, "right", 600);
  }
  (["A", "B"] as Arm[]).forEach((x) => {
    seg(ctx, mixX(b, 0), mixY(b, mixRate(x, 0)), mixX(b, 1), mixY(b, mixRate(x, 1)), C[x], 2.6, undefined, "round");
    tag(ctx, x, mixX(b, 1) + 8, mixY(b, mixRate(x, 1)), C[x], 14, "left", 800);
  });
}

export function MixFig() {
  const T = T0.mix;
  const m = useRef(0.4);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 240) return;
    const wide = w >= 620;
    const b: Box = wide ? { L: 58, R: w * 0.6, T: 18, B: h - 52 } : { L: 44, R: w - 26, T: 16, B: h - 178 };
    mixChart(ctx, b, T.x, wide);
    // the table's own comparison: each group read at its own mix
    (["A", "B"] as Arm[]).forEach((x) => {
      const xm = largeShare(x), px = mixX(b, xm), py = mixY(b, overall(x));
      seg(ctx, px, py, px, b.B, rgba(C[x], 0.45), 1, [3, 4]);
      disc(ctx, px, py, 6.5, "#ffffff", C[x], 2.2);
      tag(ctx, T.own(x), px + (x === "A" ? 8 : -8), py + (x === "A" ? 15 : -15), C[x], 12, x === "A" ? "left" : "right", 700);
    });
    // hospital-wide share tick
    const ax = mixX(b, P_LARGE);
    seg(ctx, ax, b.T, ax, b.B, "rgba(31,36,48,0.18)", 1, [2, 4]);
    tag(ctx, T.all, ax, b.T + 2, MUTED, 11, "center", 600);
    // the handle: both treatments read at the same mix
    const mm = m.current, hx = mixX(b, mm), ya = mixY(b, mixRate("A", mm)), yb = mixY(b, mixRate("B", mm));
    seg(ctx, hx, b.T + 12, hx, b.B, rgba(INK, 0.55), 1.6);
    disc(ctx, hx, ya, 6, C.A); disc(ctx, hx, yb, 6, C.B);
    const side = mm > (wide ? 0.88 : 0.72) ? "right" : "left", dx = side === "left" ? 10 : -10;
    tag(ctx, pc(mixRate("A", mm)), hx + dx, ya - 12, C.A, 13, side, 800);
    tag(ctx, pc(mixRate("B", mm)), hx + dx, yb + 13, C.B, 13, side, 800);
    const gy = (ya + yb) / 2;
    grip(ctx, hx, gy, INK, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, hx + 10, b.B - 24, rgba(INK, 0.85), 12, "left", 600);
    f.add({ id: "m", x: hx, y: (b.T + b.B) / 2, w: 40, hh: b.B - b.T, move: (px) => {
      let v = clamp((px - b.L) / (b.R - b.L), 0, 1);
      if (Math.abs(v - P_LARGE) < 0.015) v = P_LARGE;
      m.current = v;
    } });
    // readouts
    const gap = mixRate("A", mm) - mixRate("B", mm);
    const rx = wide ? w * 0.6 + 44 : 14, ry = wide ? 34 : b.B + 54;
    tag(ctx, `${T.at}: ${T0.size.large} ${pc(mm, 0)}`, rx, ry, INK, 13, "left", 700);
    if (wide) {
      tag(ctx, `A ${pc(mixRate("A", mm))}`, rx, ry + 32, C.A, 20, "left", 800);
      tag(ctx, `B ${pc(mixRate("B", mm))}`, rx, ry + 62, C.B, 20, "left", 800);
      tag(ctx, `${T.gap} ${pp(gap)}`, rx, ry + 96, INK, 15, "left", 800);
      tag(ctx, T.always, rx, ry + 120, MUTED, 12, "left", 600);
      tag(ctx, T.table, rx, ry + 164, MUTED, 12.5, "left", 700);
      tag(ctx, `A ${pc(overall("A"))} (${T0.size.large} ${pc(largeShare("A"), 0)})`, rx, ry + 188, C.A, 12.5, "left", 700);
      tag(ctx, `B ${pc(overall("B"))} (${T0.size.large} ${pc(largeShare("B"), 0)})`, rx, ry + 210, C.B, 12.5, "left", 700);
    } else {
      tag(ctx, `A ${pc(mixRate("A", mm))}`, rx, ry + 26, C.A, 16, "left", 800);
      tag(ctx, `B ${pc(mixRate("B", mm))}`, rx + 112, ry + 26, C.B, 16, "left", 800);
      tag(ctx, `${T.gap} ${pp(gap)}`, rx + 224, ry + 26, INK, 13, "left", 800);
      tag(ctx, T.always, rx, ry + 50, MUTED, 11.5, "left", 600);
      tag(ctx, T.table, rx, ry + 80, MUTED, 12, "left", 700);
      tag(ctx, `A ${pc(overall("A"))} (${T0.size.large} ${pc(largeShare("A"), 0)})`, rx, ry + 102, C.A, 12, "left", 700);
      tag(ctx, `B ${pc(overall("B"))} (${T0.size.large} ${pc(largeShare("B"), 0)})`, rx + 168, ry + 102, C.B, 12, "left", 700);
    }
  });
  return <Figure canvasRef={ref} props={props} h={330} hm={470} />;
}

/* ------------------------------------------------------------------ */
/* 02a · 24 patients, two cells each                                    */
/* ------------------------------------------------------------------ */

const bigFirst = (): Arm[] => CLOSE.map((id) => (POP[id].large ? "A" : "B"));
const coinFirst = (): Arm[] => { const r = rng(7); return CLOSE.map(() => (r() < 0.5 ? "A" : "B")); };

function outcomeMark(ctx: Ctx, x: number, y: number, s: number, ok: boolean, alpha = 1) {
  if (ok) disc(ctx, x, y, s * 0.3, rgba(C.ok, alpha));
  else {
    const d = s * 0.22;
    seg(ctx, x - d, y - d, x + d, y + d, rgba(C.bad, alpha), 2.4, undefined, "round");
    seg(ctx, x - d, y + d, x + d, y - d, rgba(C.bad, alpha), 2.4, undefined, "round");
  }
}
function cellBox(ctx: Ctx, x: number, y: number, s: number, stroke: string, lw: number, fill: string, dash?: number[]) {
  const r = 5;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - s / 2 + r, y - s / 2);
  ctx.arcTo(x + s / 2, y - s / 2, x + s / 2, y + s / 2, r);
  ctx.arcTo(x + s / 2, y + s / 2, x - s / 2, y + s / 2, r);
  ctx.arcTo(x - s / 2, y + s / 2, x - s / 2, y - s / 2, r);
  ctx.arcTo(x - s / 2, y - s / 2, x + s / 2, y - s / 2, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (dash) ctx.setLineDash(dash);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.restore();
}

export function CellsFig() {
  const T = T0.cells;
  const [assign, setAssign] = useState<Arm[]>(bigFirst);
  const [god, setGod] = useState(false);
  const [preset, setPreset] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 240) return;
    const wide = w >= 620;
    const ps = CLOSE.map((id) => POP[id]);
    type Slot = { cx: number; top: number; cw: number; cs: number };
    const slots: Slot[] = [];
    let rowY: number[] = [];
    if (wide) {
      const left = 64, gap = 16, cw = (w - left - 16 - gap) / 24, cs = Math.min(cw - 6, 28);
      ps.forEach((_, j) => slots.push({ cx: left + cw * j + cw / 2 + (j >= 12 ? gap : 0), top: 0, cw, cs }));
      rowY = [44, 78, 114, 146];
      tag(ctx, T.groupS, left + 2, 14, MUTED, 12, "left", 700);
      tag(ctx, T.groupL, left + 12 * cw + gap + 2, 14, MUTED, 12, "left", 700);
    } else {
      const left = 44, cw = (w - left - 8) / 12, cs = Math.min(cw - 4, 22);
      ps.forEach((_, j) => slots.push({ cx: left + cw * (j % 12) + cw / 2, top: j >= 12 ? 118 : 0, cw, cs }));
      rowY = [36, 62, 90, 114];
      tag(ctx, T.groupS, left, 12, MUTED, 11.5, "left", 700);
      tag(ctx, T.groupL, left, 130, MUTED, 11.5, "left", 700);
    }
    // row labels
    const blocks = wide ? [0] : [0, 118];
    blocks.forEach((off) => {
      tag(ctx, T.yA, wide ? 10 : 4, off + rowY[1], C.A, wide ? 13 : 11.5, "left", 800);
      tag(ctx, T.yB, wide ? 10 : 4, off + rowY[2], C.B, wide ? 13 : 11.5, "left", 800);
      if (god) tag(ctx, T.eff, wide ? 10 : 4, off + rowY[3], MUTED, wide ? 12 : 11, "left", 700);
    });
    ps.forEach((p, j) => {
      const s = slots[j], a = assign[j];
      disc(ctx, s.cx, s.top + rowY[0], p.large ? 7 : 4, p.large ? C.large : C.small);
      (["A", "B"] as Arm[]).forEach((x, k) => {
        const y = s.top + rowY[1 + k], ok = (x === "A" ? p.yA : p.yB) === 1;
        if (a === x) { cellBox(ctx, s.cx, y, s.cs, C[x], 2.4, "#ffffff"); outcomeMark(ctx, s.cx, y, s.cs, ok); }
        else if (god) { cellBox(ctx, s.cx, y, s.cs, "rgba(31,36,48,0.35)", 1.2, "#ffffff", [3, 3]); outcomeMark(ctx, s.cx, y, s.cs, ok, 0.45); }
        else { cellBox(ctx, s.cx, y, s.cs, "rgba(31,36,48,0.12)", 1, "rgba(15,23,42,0.06)"); text(ctx, "?", s.cx, y + 0.5, "rgba(107,114,128,0.8)", s.cs * 0.5, "center", 700); }
      });
      if (god) {
        const e = p.yA - p.yB;
        tag(ctx, e > 0 ? "+1" : e < 0 ? "−1" : "0", s.cx, s.top + rowY[3], e > 0 ? C.ok : e < 0 ? C.bad : MUTED, wide ? 12.5 : 11, "center", 800);
      }
      const yc = s.top + (rowY[1] + rowY[2]) / 2;
      f.add({ id: `p${j}`, x: s.cx, y: yc, w: s.cw, hh: rowY[2] - rowY[1] + s.cs + 8, tap: () => setAssign((old) => old.map((v, i) => (i === j ? (v === "A" ? "B" : "A") : v))) });
    });
    if (f.fresh) {
      if (wide) { const s = slots[15]; tag(ctx, T.hint, s.cx, s.top + rowY[2] + 34, rgba(INK, 0.85), 12, "center", 600); }
      else tag(ctx, T.hint, w - 8, 130, rgba(INK, 0.85), 11.5, "right", 600);
    }
    // readouts
    const seen = (x: Arm) => { const ids = ps.map((p, j) => ({ p, j })).filter((q) => assign[q.j] === x); return { n: ids.length, k: ids.reduce((s, q) => s + (x === "A" ? q.p.yA : q.p.yB), 0) }; };
    const sa = seen("A"), sb = seen("B"), naive = (sa.n ? sa.k / sa.n : 0) - (sb.n ? sb.k / sb.n : 0);
    const ea = ps.reduce((s, p) => s + p.yA, 0), eb = ps.reduce((s, p) => s + p.yB, 0);
    const y0 = wide ? 196 : 250, c1 = wide ? 64 : 10, c2 = wide ? w / 2 + 30 : w / 2 + 6, sz = wide ? 13 : 11.5, big = wide ? 22 : 17, lh = wide ? 24 : 20;
    const frac = (k: number, n: number) => (n ? `${k}/${n} = ${pc(k / n)}` : "0/0");
    tag(ctx, T.seen, c1, y0, INK, sz, "left", 800);
    tag(ctx, `${T.got("A")} ${frac(sa.k, sa.n)}`, c1, y0 + lh, C.A, sz, "left", 700);
    tag(ctx, `${T.got("B")} ${frac(sb.k, sb.n)}`, c1, y0 + 2 * lh, C.B, sz, "left", 700);
    tag(ctx, `${T.naive} ${pp(naive)}`, c1, y0 + 3 * lh + 6, INK, big, "left", 800);
    tag(ctx, T.truth, c2, y0, INK, sz, "left", 800);
    if (god) {
      tag(ctx, `${T.allA} ${frac(ea, 24)}`, c2, y0 + lh, C.A, sz, "left", 700);
      tag(ctx, `${T.allB} ${frac(eb, 24)}`, c2, y0 + 2 * lh, C.B, sz, "left", 700);
      tag(ctx, `${T.ate} ${pp((ea - eb) / 24)}`, c2, y0 + 3 * lh + 6, C.ok, big, "left", 800);
    } else {
      tag(ctx, `${T.allA} ?`, c2, y0 + lh, rgba(C.A, 0.6), sz, "left", 700);
      tag(ctx, `${T.allB} ?`, c2, y0 + 2 * lh, rgba(C.B, 0.6), sz, "left", 700);
      tag(ctx, `${T.ate} ?  ${T.hidden}`, c2, y0 + 3 * lh + 6, MUTED, big * 0.8, "left", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={350}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.god}>
        <span>{T.god}</span>
        {T.gods.map((n, i) => <button key={n} type="button" className={(i === 1) === god ? "on" : ""} onClick={() => setGod(i === 1)}>{n}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.preset}>
        <span>{T.preset}</span>
        {T.presets.map((n, i) => <button key={n} type="button" className={preset === i ? "on" : ""} onClick={() => { setPreset(i); setAssign(i === 0 ? bigFirst() : coinFirst()); }}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02b · the doctor's rule moves the naive comparison, not the effect   */
/* ------------------------------------------------------------------ */

const S_MIN = -1.8;
const CURVE = Array.from({ length: Math.round((S_MAX - S_MIN) / 0.05) + 1 }, (_, k) => { const s = S_MIN + k * 0.05; return { s, v: splitStats(assignRank(s)).naive }; });
const D_LO = -0.16, D_HI = 0.26;

/** Dots of the population in arm panels: each patient eases toward its slot, large stones first. */
function armDots(ctx: Ctx, pos: Float32Array, arms: Arm[], panel: Record<Arm, { x: number; y: number; cols: number }>, pitch: number, k: number) {
  const order: Record<Arm, number[]> = { A: [], B: [] };
  POP.forEach((p, i) => order[arms[i]].push(i));
  (["A", "B"] as Arm[]).forEach((x) => {
    order[x].sort((a, b) => Number(POP[b].large) - Number(POP[a].large) || a - b);
    const P = panel[x];
    order[x].forEach((i, r) => {
      const tx = P.x + (r % P.cols) * pitch + pitch / 2, ty = P.y + Math.floor(r / P.cols) * pitch + pitch / 2;
      if (pos[2 * i] === 0 && pos[2 * i + 1] === 0) { pos[2 * i] = tx; pos[2 * i + 1] = ty; }
      pos[2 * i] += (tx - pos[2 * i]) * k; pos[2 * i + 1] += (ty - pos[2 * i + 1]) * k;
      disc(ctx, pos[2 * i], pos[2 * i + 1], pitch * 0.36, POP[i].large ? C.large : C.small);
    });
  });
}

export function DriftFig() {
  const T = T0.drift;
  const [s, setS] = useState(0);
  const pos = useRef(new Float32Array(POP.length * 2));
  const last = useRef({ w: 0, t: -1 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 240) return;
    const wide = w >= 620;
    if (last.current.w !== w) { pos.current.fill(0); last.current.w = w; }
    const dt = last.current.t < 0 ? 1 : Math.min(0.1, t - last.current.t);
    last.current.t = t;
    const k = f.reduce ? 1 : 1 - Math.exp(-8 * dt);
    const arms = assignRank(s), st = splitStats(arms);
    const pitch = wide ? 8 : 6;
    const aw = wide ? w * 0.5 - 20 : w - 24, cols = Math.floor(aw / pitch), rows = Math.ceil(372 / cols);
    const ax = wide ? 20 : 12, aTop = wide ? 40 : 32, bTop = aTop + rows * pitch + (wide ? 50 : 42);
    const panel = { A: { x: ax, y: aTop, cols }, B: { x: ax, y: bTop, cols } };
    (["A", "B"] as Arm[]).forEach((x) => {
      const a = st[x], y = (x === "A" ? aTop : bTop) - 14;
      tag(ctx, T0.arm[x], ax, y, C[x], wide ? 13.5 : 12, "left", 800);
      tag(ctx, `${T.large} ${pc(a.largeShare, 0)} · ${T.rate} ${pc(a.rate)}`, ax + aw, y, INK, wide ? 13 : 11.5, "right", 700);
    });
    armDots(ctx, pos.current, arms, panel, pitch, k);
    const ly = bTop + rows * pitch + (wide ? 26 : 20);
    disc(ctx, ax + 5, ly, 4, C.large); tag(ctx, T.large, ax + 14, ly, MUTED, 11.5, "left", 600);
    disc(ctx, ax + 70, ly, 4, C.small); tag(ctx, T.small, ax + 79, ly, MUTED, 11.5, "left", 600);
    if (wide) {
      tag(ctx, T.gap, ax, ly + 34, MUTED, 12.5, "left", 700);
      tag(ctx, pp(st.naive - TRUE_ATE), ax, ly + 64, Math.abs(st.naive - TRUE_ATE) < 0.01 ? C.ok : C.bad, 26, "left", 800);
    }
    // chart of the naive comparison against the rule
    const cb: Box = wide ? { L: w * 0.56 + 30, R: w - 18, T: 30, B: h - 50 } : { L: 40, R: w - 14, T: bTop + rows * pitch + 62, B: h - 40 };
    const X = (v: number) => cb.L + ((v - S_MIN) / (S_MAX - S_MIN)) * (cb.R - cb.L), Y = (v: number) => cb.B - ((v - D_LO) / (D_HI - D_LO)) * (cb.B - cb.T);
    for (let g = -0.1; g <= 0.2 + 1e-9; g += 0.1) { seg(ctx, cb.L, Y(g), cb.R, Y(g), "rgba(15,23,42,0.07)", 1); tag(ctx, pp(g, 0).replace("%p", ""), cb.L - 5, Y(g), MUTED, 11, "right", 600); }
    seg(ctx, cb.L, Y(0), cb.R, Y(0), "rgba(15,23,42,0.25)", 1);
    tag(ctx, T.chartY, cb.L - 4, cb.T - 14, MUTED, 11.5, "left", 700);
    [{ v: -1, l: T.ticks[0] }, { v: 0, l: T.ticks[1] }, { v: 1, l: T.ticks[2] }].forEach((tk) => { seg(ctx, X(tk.v), cb.B, X(tk.v), cb.B + 4, "rgba(15,23,42,0.3)", 1); tag(ctx, tk.l, X(tk.v), cb.B + 14, MUTED, 11, "center", 600); });
    seg(ctx, cb.L, cb.B, cb.R, cb.B, "rgba(15,23,42,0.3)", 1);
    seg(ctx, cb.L, Y(TRUE_ATE), cb.R, Y(TRUE_ATE), C.ok, 1.6, [6, 4]);
    tag(ctx, `${T.ate} ${pp(TRUE_ATE)}`, cb.L + 6, Y(TRUE_ATE) - 12, C.ok, wide ? 12.5 : 11.5, "left", 700);
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath();
    CURVE.forEach((c, i) => (i ? ctx.lineTo(X(c.s), Y(c.v)) : ctx.moveTo(X(c.s), Y(c.v))));
    ctx.stroke(); ctx.restore();
    const mx = X(s), my = Y(st.naive);
    seg(ctx, mx, my, mx, Y(TRUE_ATE), rgba(C.bad, 0.6), 2, [2, 3]);
    disc(ctx, mx, my, 6, INK);
    grip(ctx, mx, my, INK, t, f.fresh && !f.reduce);
    const right = mx > (cb.L + cb.R) / 2;
    tag(ctx, `${T.naive} ${pp(st.naive)}`, mx + (right ? -14 : 14), my + (st.naive > TRUE_ATE ? -16 : 16), INK, wide ? 14 : 12.5, right ? "right" : "left", 800);
    if (f.fresh) tag(ctx, T.hint, mx + 14, my + 38, rgba(INK, 0.85), 12, "left", 600);
    f.add({ id: "s", x: mx, y: my, r: 24, move: (px) => { const v = Math.round(clamp(S_MIN + ((px - cb.L) / (cb.R - cb.L)) * (S_MAX - S_MIN), S_MIN, S_MAX) / 0.05) * 0.05; setS(Number(v.toFixed(2))); } });
  });
  return (
    <Figure canvasRef={ref} props={props} h={320} hm={430}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.s} <b>{s.toFixed(2)}</b></span>
        <input type="range" min={S_MIN} max={S_MAX} step={0.05} value={s} onChange={(e) => setS(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · coins: every throw drops one naive estimate into a histogram    */
/* ------------------------------------------------------------------ */

const H_LO = -0.14, H_HI = 0.16, H_BINS = 60, MAX_DRAWS = 2000;

export function CoinFig() {
  const T = T0.coin;
  const [mode, setMode] = useState(0);
  const [counts, setCounts] = useState<[number, number]>([0, 0]);
  const anim = useRef({ from: 0, to: 0, t0: -1, dur: 0.6, mode: 0 });
  const pos = useRef(new Float32Array(POP.length * 2));
  const last = useRef({ w: 0, t: -1 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 240) return;
    const wide = w >= 620, rule = mode === 0 ? 0 : 1;
    const a = anim.current;
    if (a.mode !== mode) { a.mode = mode; a.from = counts[mode]; a.to = counts[mode]; a.t0 = -1; }
    if (a.to !== counts[mode]) { a.from = a.to; a.to = counts[mode]; a.t0 = t; a.dur = a.to - a.from <= 1 ? 0.55 : a.to - a.from <= 100 ? 1.2 : 1.8; }
    const p = a.t0 < 0 || f.reduce ? 1 : clamp((t - a.t0) / a.dur, 0, 1);
    const shown = a.to < a.from ? a.to : Math.floor(lerp(a.from, a.to, p));
    if (last.current.w !== w) { pos.current.fill(0); last.current.w = w; }
    const dt = last.current.t < 0 ? 1 : Math.min(0.1, t - last.current.t);
    last.current.t = t;
    const est = shown > 0 ? coinEstimates(rule, MAX_DRAWS) : [];
    // population: the latest assignment
    const pitch = wide ? 7 : 5, gut = wide ? 40 : 14, pw = (w - 2 * 14 - gut) / 2, cols = Math.floor(pw / pitch), rows = Math.ceil(372 / cols);
    const top = 34, panel = { A: { x: 14, y: top, cols }, B: { x: 14 + pw + gut, y: top, cols } };
    if (shown > 0) {
      const arms = coinArms(5000 + shown - 1, rule), st = splitStats(arms);
      (["A", "B"] as Arm[]).forEach((x) => {
        tag(ctx, `${wide ? T0.arm[x] : x} ${st[x].n}${T0.split.people}`, panel[x].x, 14, C[x], wide ? 13 : 11.5, "left", 800);
        tag(ctx, `${T.large} ${pc(st[x].largeShare, 0)}`, panel[x].x + pw, 14, INK, wide ? 12.5 : 11, "right", 700);
      });
      armDots(ctx, pos.current, arms, panel, pitch, f.reduce ? 1 : 1 - Math.exp(-9 * dt));
    } else {
      const c2 = Math.floor((w - 28) / pitch), x2 = (w - c2 * pitch) / 2, y2 = top + Math.max(0, (rows - Math.ceil(POP.length / c2)) * pitch) / 2;
      POP.forEach((q, i) => {
        const px = x2 + (i % c2) * pitch + pitch / 2, py = y2 + Math.floor(i / c2) * pitch + pitch / 2;
        pos.current[2 * i] = px; pos.current[2 * i + 1] = py;
        disc(ctx, px, py, pitch * 0.36, q.large ? rgba(C.large, 0.55) : rgba(C.small, 0.7));
      });
      tag(ctx, T.press, w / 2, 14, INK, wide ? 14 : 12.5, "center", 800);
    }
    // histogram
    const hb: Box = { L: wide ? 40 : 14, R: w - (wide ? 40 : 14), T: top + rows * pitch + (wide ? 46 : 44), B: h - (wide ? 34 : 76) };
    const X = (v: number) => hb.L + ((v - H_LO) / (H_HI - H_LO)) * (hb.R - hb.L);
    const otherN = counts[1 - mode];
    const other = otherN > 0 ? binCounts(coinEstimates(1 - rule, MAX_DRAWS).slice(0, otherN), H_LO, H_HI, H_BINS) : null;
    const mine = binCounts(est.slice(0, shown), H_LO, H_HI, H_BINS);
    const topC = Math.max(8, ...mine, ...(other ?? [0]));
    if (other) histBars(ctx, other, hb.L, hb.T, hb.R - hb.L, hb.B - hb.T, topC, "rgba(31,36,48,0.12)");
    histBars(ctx, mine, hb.L, hb.T, hb.R - hb.L, hb.B - hb.T, topC, mode === 0 ? rgba(C.ok, 0.75) : rgba(INK, 0.55));
    seg(ctx, hb.L, hb.B, hb.R, hb.B, "rgba(15,23,42,0.3)", 1);
    for (let g = -0.1; g <= 0.15 + 1e-9; g += 0.05) { seg(ctx, X(g), hb.B, X(g), hb.B + 4, "rgba(15,23,42,0.3)", 1); tag(ctx, pp(g, 0), X(g), hb.B + 14, MUTED, 11, "center", 600); }
    seg(ctx, X(TRUE_ATE), hb.T - 6, X(TRUE_ATE), hb.B, C.ok, 1.6, [5, 4]);
    tag(ctx, `${T.ate} ${pp(TRUE_ATE)}`, X(TRUE_ATE) + 6, hb.T - 8, C.ok, 12, "left", 700);
    tag(ctx, T.hist, hb.L, hb.T - 8, MUTED, wide ? 12 : 11, "left", 600);
    if (shown > 0) {
      const cur = est[shown - 1], ms = est.slice(0, shown), mu = mean(ms);
      // the newest estimate falls into its bin
      if (a.to - a.from === 1 && p < 1) disc(ctx, X(cur), lerp(top + rows * pitch + 10, hb.B - 4, p), 5, INK);
      ctx.save(); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(X(mu), hb.B + 1); ctx.lineTo(X(mu) - 6, hb.B + 10); ctx.lineTo(X(mu) + 6, hb.B + 10); ctx.closePath(); ctx.fill(); ctx.restore();
      if (wide) {
        const rx = hb.R, ry = hb.T + 8;
        tag(ctx, `${T.thisOne} ${pp(cur)}`, rx, ry, INK, 13, "right", 800);
        tag(ctx, `${shown}${T.draws} · ${T.mean} ${pp(mu)}`, rx, ry + 20, INK, 13, "right", 700);
        if (shown > 2) tag(ctx, `${T.spread} ${pp(sd(ms)).replace("+", "")}`, rx, ry + 40, MUTED, 12, "right", 600);
      } else {
        tag(ctx, `${T.thisOne} ${pp(cur)}`, hb.L, h - 36, INK, 12, "left", 800);
        tag(ctx, `${shown}${T.draws} · ${T.mean} ${pp(mu)}${shown > 2 ? ` · ${T.spread} ${pp(sd(ms)).replace("+", "")}` : ""}`, hb.L, h - 16, INK, 11.5, "left", 700);
      }
    }
  });
  const add = (k: number) => setCounts((c) => { const n: [number, number] = [c[0], c[1]]; n[mode] = Math.min(MAX_DRAWS, n[mode] + k); return n; });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={420}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.rule}>
        <span>{T.rule}</span>
        {T.rules.map((n, i) => <button key={n} type="button" className={mode === i ? "on" : ""} onClick={() => setMode(i)}>{n}</button>)}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => add(1)}>{T.one}</button>
        <button type="button" onClick={() => add(100)}>{T.hundred}</button>
        <button type="button" onClick={() => add(1000)}>{T.thousand}</button>
        <button type="button" onClick={() => setCounts((c) => { const n: [number, number] = [c[0], c[1]]; n[mode] = 0; return n; })}>{T.reset}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04a · fork, chain, collider: what splitting by Z does                */
/* ------------------------------------------------------------------ */

const SC_B: Bounds = [-3.3, 3.3, -3.0, 3.0];
const Z_COL = ["#0e7fc7", C.z];

function threeGraph(ctx: Ctx, wi: number, x: number, y: number, gw: number, gh: number, boxed: number, role: string, wide: boolean) {
  const r = wide ? 18 : 15;
  const Z: GNode = { x: x + gw / 2, y: y + r + 6, r }, X: GNode = { x: x + r + 6, y: y + gh - r - 6, r }, Y: GNode = { x: x + gw - r - 6, y: y + gh - r - 6, r };
  if (wi === 0) { edge(ctx, Z, X, INK); edge(ctx, Z, Y, INK); }
  else if (wi === 1) { edge(ctx, X, Z, INK); edge(ctx, Z, Y, INK); }
  else { edge(ctx, X, Z, INK); edge(ctx, Y, Z, INK); }
  gnode(ctx, X, "X", INK); gnode(ctx, Y, "Y", INK); gnode(ctx, Z, "Z", C.z, { boxed });
  tag(ctx, role, Z.x + r + 10 + (boxed > 0.01 ? 6 : 0), Z.y, C.z, wide ? 12.5 : 11.5, "left", 700);
}

export function ThreeFig() {
  const T = T0.three;
  const [wi, setWi] = useState(0);
  const [cut, setCut] = useState(false);
  const tw = useRef(tween(0));
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 240) return;
    const v = approach(tw.current, cut ? 1 : 0, t, 6, f.reduce);
    const wide = w >= 620, world = WORLDS[wi], pts = WORLD_PTS[world], st = worldStats(world);
    if (wide) threeGraph(ctx, wi, 16, (h - 150) / 2, w * 0.24, 150, v, T.roles[wi], wide);
    else threeGraph(ctx, wi, 12, 8, w * 0.5, 100, v, T.roles[wi], wide);
    const P = wide ? plane(w * 0.3, 12, w * 0.42, h - 24, SC_B) : plane(10, 118, w - 20, h - 118 - 92, SC_B);
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 1);
    pts.forEach((q) => {
      const c0 = "rgba(31,36,48,0.42)", c1 = rgba(Z_COL[q.z], 0.75);
      disc(ctx, P.X(q.x), P.Y(q.y), wide ? 3.2 : 2.6, v < 0.5 ? c0 : c1);
    });
    const line = (fit: { a: number; b: number }, col: string, lw: number, dash?: number[]) => seg(ctx, P.X(-3.3), P.Y(fit.a - 3.3 * fit.b), P.X(3.3), P.Y(fit.a + 3.3 * fit.b), col, lw, dash);
    line(fitLine(pts), rgba(INK, 1 - 0.75 * v), 2.4, v > 0.5 ? [6, 5] : undefined);
    if (v > 0.02) ([0, 1] as const).forEach((z) => line(fitLine(pts.filter((q) => q.z === z)), rgba(Z_COL[z], v), 2.6));
    ctx.restore();
    tag(ctx, "X", P.X(3.2), P.Y(0) + 12, MUTED, 12, "right", 700);
    tag(ctx, "Y", P.X(0) + 8, P.Y(2.9), MUTED, 12, "left", 700);
    // readouts
    const rx = wide ? w * 0.74 + 8 : 12, ry = wide ? 60 : h - 74, sz = wide ? 14 : 12.5;
    tag(ctx, `${T.all} r = ${fmt(st.all, 2)}`, rx, ry, rgba(INK, 1 - 0.5 * v), wide ? 20 : 16, "left", 800);
    const r0 = `${T.within(0)} r = ${fmt(st.z0, 2)}`, r1 = `${T.within(1)} r = ${fmt(st.z1, 2)}`;
    if (wide) {
      tag(ctx, r0, rx, ry + 40, rgba(Z_COL[0], Math.max(0.2, v)), sz, "left", 800);
      tag(ctx, r1, rx, ry + 66, rgba(Z_COL[1], Math.max(0.2, v)), sz, "left", 800);
    } else {
      tag(ctx, r0, rx, ry + 28, rgba(Z_COL[0], Math.max(0.2, v)), sz, "left", 800);
      tag(ctx, r1, rx, ry + 50, rgba(Z_COL[1], Math.max(0.2, v)), sz, "left", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={520}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.world}>
        <span>{T.world}</span>
        {T.worlds.map((n, i) => <button key={n} type="button" className={wi === i ? "on" : ""} onClick={() => setWi(i)}>{n}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.cut}>
        <span>{T.cut}</span>
        {T.cuts.map((n, i) => <button key={n} type="button" className={(i === 1) === cut ? "on" : ""} onClick={() => setCut(i === 1)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04b · the same numbers, two stories                                  */
/* ------------------------------------------------------------------ */

export function StoryFig() {
  const T = T0.story;
  const [si, setSi] = useState(0);
  const tw = useRef(tween(1));
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 240) return;
    const v = approach(tw.current, si === 0 ? 1 : 0, t, 4, f.reduce);
    const wide = w >= 620;
    const b: Box = wide ? { L: 58, R: w * 0.56, T: 18, B: h - 52 } : { L: 44, R: w - 26, T: 150, B: h - 134 };
    mixChart(ctx, b, T.xs[si], wide, [T.zLow[si], T.zHigh[si]]);
    (["A", "B"] as Arm[]).forEach((x) => {
      const m = lerp(largeShare(x), P_LARGE, v), px = mixX(b, m), py = mixY(b, mixRate(x, m));
      seg(ctx, px, py, px, b.B, rgba(C[x], 0.4), 1, [3, 4]);
      disc(ctx, px, py, 7, C[x]);
      tag(ctx, pc(mixRate(x, m)), px + (x === "A" ? 12 : -12), py + (x === "A" ? -14 : 16), C[x], 14, x === "A" ? "left" : "right", 800);
    });
    // the graph
    const gx = wide ? w * 0.62 : 12, gy = wide ? 26 : 10, gw = wide ? w * 0.34 : w * 0.46, gh = wide ? 150 : 104, r = wide ? 20 : 15;
    const Z: GNode = { x: gx + gw / 2, y: gy + r + 4, r }, X: GNode = { x: gx + r + 4, y: gy + gh - r - 4, r }, Y: GNode = { x: gx + gw - r - 4, y: gy + gh - r - 4, r };
    edge(ctx, X, Y, INK);
    edge(ctx, Z, Y, INK);
    ctx.save(); ctx.globalAlpha = v; edge(ctx, Z, X, C.z, 2.6); ctx.restore();
    ctx.save(); ctx.globalAlpha = 1 - v; edge(ctx, X, Z, C.z, 2.6); ctx.restore();
    gnode(ctx, X, "X", INK); gnode(ctx, Y, "Y", INK); gnode(ctx, Z, "Z", C.z);
    tag(ctx, T.zName[si], Z.x + r + 8, Z.y, C.z, wide ? 13 : 11.5, "left", 700);
    tag(ctx, T.xName, X.x, X.y + r + 12, MUTED, 11.5, "center", 600);
    tag(ctx, T.yName, Y.x, Y.y + r + 12, MUTED, 11.5, "center", 600);
    // verdict
    const a = mixRate("A", lerp(largeShare("A"), P_LARGE, v)), bb = mixRate("B", lerp(largeShare("B"), P_LARGE, v));
    const win: Arm = a > bb ? "A" : "B";
    const vx = wide ? gx : 12, vy = wide ? gy + gh + 46 : h - 72;
    if (wide) {
      wrapTag(ctx, T.rule[si], vx, vy, w - vx - 16, INK, 13, 18, 700);
      tag(ctx, T.winner(win), vx, vy + 44, C[win], 22, "left", 800);
      tag(ctx, `A ${pc(a)} · B ${pc(bb)}`, vx, vy + 74, INK, 13.5, "left", 700);
    } else {
      wrapTag(ctx, T.rule[si], vx, vy, w - 24, INK, 12, 16, 700);
      tag(ctx, `${T.winner(win)}  (A ${pc(a)} · B ${pc(bb)})`, vx, vy + 42, C[win], 14, "left", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={480}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.z}>
        <span>{T.z}</span>
        {T.stories.map((n, i) => <button key={n} type="button" className={si === i ? "on" : ""} onClick={() => setSi(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

