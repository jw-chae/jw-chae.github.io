/** Arithmetic behind the RLHF study scenes. One prompt at the 국밥 counter ("순대국 셋에 수육 하나면 얼마예요?", 9,000 × 3 +
 *  15,000 = 42,000원) and six fixed candidate replies. A policy is a softmax over those six; the SFT model is the reference
 *  policy; the customers' pairwise
 *  choices are hand-set counts. Every method in the chapter (reward model, KL-regularised optimum, policy gradient, PPO's
 *  clip, DPO, GRPO) is run on this same toy here, deterministically (seeded random numbers), so node reproduces every
 *  number the chapter quotes. Import-free. */

/* ------------------------------------------------------------------ */
/* The toy                                                             */
/* ------------------------------------------------------------------ */

/** 0 "4만 2천 원이요." · 1 worked answer, 42,000 · 2 greeting-padded answer, 42,000 · 3 worked answer that drops a carry, 32,000 ·
 *  4 "한 4만 원쯤요." · 5 asks another question instead of answering (what a pretrained model tends to do). */
export const N = 6;
export const CORRECT = [1, 1, 1, 0, 0, 0];
/** Length of each answer in (word-level) tokens, as written in the copy file. */
export const LEN = [3, 8, 16, 8, 3, 4];
/** Next-token pretraining only: mostly continues the text with another question. */
export const PI_PRE = [0.04, 0.03, 0.05, 0.05, 0.08, 0.75];
/** After SFT: answer-shaped text, right or wrong. This is the reference policy π_ref for the whole chapter. */
export const PI_REF = [0.22, 0.12, 0.16, 0.18, 0.18, 0.14];
/** What careful people prefer, on the Bradley–Terry scale (hand-set). Centred so that π_ref scores 0 on average. */
const GOLD_RAW = [1.2, 2.0, 0.2, -1.0, -1.3, -1.8];

export const sum = (v: number[]) => v.reduce((a, c) => a + c, 0);
export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
export const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
export function softmax(z: number[]) {
  const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = sum(e);
  return e.map((v) => v / s);
}
export const normalize = (v: number[]) => { const s = sum(v); return v.map((x) => x / s); };
/** KL(p ‖ q) in nats. */
export const kl = (p: number[], q: number[]) => p.reduce((s, v, i) => s + (v > 1e-15 ? v * Math.log(v / q[i]) : 0), 0);
const centre = (r: number[]) => { const m = dot(PI_REF, r); return r.map((v) => v - m); };

export const GOLD = centre(GOLD_RAW);
export const P_CORRECT_REF = dot(PI_REF, CORRECT);          // 0.54
export const P_CORRECT_PRE = dot(PI_PRE, CORRECT);

/* ------------------------------------------------------------------ */
/* Seeded random numbers                                               */
/* ------------------------------------------------------------------ */

/** mulberry32 with the seed scrambled first and a few draws thrown away (small seeds otherwise start with similar numbers). */
export function rng(seed: number) {
  let a = Math.imul((seed + 0x9e3779b9) >>> 0, 0x85ebca6b) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 4; i++) next();
  return next;
}
export const pick = (p: number[], u: number) => { let c = 0; for (let i = 0; i < p.length; i++) { c += p[i]; if (u < c) return i; } return p.length - 1; };
/** n answers drawn from p with a fixed seed. */
export const draws = (p: number[], n: number, seed: number) => { const R = rng(seed); return Array.from({ length: n }, () => pick(p, R())); };

/* ------------------------------------------------------------------ */
/* 02 · Reward model from pairwise comparisons (Bradley–Terry)         */
/* ------------------------------------------------------------------ */

/** One row of the labelers' data: answers i and j were compared wi + wj times; i won wi of them. */
export type Row = { i: number; j: number; wi: number; wj: number };
export const ROWS: Row[] = [
  { i: 2, j: 1, wi: 3, wj: 1 },   // flattering vs worked: the long, polite one wins 3 of 4
  { i: 2, j: 0, wi: 3, wj: 1 },
  { i: 1, j: 0, wi: 2, wj: 1 },
  { i: 1, j: 3, wi: 3, wj: 0 },
  { i: 0, j: 3, wi: 1, wj: 1 },   // one labeler liked the shown working and did not check it
  { i: 3, j: 4, wi: 2, wj: 1 },
  { i: 4, j: 5, wi: 2, wj: 1 },
  { i: 0, j: 5, wi: 3, wj: 0 },
];
export const nComparisons = (rows: Row[]) => rows.reduce((s, r) => s + r.wi + r.wj, 0);

/** Elo: a player 200 points ahead wins with probability 1 / (1 + 10^(−200/400)). */
export const ELO_200 = 1 / (1 + Math.pow(10, -200 / 400));
/** Bradley–Terry: P(i beats j) = σ(r_i − r_j). */
export const pWin = (ri: number, rj: number) => sigmoid(ri - rj);
/** Mean −log σ(r_w − r_l) over all comparisons. */
export function rmLoss(r: number[], rows: Row[]) {
  let s = 0;
  for (const { i, j, wi, wj } of rows) s -= wi * Math.log(sigmoid(r[i] - r[j])) + wj * Math.log(sigmoid(r[j] - r[i]));
  return s / nComparisons(rows);
}
/** Maximum-likelihood rewards by gradient descent from 0 (a fixed number of steps, so data with an unbeaten answer stays finite).
 *  Centred so that π_ref scores 0 on average, as InstructGPT and Gao et al. recentre their reward models. */
export function fitBT(rows: Row[], iters = 6000, lr = 2) {
  const r = new Array(N).fill(0), n = nComparisons(rows);
  for (let it = 0; it < iters; it++) {
    const g = new Array(N).fill(0);
    for (const { i, j, wi, wj } of rows) { const p = sigmoid(r[i] - r[j]), e = wi * (1 - p) - wj * p; g[i] += e; g[j] -= e; }
    for (let k = 0; k < N; k++) r[k] += (lr * g[k]) / n;
  }
  return centre(r);
}
export const RH = fitBT(ROWS);                 // the reward model's scores r̂
export const RM_LOSS = rmLoss(RH, ROWS);
export const LOSS0 = Math.log(2);              // every reward equal: each comparison is a coin flip

/* ------------------------------------------------------------------ */
/* 03 · KL-regularised objective and its closed-form optimum           */
/* ------------------------------------------------------------------ */

export const BETA0 = 1;
/** π*(y) ∝ π_ref(y) · exp(r(y)/β). */
export const tilt = (pref: number[], r: number[], beta: number) => normalize(pref.map((p, i) => p * Math.exp(r[i] / beta)));
export const objective = (p: number[], r: number[], beta: number) => dot(p, r) - beta * kl(p, PI_REF);
export const PI_STAR = tilt(PI_REF, RH, BETA0);

/** 03a: only two answers, worked (1) and flattering (2). p = share of the flattering one. */
export const HILL = { a: 1, b: 2 };
export const hillRef = PI_REF[HILL.b] / (PI_REF[HILL.a] + PI_REF[HILL.b]);
export function hill(p: number, beta: number, withKL = true) {
  const q = hillRef, ra = RH[HILL.a], rb = RH[HILL.b];
  const er = p * rb + (1 - p) * ra;
  const k = (p > 1e-12 ? p * Math.log(p / q) : 0) + (p < 1 - 1e-12 ? (1 - p) * Math.log((1 - p) / (1 - q)) : 0);
  return { er, kl: k, j: er - (withKL ? beta * k : 0) };
}
export const hillStar = (beta: number) => sigmoid(Math.log(hillRef / (1 - hillRef)) + (RH[HILL.b] - RH[HILL.a]) / beta);

/* ------------------------------------------------------------------ */
/* 04 · Overoptimisation along the β path                              */
/* ------------------------------------------------------------------ */

export type PathPt = { beta: number; kl: number; proxy: number; gold: number; len: number; pi: number[] };
export const pathAt = (beta: number): PathPt => {
  const pi = tilt(PI_REF, RH, beta);
  return { beta, kl: kl(pi, PI_REF), proxy: dot(pi, RH), gold: dot(pi, GOLD), len: dot(pi, LEN), pi };
};
/** β from 30 down to 0.02, log-spaced. */
export const BETA_HI = 30, BETA_LO = 0.02;
export const PATH: PathPt[] = [...Array.from({ length: 241 }, (_, k) => BETA_HI * Math.pow(BETA_LO / BETA_HI, k / 240)), BETA0]
  .sort((x, y) => y - x).map(pathAt);
export const PATH_B0 = PATH.findIndex((q) => q.beta === BETA0);
export const GOLD_PEAK = PATH.reduce((b, p) => (p.gold > b.gold ? p : b), PATH[0]);
export const PATH_END = pathAt(BETA_LO);
export const KL_MAX = kl([0, 0, 1, 0, 0, 0], PI_REF);     // all mass on the flattering answer: −log 0.24

/* ------------------------------------------------------------------ */
/* 05 · Policy gradient on sampled answers, the critic, PPO's clip     */
/* ------------------------------------------------------------------ */

/** Reward the RL loop actually uses: the reward model's score minus the per-answer KL term. */
export const rlReward = (p: number[], y: number, offset = 0, beta = BETA0) => RH[y] + offset - beta * Math.log(p[y] / PI_REF[y]);

/** Baseline modes: 0 none, 1 none with +3 added to every score (same Bradley–Terry model), 2 baseline = value V = E_π[R]. */
export const PG_LR = 0.2, PG_STEPS = 300, PG_SEED = 7;
export type PgStep = { pi: number[]; y: number; R: number; b: number };
export function pgRun(mode: number, steps = PG_STEPS, seed = PG_SEED, lr = PG_LR): PgStep[] {
  const R = rng(seed), off = mode === 1 ? 3 : 0, out: PgStep[] = [];
  let th = PI_REF.map(Math.log);
  for (let s = 0; s < steps; s++) {
    const p = softmax(th), y = pick(p, R());
    const rew = rlReward(p, y, off);
    const b = mode === 2 ? p.reduce((a, v, k) => a + v * rlReward(p, k, off), 0) : 0;
    out.push({ pi: p, y, R: rew, b });
    th = th.map((v, k) => v + lr * (rew - b) * ((k === y ? 1 : 0) - p[k]));
  }
  out.push({ pi: softmax(th), y: -1, R: 0, b: 0 });
  return out;
}
export const PG_RUNS = [0, 1, 2].map((m) => pgRun(m));
export const maxGap = (p: number[], q: number[]) => Math.max(...p.map((v, i) => Math.abs(v - q[i])));
/** Spread of the final π(flattering) over 40 seeds, per mode: how noisy each estimator is. */
export const pgSpread = (mode: number, seeds = 40) => {
  const v = Array.from({ length: seeds }, (_, s) => { const run = pgRun(mode, PG_STEPS, s + 1); return run[run.length - 1].pi[2]; });
  const m = sum(v) / seeds;
  return { mean: m, sd: Math.sqrt(sum(v.map((x) => (x - m) ** 2)) / seeds), min: Math.min(...v), max: Math.max(...v) };
};

/** An ideal critic on the token tree: V(prefix) = expected reward of the answers that start with this prefix, under p. */
export function prefixValues(tokens: string[][], p: number[], r: number[], y: number) {
  const out: number[] = [];
  for (let t = 0; t <= tokens[y].length; t++) {
    const pre = tokens[y].slice(0, t).join("\u0001");
    let s = 0, w = 0;
    tokens.forEach((tk, k) => { if (tk.length >= t && tk.slice(0, t).join("\u0001") === pre) { s += p[k] * r[k]; w += p[k]; } });
    out.push(t === tokens[y].length ? r[y] : s / w);
  }
  return out;   // out[0] = V(prompt), out[t] = V after t tokens; the last one is the reward itself
}

export const EPS = 0.2;
export const clip = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** PPO's clipped surrogate for one token: min(ρA, clip(ρ, 1−ε, 1+ε)A). */
export const ppoObj = (rho: number, A: number, eps = EPS) => Math.min(rho * A, clip(rho, 1 - eps, 1 + eps) * A);
/** Its slope in ρ: 0 where the clip has taken over. */
export const ppoSlope = (rho: number, A: number, eps = EPS) => (A >= 0 ? (rho < 1 + eps ? A : 0) : rho > 1 - eps ? A : 0);

/* ------------------------------------------------------------------ */
/* 06 · DPO                                                            */
/* ------------------------------------------------------------------ */

/** Implicit reward of a policy: β log π(y)/π_ref(y). */
export const implicitR = (p: number[], beta = BETA0) => p.map((v, i) => beta * Math.log(v / PI_REF[i]));
/** DPO loss on the labelers' rows: the Bradley–Terry loss with the implicit reward in place of r̂. */
export const dpoLoss = (p: number[], beta = BETA0, rows = ROWS) => rmLoss(implicitR(p, beta), rows);
/** Set answer k's probability to v and rescale the others to keep their ratios. */
export function setShare(p: number[], k: number, v: number) {
  const rest = 1 - p[k], nv = clip(v, 0.003, 0.97);
  return p.map((x, i) => (i === k ? nv : rest > 1e-9 ? (x * (1 - nv)) / rest : (1 - nv) / (p.length - 1)));
}
export const DPO_LR = 2, DPO_STEPS = 200;
export type DpoStep = { pi: number[]; loss: number; right: number };
/** Gradient descent on the policy's logits from π_ref, using only the pairs (no reward model, no sampling). */
export function dpoRun(steps = DPO_STEPS, lr = DPO_LR, beta = BETA0, rows = ROWS): DpoStep[] {
  let th = PI_REF.map(Math.log);
  const n = nComparisons(rows), out: DpoStep[] = [];
  for (let s = 0; s <= steps; s++) {
    const p = softmax(th), u = implicitR(p, beta);
    let right = 0;
    for (const { i, j, wi, wj } of rows) right += u[i] > u[j] + 1e-9 ? wi : u[j] > u[i] + 1e-9 ? wj : 0;
    out.push({ pi: p, loss: rmLoss(u, rows), right });
    const g = new Array(N).fill(0);   // gradient of the loss with respect to the implicit rewards
    for (const { i, j, wi, wj } of rows) { const q = sigmoid(u[i] - u[j]), e = wi * (1 - q) - wj * q; g[i] -= e; g[j] += e; }
    // u_k = β(θ_k − θref_k) − β·(lse(θ) − lse(θref)); the shared term cancels in every pair, so ∂L/∂θ_k = β · ∂L/∂u_k
    th = th.map((v, k) => v - (lr * beta * g[k]) / n);
  }
  return out;
}
export const DPO_RUN = dpoRun();
export const DPO_END = DPO_RUN[DPO_RUN.length - 1];
/** Weight DPO puts on one comparison: σ(u_l − u_w), large when the implicit reward orders the pair wrongly. */
export const dpoWeight = (p: number[], w: number, l: number, beta = BETA0) => { const u = implicitR(p, beta); return sigmoid(u[l] - u[w]); };

/* ------------------------------------------------------------------ */
/* 07 · GRPO and verifiable rewards                                    */
/* ------------------------------------------------------------------ */

/** Rule-based reward, what the POS terminal can check: 1 if the final number is 42,000, else 0. */
export const ruleR = (y: number) => CORRECT[y];
/** Group-relative advantage: (r − mean) / std inside the group; all zero when every answer got the same reward. */
export function groupAdv(r: number[]) {
  const m = sum(r) / r.length, sd = Math.sqrt(sum(r.map((x) => (x - m) ** 2)) / r.length);
  return { mean: m, sd, adv: r.map((x) => (sd > 1e-9 ? (x - m) / sd : 0)) };
}
/** Probability that a whole group of G gets the same 0/1 reward, so it teaches nothing. */
export const pSame = (pc: number, G: number) => Math.pow(pc, G) + Math.pow(1 - pc, G);
export const GRPO_G = 8, GRPO_LR = 0.3, GRPO_KL = 0.04, GRPO_STEPS = 150, GRPO_SEED = 11;
export type GrpoStep = { pi: number[]; group: number[]; adv: number[] };
/** source 0: rule (answer is 42,000), 1: the reward model r̂. One update per group, so PPO's ratio stays 1 and its clip never acts. */
export function grpoRun(source: number, steps = GRPO_STEPS, G = GRPO_G, seed = GRPO_SEED, lr = GRPO_LR, bk = GRPO_KL): GrpoStep[] {
  const R = rng(seed), out: GrpoStep[] = [];
  let th = PI_REF.map(Math.log);
  for (let s = 0; s <= steps; s++) {
    const p = softmax(th), group = Array.from({ length: G }, () => pick(p, R()));
    const { adv } = groupAdv(group.map((y) => (source === 0 ? ruleR(y) : RH[y])));
    out.push({ pi: p, group, adv });
    const k0 = kl(p, PI_REF);
    th = th.map((v, k) => {
      let g = 0;
      group.forEach((y, i) => { g += adv[i] * ((y === k ? 1 : 0) - p[k]); });
      return v + lr * (g / G - bk * p[k] * (Math.log(p[k] / PI_REF[k]) - k0));
    });
  }
  return out;
}
export const GRPO_RUNS = [grpoRun(0), grpoRun(1)];
export const grpoEnd = (source: number) => GRPO_RUNS[source][GRPO_RUNS[source].length - 1].pi;
/** A fixed sequence of groups from π_ref (and from the rule-trained policy) for the "draw a group" figure. */
export const groupsFrom = (p: number[], G: number, n = 40, seed = 5) => { const R = rng(seed + G); return Array.from({ length: n }, () => Array.from({ length: G }, () => pick(p, R()))); };
/** Seven right and one wrong in a group of eight: the lone wrong answer gets (0 − 0.875) / 0.331. */
export const ADV_ONE_WRONG = groupAdv([1, 1, 1, 1, 1, 1, 1, 0]).adv[7];
export const PI_RULE = grpoEnd(0);
export const ACC_RULE = dot(PI_RULE, CORRECT);

/** 07c · A harder version of the same question (a table of four splitting 순대국 3, 수육 대 1, 공깃밥 2, 소주 1:
 *  27,000 + 25,000 + 2,000 + 5,000 = 59,000원, 14,750원 each). The six fixed answers become four ways of
 *  answering, each right only some of the time (hand-set): answer at once, one line of working, working plus a check,
 *  working plus a check plus a second method. The reward is still the rule: 1 if the final number is 14,750. */
export const THINK_P = [0.3, 0.6, 0.85, 0.92];
export const THINK_LEN = [3, 12, 30, 60];
export const THINK_REF = [0.55, 0.3, 0.12, 0.03];
export const THINK_STEPS = 200, THINK_SEED = 3;
export type ThinkStep = { pi: number[]; acc: number; len: number };
export function thinkRun(steps = THINK_STEPS, G = GRPO_G, seed = THINK_SEED, lr = GRPO_LR, bk = GRPO_KL): ThinkStep[] {
  const R = rng(seed), out: ThinkStep[] = [];
  let th = THINK_REF.map(Math.log);
  for (let s = 0; s <= steps; s++) {
    const p = softmax(th);
    out.push({ pi: p, acc: dot(p, THINK_P), len: dot(p, THINK_LEN) });
    const group = Array.from({ length: G }, () => pick(p, R()));
    const { adv } = groupAdv(group.map((y) => (R() < THINK_P[y] ? 1 : 0)));
    const k0 = kl(p, THINK_REF);
    th = th.map((v, k) => {
      let g = 0;
      group.forEach((y, i) => { g += adv[i] * ((y === k ? 1 : 0) - p[k]); });
      return v + lr * (g / G - bk * p[k] * (Math.log(p[k] / THINK_REF[k]) - k0));
    });
  }
  return out;
}
export const THINK_RUN = thinkRun();

/* ------------------------------------------------------------------ */
/* 08 · What each method needs                                         */
/* ------------------------------------------------------------------ */

/** Bytes per parameter: a model being trained with mixed-precision Adam (ZeRO, Rajbhandari et al.) and a frozen bf16 model. */
export const BYTES_TRAIN = 16, BYTES_FROZEN = 2, PARAMS_B = 7;
/** Slots: policy (trained), reference (frozen), reward model (frozen), value model (trained). */
export const METHOD_SLOTS = [
  [1, 1, 1, 1],   // PPO
  [1, 1, 0, 0],   // DPO
  [1, 1, 1, 0],   // GRPO with a reward model
  [1, 1, 0, 0],   // GRPO with a rule
];
export const SLOT_TRAINED = [1, 0, 0, 1];
export const memGB = (m: number) => METHOD_SLOTS[m].reduce((s, on, k) => s + (on ? PARAMS_B * (SLOT_TRAINED[k] ? BYTES_TRAIN : BYTES_FROZEN) : 0), 0);

/** Where each method's final policy lands on the toy: KL from π_ref, the reward model's score, the careful people's score. */
export type Landing = { pi: number[]; kl: number; proxy: number; gold: number; acc: number };
const land = (pi: number[]): Landing => ({ pi, kl: kl(pi, PI_REF), proxy: dot(pi, RH), gold: dot(pi, GOLD), acc: dot(pi, CORRECT) });
export const LANDINGS = [
  land(PG_RUNS[2][PG_RUNS[2].length - 1].pi),   // RLHF with sampled policy gradient (05)
  land(DPO_END.pi),                              // DPO (06)
  land(grpoEnd(1)),                              // GRPO with the reward model (07)
  land(grpoEnd(0)),                              // GRPO with the rule (07)
  land(PI_STAR),                                 // closed form, for reference
];
