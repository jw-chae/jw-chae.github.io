/** Numbers behind the LoRA essay figures. Import-free so node can run it; the cat picture is passed in by the figure. */

export type Mat = number[][];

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

export const zeros = (n: number, m: number): Mat => Array.from({ length: n }, () => new Array<number>(m).fill(0));
export const matMul = (A: Mat, B: Mat): Mat => A.map((row) => B[0].map((_, j) => row.reduce((s, v, k) => s + v * B[k][j], 0)));
export const transpose = (A: Mat): Mat => A[0].map((_, j) => A.map((row) => row[j]));
export const addScaled = (A: Mat, B: Mat, k = 1): Mat => A.map((row, i) => row.map((v, j) => v + k * B[i][j]));
export const frob2 = (A: Mat) => A.reduce((s, row) => s + row.reduce((q, v) => q + v * v, 0), 0);
export const matVec = (A: Mat, x: number[]) => A.map((row) => row.reduce((s, v, j) => s + v * x[j], 0));
export const outer = (u: number[], v: number[]): Mat => u.map((a) => v.map((b) => a * b));
export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);

/* ---- 01 · storage on disk: a full copy per task, or one base plus small files ---- */

export const GPT3 = { params: 175e9, d: 12288, layers: 96 };
/** LoRA with r = 4 on W_Q and W_V of every layer, the setting the LoRA paper used for its GPT-3 checkpoint. */
export const GPT3_LORA = GPT3.layers * 2 * (2 * GPT3.d * 4);
/** GB on disk at 16 bits per number. */
export function storage(tasks: number) {
  const one = (GPT3.params * 2) / 1e9, file = (GPT3_LORA * 2) / 1e9;
  return { one, file, full: tasks * one, lora: one + tasks * file };
}

/* ---- the running example: one 3×3 matrix and one input ---- */

export const W3: Mat = [[1, 0, 2], [0, 1, -1], [2, -1, 0]];
export const X3 = [2, 1, 1];
export const X3_ALT = [1, 1, 2];
/** The change full fine-tuning arrives at: every row is a multiple of one row. */
export const B3 = [1, 2, -1];
export const A3 = [0.5, -0.5, 1];
export const DW3: Mat = outer(B3, A3);
export const W3_TUNED: Mat = addScaled(W3, DW3);
/** The task data: three inputs and the outputs they should give. The first pair is the one the chapter follows. */
export const TASK_X3: number[][] = [X3, [0, 1, -1], [1, -1, 0]];
export const TASK_Y3: number[][] = TASK_X3.map((x) => matVec(W3_TUNED, x));

/** Full fine-tuning by gradient descent: all nine numbers of W move. The matrix after each step, 0..steps. */
export function fullTrace(steps = 100, lr = 0.2): Mat[] {
  let W = W3.map((row) => [...row]);
  const out: Mat[] = [W];
  for (let t = 0; t < steps; t++) {
    const G = zeros(3, 3);
    TASK_X3.forEach((x, n) => {
      const e = matVec(W, x).map((v, i) => v - TASK_Y3[n][i]);
      e.forEach((ei, i) => x.forEach((xj, j) => { G[i][j] += (ei * xj) / TASK_X3.length; }));
    });
    W = addScaled(W, G, -lr);
    out.push(W);
  }
  return out;
}

/* ---- 04 · the same thing in the plane ---- */

export const PLANE_W: Mat = [[1.1, 0.35], [-0.25, 0.9]];
export const PLANE_B = [1, 0.5];
export const PLANE_A = [0.2, 0.6];
/** A change whose second row is not a multiple of the first. */
export const PLANE_TWO: Mat = [[0.5, -0.3], [0.2, 0.45]];
/** Points of the plane, a square grid from −1 to 1. */
export const gridPts = (n: number) => {
  const pts: number[][] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pts.push([-1 + (2 * j) / (n - 1), -1 + (2 * i) / (n - 1)]);
  return pts;
};

/* ---- 05 · singular value decomposition (one-sided Jacobi) ---- */

export type Svd = { U: Mat; S: number[]; V: Mat };

export function svd(A: Mat): Svd {
  const n = A.length, m = A[0].length;
  const U = A.map((row) => [...row]);
  const V: Mat = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < m - 1; p++) for (let q = p + 1; q < m; q++) {
      let a = 0, b = 0, c = 0;
      for (let i = 0; i < n; i++) { a += U[i][p] * U[i][p]; b += U[i][q] * U[i][q]; c += U[i][p] * U[i][q]; }
      off += c * c;
      if (Math.abs(c) < 1e-14) continue;
      const zeta = (b - a) / (2 * c), t = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
      const cs = 1 / Math.sqrt(1 + t * t), sn = cs * t;
      for (let i = 0; i < n; i++) { const up = U[i][p], uq = U[i][q]; U[i][p] = cs * up - sn * uq; U[i][q] = sn * up + cs * uq; }
      for (let i = 0; i < m; i++) { const vp = V[i][p], vq = V[i][q]; V[i][p] = cs * vp - sn * vq; V[i][q] = sn * vp + cs * vq; }
    }
    if (off < 1e-22) break;
  }
  const S = Array.from({ length: m }, (_, j) => Math.sqrt(U.reduce((s, row) => s + row[j] * row[j], 0)));
  const order = S.map((_, j) => j).sort((x, y) => S[y] - S[x]);
  return {
    S: order.map((j) => S[j]),
    U: U.map((row) => order.map((j) => (S[j] > 1e-12 ? row[j] / S[j] : 0))),
    V: V.map((row) => order.map((j) => row[j])),
  };
}

/** Sum of the first r rank-one layers σ_i u_i v_iᵀ. */
export function truncate(d: Svd, r: number): Mat {
  const n = d.U.length, m = d.V.length, out = zeros(n, m);
  for (let k = 0; k < r; k++) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) out[i][j] += d.S[k] * d.U[i][k] * d.V[j][k];
  return out;
}
/** One rank-one layer on its own. */
export const layer = (d: Svd, k: number): Mat => outer(d.U.map((row) => row[k] * d.S[k]), d.V.map((row) => row[k]));
/** Share of the squared size that the first r layers leave unexplained (relative error). */
export function residual(d: Svd, r: number): number {
  const total = d.S.reduce((s, v) => s + v * v, 0);
  return d.S.slice(r).reduce((s, v) => s + v * v, 0) / total;
}

export const TIMES9: Mat = Array.from({ length: 9 }, (_, i) => Array.from({ length: 9 }, (_, j) => (i + 1) * (j + 1)));
/** A picture as a matrix of ink (1 − brightness), so the empty background is close to 0. */
export const inkOf = (gray: Mat): Mat => gray.map((row) => row.map((v) => 1 - v));
/** Noise of the same size and overall strength as the picture. */
export function noiseLike(M: Mat, seed = 23): Mat {
  const r = mulberry(seed), n = M.length, m = M[0].length, s = Math.sqrt(frob2(M) / (n * m));
  return Array.from({ length: n }, () => Array.from({ length: m }, () => s * gauss(r)));
}

/* ---- 06 · how much of one matrix LoRA trains ---- */

export const loraShare = (d: number, r: number) => (2 * d * r) / (d * d);

/* ---- 07 · training the branch on the running example ---- */

export const A3_START = [0.4, -0.2, 0.3];
/** A start for B that is not zero, to show what goes wrong (hand-set). */
export const B3_NOISY = [0.6, -0.4, 0.5];
export type SideSnap = { B: number[]; A: number[]; ax: number; side: number[]; out: number[]; err: number[]; loss: number };

/** LoRA with r = 1 on the task data: W3 is never touched, only B and A move. One snapshot per step for the followed input. */
export function trainSide(steps = 40, lr = 0.2, startB: number[] = [0, 0, 0], startA: number[] = A3_START): SideSnap[] {
  let B = [...startB], A = [...startA];
  const main = TASK_X3.map((x) => matVec(W3, x));
  const snaps: SideSnap[] = [];
  for (let t = 0; t <= steps; t++) {
    const gB = [0, 0, 0], gA = [0, 0, 0];
    let loss = 0;
    const rows = TASK_X3.map((x, n) => {
      const ax = dot(A, x);
      const out = main[n].map((v, i) => v + B[i] * ax), err = out.map((v, i) => v - TASK_Y3[n][i]);
      loss += (0.5 * dot(err, err)) / TASK_X3.length;
      const be = dot(B, err);
      // L = ½‖h − y*‖²  ⇒  ∂L/∂B = e (Ax),  ∂L/∂A = (Bᵀe) xᵀ.  W has no gradient: it is not on the list.
      err.forEach((e, i) => { gB[i] += (e * ax) / TASK_X3.length; });
      x.forEach((xj, j) => { gA[j] += (be * xj) / TASK_X3.length; });
      return { ax, out, err };
    });
    snaps.push({ B: [...B], A: [...A], ax: rows[0].ax, side: B.map((b) => b * rows[0].ax), out: rows[0].out, err: rows[0].err, loss });
    B = B.map((b, i) => b - lr * gB[i]); A = A.map((a, j) => a - lr * gA[j]);
  }
  return snaps;
}

/* ---- 08 · a small LoRA trained against a known target: rank and scale ---- */

export const TN = 8;
/** The change full fine-tuning would have made: two strong directions, a weak third, and a faint tail. */
export const TARGET_S0 = [2.0, 1.3, 0.45, 0.14, 0.08, 0.05, 0.03, 0.02];
export const TARGET: Mat = (() => {
  const r = mulberry(5), raw = Array.from({ length: TN }, () => Array.from({ length: TN }, () => gauss(r)));
  const d = svd(raw);
  return truncate({ U: d.U, V: d.V, S: TARGET_S0 }, TN);
})();
export const TARGET_S = svd(TARGET).S;
export const TARGET_NORM2 = frob2(TARGET);
/** Best possible leftover for rank r (Eckart–Young). */
export const bestError = (r: number) => TARGET_S.slice(r).reduce((s, v) => s + v * v, 0) / TARGET_NORM2;

export type Run = { loss: number[]; diverged: boolean };

/** Train (α/r)·B·A to match TARGET. B starts at zero, A at small random values. */
export function trainLora(r: number, scale: number, steps = 240, lr = 0.06): Run {
  const rnd = mulberry(100 + r);
  let B = zeros(TN, r), A: Mat = Array.from({ length: r }, () => Array.from({ length: TN }, () => 0.35 * gauss(rnd)));
  const loss: number[] = [];
  let diverged = false;
  for (let t = 0; t <= steps; t++) {
    const delta = matMul(B, A).map((row) => row.map((v) => v * scale));
    const E = addScaled(delta, TARGET, -1), l = frob2(E) / TARGET_NORM2;
    if (!Number.isFinite(l) || l > 50) { diverged = true; loss.push(50); break; }
    loss.push(l);
    const gB = matMul(E, transpose(A)), gA = matMul(transpose(B), E);
    B = addScaled(B, gB, -lr * scale); A = addScaled(A, gA, -lr * scale);
  }
  return { loss, diverged };
}
/** First step at which the loss is below `thr`, or −1. */
export const stepsBelow = (run: Run, thr: number) => run.loss.findIndex((l) => l < thr);

/* ---- 09 · merging and mixing on the running example ---- */

const LAST3 = (() => { const run = trainSide(); return run[run.length - 1]; })();
/** Adapter 1 is the B and A that training ends with. Adapter 2 stands for one trained on another task (hand-set). */
export const ADAPTERS = [
  { B: LAST3.B, A: LAST3.A },
  { B: [-1, 0, 1], A: [0, 1, 1] },
];
export const adapterMat = (k: number) => outer(ADAPTERS[k].B, ADAPTERS[k].A);

/** Output through separate paths and through the one merged matrix. */
export function mergeCheck(w1: number, w2: number, x: number[] = X3) {
  let merged = W3;
  const main = matVec(W3, x);
  let twoPath = main;
  const sides: number[][] = [];
  [w1, w2].forEach((wt, i) => {
    const ad = ADAPTERS[i];
    merged = addScaled(merged, outer(ad.B, ad.A), wt);
    const through = ad.B.map((b) => b * dot(ad.A, x) * wt);
    sides.push(through);
    twoPath = twoPath.map((v, k) => v + through[k]);
  });
  const onePath = matVec(merged, x);
  return { merged, main, sides, twoPath, onePath, gap: Math.sqrt(onePath.reduce((s, v, k) => s + (v - twoPath[k]) ** 2, 0)) };
}

/* ---- 10 · where to attach: counting on a 7-billion-parameter model ---- */

export const LLM7 = { params: 6.74e9, d: 4096, layers: 32, mlp: 11008 };
export type ModuleKey = "q" | "k" | "v" | "o" | "mlp";
export const MODULES: ModuleKey[] = ["q", "k", "v", "o", "mlp"];
/** Trainable numbers one layer gains when a rank-r adapter is attached to that module. */
export function moduleParams(key: ModuleKey, r: number): number {
  const { d, mlp } = LLM7;
  if (key === "mlp") return 3 * r * (d + mlp);
  return 2 * d * r;
}
export const totalParams = (keys: ModuleKey[], r: number) => keys.reduce((s, k) => s + moduleParams(k, r), 0) * LLM7.layers;

/* ---- 11 · memory while training, and 4-bit levels ---- */

export const SIZES_B = [7, 13, 33, 65];
export type Mode = "full" | "lora" | "qlora";
/** GB for weights and for gradients plus optimizer state. Activations are left out. */
export function trainMemory(paramsB: number, mode: Mode): { weights: number; extra: number } {
  const p = paramsB * 1e9;
  if (mode === "full") return { weights: (p * 2) / 1e9, extra: (p * 10) / 1e9 };   // 16-bit weights and gradients, two 32-bit Adam moments
  const adapter = 0.005 * p;                                                         // about half a percent of the model is trained
  const extra = (adapter * 12) / 1e9;                                                // 16-bit weight and gradient, two 32-bit moments, one 32-bit master copy
  return mode === "lora" ? { weights: (p * 2) / 1e9, extra } : { weights: (p * 0.5) / 1e9, extra };
}

/** The 16 values of NF4 (QLoRA): quantiles of a normal distribution, scaled to [−1, 1]. */
export const NF4 = [
  -1, -0.6961928009986877, -0.5250730514526367, -0.39491748809814453, -0.28444138169288635, -0.18477343022823334, -0.09105003625154495, 0,
  0.07958029955625534, 0.16093020141124725, 0.24611230194568634, 0.33791524171829224, 0.44070982933044434, 0.5626170039176941, 0.7229568362236023, 1,
];
/** 16 evenly spaced values on [−1, 1]. */
export const EVEN16 = Array.from({ length: 16 }, (_, i) => -1 + (2 * i) / 15);
/** One block of 64 weights, drawn from a normal distribution. */
export const BLOCK: number[] = (() => { const r = mulberry(63); return Array.from({ length: 64 }, () => 0.02 * gauss(r)); })();
/** Quantise a block: divide by its largest |w|, snap to the nearest level, scale back. */
export function quantize(block: number[], levels: number[]) {
  const amax = Math.max(...block.map(Math.abs));
  const q = block.map((w) => {
    const u = w / amax;
    let best = levels[0];
    levels.forEach((l) => { if (Math.abs(l - u) < Math.abs(best - u)) best = l; });
    return best * amax;
  });
  const err2 = block.reduce((s, w, i) => s + (w - q[i]) ** 2, 0), sig2 = block.reduce((s, w) => s + w * w, 0);
  return { q, amax, rel: Math.sqrt(err2 / sig2) };
}
