/** Causal inference chapter: every number on the page is computed here. Import-free so node can run it. */

/* ------------------------------------------------------------------ */
/* The kidney-stone table (Charig et al., BMJ 1986): successes / patients */
/* A = open surgery, B = percutaneous nephrolithotomy; small < 2 cm      */
/* ------------------------------------------------------------------ */

export type Arm = "A" | "B";
export type Size = "small" | "large";
export const ARMS: Arm[] = ["A", "B"];
export const SIZES: Size[] = ["small", "large"];

export const KIDNEY: Record<Arm, Record<Size, { s: number; n: number }>> = {
  A: { small: { s: 81, n: 87 }, large: { s: 192, n: 263 } },
  B: { small: { s: 234, n: 270 }, large: { s: 55, n: 80 } },
};

export const armN = (x: Arm) => KIDNEY[x].small.n + KIDNEY[x].large.n;            // 350, 350
export const armS = (x: Arm) => KIDNEY[x].small.s + KIDNEY[x].large.s;            // 273, 289
export const sizeN = (z: Size) => KIDNEY.A[z].n + KIDNEY.B[z].n;                  // 357, 343
export const N_ALL = armN("A") + armN("B");                                        // 700
export const rate = (x: Arm, z: Size) => KIDNEY[x][z].s / KIDNEY[x][z].n;          // P(y | x, z)
export const overall = (x: Arm) => armS(x) / armN(x);                               // P(y | x)
export const largeShare = (x: Arm) => KIDNEY[x].large.n / armN(x);                  // P(large | x)
export const P_LARGE = sizeN("large") / N_ALL;                                      // P(large)
/** Success rate of arm x if its patients had a share m of large stones. */
export const mixRate = (x: Arm, m: number) => (1 - m) * rate(x, "small") + m * rate(x, "large");
/** Backdoor adjustment: sum_z P(y | x, z) P(z). */
export const adjusted = (x: Arm) => mixRate(x, P_LARGE);
/** Propensity of A given stone size, as the hospital chose: P(A | z). */
export const propA = (z: Size) => KIDNEY.A[z].n / sizeN(z);
/** IPW on the table with the empirical propensity (equals the backdoor answer). */
export function ipwTable(x: Arm) {
  let tot = 0;
  for (const z of SIZES) {
    const e = x === "A" ? propA(z) : 1 - propA(z);
    tot += KIDNEY[x][z].s / e;
  }
  return tot / N_ALL;
}
/** IPW weight of one patient of arm x with stone size z. */
export const ipwWeight = (x: Arm, z: Size) => 1 / (x === "A" ? propA(z) : 1 - propA(z));

/* ------------------------------------------------------------------ */
/* Seeded randomness                                                    */
/* ------------------------------------------------------------------ */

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
function shuffle<T>(a: T[], r: () => number) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function bits(n: number, k: number, r: () => number): (0 | 1)[] {
  return shuffle(Array.from({ length: n }, (_, i) => (i < k ? 1 : 0) as 0 | 1), r);
}

/* ------------------------------------------------------------------ */
/* The same 700 patients with both potential outcomes filled in         */
/* Observed outcomes are exactly the table; each unseen one is filled   */
/* at the other arm's success rate for that stone size.                 */
/* ------------------------------------------------------------------ */

export type Patient = { id: number; large: boolean; yA: 0 | 1; yB: 0 | 1; real: Arm; u: number };

export function buildPopulation(seed: number): Patient[] {
  const r = rng(seed);
  const out: Patient[] = [];
  for (const z of SIZES) {
    const nz = sizeN(z);
    const group: Omit<Patient, "id" | "u">[] = [];
    for (const x of ARMS) {
      const { s, n } = KIDNEY[x][z];
      const other: Arm = x === "A" ? "B" : "A";
      const seen = bits(n, s, r), unseen = bits(n, Math.round(n * rate(other, z)), r);
      for (let i = 0; i < n; i++) group.push({ large: z === "large", real: x, yA: x === "A" ? seen[i] : unseen[i], yB: x === "B" ? seen[i] : unseen[i] });
    }
    // ranks inside the stratum: the patients the hospital gave A come first, so a rule "A if u < p" reproduces the table at the hospital's p
    const aIdx = shuffle(group.map((g, i) => i).filter((i) => group[i].real === "A"), r);
    const bIdx = shuffle(group.map((g, i) => i).filter((i) => group[i].real === "B"), r);
    [...aIdx, ...bIdx].forEach((gi, rank) => out.push({ ...group[gi], id: 0, u: (rank + 0.5) / nz }));
  }
  shuffle(out, r).forEach((p, i) => { p.id = i; });
  return out;
}
export const POP_SEED = 969;
export const POP: Patient[] = buildPopulation(POP_SEED);
export const TRUE_EA = POP.reduce((s, p) => s + p.yA, 0) / POP.length;
export const TRUE_EB = POP.reduce((s, p) => s + p.yB, 0) / POP.length;
export const TRUE_ATE = TRUE_EA - TRUE_EB;

/** How much the doctor looks at stone size: s = 0 ignores it, s = 1 is the hospital in the table, s < 0 reverses it. */
export const S_MAX = 1.85;
export function ruleP(s: number) {
  return { large: 0.5 + s * (propA("large") - 0.5), small: 0.5 + s * (propA("small") - 0.5) };
}
export const pOf = (p: Patient, s: number) => { const q = ruleP(s); return p.large ? q.large : q.small; };
/** Deterministic assignment by rank: A if u < P(A | z). */
export const assignRank = (s: number): Arm[] => POP.map((p) => (p.u < pOf(p, s) ? "A" : "B"));

export type ArmStats = { n: number; ok: number; large: number; rate: number; largeShare: number };
export type SplitStats = { A: ArmStats; B: ArmStats; naive: number; att: number; bias: number };
export function splitStats(arms: Arm[]): SplitStats {
  const acc = { A: { n: 0, ok: 0, large: 0, cf: 0 }, B: { n: 0, ok: 0, large: 0, cf: 0 } };
  POP.forEach((p, i) => {
    const x = arms[i], a = acc[x];
    a.n++; a.large += p.large ? 1 : 0;
    a.ok += x === "A" ? p.yA : p.yB;
    a.cf += p.yB;                     // what this arm would have shown under B
  });
  const mk = (x: Arm): ArmStats => ({ n: acc[x].n, ok: acc[x].ok, large: acc[x].large, rate: acc[x].n ? acc[x].ok / acc[x].n : 0, largeShare: acc[x].n ? acc[x].large / acc[x].n : 0 });
  const A = mk("A"), B = mk("B");
  const att = A.n ? (acc.A.ok - acc.A.cf) / A.n : 0;                     // E[Y(A) - Y(B) | T = A]
  const bias = (A.n ? acc.A.cf / A.n : 0) - (B.n ? acc.B.cf / B.n : 0);  // E[Y(B) | T = A] - E[Y(B) | T = B]
  return { A, B, naive: A.rate - B.rate, att, bias };
}

/** The 24 patients shown up close in 02: 12 small and 12 large stones, picked by a seeded draw. */
export const CLOSE: number[] = (() => {
  const r = rng(24);
  const small = shuffle(POP.filter((p) => !p.large).map((p) => p.id), r);
  const large = shuffle(POP.filter((p) => p.large).map((p) => p.id), r);
  // keep a draw where every kind of patient shows up (both succeed, A only, B only, both fail)
  const pick = (ids: number[]) => {
    const kinds = new Map<string, number[]>();
    ids.forEach((id) => { const p = POP[id], k = `${p.yA}${p.yB}`; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k)!.push(id); });
    return kinds;
  };
  const s = pick(small), l = pick(large);
  const take = (m: Map<string, number[]>, plan: Record<string, number>) => Object.entries(plan).flatMap(([k, c]) => (m.get(k) ?? []).slice(0, c));
  return [...take(s, { "11": 9, "10": 2, "01": 1 }), ...take(l, { "11": 7, "10": 2, "01": 1, "00": 2 })];
})();
export const closeTruth = () => {
  const ps = CLOSE.map((i) => POP[i]);
  return { ea: ps.reduce((s, p) => s + p.yA, 0) / ps.length, eb: ps.reduce((s, p) => s + p.yB, 0) / ps.length };
};

/* ------------------------------------------------------------------ */
/* 03 · Coins: the naive estimate under many fresh random assignments   */
/* ------------------------------------------------------------------ */

export const coinArms = (seed: number, s: number): Arm[] => { const r = rng(seed); return POP.map((p) => (r() < pOf(p, s) ? "A" : "B")); };
const coinCache = new Map<string, number[]>();
/** naive estimates of `k` independent assignments (rule s: 0 = fair coin, 1 = the hospital's odds) */
export function coinEstimates(s: number, k: number) {
  const key = `${s}:${k}`;
  if (!coinCache.has(key)) {
    const out: number[] = [];
    for (let j = 0; j < k; j++) out.push(splitStats(coinArms(5000 + j, s)).naive);
    coinCache.set(key, out);
  }
  return coinCache.get(key)!;
}
export const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
export const sd = (v: number[]) => { const m = mean(v); return Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, v.length - 1)); };

/* ------------------------------------------------------------------ */
/* 07 · IPW (weighted means in each arm) with the doctor's known propensity */
/* ------------------------------------------------------------------ */

export function ipwEstimate(arms: Arm[], s: number) {
  let a = 0, wa = 0, b = 0, wb = 0;
  POP.forEach((p, i) => {
    const e = pOf(p, s);
    if (arms[i] === "A") { a += p.yA / e; wa += 1 / e; } else { b += p.yB / (1 - e); wb += 1 / (1 - e); }
  });
  return (wa ? a / wa : 0) - (wb ? b / wb : 0);
}
/** Arm summaries with each patient weighted by w^t (t = 0 raw, t = 1 full inverse-propensity weight), at the hospital's rule. */
export function weightedArms(t: number) {
  const arms = assignRank(1);
  const acc = { A: { w: 0, ok: 0, large: 0 }, B: { w: 0, ok: 0, large: 0 } };
  POP.forEach((p, i) => {
    const x = arms[i], z: Size = p.large ? "large" : "small", w = Math.pow(ipwWeight(x, z), t), a = acc[x];
    a.w += w; a.ok += w * (x === "A" ? p.yA : p.yB); a.large += p.large ? w : 0;
  });
  const mk = (x: Arm) => ({ w: acc[x].w, rate: acc[x].ok / acc[x].w, largeShare: acc[x].large / acc[x].w });
  return { arms, A: mk("A"), B: mk("B") };
}
const ipwCache = new Map<string, { ipw: number[]; naive: number[] }>();
export function ipwDraws(s: number, k: number) {
  const key = `${s.toFixed(3)}:${k}`;
  if (!ipwCache.has(key)) {
    const ipw: number[] = [], naive: number[] = [];
    for (let j = 0; j < k; j++) { const arms = coinArms(9000 + j, s); ipw.push(ipwEstimate(arms, s)); naive.push(splitStats(arms).naive); }
    ipwCache.set(key, { ipw, naive });
  }
  return ipwCache.get(key)!;
}
export const maxWeight = (s: number) => { const q = ruleP(s); return Math.max(1 / q.large, 1 / q.small, 1 / (1 - q.large), 1 / (1 - q.small)); };

/* ------------------------------------------------------------------ */
/* 04 · Three small worlds: fork, chain, collider (binary Z)            */
/* ------------------------------------------------------------------ */

export type Pt = { x: number; y: number; z: 0 | 1 };
export type World = "fork" | "chain" | "collider";
export const WORLDS: World[] = ["fork", "chain", "collider"];
function makeWorld(w: World, n = 320): Pt[] {
  const r = rng(w === "fork" ? 141 : w === "chain" ? 157 : 286);
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    if (w === "fork") {
      const z = (r() < 0.5 ? 1 : 0) as 0 | 1;
      pts.push({ z, x: 1.7 * (z - 0.5) + 0.55 * gauss(r), y: 1.7 * (z - 0.5) + 0.55 * gauss(r) });
    } else if (w === "chain") {
      const x = gauss(r), z = (x + 0.45 * gauss(r) > 0 ? 1 : 0) as 0 | 1;
      pts.push({ x, z, y: 1.7 * (z - 0.5) + 0.55 * gauss(r) });
    } else {
      const x = gauss(r), y = gauss(r), z = (x + y + 0.35 * gauss(r) > 0.9 ? 1 : 0) as 0 | 1;
      pts.push({ x, y, z });
    }
  }
  return pts;
}
export const WORLD_PTS: Record<World, Pt[]> = { fork: makeWorld("fork"), chain: makeWorld("chain"), collider: makeWorld("collider") };
export function corr(xs: number[], ys: number[]) {
  const mx = mean(xs), my = mean(ys);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < xs.length; i++) { const a = xs[i] - mx, b = ys[i] - my; sxy += a * b; sxx += a * a; syy += b * b; }
  return sxy / Math.sqrt(sxx * syy || 1);
}
/** least-squares line y = a + b x */
export function fitLine(pts: { x: number; y: number }[]) {
  const mx = mean(pts.map((p) => p.x)), my = mean(pts.map((p) => p.y));
  let sxy = 0, sxx = 0;
  pts.forEach((p) => { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) ** 2; });
  const b = sxx ? sxy / sxx : 0;
  return { a: my - b * mx, b };
}
export function worldStats(w: World) {
  const p = WORLD_PTS[w];
  const g = (z: 0 | 1) => p.filter((q) => q.z === z);
  const r = (s: Pt[]) => corr(s.map((q) => q.x), s.map((q) => q.y));
  return { all: r(p), z0: r(g(0)), z1: r(g(1)), n0: g(0).length, n1: g(1).length };
}

/* ------------------------------------------------------------------ */
/* 05 · Berkson: two independent conditions, admission if their sum is high */
/* ------------------------------------------------------------------ */

export const BERK: { x: number; y: number }[] = (() => {
  const r = rng(235);
  return Array.from({ length: 600 }, () => ({ x: gauss(r), y: gauss(r) }));
})();
export const BERK_C0 = 1.2;
export function berkStats(c: number) {
  const inn = BERK.filter((p) => p.x + p.y > c);
  return {
    all: corr(BERK.map((p) => p.x), BERK.map((p) => p.y)),
    inside: inn.length > 2 ? corr(inn.map((p) => p.x), inn.map((p) => p.y)) : 0,
    n: inn.length,
  };
}

/* ------------------------------------------------------------------ */
/* 06 · Which variables to adjust for: a linear-Gaussian graph          */
/* Z -> X, Z -> Y, X -> M -> Y, X -> Y, X -> C <- Y                      */
/* ------------------------------------------------------------------ */

export const SCM_NODES = ["Z", "X", "M", "Y", "C"] as const;
export type Node = (typeof SCM_NODES)[number];
export const SCM_EDGES: [Node, Node, number][] = [
  ["Z", "X", 0.8], ["Z", "Y", -0.9], ["X", "M", -0.7], ["M", "Y", -0.6], ["X", "Y", 0.3], ["X", "C", -0.8], ["Y", "C", -1.0],
];
export const TRUE_EFFECT = 0.3 + -0.7 * -0.6;    // direct + through M
function covMatrix() {
  const n = SCM_NODES.length, idx = (v: Node) => SCM_NODES.indexOf(v);
  // nodes are in causal order, so each variable = sum of parents' coefficients + its own unit noise
  const A: number[][] = Array.from({ length: n }, () => Array(n).fill(0));   // row = variable, col = noise
  for (let i = 0; i < n; i++) {
    A[i][i] = 1;
    for (const [p, c, w] of SCM_EDGES) if (idx(c) === i) for (let k = 0; k < n; k++) A[i][k] += w * A[idx(p)][k];
  }
  return A.map((ri) => A.map((rj) => ri.reduce((s, v, k) => s + v * rj[k], 0)));
}
export const SCM_COV = covMatrix();
function solve(M: number[][], b: number[]) {
  const n = b.length, a = M.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = a[r][c] / a[c][c]; for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k]; }
  }
  return a.map((r, i) => r[n] / r[i]);
}
/** Population OLS coefficient of X when Y is regressed on X and the adjustment set. */
export function adjustCoef(set: Node[]) {
  const idx = (v: Node) => SCM_NODES.indexOf(v);
  const vars = ["X" as Node, ...set];
  const S = vars.map((a) => vars.map((b) => SCM_COV[idx(a)][idx(b)]));
  const c = vars.map((a) => SCM_COV[idx(a)][idx("Y")]);
  return solve(S, c)[0];
}

/* ------------------------------------------------------------------ */
/* 08 · Shortcuts: a shape cue right 75% of the time everywhere,        */
/* a background cue right p of the time, p set by the place             */
/* ------------------------------------------------------------------ */

export const Q_SHAPE = 0.75;
/** Bayes-optimal call on the four (shape, background) cells for training background reliability p. */
export function shortcutRule(p: number) {
  // cells: [shape says cow?, background says cow?]; P(y = cow | s, b) with balanced labels
  const post = (s: boolean, b: boolean) => {
    const lc = (s ? Q_SHAPE : 1 - Q_SHAPE) * (b ? p : 1 - p), lm = (s ? 1 - Q_SHAPE : Q_SHAPE) * (b ? 1 - p : p);
    return lc / (lc + lm);
  };
  const cells = [[true, true], [true, false], [false, true], [false, false]].map(([s, b]) => ({ s, b, pCow: post(s, b), freq: 0 }));
  // training frequency of each cell: P(s, b) = sum_y P(y) P(s|y) P(b|y)
  cells.forEach((c) => {
    const agreeS = (y: boolean) => (c.s === y ? Q_SHAPE : 1 - Q_SHAPE), agreeB = (y: boolean) => (c.b === y ? p : 1 - p);
    c.freq = 0.5 * agreeS(true) * agreeB(true) + 0.5 * agreeS(false) * agreeB(false);
  });
  const usesBackground = p > Q_SHAPE;
  return { cells, usesBackground };
}
/** accuracy of the rule learned at p_train when the background is right p_test of the time */
export function shortcutAcc(pTrain: number, pTest: number) {
  return pTrain > Q_SHAPE ? pTest : Q_SHAPE;
}
export const ENV_P = { e1: 0.8, e2: 0.9, test: 0.1 };
