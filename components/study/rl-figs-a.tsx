"use client";

/** RL essay figures for 01 (driving the robot, whose data), 02 (transitions, return and γ) and 03 (Bellman backup, value iteration, the route). */

import { useMemo, useRef, useState } from "react";
import { INK, MUTED, clamp, fmt, grip, pct, rgba, seg, shareBar, tag, text, textWidth } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { rlFig } from "./rl-essay-copy";
import * as M from "./rl-essay-math";
import { C, arrowPx, box, cellNums, chart, drawFloor, gridIn, greedyArrows, heatColor, plot, robot, route, sg, tick, newClock, useRlFig, useStamp, wrapTag, type GL } from "./rl-figkit";

const NAMES = rlFig.names;
const DIRS = rlFig.dirs;

/** Outcome arrows of one move from a cell: thick for the intended way, thin for the slips; a stub with a bar where a wall stops it. */
function outcomeArrows(ctx: Ctx, G: GL, s: number, a: number, slip: number, labels = true) {
  const x = G.sx(s), y = G.sy(s), k = G.k;
  const lab = (dir: number, along: number) => [x + M.DC[dir] * k * along + [-0.26, 0, 0.26, 0][dir] * k, y + M.DR[dir] * k * along + [0, -0.22, 0, 0.22][dir] * k];
  M.outcomes(s, a, slip).forEach((o, i) => {
    if (o.p <= 0) return;
    const col = i === 0 ? C.agent : C.env, lw = 1.2 + 6 * o.p;
    const dx = M.DC[o.dir], dy = M.DR[o.dir];
    if (o.s2 === s) {
      const ex = x + dx * k * 0.42, ey = y + dy * k * 0.42;
      seg(ctx, x + dx * k * 0.28, y + dy * k * 0.28, ex, ey, rgba(col, 0.9), lw, undefined, "round");
      seg(ctx, ex - dy * k * 0.12, ey - dx * k * 0.12, ex + dy * k * 0.12, ey + dx * k * 0.12, rgba(col, 0.9), 2.4, undefined, "round");
      if (labels) { const [lx, ly] = lab(o.dir, 0.3); tag(ctx, fmt(o.p, 2), lx, ly, col, 12, "center", 800); }
      return;
    }
    const tx = G.sx(o.s2), ty = G.sy(o.s2);
    arrowPx(ctx, x + dx * k * 0.3, y + dy * k * 0.3, tx - dx * k * 0.3, ty - dy * k * 0.3, rgba(col, 0.92), lw, Math.max(9, lw * 2.2));
    if (labels) { const [lx, ly] = lab(o.dir, 0.42); tag(ctx, fmt(o.p, 2), lx, ly, col, 12.5, "center", 800); }
  });
}

function outline(ctx: Ctx, G: GL, s: number, color: string, lw = 2.6) {
  const [r, c] = M.rc(s);
  box(ctx, G.x + c * G.k + 1.5, G.y + r * G.k + 1.5, G.k - 3, G.k - 3, null, color, lw, Math.min(8, G.k * 0.12));
}

/* ------------------------------------------------------------------ */
/* 01a · Drive the robot: no label, a late reward                      */
/* ------------------------------------------------------------------ */

type Move = { s: number; a: number; s2: number; dir: number; slipped: boolean; r: number };

export function LoopFig() {
  const T = rlFig.drive;
  const [hist, setHist] = useState<Move[]>([]);
  const [tally, setTally] = useState<[number, number]>([0, 0]);
  const seed = useRef(1);
  const R = useRef<() => number>(M.rng(1));
  const stamp = useStamp();
  const cur = hist.length ? hist[hist.length - 1].s2 : M.START;
  const over = hist.length > 0 && (M.isTerm(cur) || hist.length >= M.TMAX);
  const act = (a: number) => {
    if (over) return;
    const mv = M.sampleMove(cur, a, M.SLIP, R.current());
    const r = M.reward(mv.s2, M.WORLD);
    setHist([...hist, { s: cur, a, s2: mv.s2, dir: mv.dir, slipped: mv.slipped, r }]);
    if (mv.s2 === M.DOCK) setTally(([d, p]) => [d + 1, p]);
    if (mv.s2 === M.PIT) setTally(([d, p]) => [d, p + 1]);
  };
  const reset = () => { seed.current += 1; R.current = M.rng(seed.current); setHist([]); };

  const { ref, props } = useRlFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const gs = wide ? Math.min(w * 0.42, h - 40) : w - 20;
    const G = gridIn(wide ? 16 : 10, wide ? 22 : 6, gs, gs);
    const last = hist[hist.length - 1];
    const prog = last ? clamp(stamp(String(hist.length), t) / 0.32, 0, 1) : 1;
    drawFloor(ctx, G, { names: NAMES });
    // the path so far
    route(ctx, G, [M.START, ...hist.map((m) => m.s2)], rgba(C.agent, 0.28), 2.2);
    let rx = G.sx(cur), ry = G.sy(cur), heading = last ? last.dir : 1;
    if (last && prog < 1) {
      const e = prog * prog * (3 - 2 * prog);
      rx = G.sx(last.s) + (G.sx(last.s2) - G.sx(last.s)) * e; ry = G.sy(last.s) + (G.sy(last.s2) - G.sy(last.s)) * e;
      heading = last.dir;
    }
    if (last && last.slipped) {
      // the move it wanted, faint and dashed
      const x0 = G.sx(last.s), y0 = G.sy(last.s);
      seg(ctx, x0, y0, x0 + M.DC[last.a] * G.k * 0.62, y0 + M.DR[last.a] * G.k * 0.62, rgba(C.agent, 0.55), 2, [5, 4], "round");
    }
    if (!(over && M.isTerm(cur) && prog >= 1)) robot(ctx, rx, ry, G.k, heading);
    else robot(ctx, rx, ry, G.k, heading, cur === M.PIT ? 0.35 : 1, cur === M.PIT ? C.bad : C.good);
    // tap a neighbouring cell to move there
    if (!over) for (let a = 0; a < 4; a++) {
      const [r, c] = M.rc(cur), nr = r + M.DR[a], nc = c + M.DC[a];
      if (nr < 0 || nr >= M.ROWS || nc < 0 || nc >= M.COLS || M.isWall(M.idx(nr, nc))) continue;
      f.add({ id: `n${a}`, x: G.cx(nc), y: G.cy(nr), w: G.k, hh: G.k, tap: () => act(a) });
    }
    if (!hist.length) {
      grip(ctx, G.sx(cur), G.sy(cur), C.agent, t, f.fresh && !f.reduce);
      tag(ctx, T.hint, G.sx(cur) + G.k * 0.1, G.sy(cur) + G.k * 0.62, C.agent, wide ? 12.5 : 11.5, "left", 700);
    }

    // the loop: agent and environment
    const px = wide ? G.x + G.size + 28 : 12, pw = wide ? w - px - 16 : w - 24;
    let y = wide ? 26 : G.y + G.size + 16;
    const bw = Math.min(140, pw * 0.3), bh = wide ? 54 : 46, ex = px + pw - bw;
    const p1 = last ? clamp(prog * 2, 0, 1) : 0, p2 = last ? clamp(prog * 2 - 1, 0, 1) : 0;
    box(ctx, px, y, bw, bh, rgba(C.agent, 0.08), rgba(C.agent, 0.7), 1.4, 10);
    text(ctx, T.agent, px + bw / 2, y + bh * 0.36, C.agent, 13.5, "center", 800);
    text(ctx, T.agentSub, px + bw / 2, y + bh * 0.7, MUTED, 11.5, "center", 600);
    box(ctx, ex, y, bw, bh, rgba(C.env, 0.07), rgba(C.env, 0.6), 1.4, 10);
    text(ctx, T.env, ex + bw / 2, y + bh * 0.36, C.env, 13.5, "center", 800);
    text(ctx, T.envSub, ex + bw / 2, y + bh * 0.7, MUTED, 11.5, "center", 600);
    const hot = (p: number) => (last && prog < 1 ? 0.35 + 0.65 * Math.sin(Math.PI * p) : 0.45);
    arrowPx(ctx, px + bw + 6, y + bh * 0.3, ex - 6, y + bh * 0.3, rgba(C.agent, hot(p1)), 2.2);
    arrowPx(ctx, ex - 6, y + bh * 0.72, px + bw + 6, y + bh * 0.72, rgba(C.env, hot(p2)), 2.2);
    const mid = (px + bw + ex) / 2;
    tag(ctx, last ? `${T.action}: ${DIRS[last.a]}` : T.action, mid, y + bh * 0.3 - 11, C.agent, wide ? 12 : 11, "center", 700);
    tag(ctx, last ? `r = ${last.r > 0 ? "+1" : last.r < 0 ? "−1" : "0"}` : pw < 420 ? T.feedbackShort : T.feedback, mid, y + bh * 0.72 + 13, C.env, wide ? 12 : 11, "center", 700);
    y += bh + (wide ? 40 : 34);

    // rewards so far
    tag(ctx, T.rewards, px, y, INK, 13, "left", 700);
    y += 18;
    const cw = wide ? 30 : 27, gap = 5, perRow = Math.max(1, Math.floor((pw + gap) / (cw + gap)));
    const n = Math.max(hist.length, 1), rows = Math.ceil(n / perRow);
    for (let i = 0; i < Math.max(hist.length, 1); i++) {
      const m = hist[i], cx = px + (i % perRow) * (cw + gap), cy = y + Math.floor(i / perRow) * (cw - 2 + gap);
      if (!m) { box(ctx, cx, cy, cw, cw - 4, null, "rgba(15,23,42,0.2)", 1, 6); continue; }
      const col = m.r > 0 ? C.good : m.r < 0 ? C.bad : MUTED, isNew = i === hist.length - 1 && prog < 1;
      box(ctx, cx, cy, cw, cw - 4, m.r ? rgba(col, 0.14) : "#ffffff", isNew ? C.agent : rgba(col, 0.5), isNew ? 2 : 1.1, 6);
      text(ctx, m.r > 0 ? "+1" : m.r < 0 ? "−1" : "0", cx + cw / 2, cy + (cw - 4) / 2 + 0.5, col, 12.5, "center", 800);
    }
    y += rows * (cw - 2 + gap) + 16;

    // what just happened
    if (last) {
      const msg = last.slipped ? T.slipped(last.a, last.dir) : last.s2 === last.s ? T.bumped(last.a) : T.moved(last.a);
      tag(ctx, `${T.step} ${hist.length}: ${msg}`, px, y, last.slipped ? C.env : INK, wide ? 13 : 12, "left", 700);
      y += 24;
    }
    if (over) {
      const endMsg = cur === M.DOCK ? T.dock : cur === M.PIT ? T.pit : T.time;
      tag(ctx, endMsg, px, y, cur === M.DOCK ? C.good : cur === M.PIT ? C.bad : MUTED, wide ? 13.5 : 12.5, "left", 800);
      y += 24;
      const G0 = M.returns(hist.map((m) => m.r), M.GAMMA)[0], rT = hist[hist.length - 1].r;
      const s = rT ? `${T.ret} G = 0.9^${hist.length - 1} × (${rT > 0 ? "+1" : "−1"}) = ${fmt(G0, 3)}` : `${T.ret} G = 0`;
      tag(ctx, s, px, y, INK, wide ? 13 : 12, "left", 700);
      y += 24;
    }
    y = wrapTag(ctx, T.noLabel, px, y, pw, MUTED, wide ? 12.5 : 11.5, 17, 600) + 4;
    if (tally[0] + tally[1] > 0) tag(ctx, T.tally(tally[0], tally[1]), px, y + 4, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={660}>
      <div className="ad-ctl ad-seg" role="group" aria-label="action">
        {DIRS.map((d, a) => <button key={d} type="button" disabled={over} onClick={() => act(a)}>{d}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={reset}>{T.again}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b · Whose data: where three policies take the robot               */
/* ------------------------------------------------------------------ */

export function VisitsFig() {
  const T = rlFig.visits;
  const [k, setK] = useState(0);
  const { ref, props } = useRlFig((ctx, w, h) => {
    const wide = w >= 620, V = M.VISITS()[k];
    const gs = wide ? Math.min(w * 0.42, h - 30) : w - 20;
    const G = gridIn(wide ? 16 : 10, wide ? 15 : 8, gs, gs);
    drawFloor(ctx, G, { names: NAMES });
    for (const s of M.LIVE) {
      const [r, c] = M.rc(s), v = V.frac[s];
      box(ctx, G.x + c * G.k + 2, G.y + r * G.k + 2, G.k - 4, G.k - 4, rgba(C.agent, 0.06 + 0.5 * v), null, 1, Math.min(8, G.k * 0.12));
    }
    // the first 12 episodes, each slightly offset
    V.trails.forEach((tr, i) => {
      const o = (i - 5.5) * Math.max(1, G.k * 0.018);
      ctx.save(); ctx.strokeStyle = rgba(C.agent, 0.22); ctx.lineWidth = 1.2; ctx.lineJoin = "round"; ctx.beginPath();
      tr.forEach((s, j) => (j ? ctx.lineTo(G.sx(s) + o, G.sy(s) + o) : ctx.moveTo(G.sx(s) + o, G.sy(s) + o)));
      ctx.stroke(); ctx.restore();
    });
    for (const s of M.LIVE) {
      const [r, c] = M.rc(s), v = V.frac[s];
      tag(ctx, v === 0 ? "0" : pct(v), G.cx(c), G.cy(r) + (s === M.START ? 6 : 0), v === 0 ? C.bad : INK, clamp(G.k * 0.18, 10.5, 13.5), "center", 700);
    }
    const px = wide ? G.x + G.size + 32 : 12, pw = wide ? w - px - 20 : w - 24;
    let y = wide ? 40 : G.y + G.size + 26;
    tag(ctx, T.policies[k], px, y, C.agent, wide ? 16 : 14, "left", 800);
    y = wrapTag(ctx, T.head, px, y + 26, pw, MUTED, 12.5, 18, 600) + 14;
    const parts = [[V.dock, C.good, T.ends[0]], [V.pit, C.bad, T.ends[1]], [V.time, C.wall, T.ends[2]]] as [number, string, string][];
    shareBar(ctx, px, y, pw, 22, parts.map((q) => q[0]), parts.map((q) => q[1]), ["", "", ""], 1, () => "");
    y += 22 + 20;
    let lx = px;
    parts.forEach(([v, col, name]) => {
      const s = `${name} ${(v * 100).toFixed(1)}%`, sw = textWidth(ctx, s, 12.5, 800) + 30;
      if (lx + sw > px + pw) { lx = px; y += 22; }
      ctx.fillStyle = col; ctx.fillRect(lx, y - 5, 10, 10);
      tag(ctx, s, lx + 15, y, col === C.wall ? MUTED : col, 12.5, "left", 800);
      lx += sw;
    });
    y += 36;
    const never = M.LIVE.filter((s) => V.frac[s] === 0).length;
    tag(ctx, T.never(never), px, y, never ? C.bad : MUTED, 13, "left", 700);
    y += 26;
    seg(ctx, px, y, px + 26, y, rgba(C.agent, 0.6), 1.6);
    tag(ctx, T.trails, px + 34, y, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={580}>
      <div className="ad-ctl ad-seg" role="group" aria-label="policy">
        {T.policies.map((n, i) => <button key={n} type="button" className={k === i ? "on" : ""} onClick={() => setK(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02a · Transitions: where a move can land                             */
/* ------------------------------------------------------------------ */

export function TransFig() {
  const T = rlFig.trans;
  const [cell, setCell] = useState(M.idx(3, 3));
  const [a, setA] = useState(1);
  const [slip, setSlip] = useState(M.SLIP);
  const { ref, props } = useRlFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const gs = wide ? Math.min(w * 0.44, h - 30) : w - 20;
    const G = gridIn(wide ? 16 : 10, wide ? 15 : 8, gs, gs);
    drawFloor(ctx, G, { names: NAMES });
    outline(ctx, G, cell, C.agent);
    for (const s of M.LIVE) f.add({ id: `c${s}`, x: G.sx(s), y: G.sy(s), w: G.k, hh: G.k, tap: () => setCell(s) });
    outcomeArrows(ctx, G, cell, a, slip);
    robot(ctx, G.sx(cell), G.sy(cell), G.k, a);

    const px = wide ? G.x + G.size + 32 : 12, pw = wide ? w - px - 20 : w - 24;
    let y = wide ? 40 : G.y + G.size + 24;
    y = wrapTag(ctx, `${T.head} ${DIRS[a]}`, px, y, pw, INK, wide ? 14 : 13, 19, 800) + 12;
    M.outcomes(cell, a, slip).forEach((o, i) => {
      if (o.p <= 0) return;
      const col = i === 0 ? C.agent : C.env;
      const where = o.s2 === cell ? T.stay : o.s2 === M.DOCK ? T.dockR : o.s2 === M.PIT ? T.pitR : T.empty;
      const wc = o.s2 === M.PIT ? C.bad : o.s2 === M.DOCK ? C.good : MUTED;
      box(ctx, px, y - 11, 46, 22, rgba(col, 0.12), rgba(col, 0.6), 1.1, 6);
      text(ctx, fmt(o.p, 2), px + 23, y, col, 12.5, "center", 800);
      tag(ctx, `${i === 0 ? T.intended : T.veer} · ${DIRS[o.dir]}`, px + 56, y, col, wide ? 13 : 12, "left", 700);
      tag(ctx, where, px + pw, y, wc, wide ? 12.5 : 11.5, "right", 700);
      y += 30;
    });
    seg(ctx, px, y - 10, px + pw, y - 10, "rgba(15,23,42,0.15)", 1);
    tag(ctx, `${T.sum} ${fmt(M.outcomes(cell, a, slip).reduce((s, o) => s + o.p, 0), 2)}`, px, y + 6, INK, 12.5, "left", 700);
    y = wrapTag(ctx, T.markov, px, y + 36, pw, MUTED, 12, 17, 600);
    if (f.fresh) { grip(ctx, G.sx(cell), G.sy(cell), C.agent, t, !f.reduce); tag(ctx, T.hint, px, y + 12, C.agent, 12.5, "left", 700); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={390} hm={600}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.action}>
        <span>{T.action}</span>
        {DIRS.map((d, i) => <button key={d} type="button" className={a === i ? "on" : ""} onClick={() => setA(i)}>{d}</button>)}
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.slip} <b>{fmt(slip, 2)}</b></span>
        <input type="range" min={0} max={0.4} step={0.05} value={slip} onChange={(e) => setSlip(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02b · Return and γ: three episodes, two policies                     */
/* ------------------------------------------------------------------ */

const EP_COL = [C.agent, C.bad, C.base];

export function ReturnFig() {
  const T = rlFig.ret;
  const [gamma, setGamma] = useState(M.GAMMA);
  const exp = useMemo(() => M.routeValueAt(gamma), [gamma]);
  const pitP = useMemo(() => M.pitProb(M.detPol(M.POL_SHORT())), []);
  const { ref, props } = useRlFig((ctx, w, h) => {
    const wide = w >= 620;
    const gs = wide ? Math.min(w * 0.3, h - 60) : Math.min(w - 20, 220);
    const G = gridIn(wide ? 16 : (w - gs) / 2, wide ? 30 : 6, gs, gs);
    drawFloor(ctx, G, { names: NAMES, skipStart: !wide });
    M.EPISODES_3.forEach((e, i) => {
      const o = (i - 1) * Math.max(2, G.k * 0.06);
      ctx.save(); ctx.strokeStyle = rgba(EP_COL[i], 0.85); ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.lineCap = "round";
      if (i === 1) ctx.setLineDash([6, 4]);
      ctx.beginPath(); e.path.forEach((s, j) => (j ? ctx.lineTo(G.sx(s) + o, G.sy(s) + o) : ctx.moveTo(G.sx(s) + o, G.sy(s) + o))); ctx.stroke(); ctx.restore();
    });

    const px = wide ? G.x + G.size + 32 : 12, pw = wide ? w - px - 20 : w - 24;
    let y = wide ? 24 : G.y + G.size + 22;
    tag(ctx, T.rewards, px, y, MUTED, 12, "left", 600);
    y += 24;
    const cw = wide ? 34 : 26, gap = wide ? 6 : 3, gw = wide ? 96 : 76;
    M.EPISODES_3.forEach((e, i) => {
      const G0 = M.returnOf(e.r, gamma);
      tag(ctx, T.rows[i], px, y, EP_COL[i], wide ? 13 : 12, "left", 800);
      const cy = y + 14;
      e.r.forEach((r, kk) => {
        const cx = px + kk * (cw + gap), col = r > 0 ? C.good : r < 0 ? C.bad : MUTED;
        box(ctx, cx, cy, cw, 22, r ? rgba(col, 0.14) : "#ffffff", rgba(col, 0.55), 1.1, 5);
        text(ctx, r > 0 ? "+1" : r < 0 ? "−1" : "0", cx + cw / 2, cy + 11.5, col, 12, "center", 800);
        const wgt = Math.pow(gamma, kk), bh = 24 * wgt;
        ctx.fillStyle = rgba(EP_COL[i], 0.5); ctx.fillRect(cx + 4, cy + 26 + (24 - bh), cw - 8, bh);
      });
      const gx = px + pw - gw;
      box(ctx, gx, cy, gw, 22, rgba(EP_COL[i], 0.1), rgba(EP_COL[i], 0.6), 1.2, 6);
      text(ctx, `${T.G} = ${fmt(G0, 3)}`, gx + gw / 2, cy + 11.5, EP_COL[i], wide ? 13 : 12, "center", 800);
      y += 80;
    });
    // expected return of the two policies on the slippery floor
    y += 6;
    y = wrapTag(ctx, T.expect, px, y, pw, INK, 12.5, 17, 700) + 8;
    const x0 = px + (wide ? 104 : 92), bwid = pw - (wide ? 104 : 92) - 54, X = (v: number) => x0 + ((v + 0.2) / 1.2) * bwid;
    [0, 1].forEach((j) => {
      const v = exp[j], col = j === 0 ? C.agent : C.base;
      tag(ctx, T.pols[j], px, y + 9, col, 12, "left", 700);
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(x0, y, bwid, 18);
      ctx.fillStyle = rgba(col, 0.75); ctx.fillRect(Math.min(X(0), X(v)), y, Math.abs(X(v) - X(0)), 18);
      seg(ctx, X(0), y - 3, X(0), y + 21, "rgba(15,23,42,0.4)", 1);
      tag(ctx, fmt(v, 3), x0 + bwid + 6, y + 9, col, 12.5, "left", 800);
      y += 26;
    });
    tag(ctx, T.fall(`${(pitP * 100).toFixed(1)}%`), px, y + 6, C.bad, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={660}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.gamma} <b>{fmt(gamma, 2)}</b></span>
        <input type="range" min={0.5} max={0.99} step={0.01} value={gamma} onChange={(e) => setGamma(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03a · One Bellman backup: a cell's value from its neighbours         */
/* ------------------------------------------------------------------ */

export function BackupFig() {
  const T = rlFig.backup;
  const [cell, setCell] = useState(M.idx(2, 2));
  const [pick, setPick] = useState<number | null>(null);
  const { ref, props } = useRlFig((ctx, w, h, t, f) => {
    const wide = w >= 620, V = M.V_STAR(), Q = M.qRow(V, cell, M.WORLD), best = M.argmax(Q), a = pick ?? best;
    const gs = wide ? Math.min(w * 0.44, h - 30) : w - 20;
    const G = gridIn(wide ? 16 : 10, wide ? 15 : 8, gs, gs);
    drawFloor(ctx, G, { names: NAMES, heat: V, nums: true, numD: 3 });
    outline(ctx, G, cell, C.agent);
    for (const s of M.LIVE) f.add({ id: `c${s}`, x: G.sx(s), y: G.sy(s), w: G.k, hh: G.k, tap: () => { setCell(s); setPick(null); } });
    outcomeArrows(ctx, G, cell, a, M.SLIP, false);
    if (f.fresh) grip(ctx, G.sx(cell), G.sy(cell), C.agent, t, !f.reduce);

    const px = wide ? G.x + G.size + 32 : 12, pw = wide ? w - px - 20 : w - 24;
    let y = wide ? 26 : G.y + G.size + 34;
    y = wrapTag(ctx, T.head, px, y, pw, INK, 13, 18, 800) + 12;
    const lx = px + 52, bw = pw - 52 - 110, X = (v: number) => lx + ((v + 1) / 2) * bw;
    for (let b = 0; b < 4; b++) {
      const on = b === a, col = Q[b] >= 0 ? C.good : C.bad;
      tag(ctx, DIRS[b], px, y + 10, on ? C.agent : MUTED, 12.5, "left", on ? 800 : 600);
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(lx, y, bw, 20);
      ctx.fillStyle = rgba(col, on ? 0.8 : 0.45); ctx.fillRect(Math.min(X(0), X(Q[b])), y, Math.abs(X(Q[b]) - X(0)), 20);
      seg(ctx, X(0), y - 3, X(0), y + 23, "rgba(15,23,42,0.4)", 1);
      if (on) box(ctx, lx - 3, y - 3, bw + 6, 26, null, C.agent, 1.6, 5);
      tag(ctx, `${fmt(Q[b], 3)}${b === best ? ` = ${T.value}` : ""}`, lx + bw + 8, y + 10, b === best ? INK : MUTED, 12.5, "left", b === best ? 800 : 600);
      f.add({ id: `b${b}`, x: lx + bw / 2, y: y + 10, w: bw + 60, hh: 26, tap: () => setPick(b) });
      y += 30;
    }
    tag(ctx, T.best, px, y + 2, MUTED, 12, "left", 600);
    y += 30;
    tag(ctx, `${DIRS[a]}: ${T.calc}`, px, y, C.agent, 12.5, "left", 800);
    y += 22;
    let sum = 0;
    M.outcomes(cell, a, M.SLIP).forEach((o) => {
      const r = M.reward(o.s2, M.WORLD), vn = M.isTerm(o.s2) ? 0 : V[o.s2], term = o.p * (r + M.GAMMA * vn);
      sum += term;
      const body = M.isTerm(o.s2) ? `${fmt(o.p, 1)} × (${sg(r, 0)} + 0)` : `${fmt(o.p, 1)} × (0 + 0.9 × ${fmt(vn, 3)})`;
      tag(ctx, body, px, y, INK, wide ? 12.5 : 12, "left", 600);
      tag(ctx, `= ${fmt(term, 3)}`, px + pw, y, INK, wide ? 12.5 : 12, "right", 700);
      y += 20;
    });
    seg(ctx, px, y - 6, px + pw, y - 6, "rgba(15,23,42,0.2)", 1);
    tag(ctx, `${T.sum} Q*(s, ${DIRS[a]}) = ${fmt(sum, 3)}`, px + pw, y + 9, C.agent, 13, "right", 800);
    if (f.fresh) tag(ctx, T.hint, px, y + 9, C.agent, 12.5, "left", 700);
  });
  return <Figure canvasRef={ref} props={props} h={420} hm={720} />;
}

/* ------------------------------------------------------------------ */
/* 03b · Value iteration: the values spread from the dock               */
/* ------------------------------------------------------------------ */

const SWEEPS = 25;
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const pow10 = (e: number) => (e === 0 ? "1" : `10${e < 0 ? "⁻" : ""}${String(Math.abs(e)).split("").map((d) => SUP[Number(d)]).join("")}`);

export function SweepFig() {
  const T = rlFig.sweep;
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(newClock());
  const hist = useMemo(() => M.valueIteration(M.WORLD, SWEEPS), []);
  const errs = useMemo(() => { const Vs = M.V_STAR(); return hist.map((V) => Math.max(...M.LIVE.map((s) => Math.abs(V[s] - Vs[s])))); }, [hist]);
  const { ref, props } = useRlFig((ctx, w, h, t) => {
    const { s: sp, ended } = tick(clock.current, t, 2.2, SWEEPS, k);
    if (ended) { setPlaying(false); setK(SWEEPS); }
    else if (clock.current.on && Math.floor(sp) !== k) setK(Math.floor(sp));
    const kk = clock.current.on ? Math.floor(sp) : k;
    const wide = w >= 620, V = hist[kk], prev = kk > 0 ? hist[kk - 1] : null;
    const gs = wide ? Math.min(w * 0.44, h - 30) : w - 20;
    const G = gridIn(wide ? 16 : 10, wide ? 15 : 8, gs, gs);
    drawFloor(ctx, G, { names: NAMES, heat: V });
    for (const s of M.LIVE) if (prev && Math.abs(prev[s]) < 1e-12 && Math.abs(V[s]) > 1e-12) outline(ctx, G, s, C.agent, 2.2);
    const pol = M.greedyPolicy(V, M.WORLD).map((a, s) => (V[s] > 1e-9 ? a : -1));
    greedyArrows(ctx, G, pol, C.agent, 0.55, -0.14, 0.75);
    cellNums(ctx, G, V, 3, 0.2);

    // error against the number of sweeps, on a log axis, with the bound γ^k ‖V*‖
    const cx = wide ? G.x + G.size + 70 : 52, cw = wide ? w - cx - 24 : w - cx - 16;
    const cy = wide ? 74 : G.y + G.size + 64, ch = wide ? h - cy - 84 : h - cy - 80;
    const lg = (v: number) => Math.log10(Math.max(v, 1e-6));
    const Ch = chart(ctx, cx, cy, cw, ch, [0, SWEEPS], [-6, 0.2], { yTicks: [-6, -4, -2, 0], xTicks: [0, 5, 10, 15, 20, 25], yFmt: (v) => pow10(v), xLabel: T.k });
    tag(ctx, T.err, cx - 44, cy - 34, INK, 12.5, "left", 700);
    const ks = hist.map((_, i) => i), Vmax = Math.max(...M.V_STAR());
    plot(ctx, Ch, ks, ks.map((i) => lg(Math.pow(M.GAMMA, i) * Vmax)), rgba(C.base, 0.75), 1.8, [6, 4]);
    plot(ctx, Ch, ks, errs.map(lg), C.agent, 2.4, undefined, kk);
    ctx.save(); ctx.globalAlpha = 0.25; plot(ctx, Ch, ks, errs.map(lg), C.agent, 1.6); ctx.restore();
    const ex = Ch.X(kk), ey = Ch.Y(lg(errs[kk]));
    seg(ctx, ex, cy, ex, cy + ch, "rgba(194,115,0,0.25)", 1);
    ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.fillStyle = C.agent; ctx.fill(); ctx.restore();
    tag(ctx, T.bound, Ch.X(SWEEPS) - 4, Ch.Y(lg(Math.pow(M.GAMMA, SWEEPS) * Vmax)) - 14, C.base, 11.5, "right", 700);
    const ry = cy + ch + 50;
    tag(ctx, `${T.k} ${kk} · ${T.start} ${fmt(V[M.START], 3)}`, cx - 44, ry, INK, wide ? 12.5 : 12, "left", 800);
    tag(ctx, `${T.errNow} ${fmt(errs[kk], 4)} · ${T.boundNow} ${fmt(Math.pow(M.GAMMA, kk) * Vmax, 3)}`, cx - 44, ry + 20, C.agent, wide ? 12.5 : 12, "left", 700);
  });
  const play = () => {
    const c = clock.current;
    if (playing) { c.want = false; setPlaying(false); return; }
    c.from = k >= SWEEPS ? 0 : k; c.want = true; c.on = false;
    if (k >= SWEEPS) setK(0);
    setPlaying(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={680}>
      <div className="ad-ctl ad-seg"><button type="button" className={playing ? "on" : ""} onClick={play}>{playing ? T.pause : T.play}</button></div>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.k} <b>{k}</b></span>
        <input type="range" min={0} max={SWEEPS} step={1} value={k} onChange={(e) => { clock.current.want = false; setPlaying(false); setK(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03c · Why the detour: slip and a cable cell change the route        */
/* ------------------------------------------------------------------ */

function routeName(path: number[]) {
  const N = rlFig.route.names;
  if (!path.length || path[path.length - 1] !== M.DOCK) return N.other;
  if (path.includes(M.idx(0, 2))) return N.up;
  if (path.includes(M.idx(4, 2))) return N.down;
  if (path.includes(M.idx(3, 2))) return N.short;
  return N.other;
}

export function RouteFig() {
  const T = rlFig.route;
  const [slip, setSlip] = useState(M.SLIP);
  const [pen, setPen] = useState<number | null>(null);
  const sol = useMemo(() => {
    const w: M.World = { ...M.WORLD, slip, penCell: pen }, V = M.vStar(w), pol = M.greedyPolicy(V, w);
    const fall = M.pitProb(M.detPol(pol), slip);
    return { V, pol, path: M.plannedRoute(pol), fall: Number.isFinite(fall) ? fall : NaN };
  }, [slip, pen]);
  const { ref, props } = useRlFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const gs = wide ? Math.min(w * 0.44, h - 30) : w - 20;
    const G = gridIn(wide ? 16 : 10, wide ? 15 : 8, gs, gs);
    drawFloor(ctx, G, { names: NAMES, heat: sol.V, pen });
    greedyArrows(ctx, G, sol.pol, C.agent, 0.3);
    route(ctx, G, sol.path, C.agent, Math.max(3, G.k * 0.06));
    sol.path.forEach((s) => { if (s !== M.START) { ctx.save(); ctx.beginPath(); ctx.arc(G.sx(s), G.sy(s), 3.5, 0, Math.PI * 2); ctx.fillStyle = C.agent; ctx.fill(); ctx.restore(); } });
    robot(ctx, G.sx(M.START), G.sy(M.START), G.k, sol.pol[M.START]);
    cellNums(ctx, G, sol.V, 2, 0.33, 11, [M.START]);
    for (const s of M.LIVE) if (s !== M.START) f.add({ id: `c${s}`, x: G.sx(s), y: G.sy(s), w: G.k, hh: G.k, tap: () => setPen(pen === s ? null : s) });

    const px = wide ? G.x + G.size + 32 : 12, pw = wide ? w - px - 20 : w - 24;
    let y = wide ? 48 : G.y + G.size + 34;
    tag(ctx, T.value, px, y, MUTED, 13, "left", 700);
    tag(ctx, fmt(sol.V[M.START], 3), px, y + (wide ? 36 : 30), C.agent, wide ? 32 : 26, "left", 800);
    y += wide ? 84 : 66;
    const name = routeName(sol.path);
    tag(ctx, `${name} · ${sol.path.length - 1} ${T.steps}`, px, y, INK, wide ? 16 : 14, "left", 800);
    y += 30;
    tag(ctx, `${T.fall} ${Number.isNaN(sol.fall) ? "−" : `${(sol.fall * 100).toFixed(1)}%`}`, px, y, sol.fall > 1e-6 ? C.bad : MUTED, 13, "left", 700);
    y += 34;
    // tiny legend of the heat
    const lw = Math.min(180, pw), lx = px;
    for (let i = 0; i < 40; i++) { const v = -1 + (2 * i) / 39; ctx.fillStyle = heatColor(v, 1, 0.7); ctx.fillRect(lx + (i * lw) / 40, y, lw / 40 + 0.5, 10); }
    tag(ctx, "−1", lx, y + 22, C.bad, 11, "left", 700); tag(ctx, "0", lx + lw / 2, y + 22, MUTED, 11, "center", 700); tag(ctx, "+1", lx + lw, y + 22, C.good, 11, "right", 700);
    wrapTag(ctx, T.hint, px, y + 50, pw, C.pen, 12.5, 18, 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={600}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.slip} <b>{fmt(slip, 2)}</b></span>
        <input type="range" min={0} max={0.3} step={0.05} value={slip} onChange={(e) => setSlip(Number(e.target.value))} />
      </label>
      {pen !== null ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => setPen(null)}>{T.clear}</button></div> : null}
    </Figure>
  );
}
