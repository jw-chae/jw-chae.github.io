/** Arithmetic behind the VLA study scenes. One 국밥 table seen from above, one two-finger gripper coming in from the
 *  right, a hot 뚝배기 full of soup in the way, two empty bowls (the left one is the one to clear) and a tray for the
 *  dishes. Every number is hand-set for illustration (centimetres, one step = 0.1 s) and computed here; nothing is
 *  measured on a robot. */

export type P = [number, number];
/** One action: how far the gripper moves this step, and whether it should be closed (1) or open (0) after it. */
export type Act = { dx: number; dy: number; g: 0 | 1 };
/** One recorded step: where the gripper was when the camera took the picture, and the action taken from there. */
export type Step = { p: P; a: Act };
export type Run = { steps: Step[]; end: P };
export type Seg = { to: P } | { grip: 0 | 1 };

export const HZ = 10;          // decisions per second in the toy
export const STEP = 2;         // the gripper moves at most 2 cm per step
export const TABLE = { w: 60, h: 40 };
export const START: P = [54, 20];
/** The hot 뚝배기 (14 cm across) the gripper must not touch. */
export const POT = { x: 30, y: 20, r: 7 };
export const GRIP_R = 2;
export const CLEAR = POT.r + GRIP_R;   // the gripper's centre must stay this far from the 뚝배기's centre
/** The empty bowl on the left (the one the instruction names), the empty bowl on the right, the tray. */
export const LEFT: P = [8, 20];
export const RIGHT: P = [48, 33];
export const TRAY: P = [12, 34];
export const BOWL_R = 4;
export const TRAY_W = 14, TRAY_H = 8;

const mirror = (p: P): P => [p[0], TABLE.h - p[1]];
/** The demonstrator's two ways around the 뚝배기: over it (y up, the far side of the table) and under it. */
export const WAY_OVER: P[] = [[46, 20], [30, 32], [14, 20]];
export const WAY_UNDER: P[] = WAY_OVER.map(mirror);
export const taskSegs = (way: P[], bowl: P): Seg[] => [...way.map((to) => ({ to })), { to: bowl }, { grip: 1 }, { to: TRAY }, { grip: 0 }];

/** Execute a list of targets at no more than STEP cm per step, recording the picture-time position and the action. */
export function rollout(start: P, segs: Seg[], g0: 0 | 1 = 0): Run {
  const steps: Step[] = [];
  let p: P = [start[0], start[1]];
  let g = g0;
  for (const s of segs) {
    if ("grip" in s) {
      g = s.grip;
      steps.push({ p: [p[0], p[1]], a: { dx: 0, dy: 0, g } });
      continue;
    }
    for (;;) {
      const ex = s.to[0] - p[0], ey = s.to[1] - p[1], d = Math.hypot(ex, ey);
      if (d < 1e-6) break;
      const k = Math.min(1, STEP / d);
      const a: Act = { dx: ex * k, dy: ey * k, g };
      steps.push({ p: [p[0], p[1]], a });
      p = [p[0] + a.dx, p[1] + a.dy];
    }
  }
  return { steps, end: p };
}

export const positions = (r: Run): P[] => [...r.steps.map((s) => s.p), r.end];
export const distPot = (p: P) => Math.hypot(p[0] - POT.x, p[1] - POT.y);
export const hitsPot = (p: P) => distPot(p) < CLEAR;

export const OVER = rollout(START, taskSegs(WAY_OVER, LEFT));
export const UNDER = rollout(START, taskSegs(WAY_UNDER, LEFT));
export const RIGHT_RUN = rollout(START, taskSegs([], RIGHT));

/* ---- 01 · one step of the loop, and one training example ---- */

export const sqErr = (a: Act, b: Act) => (a.dx - b.dx) ** 2 + (a.dy - b.dy) ** 2;
/** What an untrained model might say at the first picture (hand-set), against the demonstrator's answer. */
export const PRED0: Act = { dx: -1.8, dy: 0.3, g: 0 };
export const LOSS0 = sqErr(PRED0, OVER.steps[0].a);
export const seconds = (r: Run) => r.steps.length / HZ;

/* ---- 02 · two demonstrations part at the 뚝배기; the squared error prefers their average ---- */

/** The step index at which the two demonstrations take different actions from the same picture. */
export const BRANCH_AT = OVER.steps.findIndex((s, i) => s.a.dy !== UNDER.steps[i].a.dy);
export const BRANCH: P = OVER.steps[BRANCH_AT].p;
export const A_OVER = OVER.steps[BRANCH_AT].a;
export const A_UNDER = UNDER.steps[BRANCH_AT].a;
export const meanAct = (a: Act, b: Act): Act => ({ dx: (a.dx + b.dx) / 2, dy: (a.dy + b.dy) / 2, g: a.g });
export const A_MEAN = meanAct(A_OVER, A_UNDER);
/** Average squared error of one prediction over the two demonstrations at the fork. */
export const mseVsDemos = (pred: Act) => (sqErr(pred, A_OVER) + sqErr(pred, A_UNDER)) / 2;

/** Follow the average of the two demonstrations step by step until the gripper hits the 뚝배기. */
export function meanRollout(): { path: P[]; hit: number } {
  const path: P[] = [[START[0], START[1]]];
  let p: P = [START[0], START[1]];
  for (let t = 0; t < OVER.steps.length; t++) {
    const a = meanAct(OVER.steps[t].a, UNDER.steps[t].a);
    p = [p[0] + a.dx, p[1] + a.dy];
    path.push(p);
    if (hitsPot(p)) return { path, hit: t };
  }
  return { path, hit: -1 };
}
export const MEAN_RUN = meanRollout();

/* ---- 03 · actions as tokens: 256 bins per number ---- */

export const BIN_LO = -2.5, BIN_HI = 2.5, BINS = 256;
export const binOf = (v: number, n = BINS, lo = BIN_LO, hi = BIN_HI) => Math.min(n - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * n)));
export const binCenter = (i: number, n = BINS, lo = BIN_LO, hi = BIN_HI) => lo + ((i + 0.5) * (hi - lo)) / n;
export const binWidth = (n = BINS, lo = BIN_LO, hi = BIN_HI) => (hi - lo) / n;
/** Three tokens per action: Δx, Δy, then the gripper (open = the lowest bin, closed = the highest). */
export const tokensOf = (a: Act, n = BINS) => [binOf(a.dx, n), binOf(a.dy, n), a.g ? n - 1 : 0];
/** Cross-entropy averaged over the two demonstrations at the fork, if the model puts pOver on the "over" bin. */
export const ceAtFork = (pOver: number) => (-Math.log(pOver) - Math.log(1 - pOver)) / 2;

/* ---- 04 · action chunking: decide every k steps, and what happens when the bowl is pushed ---- */

export const CHUNKS = [1, 5, 10, 20];
export const P_OFF = 0.02;   // hand-set chance that one decision leaves the demonstrations
export const decisions = (n: number, k: number) => Math.ceil(n / k);
export const stayOn = (n: number) => (1 - P_OFF) ** n;
export const PUSH_T = 21;           // the bowl is pushed just before the picture of step 21
export const PUSHED: P = [8, 11];   // the customer slides it toward the near edge

type World = { p: P; g: 0 | 1; holding: boolean; bowl: P };
/** The demonstrator's plan from wherever the gripper is: the rest of the way over the 뚝배기, then the bowl, the tray. */
function planFrom(w: World): Seg[] {
  if (w.holding) return [{ to: TRAY }, { grip: 0 }];
  const segs: Seg[] = [];
  if (w.g === 1) segs.push({ grip: 0 });
  for (const q of WAY_OVER) if (q[0] < w.p[0] - 1e-6) segs.push({ to: q });
  segs.push({ to: w.bowl }, { grip: 1 }, { to: TRAY }, { grip: 0 });
  return segs;
}

export type ChunkStep = { p: P; a: Act; t: number; blind: boolean; bowl: P };
export type ChunkRun = { steps: ChunkStep[]; end: P; decided: number[]; airGrasp: number[]; done: number; bowlEnd: P };

/** Run the demonstrator's plan, but only look at the picture every k steps; in between, play the stored actions.
 *  `push` moves the bowl just before the picture of step PUSH_T: true moves it to PUSHED, a point moves it there. */
export function chunkRun(k: number, push: boolean | P, maxT = 90): ChunkRun {
  const w: World = { p: [START[0], START[1]], g: 0, holding: false, bowl: [LEFT[0], LEFT[1]] };
  const to: P | null = push === true ? PUSHED : push === false ? null : push;
  let queue: Act[] = [];
  let last = -1;
  const steps: ChunkStep[] = [], decided: number[] = [], airGrasp: number[] = [];
  let done = -1;
  for (let t = 0; t < maxT; t++) {
    if (to && t === PUSH_T && !w.holding) w.bowl = [to[0], to[1]];
    if (t % k === 0) {
      queue = rollout(w.p, planFrom(w), w.g).steps.slice(0, k).map((s) => s.a);
      decided.push(t);
      last = t;
    }
    const a = queue.shift() ?? { dx: 0, dy: 0, g: w.g };
    steps.push({ p: [w.p[0], w.p[1]], a, t, blind: Boolean(to) && t >= PUSH_T && last < PUSH_T, bowl: [w.bowl[0], w.bowl[1]] });
    const before = w.g;
    w.p = [w.p[0] + a.dx, w.p[1] + a.dy];
    w.g = a.g;
    if (w.holding) w.bowl = [w.p[0], w.p[1]];
    if (before === 0 && w.g === 1) {
      if (Math.hypot(w.p[0] - w.bowl[0], w.p[1] - w.bowl[1]) < 0.5) w.holding = true;
      else airGrasp.push(t);
    }
    if (before === 1 && w.g === 0 && w.holding) {
      w.holding = false;
      if (Math.hypot(w.p[0] - TRAY[0], w.p[1] - TRAY[1]) < 0.5) { done = t + 1; break; }
    }
  }
  return { steps, end: w.p, decided, airGrasp, done, bowlEnd: w.bowl };
}

/* ---- 05 · flow matching: noise becomes one whole chunk of 16 actions ---- */

export const H = 16;
const chunkOf = (r: Run) => r.steps.slice(BRANCH_AT, BRANCH_AT + H).flatMap((s) => [s.a.dx, s.a.dy]);
export const MU_OVER = chunkOf(OVER);
export const MU_UNDER = chunkOf(UNDER);
export const MU_MEAN = MU_OVER.map((v, i) => (v + MU_UNDER[i]) / 2);
export const S_DATA = 0.05;     // spread of the demonstrations around each way, hand-set
export const FLOW_STEPS = 10;

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-12))) * Math.cos(2 * Math.PI * r());
export const noiseChunk = (seed: number) => { const r = mulberry(seed * 7919 + 17); return Array.from({ length: 2 * H }, () => gauss(r)); };

/** The exact velocity for x_τ = (1 − τ)·ε + τ·A with A from two equally likely ways (each with spread S_DATA):
 *  the average of (A − ε) over everything that could have produced x at time τ. A trained network approximates this. */
export function velocity(x: number[], tau: number): { v: number[]; wOver: number } {
  const s2 = S_DATA * S_DATA, V = (1 - tau) ** 2 + tau * tau * s2, c = (tau * s2 - (1 - tau)) / V;
  const d2 = (mu: number[]) => x.reduce((s, xi, i) => s + (xi - tau * mu[i]) ** 2, 0);
  const lo = -d2(MU_OVER) / (2 * V), lu = -d2(MU_UNDER) / (2 * V), m = Math.max(lo, lu);
  const wo = Math.exp(lo - m), wu = Math.exp(lu - m), wOver = wo / (wo + wu);
  const v = x.map((xi, i) => wOver * (MU_OVER[i] + c * (xi - tau * MU_OVER[i])) + (1 - wOver) * (MU_UNDER[i] + c * (xi - tau * MU_UNDER[i])));
  return { v, wOver };
}

export type FlowSample = { xs: number[][]; w: number[]; over: boolean };
/** Ten Euler steps from noise at τ = 0 to a chunk at τ = 1. xs[j] is the chunk after j steps. */
export function flowSample(seed: number): FlowSample {
  let x = noiseChunk(seed);
  const xs = [x], w: number[] = [];
  for (let j = 0; j < FLOW_STEPS; j++) {
    const { v, wOver } = velocity(x, j / FLOW_STEPS);
    w.push(wOver);
    x = x.map((xi, i) => xi + v[i] / FLOW_STEPS);
    xs.push(x);
  }
  const dySum = x.reduce((s, v, i) => (i % 2 ? s + v : s), 0);
  return { xs, w, over: dySum > 0 };
}
export const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
export const FLOWS = SEEDS.map(flowSample);
/** A chunk of actions drawn as the path it would drive from the fork. */
export function chunkPath(x: number[], from: P = BRANCH): P[] {
  const out: P[] = [[from[0], from[1]]];
  for (let i = 0; i < H; i++) { const q = out[out.length - 1]; out.push([q[0] + x[2 * i], q[1] + x[2 * i + 1]]); }
  return out;
}
export const firstHit = (path: P[]) => path.findIndex(hitsPot);

/* ---- 06 · FAST: a chunk of one action number, rewritten as cosine coefficients ---- */

/** Δy over eight steps of a smooth turn at a high control rate, hand-set. */
export const SIG = [0, 0.15, 0.4, 0.7, 0.95, 1.1, 1.18, 1.2];
export function dct(x: number[]) {
  const n = x.length;
  return x.map((_, k) => Math.sqrt((k === 0 ? 1 : 2) / n) * x.reduce((s, v, i) => s + v * Math.cos((Math.PI * (2 * i + 1) * k) / (2 * n)), 0));
}
export function idct(c: number[]) {
  const n = c.length;
  return c.map((_, i) => c.reduce((s, v, k) => s + Math.sqrt((k === 0 ? 1 : 2) / n) * v * Math.cos((Math.PI * (2 * i + 1) * k) / (2 * n)), 0));
}
export const GAMMAS = [1, 10, 100];   // FAST uses 10 by default
export const SIG_DCT = dct(SIG);
export function fastQuant(gamma: number) {
  const q = SIG_DCT.map((v) => Math.round(v * gamma));
  const rec = idct(q.map((v) => v / gamma));
  const err = Math.max(...rec.map((v, i) => Math.abs(v - SIG[i])));
  return { q, rec, err, nonzero: q.filter((v) => v !== 0).length };
}
export const NAIVE_TOK = SIG.map((v) => binOf(v));
export const NAIVE_DIFF = NAIVE_TOK.slice(1).map((v, i) => v - NAIVE_TOK[i]);

/* ---- 07 · what each way of writing actions costs for one second of control in the toy ---- */

export type Method = { key: "reg" | "tok" | "flow" | "fast"; reads: number; calls: number };
/** reads: times per second the big model reads a new picture; calls: further passes per second (token steps or flow steps). */
export const METHODS: Method[] = [
  { key: "reg", reads: HZ, calls: 0 },
  { key: "tok", reads: HZ, calls: HZ * 3 },
  { key: "flow", reads: 1, calls: FLOW_STEPS },
  { key: "fast", reads: 1, calls: 3 * fastQuant(10).nonzero },
];

/* ==================================================================== */
/* Essay figures: the same scene, with the extra arithmetic they need.   */
/* ==================================================================== */

/** 01 · one demonstration is one training pair per step. */
export const PAIRS = OVER.steps.length;

/** 02 · keep giving the same answer from `from` for n steps; where does the gripper go, and does it touch the 뚝배기? */
export function repeatPath(from: P, a: { dx: number; dy: number }, n = 9): { path: P[]; hit: number } {
  const path: P[] = [[from[0], from[1]]];
  for (let i = 0; i < n; i++) {
    const q = path[path.length - 1], nq: P = [q[0] + a.dx, q[1] + a.dy];
    path.push(nq);
    if (hitsPot(nq)) return { path, hit: i + 1 };
  }
  return { path, hit: -1 };
}
/** The floor of the squared-error bowl: what is left at the mean, half the squared gap between the two answers. */
export const MSE_FLOOR = mseVsDemos(A_MEAN);

/** 03 · bin counts the reader can slide through, and the token row of the answer at the fork. */
export const BIN_STEPS = [4, 8, 16, 32, 64, 128, 256];
export const GRIP_TOK = (n = BINS) => [0, n - 1];

/** 04 · the chance of staying on the demonstrations for every chunk size from 1 to the whole task. */
export const STAY_CURVE = Array.from({ length: PAIRS }, (_, i) => stayOn(decisions(PAIRS, i + 1)));
export const runTime = (steps: number) => steps / HZ;

/** 05 · more noise draws for the picture of the flow; the over/under axis of a chunk; the exact density along it. */
export const MANY = Array.from({ length: 40 }, (_, i) => flowSample(101 + i));
const D_HALF = MU_OVER.map((v, i) => (v - MU_UNDER[i]) / 2);
const D_NORM2 = D_HALF.reduce((s, v) => s + v * v, 0);
/** Position of a chunk on the axis from the under-way (−1) through the mean (0) to the over-way (+1). */
export const sideOf = (x: number[]) => x.reduce((s, v, i) => s + v * D_HALF[i], 0) / D_NORM2;
/** Spread of sideOf(x_τ) around ±τ: the noise left at τ, projected on the axis. */
export const sideSd = (tau: number) => Math.sqrt((1 - tau) ** 2 + tau * tau * S_DATA * S_DATA) / Math.sqrt(D_NORM2);
/** Exact density of sideOf(x_τ) when x_τ = (1 − τ)ε + τA and A is one of the two ways with equal chance. */
export function sideDensity(c: number, tau: number) {
  const s = sideSd(tau), g = (m: number) => Math.exp(-((c - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
  return 0.5 * g(tau) + 0.5 * g(-tau);
}
/** The τ after which that density has two peaks (an equal mixture of two Gaussians splits when the gap exceeds 2 sd). */
export const SPLIT_TAU = (() => { let lo = 0, hi = 1; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (m > sideSd(m)) hi = m; else lo = m; } return (lo + hi) / 2; })();
/** A sample's chunk at any τ: Euler moves in a straight line between its ten steps. */
export function flowAt(s: FlowSample, tau: number) {
  const u = Math.max(0, Math.min(1, tau)) * FLOW_STEPS, j = Math.min(FLOW_STEPS - 1, Math.floor(u)), f = u - j;
  return s.xs[j].map((v, i) => v + (s.xs[j + 1][i] - v) * f);
}
/** Training mixes one noise chunk and one demonstration chunk on a straight line; the target velocity is A − ε. */
export const mixChunk = (eps: number[], A: number[], tau: number) => eps.map((e, i) => (1 - tau) * e + tau * A[i]);
export const TRAIN_EPS = noiseChunk(179);   // a draw whose path wanders away from both demonstrations

/** 06 · the same smooth turn recorded at a faster control rate (monotone cubic through the eight hand-set values). */
export function resampleSig(n: number): number[] {
  const m = SIG.length - 1, h = 1 / m;
  const d = SIG.slice(1).map((v, i) => (v - SIG[i]) / h);
  const tg = SIG.map((_, i) => (i === 0 ? d[0] : i === m ? d[m - 1] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return Array.from({ length: n }, (_, j) => {
    const s = n === 1 ? 0 : j / (n - 1), i = Math.min(m - 1, Math.floor(s / h)), u = (s - i * h) / h;
    const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
    return h00 * SIG[i] + h10 * h * tg[i] + h01 * SIG[i + 1] + h11 * h * tg[i + 1];
  });
}
export const RATES = [8, 16, 32, 64];
export function naiveTokens(n: number) {
  const v = resampleSig(n), tok = v.map((x) => binOf(x)), diff = tok.slice(1).map((x, i) => x - tok[i]);
  return { v, tok, diff, maxDiff: Math.max(...diff), zeroDiff: diff.filter((x) => x === 0).length };
}
/** Keep only the first K cosine waves and rewrite the chunk. */
export function partialSum(K: number) {
  const rec = idct(SIG_DCT.map((c, k) => (k < K ? c : 0)));
  return { rec, err: Math.max(...rec.map((v, i) => Math.abs(v - SIG[i]))) };
}
/** One cosine wave of the DCT, evaluated on a fine grid between the eight samples (x from −0.5 to 7.5). */
export const basis = (k: number, x: number) => Math.sqrt((k === 0 ? 1 : 2) / SIG.length) * Math.cos((Math.PI * (2 * x + 1) * k) / (2 * SIG.length));
export const GAMMA_STEPS = [1, 2, 5, 10, 20, 50, 100];

/** 07 · one second of control in the toy: forward passes of the big model (and how many of them read a new picture), small passes. */
export type Cost = { key: Method["key"]; big: number; reads: number; small: number; hitsPot: boolean };
export const COSTS: Cost[] = [
  { key: "reg", big: HZ, reads: HZ, small: 0, hitsPot: true },
  { key: "tok", big: HZ * 3, reads: HZ, small: 0, hitsPot: false },
  { key: "flow", big: 1, reads: 1, small: FLOW_STEPS, hitsPot: false },
  { key: "fast", big: 3 * fastQuant(10).nonzero, reads: 1, small: 0, hitsPot: false },
];
