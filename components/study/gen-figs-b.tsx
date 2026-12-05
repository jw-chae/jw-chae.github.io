"use client";

/** Generative 03 and 04 as essay figures: two roads at few steps, how each road mixes the 국밥 photo and noise, the training segments,
 *  a prompt steering the walk, and cross-attention binding a colour ("빨간 깍두기와 하얀 밥"). */

import { useRef, useState } from "react";
import { INK, MUTED, chip, clamp, clipTo, disc, grip, hbar, plane, rgba, seg, tag, text, useFig, vec, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import { genFig } from "./gen-essay-copy";
import { AVG, BAD, CL, LEARN, ORANGE, Range, Seg, blobLabel, blobs, paintImg, useStamp, walkAt, walkPath } from "./gen-figkit";
import {
  BLOBS, FOLLOW, PICTURE, WALK_SEED, aimAt, bind, nearest, nearestBlob, noiseImg, road, trainPairs, walk, walkFrom,
  type Img, type P2, type Road,
} from "./gen-math";

const B: Bounds = [-2.75, 2.75, -2.55, 2.55];
const dist = (x: P2) => Math.min(...BLOBS.mu.map((m) => Math.hypot(x[0] - m[0], x[1] - m[1])));

/* ------------------------------------------------------------------ */
/* 03 · The same exact answer on two roads, at few steps                */
/* ------------------------------------------------------------------ */

const STEPS = [1, 2, 4, 8, 16];
const WALKS = new Map<string, { paths: P2[][]; mean: number }>();
const walksOf = (kind: Road, steps: number) => {
  const key = kind + steps;
  let r = WALKS.get(key);
  if (!r) { const paths = walk(kind, steps, 400, WALK_SEED); r = { paths, mean: nearest(paths.map((p) => p[p.length - 1])) }; WALKS.set(key, r); }
  return r;
};

export function StepsFig() {
  const T = genFig.steps;
  const [si, setSi] = useState(4);
  const steps = STEPS[si];
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, el = F.reduce ? 9 : stamp(String(steps), t), fr = clamp(el / 0.9, 0, 1);
    (["curved", "straight"] as Road[]).forEach((kind, i) => {
      const ph = (h - 10) / 2;
      const P = wide ? plane(14 + i * (w / 2), 34, w / 2 - 28, h - 96, B) : plane(10, 30 + i * ph, w - 20, ph - 62, B);
      const { paths, mean } = walksOf(kind, steps), col = kind === "curved" ? AVG : LEARN;
      const cx = wide ? 14 + i * (w / 2) + (w / 2 - 28) / 2 : w / 2, top = wide ? 18 : 16 + i * ph;
      tag(ctx, kind === "curved" ? T.curved : T.straight, cx, top, col, 13.5, "center", 800);
      ctx.save(); clipTo(ctx, P);
      blobs(ctx, P, "#0f9d6a", 0.8);
      paths.slice(0, 60).forEach((p, j) => { if (j !== FOLLOW) walkPath(ctx, P, p, rgba(col, 0.16), 1, fr, false); });
      if (fr > 0.98) paths.forEach((p) => { const e = p[p.length - 1]; disc(ctx, P.X(e[0]), P.Y(e[1]), 1.7, rgba(col, 0.55)); });
      const mine = paths[FOLLOW];
      walkPath(ctx, P, mine, INK, 2.6, fr, steps <= 16);
      disc(ctx, P.X(mine[0][0]), P.Y(mine[0][1]), 5, "#9ca3af", "#ffffff", 1.5);
      const at = walkAt(mine, fr);
      disc(ctx, P.X(at[0]), P.Y(at[1]), 6, ORANGE, "#ffffff", 1.6);
      ctx.restore();
      const end = mine[mine.length - 1], d = dist(end);
      const lx = wide ? 14 + i * (w / 2) + 10 : 16;
      if (wide) {
        tag(ctx, `${T.one} ${d.toFixed(2)}`, lx, h - 46, d > 0.3 ? BAD : INK, 13, "left", 800);
        tag(ctx, `${T.all} ${mean.toFixed(2)}`, lx, h - 24, MUTED, 12.5, "left", 600);
      } else {
        const ry = top + ph - 34;
        tag(ctx, `${T.one} ${d.toFixed(2)}`, lx, ry, d > 0.3 ? BAD : INK, 12.5, "left", 800);
        tag(ctx, `${T.all} ${mean.toFixed(2)}`, w - 16, ry, MUTED, 12, "right", 600);
      }
    });
    if (wide) seg(ctx, w / 2, 20, w / 2, h - 20, "rgba(15,23,42,0.1)", 1);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={640}>
      <Range name={T.slider} shown={`${steps}`} min={0} max={STEPS.length - 1} value={si} set={setSi} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · How much picture each road keeps at time t                      */
/* ------------------------------------------------------------------ */

const NOISE = noiseImg(5);
const X0 = PICTURE.map((row) => row.map((v) => 2 * v - 1));
const mixAt = (kind: Road, t: number): Img => {
  const [a, b] = road(kind, t), n = Math.hypot(a, b) || 1;
  return X0.map((row, y) => row.map((v, x) => 0.5 + (0.5 * (a * v + b * NOISE[y][x])) / n));
};

export function ScheduleFig() {
  const T = genFig.schedule;
  const tv = useRef(1);
  const { ref, props } = useFig((ctx, w, h, tt, F) => {
    const wide = w >= 620, t = tv.current;
    const x0 = wide ? 70 : 62, x1 = wide ? w * 0.54 : w - 20, y0 = wide ? 46 : 46, y1 = wide ? h - 58 : 236;
    const X = (u: number) => x0 + (1 - u) * (x1 - x0), Y = (a: number) => y1 - a * (y1 - y0);
    [0, 0.25, 0.5, 0.75, 1].forEach((a) => { seg(ctx, x0, Y(a), x1, Y(a), "rgba(15,23,42,0.07)", 1); text(ctx, a.toFixed(2), x0 - (wide ? 8 : 20), Y(a), MUTED, 11, "right", 500); });
    [1, 0.75, 0.5, 0.25, 0].forEach((u) => text(ctx, u === 0 || u === 1 ? String(u) : u.toFixed(2), X(u), y1 + 14, MUTED, 11, "center", 500));
    tag(ctx, T.xaxis, (x0 + x1) / 2, y1 + 34, MUTED, 12, "center", 600);
    tag(ctx, T.yaxis, x0 - 46, y0 - 22, MUTED, 12, "left", 600);
    // the four times a 4-step walk asks about
    [1, 0.75, 0.5, 0.25].forEach((u) => seg(ctx, X(u), y0, X(u), y1, "rgba(15,23,42,0.18)", 1, [3, 4]));
    tag(ctx, T.ask, X(0.625), y0 - 8, MUTED, 11.5, "center", 600);
    const curve = (kind: Road, col: string) => {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.beginPath();
      for (let i = 0; i <= 200; i++) { const u = 1 - i / 200, a = road(kind, u)[0]; if (i) ctx.lineTo(X(u), Y(a)); else ctx.moveTo(X(u), Y(a)); }
      ctx.stroke(); ctx.restore();
    };
    curve("curved", AVG); curve("straight", LEARN);
    const ac = road("curved", t)[0], as = road("straight", t)[0];
    seg(ctx, X(t), y0, X(t), y1, rgba(ORANGE, 0.7), 1.6);
    disc(ctx, X(t), Y(ac), 5, AVG, "#ffffff", 1.5);
    disc(ctx, X(t), Y(as), 5, LEARN, "#ffffff", 1.5);
    const right = X(t) > x1 - 70;
    tag(ctx, ac.toFixed(2), X(t) + (right ? -9 : 9), Y(ac) + 12, AVG, 12.5, right ? "right" : "left", 800);
    tag(ctx, as.toFixed(2), X(t) + (right ? -9 : 9), Y(as) - 12, LEARN, 12.5, right ? "right" : "left", 800);
    if (F.fresh) {
      grip(ctx, X(t), y0, ORANGE, tt, !F.reduce);
      tag(ctx, T.hint, X(t) + 16, y0 + 24, ORANGE, 12, "left", 600);
    }
    F.add({ id: "t", x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0 + 24, hh: y1 - y0 + 40, move: (px) => { tv.current = Math.round(clamp(1 - (px - x0) / (x1 - x0), 0, 1) * 100) / 100; } });
    // the 국밥 photo on each road at this moment
    const S = wide ? Math.min(170, (w - x1 - 70) / 2) : Math.floor((w - 32 - 14) / 2), gy = wide ? 66 : y1 + 74, gx = wide ? x1 + 44 : 16;
    ([["curved", T.curved, AVG, ac], ["straight", T.straight, LEARN, as]] as [Road, string, string, number][]).forEach(([kind, name, col, a], i) => {
      const x = gx + i * (S + 14);
      tag(ctx, name, x + S / 2, gy - 16, col, 12.5, "center", 700);
      paintImg(ctx, mixAt(kind, t), x, gy, S, S, true);
      tag(ctx, `${T.pic} × ${a.toFixed(2)}`, x + S / 2, gy + S + 16, col, 12.5, "center", 700);
    });
    tag(ctx, `t = ${t.toFixed(2)}`, wide ? gx : w - 16, wide ? gy + S + 46 : 18, ORANGE, 13, wide ? "left" : "right", 800);
  });
  return <Figure canvasRef={ref} props={props} h={330} hm={520} />;
}

/* ------------------------------------------------------------------ */
/* 03 · The training segments that pass the followed point at time t    */
/* ------------------------------------------------------------------ */

const FINE = 100;
let FINE_PATH: P2[] | null = null;
let PAIRS: ReturnType<typeof trainPairs> | null = null;
const finePath = () => (FINE_PATH ??= walk("straight", FINE, FOLLOW + 1, WALK_SEED)[FOLLOW]);
const pairs = () => (PAIRS ??= trainPairs(20000, 11));

export function PairsFig() {
  const T = genFig.pairs;
  const [s, setS] = useState(0);
  const t = Math.round((1 - s) * 100) / 100;
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, fine = finePath(), here = fine[Math.round((1 - t) * FINE)], told = aimAt(here, "straight", t);
    const near = pairs().filter((p) => Math.hypot((1 - t) * p.x0[0] + t * p.eps[0] - here[0], (1 - t) * p.x0[1] + t * p.eps[1] - here[1]) < 0.12).slice(0, 40);
    const P = wide ? plane(14, 14, w * 0.62 - 14, h - 28, B) : plane(10, 10, w - 20, h - 200, B);
    ctx.save(); clipTo(ctx, P);
    blobs(ctx, P, CL);
    near.forEach((p) => {
      seg(ctx, P.X(p.x0[0]), P.Y(p.x0[1]), P.X(p.eps[0]), P.Y(p.eps[1]), rgba(CL[p.blob], 0.45), 1.3);
      disc(ctx, P.X(p.eps[0]), P.Y(p.eps[1]), 2.2, rgba(CL[p.blob], 0.6));
    });
    walkPath(ctx, P, fine.slice(0, Math.round((1 - t) * FINE) + 1), "rgba(31,36,48,0.5)", 1.6, 1, false);
    vec(ctx, P, here, told.aim, ORANGE, 2.6);
    ctx.save(); ctx.fillStyle = ORANGE; ctx.fillRect(P.X(told.aim[0]) - 6, P.Y(told.aim[1]) - 6, 12, 12); ctx.restore();
    disc(ctx, P.X(here[0]), P.Y(here[1]), 6.5, INK, "#ffffff", 1.8);
    ctx.restore();
    BLOBS.mu.forEach((_, k) => blobLabel(ctx, P, k, `${Math.round(told.w[k] * 100)}%`, CL[k], 13));
    // the shares as bars
    const bx = wide ? w * 0.62 + 24 : 16, by = wide ? 54 : h - 176, bw = wide ? w - bx - 70 : w - 90;
    tag(ctx, T.head, bx, by - 22, INK, 13, "left", 800);
    T.names.forEach((nm, k) => {
      const y = by + k * (wide ? 34 : 27);
      text(ctx, nm, bx, y + 6, CL[k], 12.5, "left", 700);
      hbar(ctx, bx + (wide ? 92 : 80), y, bw - (wide ? 92 : 80), 12, told.w[k], CL[k]);
      text(ctx, `${Math.round(told.w[k] * 100)}%`, bx + bw + 8, y + 6, INK, 12.5, "left", 700);
    });
    const ny = by + 5 * (wide ? 34 : 27) + 8;
    tag(ctx, T.aim, bx, ny, ORANGE, 12.5, "left", 700);
    if (wide) tag(ctx, T.segs, bx, ny + 24, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={560}>
      <Range name={T.slider} shown={t.toFixed(2)} min={0} max={0.9} step={0.05} value={s} set={setS} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · A prompt steers the same noise to a different cluster            */
/* ------------------------------------------------------------------ */

const STEER_STEPS = 8;
let START: P2 | null = null;
const start = () => (START ??= walk("straight", 4, FOLLOW + 1, WALK_SEED)[FOLLOW][0]);
const STEER = new Map<number, P2[]>();
const steerPath = (k: number) => {
  let p = STEER.get(k);
  if (!p) { p = k < 0 ? walkFrom(start(), "straight", STEER_STEPS) : walkFrom(start(), "straight", STEER_STEPS, { mu: [BLOBS.mu[k]], s: BLOBS.s }); STEER.set(k, p); }
  return p;
};

export function SteerFig() {
  const T = genFig.steer;
  const [k, setK] = useState(-1);
  const seen = useRef({ cur: -1, before: -1 });
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, el = F.reduce ? 9 : stamp(String(k), t), fr = clamp(el / 1.1, 0, 1);
    if (seen.current.cur !== k) seen.current = { cur: k, before: seen.current.cur };
    const P = wide ? plane(14, 14, w * 0.64 - 14, h - 28, B) : plane(10, 10, w - 20, h - 92, B);
    ctx.save(); clipTo(ctx, P);
    blobs(ctx, P, CL);
    if (k >= 0) walkPath(ctx, P, steerPath(-1), "rgba(107,114,128,0.55)", 1.6, 1, false);
    const before = seen.current.before;
    if (before !== k && before >= 0) walkPath(ctx, P, steerPath(before), "rgba(31,36,48,0.18)", 2, 1, false);
    const mine = steerPath(k);
    walkPath(ctx, P, mine, k < 0 ? INK : CL[k], 2.8, fr, true);
    const s0 = mine[0];
    disc(ctx, P.X(s0[0]), P.Y(s0[1]), 6, "#9ca3af", "#ffffff", 1.6);
    const at = walkAt(mine, fr);
    disc(ctx, P.X(at[0]), P.Y(at[1]), 6.5, ORANGE, "#ffffff", 1.6);
    ctx.restore();
    BLOBS.mu.forEach((_, j) => blobLabel(ctx, P, j, T.words[j], CL[j], j === k ? 14 : 12.5));
    tag(ctx, T.start, P.X(s0[0]) + 12, P.Y(s0[1]) - 14, MUTED, 12, "left", 600);
    // readouts
    const end = mine[mine.length - 1], land = nearestBlob(end);
    const rx = wide ? w * 0.64 + 26 : 16, ry = wide ? 70 : h - 70;
    tag(ctx, T.prompt, rx, ry, MUTED, 12.5, "left", 600);
    tag(ctx, k < 0 ? T.none : `"${T.words[k]}"`, wide ? rx : rx + 70, wide ? ry + 28 : ry, k < 0 ? INK : CL[k], wide ? 22 : 16, "left", 800);
    tag(ctx, `${T.lands} ${T.words[land]}`, rx, wide ? ry + 70 : ry + 26, CL[land], 13, "left", 700);
    if (wide) {
      tag(ctx, T.same, rx, ry + 110, MUTED, 12, "left", 600);
      if (k >= 0) tag(ctx, T.dashed, rx, ry + 134, MUTED, 12, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={440}>
      <Seg name={T.prompt} value={k} pick={setK} opts={[{ v: -1, label: T.none }, ...T.words.map((wd, j) => ({ v: j, label: wd }))]} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · Cross-attention: weights stay, the noun's V picks up a colour    */
/* ------------------------------------------------------------------ */

/** Red for 깍두기, a rice white dark enough to read on the white canvas for 밥; a half-and-half mix reads as a dusty pink. */
const RED = [224, 49, 79], RICE = [188, 176, 152];
const RICE_INK = "#9a8a6c";
const mixCol = (red: number, a = 1) => `rgba(${RED.map((v, i) => Math.round(v * red + RICE[i] * (1 - red))).join(",")},${a})`;
const WORD_COL = ["#e0314f", "#6b7280", RICE_INK, "#6b7280"];
const PB: Bounds = [-0.1, 1.12, -0.1, 1.12];

export function BindFig() {
  const T = genFig.bind;
  const [c, setC] = useState(0);
  const [reader, setReader] = useState<0 | 1>(0);
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, all = bind(c), b = all[reader];
    // the four prompt words: attention weight and the colour each V carries
    const lx = wide ? 24 : 16, ly = wide ? 64 : 52, rh = wide ? 60 : 50, barX = lx + 74, barW = wide ? 150 : 104;
    tag(ctx, `${T.reader}: ${T.readers[reader]}`, lx, ly - 34, ORANGE, 13, "left", 800);
    text(ctx, wide ? T.attn : T.attnS, barX, ly - 12, MUTED, 11.5, "left", 600);
    text(ctx, T.carries, barX + barW + (wide ? 56 : 46), ly - 12, MUTED, 11.5, "left", 600);
    T.words.forEach((wd, i) => {
      const y = ly + 8 + i * rh;
      chip(ctx, lx + 30, y + 8, 58, 30, wd, { color: WORD_COL[i], size: 14 });
      hbar(ctx, barX, y + 2, barW, 12, b.w[i], ORANGE);
      text(ctx, `${(b.w[i] * 100).toFixed(1)}%`, barX + barW + 6, y + 8, INK, 12, "left", 700);
      const col = b.colour[i], none = col[0] + col[1] < 0.005, sx = barX + barW + (wide ? 56 : 46);
      ctx.save(); ctx.fillStyle = none ? "rgba(15,23,42,0.06)" : mixCol(col[0] / (col[0] + col[1])); ctx.fillRect(sx, y - 2, 24, 22); ctx.restore();
      text(ctx, none ? T.noColour : `(${col[0].toFixed(2)}, ${col[1].toFixed(2)})`, sx + 32, y + 9, none ? MUTED : INK, 11.5, "left", 600);
    });
    // the (red, white) plane, zoomed to the size of the sum: weighted V's laid tip to tail, and where the sum points
    const sum = b.mixed, L = Math.max(0.06, Math.max(sum[0], sum[1]) * 1.12), pb: Bounds = [PB[0] * L, PB[1] * L, PB[2] * L, PB[3] * L];
    const P = wide ? plane(w * 0.58, 16, w * 0.42 - 24, h - 32, pb) : plane(16, ly + 4 * rh + 20, w - 32, h - (ly + 4 * rh + 20) - 74, pb);
    ctx.save(); clipTo(ctx, P);
    const top = L * 1.1;
    for (let k = 1; k <= 4; k++) { const v = (k / 4) * L; seg(ctx, P.X(v), P.Y(0), P.X(v), P.Y(top), "rgba(15,23,42,0.06)", 1); seg(ctx, P.X(0), P.Y(v), P.X(top), P.Y(v), "rgba(15,23,42,0.06)", 1); }
    seg(ctx, P.X(0), P.Y(0), P.X(top), P.Y(0), "rgba(15,23,42,0.35)", 1.2);
    seg(ctx, P.X(0), P.Y(0), P.X(0), P.Y(top), "rgba(15,23,42,0.35)", 1.2);
    seg(ctx, P.X(0), P.Y(0), P.X(top), P.Y(top), "rgba(124,58,237,0.35)", 1, [4, 5]);
    const len = Math.hypot(sum[0], sum[1]) || 1, ray = [(sum[0] / len) * 3 * L, (sum[1] / len) * 3 * L];
    seg(ctx, P.X(0), P.Y(0), P.X(ray[0]), P.Y(ray[1]), mixCol(b.red, 0.55), 1.6, [6, 4]);
    let at: number[] = [0, 0];
    b.colour.forEach((v, i) => { const nx = [at[0] + b.w[i] * v[0], at[1] + b.w[i] * v[1]]; if (Math.hypot(nx[0] - at[0], nx[1] - at[1]) > 0.004 * L) vec(ctx, P, at, nx, mixCol(v[0] / (v[0] + v[1])), 3); at = nx; });
    ctx.restore();
    disc(ctx, P.X(sum[0]), P.Y(sum[1]), 7, mixCol(b.red), "#ffffff", 2);
    tag(ctx, T.red, P.X(top), P.Y(0) - 12, "#e0314f", 12, "right", 700);
    tag(ctx, T.blue, P.X(0) + 8, P.Y(top) + 4, RICE_INK, 12, "left", 700);
    tag(ctx, T.sum, P.X(sum[0]) + (sum[0] > 0.6 * L ? -12 : 12), P.Y(sum[1]) - 16, INK, 12, sum[0] > 0.6 * L ? "right" : "left", 700);
    tag(ctx, `${T.scale} ${(L * 1.1).toFixed(2)}`, P.X(top), P.Y(0) + 16, MUTED, 11, "right", 600);
    // what gets drawn: the 깍두기 (a cube, seen as a square) and the rice (a round mound)
    const gy = wide ? h - 50 : h - 40, gx = 24;
    if (wide) tag(ctx, T.drawn, gx, gy - 34, MUTED, 12, "left", 600);
    [0, 1].forEach((o) => {
      const x = gx + o * 150, red = all[o].red, on = o === reader;
      if (o === 1) disc(ctx, x + 16, gy, 15, mixCol(red), on ? ORANGE : "#ffffff", on ? 3 : 1.5);
      else { ctx.save(); ctx.fillStyle = mixCol(red); ctx.fillRect(x + 1, gy - 15, 30, 30); ctx.strokeStyle = on ? ORANGE : "#ffffff"; ctx.lineWidth = on ? 3 : 1.5; ctx.strokeRect(x + 1, gy - 15, 30, 30); ctx.restore(); }
      tag(ctx, `${T.objects[o]} ${T.red} ${Math.round(red * 100)}%`, x + 40, gy, on ? INK : MUTED, 12.5, "left", 700);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={640}>
      <Range name={T.context} shown={c.toFixed(2)} min={0} max={1} step={0.05} value={c} set={setC} />
      <Seg name={T.reader} value={reader} pick={setReader} opts={[{ v: 0, label: T.readers[0] }, { v: 1, label: T.readers[1] }]} />
    </Figure>
  );
}
