/** Arithmetic behind the U-Net study scenes. Every picture is computed from these functions. No imports, so node can run it. */

export type Grid = { n: number; d: number[] };
const grid = (n: number, f: (r: number, c: number) => number): Grid => {
  const d = new Array<number>(n * n);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) d[r * n + c] = f(r, c);
  return { n, d };
};

export const UN = 24;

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

/** Ground truth: a round "cell" with a thin arm, on a 24×24 grid. */
export const TRUTH: Grid = grid(UN, (r, c) => {
  const body = ((r - 11.5) / 6.2) ** 2 + ((c - 9.5) / 5.4) ** 2 <= 1;
  const arm = r >= 10 && r <= 11 && c >= 14 && c <= 21;
  return body || arm ? 1 : 0;
});

/** Isolated bright specks in the background: at most one per 4×4 block, never touching the cell. */
export const SPECKS: [number, number][] = [[1, 2], [2, 13], [1, 21], [2, 17], [6, 1], [17, 20], [21, 3], [22, 12], [19, 17], [17, 1], [21, 22], [3, 7]];

/** The noisy photograph the network would see. */
export const PHOTO: Grid = (() => {
  const r = mulberry(31);
  const g = grid(UN, (y, x) => Math.min(1, Math.max(0, 0.14 + 0.72 * TRUTH.d[y * UN + x] + (r() - 0.5) * 0.14)));
  for (const [y, x] of SPECKS) g.d[y * UN + x] = 0.92;
  return g;
})();

export const threshold = (g: Grid, t = 0.5): Grid => ({ n: g.n, d: g.d.map((v) => (v > t ? 1 : 0)) });

/** Intersection over union of two binary masks. */
export function iou(a: Grid, b: Grid): number {
  let inter = 0, uni = 0;
  for (let i = 0; i < a.d.length; i++) {
    if (a.d[i] && b.d[i]) inter++;
    if (a.d[i] || b.d[i]) uni++;
  }
  return uni ? inter / uni : 1;
}

/** Mean brightness of the k×k patch centred on (r, c), clipped at the picture's edge. */
export function patchMean(img: Grid, k: number, r: number, c: number): number {
  const h = (k - 1) / 2, n = img.n;
  let s = 0, m = 0;
  for (let u = -h; u <= h; u++) for (let v = -h; v <= h; v++) {
    const y = r + u, x = c + v;
    if (y >= 0 && x >= 0 && y < n && x < n) { s += img.d[y * n + x]; m++; }
  }
  return s / m;
}

/** Scene 1: classify every pixel from the mean brightness of the k×k patch around it. */
export const patchPredict = (img: Grid, k: number): Grid => grid(img.n, (r, c) => (patchMean(img, k, r, c) > 0.5 ? 1 : 0));

/** The two pixels the patch scene follows: one on the thin arm (cell) and one noise speck (background). */
export const PATCH_PICKS: { arm: [number, number]; speck: [number, number] } = { arm: [10, 18], speck: [2, 13] };

export function avgPool(g: Grid): Grid {
  const n = g.n / 2;
  return grid(n, (r, c) => (g.d[2 * r * g.n + 2 * c] + g.d[2 * r * g.n + 2 * c + 1] + g.d[(2 * r + 1) * g.n + 2 * c] + g.d[(2 * r + 1) * g.n + 2 * c + 1]) / 4);
}

export const nearestUp = (g: Grid, factor: number): Grid => grid(g.n * factor, (r, c) => g.d[Math.floor(r / factor) * g.n + Math.floor(c / factor)]);

/**
 * Scene 2's mask: the owner's whole cat (public/study/cat-square.png, 512×512) as 32×32 blocks of 16×16 px, 1 where more than half
 * of the block lies inside the cat's outline. The outside is the flood fill from the image border over pixels within 40
 * (|R−r|+|G−g|+|B−b|, 0–255 scale) of the background colour (253, 236, 226). Rows 0–7, columns 11–18 are the crop of U-Net 01–04.
 */
const CAT_ROWS = [
  "00000000000000000000000000000000", "00000000000000000000001000000000", "00000000000000000000011000000000", "00000000000000110000011100000000",
  "00000000000000111101111100000000", "00000000000000111111111100000000", "00000000000000011111111100000000", "00000000000000011111111100000000",
  "00000000000000001111111100000000", "00000000000000001111111000000000", "00000000000000000111111000000000", "00000000000000000111111000000000",
  "00000000000000011111111000000000", "00000000000001111111111100000000", "00000000000011111111111100000000", "00000000000111111111111000000000",
  "00000000000111111111111000000000", "00000000001111111111110000000000", "00000000001111111111110000000000", "00000000001111111111110000000000",
  "00000000011111111111110000000000", "00000000011111111111110000000000", "00000000011111111111110000000000", "00000000011111111111110000000000",
  "00000000011111111111110000000000", "00000000011111111111110000000000", "00000000111111111111110000000000", "00000000111111111111111000000000",
  "00000001111111111111111100000000", "00000001111111111111111000000000", "00000000001111111111000000000000", "00000000000000000000000000000000",
];
export const CAT_N = 32;
export const CAT_MASK: Grid = grid(CAT_N, (r, c) => (CAT_ROWS[r][c] === "1" ? 1 : 0));

/** Scene 2: shrink `depth` times by 2×2 averaging, then blow straight back up. */
export function downThenUp(mask: Grid, depth: number): { small: Grid; back: Grid } {
  let small = mask;
  for (let i = 0; i < depth; i++) small = avgPool(small);
  return { small, back: threshold(nearestUp(small, 2 ** depth)) };
}

/** Scene 3: three ways to double the size of a small map. */
export function bilinearUp(g: Grid): Grid {
  const n = g.n, at = (r: number, c: number) => g.d[Math.min(n - 1, Math.max(0, r)) * n + Math.min(n - 1, Math.max(0, c))];
  return grid(2 * n, (r, c) => {
    const y = (r + 0.5) / 2 - 0.5, x = (c + 0.5) / 2 - 0.5;
    const y0 = Math.floor(y), x0 = Math.floor(x), fy = y - y0, fx = x - x0;
    return at(y0, x0) * (1 - fy) * (1 - fx) + at(y0, x0 + 1) * (1 - fy) * fx + at(y0 + 1, x0) * fy * (1 - fx) + at(y0 + 1, x0 + 1) * fy * fx;
  });
}

/** Transposed convolution, kernel 2×2, stride 2: every input cell stamps value × kernel into its own 2×2 block. */
export const transposedUp = (g: Grid, kernel: number[]): Grid =>
  grid(2 * g.n, (r, c) => g.d[Math.floor(r / 2) * g.n + Math.floor(c / 2)] * kernel[(r % 2) * 2 + (c % 2)]);

/** Scene 3 grows the 4×4 map of U-Net 02 (the cat crop pooled once, from unet-walk-math.ts). Its stamp is hand-set. */
export const STAMP_COPY = [1, 1, 1, 1];
export const STAMP_LEARNED = [1.0, 0.7, 0.7, 0.4];

/** Scene 4: what the decoder gets from below (coarse) and across the bridge (fine), and their combination. */
export function skipFusion(img: Grid): { coarseSmall: Grid; coarse: Grid; fine: Grid; fused: Grid } {
  const coarseSmall = avgPool(avgPool(img));                       // 24 → 6: knows "cell region", not the border
  const coarse = threshold(nearestUp(coarseSmall, 4), 0.26);
  const fine = threshold(img, 0.5);                                 // full resolution: exact border, but specks too
  const n = img.n;
  // a pixel survives if the fine map says "bright" and the coarse map says "cell region" here or in a touching block
  const near = grid(n, (r, c) => {
    for (const [dr, dc] of [[0, 0], [-4, 0], [4, 0], [0, -4], [0, 4]]) {
      const y = r + dr, x = c + dc;
      if (y >= 0 && x >= 0 && y < n && x < n && coarse.d[y * n + x]) return 1;
    }
    return 0;
  });
  return { coarseSmall, coarse, fine, fused: grid(n, (r, c) => (fine.d[r * n + c] && near.d[r * n + c] ? 1 : 0)) };
}

/** Scene 6: elastic deformation. A coarse grid of random pushes, smoothly interpolated, moves image and mask together. */
export const DN = 28;
export const CELLS_TRUTH: Grid = grid(DN, (r, c) => {
  const a = ((r - 9) / 5.5) ** 2 + ((c - 9) / 6.5) ** 2 <= 1;
  const b = ((r - 19) / 5) ** 2 + ((c - 19) / 5.5) ** 2 <= 1;
  return a || b ? 1 : 0;
});
export const CELLS_PHOTO: Grid = (() => {
  const r = mulberry(5);
  return grid(DN, (y, x) => {
    const m = CELLS_TRUTH.d[y * DN + x];
    const lines = y % 7 === 3 || x % 7 === 3 ? 0.1 : 0;            // faint texture so the warp is visible
    return Math.min(1, 0.16 + 0.62 * m + lines + (r() - 0.5) * 0.1);
  });
})();

export type Warp = { pushes: [number, number][]; k: number };
export function makeWarp(seed: number, strength: number): Warp {
  const r = mulberry(seed * 977 + 13), k = 5;
  return { k, pushes: Array.from({ length: k * k }, () => [(r() - 0.5) * 2 * strength, (r() - 0.5) * 2 * strength] as [number, number]) };
}

function pushAt(w: Warp, y: number, x: number, n: number): [number, number] {
  const gy = (y / (n - 1)) * (w.k - 1), gx = (x / (n - 1)) * (w.k - 1);
  const y0 = Math.min(w.k - 2, Math.floor(gy)), x0 = Math.min(w.k - 2, Math.floor(gx)), fy = gy - y0, fx = gx - x0;
  const p = (a: number, b: number) => w.pushes[a * w.k + b];
  const mix = (i: 0 | 1) => p(y0, x0)[i] * (1 - fy) * (1 - fx) + p(y0, x0 + 1)[i] * (1 - fy) * fx + p(y0 + 1, x0)[i] * fy * (1 - fx) + p(y0 + 1, x0 + 1)[i] * fy * fx;
  return [mix(0), mix(1)];
}

/** Sample `src` at positions pulled back by the smooth displacement field (bilinear sampling, edge clamp). */
export function warp(src: Grid, w: Warp): Grid {
  const n = src.n, at = (r: number, c: number) => src.d[Math.min(n - 1, Math.max(0, r)) * n + Math.min(n - 1, Math.max(0, c))];
  return grid(n, (r, c) => {
    const [dy, dx] = pushAt(w, r, c, n);
    const y = r - dy, x = c - dx, y0 = Math.floor(y), x0 = Math.floor(x), fy = y - y0, fx = x - x0;
    return at(y0, x0) * (1 - fy) * (1 - fx) + at(y0, x0 + 1) * (1 - fy) * fx + at(y0 + 1, x0) * fy * (1 - fx) + at(y0 + 1, x0 + 1) * fy * fx;
  });
}

/* ---- essay figures ---- */

/** 05 · IoU of the patch-mean answer against the truth for every patch size the figure offers. */
export const PATCH_SIZES = [1, 3, 5, 7, 9, 11];
export const patchIoU = (k: number) => iou(patchPredict(PHOTO, k), TRUTH);

/** 06 · Receptive field of one cell, layer by layer through the U-Net encoder (3×3 convs, 2×2 pools, padded, 256 input). */
export type RFStep = { op: "in" | "conv" | "pool"; level: number; rf: number; jump: number; res: number; ch: number };
export function encoderRF(input = 256, levels = 4, ch0 = 64): RFStep[] {
  const out: RFStep[] = [{ op: "in", level: 0, rf: 1, jump: 1, res: input, ch: 1 }];
  let rf = 1, jump = 1, res = input;
  for (let l = 0; l <= levels; l++) {
    if (l > 0) { rf += jump; jump *= 2; res /= 2; out.push({ op: "pool", level: l, rf, jump, res, ch: ch0 * 2 ** (l - 1) }); }
    for (let k = 0; k < 2; k++) { rf += 2 * jump; out.push({ op: "conv", level: l, rf, jump, res, ch: ch0 * 2 ** l }); }
  }
  return out;
}

/** 06 · The cat mask shrunk `depth` times and copied back, and its IoU with the full mask. */
export const maskIoU = (depth: number) => iou(downThenUp(CAT_MASK, depth).back, CAT_MASK);

/** 07 · The single 2×2 stamp that comes closest (least squares) to the original when it grows `small` back to `big`. */
export function bestStamp(small: Grid, big: Grid): number[] {
  return [0, 1, 2, 3].map((q) => {
    const u = q >> 1, v = q & 1;
    let num = 0, den = 0;
    for (let i = 0; i < small.n; i++) for (let j = 0; j < small.n; j++) {
      const m = small.d[i * small.n + j];
      num += m * big.d[(2 * i + u) * big.n + 2 * j + v]; den += m * m;
    }
    return num / den;
  });
}
/** Mean absolute difference between two maps of the same size. */
export const meanAbs = (a: Grid, b: Grid) => a.d.reduce((s, v, i) => s + Math.abs(v - b.d[i]), 0) / a.d.length;
/** Root mean squared difference between two maps of the same size (what bestStamp minimises). */
export const rmse = (a: Grid, b: Grid) => Math.sqrt(a.d.reduce((s, v, i) => s + (v - b.d[i]) ** 2, 0) / a.d.length);

/** 09 · Overlap-tile in the original paper: a 388 output tile needs a 572 input tile, 92 more on every side. */
export const TILE = { out: 388, in: 572, border: (572 - 388) / 2, tiles: 3 };

/** 09 · Feature map sides through the U. "same" pads every 3×3 conv; "valid" is the original paper (572 in, 388 out). */
export type UStage = { side: "down" | "bottom" | "up" | "out"; level: number; res: number; ch: number; inRes: number; skipRes?: number };
export function uStages(pad: "same" | "valid", input = pad === "same" ? 256 : 572, levels = 4, ch0 = 64): UStage[] {
  const cut = pad === "same" ? 0 : 2, out: UStage[] = [], skip: number[] = [];
  let r = input;
  for (let l = 0; l < levels; l++) {
    const inR = r; r -= 2 * cut;
    out.push({ side: "down", level: l, res: r, ch: ch0 * 2 ** l, inRes: inR });
    skip.push(r); r /= 2;
  }
  const inB = r; r -= 2 * cut;
  out.push({ side: "bottom", level: levels, res: r, ch: ch0 * 2 ** levels, inRes: inB });
  for (let l = levels - 1; l >= 0; l--) {
    const up = r * 2; r = up - 2 * cut;
    out.push({ side: "up", level: l, res: r, ch: ch0 * 2 ** l, inRes: up, skipRes: skip[l] });
  }
  out.push({ side: "out", level: 0, res: r, ch: 2, inRes: r });
  return out;
}

/** 09 · Weights and biases of the original U-Net (1 input channel, 2 classes). */
export function uParams(inCh = 1, classes = 2, levels = 4, ch0 = 64): number {
  const conv = (k: number, i: number, o: number) => k * k * i * o + o;
  let n = 0, c = inCh;
  for (let l = 0; l <= levels; l++) { const o = ch0 * 2 ** l; n += conv(3, c, o) + conv(3, o, o); c = o; }
  for (let l = levels - 1; l >= 0; l--) { const o = ch0 * 2 ** l; n += conv(2, c, o) + conv(3, 2 * o, o) + conv(3, o, o); c = o; }
  return n + conv(1, c, classes);
}

/** 10 · Elastic deformation as in the paper: displacements on a coarse 3×3 grid, interpolated smoothly over the picture. */
export const WARP_NODES = 3;
const lag = (t: number) => [2 * (t - 0.5) * (t - 1), -4 * t * (t - 1), 2 * t * (t - 0.5)];   // quadratic through t = 0, ½, 1
/** Where the 3×3 nodes sit along each side (fractions of the side); the field is held flat beyond the outer nodes. */
export const NODE_POS = [1 / 6, 1 / 2, 5 / 6];
/** Displacement at (x, y) in [0, 1]² from the 3×3 node displacements `d` (row-major, [dx, dy] each). */
export function displaceAt(d: [number, number][], x: number, y: number): [number, number] {
  const tt = (v: number) => Math.min(1, Math.max(0, (v - NODE_POS[0]) / (NODE_POS[2] - NODE_POS[0])));
  const wx = lag(tt(x)), wy = lag(tt(y));
  let dx = 0, dy = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const k = wy[i] * wx[j]; dx += k * d[i * 3 + j][0]; dy += k * d[i * 3 + j][1]; }
  return [dx, dy];
}
/** A random 3×3 grid of displacements with standard deviation `sd` (in the same unit as the picture side). */
export function randomNodes(seed: number, sd: number): [number, number][] {
  const r = mulberry(seed * 7919 + 3);
  const gauss = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return Array.from({ length: 9 }, () => [gauss() * sd, gauss() * sd] as [number, number]);
}

/* ---- scene 5: the U, with padded convolutions and a 256×256 input ---- */

export type UNode = { side: "down" | "bottom" | "up" | "out"; level: number; res: number; ch: number };
export const U_NODES: UNode[] = [
  { side: "down", level: 0, res: 256, ch: 64 },
  { side: "down", level: 1, res: 128, ch: 128 },
  { side: "down", level: 2, res: 64, ch: 256 },
  { side: "down", level: 3, res: 32, ch: 512 },
  { side: "bottom", level: 4, res: 16, ch: 1024 },
  { side: "up", level: 3, res: 32, ch: 512 },
  { side: "up", level: 2, res: 64, ch: 256 },
  { side: "up", level: 1, res: 128, ch: 128 },
  { side: "up", level: 0, res: 256, ch: 64 },
  { side: "out", level: 0, res: 256, ch: 2 },
];
