"use client";

/** Transformer 02 as an essay: five full-width figures, each isolating one step of attention, all draggable. */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { palette, useCanvas, useInView } from "@/components/anomaly/lib";
import { CANDIDATES, CAND_DEG, KEYS, OUT, Q_BLANK, dot, fillBlank, softmax, values, type Animal } from "./walk-math";
import { tfWalkUi } from "./tf-walk-copy";
import {
  INK, MUTED, clamp, disc, fmt, grip, lerp, paper, pct, plane, reducedMotion, seg, shareBar, span, tag, text, textWidth, useDragProps, vec,
  type Bounds, type DragStore, type Plane,
} from "./fig-kit";
import type { Ctx } from "./kit";

const F = tfWalkUi.where.fig;
const Q_COL = palette.accent;
const B_COL = palette.normal;
const WORD_COL = ["#7a828f", "#7c3aed", "#0e7fc7"];   // I, love, cats/dogs: a word keeps its colour for K and V
const WIN = "#0f9d6a";
const POS = "#0f9d6a";
const NEG = "#e0314f";
const W0 = fillBlank("cats").weights;                   // shares under the trained Q: 2%, 19%, 79%
const Q_LEN = Math.hypot(Q_BLANK[0], Q_BLANK[1]);
const dec = (v: number) => (v < 0.005 ? v.toFixed(3) : v.toFixed(2));
const Q_DIR = [Q_BLANK[0] / Q_LEN, Q_BLANK[1] / Q_LEN];

type V2 = number[];
const unit = (v: V2) => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** Clip drawing to the plane's bounds. */
function clipTo(ctx: Ctx, P: Plane) {
  const [x0, x1, y0, y1] = P.b;
  ctx.beginPath();
  ctx.rect(P.X(x0), P.Y(y1), (x1 - x0) * P.k, (y1 - y0) * P.k);
  ctx.clip();
}

/** A dashed line through the origin along `dir`, across the whole plane. */
function ruler(ctx: Ctx, P: Plane, dir: V2, color: string) {
  const r = 12;
  seg(ctx, P.X(-r * dir[0]), P.Y(-r * dir[1]), P.X(r * dir[0]), P.Y(r * dir[1]), color, 1.2, [5, 5]);
}

/** Name next to an arrow tip, pushed outward from the origin. */
function tipLabel(ctx: Ctx, P: Plane, v: V2, s: string, color: string, size = 13, push = 15) {
  const u = unit(v), x = P.X(v[0]) + u[0] * push, y = P.Y(v[1]) - u[1] * push;
  tag(ctx, s, x, y, color, size, u[0] > 0.35 ? "left" : u[0] < -0.35 ? "right" : "center", 700);
}

function Figure({ canvasRef, props, h, hm, children, wrapRef }: {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  props: ReturnType<typeof useDragProps>;
  h: number; hm: number; children?: ReactNode;
  wrapRef?: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div ref={wrapRef} className="ad-scene st-fig" style={{ "--fig-h": `${h}px`, "--fig-hm": `${hm}px` } as CSSProperties}>
      <canvas ref={canvasRef} className="ad-canvas" aria-hidden="true" {...props} />
      {children ? <div className="ad-controls">{children}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1 · The dot product is a shadow                                      */
/* ------------------------------------------------------------------ */

export function DotFig() {
  const T = F.dot;
  const b = useRef<V2>([0.9, 1.4]);
  const used = useRef(false);
  const reduce = useRef<boolean | null>(null);
  const H = useRef<DragStore>({ list: [] });
  const ref = useCanvas((ctx, w, h, t) => {
    if (reduce.current === null) reduce.current = reducedMotion();
    H.current.list = [];
    ctx.clearRect(0, 0, w, h);
    const wide = w >= 620, B: Bounds = [-2.4, 2.8, -1.7, 2.0];
    const P = wide ? plane(14, 14, w * 0.6 - 14, h - 28, B) : plane(10, 10, w - 20, h - 170, B);
    const a = [2.0, 0.75], aLen = Math.hypot(a[0], a[1]), aHat = [a[0] / aLen, a[1] / aLen];
    const bb = b.current, proj = bb[0] * aHat[0] + bb[1] * aHat[1], foot = [proj * aHat[0], proj * aHat[1]];
    const d = dot(a, bb), sign = Math.abs(proj) < 0.04 ? 0 : Math.sign(proj), sc = sign > 0 ? POS : sign < 0 ? NEG : MUTED;

    ctx.save();
    clipTo(ctx, P);
    paper(ctx, P);
    ruler(ctx, P, aHat, "rgba(31,36,48,0.3)");
    // the shadow of b on a's line
    seg(ctx, P.X(0), P.Y(0), P.X(foot[0]), P.Y(foot[1]), rgba(sign >= 0 ? POS : NEG, 0.5), 9, undefined, "round");
    seg(ctx, P.X(bb[0]), P.Y(bb[1]), P.X(foot[0]), P.Y(foot[1]), MUTED, 1.2, [3, 4]);
    // right-angle mark where the light falls
    const fx = P.X(foot[0]), fy = P.Y(foot[1]), nx = P.X(bb[0]) - fx, ny = P.Y(bb[1]) - fy, nl = Math.hypot(nx, ny);
    if (nl > 14) {
      const n = [nx / nl, ny / nl], s = -(sign || 1), ua = [aHat[0] * s, -aHat[1] * s];
      ctx.save(); ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(fx + 8 * n[0], fy + 8 * n[1]); ctx.lineTo(fx + 8 * n[0] + 8 * ua[0], fy + 8 * n[1] + 8 * ua[1]); ctx.lineTo(fx + 8 * ua[0], fy + 8 * ua[1]);
      ctx.stroke(); ctx.restore();
    }
    // the angle between them
    const aa = Math.atan2(-a[1], a[0]), ab = Math.atan2(-bb[1], bb[0]);
    let delta = ab - aa;
    while (delta > Math.PI) delta -= 2 * Math.PI;
    while (delta < -Math.PI) delta += 2 * Math.PI;
    ctx.save(); ctx.strokeStyle = "rgba(31,36,48,0.35)"; ctx.lineWidth = 1.2; ctx.beginPath();
    ctx.arc(P.X(0), P.Y(0), 30, aa, aa + delta, delta < 0); ctx.stroke(); ctx.restore();
    vec(ctx, P, [0, 0], a, INK, 3.2);
    vec(ctx, P, [0, 0], bb, B_COL, 3.2);
    tipLabel(ctx, P, a, "a", INK, 15);
    ctx.restore();

    const bx = P.X(bb[0]), by = P.Y(bb[1]);
    grip(ctx, bx, by, B_COL, t, !used.current && !reduce.current);
    tipLabel(ctx, P, bb, "b", B_COL, 15, 22);
    if (!used.current) tag(ctx, T.hint, bx + 20, by + 22, rgba(B_COL, 0.9), 12, "left", 600);
    H.current.list.push({
      id: "b", x: bx, y: by,
      move: (px, py) => {
        const u = clamp(P.U(px), B[0] + 0.1, B[1] - 0.1), v = clamp(P.V(py), B[2] + 0.1, B[3] - 0.1);
        if (Math.hypot(u, v) > 0.3) b.current = [u, v];
      },
    });

    // readouts
    const deg = Math.round((Math.abs(delta) * 180) / Math.PI);
    const gauge = (x: number, y: number, gw: number) => {
      const mid = x + gw / 2, k = gw / 2 / 6;
      ctx.fillStyle = "rgba(15,23,42,0.07)"; ctx.fillRect(x, y, gw, 10);
      ctx.fillStyle = sc; ctx.fillRect(Math.min(mid, mid + d * k), y, Math.abs(d * k), 10);
      seg(ctx, mid, y - 4, mid, y + 14, INK, 1.2);
      text(ctx, "0", mid, y + 24, MUTED, 11, "center", 500);
    };
    if (wide) {
      const x0 = w * 0.6 + 22, gw = w - x0 - 26;
      tag(ctx, T.shadow, x0, 40, MUTED, 13);
      tag(ctx, fmt(proj), x0, 68, sc, 24, "left", 700);
      tag(ctx, T.aLen, x0, 110, MUTED, 13);
      tag(ctx, fmt(aLen), x0, 138, INK, 24, "left", 700);
      tag(ctx, T.dot, x0, 184, MUTED, 13);
      tag(ctx, fmt(d), x0, 216, sc, 32, "left", 800);
      gauge(x0, 250, gw);
      tag(ctx, `${T.angle} ${deg}°`, x0, h - 34, MUTED, 13);
    } else {
      const y0 = h - 150;
      tag(ctx, T.shadow, 16, y0, MUTED, 12.5);
      tag(ctx, fmt(proj), 16, y0 + 24, sc, 20, "left", 700);
      tag(ctx, T.aLen, w / 2 + 4, y0, MUTED, 12.5);
      tag(ctx, fmt(aLen), w / 2 + 4, y0 + 24, INK, 20, "left", 700);
      tag(ctx, T.dot, 16, y0 + 60, MUTED, 12.5);
      tag(ctx, fmt(d), w - 16, y0 + 60, sc, 24, "right", 800);
      gauge(16, y0 + 88, w - 32);
      tag(ctx, `${T.angle} ${deg}°`, w - 16, y0 + 112, MUTED, 12, "right");
    }
  });
  const dragProps = useDragProps(ref, H, () => { used.current = true; });
  return <Figure canvasRef={ref} props={dragProps} h={360} hm={480} />;
}

/* ------------------------------------------------------------------ */
/* 2 · Q lights up the source words: three shadows, three scores        */
/* ------------------------------------------------------------------ */

const K_BOUNDS: Bounds = [-1.35, 2.15, -0.6, 1.2];

/** Q, the three keys and (optionally) their shadows on Q's line. */
function drawKeys(ctx: Ctx, P: Plane, q: V2, opts: { shadows: boolean; shares?: number[]; words: string[] }) {
  const qHat = unit(q);
  ctx.save();
  clipTo(ctx, P);
  paper(ctx, P);
  ruler(ctx, P, qHat, rgba(Q_COL, 0.45));
  KEYS.forEach((k, i) => {
    if (!opts.shadows) return;
    const proj = k[0] * qHat[0] + k[1] * qHat[1], foot = [proj * qHat[0], proj * qHat[1]];
    const off = (i - 1) * 6, ox = -qHat[1] * off, oy = -qHat[0] * off;
    seg(ctx, P.X(0) + ox, P.Y(0) + oy, P.X(foot[0]) + ox, P.Y(foot[1]) + oy, rgba(WORD_COL[i], 0.5), 6, undefined, "round");
    seg(ctx, P.X(k[0]), P.Y(k[1]), P.X(foot[0]) + ox, P.Y(foot[1]) + oy, rgba(WORD_COL[i], 0.7), 1, [2, 3]);
  });
  KEYS.forEach((k, i) => {
    const s = opts.shares?.[i], top = opts.shares ? Math.max(...opts.shares) : 1;
    const a = s === undefined ? 1 : 0.22 + 0.78 * Math.min(1, s / top);
    vec(ctx, P, [0, 0], k, rgba(WORD_COL[i], a), s === undefined ? 2.8 : 1.8 + 6 * s);
  });
  vec(ctx, P, [0, 0], q, Q_COL, 3.6);
  ctx.restore();
  KEYS.forEach((k, i) => {
    const s = opts.shares?.[i], top = opts.shares ? Math.max(...opts.shares) : 1;
    tipLabel(ctx, P, k, opts.words[i], rgba(WORD_COL[i], s === undefined ? 1 : 0.35 + 0.65 * Math.min(1, s / top)), 13);
  });
}

function qGrip(ctx: Ctx, P: Plane, q: V2, t: number, breathe: boolean, hint: string | null, w = 9999) {
  const x = P.X(q[0]), y = P.Y(q[1]), u = unit(q), toLeft = u[0] < 0.3 || x + 96 > w;
  grip(ctx, x, y, Q_COL, t, breathe);
  const lx = toLeft ? x - 18 : x + u[0] * 24, ly = toLeft ? y - 16 : y - Math.abs(u[1]) * 24 - 4, al = toLeft ? "right" : "left";
  tag(ctx, "Q", lx, ly, Q_COL, 15, al, 800);
  if (hint) tag(ctx, hint, lx, toLeft ? ly - 19 : ly + 20, rgba(Q_COL, 0.9), 12, al, 600);
}

export function ScoreFig() {
  const T = F.score;
  const q = useRef<V2>([...Q_BLANK]);
  const used = useRef(false);
  const reduce = useRef<boolean | null>(null);
  const H = useRef<DragStore>({ list: [] });
  const [moved, setMoved] = useState(false);
  const ref = useCanvas((ctx, w, h, t) => {
    if (reduce.current === null) reduce.current = reducedMotion();
    H.current.list = [];
    ctx.clearRect(0, 0, w, h);
    const wide = w >= 620;
    const P = wide ? plane(14, 14, w * 0.62 - 14, h - 28, K_BOUNDS) : plane(10, 10, w - 20, h - 176, K_BOUNDS);
    const Q = q.current, scores = KEYS.map((k) => dot(Q, k)), best = scores.indexOf(Math.max(...scores));
    const words = ["I", "love", "cats"];
    drawKeys(ctx, P, Q, { shadows: true, words });
    qGrip(ctx, P, Q, t, !used.current && !reduce.current, used.current ? null : T.hint, w);
    H.current.list.push({
      id: "q", x: P.X(Q[0]), y: P.Y(Q[1]),
      move: (px, py) => {
        const u = clamp(P.U(px), -1.25, 2.05), v = clamp(P.V(py), -0.5, 1.1);
        if (Math.hypot(u, v) > 0.35) { q.current = [u, v]; if (!moved) setMoved(true); }
      },
    });
    // the three scores as bars around zero
    const x0 = wide ? w * 0.62 + 20 : 16, y0 = wide ? 44 : h - 160, bw = wide ? w - x0 - 70 : w - 130, rh = wide ? 62 : 40;
    tag(ctx, T.head, x0, y0 - 14, INK, 13.5, "left", 700);
    words.forEach((wd, i) => {
      const y = y0 + 22 + i * rh, bx = wide ? x0 : x0 + 46, mid = bx + bw / 2, k = bw / 2 / 4;
      if (wide) tag(ctx, wd, x0, y - 14, WORD_COL[i], 13, "left", i === best ? 800 : 600);
      else tag(ctx, wd, x0, y + 5, WORD_COL[i], 13, "left", i === best ? 800 : 600);
      ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(bx, y, bw, 12);
      const v = clamp(scores[i], -4, 4);
      ctx.fillStyle = WORD_COL[i]; ctx.fillRect(Math.min(mid, mid + v * k), y, Math.abs(v * k), 12);
      seg(ctx, mid, y - 4, mid, y + 16, INK, 1);
      tag(ctx, fmt(scores[i]), bx + bw + 8, y + 6, i === best ? INK : MUTED, 13, "left", i === best ? 800 : 600);
    });
  });
  const dragProps = useDragProps(ref, H, () => { used.current = true; });
  return (
    <Figure canvasRef={ref} props={dragProps} h={340} hm={430}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { q.current = [...Q_BLANK]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3 · Scores become shares; the length of Q decides how sharp          */
/* ------------------------------------------------------------------ */

const S_BOUNDS: Bounds = [-1.3, 3.55, -0.6, 1.5];
const M_MAX = 2;

export function ShareFig() {
  const T = F.share;
  const [m, setM] = useState(1);
  const used = useRef(false);
  const reduce = useRef<boolean | null>(null);
  const H = useRef<DragStore>({ list: [] });
  const ref = useCanvas((ctx, w, h, t) => {
    if (reduce.current === null) reduce.current = reducedMotion();
    H.current.list = [];
    ctx.clearRect(0, 0, w, h);
    const wide = w >= 620;
    const P = wide ? plane(14, 14, w - 28, h - 104, S_BOUNDS) : plane(10, 10, w - 20, h - 100, S_BOUNDS);
    const Q = [Q_BLANK[0] * m, Q_BLANK[1] * m], shares = softmax(KEYS.map((k) => dot(Q, k)));
    drawKeys(ctx, P, Q, { shadows: false, shares, words: ["I", "love", "cats"] });
    // where the trained Q ends
    const tx = P.X(Q_BLANK[0]), ty = P.Y(Q_BLANK[1]), n = [-Q_DIR[1], -Q_DIR[0]];
    seg(ctx, tx - 9 * n[0], ty - 9 * n[1], tx + 9 * n[0], ty + 9 * n[1], INK, 1.6);
    tag(ctx, T.trained, tx - 12, ty - 16, MUTED, 11.5, "right", 600);
    qGrip(ctx, P, Q, t, !used.current && !reduce.current, used.current ? null : T.hint, w);
    H.current.list.push({
      id: "q", x: P.X(Q[0]), y: P.Y(Q[1]),
      move: (px, py) => setM(Math.round(clamp((P.U(px) * Q_DIR[0] + P.V(py) * Q_DIR[1]) / Q_LEN, 0.1, M_MAX) * 100) / 100),
    });
    const by = h - 58, bx = wide ? 24 : 12, bwid = w - 2 * bx;
    tag(ctx, T.head, bx, by - 16, INK, 13, "left", 700);
    if (wide) tag(ctx, `${T.len} = ${fmt(Q_LEN * m)}`, w - bx, by - 16, Q_COL, 13, "right", 700);
    shareBar(ctx, bx, by, bwid, 30, shares, WORD_COL, ["I", "love", "cats"], 1, dec);
  });
  const dragProps = useDragProps(ref, H, () => { used.current = true; });
  return (
    <Figure canvasRef={ref} props={dragProps} h={360} hm={330}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.len} <b>{fmt(Q_LEN * m)}</b></span>
        <input type="range" min={0.1} max={M_MAX} step={0.01} value={m} onChange={(e) => { used.current = true; setM(Number(e.target.value)); }} />
      </label>
      <div className="ad-ctl ad-seg">
        <button type="button" className={m === 1 ? "on" : ""} onClick={() => setM(1)}>{T.back}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4 · The values, shrunk by their shares and laid tip to tail          */
/* ------------------------------------------------------------------ */

const V_BOUNDS: Bounds = [-1.7, 1.7, -0.75, 1.6];

/** The three V's shrunk by `shares` and laid tip to tail; `grow` animates each piece from its full V to its place. */
function chain(ctx: Ctx, P: Plane, vs: V2[], shares: number[], grow: (i: number) => number) {
  let at = [0, 0];
  vs.forEach((v, i) => {
    const g = grow(i);
    if (g > 0) {
      const from = [lerp(0, at[0], g), lerp(0, at[1], g)], s = lerp(1, shares[i], g);
      vec(ctx, P, from, [from[0] + v[0] * s, from[1] + v[1] * s], WORD_COL[i], 3.4);
    }
    at = [at[0] + v[0] * shares[i], at[1] + v[1] * shares[i]];
  });
  return at;
}

function endRing(ctx: Ctx, P: Plane, c: V2, a = 1, name?: string, below = false) {
  ctx.save(); ctx.globalAlpha *= a;
  vec(ctx, P, [0, 0], c, rgba(Q_COL, 0.9), 2.2);
  disc(ctx, P.X(c[0]), P.Y(c[1]), 7, "#ffffff", Q_COL, 2.4);
  ctx.restore();
  if (name && a > 0.5) tag(ctx, name, P.X(c[0]) + 12, P.Y(c[1]) + (below ? 14 : -12), Q_COL, 13, "left", 800);
}

export function ValueFig() {
  const T = F.value;
  const init = () => values("cats").map((v) => [...v]);
  const vs = useRef<V2[]>(init());
  const used = useRef(false);
  const reduce = useRef<boolean | null>(null);
  const H = useRef<DragStore>({ list: [] });
  const anim = useRef<{ want: number; seen: number; t0: number }>({ want: 0, seen: -1, t0: 0 });
  const [moved, setMoved] = useState(false);
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.4);
  useEffect(() => { if (inView && anim.current.want === 0) anim.current.want = 1; }, [inView]);
  const ref = useCanvas((ctx, w, h, t) => {
    if (reduce.current === null) reduce.current = reducedMotion();
    H.current.list = [];
    ctx.clearRect(0, 0, w, h);
    const A = anim.current;
    if (A.want !== A.seen) { A.seen = A.want; A.t0 = t; }
    const ph = reduce.current ? 1 : A.want === 0 ? 0 : clamp((t - A.t0) / 2.4, 0, 1);
    const wide = w >= 620;
    const P = wide ? plane(14, 14, w * 0.6 - 14, h - 28, V_BOUNDS) : plane(10, 16, w - 20, h - 166, V_BOUNDS);
    const V = vs.current, words = ["I", "love", "cats"];
    ctx.save();
    clipTo(ctx, P);
    paper(ctx, P);
    const base = chainEnd(values("cats"), W0);
    if (moved) disc(ctx, P.X(base[0]), P.Y(base[1]), 7, null, rgba(Q_COL, 0.45), 1.4);
    const vin = span(ph, 0, 0.12);
    V.forEach((v, i) => vec(ctx, P, [0, 0], v, rgba(WORD_COL[i], 0.28 * vin), 2.4));
    const end = chain(ctx, P, V, W0, (i) => span(ph, 0.14 + 0.25 * i, 0.38 + 0.25 * i));
    ctx.restore();
    if (vin > 0.5) V.forEach((v, i) => {
      const flat = Math.abs(unit(v)[1]) < 0.3, s = `${words[i]}의 V`, col = rgba(WORD_COL[i], 0.8);
      if (flat) tag(ctx, s, P.X(v[0]), P.Y(v[1]) + 26, col, 12.5, "center", 700);
      else tipLabel(ctx, P, v, s, col, 12.5, 26);
    });
    endRing(ctx, P, end, span(ph, 0.86, 1), T.end, true);
    V.forEach((v, i) => {
      const x = P.X(v[0]), y = P.Y(v[1]);
      if (ph >= 1) grip(ctx, x, y, WORD_COL[i], t, !used.current && !reduce.current && i === 2);
      H.current.list.push({
        id: `v${i}`, x, y,
        move: (px, py) => {
          const u = clamp(P.U(px), V_BOUNDS[0] + 0.1, V_BOUNDS[1] - 0.1), vv = clamp(P.V(py), V_BOUNDS[2] + 0.1, V_BOUNDS[3] - 0.1);
          if (Math.hypot(u, vv) > 0.2) { vs.current[i] = [u, vv]; if (!moved) setMoved(true); }
        },
      });
    });
    if (!used.current && ph >= 1) tag(ctx, T.hint, P.X(V[2][0]) + 22, P.Y(V[2][1]) - 4, rgba(WORD_COL[2], 0.9), 12, "left", 600);
    // legend: what each piece is
    const rows = words.map((wd, i) => [`${wd}의 V`, `× ${dec(W0[i])}`, WORD_COL[i]] as const);
    const lx = wide ? w * 0.6 + 22 : 16, ly = wide ? 52 : h - 122, lh = wide ? 34 : 26;
    tag(ctx, T.head, lx, ly - 22, INK, 13.5, "left", 700);
    rows.forEach(([a, b2, col], i) => {
      const y = ly + 6 + i * lh;
      seg(ctx, lx, y, lx + 22, y, col, 4, undefined, "round");
      tag(ctx, a, lx + 32, y, col, 13, "left", 700);
      tag(ctx, b2, lx + (wide ? 120 : 112), y, INK, 13, "left", 600);
    });
    const ey = ly + 6 + 3 * lh + (wide ? 8 : 2);
    disc(ctx, lx + 11, ey, 6, "#ffffff", Q_COL, 2.2);
    tag(ctx, T.endIs, lx + 32, ey, Q_COL, 13, "left", 700);
  });
  const dragProps = useDragProps(ref, H, () => { used.current = true; });
  return (
    <Figure canvasRef={ref} props={dragProps} h={380} hm={470} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { anim.current.want += 1; }}>{T.replay}</button>
        {moved ? <button type="button" onClick={() => { vs.current = init(); setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

function chainEnd(vs: V2[], shares: number[]) {
  return [0, 1].map((d) => shares.reduce((s, wi, i) => s + wi * vs[i][d], 0));
}

/* ------------------------------------------------------------------ */
/* 5 · The end point picks the next word; cats or dogs                  */
/* ------------------------------------------------------------------ */

const P_BOUNDS: Bounds = [-1.75, 1.75, -1.5, 1.5];

export function PickFig() {
  const T = F.pick;
  const [animal, setAnimal] = useState<Animal>("cats");
  const [moved, setMoved] = useState(false);
  const q = useRef<V2>([...Q_BLANK]);
  const st = useRef({ deg: 75, last: 0 });
  const reduce = useRef<boolean | null>(null);
  const H = useRef<DragStore>({ list: [] });
  const ref = useCanvas((ctx, w, h, t) => {
    if (reduce.current === null) reduce.current = reducedMotion();
    H.current.list = [];
    ctx.clearRect(0, 0, w, h);
    const S = st.current, target = animal === "cats" ? 75 : -75, dt = clamp(t - S.last, 0, 0.1);
    S.last = t;
    S.deg = reduce.current ? target : S.deg + (target - S.deg) * Math.min(1, dt * 4);
    if (Math.abs(S.deg - target) < 0.05) S.deg = target;
    const rad = (S.deg * Math.PI) / 180;
    const V = [[-1, 0], [1, 0], [1.2 * Math.cos(rad), 1.2 * Math.sin(rad)]];
    const Q = q.current, shares = softmax(KEYS.map((k) => dot(Q, k)));
    const end = chainEnd(V, shares), probs = softmax(OUT.map((r) => dot(r, end))), pick = probs.indexOf(Math.max(...probs));
    const words = ["I", "love", animal];
    const wide = w >= 620;

    // left: where to read
    const lw = wide ? w * 0.4 : w, lh = wide ? h - 110 : h * 0.3;
    tag(ctx, T.left, 16, 18, INK, 13.5, "left", 700);
    const PK = wide ? plane(10, 32, lw - 20, lh, K_BOUNDS) : plane(10, 30, w - 20, lh, K_BOUNDS);
    drawKeys(ctx, PK, Q, { shadows: false, shares, words });
    qGrip(ctx, PK, Q, t, false, null, wide ? lw : w);
    H.current.list.push({
      id: "q", x: PK.X(Q[0]), y: PK.Y(Q[1]),
      move: (px, py) => {
        const u = clamp(PK.U(px), -1.25, 2.05), v = clamp(PK.V(py), -0.5, 1.1);
        if (Math.hypot(u, v) > 0.35) { q.current = [u, v]; if (!moved) setMoved(true); }
      },
    });
    const sby = wide ? 32 + lh + 18 : 30 + lh + 12;
    shareBar(ctx, 16, sby, (wide ? lw : w) - 32, 26, shares, WORD_COL, words, 1, dec);

    // right: what to write
    const rx = wide ? lw + 10 : 0, ry = wide ? 0 : sby + 40, rw = wide ? w - lw - 10 : w, rh = wide ? h - 40 : h - ry - 40;
    tag(ctx, T.right, rx + 16, ry + 18, INK, 13.5, "left", 700);
    if (wide) seg(ctx, lw, 16, lw, h - 16, "rgba(15,23,42,0.08)", 1);
    const PV = plane(rx + 10, ry + 30, rw - 20, rh - 30, P_BOUNDS);
    ctx.save();
    clipTo(ctx, PV);
    paper(ctx, PV);
    CAND_DEG.forEach((deg, k) => {
      const a = (deg * Math.PI) / 180, e = [1.32 * Math.cos(a), 1.32 * Math.sin(a)], win = k === pick;
      seg(ctx, PV.X(0), PV.Y(0), PV.X(e[0]), PV.Y(e[1]), win ? WIN : "rgba(91,100,116,0.4)", win ? 3.5 : 1.2, win ? undefined : [4, 5], "round");
    });
    V.forEach((v, i) => vec(ctx, PV, [0, 0], v, rgba(WORD_COL[i], 0.25), 2.2));
    chain(ctx, PV, V, shares, () => 1);
    ctx.restore();
    endRing(ctx, PV, end, 1, T.end);
    CAND_DEG.forEach((deg, k) => {
      const a = (deg * Math.PI) / 180, e = [1.32 * Math.cos(a), 1.32 * Math.sin(a)], win = k === pick;
      const x = PV.X(e[0]), y = PV.Y(e[1]), s = `${CANDIDATES[k]} ${pct(probs[k])}`, col = win ? WIN : MUTED, size = win ? 14 : 12.5;
      if (deg === 0) tag(ctx, s, x, y - 14, col, size, "right", win ? 800 : 600);
      else if (deg === 180) tag(ctx, s, x, y - 14, col, size, "left", win ? 800 : 600);
      else tag(ctx, s, x + 8, y + (deg > 0 ? 6 : -6), col, size, "left", win ? 800 : 600);
    });
    // the sentence being written
    const sy = h - 18, src = `${words.join(" ")}`, cx = rx + rw / 2;
    const a1 = `${src}   ·   ${T.written} `, w1 = textWidth(ctx, a1, 14, 600), w2 = textWidth(ctx, CANDIDATES[pick], 14, 800);
    tag(ctx, a1, cx - (w1 + w2) / 2, sy, MUTED, 14, "left", 600);
    tag(ctx, CANDIDATES[pick], cx - (w1 + w2) / 2 + w1, sy, WIN, 14, "left", 800);
  });
  const dragProps = useDragProps(ref, H);
  return (
    <Figure canvasRef={ref} props={dragProps} h={440} hm={720}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.third}>
        <span>{T.third}</span>
        {(["cats", "dogs"] as Animal[]).map((a) => <button key={a} type="button" className={animal === a ? "on" : ""} onClick={() => setAnimal(a)}>{a}</button>)}
        {moved ? <button type="button" onClick={() => { q.current = [...Q_BLANK]; setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}
