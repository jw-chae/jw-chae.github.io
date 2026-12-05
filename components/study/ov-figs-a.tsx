"use client";

/** Open-vocabulary essay figures for 01 (closed head), 02 (CLIP's contrastive loss) and 03 (zero-shot classification). */

import { useRef, useState } from "react";
import { Figure } from "./fig-frame";
import { INK, MUTED, clamp, disc, fmt, grip, paper, pct, plane, rgba, seg, tag, text, useFig, vec, type Bounds, type Plane } from "./fig-kit";
import type { Ctx } from "./kit";
import { ovFig } from "./ov-essay-copy";
import {
  BATCH_CROPS, BIAS, CLIP_LOSS, CLIP_STEPS, CROPS, FEAT, IDX, IMG, PIC_VEC, ROW, TEMP_MARKS, TEXT, clipAt, clipLoss, closedHeat, collapse, dot, vecs, zeroShot,
  type Box, type ClipState, type Name, type Pic as PicKey,
} from "./ov-essay-math";
import { AMBER, GREEN, NCOL, RED, arrowPx, cellDots, drawPicture, heatPic, letters, nameRay, photoK, sparkline, triBar, usePlay, type Pic } from "./ov-figkit";

const NM = ovFig.names;

/** A crop of the photo (a box in photo pixels) drawn at its own aspect ratio, centred in a size × size slot. */
export function drawCrop(ctx: Ctx, b: Box, x: number, y: number, size: number, color: string) {
  const bw = b[2] - b[0], bh = b[3] - b[1], k = size / Math.max(bw, bh);
  const cw = bw * k, ch = bh * k, cx = x + (size - cw) / 2, cy = y + (size - ch) / 2;
  ctx.save();
  ctx.beginPath(); ctx.rect(cx, cy, cw, ch); ctx.clip();
  drawPicture(ctx, { px: cx - b[0] * k, py: cy - b[1] * k, s: IMG * k });
  ctx.restore();
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.strokeRect(cx, cy, cw, ch); ctx.restore();
}

/* ------------------------------------------------------------------ */
/* 01 · A closed head: a class is a learned row, a direction in the    */
/*      feature plane                                                   */
/* ------------------------------------------------------------------ */

const F_BOUNDS: Bounds = [-1.7, 6.6, -1.7, 9.9];

export function ClosedFig() {
  const T = ovFig.closed;
  const [name, setName] = useState<Name>("gukbap");
  const [copy, setCopy] = useState(false);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 120 || h < 120) return;
    const wide = w >= 620;
    const s = wide ? Math.min(h - 56, w * 0.36) : Math.min(w - 32, 260);
    const L: Pic = wide ? { px: 16, py: 34, s } : { px: (w - s) / 2, py: 30, s };
    const row = name === "gukbap" || name === "kkak" ? ROW[name] : name === "deulkkae" && copy ? ROW.gukbap : null;
    heatPic(ctx, L, row ? closedHeat(row) : null, { loading: ovFig.loading });
    letters(ctx, L, ["A"], AMBER);
    tag(ctx, `${T.paint}: ${NM[name]}`, L.px, L.py - 14, INK, 13, "left", 700);
    if (!row) {
      tag(ctx, T.noRow, L.px + L.s / 2, L.py + L.s / 2 - 12, RED, wide ? 20 : 17, "center", 800);
      tag(ctx, T.noRowSub, L.px + L.s / 2, L.py + L.s / 2 + 14, MUTED, 12, "center", 600);
    }

    // the feature plane: one dot per cell, one arrow per row of the head
    const P = wide ? plane(L.px + s + 26, 18, Math.min(300, w * 0.3), h - 36, F_BOUNDS) : plane(14, L.py + s + 16, w - 28, 230, F_BOUNDS);
    ctx.save(); paper(ctx, P, 2); ctx.restore();
    cellDots(ctx, P, FEAT, { alpha: (i) => (i === IDX.A ? 1 : 0.7) });
    const R = 7.2;
    (["gukbap", "kkak"] as const).forEach((n) => {
      const on = n === name || (n === "gukbap" && name === "deulkkae" && copy);
      const d = unitV(ROW[n]);
      nameRay(ctx, P, d, R, rgba(NCOL[n], on ? 1 : 0.35), on ? 3.2 : 2);
      tag(ctx, `${NM[n]} ${T.rowWord}`, P.X(R * d[0]) - 10, P.Y(R * d[1]) + (d[0] > 0.5 ? 18 : 4), rgba(NCOL[n], on ? 1 : 0.5), 12.5, "right", 800);
    });
    if (name === "deulkkae" && copy) {
      const d = unitV(ROW.gukbap);
      arrowPx(ctx, P.X(0) + 7, P.Y(0), P.X(R * d[0]) + 7, P.Y(R * d[1]), NCOL.deulkkae, 2.2, [6, 4]);
      tag(ctx, T.copied, P.X(R * d[0]) - 10, P.Y(R * d[1]) + 24, NCOL.deulkkae, 12, "right", 800);
    }
    tag(ctx, T.plane, wide ? P.X(F_BOUNDS[0]) + 4 : 16, P.Y(F_BOUNDS[3]) + 10, MUTED, 12, "left", 700);

    // readout
    const rx = wide ? P.X(F_BOUNDS[1]) + 24 : 16, ry = wide ? 64 : P.Y(F_BOUNDS[2]) + 26, big = wide ? 26 : 22;
    const xa = FEAT[IDX.A];
    if (row) {
      const z = dot(row, xa);
      tag(ctx, T.cellA, rx, ry, MUTED, 12.5, "left", 600);
      tag(ctx, `I · w = ${fmt(z)}`, rx, ry + 24, INK, 14, "left", 700);
      tag(ctx, T.score, rx, ry + (wide ? 62 : 52), MUTED, 12.5, "left", 600);
      tag(ctx, fmt(1 / (1 + Math.exp(-(z + BIAS)))), wide ? rx : w - 16, ry + (wide ? 92 : 52), AMBER, big, wide ? "left" : "right", 800);
      if (name === "deulkkae") tag(ctx, T.same, rx, ry + (wide ? 136 : 80), RED, 12.5, "left", 700);
      else if (wide) tag(ctx, T.rows, rx, ry + 136, MUTED, 12, "left", 600);
    } else {
      tag(ctx, `${NM[name]} ${T.missing}`, rx, ry, RED, 14, "left", 800);
      tag(ctx, T.retrain, rx, ry + 24, MUTED, 12, "left", 600);
      tag(ctx, T.retrain2, rx, ry + 44, MUTED, 12, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.paint}>
        <span>{T.paint}</span>
        {(["gukbap", "kkak", "deulkkae", "soju"] as Name[]).map((n) => <button key={n} type="button" className={name === n ? "on" : ""} onClick={() => setName(n)}>{NM[n]}</button>)}
      </div>
      {name === "deulkkae" ? (
        <div className="ad-ctl ad-seg" role="group" aria-label={T.rowCtl}>
          <span>{T.rowCtl}</span>
          {T.rowOpts.map((o, i) => <button key={o} type="button" className={copy === (i === 1) ? "on" : ""} onClick={() => setCopy(i === 1)}>{o}</button>)}
        </div>
      ) : null}
    </Figure>
  );
}

const unitV = (v: number[]) => { const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };

/* ------------------------------------------------------------------ */
/* 02 · CLIP: three pairs, a 3 × 3 cosine table, gradient steps          */
/* ------------------------------------------------------------------ */

const U_BOUNDS: Bounds = [-1.42, 1.42, -1.3, 1.3];
const PAIR = ["#7c3aed", "#0e7fc7", "#a16207"];
const BATCH: Box[] = BATCH_CROPS;

/** The six unit arrows of a batch: images solid with their crop at the tip, captions dashed with a name. */
function drawBatch(ctx: Ctx, P: Plane, st: ClipState, capNames: string[], thumb: number, labelA = 1) {
  ctx.save();
  ctx.strokeStyle = "rgba(15,23,42,0.12)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(P.X(0), P.Y(0), P.k, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  const U = vecs(st.img), Vt = vecs(st.txt);
  Vt.forEach((v, i) => arrowPx(ctx, P.X(0), P.Y(0), P.X(v[0]), P.Y(v[1]), rgba(PAIR[i], 0.85), 2.2, [6, 4]));
  U.forEach((u, i) => vec(ctx, P, [0, 0], u, PAIR[i], 3));
  Vt.forEach((v, i) => {
    const x = P.X(v[0] * 1.13), y = P.Y(v[1] * 1.13);
    if (labelA > 0.05) tag(ctx, capNames[i], x, y, rgba(PAIR[i], labelA), 12, v[0] > 0.3 ? "left" : v[0] < -0.3 ? "right" : "center", 800);
  });
  U.forEach((u, i) => {
    const x = P.X(u[0] * 1.17) - thumb / 2, y = P.Y(u[1] * 1.17) - thumb / 2;
    ctx.save(); ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 1, y - 1, thumb + 2, thumb + 2); ctx.restore();
    drawCrop(ctx, BATCH[i], x, y, thumb, PAIR[i]);
  });
}

/** Cosine table: rows images (thumbnails), columns captions; the diagonal framed in green. */
function cosTable(ctx: Ctx, C: number[][], x: number, y: number, cw: number, ch: number, colNames: string[], thumb: number) {
  colNames.forEach((s, j) => text(ctx, s, x + j * cw + cw / 2, y - 12, PAIR[j], cw < 74 ? 11 : 12, "center", 800));
  C.forEach((row, i) => {
    drawCrop(ctx, BATCH[i], x - thumb - 8, y + i * ch + (ch - thumb) / 2, thumb, PAIR[i]);
    row.forEach((v, j) => {
      const cx = x + j * cw, cy = y + i * ch;
      ctx.fillStyle = v >= 0 ? `rgba(42,111,214,${0.06 + 0.6 * v})` : `rgba(224,49,79,${0.06 + 0.5 * -v})`;
      ctx.fillRect(cx + 2, cy + 2, cw - 4, ch - 4);
      if (i === j) { ctx.save(); ctx.strokeStyle = GREEN; ctx.lineWidth = 2.6; ctx.strokeRect(cx + 2, cy + 2, cw - 4, ch - 4); ctx.restore(); }
      text(ctx, fmt(v), cx + cw / 2, cy + ch / 2, Math.abs(v) > 0.6 ? "#ffffff" : INK, 13, "center", 700);
    });
  });
}

export function ClipTrainFig() {
  const T = ovFig.clip;
  const play = usePlay(5.5, 2);
  const [on, setOn] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t) => {
    if (w < 120 || h < 120) return;
    const g = play.get(t);
    if (on && !g.on) setOn(false);
    const k = g.u * CLIP_STEPS, st = clipAt(k), L = clipLoss(st);
    const wide = w >= 620;
    const size = wide ? h - 24 : w - 20, psz = wide ? size : w - 110;
    const P = plane(wide ? 6 : (w - psz) / 2, wide ? 12 : 8, psz, psz, U_BOUNDS);
    drawBatch(ctx, P, st, T.capShort, wide ? 34 : 28);
    tag(ctx, `${T.step} ${Math.round(k)} / ${CLIP_STEPS}`, wide ? 16 : 14, wide ? 20 : 16, INK, 13, "left", 800);

    const x0 = wide ? size + 110 : 86, y0 = wide ? 56 : psz + 50, cw = wide ? 84 : (w - 100) / 3, ch = wide ? 46 : 40;
    tag(ctx, T.table, wide ? size + 24 : 14, y0 - 34, INK, 13, "left", 800);
    cosTable(ctx, L.C, x0, y0, cw, ch, T.colShort, wide ? 34 : 30);
    // the 국밥 image's row as a softmax over the three captions
    const by = y0 + 3 * ch + (wide ? 44 : 38), bx = wide ? size + 24 : 14, bw = wide ? w - bx - 24 : w - 28;
    tag(ctx, T.rowSoft, bx, by - 14, MUTED, 12.5, "left", 700);
    triBar(ctx, bx, by, bw, 24, L.rows[0], PAIR, T.colShort);
    // the loss
    const ly = by + (wide ? 72 : 66);
    tag(ctx, T.loss, bx, ly, MUTED, 12.5, "left", 700);
    tag(ctx, fmt(L.loss, 3), bx, ly + 28, L.loss < 0.1 ? GREEN : L.loss > 1.0986 ? RED : INK, wide ? 28 : 24, "left", 800);
    const sx = bx + (wide ? 150 : 120), sw = bw - (wide ? 150 : 120), sh = wide ? 70 : 58;
    sparkline(ctx, sx, ly - 6, sw, sh, CLIP_LOSS, k, 7.5, AMBER, { v: Math.log(3), label: T.ln3 });
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={630}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={on ? "on" : ""} onClick={() => { if (on) { play.pause(); setOn(false); } else { play.play(); setOn(true); } }}>{on ? T.pause : T.play}</button>
        <button type="button" onClick={() => { play.pause(); setOn(false); stepOnce(play); }}>{T.one}</button>
        <button type="button" onClick={() => { play.reset(); setOn(false); }}>{T.reset}</button>
      </div>
    </Figure>
  );
}

/** Advance the play clock by exactly one gradient step. */
function stepOnce(play: ReturnType<typeof usePlay>) {
  const k = Math.min(CLIP_STEPS, Math.floor(play.peek() * CLIP_STEPS + 1e-6) + 1);
  play.seek(k / CLIP_STEPS);
}

/* ------------------------------------------------------------------ */
/* 02 · Everything on one point: the positives are perfect, the loss    */
/*      is ln 3                                                          */
/* ------------------------------------------------------------------ */

export function CollapseFig() {
  const T = ovFig.collapse;
  const [f, setF] = useState(0);
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 120 || h < 120) return;
    const st = collapse(f), L = clipLoss(st);
    const wide = w >= 620, size = wide ? h - 24 : w - 40;
    const P = plane(wide ? 6 : 20, wide ? 12 : 6, size, size, U_BOUNDS);
    drawBatch(ctx, P, st, ovFig.clip.capShort, wide ? 32 : 26, 1 - clamp((f - 0.25) / 0.35, 0, 1));
    const bx = wide ? size + 40 : 16, bw = wide ? w - bx - 30 : w - 32;
    let y = wide ? 54 : size + 34;
    const gauge = (label: string, v: number, max: number, col: string, show: string, mark?: { v: number; s: string }) => {
      tag(ctx, label, bx, y, MUTED, 12.5, "left", 700);
      tag(ctx, show, bx + bw, y, col, wide ? 20 : 17, "right", 800);
      ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(bx, y + 16, bw, 12);
      ctx.fillStyle = col; ctx.fillRect(bx, y + 16, (bw * clamp(v, 0, max)) / max, 12);
      if (mark) { const mx = bx + (bw * mark.v) / max; seg(ctx, mx, y + 10, mx, y + 34, INK, 1.4); tag(ctx, mark.s, mx, y + 44, INK, 11.5, "center", 700); }
      y += wide ? 76 : 64;
    };
    gauge(T.diag, L.diag, 1, GREEN, fmt(L.diag));
    gauge(T.loss, L.loss, 1.25, L.loss > 1 ? RED : INK, fmt(L.loss, 3), { v: Math.log(3), s: T.ln3 });
    tag(ctx, T.rowSoft, bx, y, MUTED, 12.5, "left", 700);
    triBar(ctx, bx, y + 14, bw, 24, L.rows[0], PAIR, ovFig.clip.colShort);
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={590}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.slider} <b>{pct(f)}</b></span>
        <input type="range" min={0} max={1} step={0.01} value={f} onChange={(e) => setF(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · Zero-shot: one picture vector against the names in a list       */
/* ------------------------------------------------------------------ */

const Z_BOUNDS: Bounds = [-1.35, 1.35, -1.25, 1.25];
const ORDER: Name[] = ["gukbap", "deulkkae", "kkak", "soju"];

function veil(ctx: Ctx, L: Pic, b: Box) {
  const k = photoK(L), X1 = L.px + b[0] * k, Y1 = L.py + b[1] * k, X2 = L.px + b[2] * k, Y2 = L.py + b[3] * k;
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.fillRect(L.px, L.py, L.s, Y1 - L.py);
  ctx.fillRect(L.px, Y2, L.s, L.py + L.s - Y2);
  ctx.fillRect(L.px, Y1, X1 - L.px, Y2 - Y1);
  ctx.fillRect(X2, Y1, L.px + L.s - X2, Y2 - Y1);
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2.2; ctx.strokeRect(X1 + 1, Y1 + 1, X2 - X1 - 2, Y2 - Y1 - 2);
  ctx.restore();
}

export function ZeroShotFig() {
  const T = ovFig.zeroshot;
  const [pic, setPic] = useState<PicKey>("all");
  const [add, setAdd] = useState<{ deulkkae: boolean; soju: boolean }>({ deulkkae: false, soju: false });
  const list = ORDER.filter((n) => n === "gukbap" || n === "kkak" || (n === "deulkkae" && add.deulkkae) || (n === "soju" && add.soju));
  const { ref, props } = useFig((ctx, w, h) => {
    if (w < 120 || h < 120) return;
    const wide = w >= 620, u = PIC_VEC[pic], z = zeroShot(u, list);
    const s = wide ? 210 : 140;
    const L: Pic = { px: 16, py: wide ? 40 : 34, s };
    drawPicture(ctx, L, { loading: ovFig.loading });
    veil(ctx, L, CROPS[pic]);
    tag(ctx, `${T.pic}: ${T.pics[["all", "bowl", "kkak"].indexOf(pic)]}`, L.px, L.py - 16, INK, 13, "left", 700);
    // the shared plane: name arrows and the picture's arrow
    const pw = wide ? 330 : w - s - 40;
    const P = plane(L.px + s + (wide ? 20 : 8), wide ? 14 : 18, pw, wide ? h - 28 : s + 30, Z_BOUNDS);
    ctx.save();
    ctx.strokeStyle = "rgba(15,23,42,0.12)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(P.X(0), P.Y(0), P.k, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ORDER.forEach((n) => {
      const inList = list.includes(n), d = TEXT[n];
      if (inList) vec(ctx, P, [0, 0], d, NCOL[n], 2.6);
      else arrowPx(ctx, P.X(0), P.Y(0), P.X(d[0]), P.Y(d[1]), rgba(NCOL[n], 0.3), 1.6, [4, 4]);
    });
    vec(ctx, P, [0, 0], u, AMBER, 3.6);
    ORDER.forEach((n) => {
      const d = TEXT[n], inList = list.includes(n), lx = P.X(d[0] * 1.16), ly = P.Y(d[1] * 1.16) + (n === "deulkkae" ? -4 : n === "gukbap" ? 6 : 0);
      tag(ctx, NM[n], lx, ly, rgba(NCOL[n], inList ? 1 : 0.45), wide ? 12.5 : 11.5, d[0] > 0.3 ? "left" : d[0] < -0.3 ? "right" : "center", 800);
    });
    tag(ctx, T.u, P.X(u[0] * 0.55) + 10, P.Y(u[1] * 0.55) + 14, AMBER, 12, "left", 800);
    // bars
    const bx = wide ? P.X(Z_BOUNDS[1]) + 28 : 16, by0 = wide ? 70 : L.py + s + 46, bw = wide ? w - bx - 74 : w - 100, rh = wide ? 62 : 46;
    tag(ctx, T.head, bx, by0 - 34, INK, 13, "left", 800);
    list.forEach((n, i) => {
      const y = by0 + i * rh;
      tag(ctx, NM[n], bx, y, NCOL[n], 13, "left", 800);
      tag(ctx, `cos ${fmt(z.cos[i], 3)}`, bx + (wide ? 92 : 78), y, MUTED, 12, "left", 600);
      ctx.fillStyle = "rgba(15,23,42,0.06)"; ctx.fillRect(bx, y + 12, bw, 12);
      ctx.fillStyle = NCOL[n]; ctx.fillRect(bx, y + 12, bw * z.share[i], 12);
      tag(ctx, pctFine(z.share[i]), bx + bw + 8, y + 18, INK, 13, "left", 800);
    });
    tag(ctx, T.sum, bx, by0 + list.length * rh + 2, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={440}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pic}>
        <span>{T.pic}</span>
        {(["all", "bowl", "kkak"] as PicKey[]).map((p, i) => <button key={p} type="button" className={pic === p ? "on" : ""} onClick={() => setPic(p)}>{T.pics[i]}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.add}>
        <span>{T.add}</span>
        {(["deulkkae", "soju"] as const).map((n) => <button key={n} type="button" className={add[n] ? "on" : ""} onClick={() => setAdd((a) => ({ ...a, [n]: !a[n] }))}>+ {NM[n]}</button>)}
      </div>
    </Figure>
  );
}

const pctFine = (v: number) => (v > 0.995 ? "100%" : v < 0.0005 ? "0%" : `${(v * 100).toFixed(1)}%`);

/* ------------------------------------------------------------------ */
/* 03 · Temperature: the cosines stay, the shares sharpen               */
/* ------------------------------------------------------------------ */

const T_NAMES: Name[] = ["gukbap", "deulkkae", "kkak"];
const LOG_MAX = 2;

export function TempFig() {
  const T = ovFig.temp;
  const [lg, setLg] = useState(1);                       // log10 of the scale
  const grabbed = useRef(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 120 || h < 120) return;
    const wide = w >= 620, sc = Math.pow(10, lg);
    const cx = wide ? 54 : 42, cy = 30, cw = wide ? w * 0.52 - cx : w - cx - 18, chh = wide ? h - 88 : 170;
    const X = (l: number) => cx + (l / LOG_MAX) * cw, Y = (p: number) => cy + chh - p * chh;
    // axes
    seg(ctx, cx, cy + chh, cx + cw, cy + chh, "rgba(15,23,42,0.3)", 1);
    seg(ctx, cx, cy, cx, cy + chh, "rgba(15,23,42,0.3)", 1);
    [0, 0.5, 1].forEach((p) => { text(ctx, pct(p), cx - 6, Y(p), MUTED, 11, "right", 600); if (p > 0) seg(ctx, cx, Y(p), cx + cw, Y(p), "rgba(15,23,42,0.06)", 1); });
    [[1, "1"], [TEMP_MARKS.toy, "10"], [TEMP_MARKS.init, "14.3"], [TEMP_MARKS.max, "100"]].forEach(([v, s]) => {
      const x = X(Math.log10(v as number));
      seg(ctx, x, cy + chh, x, cy + chh + 5, MUTED, 1);
      text(ctx, s as string, x, cy + chh + 15, MUTED, 11, "center", 600);
    });
    tag(ctx, T.xAxis, cx + cw, cy + chh + 32, MUTED, 11.5, "right", 600);
    // the three share curves
    T_NAMES.forEach((n, j) => {
      ctx.save(); ctx.strokeStyle = NCOL[n]; ctx.lineWidth = 2.2; ctx.beginPath();
      for (let i = 0; i <= 80; i++) { const l = (i / 80) * LOG_MAX, p = zeroShot(PIC_VEC.bowl, T_NAMES, Math.pow(10, l)).share[j]; if (i) ctx.lineTo(X(l), Y(p)); else ctx.moveTo(X(l), Y(p)); }
      ctx.stroke(); ctx.restore();
    });
    const z = zeroShot(PIC_VEC.bowl, T_NAMES, sc), x = X(lg);
    seg(ctx, x, cy - 4, x, cy + chh, rgba(AMBER, 0.7), 1.6, [4, 3]);
    T_NAMES.forEach((n, j) => disc(ctx, x, Y(z.share[j]), 4.5, NCOL[n], "#ffffff", 1.4));
    // curve labels at the right end
    const end = zeroShot(PIC_VEC.bowl, T_NAMES, 100).share;
    T_NAMES.forEach((n, j) => tag(ctx, NM[n], cx + cw - 4, Y(end[j]) - 12, NCOL[n], 12, "right", 800));
    grip(ctx, x, cy + chh, AMBER, t, f.fresh && !f.reduce && !grabbed.current);
    if (f.fresh) tag(ctx, T.hint, x + 18, cy + chh - 30, AMBER, 12, "left", 700);
    f.add({ id: "s", x, y: cy + chh, r: 30, move: (px) => { grabbed.current = true; setLg(Math.round(clamp(((px - cx) / cw) * LOG_MAX, 0, LOG_MAX) * 100) / 100); } });
    f.add({ id: "s2", x: cx + cw / 2, y: cy + chh / 2, w: cw, hh: chh, move: (px) => { grabbed.current = true; setLg(Math.round(clamp(((px - cx) / cw) * LOG_MAX, 0, LOG_MAX) * 100) / 100); } });
    // readout
    const rx = wide ? w * 0.6 : 16, ry = wide ? 44 : cy + chh + 58, rw = wide ? w - rx - 24 : w - 32;
    tag(ctx, `${T.scale} ×${Math.abs(sc - Math.round(sc)) < 0.05 ? Math.round(sc) : sc.toFixed(1)}`, rx, ry, AMBER, 15, "left", 800);
    T_NAMES.forEach((n, j) => {
      const yy = ry + 30 + j * 24, c = zeroShot(PIC_VEC.bowl, T_NAMES).cos[j];
      tag(ctx, NM[n], rx, yy, NCOL[n], 12.5, "left", 800);
      tag(ctx, `cos ${fmt(c, 3)}  ·  logit ${fmt(c * sc, 1)}`, rx + (wide ? 84 : 76), yy, MUTED, 12, "left", 600);
    });
    triBar(ctx, rx, ry + 112, rw, 26, z.share, T_NAMES.map((n) => NCOL[n]), T_NAMES.map((n) => NM[n]));
    if (wide) tag(ctx, T.same, rx, ry + 180, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={310} hm={420}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.scale}>
        <span>{T.scale}</span>
        {[[0, "×1"], [1, "×10"], [Math.log10(TEMP_MARKS.init), "×14.3"], [2, "×100"]].map(([v, s]) => (
          <button key={s as string} type="button" className={Math.abs(lg - (v as number)) < 0.01 ? "on" : ""} onClick={() => setLg(v as number)}>{s as string}</button>
        ))}
      </div>
    </Figure>
  );
}

