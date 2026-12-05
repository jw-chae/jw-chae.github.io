/** Numbers behind the GNN essay figures: a 34-place broth supply network, message passing, a GCN and a GAT trained right here,
 *  Weisfeiler-Lehman colour refinement and a readout over two molecules. Import-free so node can run it.
 *  The essay tells the graph as 국밥 places (place 1 = 본점 kitchen, place 34 = 육수 공장, an edge = broth or goods passed
 *  between two places, the side = whose broth a place runs on). Its edges and sides are Zachary's karate club data unchanged,
 *  which the chapter says in a fold, so every number is that real graph's number. */

export type Mat = number[][];
export type V2 = [number, number];

/* ------------------------------------------------------------------ */
/* The running example                                                 */
/* ------------------------------------------------------------------ */

/** Zachary's karate club (W. W. Zachary, J. Anthropological Research 33(4), 1977): 34 members, 78 friendships seen outside the club.
 *  Edge list and the faction each member joined after the split come from networkx.karate_club_graph() (networkx 3.5), whose
 *  "club" attribute follows Zachary's data. Members are 0..33 here; the essay counts them 1..34 like the paper
 *  (member 1 = the instructor "Mr. Hi", member 34 = the administrator "John A."). */
export const N = 34;
export const EDGES: [number, number][] = [
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [0, 10], [0, 11], [0, 12], [0, 13], [0, 17], [0, 19], [0, 21], [0, 31],
  [1, 2], [1, 3], [1, 7], [1, 13], [1, 17], [1, 19], [1, 21], [1, 30], [2, 3], [2, 7], [2, 8], [2, 9], [2, 13], [2, 27], [2, 28], [2, 32],
  [3, 7], [3, 12], [3, 13], [4, 6], [4, 10], [5, 6], [5, 10], [5, 16], [6, 16], [8, 30], [8, 32], [8, 33], [9, 33], [13, 33], [14, 32], [14, 33],
  [15, 32], [15, 33], [18, 32], [18, 33], [19, 33], [20, 32], [20, 33], [22, 32], [22, 33], [23, 25], [23, 27], [23, 29], [23, 32], [23, 33],
  [24, 25], [24, 27], [24, 31], [25, 31], [26, 29], [26, 33], [27, 33], [28, 31], [28, 33], [29, 32], [29, 33], [30, 32], [30, 33], [31, 32],
  [31, 33], [32, 33],
];
/** 0 = went with Mr. Hi, 1 = stayed with John A. (networkx "Mr. Hi" / "Officer"). */
export const CLUB = [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
export const HI = 0;
export const JOHN = 33;
export const LABELED = [HI, JOHN];
export const UNLABELED = Array.from({ length: N }, (_, i) => i).filter((i) => i !== HI && i !== JOHN);

/** Drawing positions in 0..1 (y up): networkx spring_layout(k = 0.5, seed = 2), rotated so Mr. Hi's side sits on the left,
 *  then pushed apart to a minimum gap. Only for drawing. */
export const LAYOUT: V2[] = [
  [0.317, 0.487], [0.413, 0.406], [0.514, 0.362], [0.338, 0.316], [0.154, 0.646], [0.095, 0.771], [0.147, 0.847], [0.400, 0.226],
  [0.596, 0.532], [0.705, 0.043], [0.066, 0.610], [0.104, 0.390], [0.155, 0.198], [0.486, 0.483], [0.790, 0.898], [0.900, 0.606],
  [0.000, 1.000], [0.206, 0.097], [0.981, 0.804], [0.446, 0.718], [1.000, 0.607], [0.283, 0.138], [0.949, 0.429], [0.848, 0.422],
  [0.840, 0.000], [0.829, 0.200], [0.905, 0.945], [0.764, 0.257], [0.636, 0.182], [0.875, 0.740], [0.635, 0.652], [0.694, 0.328],
  [0.796, 0.599], [0.747, 0.516],
];

export const zeros = (n: number, m: number): Mat => Array.from({ length: n }, () => new Array<number>(m).fill(0));
export const eye = (n: number): Mat => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
export const matMul = (A: Mat, B: Mat): Mat => {
  const n = A.length, m = B[0].length, k = B.length, C = zeros(n, m);
  for (let i = 0; i < n; i++) for (let t = 0; t < k; t++) { const a = A[i][t]; if (a !== 0) for (let j = 0; j < m; j++) C[i][j] += a * B[t][j]; }
  return C;
};
export const transpose = (A: Mat): Mat => A[0].map((_, j) => A.map((row) => row[j]));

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

/** Adjacency matrix and neighbour lists of any edge list. */
export function adjacency(n: number, edges: [number, number][]): Mat {
  const A = zeros(n, n);
  edges.forEach(([u, v]) => { A[u][v] = 1; A[v][u] = 1; });
  return A;
}
export const neighborsOf = (A: Mat): number[][] => A.map((row) => row.flatMap((v, j) => (v ? [j] : [])));

export const A0 = adjacency(N, EDGES);
export const NB = neighborsOf(A0);
export const DEG = NB.map((l) => l.length);

/** Hop distance between every pair (BFS). */
export const HOPS: Mat = Array.from({ length: N }, (_, s) => {
  const d = new Array<number>(N).fill(Infinity);
  d[s] = 0;
  const q = [s];
  while (q.length) { const u = q.shift() as number; NB[u].forEach((v) => { if (d[v] === Infinity) { d[v] = d[u] + 1; q.push(v); } }); }
  return d;
});
export const DIAMETER = Math.max(...HOPS.map((r) => Math.max(...r)));

/* ------------------------------------------------------------------ */
/* 01 · numbering: a matrix-reading MLP against a neighbour rule        */
/* ------------------------------------------------------------------ */

/** A renumbering: slot[i] is the new number of member i. Seed 0 keeps the paper's numbering. */
export function renumber(seed: number): number[] {
  const slot = Array.from({ length: N }, (_, i) => i);
  if (seed === 0) return slot;
  const r = mulberry(1000 + seed);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [slot[i], slot[j]] = [slot[j], slot[i]]; }
  return slot;
}
/** The adjacency matrix written in slot order. */
export function slotMatrix(slot: number[]): Mat {
  const M = zeros(N, N);
  EDGES.forEach(([u, v]) => { M[slot[u]][slot[v]] = 1; M[slot[v]][slot[u]] = 1; });
  return M;
}

/** The naive model: flatten the 34 × 34 matrix (1156 numbers), one hidden layer of 16 ReLU units, 34 outputs (one per slot),
 *  sigmoid = probability that whoever sits in that slot stayed with John A. Trained with Adam on the one graph, all 34 answers given. */
const MLP_H = 16, MLP_IN = N * N;
type MlpW = { W1: Float64Array; b1: Float64Array; W2: Float64Array; b2: Float64Array };
function mlpForward(w: MlpW, x: number[]) {
  const h = new Float64Array(MLP_H);
  for (let k = 0; k < MLP_H; k++) { let s = w.b1[k]; for (let i = 0; i < MLP_IN; i++) if (x[i]) s += w.W1[k * MLP_IN + i]; h[k] = Math.max(0, s); }
  const o = new Float64Array(N);
  for (let j = 0; j < N; j++) { let s = w.b2[j]; for (let k = 0; k < MLP_H; k++) s += w.W2[j * MLP_H + k] * h[k]; o[j] = 1 / (1 + Math.exp(-s)); }
  return { h, o };
}
let mlpCache: MlpW | null = null;
export function trainMlp(steps = 200, lr = 0.01): MlpW {
  if (mlpCache) return mlpCache;
  const r = mulberry(7);
  const lim1 = Math.sqrt(6 / (MLP_IN + MLP_H)), lim2 = Math.sqrt(6 / (MLP_H + N));
  const w: MlpW = {
    W1: Float64Array.from({ length: MLP_H * MLP_IN }, () => (2 * r() - 1) * lim1), b1: new Float64Array(MLP_H),
    W2: Float64Array.from({ length: N * MLP_H }, () => (2 * r() - 1) * lim2), b2: new Float64Array(N),
  };
  const ps = [w.W1, w.b1, w.W2, w.b2], ms = ps.map((p) => new Float64Array(p.length)), vs = ps.map((p) => new Float64Array(p.length));
  const x = A0.flat();
  for (let t = 1; t <= steps; t++) {
    const { h, o } = mlpForward(w, x);
    const g = ps.map((p) => new Float64Array(p.length));
    const dh = new Float64Array(MLP_H);
    for (let j = 0; j < N; j++) {
      const d = (o[j] - CLUB[j]) / N;
      g[3][j] += d;
      for (let k = 0; k < MLP_H; k++) { g[2][j * MLP_H + k] += d * h[k]; dh[k] += d * w.W2[j * MLP_H + k]; }
    }
    for (let k = 0; k < MLP_H; k++) {
      if (h[k] <= 0) continue;
      g[1][k] += dh[k];
      for (let i = 0; i < MLP_IN; i++) if (x[i]) g[0][k * MLP_IN + i] += dh[k];
    }
    ps.forEach((p, n) => adamStep(p, g[n], ms[n], vs[n], t, lr));
  }
  mlpCache = w;
  return w;
}
function adamStep(p: Float64Array, g: Float64Array, m: Float64Array, v: Float64Array, t: number, lr: number, wd = 0) {
  const b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, t), c2 = 1 - Math.pow(b2, t);
  for (let i = 0; i < p.length; i++) {
    const gi = g[i] + wd * p[i];
    m[i] = b1 * m[i] + (1 - b1) * gi;
    v[i] = b2 * v[i] + (1 - b2) * gi * gi;
    p[i] -= (lr * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + 1e-8);
  }
}
/** P(stayed with John A.) the MLP gives each member when the club is numbered by `slot`. */
export function mlpAnswer(slot: number[]): number[] {
  const { o } = mlpForward(trainMlp(), slotMatrix(slot).flat());
  return Array.from({ length: N }, (_, i) => o[slot[i]]);
}

/** The neighbour rule of 02 run on the renumbered club: it never looks at slot numbers, only at who is next to whom.
 *  Returns each member's share of John A.'s evidence after `layers` rounds (0.5 = no evidence yet). */
export function ruleAnswer(slot: number[], layers = SPREAD_LAYERS): number[] {
  const M = slotMatrix(slot), nb = neighborsOf(M);
  let s: V2[] = Array.from({ length: N }, () => [0, 0] as V2);
  s[slot[HI]] = [1, 0]; s[slot[JOHN]] = [0, 1];
  for (let k = 0; k < layers; k++) s = s.map((_, i) => meanOf([s[i], ...nb[i].map((j) => s[j])]));
  return Array.from({ length: N }, (_, i) => share(s[slot[i]]));
}
export const accuracy = (pJohn: number[], who: number[] = UNLABELED) => who.filter((i) => (pJohn[i] > 0.5 ? 1 : pJohn[i] < 0.5 ? 0 : -1) === CLUB[i]).length / who.length;

/* ------------------------------------------------------------------ */
/* 02 · message passing: evidence spreads one hop per round             */
/* ------------------------------------------------------------------ */

export const SPREAD_LAYERS = 3;
const meanOf = (vs: V2[]): V2 => [vs.reduce((a, v) => a + v[0], 0) / vs.length, vs.reduce((a, v) => a + v[1], 0) / vs.length];
/** Share of John A.'s evidence in a (Mr. Hi, John A.) pair, 0.5 when there is none. */
export const share = (v: V2) => (v[0] + v[1] > 1e-12 ? v[1] / (v[0] + v[1]) : 0.5);

/** State of every member after k rounds of "average yourself and your friends", k = 0..8. State = (Mr. Hi evidence, John A. evidence). */
export const SPREAD: V2[][] = (() => {
  const out: V2[][] = [];
  let s: V2[] = Array.from({ length: N }, (_, i) => (i === HI ? [1, 0] : i === JOHN ? [0, 1] : [0, 0]) as V2);
  out.push(s);
  for (let k = 0; k < 8; k++) { s = s.map((_, i) => meanOf([s[i], ...NB[i].map((j) => s[j])])); out.push(s); }
  return out;
})();
/** After k rounds: members with any evidence, those tied (equal evidence from both leaders), and how many of the 32 unlabeled are on the right side. */
export const spreadStats = (k: number) => {
  const p = SPREAD[k].map(share), any = SPREAD[k].map((v) => v[0] + v[1] > 0);
  const reached = UNLABELED.filter((i) => any[i]).length, tied = UNLABELED.filter((i) => any[i] && Math.abs(p[i] - 0.5) < 1e-12).length;
  return { reached, tied, correct: UNLABELED.filter((i) => any[i] && p[i] !== 0.5 && (p[i] > 0.5 ? 1 : 0) === CLUB[i]).length, p, any };
};

export type Agg = "sum" | "mean" | "max";
/** One member gathers the round-k states of its friends (not itself) with sum, mean or max. */
export function gather(i: number, k: number, how: Agg): V2 {
  const ms = NB[i].map((j) => SPREAD[k][j]);
  if (how === "max") return [Math.max(...ms.map((m) => m[0])), Math.max(...ms.map((m) => m[1]))];
  const s: V2 = [ms.reduce((a, m) => a + m[0], 0), ms.reduce((a, m) => a + m[1], 0)];
  return how === "sum" ? s : [s[0] / ms.length, s[1] / ms.length];
}

/* ------------------------------------------------------------------ */
/* 03 · GCN                                                            */
/* ------------------------------------------------------------------ */

export type Norm = "sum" | "mean" | "sym";
/** Ã = A + I and its three scalings: plain sum, row mean D̃⁻¹Ã, and GCN's symmetric D̃^(−1/2) Ã D̃^(−1/2). */
export function propagation(norm: Norm, A: Mat = A0): Mat {
  const n = A.length, At = A.map((row, i) => row.map((v, j) => v + (i === j ? 1 : 0))), d = At.map((row) => row.reduce((a, b) => a + b, 0));
  if (norm === "sum") return At;
  if (norm === "mean") return At.map((row, i) => row.map((v) => v / d[i]));
  return At.map((row, i) => row.map((v, j) => (v ? v / Math.sqrt(d[i] * d[j]) : 0))).slice(0, n);
}
export const AHAT = propagation("sym");
/** Weight member i gives to each of itself and its friends under one scaling. */
export const edgeWeights = (i: number, norm: Norm) => {
  const P = propagation(norm);
  return [i, ...NB[i]].map((j) => ({ j, w: P[i][j] }));
};
/** Value of every member after L rounds starting from all ones: the scale each scaling leaves behind. */
export function onesAfter(norm: Norm, L: number): number[] {
  const P = propagation(norm);
  let x = new Array<number>(N).fill(1);
  for (let k = 0; k < L; k++) x = P.map((row) => row.reduce((s, v, j) => s + v * x[j], 0));
  return x;
}

const glorot = (r: () => number, n: number, m: number): Mat => { const lim = Math.sqrt(6 / (n + m)); return Array.from({ length: n }, () => Array.from({ length: m }, () => (2 * r() - 1) * lim)); };
const softmax2 = (z: number[]) => { const m = Math.max(z[0], z[1]), a = Math.exp(z[0] - m), b = Math.exp(z[1] - m); return [a / (a + b), b / (a + b)]; };

export const GCN_HIDDEN = 4;
export const GCN_STEPS = 300;
export type GcnRun = { p: number[][]; z: V2[][]; acc: number[]; loss: number[] };
/** Kipf & Welling's setup on the club: X = I (one-hot, no features), H = tanh(Â X W1), Z = Â H W2, softmax, cross-entropy on
 *  members 1 and 34 only, Adam with learning rate 0.01, 300 steps. `graph = false` replaces Â by I, which is an MLP on X.
 *  Returns P(John A.) and the two logits of every member after each step 0..300, plus accuracy on the 32 unlabeled members. */
export function trainGcn(graph = true, seed = 1): GcnRun {
  const P = graph ? AHAT : eye(N);
  const r = mulberry(seed);
  const W1 = glorot(r, N, GCN_HIDDEN), W2 = glorot(r, GCN_HIDDEN, 2);
  const flat = [W1, W2].map((W) => Float64Array.from(W.flat()));
  const ms = flat.map((f) => new Float64Array(f.length)), vs = flat.map((f) => new Float64Array(f.length));
  const run: GcnRun = { p: [], z: [], acc: [], loss: [] };
  const unflat = (f: Float64Array, n: number, m: number): Mat => Array.from({ length: n }, (_, i) => Array.from(f.subarray(i * m, i * m + m)));
  for (let t = 0; t <= GCN_STEPS; t++) {
    const w1 = unflat(flat[0], N, GCN_HIDDEN), w2 = unflat(flat[1], GCN_HIDDEN, 2);
    const P1 = matMul(P, w1), H = P1.map((row) => row.map(Math.tanh)), Q = matMul(H, w2), Z = matMul(P, Q);
    const prob = Z.map(softmax2);
    run.p.push(prob.map((q) => q[1]));
    run.z.push(Z.map((z) => [z[0], z[1]] as V2));
    run.acc.push(accuracy(prob.map((q) => q[1])));
    run.loss.push(-LABELED.reduce((s, i) => s + Math.log(prob[i][CLUB[i]]), 0) / LABELED.length);
    if (t === GCN_STEPS) break;
    const dZ = zeros(N, 2);
    LABELED.forEach((i) => { dZ[i][0] = (prob[i][0] - (CLUB[i] === 0 ? 1 : 0)) / LABELED.length; dZ[i][1] = (prob[i][1] - (CLUB[i] === 1 ? 1 : 0)) / LABELED.length; });
    const dQ = matMul(P, dZ);                                  // P is symmetric
    const dW2 = matMul(transpose(H), dQ);
    const dH = matMul(dQ, transpose(w2));
    const dP1 = dH.map((row, i) => row.map((v, j) => v * (1 - H[i][j] * H[i][j])));
    const dW1 = matMul(P, dP1);
    adamStep(flat[0], Float64Array.from(dW1.flat()), ms[0], vs[0], t + 1, 0.01);
    adamStep(flat[1], Float64Array.from(dW2.flat()), ms[1], vs[1], t + 1, 0.01);
  }
  return run;
}
let gcnCache: { on: GcnRun; off: GcnRun } | null = null;
export const gcnRuns = () => (gcnCache ??= { on: trainGcn(true), off: trainGcn(false) });

/* ------------------------------------------------------------------ */
/* 04 · oversmoothing: Â^L and its eigenvalues                          */
/* ------------------------------------------------------------------ */

/** Eigen-decomposition of a symmetric matrix by cyclic Jacobi rotations. Eigenvalues descending, eigenvectors as rows. */
export function eigSym(S: Mat): { vals: number[]; vecs: Mat } {
  const n = S.length, A = S.map((r) => [...r]), V = eye(n);
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-300) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
      const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
      for (let k = 0; k < n; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
      for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
  return { vals: order.map((i) => A[i][i]), vecs: order.map((i) => V.map((row) => row[i])) };
}
export const EIG = (() => {
  const e = eigSym(AHAT);
  // fix signs: the top eigenvector positive, the others positive on John A.'s side
  e.vecs = e.vecs.map((v, k) => ((k === 0 ? v.reduce((a, b) => a + b, 0) : v[JOHN]) < 0 ? v.map((x) => -x) : v));
  return e;
})();
/** Largest |λ| apart from λ1 = 1: the rate at which everything but the top direction dies. */
export const LAMBDA_STAR = Math.max(...EIG.vals.slice(1).map(Math.abs));

/** The smoothing figure starts from the evidence of 02: (1, 0) on Mr. Hi, (0, 1) on John A., nothing elsewhere,
 *  and applies GCN's Â again and again (no weights). SMOOTH[L] = Â^L X for L = 0..SMOOTH_MAX. */
export const SMOOTH_MAX = 64;
export const SMOOTH: V2[][] = (() => {
  let x: V2[] = SPREAD[0];
  const out: V2[][] = [x];
  for (let L = 0; L < SMOOTH_MAX; L++) { const y = x; x = AHAT.map((row) => row.reduce((s, v, j) => [s[0] + v * y[j][0], s[1] + v * y[j][1]] as V2, [0, 0] as V2)); out.push(x); }
  return out;
})();
/** Where every share goes: John A.'s share of u_i·(u_Hi, u_John), u ∝ √(degree + 1), the same for every member. */
export const SHARE_LIMIT = Math.sqrt(DEG[JOHN] + 1) / (Math.sqrt(DEG[HI] + 1) + Math.sqrt(DEG[JOHN] + 1));
export const smoothShares = (L: number) => SMOOTH[L].map(share);
export const smoothCorrect = (L: number) => { const p = smoothShares(L); return UNLABELED.filter((i) => p[i] !== 0.5 && (p[i] > 0.5 ? 1 : 0) === CLUB[i]).length; };
/** Gap between the largest and the smallest share among members that have any evidence. */
export const shareRange = (L: number) => { const p = SMOOTH[L].filter((v) => v[0] + v[1] > 0).map(share); return Math.max(...p) - Math.min(...p); };
/** Size of each eigen-component of X after L rounds: |λ_k|^L · ‖v_kᵀ X‖. */
export const components = (L: number) => EIG.vecs.map((v, k) => Math.pow(Math.abs(EIG.vals[k]), L) * Math.hypot(v[HI], v[JOHN]));

/* ------------------------------------------------------------------ */
/* 05 · GAT                                                            */
/* ------------------------------------------------------------------ */

export const GAT_HIDDEN = 4;
export const GAT_STEPS = 300;
const leaky = (v: number) => (v > 0 ? v : 0.2 * v);
const elu = (v: number) => (v > 0 ? v : Math.exp(v) - 1);
type GatLayer = { W: Mat; al: number[]; ar: number[] };
export type Gat = { l1: GatLayer; l2: GatLayer };

/** One single-head GAT layer on neighbourhoods nb (each includes the member itself). Returns z = HW, scores and weights. */
export function gatLayer(H: Mat, L: GatLayer, nb: number[][]) {
  const z = matMul(H, L.W);
  const sl = z.map((zi) => zi.reduce((s, v, k) => s + v * L.al[k], 0)), sr = z.map((zi) => zi.reduce((s, v, k) => s + v * L.ar[k], 0));
  const pre = nb.map((js, i) => js.map((j) => sl[i] + sr[j]));
  const e = pre.map((row) => row.map(leaky));
  const alpha = e.map((row) => { const m = Math.max(...row), ex = row.map((v) => Math.exp(v - m)), s = ex.reduce((a, b) => a + b, 0); return ex.map((v) => v / s); });
  const out = nb.map((js, i) => z[0].map((_, k) => js.reduce((s, j, t) => s + alpha[i][t] * z[j][k], 0)));
  return { z, pre, alpha, out };
}
export const NB_SELF = NB.map((l, i) => [i, ...l]);
export const NB_ALL = Array.from({ length: N }, (_, i) => [i, ...Array.from({ length: N }, (_, j) => j).filter((j) => j !== i)]);

export function gatForward(g: Gat, nb: number[][] = NB_SELF) {
  const X = eye(N);
  const a = gatLayer(X, g.l1, nb);
  const H = a.out.map((row) => row.map(elu));
  const b = gatLayer(H, g.l2, nb);
  const prob = b.out.map(softmax2);
  return { a, H, b, prob, pJohn: prob.map((q) => q[1]) };
}

/** Backward through one GAT layer: given d(out), returns d(H) and accumulates into gW, gal, gar. */
function gatBack(H: Mat, L: GatLayer, nb: number[][], f: ReturnType<typeof gatLayer>, dOut: Mat, gW: Mat, gal: number[], gar: number[]): Mat {
  const F = L.W[0].length, dz = zeros(N, F);
  nb.forEach((js, i) => {
    const da = js.map((j) => dOut[i].reduce((s, v, k) => s + v * f.z[j][k], 0));
    const avg = js.reduce((s, _, t) => s + f.alpha[i][t] * da[t], 0);
    js.forEach((j, t) => {
      for (let k = 0; k < F; k++) dz[j][k] += f.alpha[i][t] * dOut[i][k];
      const de = f.alpha[i][t] * (da[t] - avg);
      const ds = de * (f.pre[i][t] > 0 ? 1 : 0.2);
      for (let k = 0; k < F; k++) { gal[k] += ds * f.z[i][k]; gar[k] += ds * f.z[j][k]; dz[i][k] += ds * L.al[k]; dz[j][k] += ds * L.ar[k]; }
    });
  });
  const dW = matMul(transpose(H), dz);
  dW.forEach((row, i) => row.forEach((v, k) => { gW[i][k] += v; }));
  return matMul(dz, transpose(L.W));
}

/** Cross-entropy on members 1 and 34 and its gradient for every GAT parameter, in the order l1.W, l1.al, l1.ar, l2.W, l2.al, l2.ar. */
export function gatGrads(g: Gat) {
  const f = gatForward(g);
  const loss = -LABELED.reduce((s, i) => s + Math.log(f.prob[i][CLUB[i]]), 0) / LABELED.length;
  const dOut2 = zeros(N, 2);
  LABELED.forEach((i) => { dOut2[i][0] = (f.prob[i][0] - (CLUB[i] === 0 ? 1 : 0)) / LABELED.length; dOut2[i][1] = (f.prob[i][1] - (CLUB[i] === 1 ? 1 : 0)) / LABELED.length; });
  const gW2 = zeros(GAT_HIDDEN, 2), gal2 = [0, 0], gar2 = [0, 0];
  const dH = gatBack(f.H, g.l2, NB_SELF, f.b, dOut2, gW2, gal2, gar2);
  const dOut1 = dH.map((row, i) => row.map((v, k) => v * (f.a.out[i][k] > 0 ? 1 : f.H[i][k] + 1)));
  const gW1 = zeros(N, GAT_HIDDEN), gal1 = new Array<number>(GAT_HIDDEN).fill(0), gar1 = new Array<number>(GAT_HIDDEN).fill(0);
  gatBack(eye(N), g.l1, NB_SELF, f.a, dOut1, gW1, gal1, gar1);
  return { f, loss, grads: [gW1.flat(), gal1, gar1, gW2.flat(), gal2, gar2] };
}

export type GatRun = { gat: Gat; acc: number[]; loss: number[] };
/** GAT on the club with the GCN's setup: X = I, a 4-unit attention layer with ELU, a 2-unit attention layer, softmax,
 *  cross-entropy on members 1 and 34, Adam 0.01 with a small weight decay, 300 steps. */
export function trainGat(seed = 4): GatRun {
  const r = mulberry(seed);
  const vecInit = (n: number) => glorot(r, 1, 2 * n)[0];
  const a1 = vecInit(GAT_HIDDEN), a2 = vecInit(2);
  const g: Gat = {
    l1: { W: glorot(r, N, GAT_HIDDEN), al: a1.slice(0, GAT_HIDDEN), ar: a1.slice(GAT_HIDDEN) },
    l2: { W: glorot(r, GAT_HIDDEN, 2), al: a2.slice(0, 2), ar: a2.slice(2) },
  };
  const params = () => [g.l1.W.flat(), g.l1.al, g.l1.ar, g.l2.W.flat(), g.l2.al, g.l2.ar];
  const sizes = params().map((p) => p.length);
  const ms = sizes.map((n) => new Float64Array(n)), vs = sizes.map((n) => new Float64Array(n));
  const run: GatRun = { gat: g, acc: [], loss: [] };
  for (let t = 0; t <= GAT_STEPS; t++) {
    const { f, loss, grads } = gatGrads(g);
    run.acc.push(accuracy(f.pJohn));
    run.loss.push(loss);
    if (t === GAT_STEPS) break;
    const ps = params().map((p) => Float64Array.from(p));
    ps.forEach((p, n) => adamStep(p, Float64Array.from(grads[n]), ms[n], vs[n], t + 1, 0.01, 5e-4));
    const back = (p: Float64Array, n: number, m: number): Mat => Array.from({ length: n }, (_, i) => Array.from(p.subarray(i * m, i * m + m)));
    g.l1.W = back(ps[0], N, GAT_HIDDEN); g.l1.al = Array.from(ps[1]); g.l1.ar = Array.from(ps[2]);
    g.l2.W = back(ps[3], GAT_HIDDEN, 2); g.l2.al = Array.from(ps[4]); g.l2.ar = Array.from(ps[5]);
  }
  return run;
}
let gatCache: GatRun | null = null;
export const gatRun = () => (gatCache ??= trainGat());

let gatFwdCache: ReturnType<typeof gatForward> | null = null;
/** The trained GAT's forward pass (cached). */
export const gatTrained = () => (gatFwdCache ??= gatForward(gatRun().gat));
/** Layer 2 of the trained GAT for member i with the neighbour half of the attention vector scaled by c (c = 1 is the trained model,
 *  c = 0 gives every neighbour the same weight). Returns the shared yardstick a_r · z_j of every member, i's weights and P(John A.). */
export function gatScaled(i: number, c: number) {
  const g = gatRun().gat, z = gatTrained().b.z, js = NB_SELF[i];
  const stick = z.map((zj) => zj[0] * g.l2.ar[0] + zj[1] * g.l2.ar[1]);
  const self = z[i][0] * g.l2.al[0] + z[i][1] * g.l2.al[1];
  const e = js.map((j) => leaky(self + c * stick[j])), m = Math.max(...e), ex = e.map((v) => Math.exp(v - m)), S = ex.reduce((a, b) => a + b, 0);
  const alpha = ex.map((v) => v / S);
  const o = [0, 1].map((k) => js.reduce((acc, j, t) => acc + alpha[t] * z[j][k], 0));
  return { js, alpha, stick, pJohn: 1 / (1 + Math.exp(o[0] - o[1])) };
}

/* ------------------------------------------------------------------ */
/* 06 · Weisfeiler-Lehman colour refinement                            */
/* ------------------------------------------------------------------ */

export type SmallGraph = { n: number; edges: [number, number][]; pos: V2[]; atoms?: string[] };
const ring = (n: number, cx: number, cy: number, r: number, phase = -Math.PI / 2): V2[] => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(phase + (2 * Math.PI * i) / n), cy + r * Math.sin(phase + (2 * Math.PI * i) / n)] as V2);
const ringEdges = (n: number, off = 0): [number, number][] => Array.from({ length: n }, (_, i) => [off + i, off + ((i + 1) % n)] as [number, number]);

/** Pairs for the WL figure, positions in 0..1. */
export const WL_PAIRS: { a: SmallGraph; b: SmallGraph }[] = [
  {   // a 6-path against a square plus a separate edge: same number of nodes, edges and the same degrees
    a: { n: 6, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]], pos: [[0.08, 0.72], [0.25, 0.3], [0.42, 0.72], [0.58, 0.3], [0.75, 0.72], [0.92, 0.3]] },
    b: { n: 6, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5]], pos: [[0.15, 0.22], [0.55, 0.22], [0.55, 0.78], [0.15, 0.78], [0.85, 0.22], [0.85, 0.78]] },
  },
  {   // one hexagon against two triangles
    a: { n: 6, edges: ringEdges(6), pos: ring(6, 0.5, 0.5, 0.36) },
    b: { n: 6, edges: [...ringEdges(3), ...ringEdges(3, 3)], pos: [...ring(3, 0.25, 0.55, 0.22), ...ring(3, 0.75, 0.55, 0.22)] },
  },
  {   // decalin (two six-rings sharing the bond 4-5) against bicyclopentyl (two five-rings joined by the bond 0-5); carbon skeletons
    a: { n: 10, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [4, 6], [6, 7], [7, 8], [8, 9], [9, 5]], pos: decalinPos() },
    b: { n: 10, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 5]], pos: [...ring(5, 0.25, 0.5, 0.17, 0), ...ring(5, 0.75, 0.5, 0.17, Math.PI)] },
  },
];
function decalinPos(): V2[] {
  const s = 0.19, h = (s * Math.sqrt(3)) / 2, c = 0.5;
  return [[c - h, 0.5 - s], [c - 2 * h, 0.5 - s / 2], [c - 2 * h, 0.5 + s / 2], [c - h, 0.5 + s], [c, 0.5 + s / 2], [c, 0.5 - s / 2],
    [c + h, 0.5 + s], [c + 2 * h, 0.5 + s / 2], [c + 2 * h, 0.5 - s / 2], [c + h, 0.5 - s]];
}

/** Joint WL refinement of several graphs with a shared colour dictionary. Colour 0 = start (or the atom label). Rounds 0..R. */
export function wlColors(graphs: SmallGraph[], R: number): number[][][] {
  const nbs = graphs.map((g) => neighborsOf(adjacency(g.n, g.edges)));
  const startKeys = graphs.map((g) => Array.from({ length: g.n }, (_, i) => g.atoms?.[i] ?? "·"));
  const dict0 = new Map<string, number>();
  let cur = startKeys.map((ks) => ks.map((k) => { if (!dict0.has(k)) dict0.set(k, dict0.size); return dict0.get(k) as number; }));
  const out = [cur];
  for (let r = 0; r < R; r++) {
    const dict = new Map<string, number>();
    const sigs = cur.map((cs, gi) => cs.map((c, i) => `${c}|${nbs[gi][i].map((j) => cs[j]).sort((a, b) => a - b).join(",")}`));
    // order new colours by signature so the numbering does not depend on which graph came first
    [...new Set(sigs.flat())].sort().forEach((s) => dict.set(s, dict.size));
    cur = sigs.map((ss) => ss.map((s) => dict.get(s) as number));
    out.push(cur);
  }
  return out;
}
/** Colour histogram of one graph in one round, as a sorted "colour:count" key. */
export const histKey = (cs: number[]) => { const h = new Map<number, number>(); cs.forEach((c) => h.set(c, (h.get(c) ?? 0) + 1)); return [...h.entries()].sort((a, b) => a[0] - b[0]).map(([c, k]) => `${c}:${k}`).join(" "); };
/** First round at which the two histograms differ, or -1 if they never do within R rounds. */
export function wlSplit(pair: { a: SmallGraph; b: SmallGraph }, R = 4) {
  const cols = wlColors([pair.a, pair.b], R);
  return cols.findIndex((c) => histKey(c[0]) !== histKey(c[1]));
}
/** WL on the karate club with no features: number of colour classes per round. */
export const KARATE_WL = (() => {
  const g: SmallGraph = { n: N, edges: EDGES, pos: LAYOUT };
  const cols = wlColors([g], 6).map((c) => c[0]);
  return { cols, classes: cols.map((c) => new Set(c).size) };
})();

/* ------------------------------------------------------------------ */
/* 07 · scale and readout                                              */
/* ------------------------------------------------------------------ */

/** GraphSAGE-style sampling for member i: S friends, then S friends of each (without replacement when there are enough,
 *  with replacement otherwise, as in the paper's code). Returns the two layers of the computation tree. */
export function sampleTree(i: number, S: number, draw: number) {
  const r = mulberry(5000 + 97 * i + 13 * S + draw);
  const pick = (u: number, k: number) => {
    const l = NB[u];
    if (k >= l.length) return k === l.length ? [...l] : Array.from({ length: k }, () => l[Math.floor(r() * l.length)]);
    const c = [...l];
    for (let t = c.length - 1; t > 0; t--) { const s = Math.floor(r() * (t + 1)); [c[t], c[s]] = [c[s], c[t]]; }
    return c.slice(0, k);
  };
  const l1 = pick(i, S);
  const l2 = l1.map((j) => pick(j, S));
  return { l1, l2 };
}
/** Full two-hop computation tree size of member i: itself, its friends, their friends (with repeats). */
export const fullTree = (i: number) => 1 + DEG[i] + NB[i].reduce((s, j) => s + DEG[j], 0);
/** A two-round mean of the round-2 evidence share, exact and from a sample: what GraphSAGE-mean estimates. */
const V2SHARE = SPREAD[2].map(share);
export const exactTwoHop = (i: number) => NB[i].reduce((s, j) => s + NB[j].reduce((q, u) => q + V2SHARE[u], 0) / DEG[j], 0) / DEG[i];
export const sampledTwoHop = (t: { l1: number[]; l2: number[][] }) => t.l2.reduce((s, l) => s + l.reduce((q, u) => q + V2SHARE[u], 0) / l.length, 0) / t.l2.length;
export const REDDIT = { posts: 232965, avgDeg: 492, S1: 25, S2: 10 };

/** Ethanol CH3-CH2-OH and dimethyl ether CH3-O-CH3: same atoms (C2H6O), different bonds. Heavy atoms first. */
export const ETHANOL: SmallGraph = {
  n: 9, atoms: ["C", "C", "O", "H", "H", "H", "H", "H", "H"],
  edges: [[0, 1], [1, 2], [0, 3], [0, 4], [0, 5], [1, 6], [1, 7], [2, 8]],
  pos: [[0.3, 0.5], [0.5, 0.5], [0.7, 0.5], [0.16, 0.5], [0.3, 0.24], [0.3, 0.76], [0.5, 0.24], [0.5, 0.76], [0.84, 0.5]],
};
export const ETHER: SmallGraph = {
  n: 9, atoms: ["C", "O", "C", "H", "H", "H", "H", "H", "H"],
  edges: [[0, 1], [1, 2], [0, 3], [0, 4], [0, 5], [2, 6], [2, 7], [2, 8]],
  pos: [[0.3, 0.5], [0.5, 0.5], [0.7, 0.5], [0.16, 0.5], [0.3, 0.24], [0.3, 0.76], [0.84, 0.5], [0.7, 0.24], [0.7, 0.76]],
};
/** Node states of both molecules after k rounds (WL colours seeded by the atom), and the readout = colour histogram. */
export const MOL_ROUNDS = 2;
export const MOL_WL = wlColors([ETHANOL, ETHER], MOL_ROUNDS);

/* ------------------------------------------------------------------ */
/* 08 · the complete graph, and positions from the graph               */
/* ------------------------------------------------------------------ */

/** The trained GAT evaluated with every member attending to everyone (no mask). */
export const gatNoMask = () => gatForward(gatRun().gat, NB_ALL);
/** Splitting the club by the sign of eigenvector k of Â: accuracy over all 34 (sign fixed so John A. is positive). */
export const eigSplitAcc = (k: number) => EIG.vecs[k].filter((x, i) => (x > 0 ? 1 : 0) === CLUB[i]).length / N;
