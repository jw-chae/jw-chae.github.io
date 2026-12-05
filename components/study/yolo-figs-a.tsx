"use client";

/** YOLO essay figures for 01 (what one cell writes, and what a score threshold keeps) and 02 (IoU and NMS), on the 국밥 photo. */

import { useRef, useState } from "react";
import { fmt, hbar, rgba, seg, span, tag, text, textWidth, useFig, grip } from "./fig-kit";
import { Figure } from "./fig-frame";
import { yoloFig } from "./yolo-essay-copy";
import { num } from "./yolo-draw";
import {
  BOXES, BOX_F, CANDS_ONE, CANDS_TWO, CELLS, F_OUT, F_RC, GRID, GT, GT_PLATE2, IDX, SCORE_MIN, SHOWN, idOf, nms, scoreOf, topClass,
  type Box, type Cand, type CellId, type Dish,
} from "./yolo-meal-math";
import { areaOf, interOf, iouOf, shift, type Bx } from "./yolo-essay-math";
import { C_BAD, C_BG, C_GT, C_OUT, DISH_COL, INK, MUTED, TAG_AT, X, Y, boxes, cellXY, letter, pic, ringCell, tintCell, track, type PicL, type TagBox } from "./yolo-fig-kit";

const NAMES = yoloFig.dishes;
const n2 = (v: number) => fmt(v, 2);
const n3 = (v: number) => fmt(v, 3);
const fill = (s: string, m: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => m[k] ?? "");

/** Picture square: on the left when wide, centred on top when narrow. */
function picLayout(w: number, h: number, wide: boolean, o: { side?: number; phone?: number; top?: number } = {}): PicL {
  if (wide) { const s = Math.min(h - 44, o.side ?? 352); return { px: 22, py: Math.max(30, (h - s) / 2 + 8), s }; }
  const s = Math.min(w - 24, o.phone ?? 258);
  return { px: (w - s) / 2, py: o.top ?? 30, s };
}

function allLetters(ctx: CanvasRenderingContext2D, L: PicL, on?: string) {
  SHOWN.forEach((k) => {
    const i = IDX[k];
    letter(ctx, L, Math.floor(i / GRID), i % GRID, k, k === on ? C_OUT : INK);
  });
}
const gtBoxes = (two = false): TagBox[] => [...GT, ...(two ? [GT_PLATE2] : [])].map((b) => ({ box: b, color: C_GT, lw: 1.4, dash: [5, 4], alpha: 0.75 }));

/** The four class probabilities as one 100% bar; a name and value go inside a share only where they fit. */
function classBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, p: number[]) {
  ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x, y, w, h); ctx.restore();
  let cx = x;
  p.forEach((v, j) => {
    const sw = w * v, full = `${NAMES[j]} ${n2(v)}`, short = n2(v);
    ctx.save(); ctx.fillStyle = rgba(DISH_COL[j], 0.72); ctx.fillRect(cx, y, Math.max(0, sw - 1.5), h); ctx.restore();
    const s = textWidth(ctx, full, 12.5, 700) + 12 < sw ? full : textWidth(ctx, short, 12, 700) + 8 < sw ? short : "";
    if (s) text(ctx, s, cx + sw / 2, y + h / 2 + 0.5, "#ffffff", 12.5, "center", 700);
    cx += sw;
  });
}

/* ------------------------------------------------------------------ */
/* 01 · Tap a cell: the box it writes and its nine numbers              */
/* ------------------------------------------------------------------ */

export function CellPickFig() {
  const T = yoloFig.pick;
  const sel = useRef<number>(IDX.A);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, L = picLayout(w, h, wide, { side: 360, phone: 262 });
    tag(ctx, T.size, L.px, L.py - 15, MUTED, 12, "left", 600);
    pic(ctx, L, { loading: T.loading });
    boxes(ctx, L, gtBoxes());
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
      const q = cellXY(L, 0, 0);
      grip(ctx, q.x + q.s / 2, q.y + q.s / 2, C_OUT, t, !f.reduce);
      tag(ctx, T.hint, q.x + q.s + 6, q.y + q.s / 2, C_OUT, 12, "left", 700);
    }

    // the nine numbers
    const x0 = wide ? L.px + L.s + 40 : 16, pw = wide ? w - x0 - 28 : w - 32;
    let y = wide ? L.py + 4 : L.py + L.s + 30;
    const gap = wide ? 1 : 0.86;
    const name = id ? `${T.cell} ${id}` : `${r + 1}${T.row} ${c + 1}${T.col} ${T.cell}`;
    tag(ctx, name, x0, y, C_OUT, wide ? 16 : 14.5, "left", 800);
    tag(ctx, T.writes, x0 + textWidth(ctx, name, wide ? 16 : 14.5, 800) + 8, y, INK, wide ? 14 : 13, "left", 700);
    y += 32 * gap;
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
    tag(ctx, `${T.wide} ${bwid} · ${T.tall} ${bht} · ${T.cellSide}`, x0, y, bwid > 64 || bht > 64 ? C_OUT : MUTED, 12, "left", 600);
    y += 34 * gap;
    tag(ctx, T.obj, x0, y, MUTED, 12, "left", 700);
    tag(ctx, n2(o.obj), x0 + pw, y, INK, 15, "right", 800);
    y += 16 * gap;
    hbar(ctx, x0, y, pw, 12, o.obj, C_OUT);
    y += 36 * gap;
    tag(ctx, T.cls, x0, y, MUTED, 12, "left", 700);
    y += 14 * gap;
    classBar(ctx, x0, y, pw, 24, o.p);
    y += 48 * gap;
    tag(ctx, T.score, x0, y, MUTED, 12, "left", 700);
    y += 24 * gap;
    o.p.forEach((p, j) => {
      const yy = y + j * 26 * gap, sc = scoreOf(o, j as Dish), lw = wide ? 60 : 52, eq = `${n2(o.obj)} × ${n2(p)} = ${fmt(sc, sc < 0.1 ? 3 : 2)}`;
      tag(ctx, NAMES[j], x0, yy, DISH_COL[j], 13, "left", 700);
      const ew = textWidth(ctx, eq, 13, 700) + 10;
      hbar(ctx, x0 + lw, yy - 6, Math.max(40, pw - lw - ew), 12, sc, DISH_COL[j]);
      tag(ctx, eq, x0 + pw, yy, INK, 13, "right", 700);
    });
  });
  return <Figure canvasRef={ref} props={props} h={450} hm={690} />;
}

/* ------------------------------------------------------------------ */
/* 01 · Slide a score threshold: boxes rise over the 뚝배기              */
/* ------------------------------------------------------------------ */

type Shown = { id: string; box: Box; score: number; color: string; kind: "bowl" | "dish" | "table" | "plate2" };

function allBoxes(two: boolean): Shown[] {
  return CELLS.map((o, i): Shown => {
    if (two && o.r === F_RC[0] && o.c === F_RC[1]) return { id: "F", box: BOX_F, score: scoreOf(F_OUT, 1), color: DISH_COL[1], kind: "plate2" };
    const id = idOf(o.r, o.c), k = topClass(o), kind: Shown["kind"] = !id ? "table" : k === 0 ? "bowl" : "dish";
    return { id: id || `w${i}`, box: o.box, score: scoreOf(o, k), color: kind === "table" ? C_BG : DISH_COL[k], kind };
  });
}
const THR_AT = TAG_AT;

export function ThresholdFig() {
  const T = yoloFig.thr;
  const [two, setTwo] = useState(false);
  const thr = useRef(0.8);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, L = picLayout(w, h, wide, { side: 350, phone: 250 });
    pic(ctx, L, { two, loading: T.loading, grid: 0.16 });
    const all = allBoxes(two), v = thr.current, on = all.filter((b) => b.score > v);
    boxes(ctx, L, on.map((b): TagBox => ({
      box: b.box, color: b.color, lw: b.kind === "table" ? 1.2 : 2.2, alpha: b.kind === "table" ? 0.85 : 1,
      tag: b.kind === "table" ? undefined : `${b.id} ${num(b.score, 3)}`, at: THR_AT[b.id as keyof typeof THR_AT],
    })));

    // the number line
    const x0 = wide ? L.px + L.s + 48 : 22, tw = wide ? w - x0 - 40 : w - 44;
    const ty = wide ? L.py + 120 : L.py + L.s + 62;
    const named = all.filter((b) => b.kind !== "table").sort((a, b) => b.score - a.score);
    track(ctx, f, {
      id: "thr", x: x0, y: ty, w: tw, min: 0, max: 1, value: v, color: INK, t, hint: T.hint, hintDy: -44,
      ticks: [
        ...all.filter((b) => b.kind === "table").map((b) => ({ v: b.score, color: rgba(C_BG, 0.8) })),
        ...named.map((b, i) => ({ v: b.score, label: b.id, color: b.color, up: i % 2 === 0, strong: true })),
      ],
      onMove: (nv) => { thr.current = Math.round(nv * 100) / 100; },
    });
    tag(ctx, "0", x0, ty + 40, MUTED, 11.5, "center", 600);
    tag(ctx, "1", x0 + tw, ty + 40, MUTED, 11.5, "center", 600);

    // readouts
    const bowls = on.filter((b) => b.kind === "bowl").length, dishes = on.filter((b) => b.kind === "dish" || b.kind === "plate2").length;
    const tables = on.filter((b) => b.kind === "table").length, has = (id: string) => on.some((b) => b.id === id);
    const allDishes = ["E", "G", "H", ...(two ? ["F"] : [])].every(has);
    let verdict = T.none, good = false;
    if (!on.length) verdict = T.empty;
    else if (two && has("F") && has("B")) verdict = T.bToo;
    else if (two && has("A") && !has("F")) verdict = T.missF;
    else if (tables > 0) verdict = T.wall;
    else if (bowls > 1) verdict = T.dup;
    else if (bowls === 0 || !allDishes) verdict = T.none;
    else { verdict = T.ok; good = true; }
    const ry = wide ? L.py + 20 : ty + 62;
    tag(ctx, T.thr, x0, ry, MUTED, 12.5, "left", 700);
    tag(ctx, n2(v), x0 + (wide ? 0 : tw), ry + (wide ? 34 : 0), INK, wide ? 30 : 18, wide ? "left" : "right", 800);
    const cy = wide ? ty + 78 : ry + 32;
    const parts = [`${T.onBowl} ${bowls}${T.unit}`, `${T.onDish} ${dishes}${T.unit}`, `${T.onTable} ${tables}${T.unit}`];
    const one = `${T.left}  ${parts.join(" · ")}`, fits = textWidth(ctx, one, wide ? 13.5 : 12.5, 700) <= tw;
    tag(ctx, fits ? one : `${T.left}  ${parts.slice(0, 2).join(" · ")}`, x0, cy, INK, wide ? 13.5 : 12.5, "left", 700);
    const dy = fits ? 0 : 22;
    if (!fits) tag(ctx, parts[2], x0, cy + dy, INK, 12.5, "left", 700);
    tag(ctx, `${T.plates} ${two ? 2 : 1}${T.jang}`, x0, cy + dy + 26, C_GT, 12.5, "left", 700);
    tag(ctx, verdict, x0, cy + dy + 54, good ? C_GT : verdict === T.none || verdict === T.empty ? MUTED : C_BAD, wide ? 15 : 14, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.picLabel}>
        <span>{T.picLabel}</span>
        {T.pics.map((n, i) => <button key={n} type="button" className={two === (i === 1) ? "on" : ""} onClick={() => setTwo(i === 1)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Drag a box over its reference: intersection over union          */
/* ------------------------------------------------------------------ */

const OTHERS = ["B", "C", "D", "J", "F"] as const;
type Other = (typeof OTHERS)[number];
const boxOf = (k: Other): Bx => (k === "F" ? [...BOX_F] : [...BOXES[k]]) as Bx;
const refOf = (k: Other): CellId => (k === "F" || k === "J" ? "E" : "A");

export function IouFig() {
  const T = yoloFig.iou;
  const [which, setWhich] = useState<Other>("B");
  const [moved, setMoved] = useState(false);
  const pos = useRef<Bx>(boxOf("B"));
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, L = picLayout(w, h, wide, { side: 360, phone: 262 });
    pic(ctx, L, { two: which === "F", fade: 0.55, grid: 0.12 });
    const rid = refOf(which), A = BOXES[rid] as Bx, b = pos.current, ib = interOf(A, b), ia = areaOf(ib), un = areaOf(A) + areaOf(b) - ia, v = ia / un;
    const ca = DISH_COL[rid === "A" ? 0 : 1], cb = "#0e7fc7";
    // the two areas, then their overlap
    const fillBox = (q: Bx, col: string, a: number) => { if (q[2] <= q[0] || q[3] <= q[1]) return; ctx.save(); ctx.fillStyle = rgba(col, a); ctx.fillRect(X(L, q[0]), Y(L, q[1]), X(L, q[2]) - X(L, q[0]), Y(L, q[3]) - Y(L, q[1])); ctx.restore(); };
    fillBox(A, ca, 0.1); fillBox(b, cb, 0.1); fillBox(ib, cb, 0.34);
    boxes(ctx, L, [{ box: A, color: ca, lw: 2.8, tag: rid, at: "bl" }, { box: b, color: cb, lw: 2.4, tag: which, at: "tr" }]);
    const cx = X(L, (b[0] + b[2]) / 2), cy = Y(L, (b[1] + b[3]) / 2);
    grip(ctx, cx, cy, cb, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, cx, cy + 30, cb, 12, "center", 700);
    const orig = boxOf(which);
    f.add({ id: "box", x: cx, y: cy, r: 30, move: (mx, my) => {
      const ux = ((mx - L.px) * 256) / L.s, uy = ((my - L.py) * 256) / L.s;
      let nb = shift(orig, Math.round(ux - (orig[0] + orig[2]) / 2), Math.round(uy - (orig[1] + orig[3]) / 2));
      // a gentle snap onto the reference's top edge, so "on top of it" is reachable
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
    const loc = (v2: number) => v2.toLocaleString("en-US");
    tag(ctx, `${rid} ${T.area}  ${wA} × ${hA} = ${loc(areaOf(A))}`, x0, y, ca, sz, "left", 700); y += dy;
    tag(ctx, `${which} ${T.area}  ${wB} × ${hB} = ${loc(areaOf(b))}`, x0, y, cb, sz, "left", 700); y += dy;
    tag(ctx, `${T.inter}  ${wI} × ${hI} = ${loc(ia)}`, x0, y, INK, sz, "left", 700); y += dy;
    tag(ctx, `${T.union}  ${loc(areaOf(A))} + ${loc(areaOf(b))} − ${loc(ia)} = ${loc(un)}`, x0, y, INK, wide ? sz : 11.5, "left", 700); y += dy + 8;
    tag(ctx, `IoU = ${loc(ia)} ÷ ${loc(un)}`, x0, y, MUTED, sz, "left", 700);
    tag(ctx, n3(v), x0 + pw, y, cb, wide ? 30 : 22, "right", 800);
    y += wide ? 34 : 26;
    hbar(ctx, x0, y, pw, 12, v, cb);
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
/* 02 · NMS one step at a time (τ = 0.5, one plate)                     */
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
const RUN_AT = TAG_AT;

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
      const s = state[c.id], isPair = cur.kind === "cmp" && cur.id === c.id, at = RUN_AT[c.id as keyof typeof RUN_AT];
      if (isPair) return;
      if (s === "low") items.push({ box: c.box, color: C_BG, lw: 1.2, dash: [4, 4], alpha: 0.7 });
      else if (s === "gone") items.push({ box: c.box, color: C_BAD, lw: 1.4, dash: [5, 4], alpha: 0.75, tag: `${c.id} ${T.removed}`, at });
      else if (s === "kept") items.push({ box: c.box, color: DISH_COL[c.cls], lw: c.id === top && k < stages.length - 1 ? 3.2 : 2.6, tag: `${c.id} ${T.kept}`, at });
      else items.push({ box: c.box, color: DISH_COL[c.cls], lw: 1.4, alpha: 0.6, tag: c.id, at });
    });
    if (cur.kind === "cmp") {
      const a = BOXES[cur.top as CellId] as Bx, b = BOXES[cur.id as CellId] as Bx, ib = interOf(a, b);
      ctx.save(); ctx.fillStyle = rgba("#0e7fc7", 0.34 * g); ctx.fillRect(X(L, ib[0]), Y(L, ib[1]), X(L, ib[2]) - X(L, ib[0]), Y(L, ib[3]) - Y(L, ib[1])); ctx.restore();
      items.push({ box: b, color: cur.gone ? C_BAD : "#0e7fc7", lw: 2.4, dash: cur.gone && g > 0.99 ? [5, 4] : undefined, tag: `${cur.id} · IoU ${n3(cur.iou)}`, at: "bl" });
    }
    boxes(ctx, L, items);

    // the queue
    const x0 = wide ? L.px + L.s + 40 : 16, pw = wide ? w - x0 - 28 : w - 32;
    let y = wide ? L.py + 2 : L.py + L.s + 28;
    tag(ctx, `${T.queue} · τ = ${RUN_TAU}`, x0, y, MUTED, 12.5, "left", 700);
    y += wide ? 28 : 24;
    const rh = wide ? 28 : 24;
    sorted.forEach((c, i) => {
      const s = state[c.id], yy = y + i * rh, isCur = (cur.kind === "keep" && cur.id === c.id) || (cur.kind === "cmp" && cur.id === c.id);
      const col = s === "gone" ? C_BAD : s === "low" ? C_BG : DISH_COL[c.cls];
      if (isCur) { ctx.save(); ctx.fillStyle = rgba(col, 0.1); ctx.fillRect(x0 - 6, yy - rh / 2 + 2, pw + 12, rh - 4); ctx.restore(); }
      tag(ctx, c.id, x0, yy, col, 14, "left", 800);
      tag(ctx, NAMES[c.cls], x0 + 24, yy, MUTED, 12.5, "left", 600);
      tag(ctx, n3(c.score), x0 + (wide ? 92 : 82), yy, INK, 13, "left", 700);
      const st2 = s === "kept" ? T.kept : s === "gone" ? T.removed : s === "low" ? T.low : T.wait;
      tag(ctx, st2, x0 + pw, yy, s === "kept" ? col : s === "gone" ? C_BAD : MUTED, 12.5, "right", s === "wait" ? 600 : 800);
      if (s === "gone" || s === "low") seg(ctx, x0 - 2, yy, x0 + (wide ? 140 : 126), yy, rgba(col, 0.7), 1.4);
    });
    y += sorted.length * rh + (wide ? 12 : 8);
    const say = cur.kind === "sort" ? T.say.sort
      : cur.kind === "keep" ? fill(cur.alone ? T.say.keepAlone : T.say.keep, { id: cur.id })
        : cur.kind === "cmp" ? fill(cur.gone ? T.say.gone : T.say.spare, { a: cur.top, b: cur.id, v: n3(cur.iou), t: String(RUN_TAU) })
          : fill(T.say.done, { n: String(count) });
    tag(ctx, say, x0, y, cur.kind === "cmp" && cur.gone ? C_BAD : cur.kind === "done" ? C_GT : INK, wide ? 14 : 12.5, "left", 700);
    tag(ctx, `${T.count} ${count}${T.times}`, x0 + pw, y + (wide ? 28 : 24), MUTED, 12.5, "right", 700);
    tag(ctx, `${k + 1} / ${stages.length}`, x0, y + (wide ? 28 : 24), MUTED, 12, "left", 600);
  });
  const last = k >= stages.length - 1;
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={610}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={last ? "" : "on"} onClick={() => setK((v) => Math.min(stages.length - 1, v + 1))} disabled={last}>{T.next}</button>
        <button type="button" onClick={() => setK(0)}>{T.reset}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Slide the IoU threshold τ; with two plates no τ works           */
/* ------------------------------------------------------------------ */

const TAU_MIN = 0.4, TAU_MAX = 0.9;
function judge(two: boolean, tau: number) {
  const run = nms(two ? CANDS_TWO : CANDS_ONE, tau), kept = new Set(run.kept);
  const bowls = ["A", "B", "C", "D"].filter((id) => kept.has(id));
  const ok = bowls.length === 1 && !kept.has("J") && (!two || kept.has("F"));
  return { run, kept, bowls, ok };
}
const TAU_AT = TAG_AT;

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
      ...shownC.filter((c) => !J.kept.has(c.id)).map((c): TagBox => ({ box: c.box, color: C_BAD, lw: 1.4, dash: [5, 4], alpha: 0.8, tag: `${c.id} ${T.removed}`, at: TAU_AT[c.id as keyof typeof TAU_AT] })),
      ...shownC.filter((c) => J.kept.has(c.id)).map((c): TagBox => ({ box: c.box, color: DISH_COL[c.cls], lw: 2.6, tag: `${c.id} ${T.kept}`, at: TAU_AT[c.id as keyof typeof TAU_AT] })),
    ]);

    // the τ line with each comparison's IoU, and where the outcome is right
    const x0 = wide ? L.px + L.s + 48 : 22, tw = wide ? w - x0 - 40 : w - 44, ty = wide ? L.py + 112 : L.py + L.s + 66;
    const steps = 200;
    for (let i = 0; i < steps; i++) {
      const a = TAU_MIN + ((TAU_MAX - TAU_MIN) * (i + 0.5)) / steps, ok = judge(two, a).ok;
      ctx.save(); ctx.fillStyle = ok ? rgba(C_GT, 0.55) : rgba(C_BAD, 0.3); ctx.fillRect(x0 + (tw * i) / steps, ty + 32, tw / steps + 0.6, 7); ctx.restore();
    }
    const pairs = [["E", "J"], ["A", "B"], ["A", "C"], ...(two ? [["E", "F"]] : [])].map(([a, b]) => ({ a, b, v: iouOf(BOXES[a as CellId] as Bx, (b === "F" ? BOX_F : BOXES[b as CellId]) as Bx) }));
    const ticks = pairs.map((p) => ({ v: p.v, label: `${p.b} ${n3(p.v)}`, color: p.a === "E" ? DISH_COL[1] : DISH_COL[0], up: p.a !== "E", strong: true }));
    track(ctx, f, { id: "tau", x: x0, y: ty, w: tw, min: TAU_MIN, max: TAU_MAX, value: v, color: INK, t, hint: T.hint, hintDy: -40, ticks, size: 11.5,
      onMove: (nv) => { tau.current = Math.round(nv * 1000) / 1000; } });
    tag(ctx, String(TAU_MIN), x0, ty + 52, MUTED, 11.5, "center", 600);
    tag(ctx, String(TAU_MAX), x0 + tw, ty + 52, MUTED, 11.5, "center", 600);

    // readouts
    const ry = wide ? L.py + 18 : ty + 80;
    tag(ctx, T.tau, x0, ry, MUTED, 12.5, "left", 700);
    tag(ctx, n3(v), x0 + (wide ? 0 : tw), ry + (wide ? 34 : 0), INK, wide ? 30 : 18, wide ? "left" : "right", 800);
    let y = wide ? ty + 84 : ry + 30;
    const rows = J.run.steps.flatMap((s) => [...s.removed.map((x) => ({ ...x, top: s.keep, gone: true })), ...s.spared.map((x) => ({ ...x, top: s.keep, gone: false }))]).sort((a, b) => a.iou - b.iou);
    rows.forEach((r) => {
      tag(ctx, `IoU(${r.top}, ${r.id}) ${n3(r.iou)} ${r.gone ? ">" : "≤"} τ`, x0, y, r.gone ? C_BAD : INK, wide ? 13.5 : 12.5, "left", 700);
      tag(ctx, r.gone ? T.removed : T.kept, x0 + (wide ? 210 : 190), y, r.gone ? C_BAD : INK, 12.5, "left", 800);
      y += wide ? 25 : 22;
    });
    y += 8;
    let verdict = T.ok;
    if (!J.ok) {
      if (two && !J.kept.has("F")) verdict = J.kept.has("B") ? T.lostFB : T.lostF;
      else verdict = fill(T.dup, { n: String(J.bowls.length) });
    }
    tag(ctx, verdict, x0, y, J.ok ? C_GT : C_BAD, wide ? 15 : 13.5, "left", 800);
    tag(ctx, `${T.count} ${J.run.comparisons}${T.times}`, x0 + tw, y + (wide ? 28 : 24), MUTED, 12, "right", 600);
    tag(ctx, T.band, x0, y + (wide ? 28 : 24), MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={660}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.picLabel}>
        <span>{T.picLabel}</span>
        {T.pics.map((n, i) => <button key={n} type="button" className={two === (i === 1) ? "on" : ""} onClick={() => setTwo(i === 1)}>{n}</button>)}
      </div>
    </Figure>
  );
}

