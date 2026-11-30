/** Arithmetic behind the open-vocabulary essay figures. Import-free so node can run it.
 *
 *  The picture is the YOLO chapter's: 160 × 160 pixels, the Siamese cat and a cup, a 4 × 4 grid of 40-pixel cells.
 *  Everything lives in a plane (D = 2) so it can be drawn: names are unit arrows (what a text encoder returns), each
 *  cell has an object embedding (an arrow whose length carries confidence), and a cell's score for a name is
 *  sigmoid(o · t + BIAS). All vectors are hand-set or computed from hand-set targets; published numbers carry their
 *  source in a comment. */

export type V = number[];
export type Box = [number, number, number, number];

/* ---- the picture (constants copied from yolo-math.ts) ---- */

export const IMG = 160, GRID = 4, CELL = IMG / GRID, NC = GRID * GRID;
export const GT_CAT: Box = [15, 32, 76, 139];
export const GT_CUP: Box = [114, 94, 148, 138];
export type CellId = "A" | "B" | "C" | "D" | "E";
/** A chest and front legs, B face, C haunch, D edge of the left ear (mostly wall), E the cup. */
export const RC: Record<CellId, [number, number]> = { A: [2, 1], B: [1, 1], C: [2, 0], D: [1, 0], E: [2, 3] };
export const IDX: Record<CellId, number> = { A: 9, B: 5, C: 8, D: 4, E: 11 };
export const idAt = (i: number): CellId | "" => (Object.keys(IDX) as CellId[]).find((k) => IDX[k] === i) ?? "";
export const cellCenter = (i: number): [number, number] => [(i % GRID) * CELL + CELL / 2, Math.floor(i / GRID) * CELL + CELL / 2];
export const centerIn = (i: number, b: Box) => { const [x, y] = cellCenter(i); return x > b[0] && x < b[2] && y > b[1] && y < b[3]; };

/* ---- small vector helpers ---- */

export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1];
export const norm = (a: V) => Math.hypot(a[0], a[1]);
export const unit = (a: V) => { const n = norm(a) || 1; return [a[0] / n, a[1] / n]; };
export const fromDeg = (d: number, r = 1): V => [r * Math.cos((d * Math.PI) / 180), r * Math.sin((d * Math.PI) / 180)];
export const degOf = (a: V) => (Math.atan2(a[1], a[0]) * 180) / Math.PI;
export const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
export const logit = (p: number) => Math.log(p / (1 - p));
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
export const matVec = (M: number[][], x: V) => M.map((r) => r[0] * x[0] + r[1] * x[1]);
export const transpose = (M: number[][]) => [[M[0][0], M[1][0]], [M[0][1], M[1][1]]];
const inv2 = (M: number[][]) => { const d = M[0][0] * M[1][1] - M[0][1] * M[1][0]; return [[M[1][1] / d, -M[0][1] / d], [-M[1][0] / d, M[0][0] / d]]; };

/* ---- names: unit arrows from the text encoder (hand-set directions) ---- */

export type Name = "cat" | "siam" | "cup" | "hat";
export const NAMES: Name[] = ["cat", "siam", "cup", "hat"];
/** "Siamese cat" sits near "cat", as text encoders tend to place names of similar meaning; "hat" points where nothing in the picture does. */
export const NAME_DEG: Record<Name, number> = { cat: 62, siam: 80, cup: -42, hat: 222 };
export const TEXT: Record<Name, V> = { cat: fromDeg(62), siam: fromDeg(80), cup: fromDeg(-42), hat: fromDeg(222) };

/* ---- 04 · object embeddings of the trained detector ---- */

/** Score bias: detectors start their class scores near 0 with a negative bias (a prior of about 1%). */
export const BIAS = -4;
export const score = (o: V, t: V) => sigmoid(dot(o, t) + BIAS);
/** Where training ends for each cell, as scores for (cat, cup). The cells whose centres fall in the cat box (A, B, C, D) and
 *  the cup box (E) are the positives; D is mostly wall, the tail, paw and cup-bottom cells hold parts. Hand-set. */
export const TARGET: [number, number][] = [
  [0.02, 0.01], [0.03, 0.01], [0.012, 0.009], [0.009, 0.012],
  [0.55, 0.01], [0.93, 0.01], [0.008, 0.014], [0.014, 0.008],
  [0.88, 0.01], [0.96, 0.01], [0.01, 0.03], [0.01, 0.95],
  [0.15, 0.01], [0.22, 0.01], [0.01, 0.015], [0.01, 0.35],
];
/** With two names in a plane, the targets fix each cell's embedding: solve o · t_cat = logit(y_cat) − BIAS, o · t_cup = logit(y_cup) − BIAS. */
export const solveCell = (y: [number, number]): V => {
  const M = [TEXT.cat, TEXT.cup], r = [logit(y[0]) - BIAS, logit(y[1]) - BIAS];
  return matVec(inv2(M), r);
};
export const EMB: V[] = TARGET.map(solveCell);
export const heatFor = (t: V, emb: V[] = EMB) => emb.map((o) => score(o, t));

/** The detector's training in the plane: text arrows frozen, cell embeddings move by gradient descent on the
 *  binary cross-entropy of both names (soft targets above). Starts from short random-looking arrows. */
export const EMB0: V[] = Array.from({ length: NC }, (_, i) => fromDeg((i * 137.5 + 40) % 360, 0.35 + 0.15 * ((i * 7) % 3)));
export const ALIGN_LR = 2.5;
export function alignStep(emb: V[], lr = ALIGN_LR): V[] {
  return emb.map((o, i) => {
    const g = [0, 0];
    (["cat", "cup"] as Name[]).forEach((n, k) => {
      const t = TEXT[n], e = sigmoid(dot(o, t) + BIAS) - TARGET[i][k];
      g[0] += e * t[0]; g[1] += e * t[1];
    });
    return [o[0] - lr * g[0], o[1] - lr * g[1]];
  });
}
export function alignLoss(emb: V[]) {
  let s = 0;
  emb.forEach((o, i) => (["cat", "cup"] as Name[]).forEach((n, k) => {
    const p = sigmoid(dot(o, TEXT[n]) + BIAS), y = TARGET[i][k];
    s += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
  }));
  return s / (2 * NC);
}
export const alignRun = (steps: number) => { let e = EMB0.map((v) => [...v]); for (let s = 0; s < steps; s++) e = alignStep(e); return e; };
export const ALIGN_STEPS = 200;
/** Every state of the run, for the figure to scrub through. */
export const ALIGN_TRAJ: V[][] = (() => { const a = [EMB0.map((v) => [...v])]; for (let s = 0; s < ALIGN_STEPS; s++) a.push(alignStep(a[a.length - 1])); return a; })();
export const ALIGN_LOSS = ALIGN_TRAJ.map(alignLoss);
export const alignAt = (k: number): V[] => { const i = Math.min(ALIGN_STEPS - 1, Math.floor(k)), f = Math.min(1, k - i), A = ALIGN_TRAJ[i], B = ALIGN_TRAJ[i + 1]; return A.map((o, c) => [o[0] + (B[c][0] - o[0]) * f, o[1] + (B[c][1] - o[1]) * f]); };

/* ---- 01 and 05 · the cell features before the last 1×1 convolution, and the closed head ---- */

/** The last 1×1 convolution K maps a cell's feature I (D′ = 2 here) to its object embedding O = K I. Hand-set:
 *  a rotation by −28° with a stretch. */
const KA = (-28 * Math.PI) / 180;
export const K: number[][] = [[1.25 * Math.cos(KA), -0.8 * Math.sin(KA)], [1.25 * Math.sin(KA), 0.8 * Math.cos(KA)]];
export const KT = transpose(K);
export const FEAT: V[] = EMB.map((o) => matVec(inv2(K), o));
/** A closed head: one row per class in the feature plane. Set to Kᵀ t so its cat and cup scores equal the open head's. */
export const ROW: Record<"cat" | "cup", V> = { cat: matVec(KT, TEXT.cat), cup: matVec(KT, TEXT.cup) };
export const closedHeat = (row: V) => FEAT.map((x) => sigmoid(dot(row, x) + BIAS));

/* ---- 05 · RepRTA: refine the names once, then fold them into the last convolution ---- */

/** f_θ: a toy SwiGLU feed-forward block with two hidden units and a residual, p̃ = p + W₂ (silu(W₁ p) ⊙ W₃ p).
 *  Hand-set; the fold holds for whatever it returns. */
const W1 = [[0.9, 0.5], [-0.4, 1.1]], W3 = [[0.6, -0.3], [0.5, 0.7]], W2 = [[-0.25, 0.3], [0.2, -0.15]];
const silu = (x: number) => x * sigmoid(x);
export const fTheta = (p: V): V => {
  const a = matVec(W1, p), b = matVec(W3, p), hdn = [silu(a[0]) * b[0], silu(a[1]) * b[1]], d = matVec(W2, hdn);
  return [p[0] + d[0], p[1] + d[1]];
};
export const REFINED: Record<Name, V> = { cat: fTheta(TEXT.cat), siam: fTheta(TEXT.siam), cup: fTheta(TEXT.cup), hat: fTheta(TEXT.hat) };
/** K′ row for one name: Kᵀ p̃. Then I · K′row equals (K I) · p̃. */
export const foldRow = (p: V) => matVec(KT, p);
export const twoStep = (cell: number, p: V) => dot(matVec(K, FEAT[cell]), p);
export const oneStep = (cell: number, p: V) => dot(FEAT[cell], foldRow(p));

/* ---- 02 · CLIP's contrastive training on three (image, caption) pairs ---- */

export const SCALE = 10;
/** Start: angles (degrees) of the three image vectors and the three caption vectors, scrambled so each image sits
 *  next to another pair's caption (the cat image next to the mug caption). */
export const CLIP0 = { img: [33, -82, 148], txt: [118, 3, 233] };
export const CLIP_LR = 0.01;
export type ClipState = { img: number[]; txt: number[] };   // angles in degrees
export const vecs = (a: number[]) => a.map((d) => fromDeg(d));
export const cosMat = (s: ClipState) => vecs(s.img).map((u) => vecs(s.txt).map((v) => dot(u, v)));
export function clipLoss(s: ClipState, scale = SCALE) {
  const C = cosMat(s), z = C.map((r) => r.map((v) => v * scale)), N = z.length;
  const rows = z.map(softmax);
  const cols = z[0].map((_, j) => softmax(z.map((r) => r[j])));    // cols[j][i] = P(image i | caption j)
  const lossImg = -rows.reduce((a, r, i) => a + Math.log(r[i]), 0) / N;
  const lossTxt = -cols.reduce((a, c, j) => a + Math.log(c[j]), 0) / N;
  return { C, rows, cols, lossImg, lossTxt, loss: (lossImg + lossTxt) / 2, diag: C.reduce((a, r, i) => a + r[i], 0) / N };
}
/** One gradient step on all six angles. */
export function clipStep(s: ClipState, lr = CLIP_LR, scale = SCALE): ClipState {
  const U = vecs(s.img), Vt = vecs(s.txt), N = U.length, L = clipLoss(s, scale);
  const G = L.rows.map((r, i) => r.map((p, j) => ((p - (i === j ? 1 : 0)) + (L.cols[j][i] - (i === j ? 1 : 0))) / (2 * N)));
  const r = Math.PI / 180;
  const img = s.img.map((d, i) => {
    const gu = [0, 0];
    for (let j = 0; j < N; j++) { gu[0] += G[i][j] * scale * Vt[j][0]; gu[1] += G[i][j] * scale * Vt[j][1]; }
    const dth = -gu[0] * Math.sin(d * r) + gu[1] * Math.cos(d * r);
    return d - (lr * dth * 180) / Math.PI;
  });
  const txt = s.txt.map((d, j) => {
    const gv = [0, 0];
    for (let i = 0; i < N; i++) { gv[0] += G[i][j] * scale * U[i][0]; gv[1] += G[i][j] * scale * U[i][1]; }
    const dth = -gv[0] * Math.sin(d * r) + gv[1] * Math.cos(d * r);
    return d - (lr * dth * 180) / Math.PI;
  });
  return { img, txt };
}
export const CLIP_STEPS = 60;
export const clipRun = (steps: number) => { let s: ClipState = { img: [...CLIP0.img], txt: [...CLIP0.txt] }; for (let k = 0; k < steps; k++) s = clipStep(s); return s; };
export const CLIP_TRAJ: ClipState[] = (() => { const a: ClipState[] = [{ img: [...CLIP0.img], txt: [...CLIP0.txt] }]; for (let k = 0; k < CLIP_STEPS; k++) a.push(clipStep(a[a.length - 1])); return a; })();
export const CLIP_DONE = CLIP_TRAJ[CLIP_STEPS];
export const CLIP_LOSS = CLIP_TRAJ.map((st) => clipLoss(st).loss);
export const clipAt = (k: number): ClipState => { const i = Math.min(CLIP_STEPS - 1, Math.floor(k)), f = Math.min(1, k - i), A = CLIP_TRAJ[i], B = CLIP_TRAJ[i + 1]; return { img: A.img.map((d, j) => d + (B.img[j] - d) * f), txt: A.txt.map((d, j) => d + (B.txt[j] - d) * f) }; };
/** Pull every vector toward one common direction: f = 0 is the trained batch, f = 1 all six on one point. */
export function collapse(f: number): ClipState {
  const all = [...CLIP_DONE.img, ...CLIP_DONE.txt], c = unit(all.map((d) => fromDeg(d)).reduce((a, v) => [a[0] + v[0], a[1] + v[1]], [0, 0]));
  const to = (d: number) => degOf(unit([(1 - f) * Math.cos((d * Math.PI) / 180) + f * c[0], (1 - f) * Math.sin((d * Math.PI) / 180) + f * c[1]]));
  return { img: CLIP_DONE.img.map(to), txt: CLIP_DONE.txt.map(to) };
}

/* ---- 03 · zero-shot classification: one vector for a whole picture or a crop ---- */

export type Pic = "all" | "cat" | "cup";
export const CROPS: Record<Pic, Box> = { all: [0, 0, IMG, IMG], cat: GT_CAT, cup: GT_CUP };
/** Image vectors of a trained CLIP (hand-set): the whole picture between the cat and the cup, the cat crop a little
 *  nearer "Siamese cat" than "cat", the cup crop on "cup". */
export const PIC_VEC: Record<Pic, V> = { all: fromDeg(17), cat: fromDeg(74), cup: fromDeg(-38) };
export const TEMP_MARKS = { toy: SCALE, init: 1 / 0.07, max: 100 };
export function zeroShot(u: V, names: Name[], scale = SCALE) {
  const cos = names.map((n) => dot(u, TEXT[n]));
  return { cos, share: softmax(cos.map((c) => c * scale)) };
}

/* ---- 06 · visual prompt (SAVPE, toy with one group) and prompt-free (LRPC) ---- */

/** Activation-branch logits per cell (hand-set: high where an object covers the cell, low on the wall and floor). */
export const ACT: number[] = [
  -1.2, -0.8, -1.6, -1.6,
  0.2, 1.6, -1.6, -1.4,
  1.4, 2.0, -1.0, 2.0,
  0.4, 0.8, -1.2, 1.0,
];
/** Prompt embedding from the cells whose centres fall in the box: softmax-weighted (SAVPE) or uniform (mask pooling)
 *  sum of the semantic features (here the direction of each cell's embedding), scaled to length 1. */
export function visualPrompt(box: Box, pooled: boolean) {
  const cells = Array.from({ length: NC }, (_, i) => i).filter((i) => centerIn(i, box));
  if (!cells.length) return { cells, w: [] as number[], p: null as V | null };
  const w = pooled ? cells.map(() => 1 / cells.length) : softmax(cells.map((i) => ACT[i]));
  const s = cells.reduce((a, i, k) => { const u = unit(EMB[i]); return [a[0] + w[k] * u[0], a[1] + w[k] * u[1]]; }, [0, 0]);
  return { cells, w, p: unit(s) };
}
export const PROMPT_BOX0: Box = [13, 30, 78, 139];

/** LRPC: one embedding P_s trained to find every object, and its bias; a cell is kept when sigmoid(o · P_s + b) > δ
 *  (the Ultralytics implementation applies the sigmoid; the paper's Eq. 5 writes o · P_sᵀ > δ). Hand-set. */
export const P_S: V = fromDeg(10, 1.5), B_S = -6.5;
export const anyScore = EMB.map((o) => sigmoid(dot(o, P_S) + B_S));
export const keptCells = (delta: number) => anyScore.map((v, i) => (v > delta ? i : -1)).filter((i) => i >= 0);
export const bestName = (i: number, names: Name[] = NAMES) => names.reduce((b, n) => (dot(EMB[i], TEXT[n]) > dot(EMB[i], TEXT[b]) ? n : b), names[0]);

/* ---- 07 · letting the names into the image path ---- */

export const maxDot = (i: number, names: Name[]) => Math.max(...names.map((n) => dot(EMB[i], TEXT[n])));
/** YOLO-World's max-sigmoid gate, X′ = X · σ(max_j X W_jᵀ), applied in the toy to the cell embeddings. */
export const gateOf = (i: number, names: Name[]) => sigmoid(maxDot(i, names));
/** Grounding DINO's language-guided query selection: the Nq cells whose best match with the names is highest. */
export const NQ = 3;
export const topQueries = (names: Name[], k = NQ) => Array.from({ length: NC }, (_, i) => i).sort((a, b) => maxDot(b, names) - maxDot(a, names)).slice(0, k);

/* ---- published numbers ---- */

/** CLIP, Radford et al. 2021 (arXiv 2103.00020). */
export const CLIP_PAPER = { pairs: 400e6, batch: 32768, tau0: 0.07, scaleMax: 100, imagenet: 76.2, prompt: 1.3, ensemble: { n: 80, gain: 3.5 } };
/** YOLOE, Wang et al. 2025 (arXiv 2503.07465, ICCV 2025). Table 1 LVIS minival, T4 TensorRT; Table 5 roadmap on the L model;
 *  Table 6 SAVPE; Table 7 prompt-free, T4. Text of Table 5: removing fusion gives 1.28× on T4; RepRTA "+2.3% AP" (table: 31.5 → 33.5). */
export const YOLOE = {
  t1: { yoloeS: { ap: 27.9, fps: 305.8, hours: 12.0 }, worldS: { ap: 24.4, fps: 216.4, hours: 41.7 } },
  t5: { neg: 31.9, nofusion: 30.0, mobileclip: 31.5, reprta: 33.5, fpsFusion: 80.0, fpsNoFusion: 102.5 },
  t6: { savpe: 31.9, pool: 30.4 },
  t7: { none: { ap: 21.0, fps: 56.5 }, d3: { ap: 21.0, fps: 95.8 }, d2: { ap: 20.8, fps: 106 } },
  vocab: 4585, anchors: 8400, delta: 0.001,
};
