"use client";

/** Token-reduction essay figures for 04 (where to cut), 05 (video), 06 (KV cache) and 07 (PrefixKV). */

import { useRef, useState } from "react";
import { Figure } from "./fig-frame";
import { INK, MUTED, clamp, disc, ease, grip, rgba, seg, span, tag, text, textWidth, useFig } from "./fig-kit";
import { mealCrop, tint, useMealImage } from "./tok-draw";
import { tokFig } from "./tok-essay-copy";
import { AMBER, BLUE, GRAY, GREEN, LCOL, RED, cell, cellRing, track, useStamp, veil } from "./tok-figs-kit";
import {
  ANSWER, CLIP_L, DYSEG_CUT, FRAMES, KK, IMPORTANCE, KIND, KV_BYTES_PER_TOKEN, PROMPT, PUBLISHED, TEXT, TOY_LAYERS, TRANS, VICUNA,
  SERVE_AT, VISUAL, cacheGiB, cumulative, cutAfter, dist, dtm, keptImportance, layerCost, passes, prefixFor, prefixKV, sameRatio,
  servedAnchor, totalCost, weightsGiB,
} from "./tok-math";

const pc1 = (v: number) => `${(v * 100).toFixed(1)}%`;
/** Frames before 깍두기 is put on the plate show the bare plate in cell 11. */
const bareAt = (f: number) => f < SERVE_AT;

/* ------------------------------------------------------------------ */
/* 04 · Where to cut the visual tokens: drag the scissors along the LLM */
/* ------------------------------------------------------------------ */

const VIT_LAYER = totalCost(layerCost(CLIP_L.N, CLIP_L.d, CLIP_L.width, CLIP_L.mats));
const llmLayer = (n: number) => totalCost(layerCost(n + TEXT, VICUNA.d, VICUNA.width, VICUNA.mats));
const KEEPS = [256, 128, 64];

export function CutFig() {
  const T = tokFig.cut;
  const [keep, setKeep] = useState(64);
  const cutRef = useRef(VICUNA.layers);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, cut = cutRef.current, L = VICUNA.layers;
    const full = CLIP_L.layers * VIT_LAYER + L * llmLayer(VISUAL);
    const now = CLIP_L.layers * VIT_LAYER + cut * llmLayer(VISUAL) + (L - cut) * llmLayer(keep);
    const x0 = wide ? 24 : 12, W = w - 2 * x0;

    tag(ctx, T.macs, x0, 18, MUTED, 12, "left", 600);
    tag(ctx, pc1(now / full), x0, 46, AMBER, wide ? 28 : 24, "left", 800);
    tag(ctx, `${(now / 1e12).toFixed(2)}${T.trillion} / ${(full / 1e12).toFixed(2)}${T.trillion}`, x0 + (wide ? 104 : 92), 48, MUTED, 12, "left", 600);
    // what the paper reported at the two places it names
    const pub = cut === 0 ? { name: "VTC-CLS", v: PUBLISHED.vtc.avg[keep].cls } : cut === 2 ? { name: "FastV", v: PUBLISHED.vtc.avg[keep].fastv } : null;
    const px = w - x0;
    if (pub && !wide) tag(ctx, `${pub.name} · ${keep}${T.unit} · ${T.reportedShort} ${pub.v.toFixed(1)} (${T.base} ${PUBLISHED.vtc.base.toFixed(1)})`, x0, 76, GREEN, 12, "left", 800);
    else if (pub) {
      tag(ctx, `${pub.name} · ${keep}${T.unit}`, px, 18, INK, 12.5, "right", 800);
      tag(ctx, `${T.reported} ${pub.v.toFixed(1)}`, px, 40, GREEN, wide ? 15 : 13, "right", 800);
      tag(ctx, `${T.base} ${PUBLISHED.vtc.base.toFixed(1)}`, px, 60, MUTED, 11.5, "right", 600);
    } else if (cut === L && wide) tag(ctx, T.noCut, px, 18, MUTED, 12, "right", 600);

    // one column per layer, height = that layer's multiply-adds
    const top = wide ? 96 : 122, base = wide ? h - 112 : h - 150, H = base - top;
    const vw = W * (wide ? 0.16 : 0.18), gap = wide ? 18 : 10, lx0 = x0 + vw + gap, lw = W - vw - gap, cw = lw / L, vcw = vw / CLIP_L.layers;
    const scale = H / llmLayer(VISUAL);
    for (let i = 0; i < CLIP_L.layers; i++) { const hh = VIT_LAYER * scale; ctx.fillStyle = rgba(GRAY, 0.75); ctx.fillRect(x0 + i * vcw + 0.5, base - hh, vcw - 1, hh); }
    for (let i = 0; i < L; i++) {
      const before = i < cut, hh = (before ? llmLayer(VISUAL) : llmLayer(keep)) * scale;
      ctx.fillStyle = before ? rgba(BLUE, 0.7) : rgba(AMBER, 0.75);
      ctx.fillRect(lx0 + i * cw + 0.75, base - hh, cw - 1.5, hh);
    }
    seg(ctx, x0, base + 0.5, w - x0, base + 0.5, "rgba(15,23,42,0.35)", 1);
    tag(ctx, T.vit, x0 + vw / 2, wide ? base + 16 : base + 36, MUTED, 11.5, "center", 600);
    [1, 8, 16, 24, 32].forEach((n) => tag(ctx, `${n}`, lx0 + (n - 0.5) * cw, base + 16, MUTED, 11, "center", 600));
    tag(ctx, T.llm, lx0 + lw / 2, base + 36, MUTED, 11.5, "center", 600);
    // the two places the papers cut
    const mark = (pos: number, s: string, on: boolean) => {
      const mx = lx0 + pos * cw;
      // wide: the [CLS] label runs left under the ViT, the FastV label right; narrow: two rows
      const row = !wide && pos === 0 ? 20 : 0;
      seg(ctx, mx, base + 46, mx, base + 56 + row, on ? AMBER : MUTED, 1.4);
      const left = wide && pos === 0;
      tag(ctx, s, wide ? mx + (left ? 4 : -4) : pos === 0 ? x0 : mx - 4, base + 66 + row, on ? AMBER : MUTED, 11.5, left ? "right" : "left", on ? 800 : 600);
    };
    mark(0, T.atCls, cut === 0);
    mark(2, T.atFastv, cut === 2);

    // the scissors
    const sx = lx0 + cut * cw;
    seg(ctx, sx, top - 18, sx, base + 4, AMBER, 2.2, [5, 3]);
    grip(ctx, sx, top - 18, AMBER, t, F.fresh && !F.reduce);
    if (cut > 0) tag(ctx, `${VISUAL} + ${TEXT}`, sx - 8, top - 2, BLUE, 12, "right", 800);
    if (cut < L) tag(ctx, `${keep} + ${TEXT}`, sx + 8, top - 2, AMBER, 12, "left", 800);
    if (F.fresh) tag(ctx, T.hint, sx - 22, top - 20, rgba(AMBER, 0.95), 12, "right", 700);
    F.add({ id: "cut", x: lx0 + lw / 2, y: (top + base) / 2 - 10, w: lw + 30, hh: base - top + 60, move: (mx) => { cutRef.current = clamp(Math.round((mx - lx0) / cw), 0, L); } });

    // legend
    const ly = h - (wide ? 16 : 22);
    [[GRAY, T.legVit], [BLUE, `${T.legFull} ${VISUAL}+${TEXT}`], [AMBER, `${T.legCut} ${keep}+${TEXT}`]].forEach(([c, s], i) => {
      const lx = wide ? x0 + i * (W / 3) : x0 + (i % 2) * (W / 2), yy = wide ? ly : ly - (i < 2 ? 20 : 0);
      ctx.fillStyle = rgba(c, 0.75); ctx.fillRect(lx, yy - 6, 12, 12);
      tag(ctx, s, lx + 18, yy, MUTED, 11.5, "left", 600);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={510}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.keep}>
        <span>{T.keep}</span>
        {KEEPS.map((v) => <button key={v} type="button" className={keep === v ? "on" : ""} onClick={() => setKeep(v)}>{v}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Frames arrive and fold into the first frame's 16 tokens         */
/* ------------------------------------------------------------------ */

const ONE_SEG = dtm([0, 1, 2, 3, 4, 5]);
/** For frame f ≥ 1 and patch p: the anchor (patch of frame 1) it joined. */
const JOIN: number[][] = FRAMES.map((_, f) => FRAMES[f].map((_v, p) => (f === 0 ? p : ONE_SEG.findIndex((a) => a.from.some((q) => q.frame === f && q.patch === p)))));

export function CollapseFig() {
  const T = tokFig.collapse;
  const fRef = useRef(1);
  const [playing, setPlaying] = useState(false);
  const play = useRef({ on: false, t0: 0 });
  const stamp = useStamp();
  const img = useMealImage();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620;
    if (playing && !play.current.on) { play.current = { on: true, t0: t }; fRef.current = 1; }
    if (play.current.on) {
      const f = 1 + Math.floor((t - play.current.t0) / 1.3);
      fRef.current = Math.min(6, f);
      if (f > 6) { play.current.on = false; setPlaying(false); }
    }
    const n = fRef.current, since = stamp(`${n}`, t), fly = F.reduce ? 1 : ease(since / 0.9);
    const x0 = wide ? 24 : 12, gap = wide ? 18 : 5, fw = Math.min(104, (w - 2 * x0 - 5 * gap) / 6), fx0 = (w - (6 * fw + 5 * gap)) / 2, fy = wide ? 40 : 34;
    const fx = (f: number) => fx0 + f * (fw + gap);
    // the six frames; the ones already folded in are veiled
    for (let f = 0; f < 6; f++) {
      mealCrop(ctx, img.current, fx(f), fy, fw, bareAt(f));
      if (f >= n) { ctx.fillStyle = "rgba(250,250,252,0.7)"; ctx.fillRect(fx(f), fy, fw, fw); }
      else if (f > 0) veil(ctx, fx(f), fy, fw, fw, f === n - 1 ? 0.25 + 0.6 * fly : 0.85);
      ctx.save(); ctx.strokeStyle = f === 0 ? AMBER : "rgba(15,23,42,0.25)"; ctx.lineWidth = f === 0 ? 3 : 1; ctx.strokeRect(fx(f) + 0.5, fy + 0.5, fw - 1, fw - 1); ctx.restore();
      tag(ctx, `${f + 1}${T.frame}`, fx(f) + fw / 2, fy - 12, f === 0 ? AMBER : f < n ? INK : MUTED, 11.5, "center", f === 0 ? 800 : 600);
      if (f >= SERVE_AT && f < n) cellRing(ctx, cell(KK, fx(f), fy, fw).x, cell(KK, fx(f), fy, fw).y, fw / 4, RED, 2);
    }

    // the 16 tokens that remain: frame 1's patches, each with how many tokens it now stands for
    const S = wide ? 168 : 150, ax = wide ? fx0 : x0, ay = fy + fw + (wide ? 52 : 46);
    tag(ctx, T.left, ax, ay - 16, INK, 13, "left", 800);
    mealCrop(ctx, img.current, ax, ay, S, true);
    const counts = Array(16).fill(1);
    for (let f = 1; f < n; f++) for (let p = 0; p < 16; p++) if (f < n - 1 || fly >= 1) counts[JOIN[f][p]] += 1;
    for (let p = 0; p < 16; p++) {
      const c = cell(p, ax, ay, S);
      ctx.save(); ctx.strokeStyle = "rgba(20,24,33,0.35)"; ctx.strokeRect(c.x + 0.5, c.y + 0.5, c.c - 1, c.c - 1); ctx.restore();
      if (counts[p] > 1) {
        const s = `×${counts[p]}`;
        ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fillRect(c.x + c.c - 30, c.y + c.c - 17, 28, 15); ctx.restore();
        text(ctx, s, c.x + c.c - 16, c.y + c.c - 9.5, INK, 11, "center", 800);
      }
    }
    const lost = n > SERVE_AT && (n - 1 > SERVE_AT || fly >= 1);
    const jA = JOIN[SERVE_AT][KK];
    if (lost) { const c = cell(jA, ax, ay, S); cellRing(ctx, c.x, c.y, c.c, RED, 3); }
    // the newest frame's patches flying into their anchors
    if (n > 1 && fly < 1) {
      const f = n - 1, small = fw / 4;
      for (let p = 0; p < 16; p++) {
        const a = cell(p, fx(f), fy, fw), b = cell(JOIN[f][p], ax, ay, S), k = fly;
        const x = a.x + (b.x + (S / 4 - small) / 2 - a.x) * k, y = a.y + (b.y + (S / 4 - small) / 2 - a.y) * k;
        mealCrop(ctx, img.current, x, y, small, bareAt(f), p);
        ctx.save(); ctx.strokeStyle = f >= SERVE_AT && p === KK ? RED : "rgba(15,23,42,0.4)"; ctx.lineWidth = f >= SERVE_AT && p === KK ? 2.5 : 1; ctx.strokeRect(x, y, small, small); ctx.restore();
      }
    }

    // readouts
    const rx = wide ? ax + S + 30 : x0, ry = wide ? ay + 4 : ay + S + 24;
    tag(ctx, `${T.came} ${16 * n}${T.unit} · ${T.remain} 16${T.unit}`, rx, ry, INK, wide ? 14 : 13, "left", 800);
    if (lost) {
      const Z = wide ? 64 : 52, zy = ry + 20;
      mealCrop(ctx, img.current, rx, zy, Z, false, KK);
      ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.strokeRect(rx + 1, zy + 1, Z - 2, Z - 2); ctx.restore();
      seg(ctx, rx + Z + 8, zy + Z / 2, rx + Z + 30, zy + Z / 2, MUTED, 1.4);
      mealCrop(ctx, img.current, rx + Z + 38, zy, Z, true, jA);
      ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.strokeRect(rx + Z + 39, zy + 1, Z - 2, Z - 2); ctx.restore();
      const tx = wide ? rx + 2 * Z + 54 : rx, ty = wide ? zy + 12 : zy + Z + 18;
      tag(ctx, T.lost, tx, ty, RED, 13, "left", 800);
      tag(ctx, `${T.dist} ${dist(ONE_SEG[jA].v, FRAMES[SERVE_AT][KK]).toFixed(2)}`, tx, ty + 22, MUTED, 12, "left", 600);
    } else tag(ctx, T.fine, rx, ry + 24, GREEN, 12.5, "left", 700);

    track(ctx, F, t, {
      id: "f", x: x0 + 6, y: h - 34, w: w - 2 * x0 - 12, v: n, min: 1, max: 6, step: 1, color: AMBER,
      label: T.track, value: `${n}${T.frame}`, hint: T.hint, onMove: (v) => { play.current.on = false; if (playing) setPlaying(false); fRef.current = v; },
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={450} hm={520}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => setPlaying(true)}>{T.play}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Where to cut the video: drag the scissors between frames        */
/* ------------------------------------------------------------------ */

const FIXED_CUT = 3;

export function SegFig() {
  const T = tokFig.seg;
  const [g, setG] = useState(FIXED_CUT);
  const img = useMealImage();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, segs = cutAfter(g), anchors = segs.map((s) => s[0]);
    const x0 = wide ? 24 : 12, gap = wide ? 24 : 8, fw = Math.min(104, (w - 2 * x0 - 5 * gap) / 6), fx0 = (w - (6 * fw + 5 * gap)) / 2, fy = wide ? 58 : 52;
    const fx = (f: number) => fx0 + f * (fw + gap);
    for (let f = 0; f < 6; f++) {
      mealCrop(ctx, img.current, fx(f), fy, fw, bareAt(f));
      const an = anchors.includes(f);
      ctx.save(); ctx.strokeStyle = an ? AMBER : "rgba(15,23,42,0.25)"; ctx.lineWidth = an ? 3 : 1; ctx.strokeRect(fx(f) + 0.5, fy + 0.5, fw - 1, fw - 1); ctx.restore();
      tag(ctx, `${f + 1}${T.frame}`, fx(f) + fw / 2, fy - 12, an ? AMBER : MUTED, 11.5, "center", an ? 800 : 600);
    }
    // the similarity of neighbouring frames, written in the gaps
    const low = Math.min(...TRANS), ys = fy + fw + 16, sx = fx(g + 1) - gap / 2;
    seg(ctx, sx, fy - 30, sx, ys + 44, AMBER, 2.4, [5, 3]);
    TRANS.forEach((s, i) => tag(ctx, s.toFixed(3), fx(i + 1) - gap / 2, ys, s === low ? RED : MUTED, wide ? 12 : 11, "center", s === low ? 800 : 600));
    // segments
    const yb = ys + 18;
    segs.forEach((s, i) => {
      const xa = fx(s[0]), xb = fx(s[s.length - 1]) + fw;
      ctx.fillStyle = tint(i, 0.2); ctx.fillRect(xa, yb, xb - xa, 20);
      ctx.save(); ctx.strokeStyle = tint(i, 0.9); ctx.strokeRect(xa + 0.5, yb + 0.5, xb - xa - 1, 19); ctx.restore();
      tag(ctx, `${T.seg} ${i + 1}`, (xa + xb) / 2, yb + 10, INK, 11.5, "center", 700);
    });
    // the scissors in the gap after frame g
    grip(ctx, sx, fy - 36, AMBER, t, F.fresh && !F.reduce);
    if (F.fresh) tag(ctx, T.hint, sx + (g < 3 ? 18 : -18), fy - 36, rgba(AMBER, 0.95), 12, g < 3 ? "left" : "right", 700);
    F.add({ id: "g", x: w / 2, y: fy + fw / 2, w: 6 * fw + 5 * gap + 40, hh: fw + 80, move: (mx) => {
      const ng = clamp(Math.round((mx - fx0 + gap / 2) / (fw + gap)) - 1, 0, 4);
      if (ng !== g) setG(ng);
    } });

    // where the 깍두기 of frame 4 went
    const { anchor: a, own } = servedAnchor(segs), d = dist(a.v, FRAMES[SERVE_AT][KK]);
    const py = yb + (wide ? 48 : 44), Z = wide ? 84 : 66;
    seg(ctx, x0, py - 14, w - x0, py - 14, "rgba(15,23,42,0.12)", 1);
    tag(ctx, T.served, x0, py + 4, INK, 13, "left", 800);
    mealCrop(ctx, img.current, x0, py + 18, Z, false, KK);
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.3)"; ctx.strokeRect(x0 + 0.5, py + 18.5, Z - 1, Z - 1); ctx.restore();
    const jx = x0 + Z + 40;
    seg(ctx, x0 + Z + 8, py + 18 + Z / 2, jx - 8, py + 18 + Z / 2, MUTED, 1.4);
    mealCrop(ctx, img.current, jx, py + 18, Z, bareAt(a.frame), a.patch);
    ctx.save(); ctx.strokeStyle = own ? GREEN : RED; ctx.lineWidth = 2.5; ctx.strokeRect(jx + 1, py + 19, Z - 2, Z - 2); ctx.restore();
    const tx = wide ? jx + Z + 24 : x0, ty = wide ? py + 30 : py + Z + 40;
    tag(ctx, own ? T.own : `${a.frame + 1}${T.frame} ${T.kinds[KIND[a.patch]]} ${T.anchorTok}`, tx, ty, own ? GREEN : RED, wide ? 14 : 13, "left", 800);
    tag(ctx, `${T.dist} ${d.toFixed(2)}`, tx, ty + 22, own ? GREEN : RED, 12.5, "left", 700);
    tag(ctx, `${T.kept} ${segs.length * 16}${T.unit} · ${T.per}`, tx, ty + 44, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={400}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        <button type="button" className={g === DYSEG_CUT ? "on" : ""} onClick={() => setG(DYSEG_CUT)}>{T.dyseg}</button>
        <button type="button" className={g === FIXED_CUT ? "on" : ""} onClick={() => setG(FIXED_CUT)}>{T.fixed}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · The KV cache, step by step                                       */
/* ------------------------------------------------------------------ */

const sumPasses = (step: number, cache: boolean) => Array.from({ length: step + 1 }, (_, s) => passes(s, cache)).reduce((p, q) => p + q, 0);

export function KvStepFig() {
  const T = tokFig.kvstep;
  const [step, setStep] = useState(0);
  const [cache, setCache] = useState(true);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, cols = PROMPT + ANSWER, since = stamp(`${step}-${cache}`, t);
    const x0 = wide ? 24 : 12, lab = wide ? 50 : 44, gx = x0 + lab, cw = (w - x0 - gx) / cols, ch = wide ? 32 : 26, gy = wide ? 66 : 60;
    const present = (c: number) => c < PROMPT + step;
    const fresh = (c: number) => present(c) && (!cache || (step === 0 ? c < PROMPT : c === PROMPT + step - 1));
    tag(ctx, `${T.step} ${step}: ${step === 0 ? T.prefill : T.decode}`, x0, 20, INK, 13.5, "left", 800);
    for (let r = 0; r < TOY_LAYERS; r++) {
      tag(ctx, `${T.layer} ${r + 1}`, x0, gy + r * ch + ch / 2, MUTED, 11.5, "left", 600);
      const lit = F.reduce ? 1 : span(since, 0.12 * r, 0.12 * r + 0.25);
      for (let c = 0; c < cols; c++) {
        const x = gx + c * cw, y = gy + r * ch;
        let col = "rgba(15,23,42,0.05)";
        if (fresh(c)) col = rgba(AMBER, 0.15 + 0.7 * lit);
        else if (present(c)) col = rgba(BLUE, 0.42);
        ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, cw - 2, ch - 2);
      }
    }
    // column groups
    const yg = gy + TOY_LAYERS * ch + 14;
    const group = (a: number, b: number, s: string) => { seg(ctx, gx + a * cw + 2, yg - 6, gx + b * cw - 2, yg - 6, "rgba(15,23,42,0.3)", 1); tag(ctx, s, gx + ((a + b) / 2) * cw, yg + 7, MUTED, 11.5, "center", 600); };
    group(0, 16, T.image); group(16, 20, wide ? T.question : T.questionShort); group(20, 26, T.answer);
    // the cached part the new token reads
    if (cache && step > 0) {
      const xr = gx + (PROMPT + step - 1) * cw;
      seg(ctx, gx + 2, gy - 10, xr - 3, gy - 10, BLUE, 1.6);
      tag(ctx, T.reads, gx + 4, gy - 22, BLUE, 12, "left", 700);
      tag(ctx, T.newOne, xr + cw / 2, gy - 22, AMBER, 12, xr > w * 0.7 ? "right" : "left", 700);
    }

    // running totals: token passes through the model, without and with the cache
    const yc = yg + (wide ? 44 : 40), bw = w - 2 * x0 - (wide ? 210 : 120), bx = x0 + (wide ? 150 : 76), top = sumPasses(ANSWER, false);
    ([[false, T.without, GRAY], [true, T.with, AMBER]] as [boolean, string, string][]).forEach(([on, s, c], i) => {
      const y = yc + i * 30, v = sumPasses(step, on);
      tag(ctx, s, x0, y, on === cache ? INK : MUTED, 12, "left", on === cache ? 800 : 600);
      ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(bx, y - 8, bw, 16);
      ctx.fillStyle = rgba(c, on === cache ? 0.85 : 0.4); ctx.fillRect(bx, y - 8, (v / top) * bw, 16);
      tag(ctx, `${v}`, bx + bw + 8, y, on === cache ? INK : MUTED, 13, "left", 800);
    });
    tag(ctx, T.passes, x0, yc + 56, MUTED, 11.5, "left", 600);
    const entries = (PROMPT + step) * TOY_LAYERS;
    tag(ctx, `${T.entries} ${cache ? entries : 0}`, w - x0, yc + 56, BLUE, 12, "right", 700);
    // legend
    const ly = yc + 84;
    ctx.fillStyle = rgba(AMBER, 0.85); ctx.fillRect(x0, ly - 6, 12, 12); tag(ctx, T.computed, x0 + 18, ly, MUTED, 11.5, "left", 600);
    ctx.fillStyle = rgba(BLUE, 0.42); ctx.fillRect(x0 + (wide ? 160 : 150), ly - 6, 12, 12); tag(ctx, T.cached, x0 + (wide ? 178 : 168), ly, MUTED, 11.5, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={358} hm={328}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => setStep((s) => Math.min(ANSWER, s + 1))} disabled={step >= ANSWER}>{T.next}</button>
        <button type="button" onClick={() => setStep(0)}>{T.reset}</button>
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.cache}>
        <span>{T.cache}</span>
        <button type="button" className={cache ? "on" : ""} onClick={() => setCache(true)}>{T.on}</button>
        <button type="button" className={!cache ? "on" : ""} onClick={() => setCache(false)}>{T.off}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · How big the cache gets next to the model itself                 */
/* ------------------------------------------------------------------ */

const LENS = [576, 1536];
const MAXG = 80;

export function KvSizeFig() {
  const T = tokFig.kvsize;
  const [n, setN] = useState(1536);
  const bRef = useRef(1);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, B = bRef.current, x0 = wide ? 24 : 12, W = w - 2 * x0;
    const wg = weightsGiB(), cg = cacheGiB(n, B), per = cacheGiB(n, 1), X = (g: number) => x0 + (g / MAXG) * W;
    tag(ctx, T.perToken, x0, 20, MUTED, wide ? 12.5 : 11.5, "left", 600);
    tag(ctx, `${(KV_BYTES_PER_TOKEN / 1024).toFixed(0)} KiB`, w - x0, 20, INK, 13, "right", 800);
    // the memory bar: weights, then one block per sequence
    const by = wide ? 92 : 104, bh = wide ? 46 : 40;
    ctx.fillStyle = "rgba(15,23,42,0.04)"; ctx.fillRect(x0, by, W, bh);
    ctx.fillStyle = rgba(GRAY, 0.7); ctx.fillRect(x0, by, X(wg) - x0, bh);
    if (X(wg) - x0 <= 70) tag(ctx, `${T.weights} ${wg.toFixed(1)} GiB`, x0, by + bh + 13, GRAY, 11.5, "left", 700);
    if (X(wg) - x0 > 70) text(ctx, `${T.weights} ${wg.toFixed(1)} GiB`, x0 + (X(wg) - x0) / 2, by + bh / 2, "#ffffff", wide ? 12.5 : 11, "center", 700);
    for (let b = 0; b < B; b++) {
      const xa = X(wg + b * per), xb = X(wg + (b + 1) * per);
      ctx.fillStyle = wg + (b + 1) * per > 24 ? rgba(RED, 0.7) : rgba(BLUE, 0.7);
      ctx.fillRect(xa, by, Math.max(0.5, xb - xa - (xb - xa > 3 ? 1 : 0)), bh);
    }
    [24, 80].forEach((gb) => {
      seg(ctx, X(gb) - (gb === 80 ? 1 : 0), by - 10, X(gb) - (gb === 80 ? 1 : 0), by + bh + 8, INK, 1.4, [4, 3]);
      tag(ctx, `${gb} GiB`, X(gb), by - 18, INK, 12, gb === 80 ? "right" : "center", 700);
    });
    tag(ctx, T.weightsName, x0, by - 18, MUTED, 11.5, "left", 600);
    // readouts
    const ry = by + bh + (wide ? 32 : 42);
    const cacheLabel = `${T.cache} ${cg.toFixed(cg < 1 ? 2 : 1)} GiB`;
    tag(ctx, cacheLabel, x0, ry, BLUE, wide ? 18 : 16, "left", 800);
    tag(ctx, `= ${T.batch} ${B} × ${n}${T.tokens} × 512 KiB`, x0 + (wide ? textWidth(ctx, cacheLabel, 18, 800) + 14 : 0), ry + (wide ? 1 : 24), MUTED, 12, "left", 600);
    tag(ctx, `${T.ratio} ${(cg / wg).toFixed(2)}`, w - x0, ry, cg > wg ? RED : INK, 13, "right", 800);
    track(ctx, F, t, {
      id: "b", x: x0 + 6, y: h - 34, w: W - 12, v: B, min: 1, max: 64, step: 1, color: AMBER,
      label: T.track, value: `B = ${B}`, hint: T.hint, ticks: [{ v: 16, s: "16" }, { v: 48, s: "48" }], onMove: (v) => { bRef.current = v; },
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={280} hm={340}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.len}>
        <span>{T.len}</span>
        {LENS.map((v) => <button key={v} type="button" className={n === v ? "on" : ""} onClick={() => setN(v)}>{T.lens[v]}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · PrefixKV: one threshold p cuts every layer's curve              */
/* ------------------------------------------------------------------ */

const BUDGET = 0.2;
const CAP = Math.round(BUDGET * PROMPT * TOY_LAYERS);
const SEARCH = prefixKV(BUDGET);
const CUM = IMPORTANCE.map((r) => cumulative(r));
type Rule = "same" | "prefix";

export function PrefixFig() {
  const T = tokFig.prefix;
  const [rule, setRule] = useState<Rule>("same");
  const pRef = useRef(0.3);
  const anim = useRef({ on: false, t0: 0, want: false });
  const [, setTick] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, x0 = wide ? 24 : 12;
    // the binary search plays when asked
    let trailAt = -1;
    if (anim.current.want) { anim.current = { on: true, t0: t, want: false }; }
    if (anim.current.on) {
      const i = Math.floor((t - anim.current.t0) / 0.55);
      if (i >= SEARCH.trail.length) { anim.current.on = false; pRef.current = SEARCH.p; }
      else { trailAt = i; pRef.current = SEARCH.trail[i].p; }
    }
    const p = pRef.current;
    const counts = rule === "same" ? sameRatio(BUDGET) : IMPORTANCE.map((r) => prefixFor(r, p));
    const kept = keptImportance(counts), low = Math.min(...kept), total = counts.reduce((a, b) => a + b, 0);

    // the cumulative curves
    const px0 = x0 + 34, px1 = wide ? 470 : w - 16, py0 = wide ? 34 : 34, py1 = wide ? h - 62 : 290;
    const XX = (j: number) => px0 + (j / PROMPT) * (px1 - px0), YY = (v: number) => py1 - v * (py1 - py0);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(px0, py0, px1 - px0, py1 - py0);
    ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.07)"; ctx.beginPath();
    for (let j = 0; j <= PROMPT; j += 4) { ctx.moveTo(XX(j), py0); ctx.lineTo(XX(j), py1); }
    for (let v = 0; v <= 1.001; v += 0.25) { ctx.moveTo(px0, YY(v)); ctx.lineTo(px1, YY(v)); }
    ctx.stroke(); ctx.strokeStyle = "rgba(15,23,42,0.3)"; ctx.strokeRect(px0 + 0.5, py0 + 0.5, px1 - px0 - 1, py1 - py0 - 1); ctx.restore();
    [0, 4, 8, 12, 16, 20].forEach((j) => tag(ctx, `${j}`, XX(j), py1 + 12, MUTED, 11, "center", 600));
    [0, 0.5, 1].forEach((v) => tag(ctx, `${Math.round(v * 100)}%`, px0 - 5, YY(v), MUTED, 11, "right", 600));
    tag(ctx, T.axX, (px0 + px1) / 2, py1 + 30, MUTED, 11.5, "center", 600);
    tag(ctx, T.axY, px0 + 6, py0 - 14, MUTED, 11.5, "left", 600);
    CUM.forEach((c, l) => {
      ctx.save(); ctx.strokeStyle = LCOL[l]; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(XX(0), YY(0));
      c.forEach((v, j) => { ctx.lineTo(XX(j + 1), YY(j === 0 ? 0 : c[j - 1])); ctx.lineTo(XX(j + 1), YY(v)); });
      ctx.stroke(); ctx.restore();
    });
    // where each layer stops
    counts.forEach((k, l) => {
      const x = XX(k), y = YY(kept[l]);
      seg(ctx, x, y, x, py1, rgba(LCOL[l], 0.45), 1.2, [3, 3]);
      disc(ctx, x, y, 5.5, LCOL[l], "#ffffff", 1.5);
    });
    if (rule === "same") {
      seg(ctx, XX(counts[0]), py0, XX(counts[0]), py1, AMBER, 2, [5, 3]);
      tag(ctx, `${T.each} ${counts[0]}${T.unit}`, XX(counts[0]) + 8, py1 - 14, AMBER, 12, "left", 800);
    } else {
      const yp = YY(p);
      seg(ctx, px0, yp, px1, yp, AMBER, 2, [5, 3]);
      grip(ctx, px1 - 12, yp, AMBER, t, F.fresh && !F.reduce);
      tag(ctx, `p = ${p.toFixed(3)}`, px1 - 30, yp - 14, AMBER, 13, "right", 800);
      if (F.fresh) tag(ctx, T.hint, px1 - 30, yp + 16, rgba(AMBER, 0.95), 12, "right", 700);
      F.add({ id: "p", x: (px0 + px1) / 2, y: (py0 + py1) / 2, w: px1 - px0 + 24, hh: py1 - py0 + 24, move: (_mx, my) => {
        anim.current.on = false; pRef.current = clamp((py1 - my) / (py1 - py0), 0.02, 0.999);
      } });
    }

    // the cache itself: four layers of 20 entries, the kept ones coloured
    const gx = wide ? 520 : x0, gy = wide ? 52 : py1 + 80, labW = 46, cs = wide ? 14 : Math.min(13, (w - 2 * x0 - labW - 70) / PROMPT), rowH = wide ? 40 : 30;
    tag(ctx, T.cache, gx, gy - 22, INK, 13, "left", 800);
    IMPORTANCE.forEach((row, l) => {
      const y = gy + l * rowH;
      tag(ctx, `${T.layer} ${l + 1}`, gx, y + cs / 2, LCOL[l], 12, "left", 800);
      row.forEach((v, j) => {
        const on = j < counts[l];
        ctx.fillStyle = on ? rgba(LCOL[l], 0.35 + 0.65 * Math.min(1, v / 0.25)) : "rgba(15,23,42,0.06)";
        ctx.fillRect(gx + labW + j * cs + 1, y + 1, cs - 2, cs - 2);
      });
      tag(ctx, `${counts[l]}${T.unit} · ${pc1(kept[l])}`, gx + labW + PROMPT * cs + 8, y + cs / 2, kept[l] === low ? RED : INK, 12, "left", kept[l] === low ? 800 : 600);
    });
    const ry = gy + 4 * rowH + 6;
    const fits = total <= CAP;
    tag(ctx, `${T.total} ${counts.join(" + ")} = ${total} / ${T.budget} ${CAP}`, gx, ry, fits ? INK : RED, wide ? 13 : 12, "left", 800);
    tag(ctx, fits ? T.fits : T.over, gx, ry + 22, fits ? GREEN : RED, 12, "left", 700);
    tag(ctx, `${T.min} ${pc1(low)}`, gx, ry + 46, RED, 13, "left", 800);
    if (trailAt >= 0) tag(ctx, `${T.searchStep} ${trailAt + 1}: p ${SEARCH.trail[trailAt].p.toFixed(4)} · ${SEARCH.trail[trailAt].total}${T.unit}`, gx, ry + 70, AMBER, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={600}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        <button type="button" className={rule === "same" ? "on" : ""} onClick={() => setRule("same")}>{T.same}</button>
        <button type="button" className={rule === "prefix" ? "on" : ""} onClick={() => setRule("prefix")}>{T.prefix}</button>
      </div>
      {rule === "prefix" ? (
        <div className="ad-ctl ad-seg">
          <button type="button" onClick={() => { anim.current.want = true; setTick((k) => k + 1); }}>{T.search}</button>
        </div>
      ) : null}
    </Figure>
  );
}
