/** Arithmetic behind the loss study scenes. One 256 × 256 photo (the 국밥 table: 뚝배기, 깍두기 접시, 밥공기, 숟가락), one detector
 *  head that writes, for the 뚝배기 box, three menu scores and a box. Every number the chapter quotes is computed here.
 *  Import-free so node can run it directly.
 *  Measured: the answer boxes (meal-parts.json, from scripts/prep_meal_parts.py, copied here).
 *  Hand-set for the explanation: feature values, scores, learning rates, the five delivery records, the 2-number embeddings,
 *  the mid-training probability rule of 05. Published: RetinaNet's anchor rule, π = 0.01, γ, α and Table 1 (Lin et al. 2017),
 *  label smoothing ε = 0.1 (Szegedy et al. 2016), FaceNet's margin 0.2, DETR's loss weights 5 and 2. */

export type Box = [number, number, number, number];   // x1, y1, x2, y2 in photo pixels

export const IMG = 256;
/** Copied from the boxes of meal-parts.json (256-pixel coordinates). */
export const GT_BOWL: Box = [10, 61, 148, 194];        // 뚝배기
export const GT_PLATE: Box = [136, 29, 217, 112];      // 깍두기 접시
export const GT_RICE: Box = [145, 138, 220, 213];      // 밥공기
export const GT_SPOON: Box = [222, 68, 249, 223];      // 숟가락
export const BOWL_W = GT_BOWL[2] - GT_BOWL[0];         // 138
export const BOWL_H = GT_BOWL[3] - GT_BOWL[1];         // 133

export const area = (b: Box) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
export const iou = (a: Box, b: Box) => {
  const i = area([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]);
  return i / (area(a) + area(b) - i);
};
export function softmax(z: number[]): number[] {
  const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}
const nll = (p: number) => -Math.log(p);

/* ---- 01 · one number, one weight, one step: the 뚝배기 box width ---- */

/** The last step of the head: width = w × h. h is what the frozen layers before it computed from the photo (hand-set). */
export type StepCase = { h: number; w0: number };
export const STEP_CASES: StepCase[] = [{ h: 2, w0: 58.5 }, { h: 4, w0: 29.25 }];   // both start at width 117
export const ETAS = [0.05, 0.125, 0.2, 0.3];
export const STEPS_MAX = 8;
export type StepSnap = { w: number; width: number; err: number; loss: number; slope: number };

/** Gradient descent on L(w) = (w·h − 138)². slope = dL/dw = 2·(w·h − 138)·h. */
export function widthRun(c: StepCase, eta: number, steps = STEPS_MAX): StepSnap[] {
  const out: StepSnap[] = [];
  let w = c.w0;
  for (let t = 0; t <= steps; t++) {
    const width = w * c.h, err = width - BOWL_W, slope = 2 * err * c.h;
    out.push({ w, width, err, loss: err * err, slope });
    w -= eta * slope;
  }
  return out;
}
/** Each step multiplies the error by this factor: e(t+1) = (1 − 2ηh²)·e(t). */
export const stepFactor = (h: number, eta: number) => 1 - 2 * eta * h * h;

/** Two box errors (width, height) before and after two possible changes: which is "better" depends on how they are combined. */
export const TWO_ERR = { before: [-21, 3], a: [-10, 8], b: [-12, 15] };
export const sumSq = (e: number[]) => e.reduce((s, v) => s + v * v, 0);
export const sumAbs = (e: number[]) => e.reduce((s, v) => s + Math.abs(v), 0);

/* ---- 02 · the menu: three scores, −log p(answer) ---- */

/** Scores the head writes for the 뚝배기 box, for 순대국, 돼지국밥, 깍두기 (hand-set: the head currently prefers 돼지국밥). */
export const Z0 = [1, 2, 0];
export const nameLoss = (z: number[]) => { const p = softmax(z); return { p, loss: nll(p[0]) }; };
export const LOG_ROWS = [0.9, 0.5, 0.1, 0.01, 0.001].map((p) => ({ p, loss: nll(p) }));
/** Three crops in one batch: the 뚝배기 box (from Z0), the 깍두기 접시 box the head gives 깍두기 0.9, a 돼지국밥 photo it gives 0.6 (hand-set). */
export const BATCH_P = [softmax(Z0)[0], 0.9, 0.6];
export const BATCH_PRODUCT = BATCH_P.reduce((a, b) => a * b, 1);
export const BATCH_SUM = BATCH_P.reduce((s, p) => s + nll(p), 0);
/** How many pictures at p = 0.5 until the plain product is exactly 0 in 64-bit and in 32-bit floating point. */
export const UNDERFLOW = (() => {
  let n64 = 0, v = 1;
  while (v > 0) { v *= 0.5; n64++; }
  let n32 = 0, f = 1;
  while (f > 0) { f = Math.fround(f * 0.5); n32++; }
  return { n64, n32 };
})();

/* ---- 03 · squared error on probabilities versus cross-entropy: the gradient on the 순대국 score ---- */

export const MSE_OTHERS = [2, 0];               // 돼지국밥 and 깍두기 scores, held fixed (hand-set)
export const ZC_RANGE = [-6, 6];
export const WRONG_ZC = -3;                     // the confidently wrong moment the prose works out by hand
export type Push = { p: number[]; ce: number; mse: number; gCe: number; gMse: number };
/** Both losses and their gradients with respect to the answer's score z (others fixed). */
export function pushAt(zc: number): Push {
  const p = softmax([zc, ...MSE_OTHERS]), y = [1, 0, 0];
  const mse = p.reduce((s, v, i) => s + (v - y[i]) ** 2, 0);
  // dCE/dz = p_0 − 1.  dMSE/dz = Σ_i 2(p_i − y_i)·∂p_i/∂z = 2 p_0 [ −(1 − p_0)² − Σ_{j≠0} p_j² ]
  const gMse = 2 * p[0] * (-((1 - p[0]) ** 2) - p[1] ** 2 - p[2] ** 2);
  return { p, ce: nll(p[0]), mse, gCe: p[0] - 1, gMse };
}
/** Where on the range the squared-error gradient is strongest (grid search, step 0.01). */
export const MSE_PEAK = (() => {
  let best = { zc: 0, g: 0 };
  for (let zc = ZC_RANGE[0]; zc <= ZC_RANGE[1] + 1e-9; zc += 0.01) {
    const g = pushAt(zc).gMse;
    if (Math.abs(g) > Math.abs(best.g)) best = { zc, g };
  }
  return best;
})();
/** The same comparison with one sigmoid output ("물체인가"), at z = −4. */
export const SIG = (() => {
  const z = -4, p = 1 / (1 + Math.exp(-z));
  return { z, p, gCe: p - 1, gMse: 2 * (p - 1) * p * (1 - p) };
})();

/* ---- 04 · regression: five delivery records, one of them on the snow day ---- */

/** Five delivery times in minutes; four ordinary days and one snow day (hand-set). */
export const GOOD_LABELS = [9, 10, 10, 11];
export const BAD_LABEL = 40;
export const HUBER_D = 2;                       // δ in minutes, hand-set
export type RegKind = "sq" | "abs" | "huber";
export const lossOf = (k: RegKind, r: number, d = HUBER_D) =>
  k === "sq" ? r * r : k === "abs" ? Math.abs(r) : Math.abs(r) <= d ? 0.5 * r * r : d * Math.abs(r) - 0.5 * d * d;
/** dℓ/dŷ for one record at the estimate ŷ (r = ŷ − y). L1 at r = 0 takes 0. */
export const gradOf = (k: RegKind, r: number, d = HUBER_D) =>
  k === "sq" ? 2 * r : k === "abs" ? Math.sign(r) : Math.max(-d, Math.min(d, r));
/** The single estimate that makes the summed loss smallest: mean, median, or the Huber point (bisection on the summed gradient). */
export function bestWidth(k: RegKind, ys: number[]): number {
  if (k === "sq") return ys.reduce((a, b) => a + b, 0) / ys.length;
  if (k === "abs") { const s = [...ys].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; }
  let lo = Math.min(...ys), hi = Math.max(...ys);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2, g = ys.reduce((s, y) => s + gradOf("huber", mid - y), 0);
    if (g > 0) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}
export const labelsWith = (bad: number) => [...GOOD_LABELS, bad];
/** −log of a Gaussian (σ = 1 min) and a Laplace (b = 1 min) density, at a residual r. */
export const gaussNll = (r: number, s = 1) => (r * r) / (2 * s * s) + 0.5 * Math.log(2 * Math.PI * s * s);
export const laplaceNll = (r: number, b = 1) => Math.abs(r) / b + Math.log(2 * b);

/* ---- 05 · dense detection: RetinaNet's anchors on the photo scaled to 800 px ---- */

export const RN_K = 800 / IMG;                  // 256 → 800 px
/** The things on the table a detector should find. */
export const OBJECTS: Box[] = [GT_BOWL, GT_PLATE, GT_RICE, GT_SPOON];
export type Anchor = { lv: number; b: Box; iou: number; gt: number };   // b in photo pixels; gt: index into OBJECTS, −1 none
/** RetinaNet's rule (Lin et al. 2017, Section 4): levels P3..P7 (stride 2^l), base area (4·stride)², three sizes
 *  2^0, 2^(1/3), 2^(2/3), three aspect ratios 1:2, 1:1, 2:1, nine anchors per position. Positions at cell centres. */
export const ANCHORS: Anchor[] = (() => {
  const S = 800, gts = OBJECTS.map((g) => g.map((v) => v * RN_K) as Box), out: Anchor[] = [];
  for (let lv = 3; lv <= 7; lv++) {
    const st = 2 ** lv, base = 4 * st, n = Math.ceil(S / st);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const cx = (c + 0.5) * st, cy = (r + 0.5) * st;
      for (const sc of [1, 2 ** (1 / 3), 2 ** (2 / 3)]) for (const ar of [0.5, 1, 2]) {
        const a = base * sc, w = a / Math.sqrt(ar), h = a * Math.sqrt(ar);
        const b: Box = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
        const ious = gts.map((g) => iou(b, g));
        let best = 0;
        ious.forEach((v, i) => { if (v > ious[best]) best = i; });
        out.push({ lv, b: b.map((v) => v / RN_K) as Box, iou: ious[best], gt: ious[best] > 0 ? best : -1 });
      }
    }
  }
  return out;
})();
export const POS_IOU = 0.5, NEG_IOU = 0.4;
export const isPos = (a: Anchor) => a.iou >= POS_IOU;
export const isIgnored = (a: Anchor) => a.iou >= NEG_IOU && a.iou < POS_IOU;
export const ANCHOR_COUNT = ANCHORS.length;
export const POS = ANCHORS.filter(isPos);
export const POS_BY_OBJ = OBJECTS.map((_, i) => POS.filter((a) => a.gt === i).length);
export const IGNORED = ANCHORS.filter(isIgnored).length;
export const NEG = ANCHOR_COUNT - POS.length - IGNORED;
export const NEG_ZERO = ANCHORS.filter((a) => a.iou === 0).length;

/** The model's probability "물체" for an anchor at two moments.
 *  init: every anchor at π = 0.01, the paper's prior initialization of the last bias.
 *  mid: hand-set rule for a moment during training, higher where the anchor overlaps an answer more: 0.01 + 0.6 × IoU. */
export type Moment = "init" | "mid";
export const PI0 = 0.01;
export const pObj = (a: Anchor, m: Moment) => (m === "init" ? PI0 : 0.01 + 0.6 * a.iou);
export const pT = (a: Anchor, m: Moment) => (isPos(a) ? pObj(a, m) : 1 - pObj(a, m));

/** Loss rows. Plain CE; α-balanced CE with the best α of Table 1(a); focal with the (γ, α) pairs of Table 1(b).
 *  ap: COCO AP the paper reports for that row (ResNet-50-FPN, 600 px, trainval35k → minival). CE is reported as α = 0.5,
 *  which is plain CE times 0.5: the same shares. */
export type LossRow = { key: string; gamma: number; alpha: number | null; ap: number };
export const LOSS_ROWS: LossRow[] = [
  { key: "ce", gamma: 0, alpha: null, ap: 30.2 },
  { key: "a75", gamma: 0, alpha: 0.75, ap: 31.1 },
  { key: "g1", gamma: 1, alpha: 0.25, ap: 33.7 },
  { key: "g2", gamma: 2, alpha: 0.25, ap: 34.0 },
  { key: "g5", gamma: 5, alpha: 0.25, ap: 32.2 },
];
/** Loss of one anchor: −α_t (1 − p_t)^γ log p_t, with α_t = α for positives and 1 − α for negatives (1 for plain CE). */
export function anchorLoss(pt: number, pos: boolean, row: LossRow): number {
  const at = row.alpha === null ? 1 : pos ? row.alpha : 1 - row.alpha;
  return -at * (1 - pt) ** row.gamma * Math.log(pt);
}
export const EASY_PT = 0.9;
export type Shares = { n: [number, number, number]; sum: [number, number, number]; total: number; share: [number, number, number] };
/** Totals over all anchors in three groups: positives, hard negatives (p_t < 0.9), easy negatives (p_t ≥ 0.9). Ignored anchors add nothing. */
export function shares(row: LossRow, m: Moment): Shares {
  const n: [number, number, number] = [0, 0, 0], sum: [number, number, number] = [0, 0, 0];
  for (const a of ANCHORS) {
    if (isIgnored(a)) continue;
    const pos = isPos(a), pt = pT(a, m), g = pos ? 0 : pt < EASY_PT ? 1 : 2;
    n[g]++; sum[g] += anchorLoss(pt, pos, row);
  }
  const total = sum[0] + sum[1] + sum[2];
  return { n, sum, total, share: sum.map((v) => v / total) as [number, number, number] };
}
/** With the usual 0.5 start instead of π: every anchor costs ln 2, so the negatives' share is their head count. */
export const HALF_START_NEG_SHARE = NEG / (NEG + POS.length);

/* ---- 06 · label smoothing: what the target does to the score gap ---- */

export const SMOOTH_EPS = [0, 0.1, 0.2];
export const SMOOTH_K = 3;
export const SMOOTH_LR = 0.5;
export const SMOOTH_STEPS = 300;
export const smoothTarget = (eps: number, K = SMOOTH_K) => Array.from({ length: K }, (_, i) => (i === 0 ? 1 - eps + eps / K : eps / K));
/** The score gap at which p equals the smoothed target (and the gradient p − q is zero). Infinite for ε = 0. */
export const gapStar = (eps: number, K = SMOOTH_K) => Math.log((1 - eps + eps / K) / (eps / K));
export type SmoothSnap = { z: number[]; p: number[]; gap: number; g0: number; loss: number };
/** Gradient descent on the three scores themselves (a simplification: a real head moves weights that make the scores). */
export function smoothRun(eps: number, steps = SMOOTH_STEPS, lr = SMOOTH_LR): SmoothSnap[] {
  const q = smoothTarget(eps), out: SmoothSnap[] = [];
  let z = [0, 0, 0];
  for (let t = 0; t <= steps; t++) {
    const p = softmax(z), g = p.map((v, i) => v - q[i]);
    out.push({ z: [...z], p, gap: z[0] - z[1], g0: g[0], loss: -q.reduce((s, qi, i) => s + qi * Math.log(p[i]), 0) });
    z = z.map((v, i) => v - lr * g[i]);
  }
  return out;
}

/* ---- 07 · learning by comparison: one triplet of two-number embeddings ---- */

export type V2 = [number, number];
/** a: the 뚝배기 photographed by day, p: the same 뚝배기 at night, n: the 깍두기 접시. Hand-set. */
export const EMB: { a: V2; p: V2; n: V2 } = { a: [-0.3, 0.2], p: [0, 0.1], n: [0.1, 0.4] };
export const MARGIN = 0.2;                       // FaceNet's α
export type TripletState = "base" | "shift" | "double" | "far" | "point";
export const SHIFT: V2 = [0.4, -0.3];
export const FAR_N: V2 = [0.5, 0.6];
export function tripletPoints(s: TripletState): { a: V2; p: V2; n: V2 } {
  const { a, p, n } = EMB;
  if (s === "shift") return { a: [a[0] + SHIFT[0], a[1] + SHIFT[1]], p: [p[0] + SHIFT[0], p[1] + SHIFT[1]], n: [n[0] + SHIFT[0], n[1] + SHIFT[1]] };
  if (s === "double") return { a: [2 * a[0], 2 * a[1]], p: [2 * p[0], 2 * p[1]], n: [2 * n[0], 2 * n[1]] };
  if (s === "far") return { a, p, n: FAR_N };
  if (s === "point") return { a: [0, 0.2], p: [0, 0.2], n: [0, 0.2] };
  return { a, p, n };
}
const d2 = (u: V2, v: V2) => (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2;
/** FaceNet's triplet loss [‖a − p‖² − ‖a − n‖² + α]₊ and its gradients; also the pull-only loss ‖a − p‖². */
export function triplet(s: TripletState) {
  const { a, p, n } = tripletPoints(s), dap = d2(a, p), dan = d2(a, n), raw = dap - dan + MARGIN, on = raw > 0;
  const k = on ? 2 : 0;
  return {
    a, p, n, dap, dan, raw, loss: Math.max(0, raw), pull: dap,
    ga: [k * (n[0] - p[0]), k * (n[1] - p[1])] as V2,
    gp: [k * (p[0] - a[0]), k * (p[1] - a[1])] as V2,
    gn: [k * (a[0] - n[0]), k * (a[1] - n[1])] as V2,
  };
}

/* ---- 08 · several losses in one sum: units, weights, and why IoU does not care about size ---- */

export const LAMBDA_L1 = 5, LAMBDA_IOU = 2;      // DETR, appendix A.4
/** Menu losses of the two objects: the 뚝배기 from Z0, the 깍두기 접시 from the batch of 02 (p = 0.9). */
export const NAME_LOSS = { bowl: nll(softmax(Z0)[0]), plate: nll(0.9) };
export const SHIFTS = { near: 0.1, apart: 1.2 };  // the predicted box is the answer moved sideways by this share of its width (뚝배기 right, 접시 left)
const cxcywh = (b: Box) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[2] - b[0], b[3] - b[1]];
export const shifted = (b: Box, f: number): Box => { const dx = f * (b[2] - b[0]); return [b[0] + dx, b[1], b[2] + dx, b[3]]; };
export function giou(a: Box, b: Box): number {
  const c = area([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  const i = area([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]);
  const u = area(a) + area(b) - i;
  return i / u - (c - u) / c;
}
/** The three box terms for any predicted box against an answer, on a photo of side S (L1 on cx, cy, w, h divided by S). */
export function boxTerms(gt: Box, pred: Box, S = IMG) {
  const a = cxcywh(gt), b = cxcywh(pred), l1px = a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);
  return { l1px, l1n: l1px / S, iou: iou(gt, pred), giou: giou(gt, pred) };
}
/** The smallest box around both, for drawing GIoU's empty share. */
export const hull = (a: Box, b: Box): Box => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
export type BoxStats = { gt: Box; pred: Box; l1px: number; l1n: number; iou: number; giou: number; name: number; total: number; totalPx: number };
/** One object's terms at a photo scale k (1 = 256 px, 2 = 512 px). L1 on (cx, cy, w, h); normalized by the photo size as in DETR. */
export function boxStats(obj: "bowl" | "plate", f: number, k = 1): BoxStats {
  const g0 = obj === "bowl" ? GT_BOWL : GT_PLATE, gt = g0.map((v) => v * k) as Box, pred = shifted(gt, obj === "bowl" ? f : -f);
  const a = cxcywh(gt), b = cxcywh(pred), l1px = a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0), l1n = l1px / (IMG * k);
  const io = iou(gt, pred), gi = giou(gt, pred), name = NAME_LOSS[obj];
  return { gt, pred, l1px, l1n, iou: io, giou: gi, name, total: name + LAMBDA_L1 * l1n + LAMBDA_IOU * (1 - gi), totalPx: name + LAMBDA_L1 * l1px + LAMBDA_IOU * (1 - gi) };
}

/* ---- essay figures: the extra arithmetic they draw ---- */

/** 01 · the box whose width and height miss the answer by (ew, eh), same centre as the answer. */
export const errBox = (ew: number, eh: number): Box => {
  const cx = (GT_BOWL[0] + GT_BOWL[2]) / 2, cy = (GT_BOWL[1] + GT_BOWL[3]) / 2, w = BOWL_W + ew, h = BOWL_H + eh;
  return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
};
/** 01 · the 뚝배기 box with only the width changed, centred on the answer. */
export const widthBox = (width: number): Box => {
  const cx = (GT_BOWL[0] + GT_BOWL[2]) / 2;
  return [cx - width / 2, GT_BOWL[1], cx + width / 2, GT_BOWL[3]];
};
export const widthLoss = (w: number, h: number) => (w * h - BOWL_W) ** 2;
export const widthGrad = (w: number, h: number) => 2 * (w * h - BOWL_W) * h;

/** 05 · focal loss of one anchor without α: −(1 − p_t)^γ log p_t. γ = 0 is cross-entropy. */
export const focal = (pt: number, gamma: number) => -((1 - pt) ** gamma) * Math.log(pt);

/** 05 · where the summed loss sits on the photo: each anchor's loss spread evenly over the cells its box covers,
 *  per group (positive, hard negative, easy negative), on an n × n grid over the 256-pixel photo. Ignored anchors add nothing. */
export const HEAT_N = 40;
export function anchorHeat(row: LossRow, m: Moment, n = HEAT_N) {
  const grid = [new Float64Array(n * n), new Float64Array(n * n), new Float64Array(n * n)];
  const cell = (v: number) => Math.min(n - 1, Math.max(0, Math.floor((v / IMG) * n)));
  for (const a of ANCHORS) {
    if (isIgnored(a)) continue;
    const pos = isPos(a), pt = pT(a, m), g = pos ? 0 : pt < EASY_PT ? 1 : 2, G = grid[g];
    const c0 = cell(a.b[0]), c1 = Math.max(c0, cell(a.b[2] - 1e-6)), r0 = cell(a.b[1]), r1 = Math.max(r0, cell(a.b[3] - 1e-6));
    const each = anchorLoss(pt, pos, row) / ((c1 - c0 + 1) * (r1 - r0 + 1));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) G[r * n + c] += each;
  }
  return grid;
}

/** 07 · the triplet loss for any three points, and the pull-only loss ‖a − p‖². */
export function tripletOf(a: V2, p: V2, n: V2) {
  const dap = d2(a, p), dan = d2(a, n), raw = dap - dan + MARGIN, k = raw > 0 ? 2 : 0;
  return {
    dap, dan, loss: Math.max(0, raw), pull: dap,
    ga: [k * (n[0] - p[0]), k * (n[1] - p[1])] as V2,
    gp: [k * (p[0] - a[0]), k * (p[1] - a[1])] as V2,
    gn: [k * (a[0] - n[0]), k * (a[1] - n[1])] as V2,
  };
}
