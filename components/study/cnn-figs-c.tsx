"use client";

/** CNN essay figures for 08 (max pooling), 09 (a second layer reads several maps), 10 (from maps to one answer). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, fmt, grip, pct, rgba, seg, tag, text, useFig } from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { cnnFig } from "./cnn-essay-copy";
import { BOX_MAX, BOX_MIN, CORNER_BIAS, CORNER_RULES, N_IN, SHAPES, boxAt, pool, poolInput, runTinyNet, type Grid } from "./cnn-math";
import { BLUE, GREEN, LINE, ORANGE, box, fillBox, gridCells, heatOf } from "./cnn-figkit";

function arrowRight(ctx: Ctx, ax: number, bx: number, y: number) {
  seg(ctx, ax, y, bx - 6, y, "rgba(15,23,42,0.3)", 1.6);
  ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.3)"; ctx.beginPath();
  ctx.moveTo(bx, y); ctx.lineTo(bx - 9, y - 5); ctx.lineTo(bx - 9, y + 5); ctx.closePath(); ctx.fill(); ctx.restore();
}

/* ------------------------------------------------------------------ */
/* 08 · Max pooling: move the bright cell inside its 2×2 window          */
/* ------------------------------------------------------------------ */

export function PoolFig() {
  const T = cnnFig.pool;
  const at = useRef<[number, number]>([2, 2]);
  const [mode, setMode] = useState<"max" | "avg">("max");
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const [r, c] = at.current, input = poolInput(r, c), out = pool(input, mode);
    const wide = w >= 620;
    const ci = wide ? 34 : Math.min(32, Math.floor((w - 28) / 8.6)), ix = wide ? 28 : 14, iy = wide ? 56 : 36;
    const co = wide ? 2 * ci : Math.floor(((w - 28) / 4) * 0.62), ox = wide ? ix + 8 * ci + 150 : (w - 4 * co) / 2, oy = wide ? iy : iy + 8 * ci + 56;
    tag(ctx, T.input, ix, iy - 18, INK, 12.5, "left", 700);
    gridCells(ctx, ix, iy, ci, input, (v) => heatOf(v), 1);
    for (let k = 0; k <= 4; k++) {
      seg(ctx, ix + 2 * k * ci, iy, ix + 2 * k * ci, iy + 8 * ci, "rgba(15,23,42,0.4)", 1.6);
      seg(ctx, ix, iy + 2 * k * ci, ix + 8 * ci, iy + 2 * k * ci, "rgba(15,23,42,0.4)", 1.6);
    }
    const br = Math.floor(r / 2), bc = Math.floor(c / 2);
    box(ctx, ix + 2 * bc * ci, iy + 2 * br * ci, 2 * ci, 2 * ci, ORANGE, 3);
    const gx = ix + (c + 0.5) * ci, gy = iy + (r + 0.5) * ci;
    grip(ctx, gx, gy, ORANGE, t, f.fresh && !f.reduce);
    tag(ctx, "1.00", gx, gy, ORANGE, wide ? 12 : 11, "center", 800);
    if (f.fresh) tag(ctx, T.hint, ix + 8 * ci, iy - 18, ORANGE, 12, "right", 700);
    f.add({ id: "hot", x: gx, y: gy, r: Math.max(22, ci * 0.7), move: (qx, qy) => { at.current = [clamp(Math.floor((qy - iy) / ci), 0, 7), clamp(Math.floor((qx - ix) / ci), 0, 7)]; } });
    tag(ctx, T.block, ix, iy + 8 * ci + 18, ORANGE, 11.5, "left", 600);

    tag(ctx, `${T.output} · ${mode === "max" ? T.modes[0] : T.modes[1]}`, ox, oy - 18, INK, 12.5, "left", 700);
    gridCells(ctx, ox, oy, co, out, (v) => heatOf(v), 2);
    out.d.forEach((v, k) => text(ctx, fmt(v), ox + (k % 4 + 0.5) * co, oy + (Math.floor(k / 4) + 0.5) * co, v > 0.55 ? "#ffffff" : INK, wide ? 13 : 11.5, "center", 700));
    box(ctx, ox + bc * co, oy + br * co, co, co, ORANGE, 3);
    if (wide) arrowRight(ctx, ix + 8 * ci + 24, ox - 24, iy + 4 * ci);
  });
  return (
    <Figure canvasRef={ref} props={props} h={372} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={cnnFig.pool.mode}>
        <span>{cnnFig.pool.mode}</span>
        {(["max", "avg"] as const).map((m, i) => <button key={m} type="button" className={mode === m ? "on" : ""} onClick={() => setMode(m)}>{cnnFig.pool.modes[i]}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09 · Paint a shape; edges light along its sides, corners where two meet */
/* ------------------------------------------------------------------ */

const PRESET_INPUTS: Grid[] = [SHAPES.box, SHAPES.vstripes, SHAPES.hstripes, { n: N_IN, d: new Array<number>(N_IN * N_IN).fill(0) }];

export function CornerFig() {
  const T = cnnFig.corner;
  const img = useRef<number[]>([...SHAPES.box.d]);
  const [shape, setShape] = useState(0);
  const [sel, setSel] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const net = runTinyNet({ n: N_IN, d: img.current });
    const wide = w >= 620;
    const ci = wide ? 22 : Math.min(18, Math.floor((w - 28) / 14)), ix = wide ? 28 : (w - N_IN * ci) / 2, iy = wide ? 58 : 36;
    tag(ctx, T.input, ix, iy - 18, INK, 12.5, "left", 700);
    for (let i = 0; i < N_IN * N_IN; i++) {
      const x = ix + (i % N_IN) * ci, y = iy + Math.floor(i / N_IN) * ci;
      fillBox(ctx, x + 0.5, y + 0.5, ci - 1, ci - 1, img.current[i] ? "#2b2f3a" : "rgba(15,23,42,0.06)");
      f.add({ id: `p${i}`, x: x + ci / 2, y: y + ci / 2, w: ci, hh: ci, tap: () => { img.current[i] = img.current[i] ? 0 : 1; setShape(-1); } });
    }
    tag(ctx, T.paint, ix, iy + N_IN * ci + 16, f.fresh ? ORANGE : MUTED, 11.5, "left", 600);
    if (f.fresh) grip(ctx, ix + 8.5 * ci, iy + 5.5 * ci, ORANGE, t, !f.reduce);

    // four edge maps and four corner maps, 10×10 each, in two 2×2 blocks
    const n = net.edges[0].n, mc = wide ? 8.6 : Math.floor((w - 28 - 3 * 12) / (4 * n) * 10) / 10;
    const mw = n * mc, gap = wide ? 30 : 12, ex = wide ? ix + N_IN * ci + 70 : 14, ey = wide ? iy + 20 : iy + N_IN * ci + 76;
    const cxs = wide ? ex + 2 * mw + gap + 110 : ex + 2 * mw + gap + 12;
    const at = (bx: number, k: number) => [bx + (k % 2) * (mw + gap), ey + Math.floor(k / 2) * (mw + 34)];
    tag(ctx, T.edges, ex, ey - 34, INK, 12.5, "left", 700);
    tag(ctx, T.corners, cxs, ey - 34, INK, 12.5, "left", 700);
    const rule = CORNER_RULES[sel];
    net.edges.forEach((g, k) => {
      const [x, y] = at(ex, k), used = k === rule[0] || k === rule[3];
      gridCells(ctx, x, y, mc, g, (v) => (v > 0.01 ? `rgba(42,111,214,${0.2 + 0.8 * clamp(v, 0, 1)})` : "rgba(15,23,42,0.05)"));
      box(ctx, x, y, mw, mw, used ? ORANGE : LINE, used ? 2.4 : 1);
      tag(ctx, T.edgeNames[k], x, y - 10, used ? ORANGE : MUTED, 11.5, "left", used ? 800 : 600);
    });
    net.corners.forEach((g, k) => {
      const [x, y] = at(cxs, k), on = k === sel, lit = g.d.some((v) => v > 0.01);
      gridCells(ctx, x, y, mc, g, (v) => (v > 0.01 ? heatOf(v, 0.8) : "rgba(15,23,42,0.05)"));
      box(ctx, x, y, mw, mw, on ? ORANGE : LINE, on ? 2.4 : 1);
      tag(ctx, T.cornerNames[k], x, y - 10, on ? ORANGE : lit ? INK : MUTED, 11.5, "left", on ? 800 : 600);
      f.add({ id: `c${k}`, x: x + mw / 2, y: y + mw / 2, w: mw, hh: mw, tap: () => setSel(k) });
    });
    // lines from the two edge maps the selected corner reads
    const [sx, sy] = at(cxs, sel);
    [rule[0], rule[3]].forEach((k) => {
      const [x, y] = at(ex, k);
      seg(ctx, x + mw, y + mw / 2, sx, sy + mw / 2, rgba(ORANGE, 0.5), 1.4, [4, 3]);
    });
    // the rule in words
    const part = (dy: number, dx: number) => (dy === 1 ? T.rule[0] : dy === -1 ? T.rule[2] : dx === 1 ? T.rule[1] : T.rule[3]);
    const ry = ey + 2 * mw + 34 + (wide ? 18 : 14);
    const line1 = `${T.cornerNames[sel]} = ${part(rule[1], rule[2])} ${T.edgeNames[rule[0]]}`;
    const line2 = `+ ${part(rule[4], rule[5])} ${T.edgeNames[rule[3]]} − ${fmt(-CORNER_BIAS, 1)}, ReLU`;
    tag(ctx, line1, wide ? ex : 14, ry, INK, 12.5, "left", 700);
    tag(ctx, line2, wide ? ex : 14, ry + 20, INK, 12.5, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={392} hm={566}>
      <div className="ad-ctl ad-seg" role="group" aria-label={cnnFig.corner.shape}>
        <span>{cnnFig.corner.shape}</span>
        {cnnFig.corner.presets.map((s, i) => (
          <button key={s} type="button" className={shape === i ? "on" : ""} onClick={() => { img.current = [...PRESET_INPUTS[i].d]; setShape(i); }}>{s}</button>
        ))}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 10 · Move the box: the maps move, their averages and the answer stay  */
/* ------------------------------------------------------------------ */

const CLASS_COL = [BLUE, "#7c3aed", GREEN];

export function GapFig() {
  const T = cnnFig.gap;
  const [shape, setShape] = useState(0);
  const pos = useRef<[number, number]>([3, 2]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const input = shape === 0 ? boxAt(pos.current[0], pos.current[1]) : shape === 1 ? SHAPES.vstripes : SHAPES.hstripes;
    const net = runTinyNet(input), maps = [...net.edges, ...net.corners];
    const wide = w >= 620;
    const ci = wide ? 18 : 13, ix = wide ? 28 : (w - N_IN * ci) / 2, iy = wide ? 58 : 36;
    tag(ctx, T.input, ix, iy - 18, INK, 12.5, "left", 700);
    gridCells(ctx, ix, iy, ci, input, (v) => (v ? "#2b2f3a" : "rgba(15,23,42,0.06)"), 1);
    if (shape === 0) {
      const [r0, c0] = pos.current, gx = ix + (c0 + 2.5) * ci, gy = iy + (r0 + 2.5) * ci;
      grip(ctx, gx, gy, ORANGE, t, f.fresh && !f.reduce);
      if (f.fresh) tag(ctx, T.hint, ix, iy + N_IN * ci + 16, ORANGE, 12, "left", 700);
      f.add({
        id: "box", x: gx, y: gy, w: 5 * ci, hh: 5 * ci,
        move: (qx, qy) => { pos.current = [clamp(Math.round((qy - iy) / ci - 2.5), BOX_MIN, BOX_MAX), clamp(Math.round((qx - ix) / ci - 2.5), BOX_MIN, BOX_MAX)]; },
      });
    }

    // eight maps
    const n = maps[0].n, mc = wide ? 6.2 : 5.2, mw = n * mc, pitch = wide ? mw + 14 : (w - 28 - mw) / 3;
    const mx = wide ? ix + N_IN * ci + 50 : 14, my = wide ? iy + 10 : iy + N_IN * ci + 58;
    tag(ctx, T.maps, mx, (wide ? iy : my) - 18, INK, 12.5, "left", 700);
    maps.forEach((g, k) => {
      const x = mx + (k % 4) * pitch, y = my + Math.floor(k / 4) * (mw + 26) + (wide ? 0 : 0);
      gridCells(ctx, x, y, mc, g, (v) => (v > 0.01 ? (k < 4 ? `rgba(42,111,214,${0.2 + 0.8 * clamp(v, 0, 1)})` : heatOf(v, 0.8)) : "rgba(15,23,42,0.05)"));
      box(ctx, x, y, mw, mw, LINE, 1);
      tag(ctx, T.names[k], x + mw / 2, y + mw + 10, MUTED, 11, "center", 600);
    });

    // averages, logits, probabilities
    const bx = wide ? mx + 4 * pitch + 30 : 14, bw = wide ? w - bx - 70 : w - 28 - 44, by = wide ? iy : my + 2 * (mw + 26) + 30;
    tag(ctx, T.avg, bx, by - 18, INK, 12.5, "left", 700);
    net.features.forEach((v, k) => {
      const y = by + k * 17;
      text(ctx, T.names[k], bx, y + 5, MUTED, 11, "left", 600);
      fillBox(ctx, bx + 44, y, bw - 44, 10, "rgba(15,23,42,0.06)");
      fillBox(ctx, bx + 44, y, ((bw - 44) * clamp(v, 0, 6)) / 6, 10, k < 4 ? BLUE : ORANGE);
      text(ctx, fmt(v), bx + bw + 6, y + 5, INK, 11.5, "left", 700);
    });
    const cy = by + 8 * 17 + 34;
    tag(ctx, `${T.logit} · ${T.prob}`, bx, cy - 16, INK, 12.5, "left", 700);
    const best = net.probs.indexOf(Math.max(...net.probs));
    T.classes.forEach((s, k) => {
      const y = cy + k * 30;
      text(ctx, s, bx, y + 7, CLASS_COL[k], 12.5, "left", k === best ? 800 : 600);
      text(ctx, fmt(net.scores[k], 1), bx + 92, y + 7, INK, 12, "right", 700);
      fillBox(ctx, bx + 102, y, bw - 102, 14, "rgba(15,23,42,0.06)");
      fillBox(ctx, bx + 102, y, (bw - 102) * net.probs[k], 14, CLASS_COL[k]);
      text(ctx, pct(net.probs[k]), bx + bw + 6, y + 7, k === best ? CLASS_COL[k] : MUTED, 12, "left", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={344} hm={704}>
      <div className="ad-ctl ad-seg" role="group" aria-label={cnnFig.gap.shape}>
        <span>{cnnFig.gap.shape}</span>
        {cnnFig.gap.shapes.map((s, i) => <button key={s} type="button" className={shape === i ? "on" : ""} onClick={() => setShape(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}
