/** Numbers for the trees chapter. One small ledger of a 국밥집: 30 days of rain (mm), temperature (°C) and bowls sold,
 *  followed from the first split to XGBoost, LightGBM and the tree-versus-smooth-learner comparison.
 *  Import-free so node can run it; heavy pieces are computed lazily and cached. */

/* ------------------------------------------------------------------ */
/* Random numbers and the table                                        */
/* ------------------------------------------------------------------ */

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function gauss(r: () => number) {
  const u = Math.max(1e-12, r()), v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function lazy<T>(f: () => T): () => T {
  let v: T | undefined, done = false;
  return () => { if (!done) { v = f(); done = true; } return v as T; };
}

export const NEAR = 10;          // mm of rain: from here people duck into the nearest 국밥집
export const RICH = 140;         // bowls: a "busy day" from here
export const NOISE = 10;         // bowls: day-to-day noise (standard deviation)
export const FEAT = ["강수량", "기온"] as const;
export const UNIT = ["mm", "°C"] as const;
export const R_LO = 0, R_HI = 19, T_LO = -5, T_HI = 22;
/** The plane every table figure draws on: rain from −1 to 20 mm, temperature from −6.5 to 23.5 °C. */
export const DOM: [number, number, number, number] = [-1, 20, -6.5, 23.5];

/** The rule that made the toy ledger: 4 bowls more for every degree colder, 1 more per mm of rain, and a jump of 36 once it rains 10 mm. */
export function trueSold(rain: number, temp: number) {
  return 136 - 4 * temp + rain + (rain >= NEAR ? 36 : 0);
}

export type Data = { X: number[][]; sold: number[]; y: number[] };

/** n days. round: whole mm and temperatures on a 0.3 °C grid (the 30-day ledger); otherwise 0.1 mm and a 0.03 °C grid. */
export function makeData(n: number, seed: number, round = true, noise = NOISE): Data {
  const r = rng(seed), X: number[][] = [], sold: number[] = [], y: number[] = [], k = round ? 1 : 10;
  for (let i = 0; i < n; i++) {
    const w = Math.round(R_HI * k * r()) / k, c = Math.round(90 * k * r()) / k;
    const rain = Math.round((R_HI - w) * 10) / 10, temp = Math.round((T_HI - 0.3 * c) * 100) / 100;
    const s = Math.round(trueSold(rain, temp) + noise * gauss(r));
    X.push([rain, temp]); sold.push(s); y.push(s >= RICH ? 1 : 0);
  }
  return { X, sold, y };
}

/** One decimal with a real minus sign, rounding halves up (11.65 reads 11.7). */
export const fmtT = (v: number) => { const r = Math.round(v * 10 + 1e-6) / 10; return Math.abs(r) < 0.05 ? "0" : (r < 0 ? "−" : "") + Math.abs(r).toFixed(1); };
/** A threshold as text: rain as the largest whole mm on the yes side ("9"), temperature as the cut itself to 0.1 °C ("11.7"). */
export const valText = (f: number, thr: number) => (f === 0 ? String(Math.floor(thr + 1e-9)) : fmtT(thr));
/** "강수량 ≤ 9" or "기온 ≤ 11.7". */
export const askText = (f: number, thr: number) => `${FEAT[f]} ≤ ${valText(f, thr)}`;

export const TRAIN_SEED = 141;
export const TRAIN = makeData(30, TRAIN_SEED);
export const TEST = makeData(400, 9001);
export const N = TRAIN.y.length;
export const ALL = Array.from({ length: N }, (_, i) => i);

/* ------------------------------------------------------------------ */
/* 01 · Impurity and the gain of one split                             */
/* ------------------------------------------------------------------ */

export type Imp = "gini" | "entropy" | "error";
export const gini = (p: number) => 2 * p * (1 - p);
export const entropy = (p: number) => (p <= 0 || p >= 1 ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p)));
export const misclass = (p: number) => Math.min(p, 1 - p);
export const impurity = (kind: Imp, p: number) => (kind === "gini" ? gini(p) : kind === "entropy" ? entropy(p) : misclass(p));

export type SplitStat = { nL: number; nR: number; posL: number; posR: number; pP: number; pL: number; pR: number; iP: number; iL: number; iR: number; child: number; gain: number };

/** Left is x[f] <= thr. */
export function splitStat(d: Data, idx: number[], f: number, thr: number, kind: Imp = "gini"): SplitStat {
  let nL = 0, posL = 0, nR = 0, posR = 0;
  for (const i of idx) {
    if (d.X[i][f] <= thr) { nL++; posL += d.y[i]; } else { nR++; posR += d.y[i]; }
  }
  const n = nL + nR, pP = (posL + posR) / n, pL = nL ? posL / nL : 0, pR = nR ? posR / nR : 0;
  const iP = impurity(kind, pP), iL = impurity(kind, pL), iR = impurity(kind, pR);
  const child = (nL / n) * iL + (nR / n) * iR;
  return { nL, nR, posL, posR, pP, pL, pR, iP, iL, iR, child, gain: iP - child };
}

/** Midpoints between neighbouring distinct values: the only thresholds worth trying. */
export function thresholds(d: Data, idx: number[], f: number) {
  const v = [...new Set(idx.map((i) => d.X[i][f]))].sort((a, b) => a - b);
  const out: number[] = [];
  for (let k = 0; k + 1 < v.length; k++) out.push((v[k] + v[k + 1]) / 2);
  return out;
}

export function gainCurve(d: Data, idx: number[], f: number, kind: Imp = "gini") {
  return thresholds(d, idx, f).map((thr) => ({ thr, gain: splitStat(d, idx, f, thr, kind).gain }));
}

export function bestSplit(d: Data, idx: number[], feats: number[], kind: Imp = "gini", minLeaf = 1) {
  let best = { f: -1, thr: 0, gain: 0 };
  for (const f of feats) {
    for (const thr of thresholds(d, idx, f)) {
      const s = splitStat(d, idx, f, thr, kind);
      if (s.nL < minLeaf || s.nR < minLeaf) continue;
      if (s.gain > best.gain + 1e-12) best = { f, thr, gain: s.gain };
    }
  }
  return best;
}

/** The root split on the training table: the best threshold per feature, and the overall winner. */
export const ROOT = (() => {
  const per = [0, 1].map((f) => bestSplit(TRAIN, ALL, [f]));
  const win = per[0].gain >= per[1].gain ? 0 : 1;
  return { per, win, stat: splitStat(TRAIN, ALL, per[win].f, per[win].thr) };
})();

/* ------------------------------------------------------------------ */
/* Trees                                                               */
/* ------------------------------------------------------------------ */

export type TNode = {
  id: number; depth: number; idx: number[]; n: number; value: number;   // value: share of class 1 (classification) or the leaf weight (regression)
  feat: number; thr: number; gain: number; l: TNode | null; r: TNode | null;
};

export type GrowOpts = { maxDepth: number; minLeaf?: number; feats?: (r: () => number) => number[]; seed?: number };

/** CART classification tree with Gini, grown greedily, depth first. */
export function growCls(d: Data, idx: number[], o: GrowOpts): TNode {
  const r = rng(o.seed ?? 1);
  let next = 0;
  const go = (ix: number[], depth: number): TNode => {
    const pos = ix.reduce((s, i) => s + d.y[i], 0);
    const node: TNode = { id: next++, depth, idx: ix, n: ix.length, value: pos / ix.length, feat: -1, thr: 0, gain: 0, l: null, r: null };
    if (depth >= o.maxDepth || pos === 0 || pos === ix.length) return node;
    const feats = o.feats ? o.feats(r) : [0, 1];
    const b = bestSplit(d, ix, feats, "gini", o.minLeaf ?? 1);
    if (b.f < 0) return node;
    node.feat = b.f; node.thr = b.thr; node.gain = b.gain;
    node.l = go(ix.filter((i) => d.X[i][b.f] <= b.thr), depth + 1);
    node.r = go(ix.filter((i) => d.X[i][b.f] > b.thr), depth + 1);
    return node;
  };
  return go(idx, 0);
}

export function leafOf(t: TNode, x: number[]): TNode {
  let n = t;
  while (n.l && n.r) n = x[n.feat] <= n.thr ? n.l : n.r;
  return n;
}
export const predict = (t: TNode, x: number[]) => leafOf(t, x).value;

export type Box = { m0: number; m1: number; a0: number; a1: number; node: TNode };
/** The axis-aligned rectangles a tree cuts the plane into (one per leaf). */
export function boxes(t: TNode, b: [number, number, number, number] = DOM): Box[] {
  if (!t.l || !t.r) return [{ m0: b[0], m1: b[1], a0: b[2], a1: b[3], node: t }];
  const L: [number, number, number, number] = [...b], R: [number, number, number, number] = [...b];
  if (t.feat === 0) { L[1] = t.thr; R[0] = t.thr; } else { L[3] = t.thr; R[2] = t.thr; }
  return [...boxes(t.l, L), ...boxes(t.r, R)];
}

export function nodes(t: TNode): TNode[] { return t.l && t.r ? [t, ...nodes(t.l), ...nodes(t.r)] : [t]; }
export const leafCount = (t: TNode): number => (t.l && t.r ? leafCount(t.l) + leafCount(t.r) : 1);
export const treeDepth = (t: TNode): number => (t.l && t.r ? 1 + Math.max(treeDepth(t.l), treeDepth(t.r)) : 0);

export function accuracy(t: TNode, d: Data) {
  let ok = 0;
  d.X.forEach((x, i) => { if ((predict(t, x) >= 0.5 ? 1 : 0) === d.y[i]) ok++; });
  return ok / d.y.length;
}

/* ------------------------------------------------------------------ */
/* 02 · Depth, and CART's cost-complexity pruning                       */
/* ------------------------------------------------------------------ */

export const MAX_DEPTH = 7;
export const FULL = growCls(TRAIN, ALL, { maxDepth: 30 });
export const DEPTHS = Array.from({ length: MAX_DEPTH + 1 }, (_, k) => {
  const t = growCls(TRAIN, ALL, { maxDepth: k });
  return { depth: k, tree: t, leaves: leafCount(t), train: accuracy(t, TRAIN), test: accuracy(t, TEST) };
});

/** Misclassified training rows inside a node, if it were a leaf. */
const nodeErr = (t: TNode) => Math.min(t.value, 1 - t.value) * t.n;
function subtreeErr(t: TNode): number { return t.l && t.r ? subtreeErr(t.l) + subtreeErr(t.r) : nodeErr(t); }

/** Weakest-link pruning: repeatedly collapse the internal node with the smallest g(t) = (R(t) − R(T_t)) / (|T_t| − 1). */
export function pruneSeq(full: TNode) {
  const cut = new Set<number>();
  const view = (t: TNode): TNode => (cut.has(t.id) || !t.l || !t.r ? { ...t, l: null, r: null } : { ...t, l: view(t.l), r: view(t.r) });
  const steps: { alpha: number; cut: number[]; leaves: number; trainErr: number; testErr: number }[] = [];
  const snap = (alpha: number) => {
    const t = view(full);
    steps.push({ alpha, cut: [...cut], leaves: leafCount(t), trainErr: 1 - accuracy(t, TRAIN), testErr: 1 - accuracy(t, TEST) });
  };
  snap(0);
  for (;;) {
    const t = view(full);
    const inner = nodes(t).filter((x) => x.l && x.r);
    if (!inner.length) break;
    let g = Infinity;
    const gs = inner.map((x) => (nodeErr(x) - subtreeErr(x)) / N / (leafCount(x) - 1));
    gs.forEach((v) => { g = Math.min(g, v); });
    inner.forEach((x, k) => { if (gs[k] <= g + 1e-12) cut.add(x.id); });
    snap(g);
  }
  return steps;
}
export const PRUNE = pruneSeq(FULL);

/* ------------------------------------------------------------------ */
/* 03 · Bootstrap, bagging, random forests                              */
/* ------------------------------------------------------------------ */

export function bootstrap(n: number, r: () => number) {
  return Array.from({ length: n }, () => Math.floor(r() * n));
}

/** A full-depth tree on one bootstrap sample. Random forest: one random feature (of two) at every node. */
export function bagTree(d: Data, seed: number, rf: boolean) {
  const r = rng(seed);
  const idx = bootstrap(d.y.length, r);
  const tree = growCls(d, idx, { maxDepth: 30, seed: seed * 7 + 3, feats: rf ? (rr) => [rr() < 0.5 ? 0 : 1] : undefined });
  return { idx, tree };
}

export const PROBE = [11, 10];          // the day whose answer we watch: 11 mm of rain, 10 °C
export const FOREST_MAX = 100;

export const getForest = lazy(() => {
  const mk = (rf: boolean) => Array.from({ length: FOREST_MAX }, (_, k) => bagTree(TRAIN, 1000 + k, rf).tree);
  const bag = mk(false), rf = mk(true);
  const curve = (ts: TNode[]) => {
    const sum = new Array(TEST.y.length).fill(0), acc: number[] = [];
    ts.forEach((t, b) => {
      let ok = 0;
      TEST.X.forEach((x, i) => { sum[i] += predict(t, x) >= 0.5 ? 1 : 0; if ((sum[i] / (b + 1) >= 0.5 ? 1 : 0) === TEST.y[i]) ok++; });
      acc.push(ok / TEST.y.length);
    });
    return acc;
  };
  return { bag, rf, accBag: curve(bag), accRf: curve(rf), single: accuracy(FULL, TEST) };
});

/** σ² and ρ of one tree's vote at the probe, over fresh training tables and bootstrap draws. Var(mean of B) = ρσ² + (1 − ρ)σ²/B. */
export const getVarStats = lazy(() => {
  const R = 600;
  const go = (rf: boolean) => {
    let s1 = 0, s2 = 0, s11 = 0, s22 = 0, s12 = 0;
    for (let k = 0; k < R; k++) {
      const d = makeData(30, 50000 + k);
      const t1 = bagTree(d, 70000 + 2 * k, rf).tree, t2 = bagTree(d, 70001 + 2 * k, rf).tree;
      const v1 = predict(t1, PROBE) >= 0.5 ? 1 : 0, v2 = predict(t2, PROBE) >= 0.5 ? 1 : 0;
      s1 += v1; s2 += v2; s11 += v1 * v1; s22 += v2 * v2; s12 += v1 * v2;
    }
    const m1 = s1 / R, m2 = s2 / R, var1 = s11 / R - m1 * m1, var2 = s22 / R - m2 * m2;
    const sigma2 = (var1 + var2) / 2, rho = (s12 / R - m1 * m2) / Math.sqrt(var1 * var2);
    return { sigma2, rho, mean: (m1 + m2) / 2 };
  };
  return { bag: go(false), rf: go(true) };
});
export const varOfMean = (rho: number, sigma2: number, B: number) => rho * sigma2 + ((1 - rho) * sigma2) / B;

/* ------------------------------------------------------------------ */
/* 04 · AdaBoost with stumps (Freund & Schapire 1997, labels 0/1)       */
/* ------------------------------------------------------------------ */

export type Stump = { f: number; thr: number; pol: number };   // predicts 1 when pol * (x[f] − thr) > 0
export const stumpSays = (s: Stump, x: number[]) => (s.pol * (x[s.f] - s.thr) > 0 ? 1 : 0);

function bestStump(d: Data, w: number[]): { s: Stump; err: number } {
  let best = { s: { f: 0, thr: 0, pol: 1 } as Stump, err: Infinity };
  // ties keep the first stump found, scanning from the wettest and warmest threshold down
  for (const f of [0, 1]) {
    const ths = thresholds(d, ALL, f).reverse();
    for (const thr of ths) for (const pol of [-1, 1]) {
      const s = { f, thr, pol };
      let e = 0;
      d.X.forEach((x, i) => { if (stumpSays(s, x) !== d.y[i]) e += w[i]; });
      if (e < best.err - 1e-12) best = { s, err: e };
    }
  }
  return best;
}

export const ADA_T = 12;
export const ADA = (() => {
  let w = new Array(N).fill(1 / N);
  const rounds: { stump: Stump; eps: number; beta: number; vote: number; wBefore: number[]; wAfter: number[]; wrong: boolean[]; wrongShare: number; trainErr: number; bound: number }[] = [];
  let bound = 1;
  for (let t = 0; t < ADA_T; t++) {
    const { s, err } = bestStump(TRAIN, w);
    const eps = err, beta = eps / (1 - eps), vote = Math.log(1 / beta);
    const wrong = TRAIN.X.map((x, i) => stumpSays(s, x) !== TRAIN.y[i]);
    const raw = w.map((v, i) => (wrong[i] ? v : v * beta)), z = raw.reduce((a, b) => a + b, 0);
    const wAfter = raw.map((v) => v / z);
    bound *= 2 * Math.sqrt(eps * (1 - eps));
    rounds.push({ stump: s, eps, beta, vote, wBefore: w, wAfter, wrong, wrongShare: wAfter.reduce((a, v, i) => a + (wrong[i] ? v : 0), 0), trainErr: 0, bound });
    w = wAfter;
  }
  rounds.forEach((rd, t) => {
    let bad = 0;
    TRAIN.X.forEach((x, i) => { if (adaSays(rounds.slice(0, t + 1), x) !== TRAIN.y[i]) bad++; });
    rd.trainErr = bad / N;
  });
  return rounds;
})();
export function adaScore(rounds: { stump: Stump; vote: number }[], x: number[]) {
  let s = 0, tot = 0;
  rounds.forEach((r) => { s += r.vote * stumpSays(r.stump, x); tot += r.vote; });
  return tot > 0 ? s / tot : 0.5;      // share of the vote for "expensive"
}
export function adaSays(rounds: { stump: Stump; vote: number }[], x: number[]) {
  return adaScore(rounds, x) >= 0.5 ? 1 : 0;
}

/* ------------------------------------------------------------------ */
/* 05-06 · Second-order trees (XGBoost form); gradient boosting is λ = γ = 0, h = 1 */
/* ------------------------------------------------------------------ */

export const wStar = (G: number, H: number, lambda: number) => -G / (H + lambda);
export const objStar = (G: number, H: number, lambda: number) => -0.5 * (G * G) / (H + lambda);
export const xgbGain = (GL: number, HL: number, GR: number, HR: number, lambda: number, gamma: number) =>
  0.5 * ((GL * GL) / (HL + lambda) + (GR * GR) / (HR + lambda) - ((GL + GR) * (GL + GR)) / (HL + HR + lambda)) - gamma;

export function sumGH(g: number[], h: number[], idx: number[]) {
  let G = 0, H = 0;
  for (const i of idx) { G += g[i]; H += h[i]; }
  return { G, H };
}

export function xgbCurve(X: number[][], g: number[], h: number[], idx: number[], f: number, lambda: number, gamma: number) {
  const v = [...new Set(idx.map((i) => X[i][f]))].sort((a, b) => a - b);
  const out: { thr: number; gain: number }[] = [];
  for (let k = 0; k + 1 < v.length; k++) {
    const thr = (v[k] + v[k + 1]) / 2;
    const L = sumGH(g, h, idx.filter((i) => X[i][f] <= thr)), R = sumGH(g, h, idx.filter((i) => X[i][f] > thr));
    out.push({ thr, gain: xgbGain(L.G, L.H, R.G, R.H, lambda, gamma) });
  }
  return out;
}

/** A depth-limited tree on gradient statistics. Leaf value is w* = −G/(H+λ). */
export function growXgb(X: number[][], g: number[], h: number[], idx: number[], o: { maxDepth: number; lambda?: number; gamma?: number; feats?: number[] }): TNode {
  const lambda = o.lambda ?? 0, gamma = o.gamma ?? 0, feats = o.feats ?? X[0].map((_, f) => f);
  let next = 0;
  const go = (ix: number[], depth: number): TNode => {
    const { G, H } = sumGH(g, h, ix);
    const node: TNode = { id: next++, depth, idx: ix, n: ix.length, value: wStar(G, H, lambda), feat: -1, thr: 0, gain: 0, l: null, r: null };
    if (depth >= o.maxDepth || ix.length < 2) return node;
    let best = { f: -1, thr: 0, gain: 0 };
    for (const f of feats) {
      const order = [...ix].sort((a, b) => X[a][f] - X[b][f]);
      let GL = 0, HL = 0;
      for (let k = 0; k + 1 < order.length; k++) {
        GL += g[order[k]]; HL += h[order[k]];
        const a = X[order[k]][f], b = X[order[k + 1]][f];
        if (a === b) continue;
        const gn = xgbGain(GL, HL, G - GL, H - HL, lambda, gamma);
        if (gn > best.gain + 1e-12) best = { f, thr: (a + b) / 2, gain: gn };
      }
    }
    if (best.f < 0) return node;
    node.feat = best.f; node.thr = best.thr; node.gain = best.gain;
    node.l = go(ix.filter((i) => X[i][best.f] <= best.thr), depth + 1);
    node.r = go(ix.filter((i) => X[i][best.f] > best.thr), depth + 1);
    return node;
  };
  return go(idx, 0);
}

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const mse = (a: number[], b: number[]) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length;

/** Least-squares gradient boosting (Friedman's LS_Boost) with depth-2 trees and shrinkage ν. */
export function gbRun(nu: number, M: number, depth = 2) {
  const F0 = mean(TRAIN.sold);
  const F = new Array(N).fill(F0), Ft = new Array(TEST.y.length).fill(F0), ones = new Array(N).fill(1);
  const steps: { tree: TNode | null; F: number[]; train: number; test: number }[] = [{ tree: null, F: [...F], train: mse(F, TRAIN.sold), test: mse(Ft, TEST.sold) }];
  for (let m = 0; m < M; m++) {
    const g = F.map((v, i) => v - TRAIN.sold[i]);
    const tree = growXgb(TRAIN.X, g, ones, ALL, { maxDepth: depth });
    for (let i = 0; i < N; i++) F[i] += nu * predict(tree, TRAIN.X[i]);
    for (let i = 0; i < Ft.length; i++) Ft[i] += nu * predict(tree, TEST.X[i]);
    steps.push({ tree, F: [...F], train: mse(F, TRAIN.sold), test: mse(Ft, TEST.sold) });
  }
  return { F0, steps };
}

export const GB_NUS = [1, 0.5, 0.2, 0.1, 0.05];
export const GB_M = 200;
export const GB_STEP_MAX = 12;
export const getGbSteps = lazy(() => GB_NUS.map((nu) => gbRun(nu, GB_STEP_MAX)));
export const getShrink = lazy(() => GB_NUS.map((nu) => {
  const run = gbRun(nu, GB_M);
  const test = run.steps.map((s) => s.test), train = run.steps.map((s) => s.train);
  let best = 0;
  test.forEach((v, m) => { if (v < test[best]) best = m; });
  return { nu, test, train, best, bestTest: test[best] };
}));

/** The function-space picture: two days, their losses as functions of their predictions. */
export const PAIR = (() => {
  // the slowest and the busiest day of the ledger
  let lo = 0, hi = 0;
  TRAIN.sold.forEach((p, i) => { if (p < TRAIN.sold[lo]) lo = i; if (p > TRAIN.sold[hi]) hi = i; });
  return { i: [lo, hi], y: [TRAIN.sold[lo], TRAIN.sold[hi]], F0: mean(TRAIN.sold) };
})();

/* ------------------------------------------------------------------ */
/* 06 · XGBoost: one leaf's quadratic, and split gain with λ and γ      */
/* ------------------------------------------------------------------ */

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export const BASE_P = mean(TRAIN.y);
export const BASE_LOGIT = Math.log(BASE_P / (1 - BASE_P));
export const BASE_SOLD = mean(TRAIN.sold);

/** Gradient statistics at round 1 for squared loss on bowls sold (g = F − y, h = 1) and log loss on "busy" (g = p − y, h = p(1 − p)). */
export const GH = {
  sq: { g: TRAIN.sold.map((p) => BASE_SOLD - p), h: TRAIN.sold.map(() => 1) },
  log: { g: TRAIN.y.map((y) => BASE_P - y), h: TRAIN.y.map(() => BASE_P * (1 - BASE_P)) },
};

/** The leaf we zoom into: the cold side of the root split from 01 (17 days, the busy ones among them). */
export const LEAF = (() => {
  const s = ROOT.per[ROOT.win], idx = ALL.filter((i) => TRAIN.X[i][s.f] <= s.thr);
  const sq = sumGH(GH.sq.g, GH.sq.h, idx), lg = sumGH(GH.log.g, GH.log.h, idx);
  return { idx, sq, log: lg };
})();

/** Exact loss of the leaf as a function of the leaf weight w (sum over its days), next to its quadratic. */
export function leafLoss(kind: "sq" | "log", w: number) {
  let s = 0;
  for (const i of LEAF.idx) {
    if (kind === "sq") s += 0.5 * (TRAIN.sold[i] - (BASE_SOLD + w)) ** 2;
    else { const p = sigmoid(BASE_LOGIT + w); s += -(TRAIN.y[i] * Math.log(p) + (1 - TRAIN.y[i]) * Math.log(1 - p)); }
  }
  return s;
}
export function leafLoss0(kind: "sq" | "log") { return leafLoss(kind, 0); }
/** Where the exact leaf loss bottoms out: the mean residual for squared loss; for log loss, the leaf's own log-odds minus the start. */
export const LEAF_EXACT = (() => {
  const pos = LEAF.idx.reduce((s, i) => s + TRAIN.y[i], 0), n = LEAF.idx.length;
  return { sq: -LEAF.sq.G / LEAF.sq.H, log: Math.log(pos / (n - pos)) - BASE_LOGIT, pos, n };
})();

/** Split gain on the training table with squared loss on bowls sold at round 1 (g = F₀ − y, h = 1), for any threshold. */
export const XGB_LAMBDA = 1;
export function xgbSplitAt(f: number, thr: number, lambda = XGB_LAMBDA, gamma = 0) {
  const L = sumGH(GH.sq.g, GH.sq.h, ALL.filter((i) => TRAIN.X[i][f] <= thr)), R = sumGH(GH.sq.g, GH.sq.h, ALL.filter((i) => TRAIN.X[i][f] > thr));
  return { L, R, gain: L.H > 0 && R.H > 0 ? xgbGain(L.G, L.H, R.G, R.H, lambda, gamma) : -gamma };
}
export const XGB_BEST = [0, 1].map((f) => argmaxGain(xgbCurve(TRAIN.X, GH.sq.g, GH.sq.h, ALL, f, XGB_LAMBDA, 0)));

/* ------------------------------------------------------------------ */
/* 07 · LightGBM: histogram bins, GOSS, leaf-wise growth                */
/* ------------------------------------------------------------------ */

export const BIG_N = 2000;
export const GOSS_ROUNDS = 4;
export const getBig = lazy(() => {
  const d = makeData(BIG_N, 4242, false);
  const idx = Array.from({ length: BIG_N }, (_, i) => i);
  // gradients of log loss after GOSS_ROUNDS rounds of depth-3 boosting with ν = 0.5: confident rows have small |g|
  const F = new Array(BIG_N).fill(Math.log(mean(d.y) / (1 - mean(d.y))));
  for (let m = 0; m < GOSS_ROUNDS; m++) {
    const p = F.map(sigmoid), g = p.map((v, i) => v - d.y[i]), h = p.map((v) => v * (1 - v));
    const t = growXgb(d.X, g, h, idx, { maxDepth: 3, lambda: 1 });
    for (let i = 0; i < BIG_N; i++) F[i] += 0.5 * predict(t, d.X[i]);
  }
  const g = F.map((v, i) => sigmoid(v) - d.y[i]);
  const g0 = d.sold.map((p) => mean(d.sold) - p);       // squared loss on bowls sold at round 1: the histogram picture
  const g1 = d.y.map((y) => mean(d.y) - y);            // log loss on "busy" at round 1 (h is the same for every row): leaf-wise growth
  return { d, idx, g, g0, g1 };
});

/** LightGBM's variance gain (their Eq. 1 with all rows): (1/n)[(ΣgL)²/nL + (ΣgR)²/nR]; thresholds at every distinct value. */
export function varGainExact(X: number[][], g: number[], f: number) {
  const order = X.map((_, i) => i).sort((a, b) => X[a][f] - X[b][f]);
  const n = order.length, G = order.reduce((s, i) => s + g[i], 0), out: { thr: number; gain: number }[] = [];
  let GL = 0;
  for (let k = 0; k + 1 < n; k++) {
    GL += g[order[k]];
    const a = X[order[k]][f], b = X[order[k + 1]][f];
    if (a === b) continue;
    const nL = k + 1, nR = n - nL;
    out.push({ thr: (a + b) / 2, gain: ((GL * GL) / nL + ((G - GL) * (G - GL)) / nR) / n });
  }
  return out;
}

/** Equal-count bin edges (as LightGBM builds them from the data), then the same gain evaluated only at bin edges. */
export function binEdges(X: number[][], f: number, bins: number) {
  const v = X.map((x) => x[f]).sort((a, b) => a - b), edges: number[] = [];
  for (let k = 1; k < bins; k++) {
    const q = v[Math.floor((k * v.length) / bins)], p = v[Math.floor((k * v.length) / bins) - 1];
    const e = (p + q) / 2;
    if (!edges.length || e > edges[edges.length - 1] + 1e-9) edges.push(e);
  }
  return edges;
}
export function varGainBinned(X: number[][], g: number[], f: number, bins: number) {
  const edges = binEdges(X, f, bins), cnt = new Array(edges.length + 1).fill(0), sum = new Array(edges.length + 1).fill(0);
  X.forEach((x, i) => {
    let b = 0;
    while (b < edges.length && x[f] > edges[b]) b++;
    cnt[b]++; sum[b] += g[i];
  });
  const n = X.length, G = sum.reduce((a, b) => a + b, 0), out: { thr: number; gain: number }[] = [];
  let nL = 0, GL = 0;
  for (let b = 0; b < edges.length; b++) {
    nL += cnt[b]; GL += sum[b];
    const nR = n - nL;
    if (nL && nR) out.push({ thr: edges[b], gain: ((GL * GL) / nL + ((G - GL) * (G - GL)) / nR) / n });
  }
  return { edges, cnt, sum, out };
}
export function argmaxGain(c: { thr: number; gain: number }[]) { return c.reduce((b, v) => (v.gain > b.gain ? v : b), { thr: 0, gain: -Infinity }); }


export const GOSS_A = 0.1;
export const GOSS_F = 1;    // split on temperature
export const GOSS_BS = [0.05, 0.1, 0.2, 0.3, 0.4];

/** Orders used by every draw: rows by |g| (largest first) and rows by temperature. */
export const getGossBase = lazy(() => {
  const { d, g } = getBig();
  const byG = g.map((_, i) => i).sort((p, q) => Math.abs(g[q]) - Math.abs(g[p]));
  const byX = d.X.map((_, i) => i).sort((p, q) => d.X[p][GOSS_F] - d.X[q][GOSS_F]);
  const exact = varGainExact(d.X, g, GOSS_F), best = argmaxGain(exact);
  return { d, g, byG, byX, exact, best };
});

/** GOSS (Alg. 2): keep the top a·n rows by |g|, sample b·n of the rest, weight the sampled ones by (1 − a)/b. Uniform: (a + b)·n rows at random, weight n / count. */
export function sampleRows(a: number, b: number, seed: number, goss: boolean) {
  const { g, byG } = getGossBase(), n = g.length, r = rng(seed);
  const topN = Math.round(a * n), randN = Math.round(b * n), w = new Array(n).fill(0);
  if (goss) {
    byG.slice(0, topN).forEach((i) => { w[i] = 1; });
    const rest = byG.slice(topN);
    for (let k = 0; k < randN; k++) { const j = k + Math.floor(r() * (rest.length - k)); [rest[k], rest[j]] = [rest[j], rest[k]]; w[rest[k]] = (1 - a) / b; }
  } else {
    const all = g.map((_, i) => i), take = topN + randN;
    for (let k = 0; k < take; k++) { const j = k + Math.floor(r() * (n - k)); [all[k], all[j]] = [all[j], all[k]]; w[all[k]] = n / take; }
  }
  return w;
}

/** The variance gain estimated from the sampled rows only (weighted gradient sums and weighted counts), at the exact thresholds. */
export function varGainWeighted(w: number[]) {
  const { d, g, byX, exact } = getGossBase(), n = g.length;
  let G = 0, W = 0;
  byX.forEach((i) => { G += w[i] * g[i]; W += w[i]; });
  let k = 0, GL = 0, WL = 0;
  return exact.map(({ thr }) => {
    while (k < n && d.X[byX[k]][GOSS_F] <= thr) { const i = byX[k]; GL += w[i] * g[i]; WL += w[i]; k++; }
    const WR = W - WL;
    return { thr, gain: WL > 0 && WR > 0 ? ((GL * GL) / WL + ((G - GL) * (G - GL)) / WR) / n : 0 };
  });
}

/** How much gain the split chosen from the sample gives up, against the best split on all rows; averaged over draws. */
const gossMemo = new Map<string, { goss: number; uni: number }>();
export function gossLoss(b: number, draws = 80) {
  const key = `${b}:${draws}`;
  const hit = gossMemo.get(key);
  if (hit) return hit;
  const { exact, best } = getGossBase();
  const go = (goss: boolean) => {
    let s = 0;
    for (let k = 0; k < draws; k++) {
      const est = varGainWeighted(sampleRows(GOSS_A, b, 900 + k, goss));
      const pick = est.reduce((bi, v, j) => (v.gain > est[bi].gain ? j : bi), 0);
      s += (best.gain - exact[pick].gain) / best.gain;
    }
    return s / draws;
  };
  const out = { goss: go(true), uni: go(false) };
  gossMemo.set(key, out);
  return out;
}
/** Grow to L leaves on gradient statistics, level by level or always splitting the leaf with the largest gain. */
export function growTo(X: number[][], g: number[], L: number, leafWise: boolean) {
  const n = X.length, h = new Array(n).fill(1);
  type Leaf = { idx: number[]; depth: number; box: [number, number, number, number]; split: { f: number; thr: number; gain: number } | null };
  const findSplit = (idx: number[]) => {
    const { G, H } = sumGH(g, h, idx);
    let best = { f: -1, thr: 0, gain: 0 };
    for (const f of [0, 1]) {
      const order = [...idx].sort((a, b) => X[a][f] - X[b][f]);
      let GL = 0, HL = 0;
      for (let k = 0; k + 1 < order.length; k++) {
        GL += g[order[k]]; HL += h[order[k]];
        const a = X[order[k]][f], b = X[order[k + 1]][f];
        if (a === b) continue;
        const gn = xgbGain(GL, HL, G - GL, H - HL, 0, 0);
        if (gn > best.gain) best = { f, thr: (a + b) / 2, gain: gn };
      }
    }
    return best.f < 0 ? null : best;
  };
  const mk = (idx: number[], depth: number, box: [number, number, number, number]): Leaf => ({ idx, depth, box, split: findSplit(idx) });
  let leaves: Leaf[] = [mk(X.map((_, i) => i), 0, DOM)];
  let total = 0;
  const history: { leaves: { box: [number, number, number, number]; depth: number }[]; total: number }[] = [];
  const record = () => history.push({ leaves: leaves.map((l) => ({ box: l.box, depth: l.depth })), total });
  record();
  while (leaves.length < L) {
    let pick = -1;
    if (leafWise) {
      leaves.forEach((l, k) => { if (l.split && (pick < 0 || l.split.gain > (leaves[pick].split?.gain ?? 0))) pick = k; });
    } else {
      const dmin = Math.min(...leaves.filter((l) => l.split).map((l) => l.depth));
      pick = leaves.findIndex((l) => l.split && l.depth === dmin);
    }
    if (pick < 0) break;
    const l = leaves[pick], s = l.split!;
    total += s.gain;
    const bl: [number, number, number, number] = [...l.box], br: [number, number, number, number] = [...l.box];
    if (s.f === 0) { bl[1] = s.thr; br[0] = s.thr; } else { bl[3] = s.thr; br[2] = s.thr; }
    const A = mk(l.idx.filter((i) => X[i][s.f] <= s.thr), l.depth + 1, bl), B = mk(l.idx.filter((i) => X[i][s.f] > s.thr), l.depth + 1, br);
    leaves = [...leaves.slice(0, pick), A, B, ...leaves.slice(pick + 1)];
    record();
  }
  return history;
}
export const LEAVES_MAX = 16;
export const getGrowth = lazy(() => {
  const { d, g1 } = getBig();
  const level = growTo(d.X, g1, LEAVES_MAX, false), leaf = growTo(d.X, g1, LEAVES_MAX, true);
  // share of the gradients' spread (centred sum of squares) that the leaves explain; with h = 1 and λ = 0 each gain is half an SSE drop
  const G = g1.reduce((s, v) => s + v, 0), sse = g1.reduce((s, v) => s + v * v, 0) - (G * G) / g1.length;
  const share = (h: { total: number }[]) => h.map((x) => (2 * x.total) / sse);
  return { level, leaf, levelShare: share(level), leafShare: share(leaf) };
});

/* ------------------------------------------------------------------ */
/* 08 · Trees against a smooth, rotation-invariant learner              */
/* ------------------------------------------------------------------ */

/** Cholesky solve of (K + λI) α = y. */
function solveSym(K: number[][], y: number[]) {
  const n = y.length, L = K.map((r) => r.slice());
  for (let j = 0; j < n; j++) {
    let s = L[j][j];
    for (let k = 0; k < j; k++) s -= L[j][k] * L[j][k];
    const d = Math.sqrt(Math.max(s, 1e-12));
    L[j][j] = d;
    for (let i = j + 1; i < n; i++) {
      let t = L[i][j];
      for (let k = 0; k < j; k++) t -= L[i][k] * L[j][k];
      L[i][j] = t / d;
    }
  }
  const z = new Array(n).fill(0), x = new Array(n).fill(0);
  for (let i = 0; i < n; i++) { let s = y[i]; for (let k = 0; k < i; k++) s -= L[i][k] * z[k]; z[i] = s / L[i][i]; }
  for (let i = n - 1; i >= 0; i--) { let s = z[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; }
  return { x, L };
}
const sqd = (a: number[], b: number[]) => a.reduce((s, v, k) => s + (v - b[k]) ** 2, 0);

/** RBF kernel ridge regression; the bandwidth and ridge are picked by leave-one-out error on the training rows. */
export function krr(X: number[][], y: number[], widths: number[], lambdas: number[]) {
  const n = y.length, ym = mean(y), yc = y.map((v) => v - ym);
  let best = { loo: Infinity, s: widths[0], lam: lambdas[0], alpha: [] as number[] };
  for (const s of widths) for (const lam of lambdas) {
    const K = X.map((a) => X.map((b) => Math.exp(-sqd(a, b) / (2 * s * s))));
    const A = K.map((r, i) => r.map((v, j) => v + (i === j ? lam : 0)));
    const { x: alpha, L } = solveSym(A, yc);
    // diag of K (K+λI)^{-1} = 1 − λ diag((K+λI)^{-1})
    let loo = 0;
    for (let i = 0; i < n; i++) {
      const e = new Array(n).fill(0); e[i] = 1;
      const z = new Array(n).fill(0);
      for (let r = 0; r < n; r++) { let t = e[r]; for (let k = 0; k < r; k++) t -= L[r][k] * z[k]; z[r] = t / L[r][r]; }
      const inv = z.reduce((a, v) => a + v * v, 0);
      const fit = yc[i] - lam * alpha[i], hii = 1 - lam * inv;
      loo += ((yc[i] - fit) / Math.max(1 - hii, 1e-9)) ** 2;
    }
    if (loo < best.loo) best = { loo, s, lam, alpha };
  }
  const predictK = (x: number[]) => ym + X.reduce((acc, a, i) => acc + best.alpha[i] * Math.exp(-sqd(a, x) / (2 * best.s * best.s)), 0);
  return { s: best.s, lam: best.lam, predict: predictK };
}

/** Boosted stumps in one variable (λ = 0): the tree side of the jump experiment. */
function boostStumps1d(x: number[], y: number[], M: number, nu: number) {
  const X = x.map((v) => [v]), ones = y.map(() => 1), F0 = mean(y), F = y.map(() => F0), trees: TNode[] = [];
  const idx = y.map((_, i) => i);
  for (let m = 0; m < M; m++) {
    const g = F.map((v, i) => v - y[i]);
    const t = growXgb(X, g, ones, idx, { maxDepth: 1 });
    trees.push(t);
    for (let i = 0; i < F.length; i++) F[i] += nu * predict(t, X[i]);
  }
  return (v: number) => trees.reduce((s, t) => s + nu * predict(t, [v]), F0);
}

export const SLICE_T = 7;            // °C: the slice through the table for the jump picture
export const SMOOTH_LS = [0, 0.5, 1, 1.5, 2, 2.5, 3];
export const SLICE_GRID = Array.from({ length: 191 }, (_, k) => k / 10);
export const getJumpData = lazy(() => {
  const r = rng(31337), n = 60, x: number[] = [], y: number[] = [];
  for (let i = 0; i < n; i++) { const m = Math.round(R_HI * 10 * r()) / 10, rain = Math.round((R_HI - m) * 10) / 10; x.push(rain); y.push(Math.round(trueSold(rain, SLICE_T) + NOISE * gauss(r))); }
  return { x, y, truth: SLICE_GRID.map((m) => trueSold(m, SLICE_T)) };
});
type JumpRow = { ls: number; ys: number[]; tree: number[]; kern: number[]; treeErr: number; kernErr: number; width: number };
const jumpMemo = new Map<number, JumpRow>();
export const jumpReady = (j: number) => jumpMemo.has(j);
/** Smooth the training sales with a Gaussian kernel of length-scale ℓ (as Grinsztajn et al. did), refit both learners, score against the true rule. */
export function jumpRow(j: number): JumpRow {
  const hit = jumpMemo.get(j);
  if (hit) return hit;
  const { x, y, truth } = getJumpData(), ls = SMOOTH_LS[j];
  const ys = ls === 0 ? y : x.map((xi) => {
    let s = 0, z = 0;
    x.forEach((xj, q) => { const k = Math.exp(-((xi - xj) ** 2) / (2 * ls * ls)); s += k * y[q]; z += k; });
    return s / z;
  });
  const tf = boostStumps1d(x, ys, 150, 0.1);
  const kf = krr(x.map((v) => [v]), ys, [0.5, 1, 1.5, 2, 3, 4], [0.03, 0.1, 0.3, 1]);
  const tree = SLICE_GRID.map((m) => tf(m)), kern = SLICE_GRID.map((m) => kf.predict([m]));
  const row = { ls, ys, tree, kern, treeErr: mse(tree, truth), kernErr: mse(kern, truth), width: kf.s };
  jumpMemo.set(j, row);
  return row;
}

/** Kernel ridge with a fixed bandwidth s and ridge λ, by one Cholesky solve on a precomputed squared-distance matrix. */
function krrFitD(D2: number[][], rows: number[], y: number[], s: number, lam: number) {
  const ys = rows.map((i) => y[i]), ym = mean(ys), yc = ys.map((v) => v - ym);
  const A = rows.map((i, a) => rows.map((j, b) => Math.exp(-D2[i][j] / (2 * s * s)) + (a === b ? lam : 0)));
  const al = solveSym(A, yc).x;
  return (d2: (j: number) => number) => ym + rows.reduce((acc, j, a) => acc + al[a] * Math.exp(-d2(j) / (2 * s * s)), 0);
}
/** Bandwidth (a multiple of the median distance) and ridge picked by 3-fold cross-validation, then refit on all rows. */
function krrTuned(X: number[][], y: number[]) {
  const n = X.length, D2 = X.map((a) => X.map((b) => sqd(a, b)));
  const ds: number[] = [];
  for (let i = 0; i < n; i += 2) for (let j = i + 1; j < n; j += 2) ds.push(Math.sqrt(D2[i][j]));
  ds.sort((a, b) => a - b);
  const med = ds[Math.floor(ds.length / 2)];
  let best = { e: Infinity, c: 1, lam: 1 };
  for (const c of [0.25, 0.4, 0.6, 1]) for (const lam of [0.1, 0.3]) {
    let e = 0;
    for (let fold = 0; fold < 3; fold++) {
      const fit = X.map((_, i) => i).filter((i) => i % 3 !== fold), hold = X.map((_, i) => i).filter((i) => i % 3 === fold);
      const p = krrFitD(D2, fit, y, c * med, lam);
      hold.forEach((i) => { if ((p((j) => D2[i][j]) >= 0.5 ? 1 : 0) !== y[i]) e++; });
    }
    if (e < best.e) best = { e, c, lam };
  }
  const all = X.map((_, i) => i), p = krrFitD(D2, all, y, best.c * med, best.lam);
  return { c: best.c, lam: best.lam, predict: (x: number[]) => p((j) => sqd(X[j], x)) };
}
/** Gradient-boosted trees on log loss: 60 depth-2 trees, ν = 0.15, λ = 1. */
export const TAB_M = 60, TAB_NU = 0.15, TAB_D = 2;
function gbdtCls(X: number[][], y: number[]) {
  const n = y.length, idx = y.map((_, i) => i), F0 = Math.log(mean(y) / (1 - mean(y))), F = new Array(n).fill(F0), trees: TNode[] = [];
  for (let m = 0; m < TAB_M; m++) {
    const p = F.map(sigmoid), g = p.map((v, i) => v - y[i]), h = p.map((v) => v * (1 - v));
    const t = growXgb(X, g, h, idx, { maxDepth: TAB_D, lambda: 1 });
    trees.push(t);
    for (let i = 0; i < n; i++) F[i] += TAB_NU * predict(t, X[i]);
  }
  return { trees, predict: (x: number[]) => sigmoid(trees.reduce((s, t) => s + TAB_NU * predict(t, x), F0)) };
}
const err01 = (f: (x: number[]) => number, X: number[][], y: number[]) => X.reduce((s, x, i) => s + ((f(x) >= 0.5 ? 1 : 0) !== y[i] ? 1 : 0), 0) / y.length;

export const TAB_N = 200, TAB_TEST = 500;
export const NOISE_K = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
export const ROT_DEG = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45];
export const TAB_PROBE = 0;           // the row whose neighbours we watch
export const KNN = 5;

export const getTabData = lazy(() => {
  const tr = makeData(TAB_N, 2718, false), te = makeData(TAB_TEST, 3141, false);
  const mu = [0, 1].map((f) => mean(tr.X.map((x) => x[f]))), sd = [0, 1].map((f) => Math.sqrt(mean(tr.X.map((x) => (x[f] - mu[f]) ** 2))));
  const r = rng(555), maxK = NOISE_K[NOISE_K.length - 1];
  const etr = tr.y.map(() => Array.from({ length: maxK }, () => gauss(r))), ete = te.y.map(() => Array.from({ length: maxK }, () => gauss(r)));
  const z = (x: number[]) => [(x[0] - mu[0]) / sd[0], (x[1] - mu[1]) / sd[1]];
  return { tr, te, etr, ete, z, mu, sd };
});

/** The probe's nearest rows when distance runs over the two real columns plus k noise columns (cheap, no fitting). */
export function noiseNear(k: number) {
  const { tr, etr, z } = getTabData();
  const X = tr.X.map((x, i) => [...z(x), ...etr[i].slice(0, k)]), p = X[TAB_PROBE];
  return X.map((x, i) => ({ i, d: sqd(x, p) })).filter((o) => o.i !== TAB_PROBE).sort((a, b) => a.d - b.d).slice(0, KNN).map((o) => o.i);
}

type NoiseRow = { k: number; treeErr: number; kernErr: number; splits: number; noiseSplits: number; noiseGain: number };
const noiseMemo = new Map<number, NoiseRow>();
export const noiseReady = (j: number) => noiseMemo.has(j);
/** Uninformative columns: k columns of pure noise next to the two real ones; both learners fitted from scratch. */
export function noiseRow(j: number): NoiseRow {
  const hit = noiseMemo.get(j);
  if (hit) return hit;
  const { tr, te, etr, ete, z } = getTabData(), k = NOISE_K[j];
  const Xtr = tr.X.map((x, i) => [...z(x), ...etr[i].slice(0, k)]), Xte = te.X.map((x, i) => [...z(x), ...ete[i].slice(0, k)]);
  const G = gbdtCls(Xtr, tr.y), K = krrTuned(Xtr, tr.y);
  let splits = 0, noiseSplits = 0, gainAll = 0, gainNoise = 0;
  G.trees.forEach((t) => nodes(t).forEach((nd) => { if (nd.l) { splits++; gainAll += nd.gain; if (nd.feat >= 2) { noiseSplits++; gainNoise += nd.gain; } } }));
  const row = { k, treeErr: err01(G.predict, Xte, te.y), kernErr: err01(K.predict, Xte, te.y), splits, noiseSplits, noiseGain: gainAll > 0 ? gainNoise / gainAll : 0 };
  noiseMemo.set(j, row);
  return row;
}

/** Rotation: with two noise columns, turn each real column toward its own noise column by θ. */
export const ROT_K = 2;
function rotView(x: number[], e: number[], th: number, z: (x: number[]) => number[]) {
  const [u, v] = z(x), c = Math.cos(th), s = Math.sin(th);
  return [c * u - s * e[0], c * v - s * e[1], s * u + c * e[0], s * v + c * e[1]];
}
const rotXY = (th: number) => {
  const { tr, te, etr, ete, z } = getTabData();
  return { Xtr: tr.X.map((x, i) => rotView(x, etr[i], th, z)), Xte: te.X.map((x, i) => rotView(x, ete[i], th, z)) };
};
/** The kernel learner sees only distances, which a rotation keeps, so one fit serves every angle. */
export const getRotKern = lazy(() => {
  const { tr, te } = getTabData(), v = rotXY(0), K = krrTuned(v.Xtr, tr.y);
  return err01(K.predict, v.Xte, te.y);
});
type RotRow = { deg: number; treeErr: number; pts: number[][]; y: number[]; cart: TNode };
const rotMemo = new Map<number, RotRow>();
export const rotReady = (j: number) => rotMemo.has(j);
export function rotRow(j: number): RotRow {
  const hit = rotMemo.get(j);
  if (hit) return hit;
  const { tr, te } = getTabData(), deg = ROT_DEG[j], v = rotXY((deg * Math.PI) / 180), G = gbdtCls(v.Xtr, tr.y);
  // the drawn plane: the temperature column and its noise partner, rainy days (≥ 10 mm) only, cut by one small tree
  const near = tr.X.map((_, i) => i).filter((i) => tr.X[i][0] >= NEAR);
  const pts = near.map((i) => [v.Xtr[i][1], v.Xtr[i][3]]), y = near.map((i) => tr.y[i]);
  const cart = growCls({ X: pts, sold: near.map((i) => tr.sold[i]), y }, pts.map((_, q) => q), { maxDepth: 3, minLeaf: 2 });
  const row = { deg, treeErr: err01(G.predict, v.Xte, te.y), pts, y, cart };
  rotMemo.set(j, row);
  return row;
}
/** Where the rainy days turn busy, in standardised temperature units: 136 − 4t + r + 36 ≥ 140, so t ≤ 8 + r / 4, taken at r = 15 mm. */
export function rotEdge() {
  const { mu, sd } = getTabData();
  return (8 + 15 / 4 - mu[1]) / sd[1];
}
