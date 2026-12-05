"use client";

/** DETR essay figures for 04 (matching cost, Hungarian matching, why not a fixed order) and 05 (slots reading each other). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, fmt, grip, rgba, seg, tag, text, textWidth, useFig, type FigFrame } from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import {
  FINAL_ONE, FINAL_TWO, GT_ONE, GT_TWO, IMG, MID_ONE, MID_TWO, NONE, argmax, bestAssign, cost, costMatrix, giou, greedy, hull, inter, iou,
  evalBoxes, layer1Slots, matchAmong, nmsSlots, selfAttnAmong, totalLoss, type Box, type GtItem, type SlotOut,
} from "./detr-math";
import { BAD, CAT, GTC, NONE as NONE_COL, X, Y, U, V, box, boxTag, clsCol, head, note, pic, split, wrap, type Pic } from "./detr-figs-kit";
import { detrFig } from "./detr-essay-copy";

const N = detrFig.names;
const NAMES5 = [N.bowl, N.plate, N.rice, N.spoon, N.none];
const gtName = (g: GtItem) => (g.name === "plate1" ? N.plate1 : g.name === "plate2" ? N.plate2 : NAMES5[g.cls]);
const centre = (b: Box): [number, number] => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
const MIN_SIDE = 12;
type Corner = "tl" | "tr" | "bl" | "br";

/** Centre and corner handles that move or resize a box held in picture pixels. */
function boxHandles(f: FigFrame, L: Pic, id: string, get: () => Box, set: (b: Box) => void) {
  const b = get(), [cx, cy] = centre(b);
  f.add({
    id: `${id}c`, x: X(L, cx), y: Y(L, cy), r: 22,
    move: (mx, my) => {
      const b0 = get(), hw = (b0[2] - b0[0]) / 2, hh = (b0[3] - b0[1]) / 2;
      const u = clamp(U(L, mx), hw - 20, IMG + 20 - hw), v = clamp(V(L, my), hh - 20, IMG + 20 - hh);
      set([u - hw, v - hh, u + hw, v + hh]);
    },
  });
  f.add({
    id: `${id}k`, x: X(L, b[2]), y: Y(L, b[3]), r: 16,
    move: (mx, my) => { const b0 = get(); set([b0[0], b0[1], clamp(U(L, mx), b0[0] + MIN_SIDE, IMG + 10), clamp(V(L, my), b0[1] + MIN_SIDE, IMG + 10)]); },
  });
}
function cornerDot(ctx: Ctx, L: Pic, b: Box, color: string) {
  const x = X(L, b[2]), y = Y(L, b[3]);
  ctx.save(); ctx.fillStyle = "#ffffff"; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.fillRect(x - 4.5, y - 4.5, 9, 9); ctx.strokeRect(x - 4.5, y - 4.5, 9, 9); ctx.restore();
}

/* ------------------------------------------------------------------ */
/* 04 · The cost of one pair: drag slot 2's box onto the 뚝배기, then away */
/* ------------------------------------------------------------------ */

const SLOT2 = MID_ONE[1];

export function CostFig() {
  const T = detrFig.cost;
  const b = useRef<Box>([...SLOT2.box] as Box);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const S = split(w, h, { share: 0.38 }), L = S.L, gt = GT_ONE[0], B = b.current;
    const c = cost({ p: SLOT2.p, box: B }, gt), I = iou(B, gt.box), G = giou(B, gt.box);
    pic(ctx, L, { loading: T.loading });
    const H = hull(B, gt.box);
    box(ctx, L, H, rgba("#141821", 0.45), 1.2, [3, 4]);
    if (inter(B, gt.box) > 0) {
      const ib: Box = [Math.max(B[0], gt.box[0]), Math.max(B[1], gt.box[1]), Math.min(B[2], gt.box[2]), Math.min(B[3], gt.box[3])];
      ctx.save(); ctx.fillStyle = rgba(GTC, 0.14); ctx.fillRect(X(L, ib[0]), Y(L, ib[1]), X(L, ib[2]) - X(L, ib[0]), Y(L, ib[3]) - Y(L, ib[1])); ctx.restore();
    }
    box(ctx, L, gt.box, GTC, 2.2, [6, 4]);
    box(ctx, L, B, CAT, 2.6);
    boxTag(ctx, L, gt.box, T.gt, GTC, "tl");
    boxTag(ctx, L, B, `${T.slot} ${N.bowl} ${SLOT2.p[0].toFixed(2)}`, CAT, "bl");
    if (H[2] - H[0] > (gt.box[2] - gt.box[0]) + 8 || H[3] - H[1] > (gt.box[3] - gt.box[1]) + 8) tag(ctx, T.hull, X(L, H[2]) - 4, Y(L, H[1]) + 12, MUTED, 11.5, "right", 600);
    cornerDot(ctx, L, B, CAT);
    const [cx, cy] = centre(B);
    grip(ctx, X(L, cx), Y(L, cy), CAT, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, X(L, cx), Y(L, cy) + 30, CAT, 12, "center", 700);
    boxHandles(f, L, "b", () => b.current, (nb) => { b.current = nb; if (!moved) setMoved(true); });
    // the three terms, signed, around zero
    let y = S.y + 6;
    head(ctx, T.head, S.x, y); y += 34;
    const lw = S.wide ? 150 : 120, bx = S.x + lw, bw = S.pw - lw - 56, lo = -1, hi = 5, k = bw / (hi - lo), z = bx - lo * k;
    const rows: [string, number, string][] = [[T.terms[0], -c.prob, GTC], [T.terms[1], 5 * c.L1, CAT], [T.terms[2], 2 * (1 - c.G), CAT]];
    const bar = (label: string, v: number, col: string, yy: number, bold = false) => {
      tag(ctx, label, S.x, yy + 7, bold ? INK : MUTED, bold ? 13.5 : 12.5, "left", bold ? 800 : 600);
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(bx, yy, bw, 14); ctx.restore();
      const vv = clamp(v, lo, hi);
      ctx.save(); ctx.fillStyle = rgba(col, bold ? 0.9 : 0.7); ctx.fillRect(Math.min(z, z + vv * k), yy, Math.abs(vv * k), 14); ctx.restore();
      if (v > hi) text(ctx, "»", bx + bw - 6, yy + 7, "#ffffff", 12, "center", 800);
      tag(ctx, fmt(v, 3), bx + bw + 8, yy + 7, bold ? INK : MUTED, bold ? 14 : 12.5, "left", bold ? 800 : 700);
    };
    rows.forEach(([lab, v, col], i) => bar(lab, v, col, y + i * 30));
    y += 3 * 30 + 6;
    seg(ctx, bx, y - 4, bx + bw, y - 4, "rgba(15,23,42,0.18)", 1);
    bar(T.total, c.total, c.total < 0.3 ? GTC : CAT, y + 6, true);
    seg(ctx, z, S.y + 34, z, y + 26, INK, 1.2);
    text(ctx, "0", z, y + 36, MUTED, 11, "center", 600);
    y += 62;
    tag(ctx, `IoU ${fmt(I, 3)}   ·   GIoU ${fmt(G, 3)}`, S.x, y, INK, 13.5, "left", 700); y += 26;
    wrap(ctx, I <= 0 ? T.apart : T.near, S.x, y, S.pw, I <= 0 ? BAD : MUTED, 12.5);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={640}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { b.current = [...SLOT2.box] as Box; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · The whole table: drag any slot's box and watch the pairs flip   */
/* ------------------------------------------------------------------ */

const initBoxes = (two: boolean) => (two ? MID_TWO : MID_ONE).map((s) => [...s.box] as Box);
const MID_AT: Corner[] = ["bl", "br", "tr", "bl", "bl", "tl"];

export function AssignFig() {
  const T = detrFig.assign;
  const [two, setTwo] = useState(false);
  const boxes = useRef<{ one: Box[]; two: Box[] }>({ one: initBoxes(false), two: initBoxes(true) });
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const S = split(w, h, { share: 0.38 }), L = S.L, key = two ? "two" : "one", bs = boxes.current[key];
    const slots: SlotOut[] = (two ? MID_TWO : MID_ONE).map((s, i) => ({ p: s.p, box: bs[i] })), gts = two ? GT_TWO : GT_ONE;
    const C = costMatrix(slots, gts).map((r) => r.map((c) => c.total)), best = bestAssign(C), gr = greedy(C);
    pic(ctx, L, { two, loading: T.loading });
    gts.forEach((g) => box(ctx, L, g.box, GTC, 2, [6, 4]));
    slots.forEach((s, i) => { const k = argmax(s.p); box(ctx, L, s.box, k === NONE ? rgba(NONE_COL, 0.9) : clsCol(k), best.pick.includes(i) ? 2.8 : 1.8); });
    best.pick.forEach((i, j) => {
      const [a, b2] = centre(slots[i].box), [c, d] = centre(gts[j].box);
      seg(ctx, X(L, a), Y(L, b2), X(L, c), Y(L, d), GTC, 2.4, undefined, "round");
    });
    slots.forEach((s, i) => { const k = argmax(s.p); boxTag(ctx, L, s.box, `${i + 1}`, k === NONE ? NONE_COL : clsCol(k), MID_AT[i]); cornerDot(ctx, L, s.box, k === NONE ? NONE_COL : clsCol(k)); });
    const [gx, gy] = centre(bs[0]);
    grip(ctx, X(L, gx), Y(L, gy), CAT, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, X(L, gx), Y(L, gy) + 28, CAT, 12, "center", 700);
    bs.forEach((_, i) => boxHandles(f, L, `s${i}`, () => boxes.current[key][i], (nb) => { boxes.current[key][i] = nb; if (!moved) setMoved(true); }));
    // the cost table
    let y = S.y + 6;
    head(ctx, T.head, S.x, y); y += 30;
    const cw0 = S.wide ? 62 : 50, cw = Math.min(S.wide ? 92 : 70, (S.pw - cw0) / gts.length), rh = S.wide ? 28 : 26;
    gts.forEach((g, j) => text(ctx, gtName(g), S.x + cw0 + cw * j + cw / 2, y, GTC, S.wide ? 12.5 : 11.5, "center", 700));
    y += 14;
    slots.forEach((s, i) => {
      const yy = y + i * rh, k = argmax(s.p);
      text(ctx, `${T.slot} ${i + 1}`, S.x, yy + rh / 2, k === NONE ? MUTED : clsCol(k), 12.5, "left", 700);
      gts.forEach((_, j) => {
        const x = S.x + cw0 + cw * j, on = best.pick[j] === i, gre = gr[j] === i;
        ctx.save(); ctx.fillStyle = on ? rgba(CAT, 0.14) : i % 2 ? "rgba(15,23,42,0.025)" : "#ffffff"; ctx.fillRect(x + 1, yy + 1, cw - 2, rh - 2); ctx.restore();
        if (on) { ctx.save(); ctx.strokeStyle = CAT; ctx.lineWidth = 2.4; ctx.strokeRect(x + 2, yy + 2, cw - 4, rh - 4); ctx.restore(); }
        text(ctx, fmt(C[i][j], 2), x + cw / 2, yy + rh / 2, on ? INK : MUTED, S.wide ? 12.5 : 11.5, "center", on ? 800 : 600);
        if (gre) seg(ctx, x + cw / 2 - 18, yy + rh - 5, x + cw / 2 + 18, yy + rh - 5, new Set(gr).size < gr.length ? BAD : INK, 1.6, [3, 3]);
      });
    });
    y += slots.length * rh + 22;
    tag(ctx, `${T.total} ${fmt(best.total, 3)}   ·   ${T.tried} ${best.tried}${T.ways}`, S.x, y, INK, 13, "left", 700); y += 24;
    const conflict = new Set(gr).size < gr.length;
    tag(ctx, T.legendBest, S.x, y, CAT, 12, "left", 700); y += 20;
    wrap(ctx, conflict ? T.conflict : T.legendGreedy, S.x, y, S.pw, conflict ? BAD : MUTED, 12, 17, 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={720}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pic}>
        <span>{T.pic}</span>
        {T.pics.map((s, i) => <button key={s} type="button" className={(i === 1) === two ? "on" : ""} onClick={() => setTwo(i === 1)}>{s}</button>)}
        {moved ? <button type="button" onClick={() => { boxes.current = { one: initBoxes(false), two: initBoxes(true) }; setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · Flip the order of the answer sheet: matching against a fixed order */
/* ------------------------------------------------------------------ */

export function OrderFig() {
  const T = detrFig.order;
  const [rev, setRev] = useState(false);
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, gts = rev ? [...GT_ONE].reverse() : GT_ONE;
    const colW = wide ? (w - 54) / 2 : w - 28, rows = MID_ONE.length;
    (["match", "fixed"] as const).forEach((rule, ci) => {
      const x0 = wide ? 18 + ci * (colW + 18) : 14, y0 = wide ? 14 : 12 + ci * (h / 2);
      const r = totalLoss(MID_ONE, gts, rule);
      if (wide && ci === 1) seg(ctx, x0 - 9, 12, x0 - 9, h - 12, "rgba(15,23,42,0.1)", 1);
      head(ctx, T.cols[ci], x0, y0 + 6);
      // the answer sheet in its written order
      let lx = x0;
      tag(ctx, T.sheet, lx, y0 + 32, MUTED, 12, "left", 600);
      lx += textWidth(ctx, T.sheet, 12, 600) + 8;
      gts.forEach((g, j) => { const s = `${j + 1}. ${gtName(g)}`; tag(ctx, s, lx, y0 + 32, GTC, 12, "left", 700); lx += textWidth(ctx, s, 12, 700) + 10; });
      // a small picture with who learns what
      const ps = wide ? Math.min(170, h - 70) : 0, L: Pic = { px: x0, py: y0 + 50, s: ps };
      if (wide) {
        pic(ctx, L, { fade: 0.85, loading: T.loading });
        gts.forEach((g) => box(ctx, L, g.box, GTC, 1.4, [5, 3]));
        r.pick.forEach((i, j) => {
          const s = MID_ONE[i], [a, b2] = centre(s.box), [c, d] = centre(gts[j].box);
          box(ctx, L, s.box, clsCol(gts[j].cls), 1.8);
          seg(ctx, X(L, a), Y(L, b2), X(L, c), Y(L, d), ci === 0 ? GTC : BAD, 2, undefined, "round");
          boxTag(ctx, L, s.box, String(i + 1), clsCol(gts[j].cls), "tl", 10.5);
        });
      }
      // per-slot target and loss
      const rx = wide ? x0 + ps + 16 : x0, rw = wide ? colW - ps - 16 : colW, ry = y0 + (wide ? 56 : 52), rh = wide ? 26 : 24;
      const tw0 = wide ? 50 : 46, tw1 = 52, bw = rw - tw0 - tw1 - 52, maxL = 13;
      r.t.forEach((tg, i) => {
        const yy = ry + i * rh, L2 = r.terms[i].total;
        text(ctx, `${T.slot} ${i + 1}`, rx, yy + 8, INK, 12, "left", 700);
        text(ctx, NAMES5[tg.cls], rx + tw0, yy + 8, clsCol(tg.cls), 12, "left", 700);
        ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(rx + tw0 + tw1, yy + 2, bw, 12); ctx.restore();
        ctx.save(); ctx.fillStyle = L2 > 2.5 ? BAD : rgba(CAT, 0.75); ctx.fillRect(rx + tw0 + tw1, yy + 2, bw * Math.min(1, L2 / maxL), 12); ctx.restore();
        tag(ctx, fmt(L2, 3), rx + tw0 + tw1 + bw + 6, yy + 8, L2 > 2.5 ? BAD : MUTED, 12, "left", 700);
      });
      const ty = ry + rows * rh + 14;
      tag(ctx, `${T.sum} ${fmt(r.total, 3)}`, rx, ty, ci === 0 ? GTC : BAD, 15, "left", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.order}>
        <span>{T.order}</span>
        {T.orders.map((s, i) => <button key={s} type="button" className={(i === 1) === rev ? "on" : ""} onClick={() => setRev(i === 1)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Without self-attention, slot 2 cannot see what slot 1 does      */
/* ------------------------------------------------------------------ */

const SLOT_COL = ["#c27300", "#7c3aed", "#2a6fd6", "#c0267a", "#5b6475", "#0e9488"];
/** Slot 2's self-attention row as one 100% bar, with a label inside each share that is wide enough. */
function slotShares(ctx: Ctx, x: number, y: number, w: number, h: number, sa: number[], name: string) {
  ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(x, y, w, h); ctx.restore();
  let cx = x;
  sa.forEach((v, i) => {
    const sw = w * v;
    if (sw < 0.5) return;
    ctx.save(); ctx.fillStyle = rgba(SLOT_COL[i], 0.85); ctx.fillRect(cx, y, Math.max(0, sw - 1.5), h); ctx.restore();
    const pc = `${Math.round(v * 100)}%`, opts = [`${name} ${i + 1} ${pc}`, `${i + 1}: ${pc}`, String(i + 1)];
    const lab = opts.find((o) => textWidth(ctx, o, 12, 700) + 8 < sw);
    if (lab) text(ctx, lab, cx + sw / 2, y + h / 2 + 0.5, "#ffffff", 12, "center", 700);
    cx += sw;
  });
}
const L1_ONE = layer1Slots(false);
const CASES = [[true, true, true, true, true, true], [false, true, true, true, true, true]];
const SELF_AT: Corner[] = ["bl", "tl", "tr", "bl", "bl", "tl"];

export function SelfFig() {
  const T = detrFig.self;
  const [on, setOn] = useState(false);
  const [cs, setCs] = useState(0);
  const { ref, props } = useFig((ctx, w, h, _t, f) => {
    const S = split(w, h, { share: 0.36 }), L = S.L, present = CASES[cs];
    const rows = CASES.map((pr) => ({ pr, m: matchAmong(L1_ONE, GT_ONE, pr), sa: selfAttnAmong(pr, on)[1] }));
    const R = rows[cs];
    pic(ctx, L, { loading: T.loading });
    // what slot 2 reads from the other slots
    L1_ONE.forEach((s, i) => {
      if (!present[i] || i === 1 || R.sa[i] < 0.005) return;
      const [a, b2] = centre(L1_ONE[1].box), [c, d] = centre(s.box);
      seg(ctx, X(L, a), Y(L, b2), X(L, c), Y(L, d), rgba(SLOT_COL[i], 0.85), 1 + 12 * R.sa[i], undefined, "round");
    });
    L1_ONE.forEach((s, i) => {
      const k = argmax(s.p);
      if (!present[i]) { box(ctx, L, s.box, rgba(NONE_COL, 0.7), 1.4, [4, 4]); return; }
      box(ctx, L, s.box, k === NONE ? rgba(NONE_COL, 0.8) : SLOT_COL[i], i < 2 ? 2.6 : 1.8);
    });
    L1_ONE.forEach((s, i) => {
      const k = argmax(s.p);
      boxTag(ctx, L, s.box, present[i] ? `${i + 1} ${NAMES5[k]} ${Math.max(...s.p).toFixed(2)}` : `${i + 1} ${T.gone}`, present[i] ? SLOT_COL[i] : NONE_COL, SELF_AT[i], 11);
    });
    // the two situations side by side
    let y = S.y + 6;
    head(ctx, T.head, S.x, y); y += 28;
    const bw = S.pw;
    rows.forEach((row, ri) => {
      const yy = y + ri * (S.wide ? 118 : 112), bowlSlot = row.m.pick[0], target = bowlSlot === 1 ? N.bowl : N.none;
      if (ri === cs) { ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.045)"; ctx.fillRect(S.x - 8, yy - 14, bw + 14, 104); ctx.restore(); }
      tag(ctx, T.cases[ri], S.x, yy, INK, 13, "left", 800);
      tag(ctx, `${T.match} ${T.slot} ${bowlSlot + 1}`, S.x, yy + 24, MUTED, 12.5, "left", 600);
      const tx = S.x + textWidth(ctx, `${T.match} ${T.slot} ${bowlSlot + 1}`, 12.5, 600) + 16;
      tag(ctx, `${T.target} ${target}`, tx, yy + 24, bowlSlot === 1 ? CAT : MUTED, 12.5, "left", 800);
      tag(ctx, T.input, S.x, yy + 48, MUTED, 12, "left", 600);
      slotShares(ctx, S.x, yy + 58, bw, 24, row.sa, T.slot);
      f.add({ id: `c${ri}`, x: S.x + bw / 2, y: yy + 38, w: bw + 14, hh: 104, tap: () => setCs(ri) });
    });
    y += 2 * (S.wide ? 118 : 112) + 4;
    const same = rows[0].sa.every((v, i) => Math.abs(v - rows[1].sa[i]) < 1e-9);
    wrap(ctx, same ? T.same : T.differ, S.x, y, S.pw, same ? BAD : GTC, 13, 19, 700);
    if (f.fresh) note(ctx, T.hint, S.wide ? S.x + S.pw : S.x, S.wide ? S.y + 6 : y + 40, MUTED, 12, S.wide ? "right" : "left");
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={680}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.sa}>
        <span>{T.sa}</span>
        {T.sas.map((s, i) => <button key={s} type="button" className={(i === 0) === on ? "on" : ""} onClick={() => setOn(i === 0)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · NMS on the first layer and on the last layer                    */
/* ------------------------------------------------------------------ */

const LAYER_AT: Corner[] = ["bl", "br", "tr", "bl", "bl", "tl"];

export function NmsLayersFig() {
  const T = detrFig.layers;
  const [two, setTwo] = useState(false);
  const [on, setOn] = useState(false);
  const { ref, props } = useFig((ctx, w, h) => {
    const wide = w >= 620, gts = two ? GT_TWO : GT_ONE;
    const sets: SlotOut[][] = [layer1Slots(two), two ? FINAL_TWO : FINAL_ONE];
    const s = wide ? Math.min((w - 90) / 2, h - 96) : Math.min(w - 28, (h - 200) / 2);
    sets.forEach((slots, li) => {
      const L: Pic = wide ? { px: Math.round(w / 2 - s - 24 + li * (s + 48)), py: 40, s } : { px: Math.round((w - s) / 2), py: 34 + li * (s + 94), s };
      head(ctx, T.cols[li], L.px, L.py - 18);
      pic(ctx, L, { two, loading: T.loading });
      const live = slots.map((_, i) => i).filter((i) => argmax(slots[i].p) < NONE);
      const n = on ? nmsSlots(slots, 0.5) : { kept: live, removed: [] as number[] };
      n.removed.forEach((i) => box(ctx, L, slots[i].box, BAD, 2, [5, 4]));
      n.kept.forEach((i) => box(ctx, L, slots[i].box, clsCol(argmax(slots[i].p)), 2.4));
      n.kept.forEach((i) => { const k = argmax(slots[i].p); boxTag(ctx, L, slots[i].box, `${i + 1} ${NAMES5[k]} ${slots[i].p[k].toFixed(2)}`, clsCol(k), LAYER_AT[i], 11); });
      n.removed.forEach((i) => boxTag(ctx, L, slots[i].box, `${i + 1} ${T.removed}`, BAD, LAYER_AT[i], 11));
      const e = evalBoxes(slots, n.kept, gts), ok = e.missed === 0 && e.extra.length === 0;
      const ry = L.py + s + 20;
      tag(ctx, `${T.found} ${e.hit.length}/${gts.length}`, L.px, ry, ok ? GTC : e.missed ? BAD : INK, 13.5, "left", 800);
      const tx = L.px + textWidth(ctx, `${T.found} ${e.hit.length}/${gts.length}`, 13.5, 800) + 14;
      tag(ctx, `${T.extra} ${e.extra.length}`, tx, ry, e.extra.length ? BAD : MUTED, 13, "left", 700);
      if (e.missed) tag(ctx, T.lost, L.px, ry + 22, BAD, 12.5, "left", 700);
      else if (ok) tag(ctx, T.ok, L.px, ry + 22, GTC, 12.5, "left", 700);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={850}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pic}>
        <span>{T.pic}</span>
        {T.pics.map((s, i) => <button key={s} type="button" className={(i === 1) === two ? "on" : ""} onClick={() => setTwo(i === 1)}>{s}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.nms}>
        <span>{T.nms}</span>
        {T.nmss.map((s, i) => <button key={s} type="button" className={(i === 1) === on ? "on" : ""} onClick={() => setOn(i === 1)}>{s}</button>)}
      </div>
    </Figure>
  );
}
