"use client";

/** Compression 05-06 as essays: DINO-PCB's two stages and what runs at inspection time; CAIT's channel scores and pruning rule. */

import { useRef, useState } from "react";
import { COL, INK, MUTED, chip, clamp, clipTo, disc, grip, paper, plane, rgba, seg, tag, text, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { ROLE, TRACK, arrowPx, bar } from "./cmp-figkit";
import { CAIT_K, CAIT_Q, CAIT_TABLE, PCB_STEPS, PCB_STUDENT0, PCB_TEACHER, pcbGap, pcbRun, pruneBy } from "./cmp-math";
import { cmpFig } from "./cmp-essay-copy";

/* ------------------------------------------------------------------ */
/* 05a · Two stages, then only the student runs                          */
/* ------------------------------------------------------------------ */

type Node = { s: string; col: number };
const FROZEN = "#5b7fb8";
const HILD_C = "#c27300";
const CILD_C = "#7c3aed";

/** A moving dot along a polyline, looping every `period` seconds. */
function pulse(ctx: Ctx, pts: number[][], t: number, color: string, hw: number, hh: number, period = 2.4) {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let d = ((t % period) / period) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i]) {
      const k = d / lens[i], x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k;
      // hidden while it passes through a box, so it never covers a label
      if (!pts.some((p) => Math.abs(x - p[0]) < hw + 2 && Math.abs(y - p[1]) < hh + 2)) disc(ctx, x, y, 5, color, "#ffffff", 1.5);
      return;
    }
    d -= lens[i];
  }
}

export function PcbFlowFig() {
  const T = cmpFig.flow;
  const [stage, setStage] = useState(0);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620;
    const tN: Node[] = T.nodesT.map((s, i) => ({ s, col: i }));
    const sN: Node[] = T.nodesS.map((s, i) => ({ s, col: i }));
    // geometry: rows on a wide screen, columns on a phone
    const cols = 7;
    const pos = (row: 0 | 1, col: number): [number, number] => {
      if (wide) { const cw = (w - 40) / cols; return [20 + cw * col + cw / 2, row === 0 ? 78 : h - 74]; }
      const rh = (h - 120) / cols; return [row === 0 ? w * 0.27 : w * 0.73, 52 + rh * col + rh / 2];
    };
    const bw = wide ? Math.min(118, (w - 40) / cols - 12) : Math.min(140, w * 0.38), bh = wide ? 40 : 38;
    const tOn = stage < 2, sOn = stage > 0;
    // column titles
    const [tx, ty] = pos(0, 0), [sx, sy] = pos(1, 0);
    tag(ctx, T.teacher, wide ? 20 : tx, wide ? ty - 42 : ty - 36, stage === 2 ? rgba(INK, 0.35) : INK, 13, wide ? "left" : "center", 800);
    tag(ctx, stage === 1 ? `${T.student} · ${T.train}` : T.student, wide ? 20 : sx, wide ? sy + 40 : sy - 36, stage === 0 ? rgba(INK, 0.35) : INK, 13, wide ? "left" : "center", 800);
    const state = wide ? T.tState[stage] : T.tStateShort[stage];
    tag(ctx, state, wide ? w - 20 : tx, wide ? ty - 42 : h - 46, stage === 1 ? FROZEN : stage === 2 ? MUTED : ROLE.teacher, 12, wide ? "right" : "center", 700);
    // links along each row
    const linkRow = (row: 0 | 1, n: number, on: boolean) => {
      for (let i = 0; i < n - 1; i++) {
        const [x1, y1] = pos(row, i), [x2, y2] = pos(row, i + 1);
        if (wide) arrowPx(ctx, x1 + bw / 2 + 2, y1, x2 - bw / 2 - 3, y2, on ? "rgba(15,23,42,0.45)" : "rgba(15,23,42,0.12)", 1.6);
        else arrowPx(ctx, x1, y1 + bh / 2 + 2, x2, y2 - bh / 2 - 3, on ? "rgba(15,23,42,0.45)" : "rgba(15,23,42,0.12)", 1.6);
      }
    };
    linkRow(0, tN.length, tOn);
    linkRow(1, sN.length, sOn);
    // distillation links in stage 2: patch tokens to backbone and encoder (HILD), RoI embedding to object queries (CILD)
    if (stage === 1) {
      const tok = pos(0, 2), bb = pos(1, 1), enc = pos(1, 2), emb = pos(0, 5), qry = pos(1, 4);
      const from = (p: number[]) => (wide ? [p[0], p[1] + bh / 2] : [p[0] + bw / 2, p[1]]);
      const to = (p: number[]) => (wide ? [p[0], p[1] - bh / 2] : [p[0] - bw / 2, p[1]]);
      const line = (a: number[], b: number[], c: string) => seg(ctx, a[0], a[1], b[0], b[1], c, 2, [6, 4]);
      line(from(tok), to(bb), HILD_C); line(from(tok), to(enc), HILD_C); line(from(emb), to(qry), CILD_C);
      if (wide) {
        tag(ctx, T.hild, tok[0] + 10, h / 2, HILD_C, 12, "left", 800);
        tag(ctx, T.cild, (emb[0] + qry[0]) / 2 + 12, h / 2, CILD_C, 12, "left", 800);
      } else {
        seg(ctx, 16, h - 22, 32, h - 22, HILD_C, 2, [4, 3]); tag(ctx, T.hild, 38, h - 22, HILD_C, 11.5, "left", 800);
        seg(ctx, w / 2 + 6, h - 22, w / 2 + 22, h - 22, CILD_C, 2, [4, 3]); tag(ctx, T.cild, w / 2 + 28, h - 22, CILD_C, 11.5, "left", 800);
      }
    }
    // the boxes
    tN.forEach((n, i) => {
      const [x, y] = pos(0, n.col);
      const trained = stage === 0 && (i === 1 || i === 4), frozen = stage === 1 && i < 6;
      const stroke = !tOn ? "rgba(15,23,42,0.12)" : trained ? ROLE.teacher : frozen ? FROZEN : "rgba(15,23,42,0.3)";
      const fill = !tOn ? "#fafafa" : trained ? rgba(ROLE.teacher, 0.12) : frozen ? rgba(FROZEN, 0.1) : "#ffffff";
      const ghosted = !tOn || (stage === 1 && i === 6);
      chip(ctx, x, y, bw, bh, "", { fill, stroke, lw: trained ? 2.2 : 1.4, dash: i === 6 && stage === 1 ? [3, 3] : undefined });
      const inner = trained && !wide;
      text(ctx, n.s, x, y + (inner ? -7 : 0.5), ghosted ? "rgba(20,24,33,0.3)" : INK, wide ? 12 : 11.5, "center", 700);
      if (trained) { if (wide) tag(ctx, i === 1 ? T.last : T.train, x, y + bh / 2 + 12, ROLE.teacher, 11, "center", 800); else text(ctx, i === 1 ? T.last : T.train, x, y + 9, ROLE.teacher, 11, "center", 800); }
    });
    sN.forEach((n) => {
      const [x, y] = pos(1, n.col);
      const on = sOn, stroke = on ? (stage === 1 ? ROLE.teacher : ROLE.student) : "rgba(15,23,42,0.12)";
      chip(ctx, x, y, bw, bh, "", { fill: on ? rgba(stroke, 0.1) : "#fafafa", stroke, lw: on ? 1.8 : 1.4 });
      text(ctx, n.s, x, y + 0.5, on ? INK : "rgba(20,24,33,0.3)", wide ? 12 : 11.5, "center", 700);
    });
    if (stage === 0 && wide) { const [gx, gy] = pos(0, 3); tag(ctx, T.gt, gx, gy - bh / 2 - 10, ROLE.label, 11, "center", 700); }
    // a pulse along the rows that run in this stage
    if (!F.reduce) {
      const path = (row: 0 | 1, n: number) => Array.from({ length: n }, (_, i) => pos(row, i));
      if (tOn) pulse(ctx, path(0, stage === 1 ? 6 : 7), t, stage === 1 ? FROZEN : ROLE.teacher, bw / 2, bh / 2);
      if (sOn) pulse(ctx, path(1, 6), t + 0.6, stage === 1 ? ROLE.teacher : ROLE.student, bw / 2, bh / 2);
    }
    if (stage === 2) {
      const [lx, ly] = wide ? [w - 20, h - 24] : [w / 2, h - 22];
      tag(ctx, T.latency, lx, ly, ROLE.student, 13, wide ? "right" : "center", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={260} hm={500}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.stage}>
        {T.stages.map((s, i) => <button key={s} type="button" className={stage === i ? "on" : ""} onClick={() => setStage(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 05b · Object-level step: queries gather with their own defect kind    */
/* ------------------------------------------------------------------ */

const KIND_COL = ["#c27300", "#7c3aed", "#0e7fc7", "#0f9d6a", "#e0314f"];
const EB: Bounds = [-2.5, 2.5, -1.6, 1.6];
const EB_NARROW: Bounds = [-1.9, 1.9, -1.65, 1.65];
const PCB_RUN = pcbRun();

export function PcbEmbedFig() {
  const T = cmpFig.embed;
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const A = useRef({ pos: 0, last: 0 });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const dt = clamp(t - A.current.last, 0, 0.1);
    A.current.last = t;
    if (playing) {
      A.current.pos = Math.min(PCB_STEPS, A.current.pos + dt * (F.reduce ? 600 : 40));
      const s = Math.round(A.current.pos);
      if (s !== step) setStep(s);
      if (A.current.pos >= PCB_STEPS) setPlaying(false);
    } else A.current.pos = step;
    const wide = w >= 620;
    const P = wide ? plane(14, 14, w * 0.6 - 14, h - 28, EB) : plane(10, 10, w - 20, h - 150, EB_NARROW);
    const xs = PCB_RUN[step];
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.5);
    // trails from the start
    xs.forEach((x, i) => {
      const k = PCB_STUDENT0[i].kind;
      ctx.save(); ctx.strokeStyle = rgba(KIND_COL[k], 0.35); ctx.lineWidth = 1.4; ctx.beginPath();
      for (let s = 0; s <= step; s += 2) { const p = PCB_RUN[s][i]; if (s === 0) ctx.moveTo(P.X(p[0]), P.Y(p[1])); else ctx.lineTo(P.X(p[0]), P.Y(p[1])); }
      ctx.lineTo(P.X(x[0]), P.Y(x[1])); ctx.stroke(); ctx.restore();
    });
    // the teacher's RoI embeddings: rings that never move
    PCB_TEACHER.forEach((p) => disc(ctx, P.X(p.at[0]), P.Y(p.at[1]), 6, "#ffffff", KIND_COL[p.kind], 2));
    // the student's object queries
    xs.forEach((x, i) => disc(ctx, P.X(x[0]), P.Y(x[1]), 6.5, KIND_COL[PCB_STUDENT0[i].kind], "#ffffff", 1.5));
    ctx.restore();
    // kind names next to each teacher cluster, pushed outward
    for (let k = 0; k < 5; k++) {
      const pts = PCB_TEACHER.filter((p) => p.kind === k), cx = pts.reduce((a, p) => a + p.at[0], 0) / 3, cy = pts.reduce((a, p) => a + p.at[1], 0) / 3;
      const n = Math.hypot(cx, cy), ox = (cx / n) * 0.36, oy = (cy / n) * 0.3, al = cx > 0.3 ? "left" : cx < -0.3 ? "right" : "center";
      if (wide) tag(ctx, T.kinds[k], P.X(cx + ox), P.Y(cy + oy), KIND_COL[k], 12, al, 800);
      else tag(ctx, T.kinds[k], P.X(cx), P.Y(cy + (cy >= 0 ? 0.4 : -0.4)), KIND_COL[k], 12, "center", 800);
    }
    // readouts
    const g = pcbGap(xs), g0 = pcbGap(PCB_RUN[0]);
    const lx = wide ? w * 0.6 + 24 : 16, ly = wide ? 40 : h - 124;
    disc(ctx, lx + 6, ly, 6, "#ffffff", MUTED, 2); tag(ctx, T.teacher, lx + 20, ly, MUTED, 12, "left", 600);
    disc(ctx, lx + 6, ly + 22, 6.5, MUTED, "#ffffff", 1.5); tag(ctx, T.student, lx + 20, ly + 22, MUTED, 12, "left", 600);
    const ry = ly + (wide ? 66 : 54);
    tag(ctx, T.same, lx, ry, INK, 12.5, "left", 700);
    tag(ctx, step === 0 ? g0.same.toFixed(2) : `${g0.same.toFixed(2)} → ${g.same.toFixed(2)}`, lx, ry + 24, COL.win, wide ? 20 : 16, "left", 800);
    const ox = wide ? lx : w / 2 + 6;
    tag(ctx, T.other, ox, wide ? ry + 62 : ry, INK, 12.5, "left", 700);
    tag(ctx, step === 0 ? g0.other.toFixed(2) : `${g0.other.toFixed(2)} → ${g.other.toFixed(2)}`, ox, wide ? ry + 86 : ry + 24, COL.neg, wide ? 20 : 16, "left", 800);
    if (wide) tag(ctx, `${T.step} ${step}`, lx, h - 30, MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={460}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={() => { if (step >= PCB_STEPS) { setStep(0); A.current.pos = 0; } setPlaying((p) => !p); }}>{playing ? T.pause : T.play}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.step} <b>{step}</b></span>
        <input type="range" min={0} max={PCB_STEPS} step={1} value={step} onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06a · Channel scores and the rule that keeps heads the same width     */
/* ------------------------------------------------------------------ */

const QK0 = () => ({ q: CAIT_Q.map((r) => [...r]), k: CAIT_K.map((r) => [...r]) });

export function CaitPruneFig() {
  const T = cmpFig.prune;
  const L = useRef(QK0());
  const [rule, setRule] = useState(1);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, { q, k } = L.current;
    const score = q.map((row, hh) => row.map((v, c) => (v + k[hh][c]) / 2));
    const cut = pruneBy(score, 1, rule === 0 ? "score" : "even");
    const isCut = (hh: number, c: number) => cut.some((x) => x.head === hh && x.ch === c);
    const gx = (hh: number) => (wide ? 70 + hh * (w - 110) / 2 : 40 + hh * (w - 50) / 2), gw = wide ? (w - 110) / 2 - 40 : (w - 50) / 2 - 14;
    const top = 56, base = h - (wide ? 92 : 110), H = base - top;
    const Y = (v: number) => base - v * H;
    // axis ticks
    [0, 0.5, 1].forEach((v) => { seg(ctx, 30, Y(v), w - 14, Y(v), "rgba(15,23,42,0.06)", 1); text(ctx, v.toFixed(1), 24, Y(v), MUTED, 10.5, "right", 500); });
    [0, 1].forEach((hh) => {
      const x0 = gx(hh), slot = gw / 3;
      const kept = [0, 1, 2].filter((c) => !isCut(hh, c)).length;
      tag(ctx, `${T.head} ${hh + 1}`, x0 + gw / 2, top - 30, INK, 13.5, "center", 800);
      tag(ctx, `${T.width} ${kept}`, x0 + gw / 2, base + (wide ? 44 : 46), kept === 2 ? COL.win : COL.neg, 12.5, "center", 800);
      [0, 1, 2].forEach((c) => {
        const cx = x0 + slot * c + slot / 2, gone = isCut(hh, c), a = gone ? 0.25 : 1;
        const bw = wide ? 12 : 8, sw = wide ? 20 : 13;
        ctx.save(); ctx.globalAlpha = a;
        ctx.fillStyle = rgba(ROLE.teacher, 0.75); ctx.fillRect(cx - sw / 2 - bw - 3, Y(q[hh][c]), bw, base - Y(q[hh][c]));
        ctx.fillStyle = rgba("#7c3aed", 0.65); ctx.fillRect(cx + sw / 2 + 3, Y(k[hh][c]), bw, base - Y(k[hh][c]));
        ctx.fillStyle = rgba(INK, 0.75); ctx.fillRect(cx - sw / 2, Y(score[hh][c]), sw, base - Y(score[hh][c]));
        ctx.restore();
        text(ctx, T.q, cx - sw / 2 - bw / 2 - 3, base + 12, rgba(ROLE.teacher, a), 10.5, "center", 700);
        text(ctx, T.k, cx + sw / 2 + bw / 2 + 3, base + 12, rgba("#7c3aed", a), 10.5, "center", 700);
        tag(ctx, score[hh][c].toFixed(2), cx, Y(score[hh][c]) - (F.fresh && hh === 0 && c === 2 ? 26 : 12), gone ? COL.neg : INK, 12.5, "center", 800);
        if (gone) {
          seg(ctx, cx - sw, Y(score[hh][c]) - 2, cx + sw, base, rgba(COL.neg, 0.8), 2.2);
          seg(ctx, cx + sw, Y(score[hh][c]) - 2, cx - sw, base, rgba(COL.neg, 0.8), 2.2);
        }
        // drag the score: Q and K move together
        const hy = Y(score[hh][c]);
        if (F.fresh && hh === 0 && c === 2) { grip(ctx, cx, hy, INK, t, !F.reduce); tag(ctx, T.hint, wide ? cx : x0 + gw / 2, wide ? hy - 46 : top - 10, MUTED, 12, "center", 600); }
        F.add({ id: `s${hh}${c}`, x: cx, y: hy, w: sw + 2 * bw + 16, hh: 28, move: (_px, py) => {
          const target = clamp((base - py) / H, 0.05, 1), d = target - score[hh][c];
          L.current.q[hh][c] = clamp(q[hh][c] + d, 0.02, 1);
          L.current.k[hh][c] = clamp(k[hh][c] + d, 0.02, 1);
          if (!moved) setMoved(true);
        } });
      });
    });
    const widths = [0, 1].map((hh) => [0, 1, 2].filter((c) => !isCut(hh, c)).length);
    const even = widths[0] === widths[1];
    tag(ctx, even ? T.even : T.uneven, w / 2, h - 18, even ? COL.win : COL.neg, wide ? 13 : 12, "center", 800);
    if (wide) tag(ctx, T.legend, 16, 18, MUTED, 11.5, "left", 600);
    else tag(ctx, T.legend, w / 2, h - 40, MUTED, 11.5, "center", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={320} hm={400}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.rule}>
        <span>{T.rule}</span>
        {T.rules.map((s, i) => <button key={s} type="button" className={rule === i ? "on" : ""} onClick={() => setRule(i)}>{s}</button>)}
        {moved ? <button type="button" onClick={() => { L.current = QK0(); setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 06b · The paper's table: parameters barely move, compute halves       */
/* ------------------------------------------------------------------ */

export function CaitTableFig() {
  const T = cmpFig.table;
  const [m, setM] = useState(1);
  const { ref, props } = useFig((ctx, w) => {
    const wide = w >= 620, R = CAIT_TABLE[m];
    const lx = 16, bx = wide ? 150 : 16, bw = (wide ? w - 220 : w - 110) - bx;
    const rows: [string, number, number, string][] = [
      [T.params, R.params[0], R.params[1], "M"],
      [T.flops, R.flops[0], R.flops[1], ""],
    ];
    let y = wide ? 44 : 34;
    rows.forEach(([name, a, b, u]) => {
      tag(ctx, name, lx, wide ? y + 14 : y, INK, 13, "left", 800);
      const yy = wide ? y : y + 16;
      bar(ctx, bx, yy, bw, 13, 1, "rgba(91,100,116,0.45)");
      text(ctx, `${T.orig} ${a}${u}`, bx + bw + 8, yy + 7, MUTED, 12, "left", 600);
      bar(ctx, bx, yy + 17, bw, 13, b / a, rgba(ROLE.teacher, 0.85));
      text(ctx, `CAIT ${b}${u} · ${Math.round((b / a) * 100)}%`, bx + (b / a) * bw + 8, yy + 24, ROLE.teacher, 12, "left", 800);
      y += wide ? 62 : 70;
    });
    tag(ctx, T.speed, lx, wide ? y + 14 : y, INK, 13, "left", 800);
    const yy = wide ? y : y + 16, sMax = 2.2;
    bar(ctx, bx, yy, bw, 13, 1 / sMax, "rgba(91,100,116,0.45)");
    text(ctx, `${T.orig} 1×`, bx + bw / sMax + 8, yy + 7, MUTED, 12, "left", 600);
    bar(ctx, bx, yy + 17, bw, 13, R.speed / sMax, rgba(COL.win, 0.85));
    text(ctx, `CAIT ${R.speed}×`, bx + (R.speed / sMax) * bw + 8, yy + 24, COL.win, 12, "left", 800);
    y += wide ? 66 : 72;
    tag(ctx, `${T.top1} ${R.top1[0]}% → ${R.top1[1]}%`, lx, y, INK, 13, "left", 800);
    if (wide) tag(ctx, T.note, w - 16, y, MUTED, 11.5, "right", 600);
    else T.note.split(". ").forEach((part, k) => tag(ctx, part, lx, y + 24 + k * 18, MUTED, 11.5, "left", 600));
    seg(ctx, bx, 30, bx, (wide ? y - 22 : y - 18), TRACK, 1);
  });
  return (
    <Figure canvasRef={ref} props={props} h={270} hm={330}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.model}>
        <span>{T.model}</span>
        {CAIT_TABLE.map((r, i) => <button key={r.name} type="button" className={m === i ? "on" : ""} onClick={() => setM(i)}>{r.name}</button>)}
      </div>
    </Figure>
  );
}
