/** Generalization chapter: every number in the prose and on the canvases comes from here. Import-free so node can run it. */

/* ------------------------------------------------------------------ */
/* random numbers, normal cdf, binomial                                 */
/* ------------------------------------------------------------------ */

export type P2 = [number, number];

/** mulberry32: a small seeded generator, so every "random" set on the page is the same for every reader. */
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
export function gauss(r: () => number) {
  let u = 0;
  while (u < 1e-12) u = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

/** Abramowitz and Stegun 7.1.26 (error below 1.5e-7). */
export function erf(x: number) {
  const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}
export const Phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));

/** log Γ by Lanczos (g = 7), for binomial probabilities. */
export function lgamma(x: number): number {
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  x -= 1;
  let a = c[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
export function binomPmf(n: number, p: number): number[] {
  const out: number[] = [];
  for (let k = 0; k <= n; k++) {
    const lp = lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + (k > 0 ? k * Math.log(p) : 0) + (n - k > 0 ? (n - k) * Math.log(1 - p) : 0);
    out.push(Math.exp(lp));
  }
  return out;
}
/** Smallest t such that P(|B/n − p| ≤ t) ≥ level for B ~ Bin(n, p): the exact spread Hoeffding is bounding. */
export function absDevQuantile(n: number, p: number, level: number) {
  const pmf = binomPmf(n, p);
  const ks = pmf.map((q, k) => ({ q, d: Math.abs(k / n - p) })).sort((a, b) => a.d - b.d);
  let acc = 0;
  for (let i = 0; i < ks.length; i++) {
    acc += ks[i].q;
    if (acc >= level - 1e-12 && (i === ks.length - 1 || ks[i + 1].d > ks[i].d + 1e-12)) return ks[i].d;
  }
  return ks[ks.length - 1].d;
}

/* ------------------------------------------------------------------ */
/* the 2-D running example: 매운맛 and 순한맛 bowls as two Gaussian blobs */
/* ------------------------------------------------------------------ */

/** Bowls measured as (x₁ redness of the broth, x₂ chili oil on top), both relative to the day's average. 매운맛 (y = +1) sit around MU, 순한맛 (y = −1) around −MU, both with spread SIG on each axis; each class has probability 1/2. */
export const MU: P2 = [0.7, 0.35];
export const SIG = 0.75;
export const N2 = 20;               // training points in the running set
export const SEED2 = 20;            // which 20 points (chosen once, see bound-check)
export type Pt = { x: P2; y: number };

export function samplePts(n: number, seed: number): Pt[] {
  const r = rng(seed);
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const y = r() < 0.5 ? 1 : -1;
    out.push({ x: [y * MU[0] + SIG * gauss(r), y * MU[1] + SIG * gauss(r)], y });
  }
  return out;
}
export const TRAIN: Pt[] = samplePts(N2, SEED2);

/** A line w·x + b = 0; 매운맛 is predicted on the side where w·x + b ≥ 0. */
export type Line = { w: P2; b: number };
export const predict = (L: Line, x: P2) => (L.w[0] * x[0] + L.w[1] * x[1] + L.b >= 0 ? 1 : -1);
export const errors = (L: Line, pts: Pt[]) => pts.reduce((s, p) => s + (predict(L, p.x) !== p.y ? 1 : 0), 0);
export const trainErr = (L: Line, pts: Pt[]) => errors(L, pts) / pts.length;

/** True risk of a line under the two Gaussians, in closed form. */
export function trueRisk(L: Line) {
  const nw = Math.hypot(L.w[0], L.w[1]);
  if (nw < 1e-12) return 0.5;
  const s = SIG * nw, m = L.w[0] * MU[0] + L.w[1] * MU[1];
  return 0.5 * Phi(-(m + L.b) / s) + 0.5 * Phi((-m + L.b) / s);
}
/** The best possible line (the perpendicular bisector of the two centres) and its risk. */
export const BAYES: Line = { w: [MU[0] / Math.hypot(MU[0], MU[1]), MU[1] / Math.hypot(MU[0], MU[1])], b: 0 };
export const BAYES_RISK = trueRisk(BAYES);

/** Line through two points a → b; the 매운맛 side is to the left of a → b. */
export function lineThrough(a: P2, b: P2): Line {
  const d: P2 = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(d[0], d[1]) || 1;
  const w: P2 = [-d[1] / n, d[0] / n];
  return { w, b: -(w[0] * a[0] + w[1] * a[1]) };
}

/* ------------------------------------------------------------------ */
/* exact search over every line: the rotating sweep                     */
/* ------------------------------------------------------------------ */

export type Sweep = { score: number; line: Line; gap: number };

/** Midpoint angles of the arcs between "order changes", so every way a line can cut the points is visited once per arc. */
function sweepAngles(xs: P2[]) {
  const ev: number[] = [];
  const TAU = Math.PI * 2;
  for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) {
    const a = Math.atan2(xs[j][1] - xs[i][1], xs[j][0] - xs[i][0]) + Math.PI / 2;
    ev.push(((a % TAU) + TAU) % TAU, (((a + Math.PI) % TAU) + TAU) % TAU);
  }
  if (ev.length === 0) return [0.3, 0.3 + Math.PI];
  ev.sort((a, b) => a - b);
  const mids: number[] = [];
  for (let i = 0; i < ev.length; i++) {
    const a = ev[i], b = i + 1 < ev.length ? ev[i + 1] : ev[0] + TAU;
    if (b - a > 1e-12) mids.push((a + b) / 2);
  }
  return mids;
}

/** Visit every labelling a line can make on xs: calls visit(order, k, proj, θ) where order[k..] are on the +1 side. */
function sweep(xs: P2[], visit: (order: number[], k: number, proj: number[], th: number) => void) {
  const n = xs.length, mids = sweepAngles(xs), proj = new Array<number>(n).fill(0);
  const order = xs.map((_, i) => i);
  for (const th of mids) {
    const c = Math.cos(th), s = Math.sin(th);
    for (let i = 0; i < n; i++) proj[i] = xs[i][0] * c + xs[i][1] * s;
    for (let i = 1; i < n; i++) {             // insertion sort: nearly sorted from the last arc
      const v = order[i];
      let j = i - 1;
      while (j >= 0 && proj[order[j]] > proj[v]) { order[j + 1] = order[j]; j--; }
      order[j + 1] = v;
    }
    for (let k = 0; k <= n; k++) visit(order, k, proj, th);
  }
}

/** The line that best agrees with target signs s (±1): maximises Σ s_i h(x_i). Ties go to the widest gap. */
export function bestLine(xs: P2[], s: number[]): Sweep {
  const n = xs.length;
  let best: Sweep = { score: -Infinity, line: { w: [1, 0], b: 0 }, gap: -1 };
  if (n === 0) return { score: 0, line: best.line, gap: 0 };
  const total = s.reduce((a, b) => a + b, 0);
  let pre = 0;
  sweep(xs, (order, k, proj, th) => {
    if (k === 0) pre = 0;
    const score = total - 2 * pre;
    const gap = k === 0 || k === n ? 0 : proj[order[k]] - proj[order[k - 1]];
    if (score > best.score + 1e-9 || (Math.abs(score - best.score) < 1e-9 && gap > best.gap)) {
      const t = k === 0 ? proj[order[0]] - 1 : k === n ? proj[order[n - 1]] + 1 : (proj[order[k - 1]] + proj[order[k]]) / 2;
      best = { score, line: { w: [Math.cos(th), Math.sin(th)], b: -t }, gap };
    }
    if (k < n) pre += s[order[k]];
  });
  return best;
}
/** Empirical risk minimisation over all lines. */
export function erm(pts: Pt[]) {
  const r = bestLine(pts.map((p) => p.x), pts.map((p) => p.y));
  return { line: r.line, errors: (pts.length - r.score) / 2, margin: r.gap / 2 };
}
/** How many different labellings lines make on these points (the growth function at this set). */
export function countLabellings(xs: P2[]) {
  const seen = new Set<number>();
  let mask = 0;
  const n = xs.length;
  sweep(xs, (order, k) => {
    if (k === 0) { mask = 0; for (let i = 0; i < n; i++) mask |= 1 << i; }
    seen.add(mask);
    if (k < n) mask &= ~(1 << order[k]);
  });
  return seen.size;
}
/** Can a line produce exactly these labels? (and the widest such line) */
export function separable(xs: P2[], labels: number[]) {
  const r = bestLine(xs, labels);
  return { ok: Math.abs(r.score - xs.length) < 1e-9, line: r.line };
}

/** Growth function of lines in the plane for points in general position, 2^n for comparison, and Sauer's bound with d = 3. */
export const growthLines = (n: number) => (n <= 3 ? 2 ** n : n * n - n + 2);
export function choose(n: number, k: number) { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return k < 0 || k > n ? 0 : r; }
export const sauer = (n: number, d: number) => { let s = 0; for (let i = 0; i <= Math.min(d, n); i++) s += choose(n, i); return s; };

/* ------------------------------------------------------------------ */
/* 01 · empirical risk vs true risk                                     */
/* ------------------------------------------------------------------ */

export const ERM0 = erm(TRAIN);
export const ERM0_TRAIN = ERM0.errors / N2;
export const ERM0_RISK = trueRisk(ERM0.line);
export const BAYES_TRAIN = trainErr(BAYES, TRAIN);

/** Draw many training sets of 20, fit ERM on each, record (training error, true risk). */
export function ermDraws(count: number, seed0 = 1000) {
  const out: { tr: number; R: number }[] = [];
  for (let k = 0; k < count; k++) {
    const S = samplePts(N2, seed0 + k), e = erm(S);
    out.push({ tr: e.errors / N2, R: trueRisk(e.line) });
  }
  return out;
}
export const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);

/* ------------------------------------------------------------------ */
/* 02 · Hoeffding for one fixed line                                    */
/* ------------------------------------------------------------------ */

/** Two-sided Hoeffding half-width: with probability ≥ 1 − δ, |R̂ − R| ≤ ε. */
export const hoeffEps = (n: number, delta: number) => Math.sqrt(Math.log(2 / delta) / (2 * n));
/** Test sets needed for half-width ε. */
export const hoeffN = (eps: number, delta: number) => Math.ceil(Math.log(2 / delta) / (2 * eps * eps));
/** One test set of size n drawn from the true distribution; returns the error rate of the line on it and the points. */
export function testSet(L: Line, n: number, r: () => number) {
  const pts: Pt[] = [];
  let e = 0;
  for (let i = 0; i < n; i++) {
    const y = r() < 0.5 ? 1 : -1;
    const p: Pt = { x: [y * MU[0] + SIG * gauss(r), y * MU[1] + SIG * gauss(r)], y };
    if (predict(L, p.x) !== y) e++;
    pts.push(p);
  }
  return { rate: e / n, pts };
}

/* ------------------------------------------------------------------ */
/* 03 · choosing among k lines: coin labels                             */
/* ------------------------------------------------------------------ */

export const POOL_K = 1000;
/** A fixed pool of random lines through the data region. */
export const POOL: Line[] = (() => {
  const r = rng(7), out: Line[] = [];
  for (let i = 0; i < POOL_K; i++) {
    const th = 2 * Math.PI * r(), t = -1.6 + 3.2 * r();
    out.push({ w: [Math.cos(th), Math.sin(th)], b: -t });
  }
  return out;
})();
/** Coin labels for the 20 running points: the label has nothing to do with x, so every line's true risk is exactly 0.5. */
export function coinLabels(seed: number, n = N2) { const r = rng(seed); return Array.from({ length: n }, () => (r() < 0.5 ? 1 : -1)); }
/** Training error of every pool line under the given labels, and the running minimum over the first k lines. */
export function poolErrors(labels: number[]) {
  const xs = TRAIN.map((p) => p.x);
  return POOL.map((L) => xs.reduce((s, x, i) => s + (predict(L, x) !== labels[i] ? 1 : 0), 0) / xs.length);
}
export function bestOfK(errs: number[], k: number) { let m = Infinity, at = 0; for (let i = 0; i < k; i++) if (errs[i] < m) { m = errs[i]; at = i; } return { err: m, at }; }
/** Many coin labellings: best training error among the first k lines, for each k in ks. */
export function unionDraws(count: number, ks: number[], seed0 = 500) {
  const out: number[][] = ks.map(() => []);
  for (let d = 0; d < count; d++) {
    const errs = poolErrors(coinLabels(seed0 + d));
    ks.forEach((k, j) => out[j].push(bestOfK(errs, k).err));
  }
  return out;
}
/** Union bound half-width over a finite class of size k. */
export const unionEps = (k: number, n: number, delta: number) => Math.sqrt(Math.log((2 * k) / delta) / (2 * n));
/** Exact 95% point of max_h |R̂ − R| over k independent coin classifiers (the worst case for the union bound). */
export function maxDevIndep(k: number, n: number, level = 0.95) {
  const pmf = binomPmf(n, 0.5);
  const devs = Array.from({ length: n + 1 }, (_, j) => Math.abs(j / n - 0.5));
  const ts = [...new Set(devs.map((d) => Math.round(d * 1e9) / 1e9))].sort((a, b) => a - b);
  for (const t of ts) {
    let F = 0;
    for (let j = 0; j <= n; j++) if (devs[j] <= t + 1e-12) F += pmf[j];
    if (Math.exp(k * Math.log(Math.min(1, F))) >= level) return t;
  }
  return 0.5;
}
/** Samples needed so that every one of k classifiers is within ε (finite-class PAC sample size). */
export const pacN = (k: number, eps: number, delta: number) => Math.ceil(Math.log((2 * k) / delta) / (2 * eps * eps));

/* ------------------------------------------------------------------ */
/* 04 · VC bound                                                        */
/* ------------------------------------------------------------------ */

/** Complexity term of the VC bound, √(2 d ln(e n / d) / n), valid for n > d + 1. */
export const vcTerm = (d: number, n: number) => (n > d + 1 ? Math.sqrt((2 * d * Math.log((Math.E * n) / d)) / n) : Infinity);
/** Confidence term shared by the Rademacher-type bounds (SSBD Thm 26.5 with c = 1). */
export const confTerm = (n: number, delta: number) => Math.sqrt((2 * Math.log(2 / delta)) / n);
/** Massart: R̂ ≤ √(2 ln N / n) for a class that makes N labellings on the sample. */
export const massart = (N: number, n: number) => Math.sqrt((2 * Math.log(N)) / n);

/* ------------------------------------------------------------------ */
/* 05 · Rademacher: fitting random signs                                */
/* ------------------------------------------------------------------ */

/** Best agreement with signs s for decision stumps (one threshold on x₁ or on x₂, either orientation). */
export function bestStump(xs: P2[], s: number[]) {
  const n = xs.length, total = s.reduce((a, b) => a + b, 0);
  let best = { score: -Infinity, axis: 0, t: 0, dir: 1 };
  for (let a = 0; a < 2; a++) {
    const o = xs.map((_, i) => i).sort((i, j) => xs[i][a] - xs[j][a]);
    let pre = 0;
    for (let k = 0; k <= n; k++) {
      const sc = total - 2 * pre;                  // +1 above the threshold
      const t = k === 0 ? xs[o[0]][a] - 0.3 : k === n ? xs[o[n - 1]][a] + 0.3 : (xs[o[k - 1]][a] + xs[o[k]][a]) / 2;
      if (sc > best.score) best = { score: sc, axis: a, t, dir: 1 };
      if (-sc > best.score) best = { score: -sc, axis: a, t, dir: -1 };
      if (k < n) pre += s[o[k]];
    }
  }
  return best;
}
export const CLASSES = ["stump", "line", "memo"] as const;
/** Correlation (1/n) Σ σ_i h(x_i) of the best h in each class, for one draw of signs. */
export function fitSigns(xs: P2[], s: number[]) {
  const n = xs.length;
  return [bestStump(xs, s).score / n, bestLine(xs, s).score / n, 1];
}
export const RAD_NS = [5, 10, 20, 40, 80];
export const RAD_DRAWS = 40;
/** One draw for the Rademacher curve: n fresh points, fresh signs, the best fit of each class. */
export function radOne(j: number, d: number, seed0 = 9000) {
  const n = RAD_NS[j], xs = samplePts(n, seed0 + 97 * j + d).map((p) => p.x), r = rng(seed0 + 31 * j + 7 * d + 1);
  return fitSigns(xs, xs.map(() => (r() < 0.5 ? 1 : -1)));
}
/** Monte Carlo estimate of R_n(H) = E_S E_σ sup_h (1/n) Σ σ_i h(x_i) for stumps, lines, and "memorise anything". */
export function radCurve(draws = RAD_DRAWS, seed0 = 9000) {
  return RAD_NS.map((_, j) => {
    const acc = [0, 0, 0];
    for (let d = 0; d < draws; d++) radOne(j, d, seed0).forEach((v, c) => { acc[c] += v; });
    return acc.map((v) => v / draws);
  });
}
/** Rademacher estimate for lines at n = 20, used again by the bound comparison at the end. */
export function radLines20() {
  let acc = 0;
  for (let d = 0; d < 200; d++) {
    const xs = samplePts(N2, 4242 + d).map((p) => p.x), r = rng(4243 + 7 * d);
    acc += bestLine(xs, xs.map(() => (r() < 0.5 ? 1 : -1))).score / N2;
  }
  return acc / 200;
}

/* ------------------------------------------------------------------ */
/* small linear algebra: least squares and minimum-norm solutions        */
/* ------------------------------------------------------------------ */

/** Householder QR of an m×p matrix with m ≥ p: returns the reflectors and R. */
function qr(A: number[][]) {
  const m = A.length, p = A[0].length, R = A.map((r) => r.slice()), V: number[][] = [];
  for (let j = 0; j < p; j++) {
    let nrm = 0;
    for (let i = j; i < m; i++) nrm += R[i][j] * R[i][j];
    nrm = Math.sqrt(nrm);
    const v = new Array<number>(m).fill(0);
    if (nrm < 1e-300) { V.push(v); continue; }
    const alpha = R[j][j] > 0 ? -nrm : nrm;
    for (let i = j; i < m; i++) v[i] = R[i][j];
    v[j] -= alpha;
    let vn = 0;
    for (let i = j; i < m; i++) vn += v[i] * v[i];
    if (vn < 1e-300) { V.push(new Array<number>(m).fill(0)); continue; }
    for (let c = j; c < p; c++) {
      let d = 0;
      for (let i = j; i < m; i++) d += v[i] * R[i][c];
      const f = (2 * d) / vn;
      for (let i = j; i < m; i++) R[i][c] -= f * v[i];
    }
    V.push(v.map((x) => x / Math.sqrt(vn)));
  }
  return { V, R };
}
/** Apply Qᵀ (product of reflectors) to a vector. */
function applyQt(V: number[][], y: number[]) {
  const z = y.slice();
  for (const v of V) { let d = 0; for (let i = 0; i < z.length; i++) d += v[i] * z[i]; for (let i = 0; i < z.length; i++) z[i] -= 2 * d * v[i]; }
  return z;
}
function applyQ(V: number[][], y: number[]) {
  const z = y.slice();
  for (let k = V.length - 1; k >= 0; k--) { const v = V[k]; let d = 0; for (let i = 0; i < z.length; i++) d += v[i] * z[i]; for (let i = 0; i < z.length; i++) z[i] -= 2 * d * v[i]; }
  return z;
}
/** Least squares when rows ≥ columns, the minimum-norm exact fit when rows < columns. */
export function lstsq(A: number[][], y: number[]): number[] {
  const m = A.length, p = A[0].length;
  if (m >= p) {
    const { V, R } = qr(A), z = applyQt(V, y), x = new Array<number>(p).fill(0);
    for (let i = p - 1; i >= 0; i--) {
      let s = z[i];
      for (let j = i + 1; j < p; j++) s -= R[i][j] * x[j];
      x[i] = Math.abs(R[i][i]) > 1e-300 ? s / R[i][i] : 0;
    }
    return x;
  }
  const At = Array.from({ length: p }, (_, j) => A.map((r) => r[j]));
  const { V, R } = qr(At), zz = new Array<number>(m).fill(0);
  for (let i = 0; i < m; i++) {                     // Rᵀ z = y
    let s = y[i];
    for (let j = 0; j < i; j++) s -= R[j][i] * zz[j];
    zz[i] = Math.abs(R[i][i]) > 1e-300 ? s / R[i][i] : 0;
  }
  const full = new Array<number>(p).fill(0);
  for (let i = 0; i < m; i++) full[i] = zz[i];
  return applyQ(V, full);
}

/* ------------------------------------------------------------------ */
/* the 1-D running example: 15 orders through the day, x = time (open −1, close +1), y = 다대기 spoons wanted over the usual */
/* ------------------------------------------------------------------ */

export const f1 = (x: number) => Math.sin(Math.PI * x);
export const NOISE1 = 0.3;
export const N1 = 15;
export type Pt1 = { x: number; y: number };
/** x at n evenly spaced places from −1 to 1; only the noise on y is random. */
export const xs1 = (n: number) => Array.from({ length: n }, (_, i) => -1 + (2 * i) / (n - 1));
export function sample1(n: number, seed: number): Pt1[] {
  const r = rng(seed);
  return xs1(n).map((x) => ({ x, y: f1(x) + NOISE1 * gauss(r) }));
}
export const SEED1 = 3;
export const TRAIN1: Pt1[] = sample1(N1, SEED1);
export const SET1: Pt1[] = sample1(30, SEED1 + 100);   // "more data": 30 points with their own noise
export const GRID1 = Array.from({ length: 401 }, (_, i) => -1 + (2 * i) / 400);

/** Legendre polynomials P_0..P_d at x (well conditioned on [−1, 1]). */
export function legendre(x: number, d: number) {
  const out = [1];
  if (d >= 1) out.push(x);
  for (let k = 1; k < d; k++) out.push(((2 * k + 1) * x * out[k] - k * out[k - 1]) / (k + 1));
  return out;
}
export function polyFit(pts: Pt1[], d: number) {
  const c = lstsq(pts.map((p) => legendre(p.x, d)), pts.map((p) => p.y));
  return (x: number) => legendre(x, d).reduce((s, v, i) => s + v * c[i], 0);
}
/** Expected squared error on a fresh point: ∫ (f̂ − f)² dx / 2 + noise². */
export function testMse(g: (x: number) => number) { let s = 0; for (const x of GRID1) { const e = g(x) - f1(x); s += e * e; } return s / GRID1.length + NOISE1 * NOISE1; }
export function trainMse(g: (x: number) => number, pts: Pt1[]) { return mean(pts.map((p) => (g(p.x) - p.y) ** 2)); }
export const DEG_MAX = N1 - 1;
/** Training and test error of the polynomial fit for every degree on the running 15 points. */
export function polyCurve() {
  return Array.from({ length: DEG_MAX + 1 }, (_, d) => { const g = polyFit(TRAIN1, d); return { d, train: trainMse(g, TRAIN1), test: testMse(g) }; });
}
/** Bias², variance and noise of the degree-d fit when only the noise on y is redrawn (x stays put).
 *  Least squares is linear in y, so both are exact: the average fit is the fit to the noiseless f(x_i),
 *  and the variance at x is noise² Σ_i ℓ_i(x)², with ℓ_i the fit to the i-th unit vector. 20 sampled refits are kept for drawing. */
export function biasVar(d: number, seed0 = 300) {
  const xs = xs1(N1), A = xs.map((x) => legendre(x, d));
  const evalAt = (c: number[]) => GRID1.map((x) => legendre(x, d).reduce((t, v, i) => t + v * c[i], 0));
  const avg = evalAt(lstsq(A, xs.map(f1)));
  const ell = xs.map((_, i) => evalAt(lstsq(A, xs.map((__, j) => (i === j ? 1 : 0)))));
  const bias2 = mean(GRID1.map((x, k) => (avg[k] - f1(x)) ** 2));
  const vr = mean(GRID1.map((_, k) => NOISE1 * NOISE1 * ell.reduce((t, l) => t + l[k] * l[k], 0)));
  const fits = Array.from({ length: 20 }, (_, r) => evalAt(lstsq(A, sample1(N1, seed0 + r).map((q) => q.y))));
  return { bias2, var: vr, noise: NOISE1 * NOISE1, avg, fits };
}

/* ------------------------------------------------------------------ */
/* 07 · past the interpolation point: minimum-norm polynomials          */
/* ------------------------------------------------------------------ */

/** Feature k is the orthonormal Legendre polynomial shrunk by 1/(k+1)^s, so a small coefficient norm means a calm curve (s = 1) or just a small L2 size (s = 0). */
export const DD_S = 1;
export const legRow = (x: number, p: number, s = DD_S) => legendre(x, p - 1).map((v, k) => (v * Math.sqrt(2 * k + 1)) / Math.pow(k + 1, s));
/** p features on the points: least squares while p ≤ n, the smallest-norm exact fit once p > n. For p ≤ n this is the same curve as polyFit with degree p − 1. */
export function mnFit(pts: Pt1[], p: number, s = DD_S) {
  const a = lstsq(pts.map((q) => legRow(q.x, p, s)), pts.map((q) => q.y));
  const g = (x: number) => { const r = legRow(x, p, s); let v = 0; for (let j = 0; j < p; j++) v += r[j] * a[j]; return v; };
  return { g, norm: Math.sqrt(a.reduce((t, v) => t + v * v, 0)) };
}
export const DD_PMAX = 100;
/** Test error, training error and coefficient norm for p = 1 .. DD_PMAX. */
export function ddCurve(pts: Pt1[], s = DD_S) {
  return Array.from({ length: DD_PMAX }, (_, i) => {
    const p = i + 1, fit = mnFit(pts, p, s);
    return { p, test: testMse(fit.g), train: trainMse(fit.g, pts), norm: fit.norm };
  });
}

/* ------------------------------------------------------------------ */
/* 07 · a wide network that memorises: true labels vs coin labels       */
/* ------------------------------------------------------------------ */

export const MEMO_P = 400;
export const MEMO_TEST = samplePts(4000, 99);
/** A one-hidden-layer ReLU net with a fixed random first layer; only the last layer is fitted (smallest-norm exact fit). */
export function memoNet(labels: number[], seed = 5) {
  const r = rng(seed), V: number[][] = [];
  for (let j = 0; j < MEMO_P; j++) V.push([1.5 * gauss(r), 1.5 * gauss(r), 1.5 * gauss(r)]);
  const feat = (x: P2) => V.map((v) => Math.max(0, v[0] * x[0] + v[1] * x[1] + v[2]) / Math.sqrt(MEMO_P));
  const a = lstsq(TRAIN.map((p) => feat(p.x)), labels);
  const f = (x: P2) => { const h = feat(x); let s = 0; for (let j = 0; j < h.length; j++) s += h[j] * a[j]; return s; };
  const trainE = TRAIN.reduce((s, p, i) => s + ((f(p.x) >= 0 ? 1 : -1) !== labels[i] ? 1 : 0), 0) / N2;
  const testE = MEMO_TEST.reduce((s, p) => s + ((f(p.x) >= 0 ? 1 : -1) !== p.y ? 1 : 0), 0) / MEMO_TEST.length;
  return { f, trainE, testE };
}
export const MEMO_COIN_SEED = 77;

/* ------------------------------------------------------------------ */
/* 08 · margin bound and PAC-Bayes on lines through the origin           */
/* ------------------------------------------------------------------ */

export const R_MAX = Math.max(...TRAIN.map((p) => Math.hypot(p.x[0], p.x[1])));
const unitAt = (th: number): P2 => [Math.cos(th), Math.sin(th)];
/** Signed distance y·(w·x) of each training point to the line through the origin with normal angle θ. */
export const margins = (th: number) => { const w = unitAt(th); return TRAIN.map((p) => p.y * (w[0] * p.x[0] + w[1] * p.x[1])); };
/** Fraction of training points that are wrong or closer than γ to the line. */
export const marginLoss = (th: number, g: number) => mean(margins(th).map((m) => (m < g ? 1 : 0)));
/** SSBD Thm 26.12 with the ramp loss of slope 1/γ: complexity 2R/(γ√n), confidence √(2 ln(2/δ)/n). */
export const marginTerm = (g: number, n: number, R = R_MAX) => (2 * R) / (g * Math.sqrt(n));
/** Samples needed before a complexity term drops to `target`. */
export const marginN = (g: number, target: number, R = R_MAX) => Math.ceil(((2 * R) / (g * target)) ** 2);
export function vcN(d: number, target: number) {
  let lo = d + 2, hi = d + 2;
  while (vcTerm(d, hi) > target) hi *= 2;
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (vcTerm(d, mid) > target) lo = mid; else hi = mid; }
  return hi;
}
/** Training error of the line through the origin at angle θ, and its true risk. */
export const angErr = (th: number) => { const w = unitAt(th); return errors({ w, b: 0 }, TRAIN) / N2; };
export const angRisk = (th: number) => trueRisk({ w: unitAt(th), b: 0 });
export const BAYES_TH = Math.atan2(MU[1], MU[0]);

/** Binary kl and its upper inverse: the largest p with kl(q‖p) ≤ c. */
export const klBin = (q: number, p: number) => {
  const a = q <= 0 ? 0 : q * Math.log(q / p), b = q >= 1 ? 0 : (1 - q) * Math.log((1 - q) / (1 - p));
  return a + b;
};
export function klInv(q: number, c: number) {
  let lo = q, hi = 1 - 1e-12;
  if (klBin(q, hi) <= c) return 1;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (klBin(q, m) > c) hi = m; else lo = m; }
  return lo;
}
export const PRIOR_S = 1;          // prior over the angle: N(0, 1²), fixed before seeing data
/** PAC-Bayes over the angle: posterior N(θ̂, s²). Returns the Gibbs training error, KL, bound (Dziugaite and Roy Thm 2.3) and true Gibbs risk. */
export function pacBayes(thHat: number, s: number, n = N2, delta = 0.05, errAt: (th: number) => number = angErr, riskAt: (th: number) => number = angRisk) {
  const K = 400;
  let w = 0, e = 0, R = 0;
  for (let i = 0; i <= K; i++) {
    const z = -4 + (8 * i) / K, q = Math.exp(-0.5 * z * z), th = thHat + s * z;
    w += q; e += q * errAt(th); R += q * riskAt(th);
  }
  const emp = e / w, kl = Math.log(PRIOR_S / s) + (s * s + thHat * thHat) / (2 * PRIOR_S * PRIOR_S) - 0.5;
  const c = (kl + Math.log(n / delta)) / (n - 1);
  return { emp, kl, bound: klInv(emp, c), risk: R / w };
}

/* ------------------------------------------------------------------ */
/* 09 · four bounds on forty training sets                              */
/* ------------------------------------------------------------------ */

export const READ_SETS = 40;
export const READ_TEST = 1000;
export const PB_GRID = Array.from({ length: 24 }, (_, i) => 0.02 * Math.pow(1.2, i));
/** For each of 40 training sets: ERM line, its training and true error, a held-out test error, and the PAC-Bayes ingredients. */
export function readSets(seed0 = 2000) {
  return Array.from({ length: READ_SETS }, (_, k) => {
    const S = samplePts(N2, seed0 + k), e = erm(S), R = trueRisk(e.line);
    const r = rng(seed0 + 50000 + k), te = testSet(e.line, READ_TEST, r).rate;
    // lines through the origin for PAC-Bayes: centre the posterior in the widest valley of training error
    const err = (th: number) => { const w = unitAt(th); return errors({ w, b: 0 }, S) / N2; };
    let bestE = 1, bestRun = 0, bestTh = 0, runStart = -1;
    const M = 720, errs = Array.from({ length: M }, (_, i) => err(-Math.PI + (2 * Math.PI * i) / M));
    bestE = Math.min(...errs);
    for (let i = 0; i <= M; i++) {
      const on = i < M && errs[i] === bestE;
      if (on && runStart < 0) runStart = i;
      if (!on && runStart >= 0) { if (i - runStart > bestRun) { bestRun = i - runStart; bestTh = -Math.PI + (2 * Math.PI * (runStart + i - 1)) / (2 * M); } runStart = -1; }
    }
    return { train: e.errors / N2, R, test: te, thHat: bestTh, err };
  });
}
/** PAC-Bayes bound with the posterior width picked from PB_GRID after seeing the data (δ split over the grid). */
export function readPacBayes(set: { thHat: number; err: (th: number) => number }, delta: number) {
  let best = { emp: 0, kl: 0, bound: 2, risk: 0.5, s: 0 };
  for (const s of PB_GRID) {
    const r = pacBayes(set.thHat, s, N2, delta / PB_GRID.length, set.err, angRisk);
    if (r.bound < best.bound) best = { ...r, s };
  }
  return best;
}
/** One-sided Hoeffding on a held-out test set. */
export const testBound = (rate: number, m: number, delta: number) => rate + Math.sqrt(Math.log(1 / delta) / (2 * m));
