/**
 * Numbers behind the ViT essay figures. Import-free so node can run it.
 * Brightness, colours and part labels are measured from the 국밥 photo (public/study/gukbap-table.webp): copied from or passed in
 * from meal-grids.json and meal-parts.json. Every weight matrix, position vector and logit is hand-set and said once in the text.
 */

export type V2 = number[];
export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
export function softmax(z: number[]): number[] {
  const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}
const apply = (W: number[][], x: number[]) => W.map((row) => dot(row, x));
const plus = (a: number[], b: number[]) => a.map((v, i) => v + b[i]);
const mix = (w: number[], vs: number[][]) => vs[0].map((_, d) => w.reduce((s, wi, i) => s + wi * vs[i][d], 0));
export const dist = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0));

/** Deterministic PRNG (mulberry32) and a normal sample. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const randn = (r: () => number) => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-9))) * Math.cos(2 * Math.PI * r());

/* ---------------- 01 · how many tokens ---------------- */

/** Patch sides that divide the 392 px photo, from one patch per quarter down to one pixel. */
export const SIDES = [196, 98, 56, 49, 28, 14, 8, 7, 4, 2, 1];
export const IMG = 392;
export const tokens = (p: number) => (IMG / p) ** 2;
export const pairs = (p: number) => tokens(p) ** 2;

/* ---------------- 01–05 · the table cut 2 × 2 ---------------- */

/** Mean brightness of the 국밥 photo in 4 × 4 blocks of 64 px: means of 4 × 4 cells of meal-grids.json gray16, to two decimals. Measured. */
export const GRAY4 = [[0.91, 0.9, 0.8, 0.88], [0.63, 0.58, 0.59, 0.76], [0.62, 0.57, 0.69, 0.82], [0.87, 0.8, 0.77, 0.83]];
/** Brightness of the plain table colour (235, 230, 224), 0.299 R + 0.587 G + 0.114 B. */
export const BG = 0.9;
/** Brightness of quarter i shrunk to 2 × 2 (top left, top right, bottom left, bottom right). 0: the 뚝배기's upper half under bare table,
 *  1: the 깍두기 plate and the spoon's head, 2: the 뚝배기's lower half above bare table, 3: the rice bowl and the spoon's handle. */
export function quarter(i: number): number[] {
  const r = Math.floor(i / 2), c = i % 2, G = GRAY4;
  return [G[2 * r][2 * c], G[2 * r][2 * c + 1], G[2 * r + 1][2 * c], G[2 * r + 1][2 * c + 1]];
}
/** Patch embedding E, two rows of four weights. Hand-set; each row sums to 0, so a plain patch gives [0, 0]. */
export const E = [[1, -1, 1, -1], [1, 1, -1, -1]];
const r2 = (v: number) => Math.round(v * 100) / 100;
export const embed = (px: number[]) => apply(E, px).map(r2);
/** The four patch tokens z₁ … z₄. */
export const Z = [0, 1, 2, 3].map((i) => embed(quarter(i)));
export const Z_BG = [0, 0];

/** W_Q = 2I, W_K = 2 × rotation by 135°, W_V = I. Hand-set. */
const C = Math.cos((135 * Math.PI) / 180), S = Math.sin((135 * Math.PI) / 180);
export const WQ = [[2, 0], [0, 2]];
export const WK = [[2 * C, -2 * S], [2 * S, 2 * C]];
export const qOf = (x: V2) => apply(WQ, x);
export const kOf = (x: V2) => apply(WK, x);

export type Read = { q: V2; keys: V2[]; vals: V2[]; scores: number[]; w: number[]; r: V2; out: V2 };
/** Token `owner` of `xs` reads every token of `xs` (itself included): weights from Q·K, output = x + Σ w V. */
export function readBy(owner: number, xs: V2[]): Read {
  const q = qOf(xs[owner]), keys = xs.map(kOf), vals = xs;
  const scores = keys.map((k) => dot(q, k)), w = softmax(scores), r = mix(w, vals);
  return { q, keys, vals, scores, w, r, out: plus(xs[owner], r) };
}
/** ③ faded from the eye (0) to plain background (1): its pixels are mixed, so its token is mixed too. */
export const thirdAt = (bg: number) => Z[2].map((v) => v * (1 - bg));
export const layer = (bg = 0): V2[] => [Z[0], Z[1], thirdAt(bg), Z[3]];

/* ---------------- 04 · [CLS] ---------------- */

/** [CLS]'s starting vector: the same for every photo. Hand-set. */
export const CLS0 = [0.3, 0.3];
export const CLASSES = ["국밥", "설렁탕", "빈 식탁"];
/** One row per class. Hand-set. */
export const W_OUT = [[4, 0], [0, 2], [-4, 2]];
export type ClsPass = { read: Read; logits: number[]; probs: number[] };
/** [CLS] reads the four patches and itself; the answer comes from its new vector alone. */
export function clsPass(xs: V2[]): ClsPass {
  const read = readBy(xs.length, [...xs, CLS0]);
  const logits = W_OUT.map((row) => dot(row, read.out));
  return { read, logits, probs: softmax(logits) };
}

/* ---------------- 05 · shuffling and position ---------------- */

/** One position vector per slot of the 2 × 2 grid. Hand-set. */
export const POS = [[0, 0.2], [0.2, 0], [0, -0.2], [-0.2, 0]];
/** Which patch sits in each slot: original, or the bowl's upper half (0) and lower half (2) exchanged. */
export const ORIG = [0, 1, 2, 3], SWAP = [2, 1, 0, 3];
export type Arrange = { slots: number[]; x: V2[]; earSlot: number; ear: Read; cls: ClsPass };
export function arrange(slots: number[], pos: boolean): Arrange {
  const x = slots.map((p, s) => (pos ? plus(Z[p], POS[s]) : Z[p]));
  const earSlot = slots.indexOf(0);
  return { slots, x, earSlot, ear: readBy(earSlot, x), cls: clsPass(x) };
}

/* ---------------- 02 · 07 · attention over the 32 × 32 table ---------------- */

/** Score between two cells: high when they are the same part, lower the more their colours differ. Hand-set rule on measured parts
 *  (meal-parts.json parts32) and colours (meal-grids.json rgb32). */
export const SAME_PART = 3, COLOR_W = 6;
export function cellScores(parts: (string | number)[][], rgb: number[][][], qr: number, qc: number): number[] {
  const n = parts.length, out: number[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const d2 = rgb[r][c].reduce((s, v, k) => s + (v - rgb[qr][qc][k]) ** 2, 0);
    out.push((parts[r][c] === parts[qr][qc] ? SAME_PART : 0) - COLOR_W * d2);
  }
  return out;
}
export const cellWeights = (parts: (string | number)[][], rgb: number[][][], qr: number, qc: number) => softmax(cellScores(parts, rgb, qr, qc));
/** Weight mass by ring distance (Chebyshev) from the query cell. */
export function ringMass(w: number[], n: number, qr: number, qc: number): number[] {
  const out = Array.from({ length: n }, () => 0);
  w.forEach((v, i) => { out[Math.max(Math.abs(Math.floor(i / n) - qr), Math.abs((i % n) - qc))] += v; });
  return out;
}
/** A 3 × 3 window stacked L times sees 2L + 1 cells per side. */
export const reach = (L: number) => 2 * L + 1;
/** Layers a stack of 3 × 3 windows needs before a cell at (r, c) is seen from (qr, qc). */
export const layersTo = (qr: number, qc: number, r: number, c: number) => Math.max(Math.abs(r - qr), Math.abs(c - qc));
/** A fixed 3 × 3 kernel (Sobel, vertical edges). Hand-set. */
export const KERNEL = [[1, 0, -1], [2, 0, -2], [1, 0, -1]];
export function conv3(gray: number[][], r: number, c: number): number {
  let s = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const rr = Math.min(gray.length - 1, Math.max(0, r + a)), cc = Math.min(gray.length - 1, Math.max(0, c + b));
    s += KERNEL[a + 1][b + 1] * gray[rr][cc];
  }
  return s;
}
/** Paint the cells of one part above row `maxRow` (the spoon's head) with plain table. */
export function paintOver<T>(grid: T[][], parts: (string | number)[][], part: string | number, maxRow: number, value: T): T[][] {
  return grid.map((row, r) => row.map((v, c) => (parts[r][c] === part && r <= maxRow ? value : v)));
}

/* ---------------- 06 · position embeddings on a plane ---------------- */

/** Sinusoidal vector of the 2017 Transformer: d numbers for position p. */
export function sinusoid(p: number, d: number): number[] {
  return Array.from({ length: d }, (_, i) => {
    const f = 1 / Math.pow(10000, (2 * Math.floor(i / 2)) / d);
    return i % 2 === 0 ? Math.sin(p * f) : Math.cos(p * f);
  });
}
export const PG = 14;
/** 1-D: one sinusoid of the raster index. 2-D: half the numbers from the row, half from the column. */
export const posVec = (r: number, c: number, twoD: boolean) => (twoD ? [...sinusoid(r, 8), ...sinusoid(c, 8)] : sinusoid(r * PG + c, 16));
export const cosine = (a: number[], b: number[]) => dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
export const posSim = (r: number, c: number, r2: number, c2: number, twoD: boolean) => cosine(posVec(r, c, twoD), posVec(r2, c2, twoD));

/* ---------------- 08 · DINO ---------------- */

/** Teacher logits for the large crop (running mean already subtracted) and student logits for the small crop. Six unnamed bins. Hand-set. */
export const Z_T = [0.22, 0.1, 0.02, -0.06, 0.0, -0.12];
export const Z_S = [0.16, 0.12, 0.05, -0.02, 0.03, -0.1];
export const TAU_S = 0.1, TAU_T = 0.04, LR = 0.01;
export const ce = (pt: number[], ps: number[]) => -pt.reduce((s, t, k) => s + t * Math.log(ps[k]), 0);
/** k gradient steps on the student's logits only: dL/dz_s = (p_s − p_t) / τ_s. */
export function studentAfter(k: number, tauT = TAU_T, lr = LR) {
  const pt = softmax(Z_T.map((v) => v / tauT));
  let zs = [...Z_S];
  const hist: number[] = [];
  for (let i = 0; i <= k; i++) {
    const ps = softmax(zs.map((v) => v / TAU_S));
    hist.push(ce(pt, ps));
    if (i < k) zs = zs.map((z, j) => z - (lr * (ps[j] - pt[j])) / TAU_S);
  }
  return { pt, ps: softmax(zs.map((v) => v / TAU_S)), loss: hist[k], hist };
}
/** One student weight over training steps (drifts and jitters); the teacher follows by EMA. */
export const EMA_STEPS = 160;
export const STUDENT_W: number[] = (() => {
  const r = seeded(42);
  return Array.from({ length: EMA_STEPS + 1 }, (_, k) => 1.2 * (1 - Math.exp(-k / 45)) + 0.22 * randn(r));
})();
export function teacherW(m: number): number[] {
  const out = [STUDENT_W[0]];
  for (let k = 1; k <= EMA_STEPS; k++) out.push(m * out[k - 1] + (1 - m) * STUDENT_W[k]);
  return out;
}
export const ema = (teacher: number, student: number, m = 0.996) => m * teacher + (1 - m) * student;
/** Teacher logits for four crops: a lean shared by every crop (bin 1) plus a part of their own. Hand-set. */
export const CROP_LOGITS = [
  [1.0, 0.5, 0.1, 0.0, 0.0, 0.1],
  [1.0, 0.0, 0.6, 0.1, 0.0, 0.0],
  [1.1, 0.1, 0.0, 0.0, 0.5, 0.0],
  [0.9, 0.0, 0.0, 0.5, 0.1, 0.1],
];
export function teacherRows(center: boolean, tau: number) {
  const c = CROP_LOGITS[0].map((_, k) => CROP_LOGITS.reduce((s, row) => s + row[k], 0) / CROP_LOGITS.length);
  return CROP_LOGITS.map((row) => softmax(row.map((v, k) => (v - (center ? c[k] : 0)) / tau)));
}
export const entropy = (p: number[]) => -p.reduce((s, v) => s + (v > 0 ? v * Math.log(v) : 0), 0);

/* ---------------- 09 · memory bank ---------------- */

/** Normal patch tokens in three clusters (shell, background, shadow). Hand-set centres, seeded spread. */
export const CLUSTERS = [[1.1, 1.7], [-1.3, 0.9], [0.6, -1.1]];
export const BANK: V2[] = (() => {
  const r = seeded(9), out: V2[] = [];
  CLUSTERS.forEach((c, i) => { for (let k = 0; k < (i === 0 ? 16 : 11); k++) out.push([c[0] + 0.28 * randn(r), c[1] + 0.22 * randn(r)]); });
  return out;
})();
/** A shell patch from the test photo, and the cracked patch. */
export const TEST_OK = [1.25, 1.45], TEST_BAD = [-1.7, -1.4];
/** A cracked patch that slipped into the memory as if it were normal. */
export const LEAK = [-1.55, -1.25];
export function nearest(z: V2, bank: V2[]) {
  const d = bank.map((m) => dist(z, m)), score = Math.min(...d);
  return { score, index: d.indexOf(score) };
}
