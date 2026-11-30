"use client";

/** Probability 04-05 as an essay: Bayes as areas that get rescaled (the cat, then a factory you can tune),
 *  the mean as the balance point of the brightness histogram, and sample means you can draw again and again. */

import { useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { INK, MUTED, clamp, disc, ease, fmt, grip, lerp, rgba, seg, tag } from "./fig-kit";
import { Figure } from "./fig-frame";
import { gray, type Ctx } from "./kit";
import { probFig } from "./prob-essay-copy";
import {
  ALL_X, CELLS, ESS_N, FACTORY_DEFAULT, MEAN_ALL, RATE_STEPS, RECALL_STEPS, SAMPLES_E, SD_ALL, TRACK_INDEX, TRACK_X,
  catSquare, factory, sdMeasuredE, sdTheory, type Part,
} from "./prob-math";
import { AMBER, BLUE, RED, axisX, catCells, pc1, swatch, tick, toward, useProbFig } from "./prob-figkit";
import { PART_COLOR } from "./prob-draw";

const F = probFig;
const SLATE = "#7a828f";
const EAR_COL = "#c2566a";

/* ------------------------------------------------------------------ */
/* 04 · Bayes as a square: prior across, likelihood up, then rescale     */
/* ------------------------------------------------------------------ */

type Sq = { prior: number; likA: number; likB: number };
type Box = { x: number; y: number; w: number; h: number };
type Look = { col: string; a: string; na: string; s: string; given: string; notGiven: string; post: string; postNot: string };

function rect(ctx: Ctx, r: number[], fill: string) { ctx.fillStyle = fill; ctx.fillRect(r[0], r[1], Math.max(0, r[2]), Math.max(0, r[3])); }
const mix = (a: number[], b: number[], e: number) => a.map((v, i) => lerp(v, b[i], e));

/** The square: width split by the prior, each column split by its likelihood, signal at the bottom.
 *  At p = 1 the no-signal parts are gone and the two signal parts are stretched to fill the whole. */
function bayesSquare(ctx: Ctx, R: Box, s: Sq, p: number, L: Look, wide: boolean) {
  const e = ease(p), wA = R.w * s.prior, wB = R.w - wA;
  const sigA = s.prior * s.likA, sigB = (1 - s.prior) * s.likB, post = sigA + sigB > 0 ? sigA / (sigA + sigB) : 0;
  const aS0 = [R.x, R.y + R.h * (1 - s.likA), wA, R.h * s.likA], aS1 = [R.x, R.y, R.w * post, R.h];
  const bS0 = [R.x + wA, R.y + R.h * (1 - s.likB), wB, R.h * s.likB], bS1 = [R.x + R.w * post, R.y, R.w * (1 - post), R.h];
  ctx.save();
  ctx.globalAlpha = 1 - e;
  rect(ctx, [R.x, R.y, wA, R.h * (1 - s.likA)], rgba(L.col, 0.2));
  rect(ctx, [R.x + wA, R.y, wB, R.h * (1 - s.likB)], rgba(SLATE, 0.12));
  ctx.restore();
  const aS = mix(aS0, aS1, e), bS = mix(bS0, bS1, e);
  rect(ctx, aS, L.col);
  rect(ctx, bS, rgba(SLATE, 0.62));
  ctx.strokeStyle = BLUE; ctx.lineWidth = 2;
  [aS, bS].forEach((r) => { if (r[2] > 1 && r[3] > 1) ctx.strokeRect(r[0] + 1, r[1] + 1, r[2] - 2, r[3] - 2); });
  ctx.strokeStyle = "rgba(15,23,42,0.3)"; ctx.lineWidth = 1;
  ctx.strokeRect(R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1);
  // before: column names under the square, likelihoods at its sides
  const a0 = clamp(1 - 2 * p, 0, 1), a1 = clamp(2 * p - 1, 0, 1);
  if (a0 > 0) {
    ctx.save(); ctx.globalAlpha = a0;
    const by = R.y + R.h + 16;
    seg(ctx, R.x + wA / 2, R.y + R.h, R.x + wA / 2, by - 6, L.col, 1.4);
    tag(ctx, `${L.a} ${pc1(s.prior)}`, R.x, by + 2, L.col, 12.5, "left", 800);
    tag(ctx, `${L.na} ${pc1(1 - s.prior)}`, R.x + wA + wB / 2 + (wide ? 0 : 20), by + 2, SLATE, 12.5, "center", 700);
    const ya = R.y + R.h * (1 - s.likA), yb = R.y + R.h * (1 - s.likB);
    seg(ctx, R.x - 8, ya, R.x, ya, L.col, 1.6);
    tag(ctx, pc1(s.likA), R.x - 12, ya, L.col, 13, "right", 800);
    if (wide) tag(ctx, L.given, R.x - 12, ya + 17, L.col, 11.5, "right", 600);
    seg(ctx, R.x + R.w, yb, R.x + R.w + 8, yb, SLATE, 1.6);
    tag(ctx, pc1(s.likB), R.x + R.w + 12, yb, SLATE, 13, "left", 800);
    if (wide) tag(ctx, L.notGiven, R.x + R.w + 12, yb + 17, SLATE, 11.5, "left", 600);
    ctx.restore();
  }
  // after: the posterior across the top
  if (a1 > 0) {
    ctx.save(); ctx.globalAlpha = a1;
    tag(ctx, `${L.post} ${pc1(post)}`, R.x, R.y - 14, L.col, 14, "left", 800);
    tag(ctx, `${L.postNot} ${pc1(1 - post)}`, R.x + R.w, R.y + R.h + 16, SLATE, 12.5, "right", 700);
    ctx.restore();
  }
  return { post, wA, wB };
}

/** Readout lines: two counts with swatches, then the posterior as a fraction. */
function bayesRead(ctx: Ctx, x: number, y: number, rows: [string, string, string][], head: string, frac: string, value: string, col: string, wide: boolean) {
  const lh = wide ? 26 : 22;
  rows.forEach(([c, a, b], i) => {
    swatch(ctx, x, y + i * lh, 12, c);
    tag(ctx, a, x + 18, y + i * lh, INK, wide ? 13 : 12.5, "left", 600);
    tag(ctx, b, x + (wide ? 210 : 190), y + i * lh, INK, wide ? 13 : 12.5, "right", 800);
  });
  const fy = y + rows.length * lh + (wide ? 22 : 14);
  tag(ctx, head, x, fy, MUTED, 12.5, "left", 600);
  tag(ctx, frac, x, fy + (wide ? 26 : 22), INK, wide ? 15 : 13.5, "left", 700);
  tag(ctx, value, x, fy + (wide ? 58 : 48), col, wide ? 26 : 22, "left", 800);
}

function boxFor(w: number, h: number): { R: Box; rx: number; ry: number } {
  const wide = w >= 620;
  if (wide) { const R = { x: 112, y: 38, w: Math.min(470, w * 0.62 - 112), h: h - 104 }; return { R, rx: R.x + R.w + 96, ry: 54 }; }
  const R = { x: 52, y: 34, w: w - 52 - 52, h: 200 };
  return { R, rx: 16, ry: R.y + R.h + 52 };
}

export function BayesCatFig() {
  const T = F.bayes;
  const [part, setPart] = useState<Part>("ear");
  const [flip, setFlip] = useState(false);
  const st = useRef({ p: 0, last: 0 });
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t);
    S0.p = f.reduce ? (flip ? 1 : 0) : toward(S0.p, flip ? 1 : 0, dt, 3);
    const wide = w >= 620, sq = catSquare(part), L = T.cat[part === "ear" ? "ear" : "eye"], col = part === "eye" ? PART_COLOR.eye : EAR_COL;
    const { R, rx, ry } = boxFor(w, h);
    bayesSquare(ctx, R, sq, S0.p, { ...L, col }, wide);
    bayesRead(ctx, rx, ry, [
      [col, L.rowA, `${sq.aSig}${T.cells}`],
      [rgba(SLATE, 0.62), L.rowB, `${sq.bSig}${T.cells}`],
    ], L.post, `= ${sq.aSig} ÷ (${sq.aSig} + ${sq.bSig})`, pc1(sq.aSig / (sq.aSig + sq.bSig)), col, wide);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={420}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.find}>
        <span>{T.find}</span>
        {(["ear", "eye"] as Part[]).map((p) => <button key={p} type="button" className={part === p ? "on" : ""} onClick={() => setPart(p)}>{F.parts[p === "ear" ? 4 : 5]}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.view}>
        <button type="button" className={!flip ? "on" : ""} onClick={() => setFlip(false)}>{T.whole}</button>
        <button type="button" className={flip ? "on" : ""} onClick={() => setFlip(true)}>{T.onlyDark}</button>
      </div>
    </Figure>
  );
}

const FA_MAX = 0.3;

export function FactoryFig() {
  const T = F.bayes;
  const L = T.fac;
  const [ri, setRi] = useState(RATE_STEPS.indexOf(FACTORY_DEFAULT.rate));
  const [ci, setCi] = useState(RECALL_STEPS.indexOf(FACTORY_DEFAULT.recall));
  const [flip, setFlip] = useState(false);
  const fa = useRef(FACTORY_DEFAULT.fa);
  const st = useRef({ p: 0, last: 0 });
  const rate = RATE_STEPS[ri], recall = RECALL_STEPS[ci];
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t);
    S0.p = f.reduce ? (flip ? 1 : 0) : toward(S0.p, flip ? 1 : 0, dt, 3);
    const wide = w >= 620, FA = fa.current, tr = factory(rate, recall, FA);
    const { R, rx, ry } = boxFor(w, h);
    const { wA, wB } = bayesSquare(ctx, R, { prior: rate, likA: recall, likB: FA }, S0.p, { ...L, col: RED }, wide);
    if (S0.p < 0.05) {
      const hx = R.x + wA + wB / 2, hy = R.y + R.h * (1 - FA);
      grip(ctx, hx, hy, BLUE, t, f.fresh && !f.reduce);
      if (f.fresh) tag(ctx, T.hint, hx, hy - 26, BLUE, 12, "center", 700);
      f.add({ id: "fa", x: hx, y: hy, r: 24, move: (_px, py) => { fa.current = clamp(Math.round(((R.y + R.h - py) / R.h) * 200) / 200, 0, FA_MAX); } });
    }
    const n = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v).toLocaleString("en-US") : v.toLocaleString("en-US", { maximumFractionDigits: 1 }));
    bayesRead(ctx, rx, ry, [
      [RED, L.rowA, `${n(tr.aSig)}${T.items}`],
      [rgba(SLATE, 0.62), L.rowB, `${n(tr.bSig)}${T.items}`],
    ], L.post, `= ${n(tr.aSig)} ÷ (${n(tr.aSig)} + ${n(tr.bSig)})`, pc1(tr.pAGivenSig), RED, wide);
    const ny = wide ? h - 82 : h - 62;
    [[T.recall, recall], [T.fpr, FA], [T.precision, tr.pAGivenSig]].forEach(([a, v], i) => {
      tag(ctx, `${a}`, wide ? rx : 16, ny + i * 20, MUTED, 12, "left", 600);
      tag(ctx, pc1(v as number), (wide ? rx : 16) + 170, ny + i * 20, i === 2 ? RED : INK, 12, "left", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={500}>
      <label className="ad-ctl" style={{ flex: "1 1 180px" }}>
        <span>{T.rate} <b>{pc1(rate)}</b></span>
        <input type="range" min={0} max={RATE_STEPS.length - 1} step={1} value={ri} onChange={(e) => setRi(Number(e.target.value))} />
      </label>
      <label className="ad-ctl" style={{ flex: "1 1 180px" }}>
        <span>{T.recallCtl} <b>{pc1(recall)}</b></span>
        <input type="range" min={0} max={RECALL_STEPS.length - 1} step={1} value={ci} onChange={(e) => setCi(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.view}>
        <button type="button" className={!flip ? "on" : ""} onClick={() => setFlip(false)}>{T.whole}</button>
        <button type="button" className={flip ? "on" : ""} onClick={() => setFlip(true)}>{T.onlyAlarm}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · the mean as a balance point                                      */
/* ------------------------------------------------------------------ */

const B_LO = 0.1, B_HI = 1.0;
/** Cells per bin, sorted dark to bright inside the bin; indices into CELLS. */
function binCells(step: number) {
  const n = Math.round((B_HI - B_LO) / step), out: number[][] = Array.from({ length: n }, () => []);
  CELLS.forEach((k, i) => { const b = Math.floor((k.x - B_LO) / step + 1e-9); if (b >= 0 && b < n) out[b].push(i); });
  out.forEach((l) => l.sort((a, b) => CELLS[a].x - CELLS[b].x));
  return out;
}
const BINS_W = binCells(0.025), BINS_N = binCells(0.05);

export function BalanceFig() {
  const T = F.balance;
  const st = useRef({ f: 0.5, th: 0, last: 0 });
  const [moved, setMoved] = useState(false);
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t), wide = w >= 620;
    const x0 = wide ? 44 : 18, x1 = w - (wide ? 44 : 18), X = (v: number) => x0 + ((v - B_LO) / (B_HI - B_LO)) * (x1 - x0), U = (px: number) => B_LO + ((px - x0) / (x1 - x0)) * (B_HI - B_LO);
    const pull = MEAN_ALL - S0.f, level = Math.abs(pull) < 1e-9;
    S0.th = f.reduce ? clamp(pull * 0.3, -0.05, 0.05) : toward(S0.th, clamp(pull * 0.3, -0.05, 0.05), dt, 3);
    const beamY = h - (wide ? 84 : 86), px = X(S0.f), step = wide ? 0.025 : 0.05, bins = wide ? BINS_W : BINS_N;
    const q = wide ? 4.6 : 4.2, binPx = X(B_LO + step) - X(B_LO), per = Math.max(1, Math.floor((binPx - 1) / q));
    // the band of one standard deviation, once level
    if (level) {
      const b0 = X(MEAN_ALL - SD_ALL), b1 = Math.min(x1, X(MEAN_ALL + SD_ALL));
      ctx.fillStyle = rgba(BLUE, 0.1); ctx.fillRect(b0, 60, b1 - b0, beamY - 60);
      tag(ctx, `${T.band} (σ = ${fmt(SD_ALL, 3)})`, X(MEAN_ALL - SD_ALL) + 6, 72, BLUE, 12, "left", 700);
    }
    ctx.save();
    ctx.translate(px, beamY);
    ctx.rotate(S0.th);
    ctx.fillStyle = "#3b4150"; ctx.fillRect(X(B_LO) - px - 6, -3, X(B_HI) - X(B_LO) + 12, 6);
    for (let v = B_LO; v <= B_HI + 1e-9; v += 0.1) {
      const vx = X(v) - px;
      seg(ctx, vx, 3, vx, 8, "rgba(15,23,42,0.45)", 1);
      if (Math.abs(vx) > 17) tag(ctx, v.toFixed(1), vx, 19, MUTED, 11.5, "center", 500);
    }
    const tvx = X(TRACK_X) - px;
    tag(ctx, `${F.track} ${fmt(TRACK_X, 2)}`, tvx, 36, AMBER, 11.5, "center", 700);
    bins.forEach((list, b) => {
      const bx = X(B_LO + b * step) - px + 1;
      list.forEach((ci, j) => {
        const cx = bx + (j % per) * q, cy = -4 - (Math.floor(j / per) + 1) * q;
        ctx.fillStyle = ci === TRACK_INDEX ? AMBER : gray(CELLS[ci].x);
        ctx.fillRect(cx, cy, q - 0.6, q - 0.6);
      });
    });
    ctx.restore();
    // the fulcrum and the ground
    const gy = beamY + 46;
    ctx.fillStyle = level ? AMBER : "#3b4150";
    ctx.beginPath(); ctx.moveTo(px, beamY + 4); ctx.lineTo(px - 16, gy); ctx.lineTo(px + 16, gy); ctx.closePath(); ctx.fill();
    seg(ctx, px - 40, gy + 0.5, px + 40, gy + 0.5, "rgba(15,23,42,0.35)", 2);
    grip(ctx, px, beamY + 30, AMBER, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, px + 24, beamY + 30, AMBER, 12, "left", 700);
    f.add({ id: "f", x: px, y: beamY + 30, r: 26, move: (mx) => {
      let v = clamp(Math.round(U(mx) * 1000) / 1000, 0.2, 0.98);
      if (Math.abs(v - MEAN_ALL) < 0.007) v = MEAN_ALL;
      S0.f = v; if (!moved) setMoved(true);
    } });
    // readouts
    tag(ctx, `${T.pivot} ${fmt(S0.f, 3)}`, x0, 22, INK, wide ? 15 : 13.5, "left", 800);
    const pullTxt = `${T.pull} ${pull >= 0 ? "+" : "−"}${fmt(Math.abs(pull), 3)}`;
    tag(ctx, level ? T.level : pull > 0 ? T.right : T.left, x1, 22, level ? AMBER : MUTED, wide ? 15 : 13, "right", 800);
    tag(ctx, pullTxt, wide ? x0 + 170 : x0, wide ? 22 : 42, MUTED, 12.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={320} hm={330}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { st.current.f = 0.5; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · draw n cells, average, repeat                                    */
/* ------------------------------------------------------------------ */

const REP = 200, S_LO = 0.3, S_HI = 1.0;

export function SampleFig() {
  const T = F.sample;
  const [n, setN] = useState(ESS_N[0]);
  const [run, setRun] = useState<boolean | null>(null);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.4);
  const running = run ?? inView;
  const st = useRef({ k: 0, n: ESS_N[0], last: 0 });
  const { ref, props } = useProbFig((ctx, w, h, t, f) => {
    const S0 = st.current, dt = tick(S0, t), wide = w >= 620;
    if (S0.n !== n) { S0.n = n; S0.k = 0; }
    if (running && S0.k < REP) S0.k = f.reduce ? REP : Math.min(REP, S0.k + dt * Math.min(45, 1.4 + S0.k * 0.45));
    if (running && S0.k >= REP && run !== false) setRun(false);
    const K = Math.floor(S0.k), data = SAMPLES_E[n], picks = K > 0 ? data.picks[K - 1] : [];
    const picked = new Set(picks);
    // the cat with this round's cells
    const S = wide ? Math.min(h - 70, 210) : 118, gx = 16, gy = wide ? 44 : 12;
    catCells(ctx, null, gx, gy, S, { tint: false, alpha: (i) => (picked.has(i) ? 1 : 0.5), edge: (i) => (picked.has(i) ? AMBER : null), fill: (i) => (picked.has(i) ? rgba(AMBER, 0.35) : null) });
    if (wide) tag(ctx, T.round, gx, gy - 16, MUTED, 12, "left", 600);
    // the pile of means
    const x0 = wide ? gx + S + 44 : 16, x1 = w - 16, base = h - (wide ? 52 : 46);
    const X = (v: number) => x0 + ((v - S_LO) / (S_HI - S_LO)) * (x1 - x0);
    const sdT = sdTheory(n);
    ctx.fillStyle = rgba(BLUE, 0.1); ctx.fillRect(X(MEAN_ALL - sdT), wide ? 40 : 150, X(MEAN_ALL + sdT) - X(MEAN_ALL - sdT), base - (wide ? 40 : 150));
    seg(ctx, X(MEAN_ALL), wide ? 34 : 146, X(MEAN_ALL), base, "rgba(31,36,48,0.5)", 1.4, [4, 4]);
    tag(ctx, `${T.mean} ${fmt(MEAN_ALL, 3)}`, X(MEAN_ALL) - 6, wide ? 52 : 154, INK, 12, "right", 700);
    ALL_X.forEach((x) => { if (x >= S_LO) seg(ctx, X(x), base - 5, X(x), base, "rgba(31,36,48,0.18)", 1); });
    axisX(ctx, x0, x1, base, S_LO, S_HI, 0.1, 1);
    const r = wide ? 3.2 : 2.3, bw = (2 * r + 0.8) / (X(1) - X(0)), stack = new Map<number, number>();
    for (let i = 0; i < K; i++) {
      const m = data.means[i], b = Math.round(m / bw), hgt = stack.get(b) ?? 0;
      stack.set(b, hgt + 1);
      disc(ctx, X(b * bw), base - 8 - hgt * (2 * r + 0.6) - r, r, i === K - 1 ? AMBER : rgba(BLUE, 0.75));
    }
    // readouts
    const rx = wide ? x0 : gx + S + 16, ry = wide ? 22 : 24;
    tag(ctx, `n = ${n}`, rx, ry, INK, wide ? 18 : 16, "left", 800);
    tag(ctx, `${T.reps} ${K}/${REP}`, rx + (wide ? 84 : 0), wide ? ry : ry + 24, MUTED, 12.5, "left", 600);
    tag(ctx, `${T.measured} ${K > 1 ? fmt(sdMeasuredE(n, K), 3) : "−"}`, wide ? rx + 210 : rx, wide ? ry : ry + 48, BLUE, wide ? 14 : 13, "left", 800);
    tag(ctx, `σ/√n = ${fmt(sdT, 3)}`, wide ? rx + 340 : rx, wide ? ry : ry + 70, MUTED, wide ? 13 : 12.5, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={380} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.nCtl}>
        <span>{T.nCtl}</span>
        {ESS_N.map((v) => <button key={v} type="button" className={n === v ? "on" : ""} onClick={() => { setN(v); setRun(true); }}>{v}</button>)}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" className={running ? "on" : ""} onClick={() => { if (st.current.k >= REP) st.current.k = 0; setRun(!running); }}>{running ? T.pause : T.play}</button>
      </div>
    </Figure>
  );
}

