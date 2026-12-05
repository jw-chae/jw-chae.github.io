/** The 8×8 crop of the 국밥 photo and the one-channel miniature U behind U-Net 01–04. Every number in those sections is computed here. No imports, so node can run it. */

export type Map2 = { n: number; d: number[] };
export type RC = [number, number];

export const WN = 8;

/**
 * Where the crop comes from. public/study/gukbap-table.webp (256×256) cut into 64×64 cells of 4×4 px (the grid of meal-parts.json
 * parts64); the crop is cell rows 24–31, cell columns 17–24, i.e. x 68–100, y 96–128 of the photo: the soup with the scallion pieces
 * floating on it, left of the bowl's centre.
 */
export const CROP = { grid: 64, row: 24, col: 17, x: 68, y: 96, size: 32, src: 256 };

/**
 * How green each 4×4 px cell is, for cell rows 24–31 and columns 16–25 (one spare column on each side, for the shifted crops in the
 * reader questions). Greenness = (G − (R + B) / 2) on the 0–255 scale, divided by 64 and clipped to 0–1, from the mean colour of the
 * cell (the same cell means that make meal-grids.json rgb32 when four are averaged). Plain soup is about 0, a dark green scallion about 0.8.
 */
const GREEN_BLOCK: number[][] = [
  [0.30, 0.14, 0.00, 0.02, 0.16, 0.14, 0.34, 0.50, 0.25, 0.00],
  [0.40, 0.08, 0.04, 0.06, 0.24, 0.41, 0.46, 0.16, 0.01, 0.01],
  [0.06, 0.03, 0.01, 0.05, 0.10, 0.19, 0.74, 0.51, 0.42, 0.03],
  [0.00, 0.01, 0.19, 0.34, 0.36, 0.19, 0.82, 0.54, 0.66, 0.27],
  [0.00, 0.10, 0.42, 0.79, 0.37, 0.64, 0.59, 0.72, 0.43, 0.37],
  [0.00, 0.31, 0.69, 0.60, 0.62, 0.60, 0.70, 0.51, 0.49, 0.22],
  [0.00, 0.00, 0.02, 0.14, 0.34, 0.48, 0.76, 0.30, 0.71, 0.42],
  [0.00, 0.00, 0.00, 0.00, 0.00, 0.46, 0.39, 0.40, 0.68, 0.38],
];
/** The answer: 1 where meal-parts.json parts64 labels the cell 파 (scallion), the same rows and columns. */
const TRUTH_ROWS = ["0000000100", "1000000000", "0000001000", "0000001010", "0001011100", "0010011100", "0000001010", "0000000010"];
/**
 * Share of each cell's 16 pixels that scripts/prep_meal_parts.py labels 파 (green hue inside the soup). The parts64 label is the
 * majority, so a cell is 파 when this is over one half (the one tie, 0.5 in the spare left column, went to 파).
 */
const COVER_BLOCK: number[][] = [
  [0.44, 0.19, 0, 0, 0, 0, 0.19, 0.63, 0.25, 0],
  [0.5, 0, 0, 0, 0, 0, 0.13, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0.94, 0.25, 0.13, 0],
  [0, 0, 0.06, 0.06, 0, 0, 0.88, 0.44, 0.69, 0],
  [0, 0.13, 0.31, 0.69, 0.19, 0.56, 0.56, 0.63, 0.38, 0],
  [0, 0.31, 0.81, 0.5, 0.44, 0.56, 0.81, 0.56, 0.44, 0],
  [0, 0, 0, 0.06, 0.31, 0.38, 0.75, 0.06, 1, 0.44],
  [0, 0, 0, 0, 0, 0.44, 0.38, 0.31, 0.75, 0.31],
];

const make = (n: number, f: (r: number, c: number) => number): Map2 => {
  const d = new Array<number>(n * n);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) d[r * n + c] = f(r, c);
  return { n, d };
};

/** The 8×8 crop starting `shift` columns right of the one in the text (shift −1, 0 or +1). */
export const photoAt = (shift = 0): Map2 => make(WN, (r, c) => GREEN_BLOCK[r][c + 1 + shift]);
export const coverAt = (shift = 0): Map2 => make(WN, (r, c) => COVER_BLOCK[r][c + 1 + shift]);
export const truthAt = (shift = 0): Map2 => make(WN, (r, c) => Number(TRUTH_ROWS[r][c + 1 + shift]));

export const PHOTO8 = photoAt(0);
export const COVER8 = coverAt(0);
export const TRUTH8 = truthAt(0);

/** The three cells the text follows. ① a dark green scallion piece (파) in a quarter that is mostly soup, ② the soup cell diagonally
 *  below it in the same 2×2 block, tinted green by the scallion's edge (국물), ③ the pale part of a scallion ring in the quarter
 *  crowded with scallions (파). */
export const P1: RC = [4, 2], P2: RC = [5, 3], P3: RC = [5, 6];
export const TRACKED: RC[] = [P1, P2, P3];
export const at = (m: Map2, [r, c]: RC, scale = 1) => m.d[Math.floor(r / scale) * m.n + Math.floor(c / scale)];

/** 2×2 average pooling (the real U-Net uses convolutions followed by max pooling). */
export const pool = (m: Map2): Map2 => {
  const n = m.n / 2;
  return make(n, (r, c) => (m.d[2 * r * m.n + 2 * c] + m.d[2 * r * m.n + 2 * c + 1] + m.d[(2 * r + 1) * m.n + 2 * c] + m.d[(2 * r + 1) * m.n + 2 * c + 1]) / 4);
};
/** Grow by plain copying: every cell becomes a factor × factor block of itself. */
export const grow = (m: Map2, factor: number): Map2 => make(m.n * factor, (r, c) => m.d[Math.floor(r / factor) * m.n + Math.floor(c / factor)]);

export type Trace = { x: Map2; d1: Map2; d2: Map2; up: Map2 };
/** Down twice (8 → 4 → 2), then straight back up (2 → 8) with nothing added. */
export function trace(photo: Map2 = PHOTO8): Trace {
  const d1 = pool(photo), d2 = pool(d1);
  return { x: photo, d1, d2, up: grow(d2, 4) };
}

/** Round half up to `d` decimals, the way every number on the page is shown. */
export const round = (v: number, d = 2) => Math.round(v * 10 ** d + 1e-9) / 10 ** d;

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** What the last computation is given at each pixel: only the value from below, only the bridge value, or both. */
export type Source = "below" | "bridge" | "both";
export type Rule = { a: number; b: number; c: number };   // score = a · (from below) + b · (across the bridge) + c
/**
 * Hand-set weights, one rule per source. With one input the other weight is 0 because that number is not there.
 * The weights are positive because greener means more likely 파.
 * "below" says 파 when the quarter mean is over 0.5, "bridge" when the cell itself is over 0.63; each cut gives the fewest wrong cells
 * its number allows. "both" draws the line through the gaps the two numbers leave together.
 */
export const RULES: Record<Source, Rule> = {
  below: { a: 20, b: 0, c: -10 },
  bridge: { a: 0, b: 20, c: -12.6 },
  both: { a: 10, b: 20, c: -15.5 },
};

export type Verdict = { z: number[]; p: number[]; mask: Map2; wrong: number };
/** Score, 파 probability and thresholded answer at all 64 cells. */
export function decide(rule: Rule, photo: Map2 = PHOTO8, truth: Map2 = TRUTH8): Verdict {
  const t = trace(photo);
  const z = photo.d.map((s, i) => rule.a * t.up.d[i] + rule.b * s + rule.c), p = z.map(sigmoid);
  const mask = { n: WN, d: p.map((v) => (v > 0.5 ? 1 : 0)) };
  return { z, p, mask, wrong: mask.d.filter((v, i) => v !== truth.d[i]).length };
}

/** 01 · answering from one number alone: own greenness, or the mean of the cell's 4×4 quarter. 파 when greener than the cut. */
export const CUT = { own: 0.63, wide: 0.5 };
export function oneNumber(kind: "own" | "wide", photo: Map2 = PHOTO8, truth: Map2 = TRUTH8): { value: Map2; mask: Map2; wrong: number } {
  const value = kind === "own" ? photo : trace(photo).up;
  const mask = { n: WN, d: value.d.map((v) => (v > CUT[kind] ? 1 : 0)) };
  return { value, mask, wrong: mask.d.filter((v, i) => v !== truth.d[i]).length };
}
/** Fewest wrong cells any single cut on this number can reach (used to check that CUT is a best cut). */
export function bestCut(values: number[], truth: number[]): number {
  let best = values.length;
  for (const t of [...new Set(values)].map((v) => v - 1e-6).concat([2])) {
    best = Math.min(best, values.filter((v, i) => (v > t ? 1 : 0) !== truth[i]).length);
  }
  return best;
}

/* ---- 04 · the three weights learned from zero ---- */

export type Snap = { step: number; rule: Rule; p: number[]; loss: number; wrong: number };
/** Plain gradient descent on the mean per-pixel cross-entropy of this one picture. Returns the state at each requested step. */
export function train(steps: number[], lr = LR, photo: Map2 = PHOTO8, truth: Map2 = TRUTH8): Snap[] {
  const t = trace(photo), n = photo.d.length, want = new Set(steps), last = Math.max(...steps);
  let a = 0, b = 0, c = 0;
  const out: Snap[] = [];
  for (let k = 0; k <= last; k++) {
    let ga = 0, gb = 0, gc = 0, loss = 0, wrong = 0;
    const p = photo.d.map((s, i) => sigmoid(a * t.up.d[i] + b * s + c));
    p.forEach((pi, i) => {
      const y = truth.d[i], e = (pi - y) / n;               // error at this pixel's score
      ga += e * t.up.d[i]; gb += e * photo.d[i]; gc += e;   // the same three weights collect it from all 64 pixels
      loss += -Math.log(y ? pi : 1 - pi) / n;
      if ((pi > 0.5 ? 1 : 0) !== y) wrong++;
    });
    if (want.has(k)) out.push({ step: k, rule: { a, b, c }, p, loss, wrong });
    a -= lr * ga; b -= lr * gb; c -= lr * gc;
  }
  return out;
}
export const LR = 2;
export const TRAIN_LAST = 20000;
export const TRAIN_STEPS = [0, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];

/* ---- essay figures: the (quarter mean, own brightness) plane of 01, 03 and 04 ---- */

/** The number that comes back up at every pixel: the mean of its 4×4 quarter (pooled twice, copied back). */
export const UP8 = trace().up;

/** Where the line a·u + b·s + c = 0 crosses the vertical at u: the greenness above which the cell is called 파. */
export const cutAt = (r: Rule, u: number) => -(r.a * u + r.c) / r.b;

/**
 * The rule whose zero line passes through (u1, s1) and (u2, s2), with the length of (a, b) fixed to `norm` and the
 * 파 side on the same side as `ref` (so dragging the line never flips which side is 파).
 */
export function lineRule(u1: number, s1: number, u2: number, s2: number, ref: Rule = RULES.both): Rule {
  let a = s2 - s1, b = -(u2 - u1);
  const n = Math.hypot(a, b) || 1, norm = Math.hypot(ref.a, ref.b);
  a = (a / n) * norm; b = (b / n) * norm;
  if (a * ref.a + b * ref.b < 0) { a = -a; b = -b; }
  return { a, b, c: -(a * u1 + b * s1) };
}

/** Wrong cells of a rule on this picture. */
export const wrongOf = (r: Rule) => decide(r).wrong;

/** Steps for a smooth training scrub: 0, then roughly log-spaced up to TRAIN_LAST. */
export const DENSE_STEPS: number[] = (() => {
  const s = new Set<number>([0]);
  for (let x = 0; x <= Math.log10(TRAIN_LAST) + 1e-9; x += 0.025) s.add(Math.round(10 ** x));
  [29, 198, 1076, 14089, TRAIN_LAST].forEach((v) => s.add(v));   // 29: ① crosses 50%; 198 and 1076: ② crosses up, then back; 14089: ③ crosses
  return [...s].sort((p, q) => p - q);
})();

/** Per-pixel cross-entropy: −log of the probability given to the right answer. */
export const pixelLoss = (p: number, y: number) => -Math.log(y ? p : 1 - p);

/** First requested step at which pixel `i` is on the right side of 50%, and stays there for the rest of the run. */
export function settlesAt(snaps: Snap[], i: number, truth: Map2 = TRUTH8): number {
  let at = -1;
  snaps.forEach((s) => { const ok = (s.p[i] > 0.5 ? 1 : 0) === truth.d[i]; if (ok && at < 0) at = s.step; if (!ok) at = -1; });
  return at;
}
