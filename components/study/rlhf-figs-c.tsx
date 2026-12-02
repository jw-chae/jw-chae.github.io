"use client";

/** RLHF essay figures for 07 (a GRPO group and its advantages, GRPO trained with a rule or the reward model, the harder
 *  question where longer working pays) and 08 (what each method keeps in memory, where each lands on the toy). */

import { useMemo, useRef, useState } from "react";
import { INK, MUTED, clamp, disc, fmt, grip, rgba, seg, tag, text, textWidth, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { rlhfFig } from "./rlhf-essay-copy";
import {
  BYTES_FROZEN, BYTES_TRAIN, CORRECT, GOLD, GRPO_RUNS, GRPO_STEPS, LANDINGS, METHOD_SLOTS, PARAMS_B, PATH, PI_REF, PI_RULE, P_CORRECT_REF, RH,
  SLOT_TRAINED, THINK_LEN, THINK_P, THINK_REF, THINK_RUN, THINK_STEPS, ACC_RULE, dot, groupAdv, groupsFrom, kl, memGB, pSame, ruleR,
} from "./rlhf-essay-math";
import { AC, C, bars, box, chartFrame, clockStep, newClock, sgn, trace, traceY, wrapTag } from "./rlhf-figkit";

const NAMES = rlhfFig.names;
const pc = (v: number) => `${Math.round(v * 100)}%`;

/** Play/scrub state shared by the step-through figures in this file. */
function usePlayer(max: number, speed: number) {
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(newClock());
  const tick = (t: number) => {
    const c = clock.current, { s, ended } = clockStep(c, t, speed, max, k), cur = Math.floor(s);
    if (ended) { setPlaying(false); setK(max); } else if (c.on && cur !== k) setK(cur);
    return cur;
  };
  const play = () => {
    const c = clock.current;
    if (playing) { c.want = false; c.on = false; setPlaying(false); return; }
    c.from = k >= max ? 0 : k; c.want = true; c.on = false;
    if (k >= max) setK(0);
    setPlaying(true);
  };
  const scrub = (v: number) => { clock.current.want = false; clock.current.on = false; setPlaying(false); setK(v); };
  return { k, playing, tick, play, scrub };
}

/* ------------------------------------------------------------------ */
/* 07a · One group: reward, mean, std, advantage                        */
/* ------------------------------------------------------------------ */

const GS = [4, 8, 16];

export function GroupFig() {
  const T = rlhfFig.group;
  const [gi, setGi] = useState(1);
  const [pol, setPol] = useState(0);
  const [idx, setIdx] = useState(0);
  const G = GS[gi];
  const pool = useMemo(() => groupsFrom(pol === 0 ? PI_REF : PI_RULE, G, 40, 5 + pol * 100), [G, pol]);
  const { ref, props } = useFig((ctx, w) => {
    const wide = w >= 620, grp = pool[idx % pool.length];
    const r = grp.map(ruleR), { mean, sd, adv } = groupAdv(r);
    const perRow = wide ? G : Math.min(G, 8), rows = Math.ceil(G / perRow);
    const x0 = wide ? 24 : 10, cw = (w - x0 * 2) / perRow, rowH = wide ? 190 : 176;
    tag(ctx, `${T.head} G = ${G}`, x0, 18, INK, 13, "left", 800);
    grp.forEach((y, i) => {
      const row = Math.floor(i / perRow), col = i % perRow, cx = x0 + cw * (col + 0.5), top = 40 + row * rowH;
      const bwid = Math.min(58, cw - 6);
      box(ctx, cx - bwid / 2, top, bwid, 34, rgba(AC[y], 0.85), null, 1, 7);
      const parts = NAMES[y].split(" ");
      if (textWidth(ctx, NAMES[y], 11, 700) < bwid - 6) text(ctx, NAMES[y], cx, top + 17, "#ffffff", 11, "center", 700);
      else { text(ctx, parts[0], cx, top + 11, "#ffffff", 10.5, "center", 700); text(ctx, parts.slice(1).join(" "), cx, top + 24, "#ffffff", 10.5, "center", 700); }
      tag(ctx, `${r[i]}`, cx, top + 50, r[i] ? C.good : C.bad, 13, "center", 800);
      // advantage bar around a baseline
      const by = top + 112, a = adv[i], bh = clamp(Math.abs(a), 0, 2.6) * 17;
      seg(ctx, cx - cw / 2 + 3, by, cx + cw / 2 - 3, by, "rgba(15,23,42,0.25)", 1);
      if (Math.abs(a) > 1e-9) {
        ctx.save(); ctx.fillStyle = rgba(a > 0 ? C.good : C.bad, 0.7); ctx.fillRect(cx - Math.min(9, cw / 4), a > 0 ? by - bh : by, Math.min(18, cw / 2), bh); ctx.restore();
      }
      if (G <= 8 || wide) tag(ctx, sgn(a, wide && G <= 8 ? 2 : 1), cx, a >= 0 ? by - bh - 10 : by + bh + 10, a > 1e-9 ? C.good : a < -1e-9 ? C.bad : MUTED, wide ? 11.5 : 10.5, "center", 700);
    });
    const ry = 40 + rows * rowH + (wide ? -8 : 0);
    const allSame = sd < 1e-9;
    tag(ctx, `${T.mean} ${fmt(mean, 3)} · ${T.sd} ${fmt(sd, 3)}`, x0, ry, INK, wide ? 13.5 : 12.5, "left", 800);
    if (allSame) tag(ctx, T.nothing, x0, ry + 24, C.bad, wide ? 13 : 12, "left", 800);
    const pcor = pol === 0 ? P_CORRECT_REF : ACC_RULE;
    tag(ctx, `${T.acc} ${pc(pcor)} · ${T.same} ${pSame(pcor, G) < 0.001 ? T.tiny : `${(pSame(pcor, G) * 100).toFixed(1)}%`}`, x0, ry + (allSame ? 48 : 24), MUTED, wide ? 12.5 : 11.5, "left", 700);
  });
  const mobileRows = Math.ceil(G / Math.min(G, 8));
  return (
    <Figure canvasRef={ref} props={props} h={290} hm={mobileRows > 1 ? 450 : 320}>
      <div className="ad-ctl ad-seg" role="group" aria-label="G">
        <span>G</span>
        {GS.map((g, i) => <button key={g} type="button" className={gi === i ? "on" : ""} onClick={() => { setGi(i); setIdx(0); }}>{g}</button>)}
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.policy}>
        <span>{T.policy}</span>
        {T.policies.map((n, i) => <button key={n} type="button" className={pol === i ? "on" : ""} onClick={() => { setPol(i); setIdx(0); }}>{n}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" onClick={() => setIdx((v) => v + 1)}>{T.again}</button></div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07b · GRPO with a rule vs with the reward model                      */
/* ------------------------------------------------------------------ */

export function GrpoFig() {
  const T = rlhfFig.grpo;
  const [src, setSrc] = useState(0);
  const P = usePlayer(GRPO_STEPS, 30);
  const { ref, props } = useFig((ctx, w, h, t) => {
    const wide = w >= 620, cur = P.tick(t), run = GRPO_RUNS[src], st = run[cur];
    const bx = wide ? 20 : 10, bw = wide ? w * 0.52 - 24 : w - 20, by = 74, bh = wide ? h - by - 56 : 160;
    tag(ctx, `${T.step} ${cur} / ${GRPO_STEPS}`, bx, 18, INK, 13, "left", 800);
    // this step's group
    tag(ctx, T.groupNow, bx, 44, MUTED, 11.5, "left", 600);
    const gx0 = bx + (wide ? 118 : 96);
    st.group.forEach((y, i) => {
      const x = gx0 + i * (wide ? 20 : 18), a = st.adv[i];
      disc(ctx, x, 44, 7, AC[y]);
      if (Math.abs(a) > 1e-9) tag(ctx, a > 0 ? "+" : "−", x, 58, a > 0 ? C.good : C.bad, 11, "center", 800);
    });
    bars(ctx, bx, by, bw, bh, st.pi, { names: NAMES, ref: PI_REF, vmax: 1 });
    // traces
    const gx = wide ? w * 0.57 + 30 : 40, gy = wide ? 40 : by + bh + 70, gw = wide ? w - gx - 52 : w - 84, gh = wide ? 150 : 110;
    const lo = -0.5, hi = 2.2;
    chartFrame(ctx, gx, gy, gw, gh, [0, 1, 2], lo, hi, (v) => `${v}`);
    trace(ctx, gx, gy, gw, gh, run.map((q) => dot(q.pi, CORRECT)), 0, 1, rgba(C.good, 0.9), 2, cur);
    [0, 0.5, 1].forEach((v) => tag(ctx, pc(v), gx + gw + 6, traceY(gy, gh, v, 0, 1), C.good, 10.5, "left", 600));
    trace(ctx, gx, gy, gw, gh, run.map((q) => dot(q.pi, GOLD)), lo, hi, C.gold, 2.4, cur);
    trace(ctx, gx, gy, gw, gh, run.map((q) => dot(q.pi, RH)), lo, hi, C.proxy, 2, cur, [5, 3]);
    if (wide) {
      tag(ctx, T.accLine, gx, gy - 14, C.good, 11.5, "left", 700);
      tag(ctx, T.goldLine, gx + 130, gy - 14, C.gold, 11.5, "left", 700);
      tag(ctx, T.proxyLine, gx + 210, gy - 14, C.proxy, 11.5, "left", 700);
    } else {
      tag(ctx, T.goldLine, gx - 28, gy - 30, C.gold, 11.5, "left", 700);
      tag(ctx, T.proxyLine, gx + 50, gy - 30, C.proxy, 11.5, "left", 700);
      tag(ctx, T.accLine, gx - 28, gy - 12, C.good, 11.5, "left", 700);
    }
    const acc = dot(st.pi, CORRECT), gold = dot(st.pi, GOLD), prox = dot(st.pi, RH);
    const ry = gy + gh + 30, rx = wide ? gx : 12;
    tag(ctx, `${T.acc} ${pc(acc)} · ${T.gold} ${fmt(gold, 2)} · ${T.proxy} ${fmt(prox, 2)} · KL ${fmt(kl(st.pi, PI_REF), 2)}`, rx, ry, INK, wide ? 12.5 : 11.5, "left", 800);
    wrapTag(ctx, T.notes[src], rx, ry + 26, wide ? gw : w - 24, MUTED, wide ? 12 : 11.5, wide ? 17 : 15, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={540}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.source}>
        <span>{T.source}</span>
        {T.sources.map((n, i) => <button key={n} type="button" className={src === i ? "on" : ""} onClick={() => { P.scrub(0); setSrc(i); }}>{n}</button>)}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" className={P.playing ? "on" : ""} onClick={P.play}>{P.playing ? T.pause : T.play}</button></div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.step} <b>{P.k}</b></span>
        <input type="range" min={0} max={GRPO_STEPS} step={1} value={P.k} onChange={(e) => P.scrub(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07c · A harder question: the rule pays for working that gets it right */
/* ------------------------------------------------------------------ */

export function ThinkFig() {
  const T = rlhfFig.think;
  const P = usePlayer(THINK_STEPS, 40);
  const { ref, props } = useFig((ctx, w, h, t) => {
    const wide = w >= 620, cur = P.tick(t), st = THINK_RUN[cur];
    const cols = ["#0e7fc7", "#0f9d6a", "#7c3aed", "#c27300"];
    const bx = wide ? 20 : 10, bw = wide ? w * 0.5 - 24 : w - 20, by = 56, bh = wide ? h - by - 86 : 150;
    tag(ctx, `${T.step} ${cur} / ${THINK_STEPS}`, bx, 18, INK, 13, "left", 800);
    const xs = bars(ctx, bx, by, bw, bh, st.pi, { names: T.ways, ref: THINK_REF, vmax: 1, colors: cols });
    xs.forEach((x, i) => {
      if (wide) tag(ctx, `${T.right} ${pc(THINK_P[i])} · ${THINK_LEN[i]}${T.tok}`, x, by + bh + 50, MUTED, 11, "center", 600);
      else { tag(ctx, `${T.right} ${pc(THINK_P[i])}`, x, by + bh + 48, MUTED, 10.5, "center", 600); tag(ctx, `${THINK_LEN[i]}${T.tok}`, x, by + bh + 62, MUTED, 10.5, "center", 600); }
    });
    const gx = wide ? w * 0.55 + 40 : 44, gy = wide ? 40 : by + bh + 112, gw = wide ? w - gx - 52 : w - 88, gh = wide ? 140 : 100;
    chartFrame(ctx, gx, gy, gw, gh, [0, 20, 40], 0, 45, (v) => `${v}`);
    trace(ctx, gx, gy, gw, gh, THINK_RUN.map((q) => q.len), 0, 45, INK, 2.4, cur);
    trace(ctx, gx, gy, gw, gh, THINK_RUN.map((q) => q.acc), 0, 1, C.good, 2, cur);
    [0, 0.5, 1].forEach((v) => tag(ctx, pc(v), gx + gw + 6, traceY(gy, gh, v, 0, 1), C.good, 10.5, "left", 600));
    if (wide) { tag(ctx, T.lenLine, gx, gy - 14, INK, 11.5, "left", 700); tag(ctx, T.accLine, gx + 170, gy - 14, C.good, 11.5, "left", 700); }
    else { tag(ctx, T.lenLine, gx - 30, gy - 28, INK, 11.5, "left", 700); tag(ctx, T.accLine, gx - 30, gy - 12, C.good, 11.5, "left", 700); }
    const ry = gy + gh + 30, rx = wide ? gx : 12;
    tag(ctx, `${T.len} ${st.len.toFixed(1)}${T.tok} · ${T.acc} ${pc(st.acc)}`, rx, ry, INK, wide ? 13 : 12, "left", 800);
    wrapTag(ctx, T.note, rx, ry + 26, wide ? gw : w - 24, MUTED, wide ? 12 : 11.5, wide ? 17 : 15, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={530}>
      <div className="ad-ctl ad-seg"><button type="button" className={P.playing ? "on" : ""} onClick={P.play}>{P.playing ? T.pause : T.play}</button></div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.step} <b>{P.k}</b></span>
        <input type="range" min={0} max={THINK_STEPS} step={1} value={P.k} onChange={(e) => P.scrub(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08a · What each method keeps in memory                              */
/* ------------------------------------------------------------------ */

export function NeedsFig() {
  const T = rlhfFig.needs;
  const [m, setM] = useState(0);
  const anim = useRef({ v: memGB(0), t: 0 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620, slots = METHOD_SLOTS[m], a = anim.current;
    const dt = Math.min(0.05, t - a.t); a.t = t;
    a.v += clamp(memGB(m) - a.v, -dt * 400, dt * 400);
    if (f.reduce) a.v = memGB(m);
    const cols = [INK, MUTED, C.proxy, "#2a6fd6"];
    const per = wide ? 4 : 2, gap = 10, x0 = wide ? 16 : 10, sw = (w - x0 * 2 - gap * (per - 1)) / per, sh = wide ? 86 : 78;
    for (let k = 0; k < 4; k++) {
      const on = slots[k] === 1, row = Math.floor(k / per), col = k % per, x = x0 + col * (sw + gap), y = 14 + row * (sh + gap);
      box(ctx, x, y, sw, sh, on ? rgba(cols[k], 0.08) : "#ffffff", on ? cols[k] : "rgba(15,23,42,0.15)", on ? 1.8 : 1, 10);
      tag(ctx, T.slots[k], x + 10, y + 17, on ? cols[k] : "rgba(107,114,128,0.6)", wide ? 13 : 12, "left", 800);
      wrapTag(ctx, T.slotWhat[k], x + 10, y + 38, sw - 18, on ? INK : "rgba(107,114,128,0.5)", wide ? 11.5 : 11, 15, 600);
      if (on) tag(ctx, SLOT_TRAINED[k] ? T.trained : T.frozen, x + sw - 10, y + 17, SLOT_TRAINED[k] ? C.bad : MUTED, 11, "right", 800);
      else tag(ctx, T.none, x + sw - 10, y + 17, "rgba(107,114,128,0.6)", 11, "right", 700);
    }
    const rowsH = (wide ? 1 : 2) * (sh + gap) + 14;
    // data and sampling
    const dy = rowsH + 18;
    tag(ctx, `${T.dataHead} ${T.data[m]}`, x0, dy, INK, wide ? 13 : 12, "left", 700);
    tag(ctx, `${T.sampleHead} ${T.sample[m]}`, x0, dy + 24, INK, wide ? 13 : 12, "left", 700);
    // memory bar
    const my = dy + 58, mw = w - x0 * 2, max = 260, sc = mw / max;
    tag(ctx, `${T.memHead}`, x0, my, MUTED, 12, "left", 700);
    let cx = x0;
    for (let k = 0; k < 4; k++) {
      if (!slots[k]) continue;
      const gb = PARAMS_B * (SLOT_TRAINED[k] ? BYTES_TRAIN : BYTES_FROZEN), ww = gb * sc;
      box(ctx, cx, my + 14, Math.max(2, ww - 2), 26, rgba(cols[k], 0.75), null, 1, 4);
      if (ww > 70) text(ctx, `${T.slots[k]} ${gb}`, cx + ww / 2, my + 27, "#ffffff", 11, "center", 700);
      cx += ww;
    }
    seg(ctx, x0 + a.v * sc, my + 8, x0 + a.v * sc, my + 46, INK, 1.4);
    tag(ctx, `${Math.round(a.v)} GB`, Math.min(x0 + a.v * sc + 8, w - 70), my + 58, INK, wide ? 16 : 14, "left", 800);
    wrapTag(ctx, T.memNote, x0, my + 84, w - x0 * 2, MUTED, wide ? 12 : 11.5, wide ? 17 : 15, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={410}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.method}>
        <span>{T.method}</span>
        {T.methods.map((n, i) => <button key={n} type="button" className={m === i ? "on" : ""} onClick={() => setM(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08b · Where each method lands on the toy                             */
/* ------------------------------------------------------------------ */

export function LandFig() {
  const T = rlhfFig.land;
  const [sel, setSel] = useState(3);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const gx = wide ? 56 : 40, gy = 26, gw = wide ? w * 0.58 - 70 : w - 56, gh = wide ? h - 80 : 220;
    const kmax = 1.9, lo = -0.2, hi = 1.6;
    const X = (k: number) => gx + (k / kmax) * gw, Y = (v: number) => traceY(gy, gh, v, lo, hi);
    chartFrame(ctx, gx, gy, gw, gh, [0, 0.5, 1, 1.5], lo, hi, (v) => `${v}`);
    [0, 0.5, 1, 1.5].forEach((k) => tag(ctx, k.toFixed(1), X(k), gy + gh + 14, MUTED, 11, "center", 600));
    tag(ctx, T.xAxis, gx + gw, gy + gh + 32, MUTED, 11, "right", 600);
    tag(ctx, T.yAxis, gx + 4, gy - 12, C.gold, 11.5, "left", 700);
    ctx.save(); ctx.strokeStyle = rgba(C.gold, 0.25); ctx.lineWidth = 2; ctx.beginPath();
    PATH.forEach((q, i) => { if (i === 0) ctx.moveTo(X(q.kl), Y(q.gold)); else ctx.lineTo(X(q.kl), Y(q.gold)); }); ctx.stroke(); ctx.restore();
    tag(ctx, T.pathLabel, X(1.25), Y(0.62), rgba(C.gold, 0.6), 11, "left", 600);
    disc(ctx, X(0), Y(0), 5, MUTED);
    tag(ctx, "π_ref", X(0) + 8, Y(0) + 12, MUTED, 11.5, "left", 700);
    const cols = [C.proxy, "#0e7fc7", AC[2], C.good];
    const offs: [number, number, CanvasTextAlign][] = [[-10, -16, "right"], [10, 16, "left"], [-8, -16, "right"], [10, -14, "left"]];
    LANDINGS.slice(0, 4).forEach((L, i) => {
      const x = X(L.kl), y = Y(L.gold), on = sel === i;
      if (on) grip(ctx, x, y, cols[i], t, false);
      disc(ctx, x, y, on ? 8 : 6, cols[i], "#ffffff", 1.5);
      tag(ctx, T.methods[i], x + offs[i][0], y + offs[i][1], cols[i], wide ? 12 : 11, offs[i][2], 800);
      f.add({ id: `m${i}`, x, y, r: 16, tap: () => setSel(i) });
    });
    const L = LANDINGS[sel];
    const rx = wide ? w * 0.6 + 6 : 12, ry = wide ? 30 : gy + gh + 54;
    tag(ctx, T.methods[sel], rx, ry, cols[sel], 14, "left", 800);
    tag(ctx, `KL ${fmt(L.kl, 2)} · ${T.acc} ${pc(L.acc)} · ${T.gold} ${fmt(L.gold, 2)}`, rx, ry + 24, INK, wide ? 12.5 : 12, "left", 700);
    bars(ctx, rx + 4, ry + 56, (wide ? w - rx - 20 : w - 24), wide ? 150 : 120, L.pi, { names: NAMES, vmax: 1, ref: PI_REF, nameSize: 11 });
    wrapTag(ctx, T.notes[sel], rx, ry + (wide ? 262 : 230), wide ? w - rx - 16 : w - 24, MUTED, wide ? 12 : 11.5, wide ? 17 : 15, 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={560}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.pick}>
        {T.methods.map((n, i) => <button key={n} type="button" className={sel === i ? "on" : ""} onClick={() => setSel(i)}>{n}</button>)}
      </div>
    </Figure>
  );
}

