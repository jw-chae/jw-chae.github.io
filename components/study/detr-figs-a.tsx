"use client";

/** DETR essay figures for 01 (the answer is a set), 02 (the picture as tokens), 03 (one slot reads the tokens). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, disc, ease, fmt, grip, hbar, lerp, rgba, seg, tag, text, useFig, type FigFrame } from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { CANDS_TWO, SCORE_MIN, nms, type Cand } from "./yolo-math";
import { drawPicture } from "./yolo-draw";
import {
  FINAL_ONE, FINAL_TWO, IMG, QUERIES, TOK, TOKENS, argmax, classHead, dot, pe, read, type Part, type Query,
} from "./detr-math";
import {
  ATT, BAD, CAT, CUP, GTC, NONE, X, Y, U, V, box, boxTag, cellText, clsCol, cross, fillCell, grid, head, note, outlineCell, pic, probBar, split, wrap,
} from "./detr-figs-kit";
import { detrFig } from "./detr-essay-copy";

const N = detrFig.names;
const NAMES3 = [N.cat, N.cup, N.none];

/* ------------------------------------------------------------------ */
/* 01 · Five slots, five three-way bars; flip the picture to two cats   */
/* ------------------------------------------------------------------ */

export function SlotsFig() {
  const T = detrFig.slots;
  const [two, setTwo] = useState(false);
  const [sel, setSel] = useState(-1);
  const shown = useRef<number[][]>(FINAL_ONE.map((s) => [...s.p]));
  const last = useRef(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const out = two ? FINAL_TWO : FINAL_ONE, dt = clamp(t - last.current, 0, 0.1);
    last.current = t;
    shown.current = shown.current.map((p, i) => p.map((v, k) => (f.reduce ? out[i].p[k] : lerp(v, out[i].p[k], Math.min(1, dt * 6)))));
    const S = split(w, h, { share: 0.36 }), L = S.L;
    pic(ctx, L, { two, loading: T.loading });
    out.forEach((s, i) => {
      const k = argmax(shown.current[i]);
      if (k < 2) {
        box(ctx, L, s.box, clsCol(k), 2.6);
        boxTag(ctx, L, s.box, `${i + 1} ${NAMES3[k]} ${s.p[k].toFixed(2)}`, clsCol(k), i === 0 ? "bl" : i === 1 ? "tr" : "tl");
      } else if (i === sel) {
        box(ctx, L, s.box, NONE, 1.8, [5, 4]);
        boxTag(ctx, L, s.box, `${i + 1} ∅`, NONE, "bl");
      }
    });
    // the five slots
    const rh = S.wide ? 52 : 46, y0 = S.wide ? S.y + 30 : S.y + 26, nameW = 52, bw = S.pw - nameW - (S.wide ? 70 : 54);
    head(ctx, T.head, S.x, S.y + 6);
    out.forEach((_, i) => {
      const p = shown.current[i], k = argmax(p), y = y0 + i * rh, none = k === 2;
      if (i === sel) { ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(S.x - 6, y - 6, S.pw + 8, rh - 6); ctx.restore(); }
      tag(ctx, `${T.slot} ${i + 1}`, S.x, y + 12, none ? MUTED : INK, 13, "left", 700);
      probBar(ctx, S.x + nameW, y, bw, 24, p, NAMES3, none ? 0.5 : 1);
      tag(ctx, none ? T.drop : T.take, S.x + nameW + bw + 10, y + 12, none ? MUTED : clsCol(k), 12.5, "left", 700);
      f.add({ id: `s${i}`, x: S.x + S.pw / 2, y: y + 10, w: S.pw, hh: rh - 6, tap: () => setSel((c) => (c === i ? -1 : i)) });
    });
    const ny = y0 + 5 * rh + (S.wide ? 2 : 0);
    tag(ctx, T.noIou, S.x, ny, GTC, 13, "left", 700);
    if (f.fresh) note(ctx, T.hint, S.wide ? S.x + S.pw : S.x, S.wide ? ny : ny + 22, MUTED, 12, S.wide ? "right" : "left");
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pic}>
        <span>{T.pic}</span>
        {T.pics.map((s, i) => <button key={s} type="button" className={(i === 1) === two ? "on" : ""} onClick={() => setTwo(i === 1)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01 · YOLO's NMS on the two-cat picture: no threshold comes out right */
/* ------------------------------------------------------------------ */

const LIVE = CANDS_TWO.filter((c) => c.score > SCORE_MIN);
const DUPS = ["B", "C"];
type Zone = { a: number; b: number; lost: boolean; dups: number };
const T_MIN = 0.3, T_MAX = 0.9;
const outcome = (thr: number) => { const k = nms(CANDS_TWO, thr).kept; return { lost: !k.includes("F"), dups: k.filter((id) => DUPS.includes(id)).length }; };
/** Threshold ranges with the same outcome; each boundary refined by bisection, so it sits at the IoU where a box flips. */
const ZONES: Zone[] = (() => {
  const z: Zone[] = [];
  const same = (a: ReturnType<typeof outcome>, b: ReturnType<typeof outcome>) => a.lost === b.lost && a.dups === b.dups;
  let prev = outcome(T_MIN), start = T_MIN;
  for (let i = 301; i <= 900; i++) {
    const thr = i / 1000, cur = outcome(thr);
    if (!same(cur, prev)) {
      let lo = thr - 0.001, hi = thr;
      for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (same(outcome(mid), prev)) lo = mid; else hi = mid; }
      z.push({ a: start, b: hi, ...prev });
      start = hi; prev = cur;
    }
  }
  z.push({ a: start, b: T_MAX, ...prev });
  return z;
})();
const zoneCol = (z: Zone) => (z.lost ? BAD : CAT);

export function NmsFig() {
  const T = detrFig.nms;
  const thr = useRef(0.5);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const S = split(w, h, { share: 0.36 }), L = S.L, run = nms(CANDS_TWO, thr.current), kept = new Set(run.kept);
    pic(ctx, L, { two: true, loading: T.loading });
    const order = [...LIVE].sort((a: Cand, b: Cand) => (kept.has(a.id) ? 1 : 0) - (kept.has(b.id) ? 1 : 0));
    order.forEach((c) => {
      const on = kept.has(c.id), col = c.cls === "cup" ? CUP : CAT;
      box(ctx, L, c.box, on ? col : rgba(BAD, 0.75), on ? 2.4 : 1.6, on ? undefined : [5, 4]);
    });
    const at: Record<string, "tl" | "tr" | "bl" | "br"> = { A: "bl", B: "tl", C: "tl", F: "tr", E: "tl" };
    order.forEach((c) => { const on = kept.has(c.id); boxTag(ctx, L, c.box, `${c.id} ${c.score.toFixed(2)}`, on ? (c.cls === "cup" ? CUP : CAT) : rgba(BAD, 0.85), at[c.id] ?? "tl", 11); });
    // the threshold axis
    const ax = S.x + 6, aw = S.pw - 12, ay = S.wide ? S.y + 112 : S.y + 128, PX = (v: number) => ax + ((v - T_MIN) / (T_MAX - T_MIN)) * aw;
    head(ctx, T.head, S.x, S.y + 6);
    wrap(ctx, T.goal, S.x, S.y + 32, S.pw, MUTED, 12.5);
    ZONES.forEach((z) => {
      ctx.save(); ctx.fillStyle = rgba(zoneCol(z), z.lost ? 0.22 + 0.14 * z.dups : 0.16 + 0.16 * z.dups); ctx.fillRect(PX(z.a), ay - 9, PX(z.b) - PX(z.a), 18); ctx.restore();
    });
    ZONES.slice(1).forEach((z, i) => {
      const dy = i % 2 ? 40 : 24;
      seg(ctx, PX(z.a), ay - 12, PX(z.a), ay + dy - 8, INK, 1.1);
      text(ctx, z.a.toFixed(3), PX(z.a), ay + dy, INK, 11.5, "center", 700);
    });
    text(ctx, T_MIN.toFixed(1), ax, ay + 24, MUTED, 11, "left", 600);
    text(ctx, T_MAX.toFixed(1), ax + aw, ay + 24, MUTED, 11, "right", 600);
    tag(ctx, T.legend, ax, ay + 62, MUTED, 12, "left", 600);
    const hx = PX(thr.current);
    seg(ctx, hx, ay - 18, hx, ay + 12, INK, 2.2);
    grip(ctx, hx, ay - 20, INK, t, f.fresh && !f.reduce);
    tag(ctx, thr.current.toFixed(3), hx, ay - 42, INK, 14, "center", 800);
    if (f.fresh) note(ctx, T.hint, Math.min(hx + 22, ax + aw - 4), ay - 58, MUTED, 12, hx + 22 > ax + aw - 160 ? "right" : "left");
    f.add({ id: "thr", x: hx, y: ay - 6, w: 44, hh: 56, move: (px) => { thr.current = clamp(T_MIN + ((px - ax) / aw) * (T_MAX - T_MIN), T_MIN, T_MAX); } });
    // the verdict
    const lost = !kept.has("F"), dups = run.kept.filter((id) => DUPS.includes(id));
    let y = ay + 96;
    tag(ctx, `${T.left} ${run.kept.join(", ")}`, S.x, y, INK, 13.5, "left", 700); y += 26;
    tag(ctx, lost ? T.lost : T.saved, S.x, y, lost ? BAD : GTC, 13, "left", 700); y += 24;
    tag(ctx, dups.length ? `${T.dup} ${dups.join(", ")}` : T.noDup, S.x, y, dups.length ? BAD : GTC, 13, "left", 700); y += 30;
    wrap(ctx, T.never, S.x, y, S.pw, MUTED, 12.5);
  });
  return <Figure canvasRef={ref} props={props} h={380} hm={700} />;
}

/* ------------------------------------------------------------------ */
/* 02 · The 5 × 5 map flattened into a row of 25 tokens                 */
/* ------------------------------------------------------------------ */

const NB_SIDE = GTC, NB_UPDN = BAD;

export function FlatFig() {
  const T = detrFig.flat;
  const [flat, setFlat] = useState(false);
  const [sel, setSel] = useState(11);
  const k = useRef(0);
  const last = useRef(0);
  const off = useRef<HTMLCanvasElement | null>(null);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const dt = clamp(t - last.current, 0, 0.1);
    last.current = t;
    k.current = f.reduce ? (flat ? 1 : 0) : clamp(k.current + (flat ? 1 : -1) * dt * 1.1, 0, 1);
    const wide = w >= 620, s = wide ? Math.min(260, h - 130) : Math.min(w - 28, 230);
    const L = { px: wide ? 18 : Math.round((w - s) / 2), py: 16, s };
    // the picture, once, off screen, so each token can carry its piece of it
    if (!off.current && typeof document !== "undefined") { off.current = document.createElement("canvas"); off.current.width = off.current.height = 320; }
    const oc = off.current, octx = oc?.getContext("2d");
    if (oc && octx) drawPicture(octx, { px: 0, py: 0, s: 320 }, {});
    const n = TOK, cs = s / n, rowY = wide ? 16 + s + 44 : 16 + s + 40, pitch = (w - 28) / 25, chipS = Math.min(cs, pitch - 2);
    const r0 = Math.floor(sel / n), c0 = sel % n;
    const side = [c0 > 0 ? sel - 1 : -1, c0 < n - 1 ? sel + 1 : -1].filter((i) => i >= 0);
    const updn = [r0 > 0 ? sel - n : -1, r0 < n - 1 ? sel + n : -1].filter((i) => i >= 0);
    const role = (i: number) => (i === sel ? CAT : side.includes(i) ? NB_SIDE : updn.includes(i) ? NB_UPDN : null);
    ctx.save(); ctx.globalAlpha = 1 - 0.65 * ease(k.current); pic(ctx, L, { loading: T.loading }); ctx.restore();
    grid(ctx, L, n, rgba("#141821", 0.3 * (1 - ease(k.current)) + 0.08));
    // where the row will be: 25 empty places in reading order
    tag(ctx, T.row, 14, rowY - (pitch > 30 ? 26 : 24), MUTED, 12, "left", 600);
    TOKENS.forEach((_, i) => {
      const rx = 14 + i * pitch + (pitch - chipS) / 2;
      ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.18)"; ctx.setLineDash([3, 3]); ctx.strokeRect(rx + 0.5, rowY + 0.5, chipS - 1, chipS - 1); ctx.restore();
    });
    TOKENS.forEach((tk, i) => {
      const e = ease(clamp(k.current * 1.6 - (i / 25) * 0.6, 0, 1));
      const gx = L.px + tk.c * cs, gy = L.py + tk.r * cs, rx = 14 + i * pitch + (pitch - chipS) / 2, ry = rowY;
      const x = lerp(gx, rx, e), y = lerp(gy, ry, e), sz = lerp(cs, chipS, e), col = role(i);
      if (oc && e > 0.02) {
        ctx.save();
        ctx.drawImage(oc, (tk.c * 320) / n, (tk.r * 320) / n, 320 / n, 320 / n, x, y, sz, sz);
        ctx.strokeStyle = "rgba(15,23,42,0.35)"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, sz - 1, sz - 1);
        ctx.restore();
      }
      if (col) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.strokeRect(x + 1.3, y + 1.3, sz - 2.6, sz - 2.6); ctx.restore(); }
      const lab = String(i + 1);
      if (e < 0.5) { if (col || cs > 40) text(ctx, lab, x + 9, y + 10, col ?? MUTED, 11, "center", 700); }
      else if (col || pitch > 30) {
        const below = pitch <= 30 && col === NB_SIDE;
        tag(ctx, lab, x + sz / 2, below ? y + sz + 9 : y - 9, col ?? MUTED, col ? 12 : 11, "center", col ? 800 : 600);
      }
      const hx = e < 0.5 ? gx + cs / 2 : rx + chipS / 2, hy = e < 0.5 ? gy + cs / 2 : ry + chipS / 2;
      f.add({ id: `t${i}`, x: hx, y: hy, w: e < 0.5 ? cs : pitch, hh: e < 0.5 ? cs : chipS + 20, tap: () => setSel(i) });
    });
    // gaps in the row
    if (k.current > 0.98) {
      const by = rowY + chipS + (pitch > 30 ? 10 : 24), cx = (i: number) => 14 + i * pitch + pitch / 2;
      updn.forEach((j) => {
        const a = Math.min(sel, j), b = Math.max(sel, j);
        seg(ctx, cx(a), by, cx(b), by, NB_UPDN, 1.6);
        seg(ctx, cx(a), by - 4, cx(a), by + 4, NB_UPDN, 1.6); seg(ctx, cx(b), by - 4, cx(b), by + 4, NB_UPDN, 1.6);
        if (pitch * 5 > 60) tag(ctx, T.five, (cx(a) + cx(b)) / 2, by + 13, NB_UPDN, 11.5, "center", 700);
      });
    }
    // readouts
    const tk = TOKENS[sel], rx = wide ? L.px + s + 34 : 14, ry = wide ? 30 : rowY + chipS + 60;
    head(ctx, `${sel + 1}${T.tok}`, rx, ry);
    tag(ctx, `${T.vec} [${N.cat} ${tk.cat.toFixed(2)}, ${N.cup} ${tk.cup.toFixed(2)}]`, rx, ry + 26, INK, 13, "left", 600);
    const nm = (a: number[]) => a.map((i) => `${i + 1}`).join(", ");
    if (side.length) tag(ctx, `${T.side} ${nm(side)}: ${T.sideRow}`, rx, ry + 52, NB_SIDE, 13, "left", 700);
    if (updn.length) tag(ctx, `${T.updn} ${nm(updn)}: ${T.updnRow}`, rx, ry + 76, NB_UPDN, 13, "left", 700);
    if (f.fresh) note(ctx, T.hint, rx, ry + 102, MUTED, 12);
  });
  return (
    <Figure canvasRef={ref} props={props} h={390} hm={490}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.view}>
        <span>{T.view}</span>
        {T.views.map((s, i) => <button key={s} type="button" className={(i === 1) === flat ? "on" : ""} onClick={() => setFlat(i === 1)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Drag a point: the dot product of positional encodings          */
/* ------------------------------------------------------------------ */

export function PeFig() {
  const T = detrFig.pe;
  const p = useRef({ u: TOKENS[11].x, v: TOKENS[11].y });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const S = split(w, h, { share: 0.4 }), L = S.L, P = p.current, pr = pe(P.u, P.v);
    pic(ctx, L, { fade: 0.7, loading: T.loading });
    const vals = TOKENS.map((tk) => dot(pr, pe(tk.x, tk.y)));
    TOKENS.forEach((tk, i) => {
      const v = vals[i];
      fillCell(ctx, L, TOK, tk.r, tk.c, v >= 0 ? rgba(ATT, 0.03 + 0.42 * (v / 2) ** 2) : "rgba(15,23,42,0.05)");
      cellText(ctx, L, TOK, tk.r, tk.c, fmt(v), v > 1.4 ? INK : MUTED, S.wide ? 12 : 11, true);
    });
    grid(ctx, L, TOK);
    const px = X(L, P.u), py = Y(L, P.v);
    disc(ctx, px, py, 5, ATT, "#ffffff", 2);
    grip(ctx, px, py, ATT, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, px + 18, py - 22, ATT, 12, px > L.px + L.s * 0.6 ? "right" : "left", 700);
    f.add({ id: "p", x: px, y: py, move: (mx, my) => { p.current = { u: clamp(U(L, mx), 0, IMG), v: clamp(V(L, my), 0, IMG) }; } });
    // readouts
    let y = S.y + 6;
    head(ctx, T.head, S.x, y); y += 28;
    tag(ctx, `${T.at} (${Math.round(P.u)}, ${Math.round(P.v)})`, S.x, y, ATT, 13, "left", 700); y += 24;
    tag(ctx, `PE = [${pr.map((v) => fmt(v)).join(", ")}]`, S.x, y, INK, 12.5, "left", 600); y += 30;
    const hi = Math.max(...vals), lo = Math.min(...vals);
    tag(ctx, `${T.max} ${fmt(hi)}`, S.x, y, INK, 13, "left", 700); y += 22;
    tag(ctx, `${T.min} ${fmt(lo)}`, S.x, y, MUTED, 13, "left", 700); y += 30;
    y = wrap(ctx, T.rule, S.x, y, S.pw, MUTED, 12.5);
    tag(ctx, T.formula, S.x, y + 4, INK, 13, "left", 700);
  });
  return <Figure canvasRef={ref} props={props} h={360} hm={560} />;
}

/* ------------------------------------------------------------------ */
/* 03 · One slot reads the 25 tokens: drag its point, switch its terms, pick another slot */
/* ------------------------------------------------------------------ */

function drawRead(ctx: Ctx, w: number, h: number, q: Query, part: Part, slot: number, f: FigFrame, t: number, o: { drag?: (u: number, v: number) => void; others?: boolean }) {
  const T = detrFig.read;
  const S = split(w, h, { share: 0.42 }), L = S.L, r = read(q, part), p = classHead(r.out), top = Math.max(...r.share);
  pic(ctx, L, { loading: T.loading });
  TOKENS.forEach((tk, i) => {
    fillCell(ctx, L, TOK, tk.r, tk.c, rgba(ATT, 0.55 * (r.share[i] / top) ** 0.8));
    if (r.share[i] >= 0.01) cellText(ctx, L, TOK, tk.r, tk.c, `${Math.round(r.share[i] * 100)}%`, r.share[i] / top > 0.5 ? INK : MUTED, S.wide ? 12 : 11, true);
  });
  grid(ctx, L, TOK);
  const best = r.share.indexOf(top);
  outlineCell(ctx, L, TOK, TOKENS[best].r, TOKENS[best].c, ATT, 2.4);
  if (o.others) QUERIES.forEach((qq, i) => { if (i !== slot) { cross(ctx, L, qq.u, qq.v, rgba("#141821", 0.35), 5, 1.8); tag(ctx, String(i + 1), X(L, qq.u) + 9, Y(L, qq.v) - 9, MUTED, 11.5, "left", 700); } });
  const showPos = part !== "content";
  if (showPos) cross(ctx, L, q.u, q.v, CAT, 7, 2.8);
  if (showPos) tag(ctx, String(slot + 1), X(L, q.u) + 11, Y(L, q.v) - 11, CAT, 13, "left", 800);
  if (o.drag && showPos) {
    const qx = X(L, q.u), qy = Y(L, q.v);
    grip(ctx, qx, qy, CAT, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, qx + 20, qy + 26, CAT, 12, "left", 700);
    const drag = o.drag;
    f.add({ id: "q", x: qx, y: qy, move: (mx, my) => drag(clamp(U(L, mx), 4, IMG - 4), clamp(V(L, my), 4, IMG - 4)) });
  }
  // the panel
  let y = S.y + 8;
  head(ctx, `${T.slot} ${slot + 1} · ${T.reads}`, S.x, y); y += S.wide ? 32 : 28;
  const qc = part === "pos" ? [0, 0] : [q.cat, q.cup];
  tag(ctx, `${T.qc} [${qc.join(", ")}]  ·  ${T.qp} ${showPos ? `(${Math.round(q.u)}, ${Math.round(q.v)})` : T.off}`, S.x, y, MUTED, 12.5, "left", 600); y += S.wide ? 40 : 32;
  tag(ctx, `${T.top} ${best + 1}${T.tok} ${(top * 100).toFixed(1)}%`, S.x, y, ATT, 15, "left", 800); y += S.wide ? 40 : 32;
  tag(ctx, T.out, S.x, y, INK, 13, "left", 700); y += 20;
  const bw = S.pw - 120;
  [0, 1].forEach((j) => {
    tag(ctx, j === 0 ? N.cat : N.cup, S.x, y + 6, j === 0 ? CAT : CUP, 12.5, "left", 700);
    hbar(ctx, S.x + 52, y, bw, 12, r.out[j], j === 0 ? CAT : CUP);
    tag(ctx, r.out[j].toFixed(3), S.x + 60 + bw, y + 6, INK, 12.5, "left", 700);
    y += 24;
  });
  y += S.wide ? 22 : 14;
  tag(ctx, T.probs, S.x, y, INK, 13, "left", 700); y += 14;
  y = probBar(ctx, S.x, y, S.pw, 28, p, NAMES3, 1, true) + (S.wide ? 24 : 18);
  wrap(ctx, T.sums, S.x, y, S.pw, MUTED, 12);
  return { p, top };
}

export function ReadFig() {
  const q = useRef<Query>({ ...QUERIES[0] });
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    drawRead(ctx, w, h, q.current, "both", 0, f, t, { drag: (u, v) => { q.current = { ...q.current, u, v }; if (!moved) setMoved(true); } });
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={640}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { q.current = { ...QUERIES[0] }; setMoved(false); }}>{detrFig.read.reset}</button></div> : null}
    </Figure>
  );
}

const PARTS: Part[] = ["both", "pos", "content"];
export function PartsFig() {
  const T = detrFig.read;
  const [part, setPart] = useState<Part>("both");
  const { ref, props } = useFig((ctx, w, h, t, f) => { drawRead(ctx, w, h, QUERIES[0], part, 0, f, t, {}); });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.part}>
        <span>{T.part}</span>
        {T.parts.map((s, i) => <button key={s} type="button" className={part === PARTS[i] ? "on" : ""} onClick={() => setPart(PARTS[i])}>{s}</button>)}
      </div>
    </Figure>
  );
}

export function SlotReadFig() {
  const T = detrFig.read;
  const [slot, setSlot] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => { drawRead(ctx, w, h, QUERIES[slot], "both", slot, f, t, { others: true }); });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.slot}>
        <span>{T.slot}</span>
        {QUERIES.map((_, i) => <button key={i} type="button" className={slot === i ? "on" : ""} onClick={() => setSlot(i)}>{i + 1}</button>)}
      </div>
    </Figure>
  );
}

