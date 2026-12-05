"use client";

/** Open-vocabulary essay figures for 06 (visual prompt, prompt-free) and 07 (fusing names into the image path). */

import { useRef, useState } from "react";
import { Figure } from "./fig-frame";
import { INK, MUTED, chip, clamp, disc, fmt, grip, plane, rgba, seg, tag, text, useFig, vec, type Bounds } from "./fig-kit";
import type { Ctx } from "./kit";
import { ovFig } from "./ov-essay-copy";
import {
  EMB, IDX, IMG, LOOSE_BOX, NC, PROMPT_BOX0, TEXT, YOLOE, anyScore, bestName, gateOf, heatFor, idAt, keptCells, maxDot, score, topQueries, unit, visualPrompt,
  type Box, type Name,
} from "./ov-essay-math";
import { AMBER, GREEN, NCOL, arrowPx, cellCol, cellVal, cellXY, heatPic, letters, outline, photoK, type Pic } from "./ov-figkit";

const NM = ovFig.names;

/* ------------------------------------------------------------------ */
/* 06 · Visual prompt: draw a box, its cells make the "name"            */
/* ------------------------------------------------------------------ */

const VB: Bounds = [-1.3, 1.3, -1.25, 1.25];

export function VisualFig() {
  const T = ovFig.visual;
  const box = useRef<Box>([...PROMPT_BOX0]);
  const [pooled, setPooled] = useState(false);
  const [moved, setMoved] = useState(false);
  const grabRef = useRef({ on: false, du: 0, dv: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 120 || h < 120) return;
    const wide = w >= 620, b = box.current, vp = visualPrompt(b, pooled);
    const s = wide ? Math.min(h - 58, w * 0.42) : Math.min(w - 32, 300);
    const L: Pic = wide ? { px: 16, py: 38, s } : { px: (w - s) / 2, py: 34, s };
    heatPic(ctx, L, vp.p ? heatFor(vp.p) : null, { color: AMBER, loading: ovFig.loading });
    letters(ctx, L, ["A", "E"]);
    tag(ctx, T.paint, L.px, L.py - 16, INK, 13, "left", 800);
    // the prompt box and its handles
    const k = photoK(L), X1 = L.px + b[0] * k, Y1 = L.py + b[1] * k, X2 = L.px + b[2] * k, Y2 = L.py + b[3] * k;
    vp.cells.forEach((i, j) => {
      const [x, y, c] = cellXY(L, i);
      disc(ctx, x + c / 2, y + c / 2, 3, AMBER);
      if (vp.w.length) tag(ctx, fmt(vp.w[j]), x + c - 4, y + 12, AMBER, 11, "right", 800);
    });
    ctx.save(); ctx.strokeStyle = AMBER; ctx.lineWidth = 2.4; ctx.setLineDash([7, 4]); ctx.strokeRect(X1, Y1, X2 - X1, Y2 - Y1); ctx.restore();
    grip(ctx, X2, Y2, AMBER, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, X2 + 16, Y2 + 2, AMBER, 12, X2 + 120 > L.px + L.s ? "right" : "left", 700);
    const clampBox = (bb: Box): Box => {
      const bw = bb[2] - bb[0], bh = bb[3] - bb[1];
      const x1 = clamp(bb[0], 0, IMG - bw), y1 = clamp(bb[1], 0, IMG - bh);
      return [x1, y1, x1 + bw, y1 + bh];
    };
    f.add({ id: "corner", x: X2, y: Y2, r: 24, move: (px, py) => {
      const nx = clamp((px - L.px) / k, b[0] + 38, IMG), ny = clamp((py - L.py) / k, b[1] + 38, IMG);
      box.current = [b[0], b[1], nx, ny];
      if (!moved) setMoved(true);
    } });
    const grab = grabRef.current;
    f.add({ id: "move", x: (X1 + X2) / 2, y: (Y1 + Y2) / 2, w: X2 - X1, hh: Y2 - Y1, move: (px, py) => {
      const u = (px - L.px) / k, v = (py - L.py) / k;
      if (!grab.on) { grab.on = true; grab.du = u - b[0]; grab.dv = v - b[1]; }
      const bw = b[2] - b[0], bh = b[3] - b[1];
      box.current = clampBox([u - grab.du, v - grab.dv, u - grab.du + bw, v - grab.dv + bh]);
      if (!moved) setMoved(true);
    } });
    if (!vp.p) tag(ctx, T.empty, L.px + L.s / 2, L.py + L.s / 2, MUTED, 13, "center", 700);

    // the plane: semantic directions of the cells in the box, and the prompt embedding they make
    const P = wide ? plane(L.px + s + 30, 16, Math.min(300, w - L.px - s - 260), h - 32, VB) : plane(16, L.py + s + 14, 200, 200, VB);
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.12)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(P.X(0), P.Y(0), P.k, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    (["gukbap", "kkak"] as Name[]).forEach((n) => {
      const d = TEXT[n];
      arrowPx(ctx, P.X(0), P.Y(0), P.X(d[0]), P.Y(d[1]), rgba(NCOL[n], 0.35), 1.6, [4, 4]);
      tag(ctx, `${T.textOf} ${NM[n]}`, P.X(d[0] * 1.12), P.Y(d[1] * 1.12), rgba(NCOL[n], 0.7), 11.5, d[0] > 0.3 ? "left" : "center", 700);
    });
    vp.cells.forEach((i, j) => {
      const u = unit(EMB[i]);
      vec(ctx, P, [0, 0], [u[0] * 0.92, u[1] * 0.92], rgba(cellCol(i), 0.35 + 0.65 * Math.min(1, vp.w[j] * 2.5)), 1 + 7 * vp.w[j]);
    });
    if (vp.p) {
      vec(ctx, P, [0, 0], vp.p, AMBER, 3.6);
      tag(ctx, T.prompt, P.X(vp.p[0]) - 12, P.Y(vp.p[1]) + 4, AMBER, 12.5, "right", 800);
    }
    // readout
    const rx = wide ? P.X(VB[1]) + 26 : 16 + 200 + 12, ry = wide ? 66 : L.py + s + 40;
    tag(ctx, wide ? (pooled ? T.modeP : T.modeS) : pooled ? T.pool : T.savpe, rx, ry, INK, 13, "left", 800);
    tag(ctx, `${T.cells} ${vp.cells.length}`, rx, ry + 26, MUTED, 12.5, "left", 600);
    if (vp.p) {
      tag(ctx, T.scoreA, rx, ry + 60, MUTED, 12.5, "left", 600);
      tag(ctx, fmt(score(EMB[IDX.A], vp.p)), rx, ry + 88, AMBER, wide ? 24 : 20, "left", 800);
      tag(ctx, T.scoreE, rx, ry + 122, MUTED, 12.5, "left", 600);
      tag(ctx, fmt(score(EMB[IDX.E], vp.p)), rx, ry + 150, NCOL.kkak, wide ? 24 : 20, "left", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={{ ...props, onPointerUp: (e) => { grabRef.current.on = false; props.onPointerUp(e); }, onPointerCancel: (e) => { grabRef.current.on = false; props.onPointerCancel(e); } }} h={420} hm={570}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mix}>
        <span>{T.mix}</span>
        <button type="button" className={!pooled ? "on" : ""} onClick={() => setPooled(false)}>{T.savpe}</button>
        <button type="button" className={pooled ? "on" : ""} onClick={() => setPooled(true)}>{T.pool}</button>
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { box.current = [...LOOSE_BOX]; setMoved(true); }}>{T.loose}</button>
        {moved ? <button type="button" onClick={() => { box.current = [...PROMPT_BOX0]; setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · Prompt-free: one "anything here" embedding, a threshold δ       */
/* ------------------------------------------------------------------ */

const LOG_LO = -4, LOG_HI = 0;
/** x slot of each cell on the log axis: the followed cells C, D, B, A, E spread out, the rest in between. */
const X_ORDER = [0, 12, 1, 13, 4, 14, 8, 15, 9, 11, 5, 10, 3, 6, 7, 2];
const SLOT = Array.from({ length: NC }, (_, i) => X_ORDER.indexOf(i));

export function FreeFig() {
  const T = ovFig.free;
  const [lg, setLg] = useState(-3);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 120 || h < 120) return;
    const wide = w >= 620, delta = Math.pow(10, lg), keep = new Set(keptCells(delta));
    const s = wide ? Math.min(h - 58, w * 0.38) : Math.min(w - 32, 280);
    const L: Pic = wide ? { px: 16, py: 38, s } : { px: (w - s) / 2, py: 34, s };
    heatPic(ctx, L, null, { fade: 0.85, loading: ovFig.loading });
    for (let i = 0; i < NC; i++) {
      const [x, y, c] = cellXY(L, i);
      if (keep.has(i)) {
        outline(ctx, L, i, GREEN, 2.4);
        const n = bestName(i), ok = score(EMB[i], TEXT[n]) >= 0.1;
        tag(ctx, ok ? NM[n] : "?", x + c / 2, y + c * 0.68, ok ? NCOL[n] : MUTED, c < 50 ? 11 : 12, "center", 800);
      } else {
        ctx.fillStyle = "rgba(255,255,255,0.62)"; ctx.fillRect(x + 1, y + 1, c - 2, c - 2);
      }
    }
    letters(ctx, L);
    tag(ctx, T.paint, L.px, L.py - 16, INK, 13, "left", 800);

    // the log axis with one dot per cell and the δ line
    const ax = wide ? L.px + s + 70 : 52, aw = wide ? 150 : w - 52 - 96, ay = wide ? 30 : L.py + s + 30, ah = wide ? h - 60 : 160;
    const Yl = (l: number) => ay + ah - ((clamp(l, LOG_LO, LOG_HI) - LOG_LO) / (LOG_HI - LOG_LO)) * ah;
    seg(ctx, ax, ay, ax, ay + ah, "rgba(15,23,42,0.3)", 1);
    [-4, -3, -2, -1, 0].forEach((l) => {
      seg(ctx, ax - 4, Yl(l), ax, Yl(l), MUTED, 1);
      text(ctx, l === 0 ? "1" : `10${["⁻⁴", "⁻³", "⁻²", "⁻¹"][l + 4]}`, ax - 8, Yl(l), MUTED, 11, "right", 600);
    });
    tag(ctx, T.axis, ax, ay - 14, MUTED, 11.5, "left", 700);
    anyScore.forEach((v, i) => {
      const x = ax + 16 + SLOT[i] * ((aw - 30) / 15), y = Yl(Math.log10(v)), on = keep.has(i);
      disc(ctx, x, y, idAt(i) ? 5.5 : 4.2, on ? cellCol(i) : "rgba(139,147,161,0.45)", "#ffffff", 1.2);
      const id = idAt(i);
      if (id) tag(ctx, id, x + 8, y - 8, on ? INK : MUTED, 11.5, "left", 800);
    });
    const dy = Yl(lg);
    seg(ctx, ax, dy, ax + aw, dy, AMBER, 2);
    grip(ctx, ax + aw, dy, AMBER, t, f.fresh && !f.reduce);
    tag(ctx, `δ = ${String(Number(delta.toPrecision(2)))}`, ax + aw + 18, dy - 12, AMBER, 13, "left", 800);
    if (Math.abs(lg + 3) < 0.03) tag(ctx, T.default, ax + aw + 18, dy + 8, MUTED, 11.5, "left", 600);
    if (f.fresh) tag(ctx, T.hint, ax + aw + 18, dy + 26, AMBER, 12, "left", 700);
    f.add({ id: "d", x: ax + aw, y: dy, r: 26, move: (_, py) => {
      let l = LOG_LO + ((ay + ah - py) / ah) * (LOG_HI - LOG_LO);
      l = clamp(l, LOG_LO, LOG_HI - 0.05);
      if (Math.abs(l + 3) < 0.08) l = -3;
      setLg(Math.round(l * 100) / 100);
    } });

    // readout
    const n = keep.size, rx = wide ? ax + aw + 110 : 16, ry = wide ? 56 : ay + ah + 34;
    tag(ctx, `${T.kept} ${n} / ${NC}`, rx, ry, GREEN, wide ? 20 : 17, "left", 800);
    tag(ctx, `${T.compare}`, rx, ry + (wide ? 36 : 28), MUTED, 12.5, "left", 600);
    tag(ctx, `${n} × ${YOLOE.vocab.toLocaleString("en-US")} = ${(n * YOLOE.vocab).toLocaleString("en-US")}`, rx, ry + (wide ? 60 : 50), INK, 14, "left", 800);
    tag(ctx, `${T.all} ${NC} × ${YOLOE.vocab.toLocaleString("en-US")} = ${(NC * YOLOE.vocab).toLocaleString("en-US")}`, rx, ry + (wide ? 88 : 74), MUTED, 12.5, "left", 600);
    if (wide) { tag(ctx, T.real, rx, ry + 124, MUTED, 12, "left", 600); tag(ctx, T.real2, rx, ry + 144, MUTED, 12, "left", 600); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label="δ">
        <span>δ</span>
        {[[-4, "0.0001"], [-3, "0.001"], [-2, "0.01"], [-1, "0.1"]].map(([v, s]) => (
          <button key={s as string} type="button" className={Math.abs(lg - (v as number)) < 0.01 ? "on" : ""} onClick={() => setLg(v as number)}>{s as string}</button>
        ))}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · Names in the image path: YOLO-World's gate, Grounding DINO's     */
/*      query selection, both on the same cells                          */
/* ------------------------------------------------------------------ */

const LISTS: Name[][] = [["gukbap", "kkak"], ["kkak"]];

function rankTag(ctx: Ctx, x: number, y: number, s: string) {
  ctx.save(); ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  text(ctx, s, x, y + 0.5, "#ffffff", 11, "center", 800);
}

export function GateFig() {
  const T = ovFig.gate;
  const [li, setLi] = useState(0);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 120 || h < 120) return;
    const names = LISTS[li], wide = w >= 620;
    const s = wide ? Math.min(h - 130, (w - 90) / 2) : (w - 44) / 2;
    const L1: Pic = { px: wide ? (w / 2 - s) / 2 + 10 : 14, py: 44, s };
    const L2: Pic = { px: wide ? w / 2 + (w / 2 - s) / 2 - 10 : 30 + s, py: 44, s };
    // YOLO-World: σ(max_j o · t_j) multiplies each cell's features
    const g = Array.from({ length: NC }, (_, i) => gateOf(i, names));
    heatPic(ctx, L1, g.map((v) => (v - 0.3) / 0.7), { color: AMBER, nums: false });
    g.forEach((v, i) => cellVal(ctx, L1, i, v.toFixed(2), v > 0.8 ? INK : MUTED, wide ? 12 : 11));
    letters(ctx, L1, ["A", "E"]);
    tag(ctx, T.yw, L1.px, L1.py - 24, INK, wide ? 13.5 : 12, "left", 800);
    tag(ctx, T.ywSub, L1.px, L1.py - 8, MUTED, 11.5, "left", 600);
    // Grounding DINO: the Nq cells with the best match start the queries
    const m = Array.from({ length: NC }, (_, i) => maxDot(i, names)), top = topQueries(names);
    heatPic(ctx, L2, m.map((v) => clamp(v / 7.3, 0, 1)), { color: AMBER, nums: false });
    top.forEach((i, r) => {
      outline(ctx, L2, i, AMBER, 3);
      const [x, y, c] = cellXY(L2, i);
      rankTag(ctx, x + c - 12, y + 12, String(r + 1));
    });
    letters(ctx, L2, ["A", "E"]);
    tag(ctx, T.gd, L2.px, L2.py - 24, INK, wide ? 13.5 : 12, "left", 800);
    tag(ctx, T.gdSub, L2.px, L2.py - 8, MUTED, 11.5, "left", 600);
    // readouts
    const ry = L1.py + s + 26;
    tag(ctx, `${T.gateA} ${fmt(g[IDX.A], 3)}`, L1.px, ry, AMBER, wide ? 15 : 12.5, "left", 800);
    tag(ctx, `${T.picks} ${top.map((i) => idAt(i) || T.cellNames[i] || `#${i}`).join(", ")}`, L2.px, ry, AMBER, wide ? 15 : 12.5, "left", 800);
    if (wide) {
      tag(ctx, T.ywNote, L1.px, ry + 24, MUTED, 12, "left", 600);
      tag(ctx, T.gdNote, L2.px, ry + 24, MUTED, 12, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={430} hm={280}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.list}>
        <span>{T.list}</span>
        {T.lists.map((n, i) => <button key={n} type="button" className={li === i ? "on" : ""} onClick={() => setLi(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · Where the names enter: change the list, see what recomputes     */
/* ------------------------------------------------------------------ */

export function WhereFig() {
  const T = ovFig.where;
  const [li, setLi] = useState(0);
  const pulse = useRef({ key: -1, t0: -10 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 120 || h < 120) return;
    if (pulse.current.key !== li) { pulse.current = { key: li, t0: pulse.current.key < 0 ? -10 : t }; }
    const age = t - pulse.current.t0;
    const wide = w >= 620, cols = T.models.length, gap = wide ? 26 : 8, cw = (w - 2 * (wide ? 24 : 10) - (cols - 1) * gap) / cols;
    const bh = wide ? 32 : 30, step = wide ? 44 : 40, y0 = 66;
    tag(ctx, `${T.listNow}: ${T.lists[li]}`, w / 2, 16, INK, 13, "center", 800);
    if (!wide) tag(ctx, T.legend, w / 2, 34, NCOL.gukbap, 11, "center", 700);
    tag(ctx, T.redoHead, w / 2, y0 + 6 * step + 4, MUTED, 12, "center", 700);
    T.models.forEach((mdl, c) => {
      const x = (wide ? 24 : 10) + c * (cw + gap), cx = x + cw / 2;
      tag(ctx, mdl.name, cx, 46, INK, wide ? 14 : 12, "center", 800);
      const first = Math.min(...mdl.entry);
      mdl.blocks.forEach((b, i) => {
        const y = y0 + i * step + bh / 2, isEntry = mdl.entry.includes(i), redo = i >= first && i < mdl.blocks.length;
        if (i > 0) arrowPx(ctx, cx, y - step + bh / 2 + 1, cx, y - bh / 2 - 2, "rgba(15,23,42,0.35)", 1.4);
        const d = age - 0.12 * (i - first), glow = !redo ? 0 : f.reduce ? 0.35 : d < 0 ? 0.35 : 0.35 + 0.65 * Math.max(0, 1 - d / 1.4);
        chip(ctx, cx, y, cw - (wide ? 70 : 6), bh, "", { fill: glow > 0 ? rgba(AMBER, 0.08 + 0.4 * glow) : "#ffffff", stroke: isEntry ? NCOL.gukbap : "rgba(15,23,42,0.25)", lw: isEntry ? 2 : 1.2 });
        text(ctx, b, cx, y + 0.5, INK, wide ? 12.5 : 11, "center", 700);
        if (isEntry && wide) tag(ctx, T.nameIn, cx + (cw - 70) / 2 + 8, y, NCOL.gukbap, 11.5, "left", 800);
      });
      const fy = y0 + 6 * step + 26;
      tag(ctx, mdl.redo, cx, fy, AMBER, wide ? 13 : 11.5, "center", 800);
      if (wide) tag(ctx, mdl.note, cx, fy + 22, MUTED, 11.5, "center", 600);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={410} hm={390}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.list}>
        <span>{T.list}</span>
        {T.lists.map((n, i) => <button key={n} type="button" className={li === i ? "on" : ""} onClick={() => setLi(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

