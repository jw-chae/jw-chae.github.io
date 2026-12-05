/** Arithmetic behind the optimization chapter. Import-free so node can run it; every number the essay quotes comes from here.
 *  Running example: eight 국밥 orders, broth in cups (200 ml) and the salt in grams that tasted right to that customer,
 *  and the salting rule ŷ = b + w·x (base salt b, salt per cup w) fitted by mean squared error.
 *  A parameter point is written p = [b, w] because the maps put the base salt b across and the per-cup salt w up. */

export type V2 = [number, number];

/* ------------------------------------------------------------------ */
/* the data                                                            */
/* ------------------------------------------------------------------ */

export const CUPS = [0.6, 1.0, 1.4, 2.1, 2.5, 2.9, 3.4, 4.0];       // broth in each bowl, cups of 200 ml
export const SALT = [2.08, 1.68, 3.44, 3.40, 5.32, 5.00, 5.36, 7.52]; // grams of salt that tasted right to that customer
export const N = CUPS.length;

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
export const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ------------------------------------------------------------------ */
/* the line model and its quadratic loss f(b, w) = mean (w x + b − y)²  */
/* ------------------------------------------------------------------ */

export type Fit = {
  xs: number[]; ys: number[];
  m1: number; m2: number; my: number; mxy: number; myy: number;
  H: [number, number, number];   // Hessian [∂²/∂b², ∂²/∂b∂w, ∂²/∂w²]
  opt: V2; fOpt: number;
  L: number; mu: number; kappa: number;
  vSteep: V2; vSoft: V2;          // unit eigenvectors (b, w) of the largest and smallest curvature
};

/** Eigen-decomposition of the symmetric 2 × 2 matrix [[a, c], [c, d]]: l1 >= l2 with unit eigenvectors. */
export function eig2(a: number, c: number, d: number) {
  const tr = (a + d) / 2, s = Math.sqrt(((a - d) / 2) ** 2 + c * c);
  const l1 = tr + s, l2 = tr - s;
  let v1: V2 = Math.abs(c) > 1e-12 ? [l1 - d, c] : a >= d ? [1, 0] : [0, 1];
  const n1 = Math.hypot(v1[0], v1[1]);
  v1 = [v1[0] / n1, v1[1] / n1];
  const v2: V2 = [-v1[1], v1[0]];
  return { l1, l2, v1, v2 };
}

export function makeFit(xs: number[], ys: number[] = SALT): Fit {
  const m1 = mean(xs), m2 = mean(xs.map((x) => x * x)), my = mean(ys), mxy = mean(xs.map((x, i) => x * ys[i])), myy = mean(ys.map((y) => y * y));
  const det = m2 - m1 * m1, w = (mxy - m1 * my) / det, b = my - w * m1;
  const H: [number, number, number] = [2, 2 * m1, 2 * m2];
  const e = eig2(H[0], H[1], H[2]);
  // orient the soft direction so that it raises the per-cup salt (w up), the steep one so that it raises the base salt
  const vSoft: V2 = e.v2[1] >= 0 ? e.v2 : [-e.v2[0], -e.v2[1]];
  const vSteep: V2 = e.v1[0] >= 0 ? e.v1 : [-e.v1[0], -e.v1[1]];
  const F: Fit = { xs, ys, m1, m2, my, mxy, myy, H, opt: [b, w], fOpt: 0, L: e.l1, mu: e.l2, kappa: e.l1 / e.l2, vSteep, vSoft };
  F.fOpt = f(F, F.opt);
  return F;
}

export const f = (F: Fit, p: V2) => {
  const [b, w] = p;
  return b * b + 2 * b * w * F.m1 + w * w * F.m2 - 2 * b * F.my - 2 * w * F.mxy + F.myy;
};
export const grad = (F: Fit, p: V2): V2 => [2 * (p[0] + p[1] * F.m1 - F.my), 2 * (p[0] * F.m1 + p[1] * F.m2 - F.mxy)];
/** Gradient of one customer's squared error: 2 r_i (1, x_i). */
export const gradI = (F: Fit, i: number, p: V2): V2 => {
  const r = p[1] * F.xs[i] + p[0] - F.ys[i];
  return [2 * r, 2 * r * F.xs[i]];
};
/** Curvature along a unit direction d: dᵀ H d. */
export const curv = (F: Fit, d: V2) => F.H[0] * d[0] * d[0] + 2 * F.H[1] * d[0] * d[1] + F.H[2] * d[1] * d[1];
export const dot2 = (a: V2, b: V2) => a[0] * b[0] + a[1] * b[1];
export const norm2 = (a: V2) => Math.hypot(a[0], a[1]);
export const sub2 = (a: V2, b: V2): V2 => [a[0] - b[0], a[1] - b[1]];
export const add2 = (a: V2, b: V2, s = 1): V2 => [a[0] + s * b[0], a[1] + s * b[1]];

/** The fit in cups: the chapter's landscape. */
export const MON = makeFit(CUPS);

/* ------------------------------------------------------------------ */
/* units: x' = s (x − c · mean)                                         */
/* ------------------------------------------------------------------ */

export const MEAN_CUP = mean(CUPS);
export const SD_CUP = Math.sqrt(mean(CUPS.map((x) => (x - MEAN_CUP) ** 2)));
export const SHOT = 4;           // 소주잔 (50 ml) per cup
export const BIG = 0.1;          // 2 L bottles per cup

export const unitFit = (s: number, center: boolean) => makeFit(CUPS.map((x) => s * (x - (center ? MEAN_CUP : 0))));
/** The same line written in other units: w' = w / s, b' = b + w · c · mean. */
export const toUnits = (p: V2, s: number, center: boolean): V2 => [p[0] + p[1] * (center ? MEAN_CUP : 0), p[1] / s];

/* ------------------------------------------------------------------ */
/* runners                                                             */
/* ------------------------------------------------------------------ */

export function runGD(F: Fit, p0: V2, eta: number, n: number): V2[] {
  const out: V2[] = [p0];
  let p = p0;
  for (let k = 0; k < n; k++) {
    p = add2(p, grad(F, p), -eta);
    out.push(p);
    if (!isFinite(p[0]) || Math.abs(p[0]) > 1e6) break;
  }
  return out;
}

/** Heavy ball (Polyak): p+ = p − η∇f(p) + β(p − p_prev). Nesterov: the gradient is taken at the look-ahead point p + β(p − p_prev). */
export function runMom(F: Fit, p0: V2, eta: number, beta: number, n: number, nesterov = false): V2[] {
  const out: V2[] = [p0];
  let p = p0, prev = p0;
  for (let k = 0; k < n; k++) {
    const vel = sub2(p, prev);
    const at = nesterov ? add2(p, vel, beta) : p;
    const next = add2(add2(p, grad(F, at), -eta), vel, beta);
    prev = p; p = next;
    out.push(p);
    if (!isFinite(p[0]) || Math.abs(p[0]) > 1e6) break;
  }
  return out;
}

/** Adam (Kingma & Ba): moments of the gradient and of its square, bias-corrected, step α m̂ / (√v̂ + ε) per coordinate. */
export function runAdam(F: Fit, p0: V2, alpha: number, n: number, b1 = 0.9, b2 = 0.999, eps = 1e-8) {
  const out: V2[] = [p0];
  const scale: V2[] = [[0, 0]];
  let p = p0;
  const m = [0, 0], v = [0, 0];
  for (let t = 1; t <= n; t++) {
    const g = grad(F, p);
    const step: V2 = [0, 0], sc: V2 = [0, 0];
    for (let j = 0; j < 2; j++) {
      m[j] = b1 * m[j] + (1 - b1) * g[j];
      v[j] = b2 * v[j] + (1 - b2) * g[j] * g[j];
      const mh = m[j] / (1 - b1 ** t), vh = v[j] / (1 - b2 ** t);
      step[j] = (alpha * mh) / (Math.sqrt(vh) + eps);
      sc[j] = alpha / (Math.sqrt(vh) + eps);
    }
    p = [p[0] - step[0], p[1] - step[1]];
    out.push(p);
    scale.push(sc);
  }
  return { path: out, scale };
}

/** Small seeded generator so a stochastic run is the same on every screen. */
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
  const u = Math.max(1e-12, r()), v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
/** B distinct indices out of n. */
export function pick(r: () => number, n: number, B: number) {
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < B; i++) { const j = i + Math.floor(r() * (n - i)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, B);
}
export const batchGrad = (F: Fit, idx: number[], p: V2): V2 => {
  const g: V2 = [0, 0];
  idx.forEach((i) => { const gi = gradI(F, i, p); g[0] += gi[0] / idx.length; g[1] += gi[1] / idx.length; });
  return g;
};

/** Step size of SGD at step t (0-based): constant η0, or η0 / (1 + t / τ) which satisfies Σ η = ∞ and Σ η² < ∞. */
export const sgdEta = (eta0: number, decay: boolean, t: number, tau = 40) => (decay ? eta0 / (1 + t / tau) : eta0);

export function runSGD(F: Fit, p0: V2, eta0: number, decay: boolean, B: number, n: number, seed: number): V2[] {
  const r = rng(seed);
  const out: V2[] = [p0];
  let p = p0;
  for (let t = 0; t < n; t++) {
    p = add2(p, batchGrad(F, pick(r, F.xs.length, B), p), -sgdEta(eta0, decay, t));
    out.push(p);
  }
  return out;
}

/** Steps until f − f* first drops below tol · (f(p0) − f*). */
export function stepsTo(F: Fit, path: V2[], tol = 1e-3) {
  const h0 = f(F, path[0]) - F.fOpt;
  const k = path.findIndex((p) => f(F, p) - F.fOpt <= tol * h0);
  return k;
}

/* ------------------------------------------------------------------ */
/* starting points                                                     */
/* ------------------------------------------------------------------ */

export const START: V2 = [4, 0];              // 4 g in every bowl, whatever its size
export const P_GRAD: V2 = [4, 0];             // the point where 02 stands: the same rule
export const ETA_SAFE = 1 / MON.L;

/* ------------------------------------------------------------------ */
/* the descent lemma and the PL inequality along one step              */
/* ------------------------------------------------------------------ */

/** Along the step p − η g: the true loss, the first-order line, and the upper bound with curvature L. */
export function stepCurves(F: Fit, p: V2, eta: number) {
  const g = grad(F, p), gg = dot2(g, g), gHg = curv(F, g) * 1;   // curv takes a unit vector; here g itself
  const fp = f(F, p);
  return {
    actual: fp - eta * gg + 0.5 * eta * eta * gHg,
    linear: fp - eta * gg,
    bound: fp - eta * gg + 0.5 * F.L * eta * eta * gg,
    gg, gHg, fp,
  };
}

/* ------------------------------------------------------------------ */
/* the two-layer model ŷ = v · u · x (and its ReLU twin ŷ = v · relu(u x)) */
/* ------------------------------------------------------------------ */

export const PM = { m2: MON.m2, mxy: MON.mxy, myy: MON.myy, sOpt: MON.mxy / MON.m2 };
const sEff = (u: number, v: number, relu: boolean) => (relu && u <= 0 ? 0 : u * v);
export const fProd = (u: number, v: number, relu = false) => {
  const s = sEff(u, v, relu);
  return PM.m2 * s * s - 2 * PM.mxy * s + PM.myy;
};
export const fProdMin = PM.myy - (PM.mxy * PM.mxy) / PM.m2;
export function gProd(u: number, v: number, relu = false): V2 {
  if (relu && u <= 0) return [0, 0];
  const d = 2 * (PM.m2 * u * v - PM.mxy);
  return [d * v, d * u];
}
/** Hessian [a, c, d] of the two-layer loss. */
export function hProd(u: number, v: number, relu = false): [number, number, number] {
  if (relu && u < 0) return [0, 0, 0];
  const s = u * v;
  return [2 * PM.m2 * v * v, 2 * (PM.m2 * s - PM.mxy) + 2 * PM.m2 * s, 2 * PM.m2 * u * u];
}
export function gProdI(i: number, u: number, v: number, relu = false): V2 {
  if (relu && u <= 0) return [0, 0];
  const x = CUPS[i], r = u * v * x - SALT[i];
  return [2 * r * v * x, 2 * r * u * x];
}
/** Gradient descent on the two-layer loss; with B > 0 the gradient comes from B random customers, and with noise > 0 every step
 *  also gets a small isotropic Gaussian kick of that size (perturbed gradient descent). */
export function runProd(p0: V2, eta: number, n: number, B: number, seed: number, relu = false, noise = 0): V2[] {
  const r = rng(seed);
  const out: V2[] = [p0];
  let p = p0;
  for (let t = 0; t < n; t++) {
    let g: V2;
    if (B > 0) {
      g = [0, 0];
      pick(r, N, B).forEach((i) => { const gi = gProdI(i, p[0], p[1], relu); g[0] += gi[0] / B; g[1] += gi[1] / B; });
    } else g = gProd(p[0], p[1], relu);
    p = [p[0] - eta * g[0] + noise * gauss(r), p[1] - eta * g[1] + noise * gauss(r)];
    out.push(p);
    if (!isFinite(p[0]) || Math.abs(p[0]) > 1e3) break;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* the population the customers came from (bridge to generalization)  */
/* ------------------------------------------------------------------ */

export const POP = { b: 0.4, w: 1.68, sd: 0.6, lo: 0.5, hi: 4 };
export const POP_EX = (POP.lo + POP.hi) / 2;
export const POP_EX2 = (POP.hi ** 3 - POP.lo ** 3) / (3 * (POP.hi - POP.lo));
/** Expected squared error of the rule p on a new customer from the population. */
export const fPop = (p: V2) => {
  const db = p[0] - POP.b, dw = p[1] - POP.w;
  return db * db + 2 * db * dw * POP_EX + dw * dw * POP_EX2 + POP.sd * POP.sd;
};
/** The population loss written as a Fit (its moments), so the same contour and gradient code draws it. */
export const POP_FIT: Fit = (() => {
  const m1 = POP_EX, m2 = POP_EX2, b0 = POP.b, w0 = POP.w;
  const my = b0 + w0 * m1, mxy = b0 * m1 + w0 * m2, myy = POP.sd * POP.sd + b0 * b0 + 2 * b0 * w0 * m1 + w0 * w0 * m2;
  const H: [number, number, number] = [2, 2 * m1, 2 * m2];
  const e = eig2(H[0], H[1], H[2]);
  return { xs: [], ys: [], m1, m2, my, mxy, myy, H, opt: [b0, w0], fOpt: POP.sd * POP.sd, L: e.l1, mu: e.l2, kappa: e.l1 / e.l2, vSteep: e.v1, vSoft: e.v2 };
})();
/** Customers drawn from the population; the first draw of eight is the chapter's own eight orders. */
export function sampleBowls(n: number, seed: number) {
  if (seed === 0 && n === N) return { xs: [...CUPS], ys: [...SALT] };
  const r = rng(seed);
  const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = POP.lo + (POP.hi - POP.lo) * r();
    xs.push(x);
    ys.push(POP.b + POP.w * x + POP.sd * gauss(r));
  }
  return { xs, ys };
}

/* ------------------------------------------------------------------ */
/* the three theorems of 09, with this chapter's constants             */
/* ------------------------------------------------------------------ */

/** Per-customer gradient variance E‖∇f_i − ∇f‖² at p (batch of one). */
export function gradVar(F: Fit, p: V2) {
  const g = grad(F, p);
  let s = 0;
  for (let i = 0; i < F.xs.length; i++) { const d = sub2(gradI(F, i, p), g); s += dot2(d, d); }
  return s / F.xs.length;
}
export const D0 = norm2(sub2(START, MON.opt));
export const H0 = f(MON, START) - MON.fOpt;
/** σ²: the largest batch-of-one variance on the segment from the start to the bottom. */
export const SIGMA2 = Math.max(...Array.from({ length: 41 }, (_, k) => gradVar(MON, add2(START, sub2(MON.opt, START), k / 40))));
export const boundConvex = (k: number) => (MON.L * D0 * D0) / (2 * k);
export const boundStrong = (k: number) => (1 - MON.mu / MON.L) ** k * H0;
/** Ghadimi & Lan (2013), eq. (2.17) multiplied out: E‖∇f(x_R)‖² ≤ 2L(f(x1) − f*)/N + 2σ√(2L(f(x1) − f*))/√N. */
export const boundGL = (k: number) => (2 * MON.L * H0) / k + (2 * Math.sqrt(SIGMA2) * Math.sqrt(2 * MON.L * H0)) / Math.sqrt(k);
/** Steps each theorem asks for to push its quantity below eps. */
export const needConvex = (eps: number) => (MON.L * D0 * D0) / (2 * eps);
export const needStrong = (eps: number) => Math.log(H0 / eps) / -Math.log(1 - MON.mu / MON.L);
export function needGL(eps: number) {
  const a = 2 * MON.L * H0, c = 2 * Math.sqrt(SIGMA2) * Math.sqrt(2 * MON.L * H0);
  const x = (-c + Math.sqrt(c * c + 4 * a * eps)) / (2 * a);
  return 1 / (x * x);
}
/** What SGD actually does under Ghadimi & Lan's recipe: batch of one, γ = min{1/L, D_f/(σ√N)}, the mean of ‖∇f(θ_k)‖² over the N steps
 *  (the expectation over the random output step R, which is uniform for a constant step), averaged over a few seeds. */
export function glActual(n: number, seeds = 6) {
  const Df = Math.sqrt((2 * H0) / MON.L), sig = Math.sqrt(SIGMA2);
  const gamma = Math.min(1 / MON.L, Df / (sig * Math.sqrt(n)));
  let acc = 0;
  for (let s = 0; s < seeds; s++) {
    const r = rng(1000 + s);
    let p: V2 = START;
    for (let k = 0; k < n; k++) {
      const g = grad(MON, p);
      acc += dot2(g, g);
      p = add2(p, gradI(MON, Math.floor(r() * N), p), -gamma);
    }
  }
  return acc / (seeds * n);
}
