/** Arithmetic behind the open-vocabulary essay figures. Import-free so node can run it.
 *
 *  The picture is the 국밥 table photo (public/study/gukbap-table.webp, 256 × 256 pixels) under a 4 × 4 grid of 64-pixel
 *  cells. The boxes are meal-parts.json's: the 뚝배기, the 깍두기 접시 and the 밥공기. Everything lives in a plane (D = 2)
 *  so it can be drawn: names are unit arrows (what a text encoder returns), each cell has an object embedding (an arrow
 *  whose length carries confidence), and a cell's score for a name is sigmoid(o · t + BIAS). All vectors are hand-set or
 *  computed from hand-set targets; published numbers carry their source in a comment. */

export type V = number[];
export type Box = [number, number, number, number];

/* ---- the picture ---- */

export const IMG = 256, GRID = 4, CELL = IMG / GRID, NC = GRID * GRID;
/** meal-parts.json boxes, [x0, y0, x1, y1] in photo pixels. */
export const GT_BOWL: Box = [10, 61, 148, 194];
export const GT_KKAK: Box = [136, 29, 217, 112];
export const GT_RICE: Box = [145, 138, 220, 213];
export type CellId = "A" | "B" | "C" | "D" | "E";
/** A the soup and scallions in the middle of the 뚝배기, B the lower soup, C the left rim and handle (38% table),
 *  D the lower-left rim (39% table), E the 깍두기 on the plate (meal-parts.json parts64 inside each cell). */
export const RC: Record<CellId, [number, number]> = { A: [1, 1], B: [2, 1], C: [1, 0], D: [2, 0], E: [1, 2] };
export const IDX: Record<CellId, number> = { A: 5, B: 9, C: 4, D: 8, E: 6 };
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

/** 국밥 and 깍두기 are the closed head's two classes; 들깨순대국 is the menu item added today; 소주병 is on no cell of the photo. */
export type Name = "gukbap" | "deulkkae" | "kkak" | "soju";
export const NAMES: Name[] = ["gukbap", "deulkkae", "kkak", "soju"];
/** 들깨순대국 sits near 국밥, as text encoders tend to place names of similar meaning; 소주병 points where nothing in the photo does. */
export const NAME_DEG: Record<Name, number> = { gukbap: 62, deulkkae: 80, kkak: -42, soju: 222 };
export const TEXT: Record<Name, V> = { gukbap: fromDeg(62), deulkkae: fromDeg(80), kkak: fromDeg(-42), soju: fromDeg(222) };

/* ---- 04 · object embeddings of the trained detector ---- */

/** Score bias: detectors start their class scores near 0 with a negative bias (a prior of about 1%). */
export const BIAS = -4;
export const score = (o: V, t: V) => sigmoid(dot(o, t) + BIAS);
/** Where training ends for each cell, as scores for (국밥, 깍두기), hand-set from what meal-parts.json says the cell shows:
 *  the four cells whose centres fall in the 뚝배기 box (5, 9, 4, 8) and the two in the 깍두기 접시 box (2, 6) are the
 *  positives (the left rim cell 4 holds more scallions than cell 8, so it scores higher); the cells with the plate's edge
 *  (3, 7) get a little 깍두기, the 밥 cell with the 뚝배기's right rim (10) a little
 *  국밥. The toy detector learned only these two names, so the 밥공기 and the 숟가락 count as background. */
export const TARGET: [number, number][] = [
  [0.012, 0.009], [0.02, 0.01], [0.01, 0.7], [0.01, 0.12],
  [0.85, 0.01], [0.96, 0.01], [0.04, 0.95], [0.01, 0.15],
  [0.7, 0.01], [0.93, 0.01], [0.05, 0.02], [0.01, 0.03],
  [0.009, 0.012], [0.015, 0.008], [0.01, 0.02], [0.01, 0.015],
];
/** With two names in a plane, the targets fix each cell's embedding: solve o · t_국밥 = logit(y_국밥) − BIAS, o · t_깍두기 = logit(y_깍두기) − BIAS. */
export const solveCell = (y: [number, number]): V => {
  const M = [TEXT.gukbap, TEXT.kkak], r = [logit(y[0]) - BIAS, logit(y[1]) - BIAS];
  return matVec(inv2(M), r);
};
export const EMB: V[] = TARGET.map(solveCell);
export const heatFor = (t: V, emb: V[] = EMB) => emb.map((o) => score(o, t));

/** The detector's training in the plane: text arrows frozen, cell embeddings move by gradient descent on the
 *  binary cross-entropy of both names (soft targets above). Starts from short random-looking arrows. */
export const EMB0: V[] = Array.from({ length: NC }, (_, i) => fromDeg((i * 137.5 + 40) % 360, 0.35 + 0.15 * ((i * 7) % 3)));
export const ALIGN_LR = 2.5;
const TRAINED: Name[] = ["gukbap", "kkak"];
export function alignStep(emb: V[], lr = ALIGN_LR): V[] {
  return emb.map((o, i) => {
    const g = [0, 0];
    TRAINED.forEach((n, k) => {
      const t = TEXT[n], e = sigmoid(dot(o, t) + BIAS) - TARGET[i][k];
      g[0] += e * t[0]; g[1] += e * t[1];
    });
    return [o[0] - lr * g[0], o[1] - lr * g[1]];
  });
}
export function alignLoss(emb: V[]) {
  let s = 0;
  emb.forEach((o, i) => TRAINED.forEach((n, k) => {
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
/** A closed head: one row per class in the feature plane. Set to Kᵀ t so its 국밥 and 깍두기 scores equal the open head's. */
export const ROW: Record<"gukbap" | "kkak", V> = { gukbap: matVec(KT, TEXT.gukbap), kkak: matVec(KT, TEXT.kkak) };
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
export const REFINED: Record<Name, V> = { gukbap: fTheta(TEXT.gukbap), deulkkae: fTheta(TEXT.deulkkae), kkak: fTheta(TEXT.kkak), soju: fTheta(TEXT.soju) };
/** K′ row for one name: Kᵀ p̃. Then I · K′row equals (K I) · p̃. */
export const foldRow = (p: V) => matVec(KT, p);
export const twoStep = (cell: number, p: V) => dot(matVec(K, FEAT[cell]), p);
export const oneStep = (cell: number, p: V) => dot(FEAT[cell], foldRow(p));

/* ---- 02 · CLIP's contrastive training on three (image, caption) pairs ---- */

export const SCALE = 10;
/** The batch: three crops of the photo (뚝배기, 깍두기 접시, 밥공기) and the captions they came with. Start: angles
 *  (degrees) of the three image vectors and the three caption vectors, scrambled so each image sits next to another
 *  pair's caption (the 국밥 photo next to the 깍두기 caption). Hand-set. */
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

export type Pic = "all" | "bowl" | "kkak";
export const CROPS: Record<Pic, Box> = { all: [0, 0, IMG, IMG], bowl: GT_BOWL, kkak: GT_KKAK };
/** The batch of 02 in crop order: 뚝배기, 깍두기 접시, 밥공기. */
export const BATCH_CROPS: Box[] = [GT_BOWL, GT_KKAK, GT_RICE];
/** Image vectors of a trained CLIP (hand-set): the whole photo between 국밥 and 깍두기, the 뚝배기 crop a little nearer
 *  "국밥" than "들깨순대국", the 깍두기 crop on "깍두기". */
export const PIC_VEC: Record<Pic, V> = { all: fromDeg(17), bowl: fromDeg(68), kkak: fromDeg(-38) };
export const TEMP_MARKS = { toy: SCALE, init: 1 / 0.07, max: 100 };
export function zeroShot(u: V, names: Name[], scale = SCALE) {
  const cos = names.map((n) => dot(u, TEXT[n]));
  return { cos, share: softmax(cos.map((c) => c * scale)) };
}

/* ---- 06 · visual prompt (SAVPE, toy with one group) and prompt-free (LRPC) ---- */

/** Activation-branch logits per cell (hand-set: high where 국밥 or 깍두기 covers the cell, lower where the 뚝배기 cell is
 *  partly table, low on the table). */
export const ACT: number[] = [
  -1.2, -1.0, 1.0, -0.6,
  0.6, 2.0, 2.0, -0.6,
  0.4, 1.8, -0.4, -1.0,
  -1.6, -1.4, -1.2, -1.4,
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
/** The prompt box drawn around the 뚝배기, and the loose one that takes the whole left half of the table. */
export const PROMPT_BOX0: Box = [8, 58, 150, 197];
export const LOOSE_BOX: Box = [0, 0, 150, 256];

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
