"use client";

/** Transformer essay figures for 01 (a person translating), 03 (two heads), 04 (training) and 05 (RNN against attention). */

import { useEffect, useRef, useState } from "react";
import { HEAD_CANDIDATES, KEYS, KEYS_B, QB, Q_BLANK, dot, softmax, trainBlank, twoHeads, type Verb } from "./walk-math";
import {
  COL, INK, MUTED, chip, clamp, clipTo, disc, fmt, grip, hbar, paper, pct, plane, rgba, ruler, seg, shareBar, span, tag, text, tipLabel, unit, useFig, vec,
  type Bounds, type FigFrame,
} from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { tfFig } from "./tf-essay-copy";

type V2 = number[];
const dec = (v: number) => (v < 0.005 ? v.toFixed(3) : v.toFixed(2));

/** A point on the cubic Bézier p0, p1, p2, p3 at u. */
const bez = (p: number[][], u: number) => {
  const a = 1 - u;
  return [0, 1].map((d) => a * a * a * p[0][d] + 3 * a * a * u * p[1][d] + 3 * a * u * u * p[2][d] + u * u * u * p[3][d]);
};

/* ------------------------------------------------------------------ */
/* 01 · Writing left to right, reading wherever it is needed            */
/* ------------------------------------------------------------------ */

const READS = [0, 2, 1];          // Korean slot k is written by reading English word READS[k]

export function HandFig() {
  const T = tfFig.hand;
  const [filled, setFilled] = useState(0);
  const [msg, setMsg] = useState<keyof typeof T.say>("start");
  const [auto, setAuto] = useState(false);
  const [wrong, setWrong] = useState({ word: -1, n: 0 });
  const seen = useRef({ filled: 0, t0: 0, wrongN: 0, wt0: -9 });

  const read = (i: number) => {
    if (filled >= 3) return;
    if (READS[filled] === i) {
      const nf = filled + 1;
      setFilled(nf);
      setMsg(nf === 1 ? "s1" : nf === 2 ? "s2" : "done");
      if (nf === 3) setAuto(false);
    } else {
      setWrong((x) => ({ word: i, n: x.n + 1 }));
      setMsg(filled === 1 && i === 1 ? "early" : "wrong");
    }
  };
  useEffect(() => {
    if (!auto || filled >= 3) return;
    const id = setTimeout(() => read(READS[filled]), filled === 0 ? 300 : 1100);
    return () => clearTimeout(id);
  });

  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const S = seen.current;
    if (S.filled !== filled) { S.t0 = filled > S.filled ? t : -9; S.filled = filled; }
    if (S.wrongN !== wrong.n) { S.wrongN = wrong.n; S.wt0 = t; }
    const wide = w >= 620, gap = wide ? 190 : 112, cw = wide ? 132 : 96, ch = 44;
    const cx = (i: number) => w / 2 + (i - 1) * gap, ySrc = h * 0.24 + 6, yTgt = h * 0.64;
    if (wide) {
      tag(ctx, T.src, cx(0) - cw / 2 - 20, ySrc, MUTED, 13, "right", 700);
      tag(ctx, T.tgt, cx(0) - cw / 2 - 20, yTgt, MUTED, 13, "right", 700);
    }

    // where the eye went for each slot already written
    for (let k = 0; k < filled; k++) {
      const s = READS[k], frac = k === filled - 1 && !F.reduce ? span(t - S.t0, 0, 0.7) : 1;
      const P = [[cx(k), yTgt - ch / 2 - 4], [cx(k), (ySrc + yTgt) / 2 + 6], [cx(s), (ySrc + yTgt) / 2 - 6], [cx(s), ySrc + ch / 2 + 6]];
      ctx.save();
      ctx.strokeStyle = rgba(COL.b, 0.85);
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      const n = 40;
      for (let j = 0; j <= n * frac; j++) { const p = bez(P, j / n); if (j === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); }
      ctx.stroke();
      ctx.restore();
      if (frac > 0.98) {
        const e = bez(P, 1), b2 = bez(P, 0.94), a = Math.atan2(e[1] - b2[1], e[0] - b2[0]);
        ctx.save(); ctx.fillStyle = rgba(COL.b, 0.9); ctx.beginPath();
        ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] - 10 * Math.cos(a - 0.4), e[1] - 10 * Math.sin(a - 0.4)); ctx.lineTo(e[0] - 10 * Math.cos(a + 0.4), e[1] - 10 * Math.sin(a + 0.4));
        ctx.closePath(); ctx.fill(); ctx.restore();
        const m = bez(P, 0.28);
        disc(ctx, m[0], m[1], 11, "#ffffff", COL.b, 1.6);
        text(ctx, String(k + 1), m[0], m[1] + 0.5, COL.b, 12, "center", 800);
      }
    }
    // English words: tap to read
    T.src3.forEach((wd, i) => {
      const shake = wrong.word === i && !F.reduce ? Math.sin((t - S.wt0) * 40) * 6 * (1 - span(t - S.wt0, 0, 0.45)) : 0;
      const lastRead = filled > 0 && READS[filled - 1] === i;
      chip(ctx, cx(i) + shake, ySrc, cw, ch, wd, { fill: lastRead ? rgba(COL.b, 0.1) : "#ffffff", stroke: rgba(COL.b, filled < 3 ? 0.75 : 0.4), lw: 1.6, color: INK, size: 16 });
      F.add({ id: `w${i}`, x: cx(i), y: ySrc, w: cw, hh: ch, tap: () => read(i) });
    });
    // Korean slots: written so far, the slot being written, slots still empty
    T.tgt3.forEach((wd, k) => {
      if (k < filled) chip(ctx, cx(k), yTgt, cw, ch, wd, { fill: "#ffffff", stroke: "rgba(15,23,42,0.3)", color: INK, size: 16 });
      else if (k === filled) {
        chip(ctx, cx(k), yTgt, cw, ch, "____", { fill: rgba(COL.q, 0.08), stroke: COL.q, lw: 2, dash: [5, 4], color: MUTED, size: 15 });
        const bob = F.reduce ? 0 : Math.sin(t * 3) * 2;
        ctx.save(); ctx.fillStyle = COL.q; ctx.beginPath();
        ctx.moveTo(cx(k), yTgt + ch / 2 + 6 + bob); ctx.lineTo(cx(k) - 7, yTgt + ch / 2 + 16 + bob); ctx.lineTo(cx(k) + 7, yTgt + ch / 2 + 16 + bob);
        ctx.closePath(); ctx.fill(); ctx.restore();
        tag(ctx, T.hand, cx(k), yTgt + ch / 2 + 28 + bob, COL.q, 12, "center", 700);
      } else chip(ctx, cx(k), yTgt, cw, ch, "", { fill: "rgba(15,23,42,0.03)", stroke: "rgba(15,23,42,0.12)" });
    });
    tag(ctx, T.say[msg], w / 2, h - 20, msg === "wrong" || msg === "early" ? COL.neg : INK, wide ? 14 : 12.5, "center", 700);
  });

  return (
    <Figure canvasRef={ref} props={props} h={300} hm={340}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { setFilled(0); setMsg("start"); setAuto(true); }}>{T.play}</button>
        <button type="button" onClick={() => { setFilled(0); setMsg("start"); setAuto(false); }}>{T.reset}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · Two heads read the same source with different weights           */
/* ------------------------------------------------------------------ */

const H_BOUNDS: Bounds = [-1.35, 2.15, -0.8, 1.2];

/** One attention head: its query, its keys (thicker = more weight), and the weights as a bar. */
function headPanel(ctx: Ctx, F: FigFrame, box: { x: number; y: number; w: number; h: number }, o: {
  title: string; q: V2; keys: V2[]; weights: number[]; words: string[]; alpha: number; off?: string; id: string; onMove: (q: V2) => void; t: number;
}) {
  tag(ctx, o.title, box.x + 8, box.y + 10, INK, 13.5, "left", 800);
  const P = plane(box.x + 4, box.y + 24, box.w - 8, box.h - 24 - 40, H_BOUNDS), qHat = unit(o.q);
  ctx.save();
  ctx.globalAlpha = o.alpha;
  ctx.save(); clipTo(ctx, P); paper(ctx, P); ruler(ctx, P, qHat, rgba(COL.q, 0.4));
  const top = Math.max(...o.weights);
  o.keys.forEach((k, i) => vec(ctx, P, [0, 0], k, rgba(COL.word[i], 0.25 + 0.75 * (o.weights[i] / top)), 1.6 + 6 * o.weights[i]));
  vec(ctx, P, [0, 0], o.q, COL.q, 3.4);
  ctx.restore();
  o.keys.forEach((k, i) => tipLabel(ctx, P, k, o.words[i], rgba(COL.word[i], 0.4 + 0.6 * (o.weights[i] / top)), 12.5));
  shareBar(ctx, box.x + 10, box.y + box.h - 30, box.w - 20, 24, o.weights, COL.word, o.words, 1, dec);
  ctx.restore();
  const qx = P.X(o.q[0]), qy = P.Y(o.q[1]);
  if (!o.off) {
    grip(ctx, qx, qy, COL.q, o.t, false);
    tag(ctx, "Q", qx - 14, qy - 14, COL.q, 14, "right", 800);
    F.add({ id: o.id, x: qx, y: qy, move: (px, py) => {
      const u = clamp(P.U(px), -1.25, 2.05), v = clamp(P.V(py), -0.7, 1.1);
      if (Math.hypot(u, v) > 0.35) o.onMove([u, v]);
    } });
  } else tag(ctx, o.off, box.x + box.w / 2, box.y + box.h / 2 - 10, MUTED, 15, "center", 800);
}

export function TwoHeadFig() {
  const T = tfFig.twohead;
  const [verb, setVerb] = useState<Verb>("love");
  const [both, setBoth] = useState(false);
  const [moved, setMoved] = useState(false);
  const qa = useRef<V2>([...Q_BLANK]);
  const qb = useRef<V2>([...QB]);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const th = twoHeads(verb, both, qa.current, qb.current);
    const wide = w >= 620, words = ["I", verb === "love" ? T.love : T.talk, "cats"];
    const colW = wide ? (w - 24) / 3 : w - 16;
    const b1 = wide ? { x: 8, y: 8, w: colW, h: h - 16 } : { x: 8, y: 8, w: colW, h: 230 };
    const b2 = wide ? { x: 8 + colW + 4, y: 8, w: colW, h: h - 16 } : { x: 8, y: 248, w: colW, h: 230 };
    const mv = (r: { current: V2 }) => (q: V2) => { r.current = q; if (!moved) setMoved(true); };
    headPanel(ctx, F, b1, { title: T.h1, q: qa.current, keys: KEYS, weights: th.wA, words, alpha: 1, id: "qa", onMove: mv(qa), t });
    headPanel(ctx, F, b2, { title: T.h2, q: qb.current, keys: KEYS_B, weights: th.wB, words, alpha: both ? 1 : 0.22, off: both ? undefined : T.offTag, id: "qb", onMove: mv(qb), t });
    if (wide) { seg(ctx, b2.x - 2, 16, b2.x - 2, h - 16, "rgba(15,23,42,0.08)", 1); seg(ctx, b2.x + colW + 2, 16, b2.x + colW + 2, h - 16, "rgba(15,23,42,0.08)", 1); }
    // the concatenated output and the candidates it decides
    const ox = wide ? 8 + 2 * (colW + 4) + 10 : 16, oy = wide ? 18 : 500, ow = wide ? colW - 20 : w - 32;
    tag(ctx, T.concat, ox, oy, INK, 13, "left", 800);
    const cells = [...th.cA, ...th.cB], cwid = (ow - 12) / 4;
    cells.forEach((v, i) => {
      const x = ox + i * cwid + (i >= 2 ? 12 : 0), col = i < 2 ? COL.word[2] : COL.word[1], on = i < 2 || both;
      ctx.save(); ctx.fillStyle = on ? rgba(col, 0.08 + 0.6 * clamp(Math.abs(v), 0, 1)) : "rgba(15,23,42,0.04)"; ctx.fillRect(x, oy + 18, cwid - 4, 38); ctx.restore();
      text(ctx, fmt(v), x + (cwid - 4) / 2, oy + 37, on ? INK : MUTED, 13, "center", 700);
    });
    text(ctx, T.h1, ox + cwid - 2, oy + 68, COL.word[2], 11.5, "center", 700);
    text(ctx, T.h2, ox + 3 * cwid + 10, oy + 68, both ? COL.word[1] : MUTED, 11.5, "center", 700);
    tag(ctx, T.prob, ox, oy + 98, INK, 13, "left", 800);
    const best = Math.max(...th.probs);
    HEAD_CANDIDATES.forEach((c, k) => {
      const y = oy + 124 + k * 30, win = th.probs[k] === best && best > 0.6;
      text(ctx, c, ox, y, win ? COL.win : INK, 13, "left", win ? 800 : 600);
      hbar(ctx, ox + 84, y - 7, ow - 84 - 52, 14, th.probs[k], win ? COL.win : rgba(COL.q, 0.75));
      text(ctx, pct(th.probs[k]), ox + ow, y, win ? COL.win : INK, 13, "right", 700);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={760}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.verb}>
        <span>{T.verb}</span>
        {(["love", "talk"] as Verb[]).map((v) => <button key={v} type="button" className={verb === v ? "on" : ""} onClick={() => setVerb(v)}>{v === "love" ? T.love : T.talk}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.head2}>
        <span>{T.head2}</span>
        <button type="button" className={both ? "on" : ""} onClick={() => setBoth(true)}>{T.on}</button>
        <button type="button" className={!both ? "on" : ""} onClick={() => setBoth(false)}>{T.off}</button>
        {moved ? <button type="button" onClick={() => { qa.current = [...Q_BLANK]; qb.current = [...QB]; setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · Training: the loss falls, the answer rises, the weight follows  */
/* ------------------------------------------------------------------ */

const HIST = trainBlank();
const LAST = HIST.length - 1;

/** A small time-series chart over training steps. */
function series(ctx: Ctx, x: number, y: number, w: number, h: number, ymax: number, lines: { v: (s: number) => number; color: string; name: string }[], step: number, title: string) {
  tag(ctx, title, x, y - 12, INK, 12.5, "left", 800);
  ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.025)"; ctx.fillRect(x, y, w, h); ctx.restore();
  seg(ctx, x, y + h, x + w, y + h, "rgba(15,23,42,0.25)", 1);
  [0, 60, 120].forEach((s) => text(ctx, String(s), x + (s / LAST) * w, y + h + 12, MUTED, 11, "center", 500));
  const X = (s: number) => x + (s / LAST) * w, Y = (v: number) => y + h - (v / ymax) * h;
  lines.forEach((L) => {
    ctx.save(); ctx.lineWidth = 2.4; ctx.lineJoin = "round";
    ctx.strokeStyle = rgba(L.color, 0.22); ctx.beginPath();
    for (let s = 0; s <= LAST; s++) { if (s === 0) ctx.moveTo(X(s), Y(L.v(s))); else ctx.lineTo(X(s), Y(L.v(s))); }
    ctx.stroke();
    ctx.strokeStyle = L.color; ctx.beginPath();
    for (let s = 0; s <= step; s++) { if (s === 0) ctx.moveTo(X(s), Y(L.v(s))); else ctx.lineTo(X(s), Y(L.v(s))); }
    ctx.stroke(); ctx.restore();
    disc(ctx, X(step), Y(L.v(step)), 4.5, L.color, "#ffffff", 1.5);
  });
  seg(ctx, X(step), y, X(step), y + h, "rgba(15,23,42,0.35)", 1, [3, 3]);
  let lx = x + w;
  [...lines].reverse().forEach((L) => { tag(ctx, L.name, lx, y - 12, L.color, 12, "right", 700); lx -= 14 + L.name.length * 7.5; });
  return { X, Y };
}

export function LearnFig() {
  const T = tfFig.learn;
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const A = useRef({ pos: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const dt = clamp(t - A.current.last, 0, 0.1);
    A.current.last = t;
    if (playing) {
      A.current.pos = Math.min(LAST, A.current.pos + dt * (F.reduce ? 200 : 26));
      const s = Math.round(A.current.pos);
      if (s !== step) setStep(s);
      if (A.current.pos >= LAST) setPlaying(false);
    } else A.current.pos = step;
    const S = HIST[step], wide = w >= 620;
    const cx = wide ? 46 : 40, cw = wide ? w * 0.56 - 60 : w - 64, chH = wide ? (h - 110) / 2 : 120;
    const y1 = 34, y2 = y1 + chH + 52;
    series(ctx, cx, y1, cw, chH, 1.45, [{ v: (s) => HIST[s].loss, color: COL.neg, name: T.loss }], step, `${T.loss} ${fmt(S.loss, 3)}`);
    series(ctx, cx, y2, cw, chH, 1, [
      { v: (s) => HIST[s].probs[0], color: COL.win, name: T.pAns },
      { v: (s) => HIST[s].weights[2], color: COL.word[2], name: T.wCats },
    ], step, T.step + ` ${step}`);
    F.add({ id: "scrub", x: cx + cw / 2, y: (y1 + y2 + chH) / 2, w: cw + 20, hh: y2 + chH - y1 + 20, move: (px) => { setPlaying(false); setStep(Math.round(clamp((px - cx) / cw, 0, 1) * LAST)); } });
    // the state at this step
    const rx = wide ? w * 0.6 : 16, rw = wide ? w - rx - 22 : w - 32, ry = wide ? 34 : y2 + chH + 46;
    tag(ctx, T.weights, rx, ry - 12, INK, 12.5, "left", 800);
    shareBar(ctx, rx, ry, rw, 26, S.weights, COL.word, ["I", "love", "cats"], 1, dec);
    tag(ctx, T.probs, rx, ry + 62, INK, 12.5, "left", 800);
    ["고양이를", "개를", "사랑한다", "나는"].forEach((c, k) => {
      const y = ry + 88 + k * 28;
      text(ctx, c, rx, y, k === 0 ? COL.win : INK, 13, "left", k === 0 ? 800 : 600);
      hbar(ctx, rx + 74, y - 7, rw - 74 - 50, 14, S.probs[k], k === 0 ? COL.win : rgba(COL.q, 0.7));
      text(ctx, pct(S.probs[k]), rx + rw, y, INK, 13, "right", 700);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={640}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (step >= LAST) setStep(0); setPlaying((p) => !p); }}>{playing ? T.pause : T.play}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.step} <b>{step}</b></span>
        <input type="range" min={0} max={LAST} step={1} value={step} onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · RNN: weights set by distance; attention: weights set by content  */
/* ------------------------------------------------------------------ */

const EXTRA = ["very", "much", "and", "so", "do", "my", "two", "kids"];
const K_EXTRA = [-0.3, 0.2];

/** Weights over the tokens: RNN by distance from the end (λ^k, normalised), attention by Q·K. */
function rnnWeights(n: number, lam: number) {
  const N = 3 + n, raw = Array.from({ length: N }, (_, i) => lam ** (N - 1 - i)), s = raw.reduce((a, b) => a + b, 0);
  return raw.map((v) => v / s);
}
const attWeights = (n: number) => softmax([...KEYS, ...Array(n).fill(K_EXTRA)].map((k) => dot(Q_BLANK, k)));

export function RnnFig() {
  const T = tfFig.rnn;
  const [n, setN] = useState(3);
  const [lam, setLam] = useState(0.8);
  const { ref, props } = useFig((ctx, w, h) => {
    const words = ["I", "love", "cats", ...EXTRA.slice(0, n)], N = words.length;
    const rnnW = rnnWeights(n, lam), attW = attWeights(n), wide = w >= 620;
    // the tokens with their two weights as bars
    const tx0 = wide ? 112 : 70, tokW = (w - tx0 - 14) / 11, fs = wide ? 14 : 10.5, bh = wide ? 58 : 46;
    // on a phone the words no longer fit side by side, so every other word drops half a line
    const yTok = wide ? 22 : 14, yR = yTok + (wide ? 18 : 30), yA = yR + bh + 16, lift = (i: number) => (!wide && i % 2 ? 13 : 0);
    const rows: [number[], string, string, number][] = [[rnnW, COL.rnn, "RNN", yR], [attW, COL.b, "attention", yA]];
    words.forEach((wd, i) => text(ctx, wd, tx0 + i * tokW + tokW / 2, yTok + lift(i), i === 2 ? COL.word[2] : i < 3 ? INK : MUTED, fs, "center", i === 2 ? 800 : 600));
    rows.forEach(([ws, col, name, y]) => {
      text(ctx, name, tx0 - 10, y + bh / 2, col, wide ? 13 : 11.5, "right", 800);
      seg(ctx, tx0, y + bh, tx0 + 11 * tokW, y + bh, "rgba(15,23,42,0.2)", 1);
      ws.forEach((v, i) => {
        const x = tx0 + i * tokW + tokW / 2, bw = tokW * 0.62, hh = bh * v;
        ctx.save(); ctx.fillStyle = rgba(col, i === 2 ? 0.95 : 0.38); ctx.fillRect(x - bw / 2, y + bh - hh, bw, hh); ctx.restore();
        if (i === 2) tag(ctx, dec(v), x, y + bh - hh - 9, col, 12, "center", 800);
      });
    });
    // how the weight on cats changes as words pile up after it
    const cy = yA + bh + (wide ? 44 : 58), ch = h - cy - 34, cx = wide ? 112 : 46, cw = w - cx - (wide ? 160 : 24);
    tag(ctx, T.chart, cx, cy - (wide ? 16 : 32), INK, 13, "left", 800);
    text(ctx, `${T.seq} ${N} · ${T.par} 1`, wide ? cx + cw : cx, cy - (wide ? 16 : 12), MUTED, wide ? 12 : 11, wide ? "right" : "left", 600);
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.025)"; ctx.fillRect(cx, cy, cw, ch); ctx.restore();
    seg(ctx, cx, cy + ch, cx + cw, cy + ch, "rgba(15,23,42,0.25)", 1);
    const X = (k: number) => cx + (k / EXTRA.length) * cw, Y = (v: number) => cy + ch - v * ch;
    for (let k = 0; k <= EXTRA.length; k++) text(ctx, String(k), X(k), cy + ch + 13, MUTED, 11, "center", 500);
    text(ctx, T.after, cx + cw, cy + ch + 28, MUTED, 11.5, "right", 600);
    text(ctx, "1", cx - 8, Y(1), MUTED, 11, "right", 500);
    text(ctx, "0", cx - 8, Y(0), MUTED, 11, "right", 500);
    ([[(k: number) => rnnWeights(k, lam)[2], COL.rnn, "RNN"], [(k: number) => attWeights(k)[2], COL.b, "attention"]] as const).forEach(([f, col, name]) => {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.beginPath();
      for (let k = 0; k <= EXTRA.length; k++) { if (k === 0) ctx.moveTo(X(k), Y(f(k))); else ctx.lineTo(X(k), Y(f(k))); }
      ctx.stroke(); ctx.restore();
      for (let k = 0; k <= EXTRA.length; k++) disc(ctx, X(k), Y(f(k)), k === n ? 6 : 2.5, k === n ? "#ffffff" : col, col, 2);
      const last = f(EXTRA.length);
      if (wide) tag(ctx, name, X(EXTRA.length) + 12, Y(last), col, 13, "left", 800);
    });
    seg(ctx, X(n), cy, X(n), cy + ch, "rgba(15,23,42,0.3)", 1, [3, 3]);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={500}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.after} <b>{n}</b></span>
        <input type="range" min={0} max={EXTRA.length} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </label>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.lam} <b>{lam.toFixed(2)}</b></span>
        <input type="range" min={0.5} max={0.95} step={0.01} value={lam} onChange={(e) => setLam(Number(e.target.value))} />
      </label>
    </Figure>
  );
}
