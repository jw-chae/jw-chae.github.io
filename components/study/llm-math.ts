/** A tiny language model and a tiny tokenizer for the LLM study scenes, both read off a 국밥집 menu board.
 *  Both are computed from the small corpora below, so every probability on screen is a real count. Import-free so node can run it. */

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

/* ---- the corpus: the eleven notes on one 국밥집 menu board, particles split off as their own tokens ---- */

export const CORPUS: string[][] = [
  "국밥 에 공깃밥 은 포함 .",
  "수육 에 공깃밥 은 별도 .",
  "수육 에 새우젓 은 무료 .",
  "순대 에 새우젓 은 무료 .",
  "국밥 에 국물 은 리필 .",
  "국밥 에 깍두기 는 리필 .",
  "수육 에 깍두기 는 리필 .",
  "순대 에 깍두기 는 리필 .",
  "국밥 에 다대기 는 셀프 .",
  "수육 에 양파 는 셀프 .",
  "국밥 에 곱빼기 는 추가 .",
].map((s) => s.split(" "));

const START = "<s>";
export type Dist = { token: string; count: number; p: number }[];
export type NGram = { n: number; table: Map<string, Map<string, number>> };

/** Count which token follows each context of `ctx` previous tokens. */
export function buildModel(ctx: number): NGram {
  const table = new Map<string, Map<string, number>>();
  for (const sent of CORPUS) {
    const toks = [...new Array<string>(ctx).fill(START), ...sent];
    for (let i = ctx; i < toks.length; i++) {
      const key = toks.slice(i - ctx, i).join(" ");
      if (!table.has(key)) table.set(key, new Map());
      const m = table.get(key)!;
      m.set(toks[i], (m.get(toks[i]) ?? 0) + 1);
    }
  }
  return { n: ctx, table };
}

export const MODELS: Record<number, NGram> = { 1: buildModel(1), 2: buildModel(2) };

/** Next-token distribution after the given history, sorted by count. */
export function nextDist(model: NGram, history: string[]): Dist {
  const padded = [...new Array<string>(model.n).fill(START), ...history];
  const m = model.table.get(padded.slice(padded.length - model.n).join(" "));
  if (!m) return [];
  const total = [...m.values()].reduce((a, b) => a + b, 0);
  return [...m.entries()].map(([token, count]) => ({ token, count, p: count / total })).sort((a, b) => b.count - a.count || a.token.localeCompare(b.token));
}

/** Every distinct token of the corpus in order of first appearance: the whole vocabulary of these models. */
export const VOCAB: string[] = [...new Set(CORPUS.flat())];

/** The next-token distribution spread over the whole vocabulary: one probability per entry, zeros included. */
export function vocabDist(model: NGram, history: string[]): number[] {
  const d = nextDist(model, history);
  return VOCAB.map((tok) => d.find((e) => e.token === tok)?.p ?? 0);
}

/** Reshape a distribution: p^(1/T), keep the k most likely, renormalise. */
export function reshape(d: Dist, temperature: number, topK: number): Dist {
  const kept = d.slice(0, Math.max(1, topK));
  const w = kept.map((e) => Math.pow(e.p, 1 / temperature));
  const sum = w.reduce((a, b) => a + b, 0);
  return d.map((e, i) => ({ ...e, p: i < kept.length ? w[i] / sum : 0 }));
}

export function pick(d: Dist, u: number): string {
  let acc = 0;
  for (const e of d) { acc += e.p; if (u < acc) return e.token; }
  return d[d.length - 1].token;
}

export type Generated = { tokens: string[]; probs: number[]; inCorpus: boolean };

/** Generate one sentence token by token until "." (or 12 tokens). */
export function generate(ctx: number, temperature: number, seed: number): Generated {
  const r = mulberry(seed * 7919 + ctx * 101 + Math.round(temperature * 10));
  const model = MODELS[ctx], tokens: string[] = [], probs: number[] = [];
  for (let i = 0; i < 12; i++) {
    const d = reshape(nextDist(model, tokens), temperature, 99);
    if (!d.length) break;
    const tok = pick(d, r());
    tokens.push(tok); probs.push(d.find((e) => e.token === tok)!.p);
    if (tok === ".") break;
  }
  const s = tokens.join(" ");
  return { tokens, probs, inCorpus: CORPUS.some((c) => c.join(" ") === s) };
}

/** Per-position training targets for one sentence: what the model sees, what it must predict, and its loss. */
export function teacherForcing(ctx: number, sent: string[]): { seen: string[]; target: string; p: number; loss: number }[] {
  return sent.map((target, i) => {
    const d = nextDist(MODELS[ctx], sent.slice(0, i));
    const p = d.find((e) => e.token === target)?.p ?? 0;
    return { seen: sent.slice(0, i), target, p, loss: -Math.log(Math.max(p, 1e-9)) };
  });
}

/* ---- the same probabilities reached by training instead of counting ---- */

/** Every training problem in the corpus whose last visible token is `prev`, with the token the text really has next. */
export function problemsAfter(prev: string): { sentence: number; answer: string }[] {
  const out: { sentence: number; answer: string }[] = [];
  CORPUS.forEach((sent, si) => sent.forEach((tok, i) => { if (i > 0 && sent[i - 1] === prev) out.push({ sentence: si, answer: tok }); }));
  return out;
}

export const TRAIN_STEPS = [0, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 3000];
export type RowSnapshot = { step: number; probs: number[]; loss: number };

/** Gradient descent on one row of scores, one score per vocabulary entry, for the context "… prev".
 *  Starts from all zeros (every token equally likely). Each step lowers every score by (given probability − share of problems whose answer it is). */
export function trainRow(prev: string, lr = 1): RowSnapshot[] {
  const answers = problemsAfter(prev).map((q) => VOCAB.indexOf(q.answer));
  const share = VOCAB.map((_, k) => answers.filter((a) => a === k).length / answers.length);
  let z = VOCAB.map(() => 0);
  const out: RowSnapshot[] = [];
  const last = TRAIN_STEPS[TRAIN_STEPS.length - 1];
  for (let t = 0; t <= last; t++) {
    const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), sum = e.reduce((a, b) => a + b, 0), p = e.map((v) => v / sum);
    if (TRAIN_STEPS.includes(t)) out.push({ step: t, probs: p, loss: answers.reduce((a, k) => a - Math.log(p[k]), 0) / answers.length });
    z = z.map((v, k) => v - lr * (p[k] - share[k]));
  }
  return out;
}

/** The row after `step` training steps as a sorted distribution: the model the sampling scene draws from. It still leaves a little on every token. */
export function trainedDist(prev: string, step: number): Dist {
  const snap = trainRow(prev).find((r) => r.step === step)!;
  const counts = problemsAfter(prev);
  return VOCAB.map((token, k) => ({ token, count: counts.filter((q) => q.answer === token).length, p: snap.probs[k] }))
    .sort((a, b) => b.p - a.p || a.token.localeCompare(b.token));
}

/* ---- byte-pair encoding on four menu words, one syllable per starting piece ---- */

/** How often each menu word appears in the text the tokenizer learns from. Syllables are the starting pieces (a real tokenizer starts from bytes). */
export const BPE_WORDS: [string, number][] = [["국밥", 5], ["국물", 2], ["순대국밥", 6], ["돼지국밥", 3]];
/** Every merge the four words allow; after the last one each word is a single token. */
export const BPE_MAX = 8;
export type BpePair = { a: string; b: string; count: number };
export type BpeState = { merges: [string, string][]; words: { word: string; freq: number; pieces: string[] }[]; vocab: string[]; counts: BpePair[][] };

const split = (w: string) => [...w.split(""), "_"];          // "_" marks the end of a word

function applyMerge(pieces: string[], a: string, b: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < pieces.length; i++) {
    if (i < pieces.length - 1 && pieces[i] === a && pieces[i + 1] === b) { out.push(a + b); i++; } else out.push(pieces[i]);
  }
  return out;
}

/** Run `steps` merges: each step joins the most frequent adjacent pair (ties broken alphabetically). */
export function bpe(steps: number): BpeState {
  let words = BPE_WORDS.map(([word, freq]) => ({ word, freq, pieces: split(word) }));
  const merges: [string, string][] = [];
  const counts: BpePair[][] = [];             // counts[s] = how often each adjacent pair occurs before merge s + 1, most frequent first
  for (let s = 0; s <= steps; s++) {
    const tally = new Map<string, number>();
    for (const w of words) for (let i = 0; i < w.pieces.length - 1; i++) {
      const k = w.pieces[i] + " " + w.pieces[i + 1];
      tally.set(k, (tally.get(k) ?? 0) + w.freq);
    }
    const sorted = [...tally.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
    counts.push(sorted.map(([k, count]) => ({ a: k.split(" ")[0], b: k.split(" ")[1], count })));
    if (s === steps || !sorted.length) break;
    const [a, b] = sorted[0][0].split(" ");
    merges.push([a, b]);
    words = words.map((w) => ({ ...w, pieces: applyMerge(w.pieces, a, b) }));
  }
  const vocab = new Set<string>();
  for (const [w] of BPE_WORDS) for (const ch of split(w)) vocab.add(ch);
  for (const [a, b] of merges) vocab.add(a + b);
  return { merges, words, vocab: [...vocab], counts };
}

/** Tokenize a word the tokenizer has never seen, replaying the learned merges in order. */
export function bpeEncode(word: string, merges: [string, string][]): string[] {
  let pieces = split(word);
  for (const [a, b] of merges) pieces = applyMerge(pieces, a, b);
  return pieces;
}

/* ---- essay additions: longer contexts, the evidence behind a row, training curves, sampling, sentences ---- */

const MODEL_CACHE: Record<number, NGram> = { ...MODELS };
/** The n-gram model that reads the last k tokens (k = 1 … 4), built once. */
export function modelK(k: number): NGram {
  if (!MODEL_CACHE[k]) MODEL_CACHE[k] = buildModel(k);
  return MODEL_CACHE[k];
}

/** Every place in the corpus where the last k tokens of `history` occur: the sentence and the index of the token that follows. */
export function contextHits(k: number, history: string[]): { sentence: number; at: number }[] {
  const padded = [...new Array<string>(k).fill(START), ...history];
  const key = padded.slice(padded.length - k).join(" ");
  const out: { sentence: number; at: number }[] = [];
  CORPUS.forEach((sent, si) => {
    const toks = [...new Array<string>(k).fill(START), ...sent];
    for (let i = k; i < toks.length; i++) if (toks.slice(i - k, i).join(" ") === key) out.push({ sentence: si, at: i - k });
  });
  return out;
}

export type Curve = { prev: string; answers: string[]; share: number[]; probs: number[][]; loss: number[]; floor: number };
/** Gradient descent on one row of logits for the context "… prev", recorded at every step from 0 to `last`. */
export function trainCurve(prev: string, last = 3000, lr = 1): Curve {
  const answers = problemsAfter(prev).map((q) => q.answer);
  const idx = answers.map((a) => VOCAB.indexOf(a));
  const share = VOCAB.map((_, k) => idx.filter((a) => a === k).length / idx.length);
  let z = VOCAB.map(() => 0);
  const probs: number[][] = [], loss: number[] = [];
  for (let t = 0; t <= last; t++) {
    const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), sum = e.reduce((a, b) => a + b, 0), p = e.map((v) => v / sum);
    probs.push(p);
    loss.push(idx.reduce((a, k) => a - Math.log(p[k]), 0) / idx.length);
    z = z.map((v, k) => v - lr * (p[k] - share[k]));
  }
  const floor = -share.reduce((a, s) => a + (s > 0 ? s * Math.log(s) : 0), 0);
  return { prev, answers, share, probs, loss, floor };
}

/** Logits (log-probabilities) of a distribution, so temperature can divide them. */
export const logits = (p: number[]) => p.map((v) => Math.log(Math.max(v, 1e-300)));

/** softmax(z / T), then keep the k largest and renormalise. */
export function temper(p: number[], T: number, k: number): number[] {
  const z = logits(p).map((v) => v / T), m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const order = e.map((_, i) => i).sort((a, b) => e[b] - e[a] || a - b), keep = new Set(order.slice(0, Math.max(1, k)));
  const kept = e.map((v, i) => (keep.has(i) ? v : 0)), s = kept.reduce((a, b) => a + b, 0);
  return kept.map((v) => v / s);
}

/** Inverse-CDF sampling: the index whose slice of [0, 1) contains u. */
export function drawIndex(p: number[], u: number): number {
  let acc = 0;
  for (let i = 0; i < p.length; i++) { acc += p[i]; if (u < acc) return i; }
  for (let i = p.length - 1; i >= 0; i--) if (p[i] > 0) return i;
  return 0;
}

/** A reproducible stream of uniform numbers. */
export function uniforms(n: number, seed: number): number[] {
  const r = mulberry(seed);
  return Array.from({ length: n }, () => r());
}
export const rng = (seed: number) => mulberry(seed);

/** Probability that the k-token model writes exactly this sentence (ending in "."). */
export function sentenceProb(k: number, sent: string[]): number {
  let p = 1;
  for (let i = 0; i < sent.length; i++) p *= nextDist(modelK(k), sent.slice(0, i)).find((e) => e.token === sent[i])?.p ?? 0;
  return p;
}

/** Share of all sentences the k-token model writes that are one of the fourteen it read. */
export const corpusShare = (k: number) => CORPUS.reduce((a, s) => a + sentenceProb(k, s), 0);

export const inCorpus = (toks: string[]) => CORPUS.some((c) => c.join(" ") === toks.join(" "));

/* ---- the scaling law of Kaplan et al. (2020): test loss of a model trained to convergence vs. non-embedding parameters ---- */

export const KAPLAN = { Nc: 8.8e13, alpha: 0.076, fitLo: 768, fitHi: 1.5e9 };
export const kaplanLoss = (N: number) => Math.pow(KAPLAN.Nc / N, KAPLAN.alpha);

/* ---- parameter counts of well-known models (from their papers) ---- */

export const SIZE_MARKS: { name: string; params: number }[] = [
  { name: "Transformer", params: 65e6 },
  { name: "DINOv2 ViT-B", params: 86e6 },
  { name: "GPT-1", params: 117e6 },
  { name: "BERT-large", params: 340e6 },
  { name: "GPT-2", params: 1.5e9 },
  { name: "GPT-3", params: 175e9 },
];

export const MODEL_SIZES: { name: string; year: number; params: number; note: string }[] = [
  { name: "Transformer (base)", year: 2017, params: 65e6, note: "번역" },
  { name: "GPT-1", year: 2018, params: 117e6, note: "" },
  { name: "BERT-large", year: 2018, params: 340e6, note: "" },
  { name: "GPT-2", year: 2019, params: 1.5e9, note: "" },
  { name: "GPT-3", year: 2020, params: 175e9, note: "" },
];
export const VIT_B_PARAMS = 86e6;
