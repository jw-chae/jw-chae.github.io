"use client";

/** LLM essay figures for 05 (training pulls the logits), 06 (sampling knobs), 07 (the loop), 08 (many sentences), 09 (scale). */

import { useMemo, useRef, useState } from "react";
import {
  COL, INK, MUTED, chip, clamp, disc, ease, fmt, grip, hbar, lerp, rgba, seg, span, tag, text, textWidth, useFig,
} from "./fig-kit";
import { Figure } from "./fig-frame";
import { llmFig } from "./llm-essay-copy";
import { TAIL, flow, joinKo, tokColor, useStamp } from "./llm-figs-a";
import {
  KAPLAN, SIZE_MARKS, VOCAB, corpusShare, drawIndex, inCorpus, kaplanLoss, modelK, nextDist, pick, rng, temper, trainCurve, uniforms, type Curve,
} from "./llm-math";

/** A share as text: one decimal below 10%, two below 0.1%, and "<0.01%" for what is left but too small to print. */
const pctS = (p: number) => (p <= 0 ? "0%" : p < 0.0001 ? "<0.01%" : `${(p * 100).toFixed(p < 0.001 ? 2 : p < 0.1 ? 1 : 0)}%`);

/* ------------------------------------------------------------------ */
/* 05 · Five problems pull one row of logits; it stops at their shares  */
/* ------------------------------------------------------------------ */

const LAST = 3000;
const CTX05 = ["은", "는", "공깃밥"] as const;
const CURVES: Record<string, Curve> = Object.fromEntries(CTX05.map((c) => [c, trainCurve(c, LAST)]));
const stepAt = (x: number) => Math.round(Math.pow(LAST + 1, clamp(x, 0, 1)) - 1);
const xOf = (step: number) => Math.log(step + 1) / Math.log(LAST + 1);
const ROW_ORDER = ["무료", "포함", "별도", "리필"];
const C05 = ["#2a6fd6", COL.win, "#7c3aed", "#0891b2"];

function rowsOf(c: Curve) {
  const uniq = [...new Set(c.answers)].map((a) => VOCAB.indexOf(a));
  const rank = (k: number) => (ROW_ORDER.includes(VOCAB[k]) ? ROW_ORDER.indexOf(VOCAB[k]) : 9);
  uniq.sort((a, b) => c.share[b] - c.share[a] || rank(a) - rank(b) || a - b);
  return uniq;
}

export function LearnFig() {
  const T = llmFig.learn;
  const [ci, setCi] = useState(0);
  const [playing, setPlaying] = useState(false);
  const pos = useRef(0);
  const clock = useRef(-1);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, c = CURVES[CTX05[ci]], rows = rowsOf(c);
    if (playing) {
      if (clock.current < 0) clock.current = t;
      const dt = t - clock.current; clock.current = t;
      pos.current = Math.min(1, pos.current + dt / 6);
      if (pos.current >= 1) { setPlaying(false); clock.current = -1; }
    }
    const step = stepAt(f.reduce && playing ? 1 : pos.current), p = c.probs[step], loss = c.loss[step];
    const colorOf = (k: number, r: number) => TOKC05(VOCAB[k], r);

    // the problems: every place in the eleven menu notes where this token is followed by something
    const PX = 16, PW = wide ? w * 0.25 : w - 32;
    tag(ctx, `${T.problems} ${c.answers.length}${T.unit}`, PX, 18, INK, 12.5, "left", 800);
    const cardW = wide ? PW : (PW - 8) / 2, cardH = wide ? 30 : 26;
    c.answers.forEach((a, i) => {
      const col = wide ? 0 : i % 2, row = wide ? i : Math.floor(i / 2);
      const x = PX + col * (cardW + 4), y = 44 + row * (cardH + 6), r = rows.indexOf(VOCAB.indexOf(a));
      const fs = wide ? 12.5 : 11;
      chip(ctx, x + 26, y, 44, cardH - 6, `${c.prev}`, { size: fs, stroke: rgba(COL.b, 0.7), color: COL.b });
      text(ctx, "→", x + 56, y, MUTED, 12, "center", 700);
      const aw = Math.min(cardW - 68, textWidth(ctx, a, fs, 700) + 16);
      chip(ctx, x + 66 + aw / 2, y, aw, cardH - 6, a, { size: fs, stroke: colorOf(VOCAB.indexOf(a), r), color: colorOf(VOCAB.indexOf(a), r), lw: 1.8 });
    });
    const probRows = wide ? 0 : Math.ceil(c.answers.length / 2);

    // the bars: the model's probability, the share of problems it answers (tick), and the net pull (arrow)
    const BX = wide ? w * 0.3 : 16, BW = wide ? w * 0.34 : w - 32, BY = wide ? 44 : 44 + probRows * (cardH + 6) + 34, rh = wide ? 44 : 38;
    tag(ctx, T.probs, BX, BY - 26, INK, 12.5, "left", 800);
    const lw = wide ? 80 : 72, tw = BW - lw - 50;
    const restP = 1 - rows.reduce((a, k) => a + p[k], 0);
    const all = [...rows.map((k, r) => ({ name: VOCAB[k], p: p[k], s: c.share[k], col: colorOf(k, r) })), { name: `${T.rest} ${VOCAB.length - rows.length}${T.unit}`, p: restP, s: 0, col: TAIL }];
    all.forEach((e, i) => {
      const y = BY + i * rh;
      text(ctx, e.name, BX, y + 6, i === all.length - 1 ? TAIL : INK, wide ? 13 : 12, "left", 700);
      hbar(ctx, BX + lw, y, tw, 13, e.p, rgba(e.col, 0.8));
      seg(ctx, BX + lw + e.s * tw, y - 5, BX + lw + e.s * tw, y + 18, COL.win, 2.4);
      text(ctx, pctS(e.p), BX + BW, y + 6, e.col, 12.5, "right", 800);
      const pull = e.s - e.p;
      if (Math.abs(pull) * tw > 4) {
        const ax = BX + lw + e.p * tw, bx = ax + pull * tw, ay = y + 23, dir = Math.sign(pull);
        seg(ctx, ax, ay, bx - dir * 5, ay, pull > 0 ? COL.win : TAIL, 2);
        ctx.save(); ctx.fillStyle = pull > 0 ? COL.win : TAIL; ctx.beginPath(); ctx.moveTo(bx, ay); ctx.lineTo(bx - dir * 7, ay - 4); ctx.lineTo(bx - dir * 7, ay + 4); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    });
    tag(ctx, T.tick, BX, BY + all.length * rh + 2, MUTED, 11.5, "left", 600);

    // the loss over training, on a log step axis; drag along it to scrub
    const G = wide ? { x: w * 0.69, y: 40, w: w * 0.31 - 20, h: h - 96 } : { x: 34, y: BY + all.length * rh + 52, w: w - 52, h: h - (BY + all.length * rh + 52) - 46 };
    const X = (s: number) => G.x + xOf(s) * G.w, Y = (v: number) => G.y + G.h - (v / 3.5) * G.h;
    tag(ctx, `${T.loss} ${fmt(loss)}  ·  step ${step}`, G.x - (wide ? 0 : 18), G.y - 22, COL.neg, 13, "left", 800);
    seg(ctx, G.x, G.y + G.h, G.x + G.w, G.y + G.h, "rgba(15,23,42,0.25)", 1);
    seg(ctx, G.x, G.y, G.x, G.y + G.h, "rgba(15,23,42,0.25)", 1);
    [0, 1, 10, 100, 1000].forEach((s) => text(ctx, String(s), X(s), G.y + G.h + 12, MUTED, 11, "center", 600));
    [0, 1, 2, 3].forEach((v) => text(ctx, String(v), G.x - 6, Y(v), MUTED, 11, "right", 600));
    seg(ctx, G.x, Y(c.floor), G.x + G.w, Y(c.floor), rgba(COL.neg, 0.55), 1.4, [5, 4]);
    tag(ctx, `${T.floor} ${fmt(c.floor)}`, G.x + G.w, Y(c.floor) - 11, COL.neg, 11.5, "right", 700);
    ctx.save(); ctx.strokeStyle = rgba(COL.neg, 0.3); ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const s = stepAt(i / 120); if (i) ctx.lineTo(X(s), Y(c.loss[s])); else ctx.moveTo(X(s), Y(c.loss[s])); }
    ctx.stroke();
    ctx.strokeStyle = COL.neg; ctx.lineWidth = 2.6; ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const x = (i / 120) * pos.current, s = stepAt(x); if (i) ctx.lineTo(X(s), Y(c.loss[s])); else ctx.moveTo(X(s), Y(c.loss[s])); }
    ctx.stroke(); ctx.restore();
    text(ctx, T.stepAxis, G.x + G.w / 2, G.y + G.h + 28, MUTED, 11, "center", 600);
    const hx = X(step), hy = Y(loss);
    grip(ctx, hx, hy, COL.q, t, f.fresh && !f.reduce && !playing);
    if (f.fresh && !playing) tag(ctx, T.hint, hx + 18, hy - 18, COL.q, 12, "left", 700);
    f.add({ id: "scrub", x: G.x + G.w / 2, y: G.y + G.h / 2, w: G.w + 24, hh: G.h + 24, move: (px) => { pos.current = clamp((px - G.x) / G.w, 0, 1); if (playing) setPlaying(false); } });
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={660}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.context}>
        <span>{T.context}</span>
        {CTX05.map((c, i) => <button key={c} type="button" className={ci === i ? "on" : ""} onClick={() => { setCi(i); pos.current = 0; setPlaying(false); }}>{`… ${c} ▢`}</button>)}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { if (pos.current >= 1) pos.current = 0; clock.current = -1; setPlaying((v) => !v); }}>{playing ? T.pause : T.play}</button>
        <button type="button" onClick={() => { pos.current = 0; setPlaying(false); }}>{T.reset}</button>
      </div>
    </Figure>
  );
}

/** Colour of an answer row: the four "은" candidates keep their colours, other contexts use the same palette by rank. */
function TOKC05(tok: string, rank: number) {
  return ROW_ORDER.includes(tok) ? tokColor(tok) : C05[rank % C05.length];
}

/* ------------------------------------------------------------------ */
/* 06 · Sampling the same blank 200 times                               */
/* ------------------------------------------------------------------ */

const P100 = CURVES["은"].probs[100];
const TOP4 = ROW_ORDER.map((tk) => VOCAB.indexOf(tk));
const isTail = (i: number) => !TOP4.includes(i);
const cellColor = (i: number) => (isTail(i) ? TAIL : tokColor(VOCAB[i]));
const tailOf = (q: number[]) => q.reduce((a, v, i) => a + (isTail(i) ? v : 0), 0);
/** One tail token, to show how small each share is (all tail tokens get the same share). */
const TAIL0 = VOCAB.findIndex((_, i) => isTail(i));

export function TailFig() {
  const T = llmFig.tail;
  const [greedy, setGreedy] = useState(false);
  const [seed, setSeed] = useState(11);
  const stamp = useStamp();
  const cells = useMemo(() => uniforms(200, seed).map((u) => (greedy ? TOP4[0] : drawIndex(P100, u))), [seed, greedy]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, el = f.reduce ? 9 : stamp(`${seed}-${greedy}`, t);
    // the distribution being sampled
    const BX = 16, BW = wide ? w * 0.3 : w - 32;
    tag(ctx, T.dist, BX, 18, INK, 12.5, "left", 800);
    const rows = [...TOP4.map((i) => ({ name: VOCAB[i], p: P100[i], c: tokColor(VOCAB[i]) })), { name: T.rest, p: tailOf(P100), c: TAIL }];
    rows.forEach((r, i) => {
      const y = 46 + i * (wide ? 34 : 28);
      text(ctx, r.name, BX, y + 6, i === 4 ? TAIL : INK, wide ? 13 : 12, "left", 700);
      hbar(ctx, BX + (wide ? 92 : 84), y, BW - (wide ? 92 : 84) - 46, 13, r.p, rgba(r.c, 0.85));
      text(ctx, pctS(r.p), BX + BW, y + 6, r.c, 12.5, "right", 800);
    });
    if (wide) tag(ctx, `${T.each} ${(P100[TAIL0] * 100).toFixed(2)}%`, BX, 46 + 5 * 34 + 4, MUTED, 11.5, "left", 600);
    // 200 draws, filled in order
    const GX = wide ? w * 0.36 : 16, GY = wide ? 46 : 46 + 5 * 28 + 34, GW = wide ? w - GX - 16 : w - 32;
    const cs = Math.min(wide ? 26 : 16, GW / 20), gap = wide ? 3 : 2;
    tag(ctx, T.grid, GX, GY - 28, INK, 12.5, "left", 800);
    const shown = Math.floor(200 * span(el, 0, 0.9)) + (f.reduce ? 200 : 0);
    let tails = 0;
    cells.forEach((ci, i) => {
      const x = GX + (i % 20) * cs, y = GY + Math.floor(i / 20) * cs - 10;
      const tl = isTail(ci);
      if (i < shown && tl) tails++;
      ctx.save(); ctx.fillStyle = i < shown ? rgba(cellColor(ci), tl ? 0.95 : 0.4) : "rgba(15,23,42,0.05)"; ctx.fillRect(x, y, cs - gap, cs - gap); ctx.restore();
      if (wide && i < shown && tl) text(ctx, "!", x + (cs - gap) / 2, y + (cs - gap) / 2, "#ffffff", 12, "center", 800);
    });
    const ry = GY + 10 * cs + (wide ? 8 : 10);
    tag(ctx, greedy ? T.allSame : `${T.tails} ${tails}${T.cellUnit}`, GX, ry, greedy ? tokColor(VOCAB[TOP4[0]]) : TAIL, wide ? 14 : 13, "left", 800);
    if (!greedy) tag(ctx, `${T.never} ${(Math.pow(1 - tailOf(P100), 200) * 100).toFixed(2)}%`, wide ? GX + GW : GX, wide ? ry : ry + 24, MUTED, 12, wide ? "right" : "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={450}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.how}>
        <span>{T.how}</span>
        <button type="button" className={!greedy ? "on" : ""} onClick={() => setGreedy(false)}>{T.asIs}</button>
        <button type="button" className={greedy ? "on" : ""} onClick={() => setGreedy(true)}>{T.greedy}</button>
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => setSeed((s) => s + 1)}>{T.again}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06b · Temperature divides the logits, top-k cuts the tail            */
/* ------------------------------------------------------------------ */

const Z100 = P100.map((v) => Math.log(v));
const ZMAX = Math.max(...Z100);
const STRIP = uniforms(100, 7);
const KS = [1, 2, 4, VOCAB.length];

export function KnobsFig() {
  const T = llmFig.knobs;
  const [temp, setTemp] = useState(1);
  const [k, setK] = useState(VOCAB.length);
  const { ref, props } = useFig((ctx, w) => {
    const wide = w >= 620, q = temper(P100, temp, k);
    const kept = new Set(q.map((v, i) => (v > 0 ? i : -1)).filter((i) => i >= 0));
    // the logit line: every logit divided by T, measured from the largest
    const AX = wide ? 112 : 24, AW = w - AX - (wide ? 40 : 24), AY = wide ? 66 : 70, lo = -8;
    const X = (z: number) => AX + ((clamp(z, lo, 0) - lo) / -lo) * AW;
    tag(ctx, T.logit, wide ? AX - 14 : 16, wide ? AY : 18, INK, 12.5, wide ? "right" : "left", 800);
    seg(ctx, AX, AY, AX + AW, AY, "rgba(15,23,42,0.3)", 1.2);
    [-8, -6, -4, -2, 0].forEach((v) => { seg(ctx, X(v), AY - 4, X(v), AY + 4, "rgba(15,23,42,0.3)", 1); text(ctx, fmt(v, 0), X(v), AY + 16, MUTED, 11, "center", 600); });
    const groups = [{ idx: [TOP4[0]], name: VOCAB[TOP4[0]] }, { idx: TOP4.slice(1), name: T.three }, { idx: VOCAB.map((_, i) => i).filter(isTail), name: T.tailN }];
    groups.forEach((gp, gi) => {
      const z = (Z100[gp.idx[0]] - ZMAX) / temp, x = X(z), off = z < lo, on = gp.idx.some((i) => kept.has(i));
      gp.idx.forEach((i, j) => { if (gi === 1) disc(ctx, x, AY - 10 - j * 9, 5, on ? tokColor(VOCAB[i]) : "#ffffff", on ? null : MUTED, 1.4); });
      if (gi !== 1) disc(ctx, x, AY - 10, gi === 2 ? 6.5 : 5.5, on ? (gi === 2 ? TAIL : tokColor(VOCAB[gp.idx[0]])) : "#ffffff", on ? null : MUTED, 1.4);
      const ly = gi === 1 ? AY - 46 : AY - 28, edge = x > AX + AW * 0.8, tailRight = gi === 2 && x > AX + AW * 0.45;
      const lx = edge ? x + 10 : tailRight ? x + 6 : x, al: CanvasTextAlign = edge || tailRight ? "right" : gi === 2 ? "left" : "center";
      tag(ctx, `${off ? "◀ " : ""}${gp.name}`, lx, ly, on ? (gi === 2 ? TAIL : INK) : MUTED, 11.5, al, 700);
    });
    // the bars after both knobs, with the model's own probabilities as fixed grey ticks
    const BX = 16, BW = wide ? w * 0.56 : w - 32, BY = wide ? 118 : 122, rh = wide ? 34 : 30, lw = wide ? 96 : 84;
    tag(ctx, T.after, BX, BY - 6, INK, 12.5, "left", 800);
    const rows = [...TOP4.map((i) => ({ name: VOCAB[i], p: q[i], p0: P100[i], c: tokColor(VOCAB[i]) })), { name: T.tailN, p: tailOf(q), p0: tailOf(P100), c: TAIL }];
    const tw = BW - lw - 52;
    rows.forEach((r, i) => {
      const y = BY + 16 + i * rh;
      text(ctx, r.name, BX, y + 6, i === 4 ? TAIL : INK, wide ? 13 : 12, "left", 700);
      hbar(ctx, BX + lw, y, tw, 13, r.p, rgba(r.c, 0.85));
      seg(ctx, BX + lw + r.p0 * tw, y - 4, BX + lw + r.p0 * tw, y + 17, rgba(INK, 0.55), 2);
      text(ctx, pctS(r.p), BX + BW, y + 6, r.p > 0.0005 ? r.c : MUTED, 12.5, "right", 800);
    });
    tag(ctx, T.tick, BX, BY + 16 + 5 * rh + 2, MUTED, 11.5, "left", 600);
    // a hundred draws with fixed random numbers: the same u lands somewhere else when the knobs move
    const SX = wide ? w * 0.62 : 16, SW = wide ? w - SX - 16 : w - 32, SY = wide ? BY + 16 : BY + 16 + 5 * rh + 40;
    const per = wide ? 10 : 20, cs = Math.min(wide ? 31 : 17, SW / per), ch = wide ? 15 : 15;
    tag(ctx, T.strip, SX, SY - 10, INK, 12.5, "left", 800);
    let tails = 0;
    STRIP.forEach((u, i) => {
      const ci = drawIndex(q, u), x = SX + (i % per) * cs, y = SY + 6 + Math.floor(i / per) * ch;
      if (isTail(ci)) tails++;
      ctx.save(); ctx.fillStyle = rgba(cellColor(ci), isTail(ci) ? 0.95 : 0.4); ctx.fillRect(x, y, cs - 2, ch - 2); ctx.restore();
    });
    tag(ctx, `${T.tails} ${tails} / 100`, SX, SY + 6 + (100 / per) * ch + 14, TAIL, 13, "left", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={450}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.temp} <b>{fmt(temp, 2)}</b></span>
        <input type="range" min={0.25} max={2.5} step={0.05} value={temp} onChange={(e) => setTemp(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.topk}>
        <span>{T.topk}</span>
        {KS.map((v) => <button key={v} type="button" className={k === v ? "on" : ""} onClick={() => setK(v)}>{v === VOCAB.length ? T.off : v}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · The autoregressive loop, one tap per token                      */
/* ------------------------------------------------------------------ */

const GIVEN = ["국밥", "에"];
const MAXLEN = 12;

export function LoopFig() {
  const T = llmFig.loop;
  const [k, setK] = useState(1);
  const [written, setWritten] = useState<string[]>([]);
  const r = useRef(rng(5));
  const stamp = useStamp();
  const seq = [...GIVEN, ...written];
  const ended = seq[seq.length - 1] === "." || seq.length >= MAXLEN;
  const cands = ended ? [] : nextDist(modelK(k), seq);
  const add = (tok: string) => setWritten((wr) => [...wr, tok]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, el = f.reduce ? 9 : stamp(`${k}-${written.length}`, t);
    // the sequence so far: given tokens, tokens the model wrote, and the slot it fills next
    tag(ctx, T.line, 16, 16, MUTED, 12, "left", 700);
    const size = wide ? 15 : 12.5, ch = wide ? 34 : 30;
    const slots = flow(ctx, [...seq, ...(ended ? [] : ["▢"])], 16, 48, w - 32, size, wide ? 8 : 5, ch + 10, 30);
    seq.forEach((s, i) => {
      const mine = i >= GIVEN.length, reading = !ended && i >= seq.length - k, fresh = mine && i === seq.length - 1 ? 1 - span(el, 0, 0.8) : 0;
      chip(ctx, slots[i].x, slots[i].y - 8 * fresh, slots[i].w, ch, s, {
        size, fill: reading ? rgba(COL.b, 0.1) : mine ? rgba(COL.q, 0.08 + 0.3 * fresh) : "#ffffff", stroke: mine ? COL.q : "rgba(15,23,42,0.35)", color: INK, lw: mine ? 1.8 : 1.4,
      });
      if (reading) seg(ctx, slots[i].x - slots[i].w / 2 + 4, slots[i].y + ch / 2 + 4, slots[i].x + slots[i].w / 2 - 4, slots[i].y + ch / 2 + 4, COL.b, 3, undefined, "round");
    });
    if (!ended) { const b = slots[seq.length]; chip(ctx, b.x, b.y, b.w, ch, "▢", { size, stroke: COL.q, color: COL.q, dash: [5, 4], lw: 1.8 }); }
    const lastY = slots[slots.length - 1].y;

    // the loop: put in, get probabilities, pick, append; a dot runs round once per token
    const runs = written.length + (ended ? 0 : 1), lap = span(el, 0, 1.1);
    const names = T.stages;
    if (wide) {
      const cx = w * 0.17, cy = lastY + 150, R = 80;
      ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.15)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      names.forEach((nm, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
        const active = written.length > 0 && !f.reduce ? Math.abs(((lap * 4 + 2) % 4) - i) < 0.5 : i === 2;
        chip(ctx, x, y, textWidth(ctx, nm, 12.5, 700) + 22, 28, nm, { size: 12.5, fill: active ? rgba(COL.q, 0.18) : "#ffffff", stroke: active ? COL.q : "rgba(15,23,42,0.25)", color: active ? COL.q : INK });
      });
      if (written.length > 0 && lap < 1) { const a = -Math.PI / 2 + Math.PI + lap * Math.PI * 2; disc(ctx, cx + R * Math.cos(a), cy + R * Math.sin(a), 6, COL.q); }
      text(ctx, `${T.runs} ${runs}${T.times}`, cx, cy - 8, INK, 13, "center", 800);
      text(ctx, `${T.inputLen} ${seq.length}${T.tokUnit}`, cx, cy + 12, MUTED, 12, "center", 600);
    } else {
      const y = lastY + 42;
      let x = 16;
      names.forEach((nm, i) => {
        const wd = textWidth(ctx, nm, 11.5, 700) + 16, active = written.length > 0 && !f.reduce ? Math.abs(((lap * 4 + 2) % 4) - i) < 0.5 : i === 2;
        chip(ctx, x + wd / 2, y, wd, 24, nm, { size: 11.5, fill: active ? rgba(COL.q, 0.18) : "#ffffff", stroke: active ? COL.q : "rgba(15,23,42,0.25)", color: active ? COL.q : INK });
        x += wd + 4;
        if (i < 3) { text(ctx, "→", x + 3, y, MUTED, 11, "center", 700); x += 12; }
      });
      text(ctx, "↺", x + 6, y, MUTED, 14, "center", 700);
      tag(ctx, `${T.runs} ${runs}${T.times}  ·  ${T.inputLen} ${seq.length}${T.tokUnit}`, 16, y + 28, MUTED, 12, "left", 700);
    }

    // the candidates: tap one to play the part of sampling
    const CX = wide ? w * 0.38 : 16, CW = wide ? w - CX - 16 : w - 32, CY = wide ? lastY + 50 : lastY + 110, rh = wide ? 25 : 26;
    if (ended) {
      const seen = inCorpus(seq);
      tag(ctx, seq[seq.length - 1] === "." ? T.end : T.full, CX, CY, INK, 14, "left", 800);
      const done = seq[seq.length - 1] === ".";
      tag(ctx, done ? (seen ? T.seen : T.novel) : T.fullNote, CX, CY + 26, seen ? COL.win : COL.neg, 13, "left", 700);
      if (done && !seen) tag(ctx, T.novel2, CX, CY + 48, MUTED, 12.5, "left", 600);
      tag(ctx, joinKo(seq), CX, CY + (done && !seen ? 80 : 58), INK, 15, "left", 800);
    } else {
      tag(ctx, `${T.cands} (${cands.length}${T.unit})`, CX, CY, INK, 12.5, "left", 800);
      const lw = wide ? 84 : 76, tw = CW - lw - 52;
      cands.forEach((e, i) => {
        const y = CY + 22 + i * rh;
        ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.025)"; ctx.fillRect(CX - 6, y - rh / 2 + 1, CW + 12, rh - 2); ctx.restore();
        text(ctx, e.token, CX, y, INK, 13, "left", 700);
        hbar(ctx, CX + lw, y - 6, tw, 12, e.p, rgba(COL.q, 0.75));
        text(ctx, `${Math.round(e.p * 100)}%`, CX + CW, y, COL.q, 12.5, "right", 800);
        f.add({ id: `c${i}`, x: CX + CW / 2, y, w: CW + 12, hh: rh - 2, tap: () => add(e.token) });
      });
      if (f.fresh && cands.length) {
        const y = CY + 22;
        grip(ctx, CX + lw + cands[0].p * tw, y, COL.q, t, !f.reduce);
        tag(ctx, T.hint, CX + lw + cands[0].p * tw + 22, y, COL.q, 12, "left", 700);
      }
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={440} hm={640}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.reads}>
        <span>{T.reads}</span>
        {[1, 2].map((v) => <button key={v} type="button" className={k === v ? "on" : ""} onClick={() => { setK(v); setWritten([]); }}>{v}</button>)}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" disabled={ended} onClick={() => { if (cands.length) add(pick(cands, r.current())); }}>{T.auto}</button>
        <button type="button" onClick={() => setWritten([])}>{T.reset}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · Many sentences: how many of them were among the eleven notes     */
/* ------------------------------------------------------------------ */

type Sent = { toks: string[]; probs: number[]; seen: boolean };
function writeOne(k: number, r: () => number): Sent {
  const toks: string[] = [], probs: number[] = [];
  for (let i = 0; i < MAXLEN; i++) {
    const d = nextDist(modelK(k), toks);
    if (!d.length) break;
    const tk = pick(d, r());
    toks.push(tk); probs.push(d.find((e) => e.token === tk)!.p);
    if (tk === ".") break;
  }
  return { toks, probs, seen: inCorpus(toks) };
}
const SHARE = { 1: corpusShare(1), 2: corpusShare(2) } as Record<number, number>;

export function ManyFig() {
  const T = llmFig.many;
  const [k, setK] = useState(1);
  const [sents, setSents] = useState<Sent[]>(() => { const r0 = rng(3); return Array.from({ length: 6 }, () => writeOne(1, r0)); });
  const [cur, setCur] = useState<Sent | null>(null);
  const r = useRef(rng(23));
  const pushed = useRef<Sent | null>(null);
  const stamp = useStamp();
  const writeMany = (n: number) => setSents((s) => [...s, ...Array.from({ length: n }, () => writeOne(k, r.current))]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    // the sentence being written, one token every 0.16 s
    const show = cur ?? sents[sents.length - 1] ?? null;
    tag(ctx, cur ? T.writing : show ? T.last : T.idle, 16, 16, MUTED, 12, "left", 700);
    if (show) {
      const el = !cur || f.reduce ? 99 : stamp(show.toks.join(" ") + sents.length, t), n = Math.min(show.toks.length, Math.floor(el / 0.16) + 1);
      const slots = flow(ctx, show.toks, 16, 48, w - 32, wide ? 15 : 12.5, wide ? 8 : 5, 52, 30);
      show.toks.slice(0, n).forEach((s, i) => {
        chip(ctx, slots[i].x, slots[i].y, slots[i].w, wide ? 32 : 28, s, { size: wide ? 15 : 12.5, stroke: cur ? COL.q : show.seen ? COL.win : COL.neg, lw: 1.6 });
        text(ctx, `${Math.round(show.probs[i] * 100)}%`, slots[i].x, slots[i].y + 24, MUTED, 11, "center", 700);
      });
    }
    if (cur) {
      const el = f.reduce ? 99 : stamp(cur.toks.join(" ") + sents.length, t), n = Math.min(cur.toks.length, Math.floor(el / 0.16) + 1);
      if (n >= cur.toks.length && el > cur.toks.length * 0.16 + 0.3 && pushed.current !== cur) {
        pushed.current = cur;
        setSents((s) => [...s, cur]);
        setCur(null);
      }
    }
    const top = wide ? 112 : 160;
    // the history: newest first, dot green when the sentence is one of the eleven
    const LX = 16, LW = wide ? w * 0.5 : w - 32;
    tag(ctx, `${T.history} (${sents.length})`, LX, top - 12, INK, 12.5, "left", 800);
    const recent = sents.slice(-8).reverse();
    recent.forEach((s, i) => {
      const y = top + 14 + i * (wide ? 26 : 24);
      disc(ctx, LX + 6, y, 5, s.seen ? COL.win : COL.neg);
      text(ctx, joinKo(s.toks), LX + 20, y, i === 0 ? INK : rgba(INK, 0.7), wide ? 13.5 : 12.5, "left", i === 0 ? 800 : 600);
      if (wide) text(ctx, s.seen ? T.seenS : T.newS, LX + LW, y, s.seen ? COL.win : COL.neg, 11.5, "right", 700);
    });
    if (!sents.length) tag(ctx, T.empty, LX, top + 14, MUTED, 12.5, "left", 600);

    // the tally against the exact share
    const RX = wide ? w * 0.56 : 16, RW = wide ? w - RX - 16 : w - 32, RY = wide ? top : top + 8 * 24 + 40;
    const seen = sents.filter((s) => s.seen).length, N = sents.length, sh = SHARE[k];
    tag(ctx, T.tally, RX, RY - 12, INK, 12.5, "left", 800);
    const by = RY + 12, bh = 26;
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(RX, by, RW, bh); ctx.restore();
    if (N) {
      ctx.save(); ctx.fillStyle = rgba(COL.win, 0.8); ctx.fillRect(RX, by, RW * (seen / N), bh); ctx.fillStyle = rgba(COL.neg, 0.75); ctx.fillRect(RX + RW * (seen / N), by, RW * (1 - seen / N), bh); ctx.restore();
    }
    seg(ctx, RX + RW * sh, by - 8, RX + RW * sh, by + bh + 8, INK, 2);
    tag(ctx, `${T.exact} ${Math.round(sh * 100)}%`, clamp(RX + RW * sh, RX + 4, RX + RW - 4), by + bh + 20, INK, 12, sh > 0.5 ? "right" : "left", 700);
    tag(ctx, N ? `${T.seenS} ${seen}  ·  ${T.newS} ${N - seen}` : "", RX, by + bh + 46, MUTED, 12.5, "left", 700);
    // the new sentences that came up most often
    const counts = new Map<string, number>();
    sents.filter((s) => !s.seen).forEach((s) => { const key = joinKo(s.toks); counts.set(key, (counts.get(key) ?? 0) + 1); });
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3);
    if (best.length) {
      tag(ctx, T.topNew, RX, by + bh + 80, INK, 12.5, "left", 800);
      best.forEach(([s, c], i) => { text(ctx, s, RX, by + bh + 104 + i * 22, COL.neg, 12.5, "left", 700); text(ctx, `×${c}`, RX + RW, by + bh + 104 + i * 22, MUTED, 12, "right", 700); });
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={650}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.reads}>
        <span>{T.reads}</span>
        {[1, 2].map((v) => <button key={v} type="button" className={k === v ? "on" : ""} onClick={() => { setK(v); setSents([]); setCur(null); }}>{v}</button>)}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" disabled={cur !== null} onClick={() => setCur(writeOne(k, r.current))}>{T.one}</button>
        <button type="button" onClick={() => writeMany(100)}>{T.hundred}</button>
        <button type="button" onClick={() => { setSents([]); setCur(null); }}>{T.clear}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 09 · Loss against model size, on a linear or a log axis               */
/* ------------------------------------------------------------------ */

const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
const sci = (n: number) => { const e = Math.floor(Math.log10(n)), m = n / 10 ** e; return `${fmt(m, 1)}×10${String(e).split("").map((c) => SUP[c]).join("")}`; };
const LOG_LO = 3, LOG_HI = 12, L_LO = 1.3, L_HI = 7.2;

export function ScaleFig() {
  const T = llmFig.scale;
  const [log, setLog] = useState(true);
  const m = useRef(1);
  const n = useRef(Math.log10(1.5e9));
  const last = useRef(0);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, dt = clamp(t - last.current, 0, 0.1);
    last.current = t;
    m.current = f.reduce ? (log ? 1 : 0) : clamp(m.current + (log ? 1 : -1) * dt * 2.2, 0, 1);
    const g = ease(m.current);
    const A = wide ? { x: 70, y: 56, w: w * 0.68 - 70, h: h - 140 } : { x: 44, y: 96, w: w - 64, h: h - 200 };
    const xOfN = (N: number) => A.x + lerp(N / 10 ** LOG_HI, (Math.log10(N) - LOG_LO) / (LOG_HI - LOG_LO), g) * A.w;
    const yOfL = (L: number) => A.y + A.h - lerp((L - L_LO) / (L_HI - L_LO), (Math.log(L) - Math.log(L_LO)) / (Math.log(L_HI) - Math.log(L_LO)), g) * A.h;
    seg(ctx, A.x, A.y + A.h, A.x + A.w, A.y + A.h, "rgba(15,23,42,0.3)", 1.2);
    seg(ctx, A.x, A.y, A.x, A.y + A.h, "rgba(15,23,42,0.3)", 1.2);
    tag(ctx, T.yAxis, A.x - (wide ? 0 : 30), A.y - 22, MUTED, 12, "left", 700);
    [2, 3, 4, 5, 6, 7].forEach((v) => { const y = yOfL(v); seg(ctx, A.x - 4, y, A.x, y, "rgba(15,23,42,0.3)", 1); text(ctx, String(v), A.x - 8, y, MUTED, 11, "right", 600); });
    // x ticks: powers of ten in the log view, even steps in the linear view
    ctx.save(); ctx.globalAlpha = g;
    [3, 6, 9, 12].forEach((e) => { const x = xOfN(10 ** e); seg(ctx, x, A.y + A.h, x, A.y + A.h + 4, "rgba(15,23,42,0.3)", 1); text(ctx, `10${String(e).split("").map((c) => SUP[c]).join("")}`, x, A.y + A.h + 14, MUTED, 11.5, "center", 600); });
    ctx.globalAlpha = 1 - g;
    (wide ? [0.25, 0.5, 0.75, 1] : [0.5, 1]).forEach((v) => { const x = A.x + v * A.w; seg(ctx, x, A.y + A.h, x, A.y + A.h + 4, "rgba(15,23,42,0.3)", 1); text(ctx, sci(v * 1e12), x, A.y + A.h + 14, MUTED, 11.5, v === 1 ? "right" : "center", 600); });
    ctx.restore();
    text(ctx, T.xAxis, A.x + A.w, A.y + A.h + 32, MUTED, 11.5, "right", 600);
    // the fitted law: solid where it was measured, dashed where it is extended
    const curve = (lo: number, hi: number, dash?: number[]) => {
      ctx.save(); ctx.strokeStyle = COL.b; ctx.lineWidth = 2.6; if (dash) ctx.setLineDash(dash); ctx.beginPath();
      for (let i = 0; i <= 200; i++) { const N = 10 ** (lo + ((hi - lo) * i) / 200), x = xOfN(N), y = yOfL(kaplanLoss(N)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke(); ctx.restore();
    };
    curve(LOG_LO, Math.log10(KAPLAN.fitHi));
    curve(Math.log10(KAPLAN.fitHi), LOG_HI, [6, 5]);
    // known models on the size axis
    // labels go up in rows, each into the lowest row where it does not touch a label already placed
    const rows: [number, number][][] = [];
    SIZE_MARKS.map((s) => ({ ...s, x: xOfN(s.params) })).sort((a, b) => a.x - b.x).forEach((s) => {
      const crowd = g < 0.5 && s.name !== "GPT-3";
      seg(ctx, s.x, A.y + A.h - 6, s.x, A.y + A.h + 2, rgba(COL.q, 0.9), 2);
      if (crowd) return;
      const lw = textWidth(ctx, s.name, 11.5, 700), lo = clamp(s.x - lw / 2, A.x + 2, A.x + A.w - lw), hi = lo + lw;
      let r = g < 0.5 ? 3 : 0;      // in the linear view the curve hugs the axis, so labels sit higher
      while (rows[r]?.some(([a, b]) => lo < b + 6 && hi > a - 6)) r++;
      (rows[r] ??= []).push([lo, hi]);
      const y = A.y + A.h - 14 - r * 15;
      if (r > 0) seg(ctx, s.x, A.y + A.h - 6, s.x, y + 6, rgba(COL.q, 0.35), 1);
      tag(ctx, s.name, lo, y, COL.q, 11.5, "left", 700);
    });
    if (g < 0.5) {
      const y = A.y + A.h - 14 - 5 * 15;
      seg(ctx, A.x + 2, A.y + A.h - 6, A.x + 2, y + 6, rgba(COL.q, 0.35), 1);
      tag(ctx, T.crowd, A.x + 8, y, COL.q, 11.5, "left", 700);
    }
    // the handle on the curve, and what ten times more parameters buys from there
    const N = 10 ** n.current, L = kaplanLoss(N), hx = xOfN(N), hy = yOfL(L);
    if (n.current + 1 <= LOG_HI) {
      const x2 = xOfN(N * 10), y2 = yOfL(kaplanLoss(N * 10));
      seg(ctx, hx, hy, x2, hy, rgba(COL.neg, 0.6), 1.4, [4, 3]);
      seg(ctx, x2, hy, x2, y2, COL.neg, 2.4);
      disc(ctx, x2, y2, 4, COL.neg);
      if (g > 0.5) tag(ctx, T.tenX, x2 + 8, (hy + y2) / 2, COL.neg, 12, "left", 800);
    }
    disc(ctx, hx, hy, 6, COL.b, "#ffffff", 2);
    grip(ctx, hx, hy, COL.q, t, f.fresh && !f.reduce);
    if (f.fresh && g > 0.5) tag(ctx, T.hint, hx + (hx > w * 0.6 ? -18 : 18), hy - 22, COL.q, 12, hx > w * 0.6 ? "right" : "left", 700);
    f.add({
      id: "n", x: hx, y: hy, r: 26, move: (px) => {
        const v = clamp((px - A.x) / A.w, 0, 1);
        n.current = g > 0.5 ? clamp(LOG_LO + v * (LOG_HI - LOG_LO), LOG_LO, LOG_HI - 0.02) : clamp(Math.log10(Math.max(v * 1e12, 1e3)), LOG_LO, LOG_HI - 0.02);
      },
    });
    // readouts
    const rx = wide ? w * 0.72 : 16, ry = wide ? 70 : 24;
    if (wide) {
      tag(ctx, T.params, rx, ry, MUTED, 12.5, "left", 700);
      tag(ctx, sci(N), rx, ry + 28, COL.b, 22, "left", 800);
      tag(ctx, T.lossIs, rx, ry + 66, MUTED, 12.5, "left", 700);
      tag(ctx, fmt(L), rx, ry + 94, COL.b, 22, "left", 800);
      tag(ctx, `${T.per10} × ${fmt(10 ** -KAPLAN.alpha, 2)}`, rx, ry + 138, COL.neg, 14, "left", 800);
      tag(ctx, T.solid, rx, ry + 172, MUTED, 11.5, "left", 600);
      tag(ctx, T.dashed, rx, ry + 192, MUTED, 11.5, "left", 600);
    } else {
      tag(ctx, `${T.params} ${sci(N)}  ·  ${T.lossIs} ${fmt(L)}`, rx, ry, COL.b, 13, "left", 800);
      tag(ctx, `${T.per10} × ${fmt(10 ** -KAPLAN.alpha, 2)}`, rx, ry + 24, COL.neg, 12.5, "left", 800);
      tag(ctx, T.solidShort, rx, h - 30, MUTED, 11.5, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={520}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.axis}>
        <span>{T.axis}</span>
        <button type="button" className={log ? "on" : ""} onClick={() => setLog(true)}>{T.log}</button>
        <button type="button" className={!log ? "on" : ""} onClick={() => setLog(false)}>{T.linear}</button>
      </div>
    </Figure>
  );
}
