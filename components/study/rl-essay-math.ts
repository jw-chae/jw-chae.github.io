/** Arithmetic behind the RL study scenes. One 5 × 5 국밥집 floor seen from above: a serving robot picks up a bowl at the
 *  kitchen pass on the left, the customer's table is on the right, a boiling stock pot sits right in front of the table,
 *  and three other tables block cells. Broth on the floor makes the wheels slip: an intended move goes through with
 *  probability 1 − slip and veers left or right with slip / 2 each.
 *  Every number the chapter quotes is computed here with seeded random numbers, so node reproduces it. Import-free. */

/* ------------------------------------------------------------------ */
/* The floor                                                           */
/* ------------------------------------------------------------------ */

export const ROWS = 5, COLS = 5, NS = ROWS * COLS, NA = 4;
/** "." floor, "#" another table, "S" the kitchen pass (start), "D" the customer's table (+1, ends), "P" the stock pot (−1, ends). Row 0 is the top.
 *  The names DOCK and PIT are kept from the code's first version. */
export const LAYOUT = [
  ".....",
  ".##..",
  "S..PD",
  ".#...",
  ".....",
];
export const cellAt = (s: number) => LAYOUT[Math.floor(s / COLS)][s % COLS];
export const rc = (s: number): [number, number] => [Math.floor(s / COLS), s % COLS];
export const idx = (r: number, c: number) => r * COLS + c;
export const START = idx(2, 0), DOCK = idx(2, 4), PIT = idx(2, 3);
export const isWall = (s: number) => cellAt(s) === "#";
export const isTerm = (s: number) => s === DOCK || s === PIT;
export const STATES = Array.from({ length: NS }, (_, s) => s).filter((s) => !isWall(s));
export const LIVE = STATES.filter((s) => !isTerm(s));
const LIVE_SET = new Set(LIVE);
export const isLive = (s: number) => LIVE_SET.has(s);
/** Actions: 0 up, 1 right, 2 down, 3 left. */
export const DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1];
export const GAMMA = 0.9, SLIP = 0.2, PEN = -0.5, TMAX = 40;

export type World = { gamma: number; slip: number; pen: number; penCell: number | null };
export const WORLD: World = { gamma: GAMMA, slip: SLIP, pen: PEN, penCell: null };

/** Where an intended move lands if it goes through: into a table or off the floor means staying put. */
export function move(s: number, a: number) {
  const [r, c] = rc(s), nr = r + DR[a], nc = c + DC[a];
  if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) return s;
  const n = idx(nr, nc);
  return isWall(n) ? s : n;
}
export type Out = { p: number; s2: number; dir: number };
/** p(s' | s, a): the intended move, or a slip to either side. Outcomes that land on the same cell are merged. */
export function trans(s: number, a: number, slip: number): Out[] {
  const out: Out[] = [];
  const add = (p: number, b: number) => {
    if (p <= 0) return;
    const s2 = move(s, b), o = out.find((x) => x.s2 === s2);
    if (o) o.p += p; else out.push({ p, s2, dir: b });
  };
  add(1 - slip, a); add(slip / 2, (a + 1) % 4); add(slip / 2, (a + 3) % 4);
  return out;
}
/** The three raw outcomes of a move (intended, veer right, veer left), not merged: for drawing arrows. */
export const outcomes = (s: number, a: number, slip: number) =>
  [[a, 1 - slip], [(a + 1) % 4, slip / 2], [(a + 3) % 4, slip / 2]].map(([b, p]) => ({ dir: b, p, s2: move(s, b) }));
/** Reward for arriving at s2. */
export const reward = (s2: number, w: World) => (s2 === DOCK ? 1 : s2 === PIT ? -1 : s2 === w.penCell ? w.pen : 0);

/* ------------------------------------------------------------------ */
/* Random numbers                                                      */
/* ------------------------------------------------------------------ */

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** One real step of the world: which way the wheels actually went (0 = as intended, 1 / 2 = veered), and where that lands. */
export function sampleMove(s: number, a: number, slip: number, u: number) {
  const p0 = 1 - slip, dir = u < p0 ? a : u < p0 + slip / 2 ? (a + 1) % 4 : (a + 3) % 4;
  return { s2: move(s, dir), dir, slipped: dir !== a };
}
export const sampleStep = (s: number, a: number, w: World, u: number) => {
  const p0 = 1 - w.slip;
  return move(s, u < p0 ? a : u < p0 + w.slip / 2 ? (a + 1) % 4 : (a + 3) % 4);
};
export const pick = (p: number[], u: number) => { let acc = 0; for (let i = 0; i < p.length; i++) { acc += p[i]; if (u < acc) return i; } return p.length - 1; };

/* ------------------------------------------------------------------ */
/* Values: Bellman backups and value iteration                         */
/* ------------------------------------------------------------------ */

/** Q(s, a) = Σ p(s'|s,a) [ r(s') + γ V(s') ], with V = 0 at the table and the pot (the episode ends). */
export function qOf(V: number[], s: number, a: number, w: World) {
  let q = 0;
  for (const o of trans(s, a, w.slip)) q += o.p * (reward(o.s2, w) + (isTerm(o.s2) ? 0 : w.gamma * V[o.s2]));
  return q;
}
export const qRow = (V: number[], s: number, w: World) => [0, 1, 2, 3].map((a) => qOf(V, s, a, w));
export const argmax = (v: number[]) => { let b = 0; for (let i = 1; i < v.length; i++) if (v[i] > v[b] + 1e-12) b = i; return b; };

/** Value iteration from V = 0: the whole history V_0 .. V_K (synchronous sweeps). */
export function valueIteration(w: World, K = 60): number[][] {
  const hist: number[][] = [new Array(NS).fill(0)];
  for (let k = 0; k < K; k++) {
    const V = hist[hist.length - 1], N = new Array(NS).fill(0);
    for (const s of LIVE) N[s] = Math.max(...qRow(V, s, w));
    hist.push(N);
  }
  return hist;
}
export const vStar = (w: World, K = 200) => { const h = valueIteration(w, K); return h[h.length - 1]; };
export const qTable = (V: number[], w: World) => Array.from({ length: NS }, (_, s) => (isLive(s) ? qRow(V, s, w) : [0, 0, 0, 0]));
export const greedyPolicy = (V: number[], w: World) => Array.from({ length: NS }, (_, s) => (isLive(s) ? argmax(qRow(V, s, w)) : -1));
/** The route a deterministic policy plans if no wheel ever slips. */
export function plannedRoute(pol: number[], from = START, max = 20): number[] {
  const path = [from];
  let s = from;
  for (let i = 0; i < max && !isTerm(s); i++) {
    const n = move(s, pol[s]);
    if (n === s || path.includes(n)) { if (n !== s) path.push(n); break; }
    s = n; path.push(s);
  }
  return path;
}

/* ------------------------------------------------------------------ */
/* Exact value of a stochastic policy (solve (I − γ P_π) V = r_π)      */
/* ------------------------------------------------------------------ */

export type Pol = number[][];   // pi[s][a]
function solve(A: number[][], n: number) {
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    const tmp = A[c]; A[c] = A[p]; A[p] = tmp;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      if (f !== 0) for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k];
    }
  }
  return A.map((row, i) => row[n] / row[i]);
}
export function evalPolicy(pi: Pol, w: World, rew: (s2: number) => number = (s2) => reward(s2, w)): number[] {
  const n = LIVE.length, pos = new Map(LIVE.map((s, i) => [s, i]));
  const A = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  LIVE.forEach((s, i) => {
    A[i][i] += 1;
    for (let a = 0; a < NA; a++) {
      const pa = pi[s][a];
      if (pa === 0) continue;
      for (const o of trans(s, a, w.slip)) {
        A[i][n] += pa * o.p * rew(o.s2);
        if (!isTerm(o.s2)) A[i][pos.get(o.s2)!] -= w.gamma * pa * o.p;
      }
    }
  });
  const x = solve(A, n), V = new Array(NS).fill(0);
  LIVE.forEach((s, i) => { V[s] = x[i]; });
  return V;
}
/** Discounted visits d(s) = Σ_t γ^t P(s_t = s) when starting at `from`. */
export function discVisits(pi: Pol, w: World, from = START): number[] {
  const n = LIVE.length, pos = new Map(LIVE.map((s, i) => [s, i]));
  const A = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  LIVE.forEach((s, i) => { A[i][i] += 1; if (s === from) A[i][n] = 1; });
  LIVE.forEach((s, j) => {
    for (let a = 0; a < NA; a++) for (const o of trans(s, a, w.slip)) {
      if (!isTerm(o.s2)) A[pos.get(o.s2)!][j] -= w.gamma * pi[s][a] * o.p;
    }
  });
  const x = solve(A, n), d = new Array(NS).fill(0);
  LIVE.forEach((s, i) => { d[s] = x[i]; });
  return d;
}
export const qPolicy = (pi: Pol, w: World) => { const V = evalPolicy(pi, w); return qTable(V, w); };
export const uniformPol = (): Pol => Array.from({ length: NS }, () => [0.25, 0.25, 0.25, 0.25]);
export const detPol = (pol: number[]): Pol => pol.map((a) => [0, 1, 2, 3].map((b) => (b === a ? 1 : 0)));
export function softmax(z: number[]) {
  let m = -Infinity;
  for (let i = 0; i < z.length; i++) if (z[i] > m) m = z[i];
  const e = new Array(z.length);
  let t = 0;
  for (let i = 0; i < z.length; i++) { e[i] = Math.exp(z[i] - m); t += e[i]; }
  for (let i = 0; i < z.length; i++) e[i] /= t;
  return e as number[];
}
export const polOf = (theta: number[][]): Pol => theta.map((z) => softmax(z));
export const zeros = () => Array.from({ length: NS }, () => [0, 0, 0, 0]);
export const jOf = (theta: number[][], w = WORLD) => evalPolicy(polOf(theta), w)[START];

/* ------------------------------------------------------------------ */
/* Episodes                                                            */
/* ------------------------------------------------------------------ */

export type Ep = { s: number[]; a: number[]; r: number[]; end: "dock" | "pit" | "time" };
export function runEpisode(pi: Pol, w: World, R: () => number, from = START, tmax = TMAX): Ep {
  const ep: Ep = { s: [], a: [], r: [], end: "time" };
  let s = from;
  for (let t = 0; t < tmax; t++) {
    const a = pick(pi[s], R()), s2 = sampleStep(s, a, w, R());
    ep.s.push(s); ep.a.push(a); ep.r.push(reward(s2, w));
    s = s2;
    if (s === DOCK) { ep.end = "dock"; break; }
    if (s === PIT) { ep.end = "pit"; break; }
  }
  ep.s.push(s);
  return ep;
}
/** G_t = r_{t+1} + γ r_{t+2} + ... for every t of an episode. */
export function returns(r: number[], gamma: number) {
  const G = new Array(r.length).fill(0);
  let g = 0;
  for (let t = r.length - 1; t >= 0; t--) { g = r[t] + gamma * g; G[t] = g; }
  return G;
}
const memo = <T>(f: () => T) => { let v: T | undefined; return () => (v === undefined ? (v = f()) : v); };

/* ------------------------------------------------------------------ */
/* 01 · Whose data: where three policies take the robot                 */
/* ------------------------------------------------------------------ */

export const V_STAR = memo(() => vStar(WORLD));
export const POL_STAR = memo(() => greedyPolicy(V_STAR(), WORLD));
export const RIGHT_ONLY: number[] = Array.from({ length: NS }, () => 1);
export type Visits = { frac: number[]; dock: number; pit: number; time: number; trails: number[][]; meanG: number };
export const VISIT_N = 1000;
export function visits(pi: Pol, seed: number, n = VISIT_N): Visits {
  const R = rng(seed), cnt = new Array(NS).fill(0), trails: number[][] = [];
  let dock = 0, pit = 0, time = 0, G = 0;
  for (let i = 0; i < n; i++) {
    const ep = runEpisode(pi, WORLD, R);
    new Set(ep.s).forEach((s) => { cnt[s]++; });
    if (ep.end === "dock") dock++; else if (ep.end === "pit") pit++; else time++;
    G += returns(ep.r, GAMMA)[0] ?? 0;
    if (i < 12) trails.push(ep.s);
  }
  return { frac: cnt.map((c) => c / n), dock: dock / n, pit: pit / n, time: time / n, trails, meanG: G / n };
}
export const VISITS = memo(() => [visits(uniformPol(), 7), visits(detPol(RIGHT_ONLY), 7), visits(detPol(POL_STAR()), 7)]);

/* ------------------------------------------------------------------ */
/* 02 · Return and discount: the short route against the detour         */
/* ------------------------------------------------------------------ */

/** The route planned on a floor that never slips (short, past the pot) and the one planned with slip 0.2 (the detour). */
export const POL_SHORT = memo(() => { const w = { ...WORLD, slip: 0 }; return greedyPolicy(vStar(w), w); });
export const POL_DETOUR = memo(() => POL_STAR());
/** Expected return from the start of each fixed route-following policy on the slippery floor, for γ on a grid. */
export const GAMMAS = Array.from({ length: 51 }, (_, i) => 0.5 + i * 0.0098);
export const ROUTE_VALUES = memo(() => GAMMAS.map((gamma) => {
  const w = { ...WORLD, gamma };
  return [evalPolicy(detPol(POL_SHORT()), w)[START], evalPolicy(detPol(POL_DETOUR()), w)[START]];
}));
export const routeValueAt = (gamma: number) => {
  const w = { ...WORLD, gamma };
  return [evalPolicy(detPol(POL_SHORT()), w)[START], evalPolicy(detPol(POL_DETOUR()), w)[START]];
};
/** γ where the detour starts to beat the short route (bisection on the exact values). */
export const GAMMA_CROSS = memo(() => {
  let lo = 0.5, hi = 0.99;
  const d = (g: number) => { const v = routeValueAt(g); return v[1] - v[0]; };
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (d(m) > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
});
/** Three single episodes to discount by hand: the short route that made it, the short route that slipped into the pot, the detour. */
export const EPISODES_3 = [
  { name: "short", path: [idx(2, 0), idx(2, 1), idx(2, 2), idx(3, 2), idx(3, 3), idx(3, 4), DOCK], r: [0, 0, 0, 0, 0, 1] },
  { name: "fall", path: [idx(2, 0), idx(2, 1), idx(2, 2), idx(3, 2), idx(3, 3), PIT], r: [0, 0, 0, 0, -1] },
  { name: "detour", path: [idx(2, 0), idx(1, 0), idx(0, 0), idx(0, 1), idx(0, 2), idx(0, 3), idx(0, 4), idx(1, 4), DOCK], r: [0, 0, 0, 0, 0, 0, 0, 1] },
];
export const returnOf = (r: number[], gamma: number) => returns(r, gamma)[0];
/** Probability that a policy started at S ends at the pot (γ = 1, reward 1 for the pot only). */
export const pitProb = (pi: Pol, slip = SLIP) => evalPolicy(pi, { ...WORLD, slip, gamma: 1 }, (s2) => (s2 === PIT ? 1 : 0))[START];

/* ------------------------------------------------------------------ */
/* 04 · Q-learning from sampled transitions                             */
/* ------------------------------------------------------------------ */

export const Q_ALPHA = 0.2, Q_EPS = [0, 0.1, 0.3], Q_SEEDS = 10, Q_EPISODES = 1000, Q_EVERY = 10;
const max4 = (q: number[]) => { let m = q[0]; for (let i = 1; i < 4; i++) if (q[i] > m) m = q[i]; return m; };
/** The action with the largest Q; ties broken at random (u picks among the tied ones in order). */
function greedyTie(q: number[], u: number) {
  const m = max4(q);
  let n = 0;
  for (let a = 0; a < 4; a++) if (q[a] >= m - 1e-12) n++;
  let j = Math.floor(u * n);
  for (let a = 0; a < 4; a++) if (q[a] >= m - 1e-12) { if (j === 0) return a; j--; }
  return 0;
}
export type TdStep = { ep: number; s: number; a: number; explore: boolean; s2: number; r: number; before: number; target: number; after: number; next: number };
export type QRun = { curve: number[]; snaps: number[][][]; firstDock: number; log: TdStep[] };
/** Q-learning with ε-greedy behaviour; random tie-breaks while Q is still flat. Keeps a step log of the first `logEps` episodes. */
export function qLearn(seed: number, eps: number, alpha = Q_ALPHA, episodes = Q_EPISODES, every = Q_EVERY, keepSnaps = false, logEps = 0): QRun {
  const R = rng(seed), Q = zeros(), curve: number[] = [], snaps: number[][][] = [], log: TdStep[] = [];
  let firstDock = -1;
  for (let e = 0; e <= episodes; e++) {
    if (e % every === 0) {
      curve.push(evalPolicy(detPol(Q.map((q) => argmax(q))), WORLD)[START]);
      if (keepSnaps) snaps.push(Q.map((q) => q.slice()));
    }
    if (e === episodes) break;
    let s = START;
    for (let t = 0; t < TMAX; t++) {
      const explore = R() < eps;
      const a = explore ? Math.floor(R() * 4) : greedyTie(Q[s], R());
      const s2 = sampleStep(s, a, WORLD, R()), r = reward(s2, WORLD);
      const next = isTerm(s2) ? 0 : max4(Q[s2]);
      const target = r + GAMMA * next, before = Q[s][a];
      Q[s][a] += alpha * (target - Q[s][a]);
      if (e < logEps) log.push({ ep: e, s, a, explore, s2, r, before, target, after: Q[s][a], next });
      s = s2;
      if (s === DOCK && firstDock < 0) firstDock = e;
      if (isTerm(s)) break;
    }
  }
  return { curve, snaps, firstDock, log };
}
/** The step log behind the one-update figure: seed 3, ε = 0.3, the first 30 episodes. */
export const TD_LOG = memo(() => qLearn(3, 0.3, Q_ALPHA, 30, 30, false, 30).log);
export const Q_SHOW_SEED = 7;
export const Q_RUNS = memo(() => Q_EPS.map((eps) => Array.from({ length: Q_SEEDS }, (_, i) => qLearn(i + 1, eps, Q_ALPHA, Q_EPISODES, Q_EVERY, i + 1 === Q_SHOW_SEED))));
export const Q_FOUND = 0.35;   // a greedy policy worth at least this from the start follows one of the two detours

/* ------------------------------------------------------------------ */
/* 05 · 06 · Policy gradient: REINFORCE, baselines, actor–critic        */
/* ------------------------------------------------------------------ */

export const PG_LR = 2, PG_LR_V = 0.1, PG_EPISODES = 1000, PG_EVERY = 10, PG_SEEDS = 10, PG_SHOW_SEED = 3, PG_SNAP_EP = 350;
export type PgMethod = "rf" | "rfb" | "ac";
export type PgRun = { curve: number[]; snaps: number[][][] };
/** Tabular softmax policy trained episode by episode. rf: REINFORCE with G_t; rfb: G_t − V(s_t) with a Monte-Carlo critic;
 *  ac: one-step actor–critic with the TD error. All three keep the γ^t factor. */
export function trainPg(method: PgMethod, seed: number, episodes = PG_EPISODES, lr = PG_LR, every = PG_EVERY, keepSnaps = false): PgRun {
  const R = rng(seed), th = zeros(), V = new Array(NS).fill(0), curve: number[] = [], snaps: number[][][] = [];
  for (let e = 0; e <= episodes; e++) {
    if (e % every === 0) {
      curve.push(jOf(th));
      if (keepSnaps) snaps.push(th.map((r) => r.slice()));
    }
    if (e === episodes) break;
    const pi = polOf(th), ep = runEpisode(pi, WORLD, R), G = returns(ep.r, GAMMA);
    let disc = 1;
    for (let t = 0; t < ep.a.length; t++) {
      const s = ep.s[t], a = ep.a[t], p = pi[s];
      let wgt: number;
      if (method === "rf") wgt = G[t];
      else if (method === "rfb") { wgt = G[t] - V[s]; V[s] += PG_LR_V * (G[t] - V[s]); }
      else { const s2 = ep.s[t + 1], d = ep.r[t] + (isTerm(s2) ? 0 : GAMMA * V[s2]) - V[s]; V[s] += PG_LR_V * d; wgt = d; }
      for (let b = 0; b < NA; b++) th[s][b] += lr * disc * wgt * ((b === a ? 1 : 0) - p[b]);
      disc *= GAMMA;
    }
  }
  return { curve, snaps };
}
export const PG_SHOW = memo(() => trainPg("rf", PG_SHOW_SEED, PG_EPISODES, PG_LR, PG_EVERY, true));
export const PG_RUNS = memo(() => (["rf", "rfb", "ac"] as PgMethod[]).map((m) => Array.from({ length: PG_SEEDS }, (_, i) => trainPg(m, i + 1).curve)));
/** How often a curve slides back by more than 0.05 between two checkpoints 10 episodes apart. */
export const dips = (c: number[]) => c.reduce((n, v, i) => n + (i > 0 && c[i - 1] - v > 0.05 ? 1 : 0), 0);

/** The policy REINFORCE (seed 3) holds after 350 episodes: the scene of the gradient cloud, GAE and the step-size slice. */
export const SNAP = memo(() => {
  const th = PG_SHOW().snaps[PG_SNAP_EP / PG_EVERY];
  const pi = polOf(th), V = evalPolicy(pi, WORLD), Q = qTable(V, WORLD), d = discVisits(pi, WORLD);
  return { th, pi, V, Q, d };
});
/** True gradient of J with respect to the four logits of the start cell: d(S) π(b|S) (Q(S,b) − V(S)). */
export const TRUE_GRAD = memo(() => {
  const { pi, V, Q, d } = SNAP();
  return [0, 1, 2, 3].map((b) => d[START] * pi[START][b] * (Q[START][b] - V[START]));
});
export type Push = { g: number[]; gb: number[]; a0: number; G0: number };
/** One sampled REINFORCE estimate per episode, restricted to the start cell's logits: Σ_{t: s_t = S} γ^t (G_t − b) (e_{a_t} − π_S). */
export function pushes(n: number, seed = 99): Push[] {
  const { pi, V } = SNAP(), R = rng(seed), out: Push[] = [];
  for (let i = 0; i < n; i++) {
    const ep = runEpisode(pi, WORLD, R, START, 200), G = returns(ep.r, GAMMA), g = [0, 0, 0, 0], gb = [0, 0, 0, 0];
    let disc = 1;
    for (let t = 0; t < ep.a.length; t++) {
      if (ep.s[t] === START) for (let b = 0; b < NA; b++) {
        const x = (b === ep.a[t] ? 1 : 0) - pi[START][b];
        g[b] += disc * G[t] * x; gb[b] += disc * (G[t] - V[START]) * x;
      }
      disc *= GAMMA;
    }
    out.push({ g, gb, a0: ep.a[0], G0: G[0] });
  }
  return out;
}
export const CLOUD_N = 4000;
export const CLOUD = memo(() => pushes(CLOUD_N));
/** Each episode's vote on the start cell's "up" logit (the first of the four components), with or without the baseline. */
export const vote = (p: Push, base: boolean) => (base ? p.gb[0] : p.g[0]);
export function cloudStats(ps: Push[], base: boolean) {
  const tg = TRUE_GRAD(), n = ps.length, xs = ps.map((p) => vote(p, base));
  const mean = xs.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  const agree = xs.filter((x) => x * tg[0] > 0).length / n;
  return { mean, sd, agree, need: (sd / tg[0]) ** 2 };
}
/** Among episodes whose first move was a given action: how many had a positive return, and how many beat V(S). */
export function firstMoveStats(a: number) {
  const { V } = SNAP(), ps = CLOUD().filter((p) => p.a0 === a);
  return { n: ps.length, pos: ps.filter((p) => p.G0 > 0).length / ps.length, above: ps.filter((p) => p.G0 > V[START]).length / ps.length };
}

/* GAE: the λ-return of the first move "up" from the start, with a critic trained by TD(0) for 50 episodes */
export const GAE_CRITIC_EPS = 50, GAE_N = 3000;
export const GAE = memo(() => {
  const { pi, Q } = SNAP(), Rc = rng(5), Vh = new Array(NS).fill(0);
  for (let e = 0; e < GAE_CRITIC_EPS; e++) {
    const ep = runEpisode(pi, WORLD, Rc);
    for (let t = 0; t < ep.a.length; t++) {
      const s = ep.s[t], s2 = ep.s[t + 1];
      Vh[s] += PG_LR_V * (ep.r[t] + (isTerm(s2) ? 0 : GAMMA * Vh[s2]) - Vh[s]);
    }
  }
  const Re = rng(77), deltas: number[][] = [];
  for (let i = 0; i < GAE_N; i++) {
    const ep = runEpisode(pi, WORLD, Re, START, 200);
    if (ep.a[0] !== 0) continue;
    deltas.push(ep.a.map((_, t) => { const s = ep.s[t], s2 = ep.s[t + 1]; return ep.r[t] + (isTerm(s2) ? 0 : GAMMA * Vh[s2]) - Vh[s]; }));
  }
  return { Vh, deltas, q: Q[START][0], vh: Vh[START] };
});
/** Estimates of Q(S, up) from each episode: V̂(S) + Σ (γλ)^l δ_l. */
export function lambdaReturns(lam: number) {
  const { deltas, vh } = GAE();
  return deltas.map((d) => { let A = 0, f = 1; for (const x of d) { A += f * x; f *= GAMMA * lam; } return vh + A; });
}
export function gaeStats(lam: number) {
  const { q } = GAE(), xs = lambdaReturns(lam), n = xs.length;
  const m = xs.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / n);
  return { bias: m - q, sd, rmse: Math.hypot(m - q, sd), mean: m };
}
export const LAMBDAS = Array.from({ length: 41 }, (_, i) => i / 40);

/* ------------------------------------------------------------------ */
/* 07 · Trust regions: how far one step may go, and PPO's clip          */
/* ------------------------------------------------------------------ */

/** KL(π_old ‖ π_new) averaged over cells, weighted by how often π_old visits them from the start. */
export function klVisited(piOld: Pol, piNew: Pol, d: number[]) {
  let k = 0, z = 0;
  for (const s of LIVE) {
    let v = 0;
    for (let a = 0; a < NA; a++) if (piOld[s][a] > 0) v += piOld[s][a] * Math.log(piOld[s][a] / piNew[s][a]);
    k += d[s] * v; z += d[s];
  }
  return k / z;
}
export const STEP_B = 8, STEP_BATCHES = 8, ETA_MAX = 320, TRPO_DELTA = 0.01;
/** Step sizes: 0, then geometric from 0.05 to 320 (KL grows like η² at first, so a geometric grid covers it evenly on a log axis). */
export const ETAS = [0, ...Array.from({ length: 80 }, (_, i) => 0.05 * Math.pow(ETA_MAX / 0.05, i / 79))];
/** For each of 8 batches of 8 episodes: the sampled gradient (with V^π as baseline), then along θ + η ĝ
 *  the true J, the KL from the old policy, and the local estimate L = J_old + Σ_s d_old(s) Σ_a π_new(a|s) A_old(s, a)
 *  (the surrogate TRPO maximizes: it trusts the old policy's visits and advantages). */
export const STEP_SLICES = memo(() => {
  const { th, pi, V, Q, d } = SNAP();
  return Array.from({ length: STEP_BATCHES }, (_, b) => {
    const R = rng(500 + b), gr = zeros();
    for (let k = 0; k < STEP_B; k++) {
      const ep = runEpisode(pi, WORLD, R), G = returns(ep.r, GAMMA);
      let disc = 1;
      for (let t = 0; t < ep.a.length; t++) {
        const s = ep.s[t], a = ep.a[t];
        for (let c = 0; c < NA; c++) gr[s][c] += (disc * (G[t] - V[s]) * ((c === a ? 1 : 0) - pi[s][c])) / STEP_B;
        disc *= GAMMA;
      }
    }
    const J: number[] = [], KL: number[] = [], L: number[] = [];
    for (const eta of ETAS) {
      const t2 = th.map((r, s) => r.map((v, a) => v + eta * gr[s][a])), p2 = polOf(t2);
      let l = V[START];
      for (const s of LIVE) for (let a = 0; a < NA; a++) l += d[s] * p2[s][a] * (Q[s][a] - V[s]);
      J.push(evalPolicy(p2, WORLD)[START]); KL.push(klVisited(pi, p2, d)); L.push(l);
    }
    return { gr, J, KL, L };
  });
});
/** The step size at which a batch's slice reaches a given KL (linear interpolation on the grid). */
export function etaAtKL(b: number, kl: number) {
  const K = STEP_SLICES()[b].KL, i = K.findIndex((x) => x > kl);
  if (i <= 0) return i === 0 ? 0 : ETA_MAX;
  const t = (kl - K[i - 1]) / (K[i] - K[i - 1]);
  return ETAS[i - 1] + t * (ETAS[i] - ETAS[i - 1]);
}
export const stepTheta = (b: number, eta: number) => { const { th } = SNAP(), gr = STEP_SLICES()[b].gr; return th.map((r, s) => r.map((v, a) => v + eta * gr[s][a])); };

/** One term of PPO's objective: min(r A, clip(r, 1 − ε, 1 + ε) A). */
export const clipTerm = (r: number, A: number, eps: number) => Math.min(r * A, Math.min(Math.max(r, 1 - eps), 1 + eps) * A);
/** Its slope in r: A where the unclipped term is the smaller one, 0 where the clip has taken over. */
export const clipSlope = (r: number, A: number, eps: number) => ((A > 0 && r > 1 + eps) || (A < 0 && r < 1 - eps) ? 0 : A);

export const PPO_B = 10, PPO_K = 10, PPO_LR = 100, PPO_ITERS = 60, PPO_EPS = 0.2, PPO_SEEDS = 10;
export type PpoRun = { curve: number[]; th: number[][]; ratioOut: number[] };
/** Collect 10 episodes, advantages from a Monte-Carlo critic, then 10 full-batch ascent steps on the surrogate, with or without the clip.
 *  ratioOut[i]: share of the batch whose ratio π/π_old left [0.8, 1.2] by the end of iteration i's epochs. */
export function ppoRun(seed: number, clip: boolean, iters = PPO_ITERS): PpoRun {
  const R = rng(seed), th = zeros(), V = new Array(NS).fill(0), curve = [jOf(th)], ratioOut: number[] = [];
  for (let it = 0; it < iters; it++) {
    const piOld = polOf(th), data: { s: number; a: number; A: number }[] = [];
    for (let b = 0; b < PPO_B; b++) {
      const ep = runEpisode(piOld, WORLD, R), G = returns(ep.r, GAMMA);
      for (let t = 0; t < ep.a.length; t++) data.push({ s: ep.s[t], a: ep.a[t], A: G[t] - V[ep.s[t]] });
      for (let t = 0; t < ep.a.length; t++) V[ep.s[t]] += PG_LR_V * (G[t] - V[ep.s[t]]);
    }
    const nd = data.length;
    for (let k = 0; k < PPO_K; k++) {
      const pi = polOf(th), gr = zeros();
      for (let i = 0; i < nd; i++) {
        const x = data[i], ps = pi[x.s], r = ps[x.a] / piOld[x.s][x.a];
        if (clip && ((x.A > 0 && r > 1 + PPO_EPS) || (x.A < 0 && r < 1 - PPO_EPS))) continue;
        const g = gr[x.s], c = r * x.A;
        for (let b = 0; b < NA; b++) g[b] += (c * ((b === x.a ? 1 : 0) - ps[b])) / nd;
      }
      for (const s of LIVE) for (let b = 0; b < NA; b++) th[s][b] += PPO_LR * gr[s][b];
    }
    const pi = polOf(th);
    ratioOut.push(data.filter((x) => Math.abs(pi[x.s][x.a] / piOld[x.s][x.a] - 1) > PPO_EPS).length / data.length);
    curve.push(jOf(th));
  }
  return { curve, th, ratioOut };
}
export const PPO_RUNS = memo(() => [false, true].map((clip) => Array.from({ length: PPO_SEEDS }, (_, i) => ppoRun(i + 1, clip))));
