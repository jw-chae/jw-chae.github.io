/** Numbers behind the stochastic-process chapter (Markov chain, random walk, Brownian motion, SDE, Itô,
 *  Fokker–Planck, Langevin, reverse SDE). Import-free so node can run it to check the prose. */

/* ------------------------------------------------------------------ */
/* randomness: a seeded generator so the figures and the prose agree   */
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

/** Standard normal draws from a uniform generator (Box–Muller, both halves used). */
export function normal(r: () => number) {
  let spare: number | null = null;
  return () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    let u = 0;
    while (u === 0) u = r();
    const v = r(), m = Math.sqrt(-2 * Math.log(u));
    spare = m * Math.sin(2 * Math.PI * v);
    return m * Math.cos(2 * Math.PI * v);
  };
}

export const gpdf = (x: number, mu: number, v: number) => Math.exp(-((x - mu) ** 2) / (2 * v)) / Math.sqrt(2 * Math.PI * v);
/** Standard normal CDF (Abramowitz–Stegun 7.1.26, error below 2e-7). */
export function phi(z: number) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  const e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e);
}

export function meanStd(a: ArrayLike<number>) {
  let s = 0, q = 0;
  for (let i = 0; i < a.length; i++) s += a[i];
  const m = s / a.length;
  for (let i = 0; i < a.length; i++) q += (a[i] - m) ** 2;
  return { mean: m, std: Math.sqrt(q / a.length) };
}

/** Counts of values in equal bins over [lo, hi), as fractions of all values divided by bin width (a density). */
export function histDensity(a: ArrayLike<number>, lo: number, hi: number, bins: number) {
  const c = new Array(bins).fill(0), w = (hi - lo) / bins;
  for (let i = 0; i < a.length; i++) { const k = Math.floor((a[i] - lo) / w); if (k >= 0 && k < bins) c[k]++; }
  return c.map((v) => v / a.length / w);
}

/* ------------------------------------------------------------------ */
/* 01 · Markov chain on three spots of the line: −1, 0, +1             */
/* ------------------------------------------------------------------ */

export type Mat = number[][];
export const SPOTS = [-1, 0, 1];
/** Row i: where a particle at spot i goes next. The two ends are sticky, the middle is not. */
export const P0: Mat = [[0.8, 0.2, 0], [0.4, 0.2, 0.4], [0, 0.1, 0.9]];

export const stepDist = (mu: number[], P: Mat) => [0, 1, 2].map((j) => mu[0] * P[0][j] + mu[1] * P[1][j] + mu[2] * P[2][j]);

/** Stationary distribution of a 3-state chain: π_i is proportional to the principal minor of I − P without row and column i. */
export function stationary(P: Mat) {
  const A = P.map((row, i) => row.map((v, j) => (i === j ? 1 : 0) - v));
  const minor = (k: number) => { const idx = [0, 1, 2].filter((i) => i !== k); const [a, b] = idx; return A[a][a] * A[b][b] - A[a][b] * A[b][a]; };
  const m = [minor(0), minor(1), minor(2)].map((v) => Math.max(0, v));
  const s = m[0] + m[1] + m[2];
  return s > 1e-12 ? m.map((v) => v / s) : [1 / 3, 1 / 3, 1 / 3];
}

/** Modulus of the second eigenvalue of a 3-state stochastic matrix: the other two roots have sum tr − 1 and product det. */
export function lambda2(P: Mat) {
  const tr = P[0][0] + P[1][1] + P[2][2];
  const det = P[0][0] * (P[1][1] * P[2][2] - P[1][2] * P[2][1]) - P[0][1] * (P[1][0] * P[2][2] - P[1][2] * P[2][0]) + P[0][2] * (P[1][0] * P[2][1] - P[1][1] * P[2][0]);
  const s = tr - 1, d = s * s - 4 * det;
  if (d < 0) return Math.sqrt(Math.max(0, det));
  const r = Math.sqrt(d);
  return Math.max(Math.abs((s + r) / 2), Math.abs((s - r) / 2));
}

export const tv = (a: number[], b: number[]) => 0.5 * a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);
export const halfLife = (lam: number) => (lam <= 0 ? 0 : lam >= 1 ? Infinity : Math.log(2) / -Math.log(lam));

/** The chain with one knob: ℓ = chance of leaving the −1 end (the +1 end leaves at ℓ/2). π(−1) : π(+1) stays 1 : 2. */
export const leaveMatrix = (l: number): Mat => [[1 - l, l, 0], [0.4, 0.2, 0.4], [0, l / 2, 1 - l / 2]];
export const LEAVE0 = 0.2;

/** Distance (total variation) to π after n steps, starting with everyone at one spot. */
export function mixCurve(P: Mat, start: number, n: number) {
  const pi = stationary(P);
  let mu = [0, 0, 0];
  mu[start] = 1;
  const out = [tv(mu, pi)];
  for (let k = 0; k < n; k++) { mu = stepDist(mu, P); out.push(tv(mu, pi)); }
  return out;
}

/** One step of many particles on the chain. */
export function hop(states: Uint8Array, P: Mat, r: () => number) {
  for (let i = 0; i < states.length; i++) {
    const row = P[states[i]], u = r();
    states[i] = u < row[0] ? 0 : u < row[0] + row[1] ? 1 : 2;
  }
}
export const CHAIN_N = 300;

/* ------------------------------------------------------------------ */
/* 02 · random walk                                                    */
/* ------------------------------------------------------------------ */

export const WALKERS = 2000, WALK_N = 400;

/** Positions of `count` walkers over n ±1 steps (row-major: walker k at step j is a[k * (n + 1) + j]). */
export function walkPaths(count: number, n: number, p: number, seed: number) {
  const r = rng(seed), a = new Int16Array(count * (n + 1));
  for (let k = 0; k < count; k++) {
    let x = 0;
    const o = k * (n + 1);
    for (let j = 1; j <= n; j++) { x += r() < p ? 1 : -1; a[o + j] = x; }
  }
  return a;
}
export function walkColumn(a: Int16Array, count: number, n: number, j: number) {
  const c = new Float64Array(count);
  for (let k = 0; k < count; k++) c[k] = a[k * (n + 1) + j];
  return c;
}
/** Step at which the drift (2p − 1)n overtakes the spread 2√(p(1 − p)n). */
export const crossover = (p: number) => (Math.abs(2 * p - 1) < 1e-9 ? Infinity : (4 * p * (1 - p)) / (2 * p - 1) ** 2);

/* ------------------------------------------------------------------ */
/* 03 · Brownian motion                                                */
/* ------------------------------------------------------------------ */

export const PIECES = [4, 16, 64, 256, 1024];

/** count coin-flip paths on [0, 1] with n steps of size h; row-major like walkPaths. */
export function coinPaths(count: number, n: number, h: number, seed: number) {
  const r = rng(seed), a = new Float32Array(count * (n + 1));
  for (let k = 0; k < count; k++) {
    let x = 0;
    const o = k * (n + 1);
    for (let j = 1; j <= n; j++) { x += r() < 0.5 ? h : -h; a[o + j] = x; }
  }
  return a;
}

export const FINE = 4096;
/** One Brownian path on [0, 1] at FINE resolution: W[0] = 0, increments N(0, 1/FINE). */
export function brownPath(seed: number) {
  const z = normal(rng(seed)), W = new Float64Array(FINE + 1), sd = Math.sqrt(1 / FINE);
  for (let j = 1; j <= FINE; j++) W[j] = W[j - 1] + sd * z();
  return W;
}
/** An ordinary smooth curve on [0, 1], for comparison with the Brownian path. */
export const smooth = (t: number) => 0.9 * Math.sin(2.2 * Math.PI * t) * (1 - 0.35 * t);
export function smoothPath() {
  const a = new Float64Array(FINE + 1);
  for (let j = 0; j <= FINE; j++) a[j] = smooth(j / FINE);
  return a;
}
/** Sum of squared and absolute increments of a FINE path cut into n equal pieces. */
export function variation(W: ArrayLike<number>, n: number) {
  const s = FINE / n;
  let sq = 0, ab = 0;
  for (let i = 0; i < n; i++) { const d = W[(i + 1) * s] - W[i * s]; sq += d * d; ab += Math.abs(d); }
  return { sq, ab };
}
export const QV_SEED = 11;

/* ------------------------------------------------------------------ */
/* the running two-bump density: 30% around −1, 70% around +1           */
/* ------------------------------------------------------------------ */

export const BUMP = { m: 1, s: 0.3, wl: 0.3 };
export type Comp = { w: number; mu: number; v: number };
export const bumps = (m = BUMP.m, s = BUMP.s, wl = BUMP.wl): Comp[] => [{ w: wl, mu: -m, v: s * s }, { w: 1 - wl, mu: m, v: s * s }];
export const mixPdf = (x: number, c: Comp[]) => c.reduce((a, k) => a + k.w * gpdf(x, k.mu, k.v), 0);
/** d/dx log p for a Gaussian mixture: the score. */
export function mixScore(x: number, c: Comp[]) {
  let num = 0, den = 0;
  for (const k of c) { const q = k.w * gpdf(x, k.mu, k.v); den += q; num += (q * -(x - k.mu)) / k.v; }
  return den > 1e-300 ? num / den : -x;
}
/** Share of the first (left) component at x: the posterior P(left | x). */
export function leftShare(x: number, c: Comp[]) {
  const a = c[0].w * gpdf(x, c[0].mu, c[0].v), b = c[1].w * gpdf(x, c[1].mu, c[1].v);
  return a + b > 1e-300 ? a / (a + b) : x < 0 ? 1 : 0;
}
export function sampleMix(count: number, c: Comp[], seed: number) {
  const r = rng(seed), z = normal(rng(seed + 1)), a = new Float64Array(count);
  for (let i = 0; i < count; i++) { const k = r() < c[0].w ? c[0] : c[1]; a[i] = k.mu + Math.sqrt(k.v) * z(); }
  return a;
}
/** The density minimum between the two bumps. */
export function valley(c: Comp[]) {
  let a = c[0].mu + 1e-3, b = c[1].mu - 1e-3;
  for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (mixScore(m, c) < 0) a = m; else b = m; }
  return (a + b) / 2;
}
export function massBelow(x: number, c: Comp[]) { return c.reduce((s, k) => s + k.w * phi((x - k.mu) / Math.sqrt(k.v)), 0); }

/* ------------------------------------------------------------------ */
/* 04 · SDE, Euler–Maruyama, Ornstein–Uhlenbeck                        */
/* ------------------------------------------------------------------ */

/** OU dX = −θX dt + g dW from x0: exact mean and variance at t. */
export function ouMoments(x0: number, theta: number, g: number, t: number) {
  if (theta < 1e-9) return { mean: x0, v: g * g * t };
  const e = Math.exp(-theta * t);
  return { mean: x0 * e, v: (g * g * (1 - e * e)) / (2 * theta) };
}
export const OU_DT = 0.01, OU_T = 4;
/** Euler–Maruyama paths of OU, row-major count × (steps + 1). */
export function ouPaths(count: number, x0: number, theta: number, g: number, seed: number, T = OU_T, dt = OU_DT) {
  const n = Math.round(T / dt), z = normal(rng(seed)), a = new Float32Array(count * (n + 1)), sd = g * Math.sqrt(dt);
  for (let k = 0; k < count; k++) {
    let x = x0;
    const o = k * (n + 1);
    a[o] = x;
    for (let j = 1; j <= n; j++) { x = x - theta * x * dt + sd * z(); a[o + j] = x; }
  }
  return a;
}

/** The forward process of diffusion in its simplest form: OU with θ = 1, g = √2, so the end is N(0, 1). */
export const FWD_T = 3;
export const fwdComps = (t: number, c: Comp[] = bumps()): Comp[] => {
  const e = Math.exp(-t);
  return c.map((k) => ({ w: k.w, mu: k.mu * e, v: k.v * e * e + 1 - e * e }));
};
export const FWD_DT = 0.01;
export function fwdPaths(count: number, c: Comp[], seed: number, T = FWD_T, dt = FWD_DT) {
  const x0 = sampleMix(count, c, seed), n = Math.round(T / dt), z = normal(rng(seed + 7)), a = new Float32Array(count * (n + 1)), sd = Math.sqrt(2 * dt);
  for (let k = 0; k < count; k++) {
    let x = x0[k];
    const o = k * (n + 1);
    a[o] = x;
    for (let j = 1; j <= n; j++) { x = x - x * dt + sd * z(); a[o + j] = x; }
  }
  return a;
}
/** Total variation distance between two densities on a grid. */
export function tvDensity(f: (x: number) => number, g: (x: number) => number, lo = -6, hi = 6, n = 2400) {
  const h = (hi - lo) / n;
  let s = 0;
  for (let i = 0; i < n; i++) { const x = lo + (i + 0.5) * h; s += Math.abs(f(x) - g(x)) * h; }
  return s / 2;
}

/* ------------------------------------------------------------------ */
/* 05 · Itô                                                            */
/* ------------------------------------------------------------------ */

/** Functions of X = gW: their value, curvature, and the exact mean E f(gW_t) from Itô's lemma. */
export const ITO_FS = [
  { key: "sq", f: (x: number) => x * x, f2: () => 2, exact: (g: number, t: number) => g * g * t },
  { key: "cos", f: (x: number) => Math.cos(x), f2: (x: number) => -Math.cos(x), exact: (g: number, t: number) => Math.exp((-g * g * t) / 2) },
  { key: "exp", f: (x: number) => Math.exp(x), f2: (x: number) => Math.exp(x), exact: (g: number, t: number) => Math.exp((g * g * t) / 2) },
];
export const ITO_T = 2, ITO_STEPS = 200, ITO_N = 2000;
/** Running average of f(gW_t) over ITO_N Brownian paths, at each of ITO_STEPS + 1 times. */
export function itoAverage(fi: number, g: number, seed: number) {
  const z = normal(rng(seed)), dt = ITO_T / ITO_STEPS, sd = g * Math.sqrt(dt), f = ITO_FS[fi].f;
  const x = new Float64Array(ITO_N), avg = new Float64Array(ITO_STEPS + 1);
  avg[0] = f(0);
  for (let j = 1; j <= ITO_STEPS; j++) {
    let s = 0;
    for (let i = 0; i < ITO_N; i++) { x[i] += sd * z(); s += f(x[i]); }
    avg[j] = s / ITO_N;
  }
  return avg;
}
/** A walk from X₀ = 1 over [0, 1] in n steps, and the two parts of the change in f(X) = X²:
 *  the tangent part Σ 2X ΔX and the curvature part Σ (ΔX)². Coin-flip steps ±√Δt, or the smooth X = 1 + 0.9t.
 *  Their sum is exactly X_t² − 1. */
export function itoWalk(n: number, brown: boolean, seed: number) {
  const r = rng(seed), dt = 1 / n, X = new Float64Array(n + 1), lin = new Float64Array(n + 1), curv = new Float64Array(n + 1);
  X[0] = 1;
  for (let j = 1; j <= n; j++) {
    const dx = brown ? (r() < 0.5 ? 1 : -1) * Math.sqrt(dt) : 0.9 * dt;
    lin[j] = lin[j - 1] + 2 * X[j - 1] * dx;
    curv[j] = curv[j - 1] + dx * dx;
    X[j] = X[j - 1] + dx;
  }
  return { X, lin, curv };
}
export const TAYLOR_NS = [4, 16, 64, 256, 1024];

/* ------------------------------------------------------------------ */
/* 06 · Fokker–Planck                                                  */
/* ------------------------------------------------------------------ */

/** The two-bump cloud under OU with only the drift, only the diffusion, or both (θ = 1, g = √2). */
export type FpMode = 0 | 1 | 2;
export function fpComps(mode: FpMode, t: number, c: Comp[] = bumps()): Comp[] {
  const e = Math.exp(-t);
  if (mode === 0) return c.map((k) => ({ w: k.w, mu: k.mu * e, v: k.v * e * e }));
  if (mode === 1) return c.map((k) => ({ w: k.w, mu: k.mu, v: k.v + 2 * t }));
  return fwdComps(t, c);
}
/** The two terms of ∂p/∂t at x: drift −∂(fp)/∂x with f = −x, and diffusion ½g²∂²p/∂x² with g² = 2. */
export function fpTerms(x: number, c: Comp[]) {
  let p = 0, p1 = 0, p2 = 0;
  for (const k of c) {
    const q = k.w * gpdf(x, k.mu, k.v), u = (x - k.mu) / k.v;
    p += q; p1 += -u * q; p2 += (u * u - 1 / k.v) * q;
  }
  return { p, drift: p + x * p1, diff: p2 };
}
export function fpPaths(count: number, mode: FpMode, seed: number, T = FWD_T, dt = FWD_DT) {
  const x0 = sampleMix(count, bumps(), seed), n = Math.round(T / dt), z = normal(rng(seed + 7)), a = new Float32Array(count * (n + 1)), sd = Math.sqrt(2 * dt);
  for (let k = 0; k < count; k++) {
    let x = x0[k];
    const o = k * (n + 1);
    a[o] = x;
    for (let j = 1; j <= n; j++) { x = x + (mode === 1 ? 0 : -x * dt) + (mode === 0 ? 0 : sd * z()); a[o + j] = x; }
  }
  return a;
}

/** Drift = score of the two-bump p, noise g: the stationary density is p^{2/g²}, normalised. */
export const STAT_LO = -2.6, STAT_HI = 2.6, STAT_N = 520;
export function tempered(g: number, c: Comp[] = bumps()) {
  const h = (STAT_HI - STAT_LO) / STAT_N, k = 2 / (g * g);
  const ys = Array.from({ length: STAT_N + 1 }, (_, i) => Math.pow(mixPdf(STAT_LO + i * h, c), k));
  const z = ys.reduce((s, v) => s + v, 0) * h;
  const v0 = valley(c);
  let left = 0;
  ys.forEach((y, i) => { if (STAT_LO + i * h < v0) left += y * h; });
  return { ys: ys.map((y) => y / z), left: left / z };
}
/** Probability flows through x when the density is p itself: drift flow f·p = p', diffusion flow −½g²p'. */
export function flows(x: number, g: number, c: Comp[] = bumps()) {
  const p = mixPdf(x, c), d1 = mixScore(x, c) * p;
  return { drift: d1, diff: -0.5 * g * g * d1, net: (1 - 0.5 * g * g) * d1 };
}

/* ------------------------------------------------------------------ */
/* 07 · Langevin                                                       */
/* ------------------------------------------------------------------ */

export const LANG_N = 1000, LANG_STEPS = 600, LANG_SEED = 21;
export type LangState = { x: Float64Array; z: () => number; k: number };
/** Particles for Langevin: N(0, 1) starting points and their own noise stream. */
export function langInit(seed = LANG_SEED, count = LANG_N): LangState {
  const z0 = normal(rng(seed)), x = new Float64Array(count);
  for (let i = 0; i < count; i++) x[i] = z0();
  return { x, z: normal(rng(seed + 3)), k: 0 };
}
/** x ← x + ε ∇log p(x) + √(2ε) z for every particle. With the noise off it is gradient ascent on log p. */
export function langStep(st: LangState, eps: number, noise: boolean, c: Comp[] = bumps()) {
  const sd = Math.sqrt(2 * eps), x = st.x;
  for (let i = 0; i < x.length; i++) x[i] += eps * mixScore(x[i], c) + (noise ? sd * st.z() : 0);
  st.k++;
}
export function langevin(eps: number, noise: boolean, steps: number, c: Comp[] = bumps(), seed = LANG_SEED, count = LANG_N) {
  const st = langInit(seed, count);
  for (let k = 0; k < steps; k++) langStep(st, eps, noise, c);
  return st.x;
}
export const fracBelow = (a: ArrayLike<number>, v: number) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] < v) n++; return n / a.length; };
/** Spread inside the right bump: standard deviation of the particles past the valley. */
export function rightSpread(a: ArrayLike<number>, v: number) { const r: number[] = []; for (let i = 0; i < a.length; i++) if (a[i] > v) r.push(a[i]); return meanStd(r).std; }
/** Unadjusted Langevin on one Gaussian N(m, s²): the stationary spread is s / √(1 − ε / (2s²)). */
export const ulaSpread = (eps: number, s = BUMP.s) => s / Math.sqrt(1 - eps / (2 * s * s));

/** Langevin on a grid: a birth–death Markov chain whose stationary distribution is p (rates e^{−ΔU/2}/h², U = −log p).
 *  Returns the share left of the valley, starting from N(0, 1), at log-spaced times. */
export const SEPS = [0.6, 0.8, 1, 1.2, 1.4];
export type SepCurve = { t: number[]; left: number[]; dist: number[][]; xs: number[]; target: number; v: number };
const sepCache = new Map<number, SepCurve>();
export function sepCurve(m: number) {
  const hit = sepCache.get(m);
  if (hit) return hit;
  const c = bumps(m), lo = -3.2, hi = 3.2, n = 129, h = (hi - lo) / (n - 1);
  const xs = Array.from({ length: n }, (_, i) => lo + i * h);
  const U = xs.map((x) => -Math.log(mixPdf(x, c)));
  const up = xs.map((_, i) => (i < n - 1 ? Math.exp(-(U[i + 1] - U[i]) / 2) / (h * h) : 0));
  const dn = xs.map((_, i) => (i > 0 ? Math.exp(-(U[i - 1] - U[i]) / 2) / (h * h) : 0));
  const out = Math.max(...xs.map((_, i) => up[i] + dn[i]));
  const tau = 0.5 / out;
  const M: Float64Array[] = xs.map((_, i) => { const row = new Float64Array(n); row[i] = 1 - tau * (up[i] + dn[i]); if (i < n - 1) row[i + 1] = tau * up[i]; if (i > 0) row[i - 1] = tau * dn[i]; return row; });
  const v0 = valley(c);
  let p = xs.map((x) => gpdf(x, 0, 1));
  const s0 = p.reduce((a, b) => a + b, 0);
  p = p.map((q) => q / s0);
  const share = (q: number[]) => q.reduce((a, b, i) => a + (xs[i] < v0 ? b : 0), 0);
  const mul = (q: number[], A: Float64Array[]) => { const r = new Array(n).fill(0); for (let i = 0; i < n; i++) { const qi = q[i]; if (qi === 0) continue; const row = A[i]; for (let j = 0; j < n; j++) r[j] += qi * row[j]; } return r; };
  const sq = (A: Float64Array[]) => A.map((row) => { const r = new Float64Array(n); for (let k = 0; k < n; k++) { const a = row[k]; if (a === 0) continue; const ak = A[k]; for (let j = 0; j < n; j++) r[j] += a * ak[j]; } return r; });
  const t: number[] = [0], left: number[] = [share(p)], dist: number[][] = [p];
  // pw[k] = M^(2^k); p walks through the times τ·2^j, with a midpoint τ·(2^(j−1) + 2^(j−2)) in between
  const pw = [M];
  p = mul(p, M); t.push(tau); left.push(share(p)); dist.push(p);
  for (let j = 1; j <= 34; j++) {
    if (j >= 2) { const q = mul(p, pw[j - 2]); t.push(tau * (2 ** (j - 1) + 2 ** (j - 2))); left.push(share(q)); dist.push(q); }
    p = mul(p, pw[j - 1]); t.push(tau * 2 ** j); left.push(share(p)); dist.push(p);
    if (tau * 2 ** j > 2e5) break;
    pw.push(sq(pw[j - 1]));
  }
  const res: SepCurve = { t, left, dist, xs, target: massBelow(v0, c), v: v0 };
  sepCache.set(m, res);
  return res;
}
/** Time at which the left share first comes within `frac` of the way from its start to the target. */
export function settleTime(curve: { t: number[]; left: number[]; target: number }, frac = 0.5) {
  const a = curve.left[0], b = curve.target;
  for (let i = 1; i < curve.t.length; i++) if (Math.abs(curve.left[i] - b) <= (1 - frac) * Math.abs(a - b)) return curve.t[i];
  return Infinity;
}

/** SGLD on the mean of 100 numbers: posterior N(ȳ, 1/100). Gradient from minibatches of 10. */
export const SG = { N: 100, batch: 10, chains: 400, steps: 3000, seed: 31 };
export function sgData() { const z = normal(rng(SG.seed)); return Array.from({ length: SG.N }, () => 0.5 + z()); }
export const EPSS = [0.0001, 0.0002, 0.0005, 0.001, 0.002, 0.005];
const sgCache = new Map<string, Float64Array>();
export function sgRun(eps: number, inject: boolean) {
  const key = `${eps}-${inject}`, hit = sgCache.get(key);
  if (hit) return hit;
  const y = sgData(), r = rng(SG.seed + 1), z = normal(rng(SG.seed + 2)), th = new Float64Array(SG.chains), sd = Math.sqrt(2 * eps), scale = SG.N / SG.batch;
  for (let c = 0; c < SG.chains; c++) {
    let t = -0.5;
    for (let k = 0; k < SG.steps; k++) {
      let g = 0;
      for (let b = 0; b < SG.batch; b++) g += y[Math.floor(r() * SG.N)] - t;
      t += eps * scale * g + (inject ? sd * z() : 0);
    }
    th[c] = t;
  }
  sgCache.set(key, th);
  return th;
}
/** Per-step noise from the minibatch gradient (variance ε²·V) against the injected noise (variance 2ε). */
export function sgNoise(eps: number) {
  const y = sgData(), m = y.reduce((a, b) => a + b, 0) / SG.N, vy = y.reduce((a, b) => a + (b - m) ** 2, 0) / SG.N;
  const V = (SG.N * SG.N / SG.batch) * vy;
  return { grad: eps * eps * V, inject: 2 * eps, mean: m };
}

/* ------------------------------------------------------------------ */
/* 08 · reverse-time SDE and the probability flow ODE                  */
/* ------------------------------------------------------------------ */

export const REV_N = 1000, REV_STEPS = 300, REV_SEED = 41;
export const scoreAt = (x: number, t: number, c: Comp[] = bumps()) => mixScore(x, fwdComps(t, c));
export const leftAt = (x: number, t: number, c: Comp[] = bumps()) => leftShare(x, fwdComps(t, c));
/** Run from N(0, 1) at t = FWD_T back to t = 0. SDE: x ← x + (x + 2s)Δt + √(2Δt) z; ODE: x ← x + (x + s)Δt.
 *  Row-major count × (REV_STEPS + 1), column j is time FWD_T·(1 − j / REV_STEPS). */
export function reverseRun(ode: boolean, c: Comp[] = bumps(), seed = REV_SEED, count = REV_N) {
  const z0 = normal(rng(seed)), z = normal(rng(seed + 5)), dt = FWD_T / REV_STEPS, sd = Math.sqrt(2 * dt), n = REV_STEPS;
  const a = new Float32Array(count * (n + 1));
  for (let k = 0; k < count; k++) {
    let x = z0();
    const o = k * (n + 1);
    a[o] = x;
    for (let j = 1; j <= n; j++) {
      const t = FWD_T * (1 - (j - 1) / n), s = scoreAt(x, t, c);
      x = ode ? x + (x + s) * dt : x + (x + 2 * s) * dt + sd * z();
      a[o + j] = x;
    }
  }
  return a;
}
export function column(a: Float32Array, count: number, n: number, j: number) {
  const c = new Float64Array(count);
  for (let k = 0; k < count; k++) c[k] = a[k * (n + 1) + j];
  return c;
}
