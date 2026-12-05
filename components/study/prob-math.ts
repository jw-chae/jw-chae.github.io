/** Arithmetic behind the probability chapter. One day at the 국밥집: 100 bowls went out, 10 spicy (8 with red soup) and
 *  90 mild (18 with red soup, where the customer stirred in 다대기). The chapter follows them from a share of bowls to softmax,
 *  conditioning, Bayes, the mean and spread of the waiting time, the Gaussian of a ladle's weight, likelihood and cross-entropy.
 *  Import-free so node can run it. Every number the prose, questions and canvas labels quote comes from here.
 *  Hand-set for the explanation: the redness of each bowl, the waiting times, the 40 ladle weights, the model's logits,
 *  the evidence weights, the inspection rates. The counts 10 / 8 / 18 are the chapter's scene. */

/* ------------------------------------------------------------------ */
/* the hundred bowls                                                    */
/* ------------------------------------------------------------------ */

/** A small seeded generator, so every visit and every screenshot shows the same draws. */
export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r2 = (v: number) => Math.round(v * 100) / 100;

/** How red each soup looks, 0 milky white to 1 deep red (hand-set). Spicy bowls are mostly red, two of them came out pale
 *  because the customer asked for 다대기 on the side; 18 mild bowls turned red because the customer stirred 다대기 in. */
const SPICY_RED = Array.from({ length: 8 }, (_, j) => r2(0.6 + 0.35 * (j / 7) ** 0.8)).reverse();
const SPICY_PALE = [0.44, 0.38];
const MILD_RED = Array.from({ length: 18 }, (_, j) => r2(0.5 + 0.28 * (j / 17) ** 1.8)).reverse();
const MILD_PALE = Array.from({ length: 72 }, (_, j) => r2(0.06 + 0.42 * (j / 71) ** 1.6)).reverse();
const REDNESS = [...SPICY_RED, ...SPICY_PALE, ...MILD_RED, ...MILD_PALE];

/** Waiting time in whole minutes, as counts per minute (hand-set, mean exactly 5): a long tail of rush-hour orders. */
export const WAIT_COUNTS: [number, number][] = [[1, 5], [2, 11], [3, 17], [4, 19], [5, 14], [6, 10], [7, 7], [8, 5], [9, 5], [10, 3], [12, 2], [14, 2]];
const WAITS_SORTED = WAIT_COUNTS.flatMap(([m, n]) => Array(n).fill(m) as number[]);

function shuffled(n: number, seed: number) {
  const r = mulberry(seed), a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const WAIT_OF = shuffled(100, 41);      // which waiting time each bowl got
const SLOT_OF = shuffled(100, 5);       // where each bowl sits on the 10 × 10 table, in the order it left the kitchen

export type Bowl = { i: number; spicy: boolean; red: number; wait: number; slot: number };
export const N_BOWLS = 100;
export const BOWLS: Bowl[] = REDNESS.map((red, i) => ({ i, spicy: i < 10, red, wait: WAITS_SORTED[WAIT_OF[i]], slot: SLOT_OF[i] }));
/** Table position (row, column) of each slot. */
export const SIDE = 10;
export const slotRC = (slot: number) => [Math.floor(slot / SIDE), slot % SIDE] as const;

/** "Red soup" means redness at or above this. Hand-set; section 03 lets the reader move it. */
export const RED_TH = 0.5;
export const isRed = (b: Bowl, th = RED_TH) => b.red >= th - 1e-9;

/** The four things a drawn bowl can be: spicy-red, spicy-pale, mild-red, mild-pale. */
export const KINDS = [0, 1, 2, 3] as const;
export const kindOf = (b: Bowl, th = RED_TH) => (b.spicy ? 0 : 2) + (isRed(b, th) ? 0 : 1);
export const kindCounts = (bowls: Bowl[] = BOWLS, th = RED_TH) => {
  const c = [0, 0, 0, 0];
  bowls.forEach((b) => c[kindOf(b, th)]++);
  return c;
};
export const KIND_COUNT = kindCounts();

/** The bowl in front of us: a red one. Its menu stays hidden until section 08 (it is mild). */
export const OURS = BOWLS.find((b) => !b.spicy && isRed(b) && b.red < 0.6)!.i;

/* ------------------------------------------------------------------ */
/* 01 · a distribution: shares of the bowls                             */
/* ------------------------------------------------------------------ */

export const SPICY_BOWLS = BOWLS.filter((b) => b.spicy);
export const shares = (bowls: Bowl[]) => kindCounts(bowls).map((v) => v / bowls.length);
export const SHARE_ALL = shares(BOWLS);
export const SHARE_SPICY = shares(SPICY_BOWLS);

export const DRAW_MAX = 1000;
/** Draws with replacement: each draw picks one of the bowls, every bowl equally likely. Indices into the given list. */
function drawSeq(n: number, size: number, seed: number) {
  const r = mulberry(seed);
  return Array.from({ length: size }, () => Math.floor(r() * n));
}
export const DRAWS_ALL = drawSeq(N_BOWLS, DRAW_MAX, 35);
/** How often each kind came up in the first k draws. */
export function tally(k: number): number[] {
  const out = [0, 0, 0, 0];
  for (let i = 0; i < k; i++) out[kindOf(BOWLS[DRAWS_ALL[i]])]++;
  return out;
}

/* ------------------------------------------------------------------ */
/* 02 · softmax: two scores become two shares                            */
/* ------------------------------------------------------------------ */

/** The toy model knows one thing about a bowl: its soup is red. Its last layer gives these two scores, [spicy, mild]. Hand-set. */
export const Z_RED = [2, 1];

export function softmax(z: number[]): number[] {
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}
export const expOf = (z: number[]) => z.map((v) => Math.exp(v));
export const Q_HAND = softmax(Z_RED);
/** The spicy share as its logit runs from 0 to 5 while the mild logit stays at 1: the S-curve table. */
export const S_TABLE = [0, 1, 2, 3, 4, 5].map((z) => ({ z, q: softmax([z, Z_RED[1]])[0] }));
/** Ratio of two shares: exp of the score difference, the denominator cancels. */
export const shareRatio = (z: number[], i: number, j: number) => Math.exp(z[i] - z[j]);

/** Evidence adds in logits. Two pans, spicy against mild; each clue puts its weight on one pan: red soup +1, chili oil +2,
 *  청양고추 +1.5, the customer gulping water +3, a "덜 맵게" note −0.5, a child's bowl −4. Hand-set weights. */
export const EVID_W = [1, 2, 1.5, 3, -0.5, -4];
/** Clues switched on at the start: red soup, chili oil and the note, logit difference 2.5. */
export const EVID_ON0 = [true, true, false, false, true, false];
/** Two-class softmax with the other logit at 0, the same as the logistic sigmoid. */
export const sig = (z: number) => 1 / (1 + Math.exp(-z));
/** Logit differences marked on the curve, with the shares they become. */
export const LOGIT_MARKS = [-2, 0, 1, 2, 3];
/** log(p / (1 − p)): the logit difference a share comes from. */
export const logOdds = (p: number) => Math.log(p / (1 - p));

/** Temperature: the two logits divided by T. */
export const atTemp = (T: number, z: number[] = Z_RED) => softmax(z.map((v) => v / T));
/** Inverse-CDF draw: which class a uniform u lands on under the shares q. */
export function pickBy(q: number[], u: number) {
  let s = 0;
  for (let i = 0; i < q.length; i++) { s += q[i]; if (u < s) return i; }
  return q.length - 1;
}

/* ------------------------------------------------------------------ */
/* 03 · joint and conditional: the same eight bowls, three denominators */
/* ------------------------------------------------------------------ */

export type Cond = { both: number; nSpicy: number; nRed: number; pJoint: number; pRedGivenSpicy: number; pSpicyGivenRed: number; pRed: number; pSpicy: number; mildRed: number };
/** P(red ∩ spicy), P(red | spicy), P(spicy | red) as counts and shares. */
export function cond(th = RED_TH): Cond {
  const both = BOWLS.filter((b) => b.spicy && isRed(b, th)).length, nRed = BOWLS.filter((b) => isRed(b, th)).length, nSpicy = SPICY_BOWLS.length;
  return {
    both, nSpicy, nRed, mildRed: nRed - both,
    pJoint: both / N_BOWLS, pRedGivenSpicy: both / nSpicy, pSpicyGivenRed: nRed ? both / nRed : 0,
    pRed: nRed / N_BOWLS, pSpicy: nSpicy / N_BOWLS,
  };
}
/** [spicy, mild] among the red bowls at a threshold. */
export function givenRed(th = RED_TH) {
  const c = cond(th);
  return { counts: [c.both, c.mildRed], n: c.nRed, shares: c.nRed ? [c.both / c.nRed, c.mildRed / c.nRed] : [0, 0] };
}
/** What P(red ∩ spicy) would be if redness had nothing to do with the menu: P(red) · P(spicy). */
export const INDEP = (() => { const c = cond(); return { joint: c.pRed * c.pSpicy, redSpicy: c.pRed * c.nSpicy }; })();
/** Thresholds the slider offers. */
export const TH_STEPS = [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9];
/** The loose threshold of section 04: the highest one at which every spicy bowl counts as red. */
export const TH_LOOSE = Math.max(...TH_STEPS.filter((t) => cond(t).pRedGivenSpicy === 1));

/* ------------------------------------------------------------------ */
/* 04 · Bayes: flip the condition with the base rate                     */
/* ------------------------------------------------------------------ */

/** A two-branch tree: of `total` items, `nA` are A; of those a share `hitA` raise the signal; of the rest a share `hitB` raise it too. */
export type Tree = { total: number; nA: number; nB: number; hitA: number; hitB: number; aSig: number; bSig: number; sig: number; pSigGivenA: number; pAGivenSig: number };
export function tree(total: number, nA: number, hitA: number, hitB: number): Tree {
  const nB = total - nA, aSig = nA * hitA, bSig = nB * hitB, sig = aSig + bSig;
  return { total, nA, nB, hitA, hitB, aSig, bSig, sig, pSigGivenA: hitA, pAGivenSig: sig ? aSig / sig : 0 };
}
/** The bowls as a square: A is "spicy", the signal is "red". */
export function bowlSquare(th = RED_TH) {
  const c = cond(th), nB = N_BOWLS - c.nSpicy;
  return { prior: c.nSpicy / N_BOWLS, likA: c.both / c.nSpicy, likB: c.mildRed / nB, aSig: c.both, bSig: c.mildRed, nA: c.nSpicy, nB };
}
/** The crack checker: per 10,000 뚝배기. Crack rate, share of cracked bowls it flags, share of sound bowls it flags. Hand-set rates. */
export const FACTORY_N = 10000;
export const RATE_STEPS = [0.001, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5];
export const RECALL_STEPS = [0.5, 0.8, 0.9, 0.95, 0.99];
export const FACTORY_DEFAULT = { rate: 0.01, recall: 0.95, fa: 0.05 };
export const factory = (rate: number, recall: number, fa: number) => tree(FACTORY_N, FACTORY_N * rate, recall, fa);
/** Bayes' rule written out: P(A | S) = P(S | A) P(A) / P(S). */
export const bayes = (pSgA: number, pA: number, pS: number) => (pSgA * pA) / pS;

/* ------------------------------------------------------------------ */
/* 05 · expectation and variance of the waiting time                    */
/* ------------------------------------------------------------------ */

export const WAITS = BOWLS.map((b) => b.wait);
export const meanOf = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
export const varOf = (v: number[]) => { const m = meanOf(v); return v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length; };
export const MEAN_W = meanOf(WAITS);
export const VAR_W = varOf(WAITS);
export const SD_W = Math.sqrt(VAR_W);
export const MEDIAN_W = [...WAITS].sort((a, b) => a - b)[N_BOWLS / 2 - 1];
/** E[x²] − E[x]². */
export const VAR_BY_SQUARES = meanOf(WAITS.map((v) => v * v)) - MEAN_W ** 2;
/** Customers who waited exactly the mean, and the share of waits at or below it. */
export const AT_MEAN = WAITS.filter((x) => x === MEAN_W).length;
export const AT_OR_BELOW_MEAN = WAITS.filter((x) => x <= MEAN_W).length;

export const REPS = 200;
/** REPS repetitions of: draw n bowls with replacement and average their waiting times. Seeded per n. */
export function sampleMeans(n: number, reps = REPS): { picks: number[][]; means: number[] } {
  const r = mulberry(100 + n);
  const picks = Array.from({ length: reps }, () => Array.from({ length: n }, () => Math.floor(r() * N_BOWLS)));
  return { picks, means: picks.map((idx) => meanOf(idx.map((i) => WAITS[i]))) };
}
export const ESS_N = [4, 16, 64];
export const SAMPLES_E: Record<number, { picks: number[][]; means: number[] }> = Object.fromEntries(ESS_N.map((n) => [n, sampleMeans(n)]));
/** Spread of the sample mean in theory, σ/√n, and as measured over the first k repetitions. */
export const sdTheory = (n: number) => SD_W / Math.sqrt(n);
export const sdMeasuredE = (n: number, k = REPS) => Math.sqrt(varOf(SAMPLES_E[n].means.slice(0, k)));
/** Without putting bowls back the spread shrinks by √((N − n)/(N − 1)). */
export const noReplaceFactor = (n: number) => Math.sqrt((N_BOWLS - n) / (N_BOWLS - 1));
/** The seesaw: average signed distance of the 100 waits from a pivot f. Zero only at the mean. */
export const pull = (f: number, xs: number[] = WAITS) => meanOf(xs.map((x) => x - f));

/* ------------------------------------------------------------------ */
/* 06 · the Gaussian on forty ladles                                    */
/* ------------------------------------------------------------------ */

/** Forty ladles of soup on the kitchen scale, grams, as counts per gram (hand-set: mean exactly 100, σ exactly 2).
 *  The ladle cannot hold much more than 103 g, so the right side stops; spills make a long tail to the left. */
export const LADLE_COUNTS: [number, number][] = [[94, 1], [95, 1], [96, 1], [97, 1], [98, 3], [99, 6], [100, 8], [101, 10], [102, 7], [103, 2]];
export const LADLES = LADLE_COUNTS.flatMap(([g, n]) => Array(n).fill(g) as number[]);
export const MU_L = meanOf(LADLES);
export const SD_L = Math.sqrt(varOf(LADLES));
export const gaussPdf = (x: number, mu: number, sd: number) => Math.exp(-((x - mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
export const zOf = (x: number, mu = MU_L, sd = SD_L) => (x - mu) / sd;
/** Height relative to the peak: exp(−z²/2). */
export const relHeight = (z: number) => Math.exp(-(z * z) / 2);
/** The ladle we follow: tonight one came out at 90 g. A small ladle got mixed in? */
export const ODD = 90;
export const LIGHTEST = Math.min(...LADLES);
export const HEAVIEST = Math.max(...LADLES);
export type Look = "same" | "plate" | "gain";
export const erf = (x: number) => {
  // Abramowitz and Stegun 7.1.26, error below 1.5e-7
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
};
export const normCdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
/** Mass the bell puts above the heaviest ladle, where the scale never read a single one. */
export const MASS_ABOVE_MAX = 1 - normCdf(zOf(HEAVIEST));
/** What the bell promises at or below z = −3, and what the ladles do. */
export const TAIL3 = normCdf(-3);
export const LADLES_AT_OR_BELOW = (z: number) => LADLES.filter((x) => zOf(x) <= z + 1e-9).length;
/** The small ladle's own Gaussian, for the question "what if it came from the small ladle" (hand-set: 90 g, σ 2 g). */
export const SMALL = { mu: 90, sd: 2 };

/* ------------------------------------------------------------------ */
/* 07 · likelihood and maximum likelihood                               */
/* ------------------------------------------------------------------ */

/** Ten orders from one regular, in order: 1 is 곱빼기, 0 is 보통. Eight 곱빼기. */
export const ORDERS = [1, 1, 0, 1, 1, 1, 0, 1, 1, 1];
export const N_BIG = ORDERS.reduce((a, b) => a + b, 0);
export const bernLik = (p: number, xs = ORDERS) => xs.reduce((s, x) => s * (x ? p : 1 - p), 1);
export const bernLogLik = (p: number, xs = ORDERS) => xs.reduce((s, x) => s + Math.log(x ? p : 1 - p), 0);
export const P_HAT = N_BIG / ORDERS.length;
/** Area under the likelihood as a function of p (the data held fixed): the Beta function B(9, 3). Not 1. Trapezoid rule. */
export function likArea(steps = 20000) {
  let s = 0;
  for (let i = 0; i <= steps; i++) s += (i === 0 || i === steps ? 0.5 : 1) * bernLik(i / steps);
  return s / steps;
}
/** Likelihood at p̂ against p = 0.5: the same ten orders, two recipes. */
export const LIK_RATIO = bernLik(P_HAT) / bernLik(0.5);
/** How many orders at p = 0.5 until the plain product is exactly 0 in 64-bit floating point. */
export const UNDERFLOW64 = (() => { let n = 0, v = 1; while (v > 0) { v *= 0.5; n++; } return n; })();

/** Five ladles out of the forty, and σ held at 2 g. The fourth can be swapped for the 90 g one. */
export const FIVE = [101, 99, 100, 102, 98];
export const SWAP_AT = 3;
export const FIVE_SWAP = FIVE.map((v, i) => (i === SWAP_AT ? ODD : v));
export const SIG7 = 2;
export const sqSum = (xs: number[], mu: number) => xs.reduce((s, x) => s + (x - mu) ** 2, 0);
export const gaussLogLik = (xs: number[], mu: number, sd = SIG7) => xs.reduce((s, x) => s + Math.log(gaussPdf(x, mu, sd)), 0);
/** Maximum-likelihood σ when μ is set to the mean: the root mean squared gap (divide by n), and the n − 1 version. */
export const sdML = (xs: number[]) => Math.sqrt(varOf(xs));
export const sdUnbiased = (xs: number[]) => Math.sqrt((varOf(xs) * xs.length) / (xs.length - 1));
/** Squared gaps: one ladle 12 g off weighs more than a hundred ladles 1 g off. */
export const SQ_ONE_FAR = (ODD - FIVE[SWAP_AT]) ** 2;
export const SQ_HUNDRED_NEAR = 100 * 1 ** 2;

/* ------------------------------------------------------------------ */
/* 08 · surprise, entropy, cross-entropy, KL                            */
/* ------------------------------------------------------------------ */

/** The counted shares [spicy, mild] among the red bowls. */
export const P_RED = givenRed().shares;
export const surprise = (q: number) => -Math.log(q);
export const entropy = (p: number[]) => -p.reduce((s, v) => s + (v > 0 ? v * Math.log(v) : 0), 0);
export const crossEntropy = (p: number[], q: number[]) => -p.reduce((s, v, i) => s + (v > 0 ? v * Math.log(q[i]) : 0), 0);
export const kl = (p: number[], q: number[]) => p.reduce((s, v, i) => s + (v > 0 ? v * Math.log(v / q[i]) : 0), 0);
/** A model sure of spicy: logits 4 and −4. */
export const Z_SURE = [4, -4];
export const Q_SURE = softmax(Z_SURE);
export const Q_HALF = [0.5, 0.5];
/** Average surprise over the red bowls, bowl by bowl: the same number as the cross-entropy with the counted shares. */
export const avgSurpriseOverRed = (q: number[], th = RED_TH) => meanOf(BOWLS.filter((b) => isRed(b, th)).map((b) => surprise(q[b.spicy ? 0 : 1])));
/** If the model knew a little more: the red bowls split at redness 0.7 into deep red and red. Shares and entropy in each, and their weighted mean. */
export const SPLIT = 0.7;
export function splitEntropy() {
  const red = BOWLS.filter((b) => isRed(b));
  const hi = red.filter((b) => b.red >= SPLIT), lo = red.filter((b) => b.red < SPLIT);
  const sh = (bs: Bowl[]) => { const s = bs.filter((b) => b.spicy).length; return [s / bs.length, 1 - s / bs.length]; };
  const hHi = entropy(sh(hi)), hLo = entropy(sh(lo));
  return { nHi: hi.length, nLo: lo.length, spicyHi: hi.filter((b) => b.spicy).length, spicyLo: lo.filter((b) => b.spicy).length, hHi, hLo, h: (hi.length * hHi + lo.length * hLo) / red.length };
}
export const LOG2E = Math.LOG2E;

/** Change one share to v and rescale the others so they still add to 1 (they keep their ratios). */
export function setShare(q: number[], i: number, v: number) {
  const rest = 1 - q[i], nv = Math.max(0.001, Math.min(0.999, v));
  return q.map((x, j) => (j === i ? nv : rest > 1e-9 ? (x / rest) * (1 - nv) : (1 - nv) / (q.length - 1)));
}

/** Histogram counts of values between lo and hi in bins of width step. */
export function histo(xs: number[], lo: number, hi: number, step: number) {
  const n = Math.round((hi - lo) / step), c = Array(n).fill(0);
  xs.forEach((x) => { const i = Math.floor((x - lo) / step + 1e-9); if (i >= 0 && i < n) c[i]++; });
  return c as number[];
}
