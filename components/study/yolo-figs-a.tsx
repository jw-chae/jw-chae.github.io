"use client";

/** YOLO essay figures for 01 (what one cell writes, and what a score threshold keeps) and 02 (IoU and NMS). */

import { useRef, useState } from "react";
import { fmt, hbar, rgba, seg, shareBar, span, tag, text, textWidth, useFig, grip } from "./fig-kit";
import { Figure } from "./fig-frame";
import { yoloFig } from "./yolo-essay-copy";
import { num } from "./yolo-draw";
import { BOXES, BOX_F, CANDS_ONE, CANDS_TWO, CELLS, GRID, GT_CAT, GT_CUP, IDX, SCORE_MIN, idOf, nms, scoreOf, type Box, type Cand } from "./yolo-math";
import { areaOf, interOf, iouOf, shift, type Bx } from "./yolo-essay-math";
import { C_BAD, C_BG, C_CUP, C_GT, C_OUT, INK, MUTED, X, Y, boxes, cellXY, letter, pic, ringCell, tintCell, track, type PicL, type TagBox } from "./yolo-fig-kit";

const LETTERS = ["A", "B", "C", "D", "E"] as const;
const n2 = (v: number) => fmt(v, 2);
const n3 = (v: number) => fmt(v, 3);

/** Picture square: on the left when wide, centred on top when narrow. */
function picLayout(w: number, h: number, wide: boolean, o: { side?: number; phone?: number; top?: number } = {}): PicL {
  if (wide) { const s = Math.min(h - 44, o.side ?? 352); return { px: 22, py: Math.max(30, (h - s) / 2 + 8), s }; }
  const s = Math.min(w - 24, o.phone ?? 258);
  return { px: (w - s) / 2, py: o.top ?? 30, s };
}

function allLetters(ctx: CanvasRenderingContext2D, L: PicL, on?: string) {
  LETTERS.forEach((k) => {
    const i = IDX[k];
    letter(ctx, L, Math.floor(i / GRID), i % GRID, k, k === on ? C_OUT : INK);
  });
}

/* ------------------------------------------------------------------ */
/* 01 · Tap a cell: the box it writes and its seven numbers              */
/* ------------------------------------------------------------------ */

export function CellPickFig() {
  const T = yoloFig.pick;
  const sel = useRef<number>(IDX.A);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, L = picLayout(w, h, wide, { side: 360, phone: 262 });
    tag(ctx, T.size, L.px, L.py - 15, MUTED, 12, "left", 600);
    pic(ctx, L, { loading: T.loading });
    boxes(ctx, L, [
      { box: GT_CAT, color: C_GT, lw: 1.4, dash: [5, 4], alpha: 0.75 },
      { box: GT_CUP, color: C_GT, lw: 1.4, dash: [5, 4], alpha: 0.75 },
    ]);
    const k = sel.current, r = Math.floor(k / GRID), c = k % GRID, o = CELLS[k], id = idOf(r, c);
    tintCell(ctx, L, r, c, C_OUT, 0.2);
    allLetters(ctx, L, id);
    boxes(ctx, L, [{ box: o.box, color: C_OUT, lw: 2.8 }]);
    ringCell(ctx, L, r, c, C_OUT, 2.6);
    // every cell is a tap target
    for (let i = 0; i < GRID * GRID; i++) {
      const q = cellXY(L, Math.floor(i / GRID), i % GRID);
      f.add({ id: `cell${i}`, x: q.x + q.s / 2, y: q.y + q.s / 2, w: q.s, hh: q.s, tap: () => { sel.current = i; } });
    }
    if (f.fresh) {
      const q = cellXY(L, 0, 3);
      grip(ctx, q.x + q.s / 2, q.y + q.s / 2, C_OUT, t, !f.reduce);
      tag(ctx, T.hint, q.x + q.s - 2, q.y + q.s + 14, C_OUT, 12, "right", 700);
    }

    // the seven numbers
    const x0 = wide ? L.px + L.s + 40 : 16, pw = wide ? w - x0 - 28 : w - 32;
    let y = wide ? L.py + 4 : L.py + L.s + 30;
    const gap = wide ? 1 : 0.86;
    const name = id ? `${T.cell} ${id}` : `${r + 1}${T.row} ${c + 1}${T.col} ${T.cell}`;
    tag(ctx, name, x0, y, C_OUT, wide ? 16 : 14.5, "left", 800);
    tag(ctx, T.writes, x0 + textWidth(ctx, name, wide ? 16 : 14.5, 800) + 8, y, INK, wide ? 14 : 13, "left", 700);
    y += 34 * gap;
    tag(ctx, T.box, x0, y, MUTED, 12, "left", 700);
    y += 22 * gap;
    const bw = (pw - 12) / 4;
    o.box.forEach((v, j) => {
      const bx = x0 + j * (bw + 4);
      ctx.save(); ctx.fillStyle = rgba(C_OUT, 0.1); ctx.fillRect(bx, y - 13, bw, 26); ctx.restore();
      text(ctx, String(v), bx + bw / 2, y, INK, wide ? 15 : 13.5, "center", 700);
    });
    y += 26 * gap;
    const bwid = o.box[2] - o.box[0], bht = o.box[3] - o.box[1];
    tag(ctx, `${T.wide} ${bwid} · ${T.tall} ${bht} · ${T.cellSide}`, x0, y, bwid > 40 || bht > 40 ? C_OUT : MUTED, 12, "left", 600);
    y += 36 * gap;
    tag(ctx, T.obj, x0, y, MUTED, 12, "left", 700);
    tag(ctx, n2(o.obj), x0 + pw, y, INK, 15, "right", 800);
    y += 16 * gap;
    hbar(ctx, x0, y, pw, 12, o.obj, C_OUT);
    y += 38 * gap;
    tag(ctx, T.cls, x0, y, MUTED, 12, "left", 700);
    y += 14 * gap;
    shareBar(ctx, x0, y, pw, 24, [o.pCat, o.pCup], [rgba(C_OUT, 0.75), rgba(C_CUP, 0.6)], [T.cat, T.cup], 1, n2);
    y += 50 * gap;
    tag(ctx, T.score, x0, y, MUTED, 12, "left", 700);
    y += 24 * gap;
    ([["cat", o.pCat, C_OUT, T.cat], ["cup", o.pCup, C_CUP, T.cup]] as const).forEach(([cls, p, col, nm], j) => {
      const yy = y + j * 28 * gap, sc = scoreOf(o, cls), lw = wide ? 56 : 46, eq = `${n2(o.obj)} × ${n2(p)} = ${fmt(sc, sc < 0.1 ? 3 : 2)}`;
      tag(ctx, nm, x0, yy, col, 13, "left", 700);
      const ew = textWidth(ctx, eq, 13, 700) + 10;
      hbar(ctx, x0 + lw, yy - 6, Math.max(40, pw - lw - ew), 12, sc, col);
      tag(ctx, eq, x0 + pw, yy, INK, 13, "right", 700);
    });
  });
  return <Figure canvasRef={ref} props={props} h={410} hm={600} />;
}

/* ------------------------------------------------------------------ */
/* 01 · Slide a score threshold: boxes rise over the cat                 */
/* ------------------------------------------------------------------ */

type Shown = { id: string; box: Box; score: number; color: string; kind: "cat" | "cup" | "wall" | "cat2" };

function allBoxes(two: boolean): Shown[] {
  const out: Shown[] = CELLS.map((o, i) => {
    const id = idOf(o.r, o.c), cat = scoreOf(o, "cat"), cup = scoreOf(o, "cup");
    const kind: Shown["kind"] = id === "E" ? "cup" : id ? "cat" : "wall";
    return { id: id || `w${i}`, box: o.box, score: id === "E" ? cup : Math.max(cat, cup), color: kind === "cup" ? C_CUP : kind === "cat" ? C_OUT : C_BG, kind };
  });
  if (two) out.push({ id: "F", box: BOX_F, score: 0.58, color: C_OUT, kind: "cat2" });
  return out;
}

export function ThresholdFig() {
  const T = yoloFig.thr;
  const [two, setTwo] = useState(false);
  const thr = useRef(0.8);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, L = picLayout(w, h, wide, { side: 350, phone: 250 });
    pic(ctx, L, { two, loading: T.loading, grid: 0.16 });
    const all = allBoxes(two), v = thr.current, on = all.filter((b) => b.score > v);
    boxes(ctx, L, on.map((b): TagBox => ({
      box: b.box, color: b.color, lw: b.kind === "wall" ? 1.2 : 2.2, alpha: b.kind === "wall" ? 0.85 : 1,
      tag: b.kind === "wall" ? undefined : `${b.id} ${num(b.score, 3)}`, at: ({ A: "br", B: "tr", C: "bl", D: "tl", E: "tl", F: "tr" } as const)[b.id as "A"],
    })));

    // the number line
    const x0 = wide ? L.px + L.s + 48 : 22, tw = wide ? w - x0 - 40 : w - 44;
    const ty = wide ? L.py + 120 : L.py + L.s + 62;
    const up = new Set(["A", "C", "D"]);
    track(ctx, f, {
      id: "thr", x: x0, y: ty, w: tw, min: 0, max: 1, value: v, color: INK, t, hint: T.hint, hintDy: -40,
      ticks: [
        ...all.filter((b) => b.kind === "wall").map((b) => ({ v: b.score, color: rgba(C_BG, 0.8) })),
        ...all.filter((b) => b.kind !== "wall").map((b) => ({ v: b.score, label: b.id, color: b.color, up: up.has(b.id), strong: true })),
      ],
      onMove: (nv) => { thr.current = Math.round(nv * 100) / 100; },
    });
    tag(ctx, "0", x0, ty + 40, MUTED, 11.5, "center", 600);
    tag(ctx, "1", x0 + tw, ty + 40, MUTED, 11.5, "center", 600);

    // readouts
    const cats = on.filter((b) => b.kind === "cat").length, cups = on.filter((b) => b.kind === "cup").length;
    const walls = on.filter((b) => b.kind === "wall").length, f2 = on.some((b) => b.id === "F"), bOn = on.some((b) => b.id === "B"), aOn = on.some((b) => b.id === "A");
    let verdict = T.none, good = false;
    if (two && f2 && bOn) verdict = T.bToo;
    else if (two && aOn && !f2) verdict = T.missF;
    else if (cats === 0) verdict = cups ? T.none : T.empty;
    else if (walls > 0) verdict = T.wall;
    else if (cats > 1) verdict = T.dup;
    else { verdict = T.ok; good = true; }
    const ry = wide ? L.py + 20 : ty + 62;
    tag(ctx, T.thr, x0, ry, MUTED, 12.5, "left", 700);
    tag(ctx, n2(v), x0 + (wide ? 0 : tw), ry + (wide ? 34 : 0), INK, wide ? 30 : 18, wide ? "left" : "right", 800);
    const cy = wide ? ty + 78 : ry + 32;
    const parts = [`${T.onCat} ${cats + (f2 ? 1 : 0)}${T.unit}`, `${T.onCup} ${cups}${T.unit}`, `${T.onWall} ${walls}${T.unit}`];
    tag(ctx, `${T.left}  ${parts.join(" · ")}`, x0, cy, INK, wide ? 13.5 : 12.5, "left", 700);
    tag(ctx, `${T.cats} ${two ? 2 : 1}${T.mari}`, x0, cy + 26, C_GT, 12.5, "left", 700);
    tag(ctx, verdict, x0, cy + 54, good ? C_GT : verdict === T.none || verdict === T.empty ? MUTED : C_BAD, wide ? 15 : 14, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={530}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.picLabel}>
        <span>{T.picLabel}</span>
        {T.pics.map((n, i) => <button key={n} type="button" className={two === (i === 1) ? "on" : ""} onClick={() => setTwo(i === 1)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Drag a box over A: intersection over union                       */
/* ------------------------------------------------------------------ */

const OTHERS = ["B", "C", "D", "E", "F"] as const;
type Other = (typeof OTHERS)[number];
const boxOf = (k: Other): Bx => (k === "F" ? [...BOX_F] : [...BOXES[k]]) as Bx;

export function IouFig() {
  const T = yoloFig.iou;
  const [which, setWhich] = useState<Other>("B");
  const [moved, setMoved] = useState(false);
  const pos = useRef<Bx>(boxOf("B"));
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, L = picLayout(w, h, wide, { side: 360, phone: 262 });
    pic(ctx, L, { two: which === "F", fade: 0.5, grid: 0.12 });
    const A = BOXES.A as Bx, b = pos.current, ib = interOf(A, b), ia = areaOf(ib), un = areaOf(A) + areaOf(b) - ia, v = ia / un;
    // the two areas, then their overlap
    const fillBox = (q: Bx, col: string, a: number) => { if (q[2] <= q[0] || q[3] <= q[1]) return; ctx.save(); ctx.fillStyle = rgba(col, a); ctx.fillRect(X(L, q[0]), Y(L, q[1]), X(L, q[2]) - X(L, q[0]), Y(L, q[3]) - Y(L, q[1])); ctx.restore(); };
    fillBox(A, C_OUT, 0.1); fillBox(b, C_CUP, 0.1); fillBox(ib, C_CUP, 0.34);
    boxes(ctx, L, [{ box: A, color: C_OUT, lw: 2.8, tag: "A", at: "bl" }, { box: b, color: C_CUP, lw: 2.4, tag: which, at: "tr" }]);
    const cx = X(L, (b[0] + b[2]) / 2), cy = Y(L, (b[1] + b[3]) / 2);
    grip(ctx, cx, cy, C_CUP, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, cx, cy + 30, C_CUP, 12, "center", 700);
    const orig = boxOf(which);
    f.add({ id: "box", x: cx, y: cy, r: 30, move: (mx, my) => {
      const ux = ((mx - L.px) * 160) / L.s, uy = ((my - L.py) * 160) / L.s;
      let nb = shift(orig, Math.round(ux - (orig[0] + orig[2]) / 2), Math.round(uy - (orig[1] + orig[3]) / 2));
      // a gentle snap onto A's top and bottom edges, so "inside A" is reachable
      if (Math.abs(nb[1] - A[1]) <= 3) nb = shift(nb, 0, A[1] - nb[1]);
      pos.current = nb;
      if (!moved) setMoved(true);
    } });

    // readouts
    const x0 = wide ? L.px + L.s + 44 : 16, pw = wide ? w - x0 - 28 : w - 32;
    let y = wide ? L.py + 10 : L.py + L.s + 30;
    const dy = wide ? 30 : 25, sz = wide ? 13.5 : 12.5;
    const wA = A[2] - A[0], hA = A[3] - A[1], wB = b[2] - b[0], hB = b[3] - b[1];
    const wI = Math.max(0, ib[2] - ib[0]), hI = Math.max(0, ib[3] - ib[1]);
    tag(ctx, `A ${T.area}  ${wA} × ${hA} = ${areaOf(A)}`, x0, y, C_OUT, sz, "left", 700); y += dy;
    tag(ctx, `${which} ${T.area}  ${wB} × ${hB} = ${areaOf(b)}`, x0, y, C_CUP, sz, "left", 700); y += dy;
    tag(ctx, `${T.inter}  ${wI} × ${hI} = ${ia}`, x0, y, INK, sz, "left", 700); y += dy;
    tag(ctx, `${T.union}  ${areaOf(A)} + ${areaOf(b)} − ${ia} = ${un}`, x0, y, INK, sz, "left", 700); y += dy + 8;
    tag(ctx, `IoU = ${ia} ÷ ${un}`, x0, y, MUTED, sz, "left", 700);
    tag(ctx, n3(v), x0 + pw, y + (wide ? 0 : 0), C_CUP, wide ? 30 : 22, "right", 800);
    y += wide ? 34 : 26;
    hbar(ctx, x0, y, pw, 12, v, C_CUP);
    tag(ctx, "0", x0, y + 26, MUTED, 11.5, "left", 600);
    tag(ctx, "1", x0 + pw, y + 26, MUTED, 11.5, "right", 600);
  });
  const pick = (k: Other) => { setWhich(k); pos.current = boxOf(k); setMoved(false); };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={505}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pick}>
        <span>{T.pick}</span>
        {OTHERS.map((k) => <button key={k} type="button" className={which === k ? "on" : ""} onClick={() => pick(k)}>{k === "F" ? `F · ${T.second}` : k}</button>)}
        {moved ? <button type="button" onClick={() => pick(which)}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · NMS one step at a time (τ = 0.5, one cat)                        */
/* ------------------------------------------------------------------ */

type Stage = { kind: "sort" } | { kind: "keep"; id: string; alone: boolean } | { kind: "cmp"; top: string; id: string; iou: number; gone: boolean } | { kind: "done" };
const RUN_TAU = 0.5;

function stagesOf(cands: Cand[], tau: number): Stage[] {
  const run = nms(cands, tau), out: Stage[] = [{ kind: "sort" }];
  run.steps.forEach((s) => {
    const cmp = [...s.removed.map((x) => ({ ...x, gone: true })), ...s.spared.map((x) => ({ ...x, gone: false }))].sort((a, b) => a.iou - b.iou);
    out.push({ kind: "keep", id: s.keep, alone: cmp.length === 0 });
    cmp.forEach((x) => out.push({ kind: "cmp", top: s.keep, id: x.id, iou: x.iou, gone: x.gone }));
  });
  out.push({ kind: "done" });
  return out;
}
const fill = (s: string, m: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => m[k] ?? "");

export function NmsRunFig() {
  const T = yoloFig.run;
  const [k, setK] = useState(0);
  const st = useRef({ k: -1, t0: 0 });
  const stages = stagesOf(CANDS_ONE, RUN_TAU);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (st.current.k !== k) { st.current.k = k; st.current.t0 = t; }
    const el = f.reduce ? 9 : t - st.current.t0, g = span(el, 0, 0.6);
    const wide = w >= 620, L = picLayout(w, h, wide, { side: 350, phone: 250 });
    pic(ctx, L, { loading: T.loading, grid: 0.14 });
    const sorted = [...CANDS_ONE].sort((a, b) => b.score - a.score);
    // replay the stages up to k to know each box's state
    const state: Record<string, "wait" | "kept" | "gone" | "low"> = {};
    sorted.forEach((c) => { state[c.id] = "wait"; });
    let count = 0, top = "";
    const cur: Stage = stages[k];
    stages.slice(0, k + 1).forEach((s) => {
      if (s.kind === "sort") sorted.forEach((c) => { if (c.score <= SCORE_MIN) state[c.id] = "low"; });
      if (s.kind === "keep") { state[s.id] = "kept"; top = s.id; }
      if (s.kind === "cmp") { count++; if (s.gone) state[s.id] = "gone"; }
    });
    // boxes: faded ones first, current pair last
    const items: TagBox[] = [];
    sorted.forEach((c) => {
      const s = state[c.id], isPair = cur.kind === "cmp" && cur.id === c.id;
      if (isPair) return;
      if (s === "low") items.push({ box: c.box, color: C_BG, lw: 1.2, dash: [4, 4], alpha: 0.7 });
      else if (s === "gone") items.push({ box: c.box, color: C_BAD, lw: 1.4, dash: [5, 4], alpha: 0.75, tag: `${c.id} ${T.removed}` });
      else if (s === "kept") items.push({ box: c.box, color: c.cls === "cup" ? C_CUP : C_OUT, lw: c.id === top && k < stages.length - 1 ? 3.2 : 2.6, tag: `${c.id} ${T.kept}`, at: c.id === "A" ? "br" : "tl" });
      else items.push({ box: c.box, color: c.cls === "cup" ? C_CUP : C_OUT, lw: 1.4, alpha: 0.6, tag: c.id, at: ({ B: "tr", C: "bl" } as const)[c.id as "B"] ?? "tl" });
    });
    if (cur.kind === "cmp") {
      const a = BOXES[cur.top as "A"] as Bx, b = BOXES[cur.id as "B"] as Bx, ib = interOf(a, b);
      ctx.save(); ctx.fillStyle = rgba(C_CUP, 0.34 * g); ctx.fillRect(X(L, ib[0]), Y(L, ib[1]), X(L, ib[2]) - X(L, ib[0]), Y(L, ib[3]) - Y(L, ib[1])); ctx.restore();
      items.push({ box: b, color: cur.gone ? C_BAD : C_CUP, lw: 2.4, dash: cur.gone && g > 0.99 ? [5, 4] : undefined, tag: `${cur.id} · IoU ${n3(cur.iou)}`, at: "tr" });
    }
    boxes(ctx, L, items);

    // the queue
    const x0 = wide ? L.px + L.s + 40 : 16, pw = wide ? w - x0 - 28 : w - 32;
    let y = wide ? L.py + 6 : L.py + L.s + 28;
    tag(ctx, `${T.queue} · τ = ${RUN_TAU}`, x0, y, MUTED, 12.5, "left", 700);
    y += wide ? 30 : 26;
    const rh = wide ? 32 : 27;
    sorted.forEach((c, i) => {
      const s = state[c.id], yy = y + i * rh, isCur = (cur.kind === "keep" && cur.id === c.id) || (cur.kind === "cmp" && cur.id === c.id);
      const col = s === "gone" ? C_BAD : s === "low" ? C_BG : c.cls === "cup" ? C_CUP : C_OUT;
      if (isCur) { ctx.save(); ctx.fillStyle = rgba(col, 0.1); ctx.fillRect(x0 - 6, yy - rh / 2 + 2, pw + 12, rh - 4); ctx.restore(); }
      tag(ctx, c.id, x0, yy, col, 14, "left", 800);
      tag(ctx, c.cls === "cup" ? T.cup : T.cat, x0 + 24, yy, MUTED, 12.5, "left", 600);
      tag(ctx, n3(c.score), x0 + (wide ? 92 : 78), yy, INK, 13, "left", 700);
      const st2 = s === "kept" ? T.kept : s === "gone" ? T.removed : s === "low" ? T.low : T.wait;
      tag(ctx, st2, x0 + pw, yy, s === "kept" ? col : s === "gone" ? C_BAD : MUTED, 12.5, "right", s === "wait" ? 600 : 800);
      if (s === "gone" || s === "low") seg(ctx, x0 - 2, yy, x0 + (wide ? 140 : 122), yy, rgba(col, 0.7), 1.4);
    });
    y += sorted.length * rh + (wide ? 14 : 8);
    const say = cur.kind === "sort" ? T.say.sort
      : cur.kind === "keep" ? fill(cur.alone ? T.say.keepAlone : T.say.keep, { id: cur.id })
        : cur.kind === "cmp" ? fill(cur.gone ? T.say.gone : T.say.spare, { a: cur.top, b: cur.id, v: n3(cur.iou), t: String(RUN_TAU) })
          : fill(T.say.done, { n: String(count) });
    tag(ctx, say, x0, y, cur.kind === "cmp" && cur.gone ? C_BAD : cur.kind === "done" ? C_GT : INK, wide ? 14 : 12.5, "left", 700);
    tag(ctx, `${T.count} ${count}${T.times}`, x0 + pw, y + (wide ? 30 : 24), MUTED, 12.5, "right", 700);
    tag(ctx, `${k + 1} / ${stages.length}`, x0, y + (wide ? 30 : 24), MUTED, 12, "left", 600);
  });
  const last = k >= stages.length - 1;
  return (
    <Figure canvasRef={ref} props={props} h={390} hm={528}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={last ? "" : "on"} onClick={() => setK((v) => Math.min(stages.length - 1, v + 1))} disabled={last}>{T.next}</button>
        <button type="button" onClick={() => setK(0)}>{T.reset}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Slide the IoU threshold τ; with two cats no τ works              */
/* ------------------------------------------------------------------ */

const TAU_MIN = 0.4, TAU_MAX = 0.9;
function judge(two: boolean, tau: number) {
  const run = nms(two ? CANDS_TWO : CANDS_ONE, tau), kept = new Set(run.kept);
  const cats = ["A", "B", "C", "D", "F"].filter((id) => kept.has(id));
  const ok = two ? kept.has("A") && kept.has("F") && cats.length === 2 : cats.length === 1;
  return { run, kept, cats, ok };
}

export function NmsThrFig() {
  const T = yoloFig.tau;
  const [two, setTwo] = useState(false);
  const tau = useRef(0.5);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, L = picLayout(w, h, wide, { side: 350, phone: 250 });
    pic(ctx, L, { two, loading: T.loading, grid: 0.14 });
    const v = tau.current, J = judge(two, v), cands = two ? CANDS_TWO : CANDS_ONE;
    const shownC = cands.filter((c) => c.score > SCORE_MIN);
    boxes(ctx, L, [
      ...shownC.filter((c) => !J.kept.has(c.id)).map((c): TagBox => ({ box: c.box, color: C_BAD, lw: 1.4, dash: [5, 4], alpha: 0.8, tag: `${c.id} ${T.removed}`, at: ({ B: "tr", C: "bl", F: "tr" } as const)[c.id as "B"] })),
      ...shownC.filter((c) => J.kept.has(c.id)).map((c): TagBox => ({ box: c.box, color: c.cls === "cup" ? C_CUP : C_OUT, lw: 2.6, tag: `${c.id} ${T.kept}`, at: ({ A: "br", B: "tr", C: "bl", F: "tr", E: "tl" } as const)[c.id as "A"] })),
    ]);

    // the τ line with A's IoU to each cat box, and where the outcome is right
    const x0 = wide ? L.px + L.s + 48 : 22, tw = wide ? w - x0 - 40 : w - 44, ty = wide ? L.py + 112 : L.py + L.s + 66;
    const steps = 200;
    for (let i = 0; i < steps; i++) {
      const a = TAU_MIN + ((TAU_MAX - TAU_MIN) * (i + 0.5)) / steps, ok = judge(two, a).ok;
      ctx.save(); ctx.fillStyle = ok ? rgba(C_GT, 0.55) : rgba(C_BAD, 0.3); ctx.fillRect(x0 + (tw * i) / steps, ty + 32, tw / steps + 0.6, 7); ctx.restore();
    }
    const iouA = (id: string) => iouOf(BOXES.A as Bx, (id === "F" ? BOX_F : BOXES[id as "B"]) as Bx);
    const ticks = (two ? ["B", "F", "C"] : ["B", "C"]).map((id) => ({ v: iouA(id), label: `${id} ${n3(iouA(id))}`, color: id === "F" ? C_OUT : C_CUP, up: id !== "F", strong: true }));
    track(ctx, f, { id: "tau", x: x0, y: ty, w: tw, min: TAU_MIN, max: TAU_MAX, value: v, color: INK, t, hint: T.hint, hintDy: -40, ticks, size: 11.5,
      onMove: (nv) => { tau.current = Math.round(nv * 1000) / 1000; } });
    tag(ctx, String(TAU_MIN), x0, ty + 52, MUTED, 11.5, "center", 600);
    tag(ctx, String(TAU_MAX), x0 + tw, ty + 52, MUTED, 11.5, "center", 600);

    // readouts
    const ry = wide ? L.py + 18 : ty + 80;
    tag(ctx, T.tau, x0, ry, MUTED, 12.5, "left", 700);
    tag(ctx, n3(v), x0 + (wide ? 0 : tw), ry + (wide ? 34 : 0), INK, wide ? 30 : 18, wide ? "left" : "right", 800);
    let y = wide ? ty + 84 : ry + 30;
    const step = J.run.steps.find((s) => s.keep === "A");
    const rows = step ? [...step.removed.map((x) => ({ ...x, gone: true })), ...step.spared.map((x) => ({ ...x, gone: false }))].sort((a, b) => a.iou - b.iou) : [];
    rows.forEach((r) => {
      tag(ctx, `IoU(A, ${r.id}) ${n3(r.iou)} ${r.gone ? ">" : "≤"} τ`, x0, y, r.gone ? C_BAD : INK, wide ? 13.5 : 12.5, "left", 700);
      tag(ctx, r.gone ? T.removed : T.kept, x0 + (wide ? 210 : 190), y, r.gone ? C_BAD : INK, 12.5, "left", 800);
      y += wide ? 25 : 22;
    });
    const extra = J.run.steps.filter((s) => s.keep !== "A" && s.keep !== "E" && (s.removed.length || s.spared.length));
    extra.forEach((s) => [...s.removed, ...s.spared].forEach((x) => {
      tag(ctx, `IoU(${s.keep}, ${x.id}) ${n3(x.iou)} ${s.removed.includes(x) ? ">" : "≤"} τ`, x0, y, MUTED, 12, "left", 600); y += wide ? 23 : 20;
    }));
    y += 8;
    let verdict = T.ok;
    if (!J.ok) {
      if (two && !J.kept.has("F")) verdict = J.kept.has("B") ? T.lostFB : T.lostF;
      else verdict = fill(T.dup, { n: String(J.cats.length - (two ? 1 : 0)) });
    }
    tag(ctx, verdict, x0, y, J.ok ? C_GT : C_BAD, wide ? 15 : 13.5, "left", 800);
    tag(ctx, `${T.count} ${J.run.comparisons}${T.times}`, x0 + (wide ? tw : tw), y + (wide ? 28 : 24), MUTED, 12, "right", 600);
    tag(ctx, T.band, x0, y + (wide ? 28 : 24), MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={650}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.picLabel}>
        <span>{T.picLabel}</span>
        {T.pics.map((n, i) => <button key={n} type="button" className={two === (i === 1) ? "on" : ""} onClick={() => setTwo(i === 1)}>{n}</button>)}
      </div>
    </Figure>
  );
}
