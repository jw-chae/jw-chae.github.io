/** Numbers behind the ResNet-50 essay figures. Hand-set toy values; everything quoted in the prose is computed here.
 *  No imports, so node can run this file directly. */

/* ---- 01 · one number through one layer ---- */

/** The number we follow through the whole first part of the chapter. */
export const X0 = 2;
/** Output of the toy layer: the branch is one multiplication by w. */
export const layerY = (w: number, x: number, shortcut: boolean) => (shortcut ? x + w * x : w * x);

/** A k×k conv from c to c channels that copies its input needs one 1 per output channel and 0 everywhere else. */
export function identityCount(c: number, k = 3) {
  const total = k * k * c * c;
  return { total, ones: c, share: c / total };
}
/** Spread of a He-initialised weight in that conv: std = sqrt(2 / fan_in). */
export const heStd = (c: number, k = 3) => Math.sqrt(2 / (k * k * c));

/** Hand-set start for the toy kernel mosaic: small values near 0, reproducible. */
export function mosaicInit(c: number, k = 3, seed = 7) {
  const r = lcg(seed), s = heStd(c, k), out: number[] = [];
  for (let i = 0; i < k * k * c * c; i++) out.push(s * gauss(r));
  return out;
}

/* ---- 02 · a deep stack: the value forward, the gradient backward ---- */

/** Weights near 0 with mixed signs, repeated every eight layers. */
export const W_PATTERN = [0.1, 0.1, -0.1, -0.1, 0.1, -0.1, 0.1, -0.1];
export const depthWeights = (L: number) => Array.from({ length: L }, (_, i) => W_PATTERN[i % W_PATTERN.length]);

export type Stack = { h: number[]; d: number[]; upd: number[] };
/** h[l]: value after layer l (h[0] = input). d[l]: change of the output per unit change of h[l] (d[L] = 1).
 *  upd[l-1] = h[l-1] · d[l]: change of the output per unit change of layer l's weight. */
export function stack(ws: number[], x: number, shortcut: boolean): Stack {
  const n = ws.length, f = ws.map((w) => (shortcut ? 1 + w : w));
  const h = [x];
  for (let l = 0; l < n; l++) h.push(f[l] * h[l]);
  const d = new Array<number>(n + 1).fill(1);
  for (let l = n - 1; l >= 0; l--) d[l] = f[l] * d[l + 1];
  return { h, d, upd: ws.map((_, i) => h[i] * d[i + 1]) };
}

/** Unrolling (1 + w)^n: paths that pass through exactly k branches, C(n, k) of them, each carrying w^k. */
export function pathBars(n: number, w: number) {
  const out: { k: number; count: number; each: number; sum: number }[] = [];
  let c = 1;
  for (let k = 0; k <= n; k++) {
    if (k > 0) c = (c * (n - k + 1)) / k;
    const each = Math.pow(w, k);
    out.push({ k, count: c, each, sum: c * each });
  }
  return out;
}

/* ---- 05 · ResNet-50 stage by stage ---- */

export type Stage = { id: string; H: number; C: number; blocks: number; mid?: number };
export const STAGES: Stage[] = [
  { id: "input", H: 224, C: 3, blocks: 0 },
  { id: "conv1", H: 112, C: 64, blocks: 0 },
  { id: "pool", H: 56, C: 64, blocks: 0 },
  { id: "layer1", H: 56, C: 256, blocks: 3, mid: 64 },
  { id: "layer2", H: 28, C: 512, blocks: 4, mid: 128 },
  { id: "layer3", H: 14, C: 1024, blocks: 6, mid: 256 },
  { id: "layer4", H: 7, C: 2048, blocks: 3, mid: 512 },
  { id: "gap", H: 1, C: 2048, blocks: 0 },
  { id: "fc", H: 1, C: 1000, blocks: 0 },
];
export const numbersIn = (s: Stage) => s.H * s.H * s.C;
/** Pixels of the 224 photo one feature-map cell stands for, along one side. */
export const cellPixels = (s: Stage) => 224 / s.H;
/** Multiply-adds of the 3×3 conv inside one bottleneck block of that stage. */
export const midMacs = (s: Stage) => (s.mid ? s.H * s.H * 9 * s.mid * s.mid : 0);
export const totalLayers = () => 1 + 3 * STAGES.reduce((a, s) => a + s.blocks, 0) + 1;

/* ---- 06 · bottleneck cost ---- */

export function bottleneck(c: number, m: number) {
  const reduce = c * m, mid = 9 * m * m, expand = m * c, total = reduce + mid + expand, naive = 9 * c * c;
  return { reduce, mid, expand, total, naive, saving: naive / total, midShare: mid / total };
}

/* ---- 07 · 1×1 conv as a projection; 08 · wide trunk, narrow branch ---- */

/** A 4 × 4 feature map with two channels: one dot per position. A and B are the two positions we follow. Hand-set. */
export const MAP2: number[][] = [
  [0.4, 0.6], [1.0, 0.3], [1.7, 0.5], [2.6, 0.4],
  [0.3, 1.3], [3.0, 1.0], [2.2, 1.4], [0.9, 2.2],
  [1.6, 1.9], [0.5, 2.7], [1.0, 3.0], [2.7, 2.3],
  [2.0, 3.1], [3.2, 2.9], [1.3, 1.1], [2.4, 0.9],
];
export const A_IDX = 5;    // (3, 1)
export const B_IDX = 10;   // (1, 3)

/** Block 1 reads the average of the two channels; the 3×3 stand-in multiplies by 0.8; it writes along U1. Hand-set. */
export const W1 = [0.5, 0.5];
export const MID = 0.8;
export const U1 = [0.25, -0.25];
/** Block 2 reads along a different direction. */
export const W2 = [1, -1];

const dot2 = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1];
export const proj = (w: number[], x: number[]) => dot2(w, x);

/** One block on a 2-channel trunk: reduce to one number, scale, ReLU, write back along U1, add. */
export function block1(x: number[]) {
  const r = dot2(W1, x), m = Math.max(0, MID * r), F = [U1[0] * m, U1[1] * m];
  return { r, m, F, y: [x[0] + F[0], x[1] + F[1]] };
}

/* ---- 10 · BatchNorm on one channel of a batch ---- */

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 0.5) / 4294967296; };
}
function gauss(r: () => number) { return Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r()); }

/** Values of one channel gathered over a batch of 8 images × 6 × 6 positions = 288 numbers. Hand-set means and spreads. */
export const BN_CHANNELS = [
  { id: "c17", mean: 38, sd: 11, seed: 17 },
  { id: "c18", mean: 0.38, sd: 0.11, seed: 18 },
];
export const BN_N = 8 * 6 * 6;
export function channelValues(i: number) {
  const c = BN_CHANNELS[i], r = lcg(c.seed), v: number[] = [];
  for (let k = 0; k < BN_N; k++) v.push(c.mean + c.sd * gauss(r));
  return v;
}
export function moments(v: number[]) {
  const mu = v.reduce((a, b) => a + b, 0) / v.length;
  const vr = v.reduce((a, b) => a + (b - mu) * (b - mu), 0) / v.length;
  return { mu, sd: Math.sqrt(vr) };
}
export function batchNorm(v: number[], gamma = 1, beta = 0, eps = 1e-5) {
  const { mu, sd } = moments(v), s = Math.sqrt(sd * sd + eps);
  return v.map((x) => gamma * ((x - mu) / s) + beta);
}

/** Shortcut blocks that all multiply by (1 + w): the size after n blocks. */
export const growth = (w: number, n: number) => Math.pow(1 + w, n);

/* ---- 11 · where the last ReLU sits ---- */

export const relu = (v: number) => Math.max(0, v);
/** ReLU after the add (ResNet): y = ReLU(x + F). Before the add: y = x + ReLU(F). F = w · x. */
export const reluAfter = (w: number, x: number) => relu(x + w * x);
export const reluBefore = (w: number, x: number) => x + relu(w * x);

/* ---- 09 · the sixteen blocks and their shortcuts ---- */

export type BlockInfo = { stage: number; i: number; inH: number; inC: number; outH: number; outC: number; stride: number; proj: boolean };
export function resnet50Blocks(): BlockInfo[] {
  const out: BlockInfo[] = [];
  let H = 56, C = 64;
  STAGES.filter((s) => s.blocks > 0).forEach((s, si) => {
    for (let i = 0; i < s.blocks; i++) {
      const stride = i === 0 && si > 0 ? 2 : 1, outH = H / stride;
      out.push({ stage: si, i, inH: H, inC: C, outH, outC: s.C, stride, proj: H !== outH || C !== s.C });
      H = outH; C = s.C;
    }
  });
  return out;
}
