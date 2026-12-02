"use client";

/** RL essay figures for 04 (one Q-learning update, runs with ε) and 05/06 (a REINFORCE run, the votes of single episodes). */

import { useMemo, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { INK, MUTED, clamp, fmt, grip, pct, rgba, seg, tag } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { rlFig } from "./rl-essay-copy";
import * as M from "./rl-essay-math";
import { C, arrowPx, chart, drawFloor, gridIn, newClock, plot, policyArrows, qTriangles, robot, route, sg, tick, useRlFig, useStamp, wrapTag, type Chart, type GL } from "./rl-figkit";

const NAMES = rlFig.names;
const DIRS = rlFig.dirs;

function dot(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); ctx.restore();
}
function vline(ctx: Ctx, Ch: Chart, u: number, color: string, label?: string, below = false) {
  seg(ctx, Ch.X(u), Ch.y, Ch.X(u), Ch.y + Ch.h, color, 1.2, [4, 4]);
  if (label) tag(ctx, label, Ch.X(u) + 4, below ? Ch.y + Ch.h - 10 : Ch.y + 10, color, 11.5, "left", 700);
}
const greedyOf = (Q: number[][]) => Q.map((q) => M.argmax(q));

/* ------------------------------------------------------------------ */
/* 04a · One Q-learning update at a time                               */
/* ------------------------------------------------------------------ */

export function TdFig() {
  const T = rlFig.td;
  const log = useMemo(() => M.TD_LOG(), []);
  const [idx, setIdx] = useState(0);
  const stamp = useStamp();
  const Q = useMemo(() => { const q = M.zeros(); for (let i = 0; i < idx; i++) q[log[i].s][log[i].a] = log[i].after; return q; }, [idx, log]);
  const nextChange = () => { let j = idx + 1; while (j < log.length && Math.abs(log[j - 1].after - log[j - 1].before) < 1e-12) j++; setIdx(Math.min(j, log.length)); };
  const toEpisodeEnd = () => { let j = idx + 1; while (j < log.length && log[j].ep === log[j - 1].ep) j++; setIdx(Math.min(j, log.length)); };
  const { ref, props } = useRlFig((ctx, w, h, t, f) => {
    const wide = w >= 620, last = idx > 0 ? log[idx - 1] : null;
    const gs = wide ? Math.min(w * 0.44, h - 30) : w - 20;
    const G = gridIn(wide ? 16 : 10, wide ? 15 : 8, gs, gs);
    const prog = clamp(stamp(String(idx), t) / 0.35, 0, 1);
    drawFloor(ctx, G, { names: NAMES });
    qTriangles(ctx, G, Q, G.k >= 74, 1, last ? { s: last.s, a: last.a } : undefined);
    const at = last ? last.s2 : M.START;
    if (last) {
      const x0 = G.sx(last.s), y0 = G.sy(last.s), x1 = G.sx(last.s2), y1 = G.sy(last.s2);
      if (last.s2 !== last.s) arrowPx(ctx, x0, y0, x0 + (x1 - x0) * (0.25 + 0.55 * prog), y0 + (y1 - y0) * (0.25 + 0.55 * prog), rgba(C.env, 0.85), 2.4);
    }
    robot(ctx, G.sx(at), G.sy(at), G.k, last ? last.a : 1, last && M.isTerm(at) ? 0.6 : 1);
    if (!idx) { grip(ctx, G.sx(M.START), G.sy(M.START), C.agent, t, f.fresh && !f.reduce); }

    const px = wide ? G.x + G.size + 32 : 12, pw = wide ? w - px - 20 : w - 24;
    let y = wide ? 30 : G.y + G.size + 26;
    if (!last) {
      // what the four triangles of a cell mean
      const L = 120, lx = px + 50, ly = y + 30, m = L / 2;
      const corners = [[lx, ly], [lx + L, ly], [lx + L, ly + L], [lx, ly + L]];
      for (let a = 0; a < 4; a++) {
        const p1 = corners[a], p2 = corners[(a + 1) % 4];
        ctx.save(); ctx.beginPath(); ctx.moveTo(lx + m, ly + m); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.closePath();
        ctx.fillStyle = "rgba(15,23,42,0.03)"; ctx.fill(); ctx.strokeStyle = "rgba(15,23,42,0.25)"; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
        tag(ctx, DIRS[a], lx + m + M.DC[a] * m * 0.6, ly + m + M.DR[a] * m * 0.62, INK, 12, "center", 700);
      }
      tag(ctx, T.legendHead, lx + L + 16, ly + m, INK, 12.5, "left", 700);
      wrapTag(ctx, T.legend, px, ly + L + 28, pw, MUTED, 12.5, 18, 600);
      wrapTag(ctx, T.none, px, ly + L + 70, pw, C.agent, 12.5, 18, 700);
      return;
    }
    const stepIn = log.slice(0, idx).filter((x) => x.ep === last.ep).length;
    tag(ctx, `${T.ep} ${last.ep + 1} · ${T.st} ${stepIn}`, px, y, INK, wide ? 15 : 14, "left", 800);
    y += 28;
    tag(ctx, `${T.went}: ${DIRS[last.a]} (${last.explore ? T.explore : T.greedy})`, px, y, last.explore ? C.env : C.agent, 12.5, "left", 700);
    y += 22;
    const where = last.s2 === M.DOCK ? NAMES.dock : last.s2 === M.PIT ? NAMES.pit : last.s2 === last.s ? "제자리" : `(${M.rc(last.s2).join(", ")})`;
    tag(ctx, `${T.landed}: ${where} · ${T.reward} ${last.r > 0 ? "+1" : last.r < 0 ? "−1" : "0"}`, px, y, last.r > 0 ? C.good : last.r < 0 ? C.bad : INK, 12.5, "left", 700);
    y += 30;
    const tgt = M.isTerm(last.s2) ? `${T.target} = ${sg(last.r, 0)}` : `${T.target} = ${last.r} + 0.9 × ${fmt(last.next, 3)} = ${fmt(last.target, 3)}`;
    tag(ctx, tgt, px, y, C.good, wide ? 13.5 : 12.5, "left", 800);
    y += 18;
    if (!M.isTerm(last.s2)) { tag(ctx, `(${T.maxNext} ${fmt(last.next, 3)})`, px, y + 2, MUTED, 11.5, "left", 600); y += 18; }
    y += 34;
    // the move on a number line: before, target, after = before + α (target − before)
    const lx = px + 8, lw = pw - 16, lo = Math.min(-0.2, last.before, last.target) - 0.05, hi = Math.max(1.05, last.before, last.target) + 0.05;
    const X = (v: number) => lx + ((v - lo) / (hi - lo)) * lw;
    seg(ctx, lx, y, lx + lw, y, "rgba(15,23,42,0.3)", 1.2);
    [0, 0.5, 1].forEach((v) => { seg(ctx, X(v), y - 4, X(v), y + 4, "rgba(15,23,42,0.3)", 1); tag(ctx, fmt(v, 1), X(v), y + 15, MUTED, 11, "center", 600); });
    const changed = Math.abs(last.after - last.before) > 1e-12;
    seg(ctx, X(last.target), y - 12, X(last.target), y + 12, C.good, 2.4, undefined, "round");
    tag(ctx, T.target, X(last.target), y - 22, C.good, 11.5, "center", 700);
    dot(ctx, X(last.before), y, 5, "#9aa1ad");
    if (changed) {
      const xa = X(last.before) + (X(last.after) - X(last.before)) * prog;
      if (Math.abs(X(last.after) - X(last.before)) > 6) arrowPx(ctx, X(last.before), y + 30, xa, y + 30, C.agent, 2);
      dot(ctx, xa, y, 6, C.agent);
    }
    y += 52;
    tag(ctx, `${T.update}: ${fmt(last.before, 3)}`, px, y, INK, 13, "left", 700);
    if (changed) { const bx = px + 128; arrowPx(ctx, bx, y, bx + 22, y, C.agent, 1.8); tag(ctx, fmt(last.after, 3), bx + 30, y, C.agent, 14, "left", 800); tag(ctx, T.alpha, px, y + 22, MUTED, 11.5, "left", 600); }
    else wrapTag(ctx, T.zero, px, y + 22, pw, MUTED, 12, 17, 600);
    y += 46;
    if (M.isTerm(last.s2)) tag(ctx, T.end, px, y, MUTED, 12, "left", 600);
    if (idx >= log.length) tag(ctx, T.done, px, y + 20, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={700}>
      <div className="ad-ctl ad-seg">
        <button type="button" disabled={idx >= log.length} onClick={() => setIdx(Math.min(idx + 1, log.length))}>{T.step}</button>
        <button type="button" disabled={idx >= log.length} onClick={nextChange}>{T.nextChange}</button>
        <button type="button" disabled={idx >= log.length} onClick={toEpisodeEnd}>{T.episode}</button>
      </div>
      {idx > 0 ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => setIdx(0)}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04b · Q-learning runs with three ε                                   */
/* ------------------------------------------------------------------ */

const QN = M.Q_EPISODES / M.Q_EVERY;

export function QRunFig() {
  const T = rlFig.qrun;
  const [ei, setEi] = useState(0);
  const [e, setE] = useState(QN);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(newClock());
  const { ref: wrap, inView } = useInView<HTMLDivElement>(0.01);
  const { ref, props } = useRlFig((ctx, w, h, t) => {
    if (!inView) return;   // 30 runs of 1000 episodes: computed when the figure first comes into view
    const runs = M.Q_RUNS()[ei], show = runs[M.Q_SHOW_SEED - 1];
    const { s: sp, ended } = tick(clock.current, t, 22, QN, e);
    if (ended) { setPlaying(false); setE(QN); }
    else if (clock.current.on && Math.floor(sp) !== e) setE(Math.floor(sp));
    const i = clock.current.on ? Math.floor(sp) : e;
    const wide = w >= 620, Q = show.snaps[i];
    const gs = wide ? Math.min(w * 0.4, h - 30) : w - 20;
    const G = gridIn(wide ? 16 : 10, wide ? 15 : 8, gs, gs);
    drawFloor(ctx, G, { names: NAMES });
    qTriangles(ctx, G, Q, G.k >= 74);
    const path = M.plannedRoute(greedyOf(Q));
    route(ctx, G, path, C.agent, Math.max(3, G.k * 0.055));
    robot(ctx, G.sx(M.START), G.sy(M.START), G.k, M.argmax(Q[M.START]));

    const cx = wide ? G.x + G.size + 64 : 46, cw = wide ? w - cx - 24 : w - cx - 14;
    const cy = wide ? 64 : G.y + G.size + 60, ch = wide ? h - cy - 76 : h - cy - 78;
    tag(ctx, T.curve, cx - 40, cy - 34, INK, 12.5, "left", 700);
    const Ch = chart(ctx, cx, cy, cw, ch, [0, M.Q_EPISODES], [-0.1, 0.4], { yTicks: [0, 0.2, 0.4], xTicks: [0, 500, 1000], xLabel: T.episode });
    const xs = show.curve.map((_, j) => j * M.Q_EVERY);
    runs.forEach((r, s) => { if (s !== M.Q_SHOW_SEED - 1) plot(ctx, Ch, xs, r.curve, "rgba(107,114,128,0.28)", 1.2); });
    seg(ctx, Ch.x, Ch.Y(0.362), Ch.x + Ch.w, Ch.Y(0.362), rgba(C.good, 0.7), 1.2, [5, 4]);
    tag(ctx, T.vstar, Ch.x + Ch.w - 4, Ch.Y(0.362) - 10, C.good, 11.5, "right", 700);
    ctx.save(); ctx.globalAlpha = 0.25; plot(ctx, Ch, xs, show.curve, C.agent, 1.6); ctx.restore();
    plot(ctx, Ch, xs, show.curve, C.agent, 2.6, undefined, i);
    dot(ctx, Ch.X(i * M.Q_EVERY), Ch.Y(show.curve[i]), 5, C.agent);
    tag(ctx, T.seeds, Ch.x + 6, Ch.y + Ch.h - 10, MUTED, 11.5, "left", 600);
    const found = runs.filter((r) => r.curve[QN] >= M.Q_FOUND).length;
    const ry = cy + ch + 42;
    tag(ctx, `ε = ${M.Q_EPS[ei]} · ${T.thisSeed} ${T.episode} ${i * M.Q_EVERY}: ${T.value} ${fmt(show.curve[i], 3)}`, cx - 40, ry, C.agent, wide ? 12.5 : 11.5, "left", 700);
    tag(ctx, T.found(found), cx - 40, ry + 20, found === 10 ? C.good : found === 0 ? C.bad : INK, wide ? 12.5 : 11.5, "left", 800);
  });
  const play = () => {
    const c = clock.current;
    if (playing) { c.want = false; setPlaying(false); return; }
    c.from = e >= QN ? 0 : e; c.want = true; c.on = false;
    if (e >= QN) setE(0);
    setPlaying(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={720} wrapRef={wrap}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.eps}>
        <span>{T.eps}</span>
        {M.Q_EPS.map((v, i) => <button key={v} type="button" className={ei === i ? "on" : ""} onClick={() => setEi(i)}>{v}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" className={playing ? "on" : ""} onClick={play}>{playing ? T.pause : T.play}</button></div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.episode} <b>{e * M.Q_EVERY}</b></span>
        <input type="range" min={0} max={QN} step={1} value={e} onChange={(ev) => { clock.current.want = false; setPlaying(false); setE(Number(ev.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05a · A REINFORCE run: the policy as arrows, the value as a curve    */
/* ------------------------------------------------------------------ */

const PN = M.PG_EPISODES / M.PG_EVERY;

export function PgRunFig() {
  const T = rlFig.pgrun;
  const [e, setE] = useState(PN);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(newClock());
  const { ref, props } = useRlFig((ctx, w, h, t) => {
    const run = M.PG_SHOW();
    const { s: sp, ended } = tick(clock.current, t, 16, PN, e);
    if (ended) { setPlaying(false); setE(PN); }
    else if (clock.current.on && Math.floor(sp) !== e) setE(Math.floor(sp));
    const i = clock.current.on ? Math.floor(sp) : e;
    const wide = w >= 620, pi = M.polOf(run.snaps[i]);
    const gs = wide ? Math.min(w * 0.4, h - 30) : w - 20;
    const G = gridIn(wide ? 16 : 10, wide ? 15 : 8, gs, gs);
    drawFloor(ctx, G, { names: NAMES });
    policyArrows(ctx, G, pi);
    robot(ctx, G.sx(M.START), G.sy(M.START), G.k, M.argmax(pi[M.START]), 0.35);

    const cx = wide ? G.x + G.size + 64 : 46, cw = wide ? w - cx - 24 : w - cx - 14;
    const cy = wide ? 64 : G.y + G.size + 60, ch = wide ? h - cy - 120 : h - cy - 128;
    tag(ctx, T.curve, cx - 40, cy - 34, INK, 12.5, "left", 700);
    const Ch = chart(ctx, cx, cy, cw, ch, [0, M.PG_EPISODES], [-0.1, 0.4], { yTicks: [0, 0.2, 0.4], xTicks: [0, 350, 1000], xLabel: T.episode });
    const xs = run.curve.map((_, j) => j * M.PG_EVERY);
    seg(ctx, Ch.x, Ch.Y(0.362), Ch.x + Ch.w, Ch.Y(0.362), rgba(C.good, 0.7), 1.2, [5, 4]);
    tag(ctx, T.vstar, Ch.x + Ch.w - 4, Ch.Y(0.362) - 10, C.good, 11.5, "right", 700);
    vline(ctx, Ch, M.PG_SNAP_EP, rgba(C.base, 0.6), T.pause350, true);
    ctx.save(); ctx.globalAlpha = 0.22; plot(ctx, Ch, xs, run.curve, C.agent, 1.6); ctx.restore();
    plot(ctx, Ch, xs, run.curve, C.agent, 2.6, undefined, i);
    run.curve.forEach((v, j) => { if (j > 0 && j <= i && run.curve[j - 1] - v > 0.05) { const x = Ch.X(xs[j]); seg(ctx, x, Ch.Y(v) + 6, x, Ch.Y(v) + 16, C.bad, 2.2, undefined, "round"); } });
    dot(ctx, Ch.X(xs[i]), Ch.Y(run.curve[i]), 5, C.agent);
    const ry = cy + ch + 44;
    tag(ctx, `${T.episode} ${xs[i]} · J ${fmt(run.curve[i], 3)}`, cx - 40, ry, C.agent, wide ? 13 : 12, "left", 800);
    // the start cell's four probabilities
    tag(ctx, `${T.pS}: ${pi[M.START].map((p, a) => `${DIRS[a]} ${pct(p)}`).join(" · ")}`, cx - 40, ry + 22, INK, wide ? 12 : 11.5, "left", 600);
    seg(ctx, cx - 40, ry + 39, cx - 40, ry + 49, C.bad, 2.2, undefined, "round");
    tag(ctx, T.dips, cx - 32, ry + 44, MUTED, 11.5, "left", 600);
  });
  const play = () => {
    const c = clock.current;
    if (playing) { c.want = false; setPlaying(false); return; }
    c.from = e >= PN ? 0 : e; c.want = true; c.on = false;
    if (e >= PN) setE(0);
    setPlaying(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={740}>
      <div className="ad-ctl ad-seg"><button type="button" className={playing ? "on" : ""} onClick={play}>{playing ? T.pause : T.play}</button></div>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.episode} <b>{e * M.PG_EVERY}</b></span>
        <input type="range" min={0} max={PN} step={1} value={e} onChange={(ev) => { clock.current.want = false; setPlaying(false); setE(Number(ev.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · 06a · The votes of single episodes, with and without baseline */
/* ------------------------------------------------------------------ */

const VX: [number, number] = [-0.7, 0.6];
const BINW = 0.02;

/** Stack the votes into columns; returns each vote's column centre and height index. */
function stackVotes(xs: number[]) {
  const nb = Math.round((VX[1] - VX[0]) / BINW), counts = new Array(nb).fill(0);
  const pos = xs.map((x) => {
    const b = clamp(Math.floor((clamp(x, VX[0], VX[1] - 1e-9) - VX[0]) / BINW), 0, nb - 1);
    return { b, k: counts[b]++ };
  });
  return { pos, max: Math.max(1, ...counts) };
}

function startCell(ctx: Ctx, G: GL, pi: number[]) {
  const x = G.sx(M.START), y = G.sy(M.START);
  [0, 3, 2].forEach((a) => {
    const p = pi[a], L = G.k * (0.25 + 0.55 * p);
    arrowPx(ctx, x, y, x + M.DC[a] * L, y + M.DR[a] * L, rgba(C.agent, 0.3 + 0.7 * p), 1.4 + 4 * p, 8 + 6 * p);
    if (p > 0.05) tag(ctx, `${DIRS[a]} ${pct(p)}`, x + M.DC[a] * (L + 8) + (a === 0 ? 8 : 0), y + M.DR[a] * (L + 12) + (a === 3 ? -14 : 0), C.agent, 12, a === 3 ? "right" : "left", 800);
  });
}

export function VotesFig({ withBase = false }: { withBase?: boolean }) {
  const T = rlFig.votes;
  const [n, setN] = useState(withBase ? 400 : 0);
  const [base, setBase] = useState(false);
  const addedFrom = useRef(0);
  const stampBase = useStamp(), stampDrop = useStamp();
  const add = (k: number) => { addedFrom.current = n; setN(Math.min(n + k, M.CLOUD_N)); };
  const { ref, props } = useRlFig((ctx, w, h, t, f) => {
    const cloud = M.CLOUD().slice(0, n), snap = M.SNAP(), tg = M.TRUE_GRAD()[0];
    const wide = w >= 620;
    // left: the start cell at episode 350
    const zs = wide ? 200 : Math.min(w - 120, 200);
    const G = gridIn(wide ? 84 : 84, wide ? 40 : 26, zs, zs);
    tag(ctx, T.sPanel, wide ? 16 : 12, wide ? 18 : 12, MUTED, 12, "left", 700);
    drawFloor(ctx, G, { names: NAMES, skipStart: true });
    startCell(ctx, G, snap.pi[M.START]);
    tag(ctx, `${DIRS[3]}: ${T.wall}`, G.x - 70, G.y + G.size + 16, MUTED, 11.5, "left", 600);
    robot(ctx, G.sx(M.START), G.sy(M.START), G.k, 0, 0.9);

    // right: the votes on the "up" logit
    const cx = wide ? G.x + G.size + 46 : 18, cw = wide ? w - cx - 24 : w - 36;
    const top = wide ? 58 : G.y + G.size + 56, ch = wide ? h - top - 96 : h - top - 120;
    const X = (v: number) => cx + ((v - VX[0]) / (VX[1] - VX[0])) * cw;
    const base0 = top + ch;
    const pBase = withBase ? clamp(stampBase(base ? "on" : "off", t) / 0.7, 0, 1) : 1;
    const e = pBase * pBase * (3 - 2 * pBase);
    const xsA = cloud.map((p) => M.vote(p, false)), xsB = cloud.map((p) => M.vote(p, true));
    const from = base ? xsA : xsB, to = base ? xsB : xsA;
    const sA = stackVotes(from), sB = stackVotes(to), maxStack = Math.max(sA.max, sB.max);
    const dy = Math.min(7, (ch - 6) / maxStack), r = Math.max(1, Math.min(3, dy / 2 - 0.2));
    // background
    ctx.fillStyle = "rgba(15,23,42,0.025)"; ctx.fillRect(cx, top, cw, ch);
    seg(ctx, cx, base0, cx + cw, base0, "rgba(15,23,42,0.35)", 1.2);
    seg(ctx, X(0), top, X(0), base0 + 6, "rgba(15,23,42,0.35)", 1.2);
    [-0.6, -0.3, 0, 0.3, 0.6].forEach((v) => tag(ctx, fmt(v, 1), X(v), base0 + 15, MUTED, 11, "center", 600));
    tag(ctx, T.axis, cx + cw, base0 + 34, MUTED, 11.5, "right", 600);
    tag(ctx, T.up, X(0) + 8, top + 12, C.agent, 12, "left", 800);
    tag(ctx, T.down, X(0) - 8, top + 12, C.base, 12, "right", 800);
    const drop = clamp(stampDrop(`n${n}`, t) / 0.45, 0, 1);
    for (let i = 0; i < cloud.length; i++) {
      const pa = sA.pos[i], pb = sB.pos[i];
      const xa = X(VX[0] + (pa.b + 0.5) * BINW), xb = X(VX[0] + (pb.b + 0.5) * BINW);
      const ya = base0 - 3 - pa.k * dy - r, yb = base0 - 3 - pb.k * dy - r;
      const x = xa + (xb - xa) * e;
      let y = ya + (yb - ya) * e;
      if (i >= addedFrom.current && drop < 1) y = top + (y - top) * drop;
      const v = to[i] * e + from[i] * (1 - e);
      const col = v > 0 ? C.agent : C.base;
      if (dy >= 2.2) dot(ctx, x, y, r, rgba(col, 0.85)); else { ctx.fillStyle = rgba(col, 0.8); ctx.fillRect(x - (cw / ((VX[1] - VX[0]) / BINW)) / 2 + 0.5, y - dy / 2, cw / ((VX[1] - VX[0]) / BINW) - 1, Math.max(0.6, dy)); }
    }
    // the truth and the running mean
    seg(ctx, X(tg), top, X(tg), base0, C.good, 2);
    tag(ctx, T.truth, X(tg) + 5, top + 32, C.good, 11.5, "left", 800);
    if (cloud.length) {
      const st = M.cloudStats(cloud, base);
      const mx = X(clamp(st.mean, VX[0], VX[1]));
      ctx.save(); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(mx, base0 + 2); ctx.lineTo(mx - 7, base0 + 13); ctx.lineTo(mx + 7, base0 + 13); ctx.closePath(); ctx.fill(); ctx.restore();
      const ry = base0 + (wide ? 56 : 54);
      const up = cloud.filter((_, i) => to[i] > 0).length;
      tag(ctx, `${T.count} ${cloud.length} · ${T.up} ${up} · ${T.down} ${cloud.length - up}`, cx, ry, INK, wide ? 13 : 12, "left", 700);
      tag(ctx, `${T.agree} ${(st.agree * 100).toFixed(1)}% · ${T.mean} ${fmt(st.mean, 4)}`, cx, ry + 22, st.agree > 0.65 ? C.good : C.bad, wide ? 13 : 12, "left", 800);
    } else if (f.fresh || !cloud.length) {
      tag(ctx, T.hint, cx + cw / 2, top + ch / 2, MUTED, 13, "center", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={700}>
      <div className="ad-ctl ad-seg">
        <button type="button" disabled={n >= M.CLOUD_N} onClick={() => add(1)}>{T.one}</button>
        <button type="button" disabled={n >= M.CLOUD_N} onClick={() => add(50)}>{T.many}</button>
        <button type="button" disabled={n >= M.CLOUD_N} onClick={() => add(M.CLOUD_N)}>{T.all}</button>
        {n > 0 ? <button type="button" onClick={() => { addedFrom.current = 0; setN(0); }}>{T.reset}</button> : null}
      </div>
      {withBase ? (
        <div className="ad-ctl ad-seg" role="group" aria-label={T.base}>
          <span>{T.base}</span>
          {T.baseOpts.map((o, i) => <button key={o} type="button" className={base === (i === 1) ? "on" : ""} onClick={() => setBase(i === 1)}>{o}</button>)}
        </div>
      ) : null}
    </Figure>
  );
}
