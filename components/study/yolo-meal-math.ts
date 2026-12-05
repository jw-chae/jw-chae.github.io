/** Arithmetic behind the YOLO study scenes on the 국밥 table photo (public/study/gukbap-table.webp, 256 × 256): a 4 × 4 grid
 *  of 64 px cells over 뚝배기, 깍두기 접시, 밥공기 and 숟가락, IoU and NMS by hand, and the two label assignments of YOLOv10.
 *  The answer boxes are meal-parts.json's `boxes`. In the "접시 두 장" picture a second plate sits under the first, 8 px left
 *  and 12 px up (yolo-fig-kit.ts draws it). Every model output (cell boxes, scores) is hand-set for the explanation; the
 *  published YOLOv10 tables stay in yolo-math.ts. Import-free so node can run it. */

export type Box = [number, number, number, number];   // x1, y1, x2, y2 in picture pixels

export const IMG = 256, GRID = 4, CELL = IMG / GRID;

export const area = (b: Box) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
export const interBox = (a: Box, b: Box): Box => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
export const inter = (a: Box, b: Box) => area(interBox(a, b));
export const union = (a: Box, b: Box) => area(a) + area(b) - inter(a, b);
export const iou = (a: Box, b: Box) => inter(a, b) / union(a, b);
export const center = (r: number, c: number): [number, number] => [c * CELL + CELL / 2, r * CELL + CELL / 2];
export const inside = (p: [number, number], b: Box) => p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3];
export const boxCenter = (b: Box): [number, number] => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
export const cellOf = (p: [number, number]): [number, number] => [Math.floor(p[1] / CELL), Math.floor(p[0] / CELL)];

/* ---- the picture: what the answer sheet says is there ---- */

/** Classes in this order: 뚝배기, 접시 (the 깍두기 접시), 밥공기, 숟가락. */
export const DISHES = ["bowl", "plate", "rice", "spoon"] as const;
export type Dish = 0 | 1 | 2 | 3;
/** Answer boxes, meal-parts.json `boxes`. */
export const GT_BOWL: Box = [10, 61, 148, 194];
export const GT_PLATE: Box = [136, 29, 217, 112];
export const GT_RICE: Box = [145, 138, 220, 213];
export const GT_SPOON: Box = [222, 68, 249, 223];
export const GT: Box[] = [GT_BOWL, GT_PLATE, GT_RICE, GT_SPOON];
/** The second plate of the two-plate picture: a copy of the first, 8 px left and 12 px up, tucked under it. */
export const PLATE2_SHIFT = { dx: -8, dy: -12 };
export const GT_PLATE2: Box = [GT_PLATE[0] + PLATE2_SHIFT.dx, GT_PLATE[1] + PLATE2_SHIFT.dy, GT_PLATE[2] + PLATE2_SHIFT.dx, GT_PLATE[3] + PLATE2_SHIFT.dy];
/** Share of each grid cell covered by the 뚝배기 (row by row), counted from meal-parts.json parts64 (뚝배기, 국물 and 파
 *  cells, 256 of them per grid cell). */
export const BOWL_COVER: number[][] = [
  [0, 0.0039, 0, 0],
  [0.6172, 0.9453, 0.1563, 0],
  [0.6094, 0.9297, 0.1445, 0],
  [0, 0, 0, 0],
];
/** The same count for the plate with its 깍두기. */
export const PLATE_COVER: number[][] = [
  [0, 0, 0.3672, 0.125],
  [0, 0, 0.5586, 0.2031],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];

/* ---- 01 · what one cell writes out (YOLOv1 style: box, objectness, class probabilities given an object) ---- */

/** One cell's output: its box, objectness, and the four class probabilities given an object (they sum to 1). */
export type CellOut = { r: number; c: number; box: Box; obj: number; p: number[] };

/** Row and column of the cells the chapter follows. A to D: the four cells whose centres lie inside the 뚝배기's answer box.
 *  E: the plate's cell, J: the cell above and right of it, which writes a weaker plate box; G: the rice bowl's cell,
 *  H: the spoon's. F is not a cell: it is the box cell (0, 2) writes on the second plate in the two-plate picture. */
export type CellId = "A" | "B" | "C" | "D" | "E" | "G" | "H" | "J";
export const RC: Record<CellId, [number, number]> = { A: [1, 1], B: [2, 1], C: [1, 0], D: [2, 0], E: [1, 2], G: [2, 2], H: [2, 3], J: [0, 3] };
export const idOf = (r: number, c: number): CellId | "" => (Object.keys(RC) as CellId[]).find((k) => RC[k][0] === r && RC[k][1] === c) ?? "";
/** The cell that writes F in the two-plate picture (the second plate's centre falls in it). */
export const F_RC: [number, number] = [0, 2];

/** Hand-set boxes the cells write. A to D sit around the 뚝배기: A (the middle) close to the answer, B (lower middle)
 *  pulled down, C (upper left) pulled up and left, D (lower left) pulled down and left. They are the YOLO cat chapter's
 *  boxes carried onto the 뚝배기 by one stretch and flip, so their IoUs with each other and with the answer stay as they were. */
const BOX_A: Box = [3, 60, 153, 196];
const BOX_B: Box = [21, 72, 134, 209];
const BOX_C: Box = [0, 40, 153, 176];
const BOX_D: Box = [0, 92, 128, 210];
const BOX_E: Box = [133, 26, 215, 112];
const BOX_G: Box = [142, 134, 223, 216];
const BOX_H: Box = [219, 62, 251, 228];
const BOX_J: Box = [143, 14, 228, 100];
export const BOXES: Record<CellId, Box> = { A: BOX_A, B: BOX_B, C: BOX_C, D: BOX_D, E: BOX_E, G: BOX_G, H: BOX_H, J: BOX_J };
/** The box written for the second plate in the two-plate picture (hand-set, close to GT_PLATE2). */
export const BOX_F: Box = [125, 16, 208, 102];
/** Its objectness and class probabilities: plate 0.7, so its plate score is 0.8 × 0.7 = 0.56. */
export const F_OUT = { obj: 0.8, p: [0.05, 0.7, 0.15, 0.1] };

/** Hand-set outputs of all sixteen cells after training. Background cells still write a box; it is small and nobody reads it. */
export const CELLS: CellOut[] = (() => {
  const own: Record<CellId, { obj: number; p: number[] }> = {
    A: { obj: 0.9, p: [0.8, 0.1, 0.05, 0.05] },
    B: { obj: 0.75, p: [0.8, 0.1, 0.06, 0.04] },
    C: { obj: 0.6, p: [0.85, 0.05, 0.05, 0.05] },
    D: { obj: 0.3, p: [0.8, 0.05, 0.1, 0.05] },
    E: { obj: 0.85, p: [0.06, 0.9, 0.02, 0.02] },
    G: { obj: 0.8, p: [0.05, 0.05, 0.85, 0.05] },
    H: { obj: 0.75, p: [0.04, 0.04, 0.04, 0.88] },
    J: { obj: 0.6, p: [0.05, 0.7, 0.05, 0.2] },
  };
  /** Background cells in reading order: (0,0) (0,1) (0,2) (1,3) (3,0) (3,1) (3,2) (3,3). */
  const bg: { obj: number; p: number[] }[] = [
    { obj: 0.04, p: [0.25, 0.25, 0.25, 0.25] }, { obj: 0.05, p: [0.4, 0.3, 0.2, 0.1] }, { obj: 0.08, p: [0.1, 0.6, 0.2, 0.1] },
    { obj: 0.2, p: [0.05, 0.35, 0.1, 0.5] }, { obj: 0.03, p: [0.4, 0.2, 0.3, 0.1] },
    { obj: 0.05, p: [0.5, 0.1, 0.3, 0.1] }, { obj: 0.07, p: [0.1, 0.1, 0.7, 0.1] }, { obj: 0.04, p: [0.1, 0.1, 0.4, 0.4] },
  ];
  const out: CellOut[] = [];
  let k = 0;
  for (let r = 0; r < GRID; r++) for (let c = 0; c < GRID; c++) {
    const [cx, cy] = center(r, c), id = idOf(r, c);
    if (id) out.push({ r, c, box: BOXES[id], ...own[id] });
    else out.push({ r, c, box: [cx - 22, cy - 22, cx + 22, cy + 22], ...bg[k++] });
  }
  return out;
})();
export const cellAt = (r: number, c: number) => CELLS[r * GRID + c];
/** The class a cell's best probability names. */
export const topClass = (o: { p: number[] }) => o.p.indexOf(Math.max(...o.p)) as Dish;
/** Class-specific score at test time: objectness times the class probability given an object. */
export const scoreOf = (o: { obj: number; p: number[] }, cls: Dish) => o.obj * o.p[cls];

/* ---- 02 · IoU by hand and NMS step by step ---- */

export type Cand = { id: string; box: Box; score: number; cls: Dish };
export const SCORE_MIN = 0.3;          // hand-set: candidates must score above this before NMS
const candOf = (id: CellId, cls: Dish): Cand => ({ id, box: BOXES[id], score: scoreOf(cellAt(...RC[id]), cls), cls });
/** All candidate boxes of the one-plate picture before the score cut: four on the 뚝배기, two on the plate, one each on the
 *  rice bowl and the spoon. */
export const CANDS_ONE: Cand[] = [candOf("A", 0), candOf("B", 0), candOf("C", 0), candOf("D", 0), candOf("E", 1), candOf("J", 1), candOf("G", 2), candOf("H", 3)];
/** The two-plate picture: the same boxes plus F on the second plate. */
export const CAND_F: Cand = { id: "F", box: BOX_F, score: scoreOf(F_OUT, 1), cls: 1 };
export const CANDS_TWO: Cand[] = [...CANDS_ONE.slice(0, 4), CAND_F, ...CANDS_ONE.slice(4)];

export type NmsStep = { keep: string; removed: { id: string; iou: number }[]; spared: { id: string; iou: number }[] };
export type NmsRun = { sorted: Cand[]; steps: NmsStep[]; kept: string[]; comparisons: number };

/** Greedy NMS within each class: take the highest score, drop every remaining box of its class whose IoU with it exceeds
 *  the threshold, repeat. One threshold for all classes. */
export function nms(cands: Cand[], thr: number): NmsRun {
  const sorted = cands.filter((c) => c.score > SCORE_MIN).sort((a, b) => b.score - a.score);
  let left = [...sorted];
  const steps: NmsStep[] = [], kept: string[] = [];
  let comparisons = 0;
  while (left.length) {
    const top = left[0];
    kept.push(top.id);
    const rest = left.slice(1).filter((c) => c.cls === top.cls);
    const other = left.slice(1).filter((c) => c.cls !== top.cls);
    const removed: NmsStep["removed"] = [], spared: NmsStep["spared"] = [];
    rest.forEach((c) => {
      const v = iou(top.box, c.box);
      comparisons++;
      (v > thr ? removed : spared).push({ id: c.id, iou: v });
    });
    steps.push({ keep: top.id, removed, spared });
    const gone = new Set(removed.map((x) => x.id));
    left = [...rest.filter((c) => !gone.has(c.id)), ...other].sort((a, b) => b.score - a.score);
  }
  return { sorted, steps, kept, comparisons };
}

/* ---- 03 · training: which cells are told "this is the 뚝배기" ---- */

/** One moment during training: the 뚝배기 score each of the four cells gives now (hand-set), and its box. */
export const TRAIN_P = { A: 0.25, B: 0.9, C: 0.3, D: 0.2 };
export const TRAIN_IDS = ["A", "B", "C", "D"] as const;
export type TrainId = (typeof TRAIN_IDS)[number];
export const TOPK = 3;                 // hand-set number of positives for one-to-many in this example
export const ALPHA = 0.5, BETA = 6;    // YOLOv10 paper: α_o2m = 0.5, β_o2m = 6.0, taken from YOLOv8

/** s: is the cell's centre (its anchor point) inside the 뚝배기's answer box? */
export const spatial = (id: TrainId) => (inside(center(...RC[id]), GT_BOWL) ? 1 : 0);
export const trainIou = (id: TrainId) => iou(BOXES[id], GT_BOWL);
/** YOLOv10 Eq. 1: m(α, β) = s · p^α · IoU^β */
export const metric = (id: TrainId, a = ALPHA, b = BETA) => spatial(id) * TRAIN_P[id] ** a * trainIou(id) ** b;
export const rankBy = (a: number, b: number) => [...TRAIN_IDS].sort((x, y) => metric(y, a, b) - metric(x, a, b));

/** u*: the largest IoU any prediction has with the 뚝배기. */
export const U_STAR = Math.max(...TRAIN_IDS.map(trainIou));

export type Assign = { pos: TrainId[]; target: Record<TrainId, number> };
/** One-to-many: the top-k cells by the metric are positives; target t_j = u* · m_j / m*. Others get 0. */
export function assignO2M(a = ALPHA, b = BETA, k = TOPK): Assign {
  const order = rankBy(a, b), pos = order.slice(0, k), mStar = metric(order[0], a, b);
  const target = { A: 0, B: 0, C: 0, D: 0 } as Record<TrainId, number>;
  pos.forEach((id) => { target[id] = (U_STAR * metric(id, a, b)) / mStar; });
  return { pos, target };
}
/** One-to-one: only the single best cell is a positive and its target is u*. */
export function assignO2O(a = ALPHA, b = BETA): Assign {
  const best = rankBy(a, b)[0];
  const target = { A: 0, B: 0, C: 0, D: 0 } as Record<TrainId, number>;
  target[best] = U_STAR;
  return { pos: [best], target };
}
/** YOLOv10 Eq. 2: the supervision gap A = t_o2o,i − 1(i∈Ω)·t_o2m,i + Σ_{k∈Ω\{i}} t_o2m,k */
export function gap(o2m: Assign, o2o: Assign): number {
  const i = o2o.pos[0];
  const inOmega = o2m.pos.includes(i);
  return o2o.target[i] - (inOmega ? o2m.target[i] : 0) + o2m.pos.filter((k) => k !== i).reduce((s, k) => s + o2m.target[k], 0);
}

/* ---- 04 · inference with only the one-to-one head (its scores are hand-set to show what it was trained to do) ---- */

export const SHOWN: CellId[] = ["A", "B", "C", "D", "E", "J", "G", "H"];
export const O2O_SCORE: Record<CellId, number> = { A: 0.7, B: 0.12, C: 0.07, D: 0.04, E: 0.74, J: 0.06, G: 0.66, H: 0.62 };
export const O2M_SCORE = Object.fromEntries(SHOWN.map((k) => [k, scoreOf(cellAt(...RC[k]), topClass(cellAt(...RC[k])))])) as Record<CellId, number>;
/** The class each followed cell writes. */
export const CLS_OF = Object.fromEntries(SHOWN.map((k) => [k, topClass(cellAt(...RC[k]))])) as Record<CellId, Dish>;

/** Row-major index of each followed cell, and of the top-left table cell used as "background" in 01. */
export const IDX = Object.fromEntries([...SHOWN.map((k) => [k, RC[k][0] * GRID + RC[k][1]]), ["bg", 0]]) as Record<CellId | "bg", number>;
