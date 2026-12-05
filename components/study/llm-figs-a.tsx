"use client";

/** LLM essay figures for 01 (one blank), 02 (how far the model reads), 03 (BPE merges), 04 (shifted targets and the summed loss). */

import { useMemo, useRef, useState } from "react";
import type { Ctx } from "./kit";
import {
  COL, INK, MUTED, chip, clamp, disc, ease, fmt, grip, hbar, lerp, rgba, seg, span, tag, text, textWidth, useFig,
} from "./fig-kit";
import { Figure } from "./fig-frame";
import { llmFig } from "./llm-essay-copy";
import { BPE_MAX, BPE_WORDS, CORPUS, MODELS, VOCAB, bpe, bpeEncode, contextHits, modelK, nextDist, teacherForcing, vocabDist } from "./llm-math";

/* ------------------------------------------------------------------ */
/* shared bits                                                          */
/* ------------------------------------------------------------------ */

/** One colour per candidate after "은", kept in every figure; the answer 포함 is the green one. */
export const TOKC: Record<string, string> = { 무료: "#2a6fd6", 포함: COL.win, 별도: "#7c3aed", 리필: "#0891b2" };
export const TAIL = COL.neg;
export const tokColor = (t: string) => TOKC[t] ?? "#8b93a1";

/** Restart an animation clock whenever `key` changes. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

export type Slot = { x: number; y: number; w: number };
/** Lay token chips left to right from x0, wrapping onto a new line below when maxW runs out. Returns chip centres. */
export function flow(ctx: Ctx, toks: string[], x0: number, y0: number, maxW: number, size = 14, gap = 8, lineH = 44, minW = 32): Slot[] {
  const out: Slot[] = [];
  let x = x0, y = y0;
  toks.forEach((t) => {
    const w = Math.max(minW, textWidth(ctx, t, size, 700) + 20);
    if (x + w > x0 + maxW && x > x0) { x = x0; y += lineH; }
    out.push({ x: x + w / 2, y, w });
    x += w + gap;
  });
  return out;
}

/** Korean text from tokens: particles and the full stop attach to the word before them. */
const GLUE = new Set(["은", "는", "에", "."]);
export const joinKo = (toks: string[]) => toks.reduce((s, t, i) => (i === 0 ? t : GLUE.has(t) ? s + t : `${s} ${t}`), "");

/** Inline spans of text in different colours on one baseline. */
function spans(ctx: Ctx, parts: { s: string; c: string; wgt?: number }[], x: number, y: number, size: number) {
  let cx = x;
  parts.forEach((p) => { text(ctx, p.s, cx, y, p.c, size, "left", p.wgt ?? 600); cx += textWidth(ctx, p.s, size, p.wgt ?? 600); });
  return cx;
}

/* ------------------------------------------------------------------ */
/* 01 · One blank: 28 probabilities, a needle that samples, the answer  */
/* ------------------------------------------------------------------ */

const HISTORY = ["국밥", "에", "공깃밥", "은"];
const ANSWER = "포함";
/** Where the needle starts: inside 별도's slice [0.6, 0.8), so the top token, the drawn one and the answer are three different tokens. */
const U0 = 0.73;
const OUT01 = vocabDist(MODELS[1], HISTORY);
const RANK01 = nextDist(MODELS[1], HISTORY);

export function BlankFig() {
  const T = llmFig.blank;
  const [mode, setMode] = useState<"write" | "train">("write");
  const u = useRef(U0);
  const spin = useRef<{ from: number; to: number; t0: number; go: boolean }>({ from: U0, to: U0, t0: 0, go: false });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, train = mode === "train";
    // the needle: a roulette spin when thrown, otherwise wherever it was dragged
    const S = spin.current;
    if (S.go) { S.t0 = t; S.go = false; }
    if (S.to !== S.from) {
      const g = f.reduce ? 1 : ease((t - S.t0) / 0.9);
      u.current = (S.from + (S.to + 2 - S.from) * g) % 1;
      if (g >= 1) { S.from = S.to; u.current = S.to; }
    }
    let acc = 0;
    const cum = RANK01.map((e) => { const a = acc; acc += e.p; return [a, acc]; });
    const hit = RANK01[Math.max(0, cum.findIndex(([a, b]) => u.current >= a && u.current < b))].token;

    // the sentence so far and the blank
    const size = wide ? 16 : 13.5, ch = wide ? 36 : 32;
    tag(ctx, T.input, 16, 18, MUTED, 12, "left", 700);
    const slots = flow(ctx, [...HISTORY, "▢▢▢▢"], 16, 50, w - 32, size, wide ? 10 : 6, 44, 34);
    HISTORY.forEach((s, i) => chip(ctx, slots[i].x, slots[i].y, slots[i].w, ch, s, { size, stroke: i === 3 ? rgba(COL.b, 0.8) : undefined, lw: i === 3 ? 2 : 1.4 }));
    const bk = slots[4], fill = train ? ANSWER : hit, fc = train ? COL.win : COL.q;
    chip(ctx, bk.x, bk.y, bk.w, ch, fill, { size, fill: rgba(fc, 0.1), stroke: fc, color: fc, lw: 2, dash: [5, 4] });
    if (wide) tag(ctx, train ? T.book : T.drawn, bk.x + bk.w / 2 + 12, bk.y, fc, 12.5, "left", 700);

    // the whole vocabulary, one probability per entry
    const cols = wide ? 7 : 4, gx = 16, gy = wide ? 104 : 104, cw = (w - 32) / cols, rh = wide ? 40 : 36;
    tag(ctx, T.vocab, 16, gy - 16, INK, 12.5, "left", 800);
    VOCAB.forEach((tok, i) => {
      const x = gx + (i % cols) * cw, y = gy + Math.floor(i / cols) * rh, p = OUT01[i], on = p > 0;
      const col = on ? tokColor(tok) : MUTED;
      ctx.save(); ctx.fillStyle = on ? rgba(col, 0.1 + 0.4 * p) : "rgba(15,23,42,0.03)"; ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4); ctx.restore();
      if (on) { ctx.save(); ctx.fillStyle = rgba(col, 0.85); ctx.fillRect(x + 2, y + rh - 6, (cw - 4) * p / 0.4, 4); ctx.restore(); }
      const two = !wide && on;     // on a phone a long token and its percentage take two lines
      text(ctx, tok, x + 8, two ? y + 12 : y + rh / 2 - 1, on ? INK : rgba(MUTED, 0.8), wide ? 12.5 : 11.5, "left", on ? 700 : 600);
      text(ctx, on ? `${Math.round(p * 100)}%` : "0", x + cw - 8, two ? y + 24 : y + rh / 2 - 1, on ? col : rgba(MUTED, 0.6), wide ? 12.5 : 11, "right", on ? 800 : 600);
      const mark = train ? tok === ANSWER : tok === hit;
      if (mark) { ctx.save(); ctx.strokeStyle = train ? COL.win : COL.q; ctx.lineWidth = 2.4; ctx.strokeRect(x + 2, y + 2, cw - 4, rh - 4); ctx.restore(); }
    });
    const gb = gy + Math.ceil(VOCAB.length / cols) * rh;

    // writing: a strip cut in proportion to the probabilities, and a needle
    const sx = 16, sw = w - 32, sy = gb + (wide ? 56 : 62), sh = wide ? 30 : 28;
    if (!train) {
      tag(ctx, T.strip, sx, sy - (wide ? 38 : 44), INK, 12.5, "left", 800);
      RANK01.forEach((e, i) => {
        const x = sx + cum[i][0] * sw, ww = e.p * sw, c = tokColor(e.token);
        ctx.save(); ctx.fillStyle = rgba(c, e.token === hit ? 0.9 : 0.55); ctx.fillRect(x, sy, ww - 2, sh); ctx.restore();
        text(ctx, wide ? `${e.token} ${Math.round(e.p * 100)}%` : e.token, x + ww / 2, sy + sh / 2, "#ffffff", wide ? 13 : 11.5, "center", 700);
      });
      [0, ...cum.map((c) => c[1])].forEach((v) => text(ctx, fmt(v, 1), sx + v * sw, sy + sh + 12, MUTED, 11, v === 0 ? "left" : v === 1 ? "right" : "center", 600));
      const nx = sx + u.current * sw, gy0 = sy - 14;
      seg(ctx, nx, gy0, nx, sy + sh + 4, INK, 2.4);
      disc(ctx, nx, gy0, 5, INK);
      grip(ctx, nx, gy0, COL.q, t, f.fresh && !f.reduce);
      const ry = sy + sh + 34;
      tag(ctx, `${T.u} ${fmt(u.current, 2)}  ·  ${T.lands} ${hit}`, sx, ry, COL.q, wide ? 14 : 13, "left", 800);
      if (f.fresh) tag(ctx, T.hint, nx + (u.current > 0.5 ? -20 : 20), gy0, COL.q, 12, u.current > 0.5 ? "right" : "left", 700);
      else tag(ctx, T.same, wide ? sx + sw : sx, wide ? ry : ry + 24, MUTED, 12, wide ? "right" : "left", 600);
      f.add({ id: "strip", x: sx + sw / 2, y: sy + sh / 2 - 8, w: sw + 20, hh: sh + 44, move: (px) => { spin.current.from = spin.current.to = u.current = clamp((px - sx) / sw, 0, 0.999); } });
    } else {
      // learning: no sampling; the book's next token scores the same 28 numbers
      const p = OUT01[VOCAB.indexOf(ANSWER)], L = -Math.log(p);
      tag(ctx, T.noDice, sx, sy - 18, MUTED, 12.5, "left", 700);
      tag(ctx, `${T.answerP} ${Math.round(p * 100)}%`, sx, sy + 8, COL.win, wide ? 15 : 14, "left", 800);
      tag(ctx, `loss = −log ${fmt(p, 2)} = ${fmt(L, 2)}`, sx, sy + 36, COL.neg, wide ? 15 : 14, "left", 800);
      // the penalty curve −log p, with this answer's point on it
      const cx = wide ? w * 0.5 : sx, cwid = wide ? w * 0.5 - 16 : sw, cy = wide ? sy - 24 : sy + 58, chh = wide ? 84 : 66;
      const X = (v: number) => cx + v * cwid, Y = (v: number) => cy + chh - (Math.min(v, 4) / 4) * chh;
      seg(ctx, cx, cy + chh, cx + cwid, cy + chh, "rgba(15,23,42,0.25)", 1);
      ctx.save(); ctx.strokeStyle = rgba(COL.neg, 0.75); ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 80; i++) { const v = 0.02 + (0.98 * i) / 80; if (i) ctx.lineTo(X(v), Y(-Math.log(v))); else ctx.moveTo(X(v), Y(-Math.log(v))); }
      ctx.stroke(); ctx.restore();
      disc(ctx, X(p), Y(L), 5.5, COL.win, "#ffffff", 1.6);
      text(ctx, T.curve, cx + cwid, cy + 4, MUTED, 11.5, "right", 600);
      text(ctx, "0", X(0), cy + chh + 11, MUTED, 11, "left", 600);
      text(ctx, "1", X(1), cy + chh + 11, MUTED, 11, "right", 600);
      text(ctx, T.pAxis, X(0.5), cy + chh + 11, MUTED, 11, "center", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={410} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        <button type="button" className={mode === "write" ? "on" : ""} onClick={() => setMode("write")}>{T.write}</button>
        <button type="button" className={mode === "train" ? "on" : ""} onClick={() => setMode("train")}>{T.train}</button>
      </div>
      {mode === "write" ? (
        <div className="ad-ctl ad-seg">
          <button type="button" onClick={() => { spin.current = { from: u.current, to: Math.random() * 0.999, t0: 0, go: true }; }}>{T.throw}</button>
        </div>
      ) : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · How far back the model reads: drag the window's left edge       */
/* ------------------------------------------------------------------ */

const ROWS02 = ["무료", "포함", "별도", "리필"];

export function WindowFig() {
  const T = llmFig.window;
  const [pi, setPi] = useState(0);
  const [k, setK] = useState(1);
  const stamp = useStamp();
  const hist = T.presets[pi].toks;
  const hits = useMemo(() => contextHits(k, hist), [k, hist]);
  const dist = useMemo(() => nextDist(modelK(k), hist), [k, hist]);
  const prevP = useRef<number[]>([0.4, 0.2, 0.2, 0.2]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, el = f.reduce ? 9 : stamp(`${pi}-${k}`, t), g = ease(el / 0.5);
    const size = wide ? 16 : 13.5, ch = wide ? 38 : 32;
    const slots = flow(ctx, [...hist, "▢"], 16, 56, w - 32, size, wide ? 12 : 7, 44, 34);
    // the reading window over the last k tokens and the blank
    const first = 4 - k, L = slots[first].x - slots[first].w / 2 - 7, R = slots[4].x + slots[4].w / 2 + 7;
    ctx.save(); ctx.fillStyle = rgba(COL.b, 0.08); ctx.strokeStyle = rgba(COL.b, 0.85); ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(L, 56 - ch / 2 - 8, R - L, ch + 16, 12); ctx.fill(); ctx.stroke(); ctx.restore();
    hist.forEach((s, i) => {
      ctx.save(); ctx.globalAlpha = i >= first ? 1 : 0.32;
      chip(ctx, slots[i].x, slots[i].y, slots[i].w, ch, s, { size, stroke: i >= first ? rgba(COL.b, 0.7) : undefined });
      ctx.restore();
      f.add({ id: `t${i}`, x: slots[i].x, y: slots[i].y, w: slots[i].w, hh: ch, tap: () => setK(4 - i) });
    });
    chip(ctx, slots[4].x, slots[4].y, slots[4].w, ch, "▢", { size, stroke: COL.q, color: COL.q, dash: [5, 4], lw: 1.8 });
    tag(ctx, `${T.reads} ${k}${T.tokUnit}`, L + 2, 18, COL.b, 12.5, "left", 800);
    grip(ctx, L, 56, COL.b, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, `◀ ${T.hint}`, L - 6, 56 + ch / 2 + 18, COL.b, 12, "left", 700);
    f.add({
      id: "edge", x: L, y: 56, r: 24, move: (px) => {
        let best = 0, bd = Infinity;
        for (let i = 0; i < 4; i++) { const e = slots[i].x - slots[i].w / 2 - 7, d = Math.abs(px - e); if (d < bd) { bd = d; best = i; } }
        if (4 - best !== k) setK(4 - best);
      },
    });

    // next-token bars, always the same four rows so they change instead of reordering
    const bx = 16, bw = wide ? w * 0.44 : w - 32, by = wide ? 128 : 116, rh = wide ? 40 : 34;
    const target = ROWS02.map((tk) => dist.find((e) => e.token === tk)?.p ?? 0);
    const shown = target.map((v, i) => lerp(prevP.current[i], v, g));
    if (g >= 1) prevP.current = target;
    tag(ctx, T.probs, bx, by - 14, INK, 12.5, "left", 800);
    const lw = wide ? 76 : 66;
    ROWS02.forEach((tk, i) => {
      const y = by + 8 + i * rh, c = tokColor(tk);
      text(ctx, tk, bx, y + 8, INK, wide ? 13.5 : 12.5, "left", 700);
      hbar(ctx, bx + lw, y + 1, bw - lw - 48, 14, shown[i], rgba(c, 0.85));
      text(ctx, `${Math.round(shown[i] * 100)}%`, bx + bw, y + 8, shown[i] > 0.005 ? c : MUTED, 13, "right", 800);
    });
    if (!dist.length) {
      const my = by + 8 + 2 * rh - rh / 2;
      ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.86)"; ctx.fillRect(bx + lw - 4, my - 22, bw - lw - 40, 44); ctx.restore();
      tag(ctx, T.noRow, bx + lw + (bw - lw - 48) / 2, my - 8, COL.neg, 13, "center", 800);
      tag(ctx, T.noNumber, bx + lw + (bw - lw - 48) / 2, my + 12, COL.neg, 12, "center", 600);
    }

    // the evidence: every place in the eleven menu notes where this context occurs
    const ex = wide ? w * 0.53 : 16, ey = wide ? by : by + 8 + 4 * rh + 26;
    const ctxStr = hist.slice(4 - k).join(" ");
    tag(ctx, `${T.row} "${ctxStr}"  ·  ${T.cases} ${hits.length}${T.times}`, ex, ey - 14, hits.length ? INK : COL.neg, wide ? 12.5 : 12, "left", 800);
    const fs = wide ? 13 : 12;
    hits.slice(0, 5).forEach((hh, j) => {
      const sent = CORPUS[hh.sentence], y = ey + 14 + j * (wide ? 28 : 24);
      const parts = sent.map((s, i) => ({ s: `${s} `, c: i >= hh.at - k && i < hh.at ? COL.b : i === hh.at ? tokColor(s) : rgba(MUTED, 0.9), wgt: i >= hh.at - k && i <= hh.at ? 800 : 600 }));
      ctx.save(); ctx.globalAlpha = g; spans(ctx, parts, ex, y, fs); ctx.restore();
    });
    if (!hits.length) tag(ctx, T.none, ex, ey + 14, MUTED, 12.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={450}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.context}>
        <span>{T.context}</span>
        {T.presets.map((p, i) => <button key={p.name} type="button" className={pi === i ? "on" : ""} onClick={() => setPi(i)}>{p.name}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.reads}>
        <span>{T.reads}</span>
        {[1, 2, 3, 4].map((v) => <button key={v} type="button" className={k === v ? "on" : ""} onClick={() => setK(v)}>{v}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · BPE: merge the most frequent neighbouring pair, again and again */
/* ------------------------------------------------------------------ */

const MAX_MERGE = BPE_MAX;
const BPE_ALL = Array.from({ length: MAX_MERGE + 1 }, (_, s) => bpe(s));
const TOKENS = BPE_ALL.map((b) => b.words.reduce((a, wd) => a + wd.freq * wd.pieces.length, 0));
const VSIZE = BPE_ALL.map((b) => b.vocab.length);
/** Chart ceilings a little above the largest value of each curve. */
const TOK_TOP = Math.ceil((TOKENS[0] * 1.1) / 10) * 10, VOC_TOP = Math.ceil((VSIZE[MAX_MERGE] * 1.25) / 5) * 5;

export function BpeFig() {
  const T = llmFig.bpe;
  const [s, setS] = useState(0);
  const [ui, setUi] = useState(0);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, st = BPE_ALL[s], el = f.reduce ? 9 : stamp(String(s), t), pop = 1 - span(el, 0.1, 1.2);
    const last = s ? st.merges[s - 1] : null, merged = last ? last[0] + last[1] : "";
    const prevCount = s ? BPE_ALL[s - 1].counts[s - 1][0].count : 0;
    const L = { x: 16, w: wide ? w * 0.58 : w - 32 };
    tag(ctx, last ? `${T.merge} ${s}${T.th}: ${last[0]} + ${last[1]} → ${merged}  (${prevCount}${T.times})` : T.none, L.x, 18, last ? COL.q : MUTED, wide ? 14 : 12.5, "left", 800);
    // the four words, cut into their current pieces
    const size = wide ? 15 : 12.5, ch = wide ? 30 : 26, rh = wide ? 46 : 38, y0 = wide ? 62 : 54;
    st.words.forEach((wd, i) => {
      const y = y0 + i * rh, main = i === 2;
      text(ctx, `${BPE_WORDS[i][0]}`, L.x, y - 1, main ? INK : MUTED, wide ? 12.5 : 11, "left", 700);
      text(ctx, `×${wd.freq}`, L.x, y + 13, MUTED, 11, "left", 600);
      const slots = flow(ctx, wd.pieces, L.x + (wide ? 72 : 56), y + 4, L.w - (wide ? 72 : 56), size, 5, rh, 24);
      wd.pieces.forEach((pc, j) => {
        const isNew = pc === merged;
        chip(ctx, slots[j].x, slots[j].y, slots[j].w, ch, pc, {
          size, fill: isNew ? rgba(COL.q, 0.14 + 0.45 * pop) : "#ffffff", stroke: isNew ? COL.q : main ? "rgba(15,23,42,0.35)" : undefined, color: isNew ? COL.q : INK, lw: isNew ? 2 : 1.4,
        });
      });
    });
    // what the next merge will be: the pair counts, most frequent first
    const cy = y0 + 4 * rh + 4, cand = st.counts[st.counts.length - 1] ?? [];
    tag(ctx, cand.length ? T.next : T.done, L.x, cy, INK, 12.5, "left", 800);
    const top = cand.slice(0, 3), maxC = Math.max(1, ...top.map((c) => c.count));
    top.forEach((c, i) => {
      const y = cy + 22 + i * 22;
      text(ctx, `${c.a} + ${c.b}`, L.x, y, i === 0 ? INK : MUTED, 12.5, "left", 700);
      hbar(ctx, L.x + 110, y - 6, (L.w - 160) * (c.count / maxC), 11, 1, rgba(i === 0 ? COL.q : MUTED, i === 0 ? 0.75 : 0.35));
      text(ctx, `${c.count}${T.times}`, L.x + 110 + (L.w - 160) * (c.count / maxC) + 8, y, i === 0 ? COL.q : MUTED, 12, "left", 700);
    });
    // a word the merges never saw
    const uw = T.unseen[ui], enc = bpeEncode(uw, st.merges), uy = cy + 22 + 3 * 22 + (wide ? 22 : 18);
    tag(ctx, `${T.unseenLabel} ${uw}`, L.x, uy, INK, 12.5, "left", 800);
    const ux = wide ? L.x + 160 : L.x, uy2 = wide ? uy : uy + 32;
    const us = flow(ctx, enc, ux, uy2, L.w - (ux - L.x) - 50, size - 1, 5, 40, 24);
    enc.forEach((pc, j) => chip(ctx, us[j].x, us[j].y, us[j].w, ch - 2, pc, { size: size - 1, stroke: rgba(COL.b, 0.75), lw: 1.6 }));
    tag(ctx, `${enc.length}${T.pieces}`, L.x + L.w, uy2, COL.b, 12, "right", 700);

    // the trade: vocabulary grows by one per merge, the text gets shorter
    const C = wide ? { x: w * 0.65, y: 52, w: w * 0.35 - 30, h: h - 110 } : { x: 34, y: uy2 + 64, w: w - 70, h: h - uy2 - 106 };
    tag(ctx, T.trade, C.x - (wide ? 0 : 18), C.y - 30, INK, 12.5, "left", 800);
    const X = (i: number) => C.x + (i / MAX_MERGE) * C.w, Yt = (v: number) => C.y + C.h - (v / TOK_TOP) * C.h, Yv = (v: number) => C.y + C.h - (v / VOC_TOP) * C.h;
    seg(ctx, C.x, C.y + C.h, C.x + C.w, C.y + C.h, "rgba(15,23,42,0.25)", 1);
    ctx.save(); ctx.lineWidth = 2.2;
    ctx.strokeStyle = rgba(COL.b, 0.85); ctx.beginPath(); TOKENS.forEach((v, i) => (i ? ctx.lineTo(X(i), Yt(v)) : ctx.moveTo(X(i), Yt(v)))); ctx.stroke();
    ctx.strokeStyle = rgba(COL.q, 0.85); ctx.beginPath(); VSIZE.forEach((v, i) => (i ? ctx.lineTo(X(i), Yv(v)) : ctx.moveTo(X(i), Yv(v)))); ctx.stroke();
    ctx.restore();
    seg(ctx, X(s), C.y - 6, X(s), C.y + C.h, "rgba(15,23,42,0.35)", 1, [4, 4]);
    disc(ctx, X(s), Yt(TOKENS[s]), 5, COL.b, "#ffffff", 1.6);
    disc(ctx, X(s), Yv(VSIZE[s]), 5, COL.q, "#ffffff", 1.6);
    // the higher point is labelled above, the lower one below, so the two readouts never sit on each other
    const right = s > MAX_MERGE * 0.6, yt = Yt(TOKENS[s]), yv = Yv(VSIZE[s]), tUp = yt <= yv;
    tag(ctx, `${T.tokens} ${TOKENS[s]}`, X(s) + (right ? -10 : 10), yt + (tUp ? -14 : 16), COL.b, 12.5, right ? "right" : "left", 800);
    tag(ctx, `${T.vocab} ${VSIZE[s]}`, X(s) + (right ? -10 : 10), yv + (tUp ? 16 : -14), COL.q, 12.5, right ? "right" : "left", 800);
    text(ctx, "0", X(0), C.y + C.h + 12, MUTED, 11, "center", 600);
    text(ctx, String(MAX_MERGE), X(MAX_MERGE), C.y + C.h + 12, MUTED, 11, "center", 600);
    text(ctx, T.axis, C.x + C.w / 2, C.y + C.h + 12, MUTED, 11, "center", 600);
    grip(ctx, X(s), C.y + C.h, COL.q, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, X(s) + 16, C.y + C.h - 18, COL.q, 12, "left", 700);
    f.add({ id: "scrub", x: C.x + C.w / 2, y: C.y + C.h / 2, w: C.w + 30, hh: C.h + 30, move: (px) => { const v = Math.round(clamp((px - C.x) / C.w, 0, 1) * MAX_MERGE); if (v !== s) setS(v); } });
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={640}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.merges} <b>{s}</b></span>
        <input type="range" min={0} max={MAX_MERGE} step={1} value={s} onChange={(e) => setS(Number(e.target.value))} />
      </label>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.unseenLabel}>
        <span>{T.unseenLabel}</span>
        {T.unseen.map((wd, i) => <button key={wd} type="button" className={ui === i ? "on" : ""} onClick={() => setUi(i)}>{wd}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04a · Shift the sentence by one: every position becomes a problem    */
/* ------------------------------------------------------------------ */

const SENT = ["국밥", "에", "공깃밥", "은", "포함", "."];

export function ShiftFig() {
  const T = llmFig.shift;
  const SEQ = [T.start, ...SENT];
  const off = useRef(0);
  const st = useRef({ last: -1, lastMove: -9, want: -1 });
  const [sel, setSel] = useState(4);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, S = st.current, dt = clamp(t - S.last, 0, 0.1);
    S.last = t;
    if (S.want >= 0) { off.current += (S.want - off.current) * Math.min(1, dt * 9); if (Math.abs(off.current - S.want) < 0.002) { off.current = S.want; S.want = -1; } }
    else if (t - S.lastMove > 0.15) { const r = Math.round(off.current); off.current += (r - off.current) * Math.min(1, dt * 10); }
    const o = off.current, shifted = o > 0.5, cl = clamp(Math.abs(o - Math.round(o)) * 2, 0, 1);
    const x0 = wide ? 96 : 12, cw = wide ? Math.min(104, (w - x0 - 60) / 7) : (w - x0 - 34) / 7;
    const yA = wide ? 64 : 62, yB = wide ? 164 : 150, ch = wide ? 34 : 30, size = wide ? 14 : 11;
    const cx = (i: number) => x0 + cw * (i + 0.5);
    if (wide) { tag(ctx, T.input, x0 - 14, yA, INK, 13, "right", 800); tag(ctx, T.target, x0 - 14, yB, INK, 13, "right", 800); }
    else { tag(ctx, T.input, x0, yA - 30, INK, 12, "left", 800); tag(ctx, T.target, x0, yB - 30, INK, 12, "left", 800); }
    // what the selected position may read: itself and everything before it (the causal mask hides the rest)
    ctx.save(); ctx.fillStyle = rgba(COL.b, 0.08); ctx.strokeStyle = rgba(COL.b, 0.7); ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.roundRect(x0 + 2, yA - ch / 2 - 6, cw * (sel + 1) - 4, ch + 12, 10); ctx.fill(); ctx.stroke(); ctx.restore();
    for (let i = 0; i < 6; i++) {
      const masked = i > sel;
      ctx.save(); ctx.globalAlpha = masked ? 0.3 : 1;
      chip(ctx, cx(i), yA, cw - 6, ch, SEQ[i], { size, stroke: i === sel ? INK : undefined, lw: i === sel ? 2 : 1.4 });
      ctx.restore();
      if (masked && wide) text(ctx, T.mask, cx(i), yA + ch / 2 + 14, MUTED, 11, "center", 600);
      f.add({ id: `c${i}`, x: cx(i), y: yA, w: cw - 4, hh: ch + 8, tap: () => setSel(i) });
    }
    // the copy of the sentence, slid left by o cells
    for (let j = 0; j < 7; j++) {
      const x = cx(j) - o * cw, col = j - o, inside = col > -0.5 && col < 5.5;
      const under = Math.round(col), isSel = inside && under === sel && cl < 0.5;
      const good = shifted ? COL.win : COL.neg;
      ctx.save(); ctx.globalAlpha = inside ? 1 : col < 0 ? 0.25 * clamp(1 - (-col - 0.5) * 2, 0, 1) : 0.25;
      chip(ctx, x, yB, cw - 6, ch, SEQ[j], { size, fill: isSel ? rgba(good, 0.12) : "#ffffff", stroke: isSel ? good : rgba(good, 0.45), color: isSel ? good : INK, lw: isSel ? 2.4 : 1.4 });
      ctx.restore();
    }
    // a link per column from what is read to what must be predicted
    for (let i = 0; i < 6; i++) {
      const c = shifted ? COL.win : COL.neg;
      seg(ctx, cx(i), yA + ch / 2 + (wide ? 20 : 4), cx(i), yB - ch / 2 - 4, rgba(c, (i === sel ? 0.9 : 0.35) * (1 - cl)), i === sel ? 2.4 : 1.4);
    }
    // the handle: drag the copy left by one cell
    const gx = x0 + 7 * cw + (wide ? 18 : 12) - o * cw;
    grip(ctx, gx, yB, COL.q, t, f.fresh && !f.reduce);
    text(ctx, "◀", gx, yB, COL.q, 11, "center", 800);
    if (f.fresh) tag(ctx, T.hint, gx + 12, yB - (wide ? 32 : 28), COL.q, 12, "right", 700);
    f.add({ id: "copy", x: gx, y: yB, r: 24, move: (px) => { off.current = clamp((x0 + 7 * cw + (wide ? 18 : 12) - px) / cw, 0, 1); S.lastMove = t; S.want = -1; } });
    // the selected column in words
    const ry = yB + (wide ? 56 : 50), rd = SEQ.slice(0, sel + 1).join(" "), tg = SEQ[sel + Math.round(o)];
    tag(ctx, `${T.pos} ${sel + 1}  ·  ${T.reads} ${rd}`, x0, ry, COL.b, wide ? 13.5 : 12, "left", 800);
    tag(ctx, `${T.must} ${tg ?? ""}`, x0, ry + (wide ? 26 : 24), shifted ? COL.win : COL.neg, wide ? 13.5 : 12.5, "left", 800);
    tag(ctx, shifted ? T.fair : T.copy, x0, ry + (wide ? 52 : 48), MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={330}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.target}>
        <span>{T.target}</span>
        <button type="button" onClick={() => { st.current.want = 0; }}>{T.same}</button>
        <button type="button" onClick={() => { st.current.want = 1; }}>{T.one}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 04b · Six losses stacked: their sum is −log P(sentence)              */
/* ------------------------------------------------------------------ */

const TF = { 1: teacherForcing(1, SENT), 2: teacherForcing(2, SENT) } as const;

export function ChainFig() {
  const T = llmFig.chain;
  const [k, setK] = useState<1 | 2>(1);
  const prev = useRef<{ k: number; p: number[]; l: number[] }>({ k: 1, p: TF[1].map((e) => e.p), l: TF[1].map((e) => e.loss) });
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, el = f.reduce ? 9 : stamp(String(k), t), g = ease(el / 0.7), P = prev.current;
    const tp = TF[k].map((e) => e.p), tl = TF[k].map((e) => e.loss);
    const p = tp.map((v, i) => lerp(P.p[i], v, g)), l = tl.map((v, i) => lerp(P.l[i], v, g));
    if (g >= 1) { P.p = tp; P.l = tl; }
    const x0 = wide ? 40 : 16, cw = wide ? (w * 0.64 - x0) / 6 : (w - x0 - 16) / 6;
    const pTop = 52, pH = wide ? 92 : 80, chipY = pTop + pH + 20, sTop = chipY + 50, sH = wide ? h - sTop - 26 : 150;
    const cx = (i: number) => x0 + cw * (i + 0.5);
    tag(ctx, T.prob, x0, 16, MUTED, 12, "left", 700);
    tag(ctx, T.cum, x0, sTop - 18, MUTED, 12, "left", 700);
    seg(ctx, x0, pTop + pH, x0 + 6 * cw, pTop + pH, "rgba(15,23,42,0.25)", 1);
    SENT.forEach((s, i) => {
      const bh = p[i] * pH, bw = Math.min(46, cw * 0.55);
      ctx.save(); ctx.fillStyle = rgba(COL.win, 0.25 + 0.6 * p[i]); ctx.fillRect(cx(i) - bw / 2, pTop + pH - bh, bw, bh); ctx.restore();
      text(ctx, `${Math.round(p[i] * 100)}%`, cx(i), pTop + pH - bh - 10, INK, wide ? 12.5 : 11, "center", 800);
      chip(ctx, cx(i), chipY, cw - 6, 26, s, { size: wide ? 13 : 11 });
    });
    // the staircase: each position drops the running total by its loss −log p
    const maxL = 6, Y = (v: number) => sTop + (v / maxL) * sH;
    seg(ctx, x0, Y(0), x0 + 6 * cw, Y(0), "rgba(15,23,42,0.25)", 1);
    let cum = 0;
    SENT.forEach((_, i) => {
      const a = cum, b = cum + l[i], xl = x0 + cw * i, xr = xl + cw;
      seg(ctx, xl, Y(a), xl, Y(b), COL.neg, 3, undefined, "round");
      seg(ctx, xl, Y(b), xr, Y(b), rgba(INK, 0.5), 1.6);
      if (l[i] > 0.05) tag(ctx, fmt(l[i]), xl + 7, (Y(a) + Y(b)) / 2, COL.neg, wide ? 12.5 : 11, "left", 800);
      cum = b;
    });
    disc(ctx, x0 + 6 * cw, Y(cum), 5, COL.neg, "#ffffff", 1.6);
    // the totals
    const rx = wide ? w * 0.68 : 16, ry = wide ? 48 : sTop + sH + 34;
    const tot = cum, mean = tot / 6, ps = Math.exp(-tot);
    if (wide) {
      tag(ctx, T.sum, rx, ry, MUTED, 12.5, "left", 700);
      tag(ctx, fmt(tot), rx, ry + 30, COL.neg, 26, "left", 800);
      tag(ctx, T.is, rx, ry + 62, MUTED, 12.5, "left", 700);
      tag(ctx, `P(${T.sentence}) = ${ps < 0.01 ? (ps * 100).toFixed(2) : (ps * 100).toFixed(1)}%`, rx, ry + 92, COL.win, 20, "left", 800);
      tag(ctx, `${T.mean} ${fmt(mean)}`, rx, ry + 136, INK, 15, "left", 800);
      tag(ctx, T.meanNote, rx, ry + 160, MUTED, 12, "left", 600);
    } else {
      tag(ctx, `${T.sum} ${fmt(tot)}  ·  P(${T.sentence}) ${ps < 0.01 ? (ps * 100).toFixed(2) : (ps * 100).toFixed(1)}%`, rx, ry, COL.neg, 13, "left", 800);
      tag(ctx, `${T.mean} ${fmt(mean)}`, rx, ry + 24, INK, 13, "left", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={430}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.reads}>
        <span>{T.reads}</span>
        <button type="button" className={k === 1 ? "on" : ""} onClick={() => setK(1)}>1</button>
        <button type="button" className={k === 2 ? "on" : ""} onClick={() => setK(2)}>2</button>
      </div>
    </Figure>
  );
}
