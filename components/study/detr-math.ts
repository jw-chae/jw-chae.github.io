/** Arithmetic behind the DETR study scenes. The picture is the YOLO chapter's: the 국밥 table photo
 *  (public/study/gukbap-table.webp, 256 × 256) with four dishes, 뚝배기, 깍두기 접시, 밥공기 and 숟가락, and in the
 *  "접시 두 장" picture a second plate tucked under the first, shifted 8 px left and 12 px up (yolo-fig-kit.ts draws it).
 *  The answer boxes are meal-parts.json's `boxes`; the share of every token cell covered by each dish is counted from
 *  meal-parts.json `parts64` (4 px cells, copied below as digit strings). Every model output (query vectors, class head,
 *  boxes, scores in training, the teacher's and the student's outputs) is hand-set for the explanation. Published values
 *  carry their paper and table in a comment. Import-free so node can run it. */

export type Box = [number, number, number, number];   // x1, y1, x2, y2 in picture pixels

export const IMG = 256;

/* ---- the picture: four dishes, their answer boxes, and the second plate of the two-plate picture ---- */

/** Classes in this order: 뚝배기, 접시 (the 깍두기 접시), 밥공기, 숟가락, then no object (∅). */
export const CLASSES = ["bowl", "plate", "rice", "spoon", "none"] as const;
export type Cls = (typeof CLASSES)[number];
export const N_DISH = 4, NONE = 4;

/** Answer boxes, meal-parts.json `boxes` (measured from the photo by scripts/prep_meal_parts.py). */
export const GT_BOWL: Box = [10, 61, 148, 194];
export const GT_PLATE: Box = [136, 29, 217, 112];
export const GT_RICE: Box = [145, 138, 220, 213];
export const GT_SPOON: Box = [222, 68, 249, 223];
/** The second plate of the two-plate picture: a copy of the first, 8 px left and 12 px up, under it. */
export const PLATE2_SHIFT = { dx: -8, dy: -12 };
export const GT_PLATE2: Box = [GT_PLATE[0] + PLATE2_SHIFT.dx, GT_PLATE[1] + PLATE2_SHIFT.dy, GT_PLATE[2] + PLATE2_SHIFT.dx, GT_PLATE[3] + PLATE2_SHIFT.dy];

/** Boxes the YOLO chapter's cells wrote (copied from yolo-meal-math.ts): A and B on the 뚝배기, E on the plate, F on the
 *  second plate. 04 reuses A and B as the boxes slots 1 and 2 write mid-training, 01 quotes the YOLO IoUs B–A and F–E. */
export const YOLO_A: Box = [3, 60, 153, 196];
export const YOLO_B: Box = [21, 72, 134, 209];
export const YOLO_E: Box = [133, 26, 215, 112];
export const YOLO_F: Box = [125, 16, 208, 102];

/* ---- 02 · tokens: DETR's backbone map has stride 32, so 256 px becomes 8 × 8 ---- */

export const STRIDE = 32;
export const TOK = IMG / STRIDE;                        // 8

/** meal-parts.json parts64, row by row: the part each 4 px cell shows (0 식탁, 1 뚝배기, 2 국물, 3 파, 4 깍두기, 5 접시,
 *  6 밥, 7 밥공기, 8 숟가락). */
const PARTS64: string[] = [
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000050000000000000000000",
  "0000000000000000000000000000000000000000555555555000000000000000",
  "0000000000000000000000000000000000000055555555555500000000000000",
  "0000000000000000000000000000000000000555554444555550000000000000",
  "0000000000000000000000000000000000005555444444445555000000000000",
  "0000000000000000000000000000000000005554444444444555500000000000",
  "0000000000000000000000000000000000055544444444444445500000000000",
  "0000000000000000000000000000000000055444444444444445550000000000",
  "0000000000000000000100000000000000555444444444444445550000000000",
  "0000000000000011111111111100000000555444444444444445550000000000",
  "0000000000001111111111111111000000554444444444444445550000880000",
  "0000000000111112222222221111100000555444444444444445550008888000",
  "0000000001111222222332222211111000555444444444444445550088888800",
  "0000000011122222222222222221111100055544444444444445550088888800",
  "0000000111222222222222222222311100055544444444444455500088888800",
  "0000001112222322222222222223311110055554444444444555500088888800",
  "0000011112222322222222222222221111005555444444444555000088888800",
  "0000011122222222222222232222222111100555544444445555000088888000",
  "0000111122223323322222222222223111110055555555555550000008888000",
  "0001111222232332222222322222222211111005555555555000000000880000",
  "0001111222222222222222323223322211111000055555500000000000880000",
  "0001111222222222222323332223322211111000000000000000000000880000",
  "0001113222222222223223332223322221111000000000000000000000880000",
  "0001112222222222222222323222222221111000000000000000000000880000",
  "0001112222222222222222223232222221111000000000000000000000880000",
  "0001112222222222222222332332222221111000000000000000000000880000",
  "0001112222222322222222222222222221111000000000000000000000880000",
  "0001112222222322222222322222222311111000000000000000000000880000",
  "0001111222222322222222322222222311111000007777777000000000880000",
  "0001111222222222222222222222222211111000777666667770000000880000",
  "0001111222222222222222222222222111110007766666666677000000880000",
  "0000011122222222222222222222222111100077666666666667700000880000",
  "0000011122222222222222222222221111000076666666666667770000880000",
  "0000001112222222222222222222221111000776666666666666770000880000",
  "0000001111222222222222222222211110000766666666666666777000880000",
  "0000000111122222222222222222111100000777666666666666677000880000",
  "0000000011112222222223222211111000007766666666666666677000880000",
  "0000000001111122222222222111110000000766666666666666777000880000",
  "0000000000111111122221111111100000000766666666666666677000880000",
  "0000000000001111111111111110000000000776766666666666677000880000",
  "0000000000000011111111111000000000000777666666676666770000880000",
  "0000000000000000000000000000000000000077666667666666770000880000",
  "0000000000000000000000000000000000000077666666666667700000880000",
  "0000000000000000000000000000000000000007776666666777000000880000",
  "0000000000000000000000000000000000000000777776677770000000880000",
  "0000000000000000000000000000000000000000007777777000000000880000",
  "0000000000000000000000000000000000000000000000000000000000880000",
  "0000000000000000000000000000000000000000000000000000000000880000",
  "0000000000000000000000000000000000000000000000000000000000880000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
  "0000000000000000000000000000000000000000000000000000000000000000",
];
/** Which dish a part belongs to: the soup and scallion are inside the 뚝배기, the 깍두기 on the plate, the rice in its bowl. */
const DISH_OF = [-1, 0, 0, 0, 1, 1, 2, 2, 3];
/** Dish of one 4 px cell; in the two-plate picture a table cell under the shifted plate is the second plate (index 4). */
function dishAt(r: number, c: number, two: boolean) {
  const own = DISH_OF[Number(PARTS64[r][c])];
  if (two && own !== 1) {
    const r0 = r - PLATE2_SHIFT.dy / 4, c0 = c - PLATE2_SHIFT.dx / 4;
    if (r0 >= 0 && r0 < 64 && c0 >= 0 && c0 < 64 && DISH_OF[Number(PARTS64[r0][c0])] === 1) return 4;
  }
  return own;
}
const shareCache = new Map<string, number[][][]>();
/** Share of each cell of an n × n grid covered by each dish: [뚝배기, 접시, 밥공기, 숟가락, 둘째 접시][row][col]. */
export function shareMaps(n: number, two = false): number[][][] {
  const key = `${n}${two ? "t" : "o"}`, hit = shareCache.get(key);
  if (hit) return hit;
  const k = 64 / n, out = [0, 1, 2, 3, 4].map(() => Array.from({ length: n }, () => Array(n).fill(0) as number[]));
  for (let r = 0; r < 64; r++) for (let c = 0; c < 64; c++) {
    const d = dishAt(r, c, two);
    if (d >= 0) out[d][Math.floor(r / k)][Math.floor(c / k)] += 1 / (k * k);
  }
  shareCache.set(key, out);
  return out;
}

/** A token: its place, and what it holds: the share of its cell covered by each dish. In the two-plate picture both
 *  plates count as plate (`sh[1]`); `p2` is the second plate's part of it. */
export type Token = { r: number; c: number; x: number; y: number; sh: number[]; p2: number };
/** The tokens of an n × n map in reading order (the order DETR flattens them in). */
export function tokens(n = TOK, two = false): Token[] {
  const m = shareMaps(n, two), s = IMG / n, out: Token[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    out.push({ r, c, x: c * s + s / 2, y: r * s + s / 2, sh: [m[0][r][c], m[1][r][c] + m[4][r][c], m[2][r][c], m[3][r][c]], p2: m[4][r][c] });
  }
  return out;
}
export const TOKENS = tokens();
export const idxOf = (r: number, c: number, n = TOK) => r * n + c;

/** Toy position vector: DETR's 2D sine encoding with one frequency per axis instead of 64, half a period across the picture.
 *  pe(x, y) = [sin(πx/256), cos(πx/256), sin(πy/256), cos(πy/256)]. Its length is the same everywhere, so
 *  pe(a)·pe(b) = cos(πΔx/256) + cos(πΔy/256): 2 at the same place, smaller the farther apart. */
export const pe = (x: number, y: number) => [Math.sin((Math.PI * x) / IMG), Math.cos((Math.PI * x) / IMG), Math.sin((Math.PI * y) / IMG), Math.cos((Math.PI * y) / IMG)];
export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
export function softmax(z: number[]): number[] {
  const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}
/** Key of a token: content (the four dish shares) and position kept in separate places of one 8-number vector. */
export const keyOf = (t: Token) => [...t.sh, ...pe(t.x, t.y)];
export const D_KEY = 8;

/* ---- 03 · one object query reads the tokens (cross-attention), then the class head ---- */

/** A slot's query, hand-set as a trained model might have it: how strongly it seeks each dish (`w`), and the point whose
 *  position vector it carries (scaled by `pos`). Nobody assigns these; training formed them. */
export type Query = { w: number[]; u: number; v: number; pos: number };
export const QUERIES: Query[] = [
  { w: [4, 0, 0, 0], u: 80, v: 128, pos: 6 },       // slot 1: the middle of the 뚝배기
  { w: [4, 0, 0, 0], u: 40, v: 76, pos: 6 },        // slot 2: the 뚝배기's upper left rim, close to slot 1
  { w: [0, 6, 0, 0], u: 176, v: 72, pos: 3 },       // slot 3: the plate
  { w: [0, 0, 6, 0], u: 182, v: 176, pos: 3 },      // slot 4: the rice bowl
  { w: [0, 0, 0, 14], u: 236, v: 100, pos: 3 },     // slot 5: the spoon, right edge
  { w: [1, 3, 1, 1], u: 140, v: 24, pos: 6 },       // slot 6: the table just above the plate, its upper left edge
];
export const N_SLOTS = QUERIES.length;
export type Part = "both" | "pos" | "content";
export const qVec = (q: Query, part: Part = "both") => [
  ...q.w.map((v) => (part === "pos" ? 0 : v)),
  ...pe(q.u, q.v).map((v) => (part === "content" ? 0 : q.pos * v)),
];
/** Scores, reading shares and what the slot gathers: share-weighted sum of the token values (the four dish shares). */
export function read(q: Query, part: Part = "both", toks: Token[] = TOKENS, scale = 1) {
  const qv = qVec(q, part).map((v) => v * scale);
  const score = toks.map((t) => dot(qv, keyOf(t)) / Math.sqrt(D_KEY));
  const share = softmax(score);
  const out = [0, 1, 2, 3].map((k) => toks.reduce((s, t, i) => s + share[i] * t.sh[k], 0));
  return { qv, score, share, out };
}
/** Class head, hand-set: logits [W·뚝배기, W·접시, W·밥공기, W·숟가락, B_NONE], softmax over the four dishes and ∅. */
export const W_CLS = 10, B_NONE = 2.5;
export const classHead = (o: number[]) => softmax([...o.map((v) => W_CLS * v), B_NONE]);
export const argmax = (p: number[]) => p.indexOf(Math.max(...p));

/** Boxes the shared box head writes after layer 1, hand-set (the toy does not compute boxes): slot 2's box sits on the
 *  뚝배기's upper left and overlaps slot 1's; slot 6's sits where the second plate would be. */
export const LAYER1_BOX: Box[] = [[6, 58, 152, 196], [14, 64, 134, 182], [134, 27, 219, 114], [143, 136, 222, 215], [220, 66, 251, 225], [126, 15, 210, 102]];
/** Layer 1 (the cross-attention above, nothing else) for all six slots. */
export const layer1 = (two = false, part: Part = "both") => QUERIES.map((q) => { const r = read(q, part, tokens(TOK, two)); return { ...r, p: classHead(r.out) }; });

/* ---- 01 · the trained model's final answer: six slots, each a box and five probabilities (hand-set) ---- */

export type SlotOut = { p: number[]; box: Box };
/** Last-layer outputs, hand-set: slots 1, 3, 4, 5 on the four dishes, slots 2 and 6 say no object. In the two-plate
 *  picture slot 6 takes the second plate. The boxes of ∅ slots are drawn nowhere and trained by nothing. */
export const FINAL_ONE: SlotOut[] = [
  { p: [0.93, 0.01, 0.01, 0.01, 0.04], box: [9, 60, 149, 195] },
  { p: [0.06, 0.01, 0.01, 0.01, 0.91], box: [24, 72, 132, 186] },
  { p: [0.02, 0.9, 0.01, 0.01, 0.06], box: [135, 28, 218, 113] },
  { p: [0.02, 0.01, 0.9, 0.01, 0.06], box: [144, 137, 221, 214] },
  { p: [0.02, 0.01, 0.02, 0.85, 0.1], box: [221, 67, 250, 224] },
  { p: [0.02, 0.03, 0.01, 0.01, 0.93], box: [112, 4, 188, 52] },
];
export const FINAL_TWO: SlotOut[] = [
  { p: [0.92, 0.01, 0.01, 0.01, 0.05], box: [9, 60, 149, 195] },
  { p: [0.06, 0.01, 0.01, 0.01, 0.91], box: [24, 72, 132, 186] },
  { p: [0.02, 0.89, 0.01, 0.01, 0.07], box: [135, 28, 218, 113] },
  { p: [0.02, 0.01, 0.9, 0.01, 0.06], box: [144, 137, 221, 214] },
  { p: [0.02, 0.01, 0.02, 0.85, 0.1], box: [221, 67, 250, 224] },
  { p: [0.02, 0.81, 0.01, 0.01, 0.15], box: [127, 16, 209, 101] },
];
/** Normalised (cx, cy, w, h), the form DETR's box head writes. */
export const cxcywh = (b: Box) => [(b[0] + b[2]) / 2 / IMG, (b[1] + b[3]) / 2 / IMG, (b[2] - b[0]) / IMG, (b[3] - b[1]) / IMG];
/** Numbers one slot writes (toy: 4 box numbers + 5 probabilities). */
export const PER_SLOT = 4 + CLASSES.length;

/* ---- 04 · training: the matching cost, the best one-to-one assignment, the targets and the loss ---- */

export const area = (b: Box) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
export const inter = (a: Box, b: Box) => area([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]);
export const union = (a: Box, b: Box) => area(a) + area(b) - inter(a, b);
export const iou = (a: Box, b: Box) => inter(a, b) / union(a, b);
export const hull = (a: Box, b: Box): Box => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
/** Generalized IoU: IoU minus the share of the enclosing box that neither box covers. */
export const giou = (a: Box, b: Box) => iou(a, b) - (area(hull(a, b)) - union(a, b)) / area(hull(a, b));
export const l1 = (a: Box, b: Box) => { const p = cxcywh(a), q = cxcywh(b); return p.reduce((s, v, i) => s + Math.abs(v - q[i]), 0); };
/** DETR paper: λ_L1 = 5, λ_iou = 2. */
export const LAMBDA_L1 = 5, LAMBDA_IOU = 2;
export const NONE_WEIGHT = 0.1;                        // DETR paper: the log-probability term of ∅ is down-weighted by a factor 10

/** One answer: its class (0..3) and box; `name` tells the two plates apart. */
export type GtItem = { cls: number; box: Box; name: string };
export const GT_ONE: GtItem[] = [
  { cls: 0, box: GT_BOWL, name: "bowl" }, { cls: 1, box: GT_PLATE, name: "plate" }, { cls: 2, box: GT_RICE, name: "rice" }, { cls: 3, box: GT_SPOON, name: "spoon" },
];
export const GT_TWO: GtItem[] = [
  { cls: 0, box: GT_BOWL, name: "bowl" }, { cls: 1, box: GT_PLATE, name: "plate1" }, { cls: 1, box: GT_PLATE2, name: "plate2" },
  { cls: 2, box: GT_RICE, name: "rice" }, { cls: 3, box: GT_SPOON, name: "spoon" },
];

/** L_match = −p̂(c) + λ_L1·‖b − b̂‖₁ + λ_iou·(1 − GIoU), for one slot and one answer. */
export function cost(s: SlotOut, g: GtItem) {
  const prob = s.p[g.cls], L1 = l1(s.box, g.box), G = giou(s.box, g.box);
  return { prob, L1, G, total: -prob + LAMBDA_L1 * L1 + LAMBDA_IOU * (1 - G) };
}
export const costMatrix = (slots: SlotOut[], gts: GtItem[]) => slots.map((s) => gts.map((g) => cost(s, g)));

/** Best one-to-one assignment by trying every one (6·5·4·3 = 360 or 6·5·4·3·2 = 720 ways). The Hungarian algorithm finds
 *  the same minimum without listing them. Returns, for each answer, the slot it goes to. */
export function bestAssign(C: number[][]): { pick: number[]; total: number; tried: number } {
  const n = C.length, m = C[0].length;
  let best: number[] = [], bestT = Infinity, tried = 0;
  const go = (j: number, used: Set<number>, cur: number[], t: number) => {
    if (j === m) { tried++; if (t < bestT - 1e-12) { bestT = t; best = [...cur]; } return; }
    for (let i = 0; i < n; i++) if (!used.has(i)) { used.add(i); cur.push(i); go(j + 1, used, cur, t + C[i][j]); cur.pop(); used.delete(i); }
  };
  go(0, new Set(), [], 0);
  return { pick: best, total: bestT, tried };
}
/** Each answer takes its own cheapest slot, ignoring the others (can give one slot two answers). */
export const greedy = (C: number[][]) => C[0].map((_, j) => C.map((row) => row[j]).reduce((bi, v, i, col) => (v < col[bi] ? i : bi), 0));

/** Slot outputs at one moment during training (hand-set). Slot 2 says "뚝배기" more strongly than slot 1 but its box is
 *  worse, like cell B against cell A in the YOLO chapter. In the two-plate picture slot 6 has drifted onto both plates. */
export const MID_ONE: SlotOut[] = [
  { p: [0.55, 0.03, 0.02, 0.02, 0.38], box: [...YOLO_A] as Box },
  { p: [0.6, 0.03, 0.02, 0.02, 0.33], box: [...YOLO_B] as Box },
  { p: [0.05, 0.5, 0.03, 0.02, 0.4], box: [130, 22, 220, 118] },
  { p: [0.05, 0.03, 0.5, 0.02, 0.4], box: [140, 132, 224, 218] },
  { p: [0.05, 0.03, 0.05, 0.4, 0.47], box: [218, 60, 252, 230] },
  { p: [0.1, 0.15, 0.03, 0.02, 0.7], box: [112, 4, 188, 56] },
];
export const MID_TWO: SlotOut[] = [
  ...MID_ONE.slice(0, 5),
  { p: [0.05, 0.3, 0.02, 0.02, 0.61], box: [116, 8, 214, 108] },
];

export type Target = { cls: number; box?: Box; gt?: number };
/** Targets from an assignment: matched slots get the answer's class and box, the rest get ∅ and no box. */
export function targets(n: number, gts: GtItem[], pick: number[]): Target[] {
  const t: Target[] = Array.from({ length: n }, () => ({ cls: NONE }));
  pick.forEach((slot, j) => { t[slot] = { cls: gts[j].cls, box: gts[j].box, gt: j }; });
  return t;
}
/** Hungarian loss terms per slot: class −w·log p̂(c) (w = 0.1 for ∅) and, for matched slots, the box term. */
export function lossTerms(slots: SlotOut[], t: Target[]) {
  return slots.map((s, i) => {
    const w = t[i].cls === NONE ? NONE_WEIGHT : 1;
    const cls = -w * Math.log(s.p[t[i].cls]);
    const bx = t[i].box ? LAMBDA_L1 * l1(s.box, t[i].box) + LAMBDA_IOU * (1 - giou(s.box, t[i].box)) : 0;
    return { cls, box: bx, total: cls + bx };
  });
}
export const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
/** Fixed order instead of matching: slot k gets the k-th answer of the answer sheet, the rest ∅. */
export const fixedPick = (m: number) => Array.from({ length: m }, (_, j) => j);
/** Total loss for one assignment rule and one answer-sheet order. */
export function totalLoss(slots: SlotOut[], gts: GtItem[], rule: "match" | "fixed") {
  const pick = rule === "fixed" ? fixedPick(gts.length) : bestAssign(costMatrix(slots, gts).map((r) => r.map((c) => c.total))).pick;
  const t = targets(slots.length, gts, pick), terms = lossTerms(slots, t);
  return { pick, t, terms, total: sum(terms.map((x) => x.total)) };
}

/* ---- 05 · slots reading each other (decoder self-attention) ---- */

/** Toy self-attention among the six slots after layer 1: each slot's vector is what it gathered (four dish shares) scaled
 *  by SELF_GAIN, next to its query's position vector (scaled by SELF_POS). Q = K = that vector. */
export const SELF_GAIN = 4, SELF_POS = 1;
export const slotVec = (q: Query, out: number[]) => [...out.map((v) => SELF_GAIN * v), ...pe(q.u, q.v).map((v) => SELF_POS * v)];
export function selfAttn(two = false) {
  const l1o = layer1(two);
  const V = QUERIES.map((q, i) => slotVec(q, l1o[i].out));
  const scores = V.map((a) => V.map((b) => dot(a, b) / Math.sqrt(V[0].length)));
  return { V, scores, share: scores.map(softmax) };
}
/** Layer-2 outputs, hand-set as a trained model might give them: slot 2 now says ∅; slot 6 takes the second plate. */
export const LAYER2_ONE = FINAL_ONE;
export const LAYER2_TWO = FINAL_TWO;

/* ---- 06 · what it cost: uniform reading at the start, token counts, small objects ---- */

/** At initialisation the query reads every token almost equally (Deformable DETR paper). Toy: exactly equal. */
export function uniformRead(n = TOK) {
  const toks = tokens(n), k = toks.length;
  const out = [0, 1, 2, 3].map((d) => sum(toks.map((t) => t.sh[d])) / k);
  return { share: 1 / k, out, p: classHead(out) };
}
export const maxShare = (m: number[][]) => Math.max(...m.flat());
/** Entries of one encoder self-attention table (every token against every token), per head and layer. */
export const tableEntries = (tokensN: number) => tokensN * tokensN;
/** DETR paper: shortest side at most 800, longest at most 1333 (input resize). Tokens at stride s for that size. */
export const BIG = { h: 800, w: 1333 };
export const tokensAt = (s: number) => Math.ceil(BIG.h / s) * Math.ceil(BIG.w / s);
/** Tokens over several maps of that big picture (Deformable DETR: strides 8, 16, 32 and a fourth map at 64). */
export const tokensMulti = (strides: number[]) => sum(strides.map(tokensAt));
/** Points one query reads in Deformable DETR: M heads × L maps × K points. */
export const pointsPerQuery = (M = 8, L = 4, K = 4) => M * L * K;
/** DETR paper: encoder self-attention costs O(d²HW + d(HW)²). With d = 256. */
export const D_MODEL = 256;
export const encCost = (hw: number, d = D_MODEL) => ({ lin: d * d * hw, quad: d * hw * hw });

/* ---- 07 · Deformable DETR: a reference point and four sampled points instead of every token ---- */

/** Bilinear read of an n × n map at picture point (x, y), cell centres at (c + 0.5)·s. */
export function bilinear(m: number[][], x: number, y: number) {
  const n = m.length, s = IMG / n;
  const gx = Math.min(n - 1, Math.max(0, x / s - 0.5)), gy = Math.min(n - 1, Math.max(0, y / s - 0.5));
  const x0 = Math.floor(gx), y0 = Math.floor(gy), x1 = Math.min(n - 1, x0 + 1), y1 = Math.min(n - 1, y0 + 1), fx = gx - x0, fy = gy - y0;
  return m[y0][x0] * (1 - fx) * (1 - fy) + m[y0][x1] * fx * (1 - fy) + m[y1][x0] * (1 - fx) * fy + m[y1][x1] * fx * fy;
}
/** Slot 1's reference point and four sampling offsets with their attention logits, hand-set. */
export const REF = { x: 80, y: 128 };
export const OFFSETS: { dx: number; dy: number; logit: number }[] = [
  { dx: -28, dy: -40, logit: 0.6 },   // up to the upper left rim
  { dx: 6, dy: -14, logit: 1.0 },     // the soup
  { dx: -44, dy: 22, logit: 0.8 },    // the left handle side
  { dx: 30, dy: 48, logit: 0.2 },     // the lower rim
];
export const K_POINTS = OFFSETS.length;                 // Deformable DETR: K = 4 points per head (and per level), M = 8 heads
export type Offset = { dx: number; dy: number; logit: number };
/** Four sampled points around a reference point (07); the reference and offsets can be moved in the essay figure. */
export function deformAt(ref: { x: number; y: number } = REF, offs: Offset[] = OFFSETS, n = TOK) {
  const maps = shareMaps(n);
  const w = softmax(offs.map((o) => o.logit));
  const pts = offs.map((o, k) => {
    const x = Math.min(IMG, Math.max(0, ref.x + o.dx)), y = Math.min(IMG, Math.max(0, ref.y + o.dy));
    return { x, y, w: w[k], sh: [0, 1, 2, 3].map((d) => bilinear(maps[d], x, y)) };
  });
  const out = [0, 1, 2, 3].map((d) => sum(pts.map((p) => p.w * p.sh[d])));
  return { pts, out, p: classHead(out) };
}
export const deformRead = (n = TOK) => deformAt(REF, OFFSETS, n);
/** The four token centres a bilinear read at (x, y) mixes, with their weights (they sum to 1). */
export function bilinearTaps(n: number, x: number, y: number) {
  const s = IMG / n;
  const gx = Math.min(n - 1, Math.max(0, x / s - 0.5)), gy = Math.min(n - 1, Math.max(0, y / s - 0.5));
  const x0 = Math.floor(gx), y0 = Math.floor(gy), x1 = Math.min(n - 1, x0 + 1), y1 = Math.min(n - 1, y0 + 1), fx = gx - x0, fy = gy - y0;
  return [
    { r: y0, c: x0, w: (1 - fx) * (1 - fy) }, { r: y0, c: x1, w: fx * (1 - fy) },
    { r: y1, c: x0, w: (1 - fx) * fy }, { r: y1, c: x1, w: fx * fy },
  ].filter((q, i, a) => q.w > 1e-9 && a.findIndex((o) => o.r === q.r && o.c === q.c) === i);
}
/** Reads per query and in the whole encoder (every token is a query there), dense versus four points. */
export const reads = (tokensN: number, k = K_POINTS) => ({ denseQuery: tokensN, deformQuery: k, denseEnc: tokensN * tokensN, deformEnc: tokensN * k });

/* ---- 08 · DINO's noised boxes, RT-DETR's encoder ---- */

/** Toy multi-scale maps of the 256 px picture: strides 8, 16, 32. */
export const SCALES = [{ name: "S3", stride: 8 }, { name: "S4", stride: 16 }, { name: "S5", stride: 32 }].map((s) => ({ ...s, n: (IMG / s.stride) ** 2 }));
export const allScaleTokens = sum(SCALES.map((s) => s.n));

/* ---- 09 · source-free adaptation (FRANCK): pseudo-labels from a teacher, matching the student's slots to them ---- */

/** Teacher outputs on the foggy picture (weak augmentation), hand-set. Kept as pseudo-labels if the best dish clears 0.3. */
export const PSEUDO_THR = 0.3;                         // FRANCK paper: confidence threshold 0.3
export const TEACHER: SlotOut[] = [
  { p: [0.62, 0.02, 0.01, 0.01, 0.34], box: [11, 62, 148, 193] },
  { p: [0.21, 0.01, 0.01, 0.01, 0.76], box: [14, 64, 134, 182] },
  { p: [0.02, 0.66, 0.01, 0.01, 0.3], box: [135, 29, 217, 112] },
  { p: [0.02, 0.01, 0.6, 0.01, 0.36], box: [145, 138, 220, 212] },
  { p: [0.02, 0.02, 0.03, 0.41, 0.52], box: [221, 68, 249, 222] },
  { p: [0.03, 0.12, 0.01, 0.01, 0.83], box: [112, 4, 188, 52] },
];
/** Student outputs on the strongly augmented foggy picture, hand-set: slot 2 a weak duplicate of the 뚝배기, slot 6 calls a
 *  patch of bare table "plate". */
export const STUDENT: SlotOut[] = [
  { p: [0.48, 0.02, 0.01, 0.01, 0.48], box: [8, 60, 150, 192] },
  { p: [0.36, 0.01, 0.01, 0.01, 0.61], box: [14, 64, 134, 184] },
  { p: [0.03, 0.5, 0.01, 0.01, 0.45], box: [134, 27, 219, 114] },
  { p: [0.03, 0.01, 0.47, 0.01, 0.48], box: [143, 136, 222, 215] },
  { p: [0.02, 0.02, 0.03, 0.33, 0.6], box: [220, 66, 251, 225] },
  { p: [0.03, 0.34, 0.02, 0.01, 0.6], box: [112, 4, 188, 56] },
];
/** Best dish of a slot (ignoring ∅) and its probability. */
export const topDish = (p: number[]) => { const k = argmax(p.slice(0, N_DISH)); return { k, v: p[k] }; };
export function pseudoLabels(thr = PSEUDO_THR): GtItem[] {
  const out: GtItem[] = [];
  TEACHER.forEach((s) => { const { k, v } = topDish(s.p); if (v > thr) out.push({ cls: k, box: s.box, name: CLASSES[k] }); });
  return out;
}
/** Bank of a student slot: a dish index 0..3, or 4 for the background bank. */
export type Bank = number;
export const BG_BANK = 4;
/** Which bank each student slot's feature goes to: by matching to the pseudo-labels (FRANCK's CMMB) or by the student's
 *  own confidence above a threshold (the alternative the paper compares against). */
export function banks(rule: "match" | "thr", thr = PSEUDO_THR, teacherThr = PSEUDO_THR): Bank[] {
  if (rule === "thr") return STUDENT.map((s) => { const { k, v } = topDish(s.p); return v > thr ? k : BG_BANK; });
  const pl = pseudoLabels(teacherThr), b: Bank[] = STUDENT.map(() => BG_BANK);
  if (!pl.length) return b;
  const { pick } = bestAssign(costMatrix(STUDENT, pl).map((r) => r.map((c) => c.total)));
  pick.forEach((slot, j) => { b[slot] = pl[j].cls; });
  return b;
}

/* ---- published numbers ---- */

/** DETR (Carion et al., ECCV 2020, arXiv 2005.12872). Table 1, COCO val. GFLOPs, FPS, params (M), AP, AP_S, AP_L. */
export const DETR_T1 = {
  "Faster RCNN-FPN+": { gflops: 180, fps: 26, params: 42, ap: 42.0, aps: 26.6, apl: 53.4 },
  DETR: { gflops: 86, fps: 28, params: 41, ap: 42.0, aps: 20.5, apl: 61.1 },
  "DETR-DC5": { gflops: 187, fps: 12, params: 41, ap: 43.3, aps: 22.5, apl: 61.1 },
};
/** DETR: N = 100 slots; 300-epoch ablation schedule on 16 V100 takes 3 days; 500 epochs for the main comparison;
 *  the Faster R-CNN+ baselines use the 9x schedule (about 109 epochs). */
export const DETR_FACTS = { N: 100, epochsAbl: 300, days: 3, gpus: 16, epochsMain: 500, frcnnPlusEpochs: 109, d: 256, layers: 6 };
/** DETR Table 2: encoder layers 0 vs 6 (AP 36.7 vs 40.6, AP_L 54.2 vs 60.2). */
export const DETR_ENC = { l0: { ap: 36.7, apl: 54.2 }, l6: { ap: 40.6, apl: 60.2 } };
/** DETR Sec. 4.2: AP improves +8.2 (AP) / +9.5 (AP50) from the first to the last decoder layer. */
export const DETR_DEC = { ap: 8.2, ap50: 9.5 };
/** DETR loss ablation: class + ℓ1 + GIoU 40.6; without GIoU 35.8; without ℓ1 39.9. */
export const DETR_LOSS = { all: 40.6, noGiou: 35.8, noL1: 39.9 };
/** Deformable DETR (Zhu et al., ICLR 2021, arXiv 2010.04159). Table 1, COCO val, FPS on V100. */
export const DEFORM_T1 = {
  DETR: { epochs: 500, ap: 42.0, aps: 20.5, gpuh: 2000, fps: 28, gflops: 86 },
  "DETR-DC5 (50)": { epochs: 50, ap: 35.3, aps: 15.2, gpuh: 700, fps: 12, gflops: 187 },
  "Deformable DETR": { epochs: 50, ap: 43.8, aps: 26.4, gpuh: 325, fps: 19, gflops: 173 },
};
export const DEFORM_FACTS = { M: 8, K: 4, queries: 300 };
/** DINO (Zhang et al., ICLR 2023, arXiv 2203.03605), ResNet-50, 5 scales: 49.4 AP at 12 epochs, 51.3 at 24; 900 queries. */
export const DINO_FACTS = { ap12: 49.4, ap24: 51.3, queries: 900 };
/** RT-DETR (Zhao et al., CVPR 2024, arXiv 2304.08069): R50 53.1 AP 108 FPS, R101 54.3 AP 74 FPS on T4; top 300 queries;
 *  the encoder of Deformable DETR is 49% of GFLOPs for 11% of AP (cited from Lin et al.). */
export const RTDETR_FACTS = { r50: { ap: 53.1, fps: 108 }, r101: { ap: 54.3, fps: 74 }, queries: 300, encFlops: 49, encAp: 11 };
/** YOLOv10 Table 1 (copied from yolo-math.ts V10_TABLE1): COCO val, T4 TensorRT FP16, batch 1. */
export const V10_VS = { rt18: { ap: 46.5, lat: 4.58 }, v10s: { ap: 46.3, lat: 2.49 } };
/** FRANCK (Yao et al., IEEE TIP, arXiv 2510.11090), Cityscapes to Foggy Cityscapes, mAP at IoU 0.5. */
export const FRANCK = { ours: 44.9, sourceOnly: 29.6, thr: [43.7, 44.4, 44.3], thrAt: [0.3, 0.6, 0.8], noisy: { thr: 42.1, match: 43.3 }, bank: 100, tau: 0.07 };

/* ---- essay figures: what the reader can move ---- */

/** Layer-1 outputs as slots: the cross-attention probabilities of 03 with the hand-set layer-1 boxes (05). */
export const layer1Slots = (two = false): SlotOut[] => layer1(two).map((r, i) => ({ p: [...r.p], box: LAYER1_BOX[i] }));

/** Self-attention among the slots that are present (05). Absent slots get 0 and read nothing; with `on` false every slot
 *  reads only itself. Rows: the reading slot. */
export function selfAttnAmong(present: boolean[], on = true, two = false) {
  const l1o = layer1(two);
  const V = QUERIES.map((q, i) => slotVec(q, l1o[i].out));
  return V.map((a, i) => {
    const row = V.map(() => 0);
    if (!present[i]) return row;
    if (!on) { row[i] = 1; return row; }
    const idx = V.map((_, k) => k).filter((k) => present[k]);
    const w = softmax(idx.map((k) => dot(a, V[k]) / Math.sqrt(a.length)));
    idx.forEach((k, j) => { row[k] = w[j]; });
    return row;
  });
}

/** Best one-to-one matching over the slots that are present; `pick[j]` is the slot (index in the full list) answer j gets. */
export function matchAmong(slots: SlotOut[], gts: GtItem[], present: boolean[] = slots.map(() => true)) {
  const idx = slots.map((_, i) => i).filter((i) => present[i]);
  const r = bestAssign(costMatrix(idx.map((i) => slots[i]), gts).map((row) => row.map((c) => c.total)));
  return { pick: r.pick.map((j) => idx[j]), total: r.total };
}

/** NMS over the slots whose top class is not ∅: highest probability first; a box goes when its IoU with a kept box of the
 *  same class exceeds `thr`. */
export function nmsSlots(slots: SlotOut[], thr: number) {
  const live = slots.map((s, i) => ({ i, k: argmax(s.p), v: Math.max(...s.p) })).filter((o) => o.k < NONE).sort((a, b) => b.v - a.v);
  const kept: number[] = [], removed: number[] = [];
  live.forEach((o) => {
    if (kept.some((j) => argmax(slots[j].p) === o.k && iou(slots[j].box, slots[o.i].box) > thr)) removed.push(o.i);
    else kept.push(o.i);
  });
  return { kept, removed };
}

/** The answer boxes read against the answer sheet at IoU 0.5, highest probability first; each answer is found once. */
export function evalBoxes(slots: SlotOut[], keep: number[], gts: GtItem[], thr = 0.5) {
  const used = gts.map(() => false), hit: number[] = [], extra: number[] = [];
  [...keep].sort((a, b) => Math.max(...slots[b].p) - Math.max(...slots[a].p)).forEach((i) => {
    const k = argmax(slots[i].p);
    let best = -1, bv = thr;
    gts.forEach((g, j) => { const v = iou(slots[i].box, g.box); if (k === g.cls && !used[j] && v >= bv) { best = j; bv = v; } });
    if (best >= 0) { used[best] = true; hit.push(i); } else extra.push(i);
  });
  return { hit, extra, missed: used.filter((u) => !u).length };
}

/** DINO-style noised copy of an answer box (08): noise of size n moves corner coordinate i by n·DN_LAMBDA·dir[i] times half
 *  the box's width or height. The directions have largest |dir| = 1, so the noise size is n. Positive below 1 (λ1),
 *  negative from 1 up to 2 (λ2). Hand-set. */
export const DN_LAMBDA = 0.4;
export const DN_DIRS: number[][] = [[-0.7, 0.85, 0.55, -1], [0.9, -0.6, 1, 0.75], [-1, -0.8, -0.45, 0.6], [0.6, 1, -0.8, 0.5]];
export function dnBox(n: number, dir: number[], g: Box = GT_BOWL): Box {
  const hw = (g[2] - g[0]) / 2, hh = (g[3] - g[1]) / 2, k = n * DN_LAMBDA;
  return [g[0] + k * dir[0] * hw, g[1] + k * dir[1] * hh, g[2] + k * dir[2] * hw, g[3] + k * dir[3] * hh];
}
export const DN_L1 = 1, DN_L2 = 2;

/** Query-key pairs one attention head computes over N tokens: every token against every token, or K points each. */
export const densePairs = (N: number) => N * N;
export const deformPairs = (N: number, points: number) => N * points;
/** The stops of the 07 count figure: one map of the 800 × 1333 picture at stride 64, 32, 16, 8, then Deformable DETR's four
 *  maps (strides 8, 16, 32, 64) with four points on each. */
export const COUNT_STOPS = [
  ...[64, 32, 16, 8].map((s) => ({ key: String(s), N: tokensAt(s), points: K_POINTS })),
  { key: "4", N: tokensMulti([8, 16, 32, 64]), points: K_POINTS * 4 },
];
/** RT-DETR's choice on the toy picture (08): which maps' tokens attend to each other. */
export const scaleTable = (on: boolean[]) => sum(SCALES.map((s, i) => (on[i] ? s.n : 0))) ** 2;
