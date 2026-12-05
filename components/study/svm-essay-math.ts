/** Arithmetic behind the SVM chapter's figures. Import-free so node can run it: every number the essay quotes
 *  comes from here and is checked by a node script (the KKT conditions included). The running example is the pass of a
 *  국밥 kitchen: every bowl gets two readings, x1 = how much saltier than the house standard (염도계), x2 = how much
 *  denser than the standard (농도계). y = +1 is a bowl the cook rejects (불량), y = -1 a good one. */

export type P = [number, number];
export type Pt = { p: P; y: number };

/* ------------------------------------------------------------------ */
/* small helpers                                                        */
/* ------------------------------------------------------------------ */

export const dotN = (a: number[], b: number[]) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export const dist2 = (a: number[], b: number[]) => { let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return s; };

/** Deterministic random numbers (mulberry32). */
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
function gaussPair(r: () => number): P {
  const u = Math.max(1e-12, r()), v = r();
  const m = Math.sqrt(-2 * Math.log(u));
  return [m * Math.cos(2 * Math.PI * v), m * Math.sin(2 * Math.PI * v)];
}

/* ------------------------------------------------------------------ */
/* the bowls                                                          */
/* ------------------------------------------------------------------ */

/** Good bowls of the first batch, near spec (0, 0). */
export const NORMAL1: P[] = [
  [-1.15, -0.35], [-0.6, 0.65], [0.05, -1.05], [0.55, 0.25], [-0.35, -0.25], [0.95, -0.5], [-0.75, -0.95],
];
/** Over-reduced bowls of the first batch (the stock boiled too long): saltier and denser than spec. */
export const REDUCED1: P[] = [
  [1.75, 1.85], [2.55, 0.95], [1.3, 2.65], [2.75, 2.25], [2.05, 3.05], [3.25, 1.55],
];
export const D1: Pt[] = [...NORMAL1.map((p) => ({ p, y: -1 })), ...REDUCED1.map((p) => ({ p, y: 1 }))];

/** 03: one bowl that reduced only a little, slightly saltier and denser, where the reader first finds it. */
export const ODD0: P = [1.05, 0.9];

/* ---- the ring: defects on every side of spec (05 to 08) ---- */

const R_IN = 1.45, R_OUT0 = 1.8, R_OUT1 = 3.6;
function ringSample(seed: number, nNormal: number, nDefect: number): Pt[] {
  const r = rng(seed), out: Pt[] = [];
  for (let i = 0; i < nNormal; i++) {
    const rad = R_IN * Math.sqrt(r()), a = 2 * Math.PI * r();
    out.push({ p: [rad * Math.cos(a), rad * Math.sin(a)], y: -1 });
  }
  for (let i = 0; i < nDefect; i++) {
    const rad = Math.sqrt(R_OUT0 * R_OUT0 + (R_OUT1 * R_OUT1 - R_OUT0 * R_OUT0) * r()), a = 2 * Math.PI * r();
    out.push({ p: [rad * Math.cos(a), rad * Math.sin(a)], y: 1 });
  }
  return out;
}
/** Training bowls for the kernel sections: the first batch plus later batches with watered-down, double-salted and thin defects. */
export const RING: Pt[] = [...D1, ...ringSample(7, 9, 14)];
/** Bowls held out to test the classifiers of 06 (same distribution as the later batches). */
export const RING_TEST: Pt[] = ringSample(101, 200, 200);
export const RING_RADII = { inner: R_IN, outer0: R_OUT0, outer1: R_OUT1 };

/* ------------------------------------------------------------------ */
/* kernels                                                              */
/* ------------------------------------------------------------------ */

export type Kern = (a: number[], b: number[]) => number;
export const linK: Kern = (a, b) => dotN(a, b);
export const polyK = (d: number): Kern => (a, b) => dotN(a, b) ** d;
export const rbfK = (gamma: number): Kern => (a, b) => Math.exp(-gamma * dist2(a, b));
/** The explicit degree-2 feature map whose dot product is (x·z)^2 in 2-D. */
export const phi2 = (x: P): number[] => [x[0] * x[0], Math.SQRT2 * x[0] * x[1], x[1] * x[1]];
/** 05: lift a bowl with its squared distance from spec as a third number. */
export const lift = (x: P): number[] => [x[0], x[1], x[0] * x[0] + x[1] * x[1]];

/* ------------------------------------------------------------------ */
/* the SVM solver: SMO with second-order working-set selection          */
/* (Platt 1998; Fan, Chen & Lin 2005, as in LIBSVM)                    */
/* ------------------------------------------------------------------ */

export type Fit = {
  xs: number[][]; ys: number[]; C: number; k: Kern; K: number[][];
  alpha: number[]; b: number; iters: number;
};

const TAU = 1e-12;

/** One SMO run. `onStep` sees alpha after every pair update (for the 04 trace). */
export function svmFit(xs: number[][], ys: number[], C: number, k: Kern, eps = 1e-10, maxIter = 200000, onStep?: (alpha: number[], G: number[]) => void): Fit {
  const n = xs.length;
  const K = xs.map((a) => xs.map((b) => k(a, b)));
  const Q = (i: number, j: number) => ys[i] * ys[j] * K[i][j];
  const alpha = new Array(n).fill(0), G = new Array(n).fill(-1);
  const up = (t: number) => (ys[t] > 0 ? alpha[t] < C : alpha[t] > 0);
  const low = (t: number) => (ys[t] > 0 ? alpha[t] > 0 : alpha[t] < C);
  let it = 0;
  for (; it < maxIter; it++) {
    let Gmax = -Infinity, i = -1;
    for (let t = 0; t < n; t++) if (up(t)) { const v = -ys[t] * G[t]; if (v >= Gmax) { Gmax = v; i = t; } }
    let Gmax2 = -Infinity, j = -1, best = Infinity;
    for (let t = 0; t < n; t++) {
      if (!low(t)) continue;
      const v = ys[t] * G[t];
      if (v >= Gmax2) Gmax2 = v;
      const gd = Gmax + v;
      if (gd > 0 && i >= 0) {
        let a = K[i][i] + K[t][t] - 2 * K[i][t];
        if (a <= 0) a = TAU;
        const od = -(gd * gd) / a;
        if (od <= best) { best = od; j = t; }
      }
    }
    if (i < 0 || j < 0 || Gmax + Gmax2 < eps) break;
    const ai = alpha[i], aj = alpha[j];
    if (ys[i] !== ys[j]) {
      let a = K[i][i] + K[j][j] + 2 * Q(i, j);
      if (a <= 0) a = TAU;
      const delta = (-G[i] - G[j]) / a, diff = alpha[i] - alpha[j];
      alpha[i] += delta; alpha[j] += delta;
      if (diff > 0) { if (alpha[j] < 0) { alpha[j] = 0; alpha[i] = diff; } }
      else if (alpha[i] < 0) { alpha[i] = 0; alpha[j] = -diff; }
      if (diff > 0) { if (alpha[i] > C) { alpha[i] = C; alpha[j] = C - diff; } }
      else if (alpha[j] > C) { alpha[j] = C; alpha[i] = C + diff; }
    } else {
      let a = K[i][i] + K[j][j] - 2 * Q(i, j);
      if (a <= 0) a = TAU;
      const delta = (G[i] - G[j]) / a, sum = alpha[i] + alpha[j];
      alpha[i] -= delta; alpha[j] += delta;
      if (sum > C) { if (alpha[i] > C) { alpha[i] = C; alpha[j] = sum - C; } }
      else if (alpha[j] < 0) { alpha[j] = 0; alpha[i] = sum; }
      if (sum > C) { if (alpha[j] > C) { alpha[j] = C; alpha[i] = sum - C; } }
      else if (alpha[i] < 0) { alpha[i] = 0; alpha[j] = sum; }
    }
    const di = alpha[i] - ai, dj = alpha[j] - aj;
    for (let t = 0; t < n; t++) G[t] += Q(i, t) * di + Q(j, t) * dj;
    onStep?.(alpha.slice(), G.slice());
  }
  return { xs, ys, C, k, K, alpha, b: biasOf(ys, alpha, G, C), iters: it };
}

/** The offset b from the gradient (LIBSVM's rho with the sign flipped): the average over free alphas, else the middle of the feasible range. */
export function biasOf(ys: number[], alpha: number[], G: number[], C: number) {
  let ub = Infinity, lb = -Infinity, sum = 0, nf = 0;
  for (let i = 0; i < ys.length; i++) {
    const yG = ys[i] * G[i];
    const atUp = alpha[i] >= C - 1e-12, atLow = alpha[i] <= 1e-12;
    if (atUp) { if (ys[i] < 0) ub = Math.min(ub, yG); else lb = Math.max(lb, yG); }
    else if (atLow) { if (ys[i] > 0) ub = Math.min(ub, yG); else lb = Math.max(lb, yG); }
    else { nf++; sum += yG; }
  }
  const rho = nf > 0 ? sum / nf : (Number.isFinite(ub) && Number.isFinite(lb) ? (ub + lb) / 2 : Number.isFinite(ub) ? ub : Number.isFinite(lb) ? lb : 0);
  return -rho;
}

export const decide = (f: Fit, x: number[]) => {
  let s = f.b;
  for (let i = 0; i < f.xs.length; i++) if (f.alpha[i] > 0) s += f.alpha[i] * f.ys[i] * f.k(f.xs[i], x);
  return s;
};
/** w = Σ α_i y_i x_i, for a linear kernel. */
export const weightOf = (alpha: number[], ys: number[], xs: number[][]) => {
  const w = new Array(xs[0].length).fill(0);
  alpha.forEach((a, i) => { if (a > 0) xs[i].forEach((v, d) => { w[d] += a * ys[i] * v; }); });
  return w;
};
export const svIdx = (f: Fit, tol = 1e-7) => f.alpha.map((a, i) => (a > tol ? i : -1)).filter((i) => i >= 0);

/** KKT residuals at the solution: how far it is from satisfying each condition (all should be ~0). */
export function kkt(f: Fit) {
  const n = f.xs.length, tol = 1e-7;
  let primal = 0, comp = 0, box = 0, eq = 0;
  for (let i = 0; i < n; i++) {
    const m = f.ys[i] * decide(f, f.xs[i]), a = f.alpha[i], xi = Math.max(0, 1 - m);
    eq += a * f.ys[i];
    box = Math.max(box, Math.max(0, -a), Math.max(0, a - f.C));
    if (a <= tol) primal = Math.max(primal, Math.max(0, 1 - m));                 // α = 0 needs y f ≥ 1
    else if (a >= f.C - tol) primal = Math.max(primal, Math.max(0, m - 1));       // α = C needs y f ≤ 1
    else comp = Math.max(comp, Math.abs(m - 1));                                  // 0 < α < C needs y f = 1
    void xi;
  }
  const { primal: P, dual: D } = objectives(f.alpha, f.b, f.ys, f.K, f.C);
  return { primal, comp, box, eq: Math.abs(eq), gap: P - D };
}

/** Primal ½‖w‖² + C Σ ξ_i (w from α, b given) and dual Σ α − ½ αᵀQα. Weak duality: primal ≥ dual. */
export function objectives(alpha: number[], b: number, ys: number[], K: number[][], C: number) {
  const n = ys.length;
  let ww = 0, sa = 0, slack = 0;
  for (let i = 0; i < n; i++) { sa += alpha[i]; for (let j = 0; j < n; j++) ww += alpha[i] * alpha[j] * ys[i] * ys[j] * K[i][j]; }
  for (let i = 0; i < n; i++) {
    let fi = b;
    for (let j = 0; j < n; j++) fi += alpha[j] * ys[j] * K[j][i];
    slack += Math.max(0, 1 - ys[i] * fi);
  }
  return { primal: ww / 2 + C * slack, dual: sa - ww / 2, ww, slack };
}

/* ------------------------------------------------------------------ */
/* 01 · the perceptron                                                  */
/* ------------------------------------------------------------------ */

export type PercStep = { i: number; w: P; b: number };
/** Rosenblatt's rule on (x1, x2, 1): on every mistake add y·x. Visits the points in `order`, epoch after epoch. */
export function perceptron(pts: Pt[], order: number[], maxEpochs = 100) {
  let w: P = [0, 0], b = 0;
  const steps: PercStep[] = [], visits: { i: number; mistake: boolean }[] = [];
  let epochs = 0;
  for (; epochs < maxEpochs; epochs++) {
    let mistakes = 0;
    for (const i of order) {
      const { p, y } = pts[i];
      const mistake = y * (w[0] * p[0] + w[1] * p[1] + b) <= 0;
      visits.push({ i, mistake });
      if (mistake) { w = [w[0] + y * p[0], w[1] + y * p[1]]; b += y; steps.push({ i, w, b }); mistakes++; }
    }
    if (!mistakes) { epochs++; break; }
  }
  return { w, b, steps, visits, epochs };
}
/** Visiting orders for the perceptron figure (seeded shuffles of the 13 bowls). */
export const ORDERS: number[][] = [11, 23, 5, 42, 77].map((s) => {
  const r = rng(s), o = D1.map((_, i) => i);
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
});

/** Distance from the line w·x + b = 0 to the nearest bowl, signed: negative when some bowl is on the wrong side. */
export function lineMargin(pts: Pt[], w: P, b: number) {
  const n = Math.hypot(w[0], w[1]);
  return Math.min(...pts.map(({ p, y }) => (y * (w[0] * p[0] + w[1] * p[1] + b)) / n));
}

/* ---- tomorrow's bowls: each training bowl again with gauge noise ---- */

export const NOISE_SD = 0.35;
export const NOISE_COPIES = 40;
/** The same 13 bowls measured again 40 times each, with Gaussian noise of sd 0.35 on both numbers. */
export const JITTER: Pt[] = (() => {
  const r = rng(2024), out: Pt[] = [];
  D1.forEach(({ p, y }) => { for (let c = 0; c < NOISE_COPIES; c++) { const g = gaussPair(r); out.push({ p: [p[0] + NOISE_SD * g[0], p[1] + NOISE_SD * g[1]], y }); } });
  return out;
})();
export const errRate = (pts: Pt[], w: P, b: number) => pts.filter(({ p, y }) => y * (w[0] * p[0] + w[1] * p[1] + b) <= 0).length / pts.length;

/* ------------------------------------------------------------------ */
/* 02 · the street in a given direction                                  */
/* ------------------------------------------------------------------ */

/** For the direction u = (cos θ, sin θ): the widest street perpendicular to u that has every good bowl on one side and
 *  every defect on the other. width < 0 means the two groups overlap along u. */
export function streetAt(pts: Pt[], theta: number) {
  const u: P = [Math.cos(theta), Math.sin(theta)];
  let lo = Infinity, hi = -Infinity, iPos = -1, iNeg = -1;
  pts.forEach(({ p, y }, i) => {
    const s = u[0] * p[0] + u[1] * p[1];
    if (y > 0 && s < lo) { lo = s; iPos = i; }
    if (y < 0 && s > hi) { hi = s; iNeg = i; }
  });
  return { u, lo, hi, width: lo - hi, mid: (lo + hi) / 2, iPos, iNeg };
}
/** Width over a sweep of directions (degrees), for the curve in 02. */
export const widthCurve = (pts: Pt[], from = -30, to = 120, step = 0.25) => {
  const out: { deg: number; width: number }[] = [];
  for (let d = from; d <= to + 1e-9; d += step) out.push({ deg: d, width: streetAt(pts, (d * Math.PI) / 180).width });
  return out;
};

/* ---- the linear SVM on a set of bowls ---- */

export const HARD_C = 1e4;
export function linearSvm(pts: Pt[], C = HARD_C) {
  const f = svmFit(pts.map((q) => [...q.p]), pts.map((q) => q.y), C, linK);
  const w = weightOf(f.alpha, f.ys, f.xs) as P;
  return { fit: f, w, b: f.b, width: 2 / Math.hypot(w[0], w[1]), sv: svIdx(f) };
}

/* ------------------------------------------------------------------ */
/* 03 · soft margin and the two losses                                   */
/* ------------------------------------------------------------------ */

export const C_STEPS = [0.03, 0.1, 0.3, 1, 3, 10, 100, HARD_C];
export const withOdd = (odd: P): Pt[] => [...D1, { p: odd, y: 1 }];
export const hinge = (m: number) => Math.max(0, 1 - m);
export const logLoss = (m: number) => (m > 30 ? Math.exp(-m) : Math.log1p(Math.exp(-m)));
/** Pull on a point = how strongly its loss term moves w: −dℓ/dm (hinge: α_i/C from the dual; logistic: σ(−m)). */
export const logisticPull = (m: number) => 1 / (1 + Math.exp(m));

/** L2-regularised logistic regression with the same C: min ½‖w‖² + C Σ log(1 + e^{−y(w·x+b)}). Newton's method. */
export function logisticFit(pts: Pt[], C: number) {
  let w0 = 0, w1 = 0, b = 0;
  for (let it = 0; it < 100; it++) {
    const g = [w0, w1, 0], H = [[1, 0, 0], [0, 1, 0], [0, 0, 1e-9]];
    for (const { p, y } of pts) {
      const m = y * (w0 * p[0] + w1 * p[1] + b), s = 1 / (1 + Math.exp(m)), x = [p[0], p[1], 1];
      for (let a = 0; a < 3; a++) {
        g[a] -= C * s * y * x[a];
        for (let c = 0; c < 3; c++) H[a][c] += C * s * (1 - s) * x[a] * x[c];
      }
    }
    const d = solve3(H, g);
    w0 -= d[0]; w1 -= d[1]; b -= d[2];
    if (Math.hypot(d[0], d[1], d[2]) < 1e-13) break;
  }
  return { w: [w0, w1] as P, b };
}
function solve3(A: number[][], v: number[]) {
  const M = A.map((r, i) => [...r, v[i]]);
  for (let c = 0; c < 3; c++) {
    let piv = c;
    for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; }
  }
  return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
}

/* ------------------------------------------------------------------ */
/* 04 · the dual, step by step                                           */
/* ------------------------------------------------------------------ */

export const TRACE_C = 10;
/** Every SMO pair update on the first batch, with the primal (at w(α) and the current b) and the dual objective. */
export function dualTrace(pts: Pt[] = D1, C = TRACE_C) {
  const xs = pts.map((q) => [...q.p]), ys = pts.map((q) => q.y);
  const K = xs.map((a) => xs.map((b) => linK(a, b)));
  const snaps: { alpha: number[]; w: P; b: number; primal: number; dual: number }[] = [];
  const push = (alpha: number[], G: number[]) => {
    const b = biasOf(ys, alpha, G, C), o = objectives(alpha, b, ys, K, C);
    snaps.push({ alpha, w: weightOf(alpha, ys, xs) as P, b, primal: o.primal, dual: o.dual });
  };
  push(new Array(xs.length).fill(0), new Array(xs.length).fill(-1));
  const fit = svmFit(xs, ys, C, linK, 1e-10, 200000, push);
  return { snaps, fit };
}

/** The Gram matrix x_i · x_j, the only thing the dual ever reads. */
export const gram = (xs: number[][], k: Kern = linK) => xs.map((a) => xs.map((b) => k(a, b)));
export const rotate = (p: P, th: number): P => [p[0] * Math.cos(th) - p[1] * Math.sin(th), p[0] * Math.sin(th) + p[1] * Math.cos(th)];

/* ------------------------------------------------------------------ */
/* 05 · lifting and the kernel trick                                     */
/* ------------------------------------------------------------------ */

/** Linear SVM on the lifted bowls (x1, x2, x1² + x2²): a plane in 3-D, a circle back on the table. */
export function liftedSvm(pts: Pt[] = RING, C = HARD_C) {
  const f = svmFit(pts.map((q) => lift(q.p)), pts.map((q) => q.y), C, linK);
  const w = weightOf(f.alpha, f.ys, f.xs);
  // w0 x + w1 y + w2 (x² + y²) + b = 0  is the circle centred at (−w0/2w2, −w1/2w2)
  const cx = -w[0] / (2 * w[2]), cy = -w[1] / (2 * w[2]);
  const r2 = cx * cx + cy * cy - f.b / w[2];
  return { fit: f, w, b: f.b, center: [cx, cy] as P, radius: Math.sqrt(Math.max(0, r2)), sv: svIdx(f), width: 2 / Math.hypot(w[0], w[1], w[2]) };
}
/** Plain linear SVM on the ring (soft margin, it cannot separate): how many bowls end up on the wrong side. */
export const ringLinear = (C = 1) => {
  const s = linearSvm(RING, C);
  return { ...s, err: errRate(RING, s.w, s.b) };
};

export const binom = (n: number, k: number) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };
/** Length of φ for the kernel (x·z)^d on n numbers: the monomials of degree exactly d. */
export const featureCount = (n: number, d: number) => binom(n + d - 1, d);

/* ------------------------------------------------------------------ */
/* 06 · the RBF kernel                                                   */
/* ------------------------------------------------------------------ */

export const RBF_C = 10;
export const GAMMAS = [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30, 100];
export const halfWidth = (gamma: number) => Math.sqrt(Math.LN2 / gamma);
export function rbfSvm(gamma: number, C = RBF_C, pts: Pt[] = RING) {
  const f = svmFit(pts.map((q) => [...q.p]), pts.map((q) => q.y), C, rbfK(gamma));
  const err = (set: Pt[]) => set.filter((q) => q.y * decide(f, q.p) <= 0).length / set.length;
  return { fit: f, sv: svIdx(f), train: err(pts), test: err(RING_TEST) };
}

/* ------------------------------------------------------------------ */
/* 07 · the vote                                                         */
/* ------------------------------------------------------------------ */

export const VOTE_GAMMA = 1;
/** f(x) split into the terms α_i y_i k(x_i, x) of the support vectors, plus b. */
export function votes(f: Fit, x: number[]) {
  const parts = svIdx(f).map((i) => ({ i, v: f.alpha[i] * f.ys[i] * f.k(f.xs[i], x) }));
  const pos = parts.filter((q) => q.v > 0).reduce((s, q) => s + q.v, 0);
  const neg = parts.filter((q) => q.v < 0).reduce((s, q) => s + q.v, 0);
  return { parts, pos, neg, b: f.b, f: pos + neg + f.b };
}

/* ------------------------------------------------------------------ */
/* 08 · what a kernel machine costs                                      */
/* ------------------------------------------------------------------ */

/** Bytes of an n × n kernel matrix in 4-byte floats. */
export const kernelBytes = (n: number) => n * n * 4;
export const IMAGENET_TRAIN = 1.2e6;   // "roughly 1.2 million training images" (Krizhevsky et al. 2012)
export const GPU_BYTES = 80e9;
/** The largest n whose kernel matrix fits in `bytes`. */
export const maxN = (bytesAvail: number) => Math.floor(Math.sqrt(bytesAvail / 4));

/* ---- the neural tangent kernel of a two-layer ReLU network on the ring ---- */

export const NTK_WIDTHS = [8, 32, 128, 512, 2048];
export const NTK_STEPS = 400;
export const NTK_LR = 1;
const NTK_SCALE = 0.5;   // inputs are halved so the ring sits in about [−1.8, 1.8]

export type Net = { m: number; a: Float64Array; w0: Float64Array; w1: Float64Array; c: Float64Array };
function initNet(m: number, seed: number): Net {
  const r = rng(seed), a = new Float64Array(m), w0 = new Float64Array(m), w1 = new Float64Array(m), c = new Float64Array(m);
  for (let j = 0; j < m; j++) { const g1 = gaussPair(r), g2 = gaussPair(r); w0[j] = g1[0]; w1[j] = g1[1]; c[j] = g2[0]; a[j] = g2[1]; }
  return { m, a, w0, w1, c };
}
/** f(x) = (1/√m) Σ_j a_j relu(w_j·x + c_j), the NTK parameterisation. */
export function netOut(n: Net, x: P) {
  const u = x[0] * NTK_SCALE, v = x[1] * NTK_SCALE;
  let s = 0;
  for (let j = 0; j < n.m; j++) { const h = n.w0[j] * u + n.w1[j] * v + n.c[j]; if (h > 0) s += n.a[j] * h; }
  return s / Math.sqrt(n.m);
}
/** The tangent kernel Θ(x_i, x_k) = Σ over all parameters of ∂f(x_i)/∂θ · ∂f(x_k)/∂θ, on a set of points. */
export function ntkGram(n: Net, xs: P[]) {
  const N = xs.length, T = xs.map(() => new Float64Array(N));
  const H = xs.map(([x, y]) => { const u = x * NTK_SCALE, v = y * NTK_SCALE, h = new Float64Array(n.m); for (let j = 0; j < n.m; j++) h[j] = n.w0[j] * u + n.w1[j] * v + n.c[j]; return h; });
  for (let i = 0; i < N; i++) for (let k = i; k < N; k++) {
    const xx = (xs[i][0] * xs[k][0] + xs[i][1] * xs[k][1]) * NTK_SCALE * NTK_SCALE + 1;
    let s = 0;
    for (let j = 0; j < n.m; j++) { const hi = H[i][j], hk = H[k][j]; if (hi > 0 && hk > 0) s += hi * hk + n.a[j] * n.a[j] * xx; }
    T[i][k] = T[k][i] = s / n.m;
  }
  return T;
}
/** Full-batch gradient descent on ½·mean (f − y)², one step at a time, so a figure can spread the work over frames. */
export function ntkTrainer(m: number, seed = 5, pts: Pt[] = RING, lr = NTK_LR) {
  const net = initNet(m, seed), xs = pts.map((q) => q.p), ys = pts.map((q) => q.y), N = xs.length, sq = Math.sqrt(m);
  const T0 = ntkGram(net, xs);
  const ga = new Float64Array(m), g0 = new Float64Array(m), g1 = new Float64Array(m), gc = new Float64Array(m);
  const st = { net, steps: 0, loss: [] as number[] };
  /** Loss at the current parameters, then one update. */
  const step = () => {
    ga.fill(0); g0.fill(0); g1.fill(0); gc.fill(0);
    let L = 0;
    for (let i = 0; i < N; i++) {
      const u = xs[i][0] * NTK_SCALE, v = xs[i][1] * NTK_SCALE;
      let f = 0;
      for (let j = 0; j < m; j++) { const h = net.w0[j] * u + net.w1[j] * v + net.c[j]; if (h > 0) f += net.a[j] * h; }
      f /= sq;
      const e = (f - ys[i]) / N;
      L += ((f - ys[i]) * (f - ys[i])) / (2 * N);
      for (let j = 0; j < m; j++) {
        const h = net.w0[j] * u + net.w1[j] * v + net.c[j];
        if (h > 0) { ga[j] += (e * h) / sq; const d = (e * net.a[j]) / sq; g0[j] += d * u; g1[j] += d * v; gc[j] += d; }
      }
    }
    st.loss.push(L);
    for (let j = 0; j < m; j++) { net.a[j] -= lr * ga[j]; net.w0[j] -= lr * g0[j]; net.w1[j] -= lr * g1[j]; net.c[j] -= lr * gc[j]; }
    st.steps++;
  };
  /** ‖Θ_now − Θ_0‖_F / ‖Θ_0‖_F on the training bowls. */
  const change = () => {
    const T1 = ntkGram(net, xs);
    let num = 0, den = 0;
    for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { num += (T1[i][k] - T0[i][k]) ** 2; den += T0[i][k] ** 2; }
    return Math.sqrt(num / den);
  };
  const wrong = () => pts.filter((q) => q.y * netOut(net, q.p) <= 0).length;
  return { st, step, change, wrong };
}
/** Train one width for `steps` updates and measure how far the tangent kernel moved. */
export function ntkRun(m: number, seed = 5, pts: Pt[] = RING, steps = NTK_STEPS, lr = NTK_LR) {
  const tr = ntkTrainer(m, seed, pts, lr);
  for (let s = 0; s < steps; s++) tr.step();
  return { net: tr.st.net, change: tr.change(), loss: tr.st.loss, wrong: tr.wrong() };
}

/* ---- 01 doubt: the perceptron's mistake bound ---- */

/** Novikoff's bound (R/γ)² on (x1, x2, 1): R = the longest augmented bowl, γ = the best margin of a unit (w, b). The
 *  best (w, b) is the hard-margin SVM without a free offset, solved here by coordinate ascent on its dual. */
export function perceptronBound(pts: Pt[] = D1) {
  const xs = pts.map(({ p }) => [p[0], p[1], 1]), ys = pts.map((q) => q.y), n = xs.length;
  const Q = xs.map((a, i) => xs.map((b, j) => ys[i] * ys[j] * dotN(a, b)));
  const al = new Array(n).fill(0);
  for (let sweep = 0; sweep < 20000; sweep++) {
    let moved = 0;
    for (let i = 0; i < n; i++) {
      const g = 1 - Q[i].reduce((s, q, j) => s + q * al[j], 0), nv = Math.max(0, al[i] + g / Q[i][i]);
      moved = Math.max(moved, Math.abs(nv - al[i]));
      al[i] = nv;
    }
    if (moved < 1e-14) break;
  }
  const w = [0, 0, 0];
  al.forEach((a, i) => xs[i].forEach((v, d) => { w[d] += a * ys[i] * v; }));
  const nw = Math.hypot(w[0], w[1], w[2]);
  const gamma = Math.min(...xs.map((x, i) => (ys[i] * dotN(w, x)) / nw));
  const R = Math.max(...xs.map((x) => Math.hypot(x[0], x[1], x[2])));
  return { R, gamma, bound: (R / gamma) ** 2 };
}
