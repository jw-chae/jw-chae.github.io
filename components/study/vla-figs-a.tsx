"use client";

/** VLA essay figures for 01 (the policy loop, behavior cloning), 02 (two demonstrations, the MSE bowl, rollouts) and 03 (action tokens). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, clipTo, disc, fmt, grip, lerp, paper, plane, rgba, seg, tag, text, textWidth, vec, type Bounds, type Plane } from "./fig-kit";
import { Figure } from "./fig-frame";
import type { Ctx } from "./kit";
import { vlaFig } from "./vla-essay-copy";
import {
  A_MEAN, A_OVER, A_UNDER, BINS, BIN_HI, BIN_LO, BIN_STEPS, BRANCH, BRANCH_AT, HZ, LEFT, MEAN_RUN, MSE_FLOOR, OVER, PAIRS, PRED0, RIGHT, RIGHT_RUN, START, UNDER,
  binCenter, binOf, binWidth, mseVsDemos, positions, repeatPath, type P,
} from "./vla-math";
import { C, along, arrowPx, box, cameraFrame, drawTable, gripper, newClock, path, sg, tableIn, tick, useTableFig, wrapTag, xMark, type TL } from "./vla-figkit";

const NAMES = vlaFig.names;
const GRIP = vlaFig.grip;
const REACH = OVER.steps.findIndex((s) => s.a.g === 1);   // the step that closes on the left bowl

/** A small (Δx, Δy) plane with one action arrow, for readouts. */
function actionDial(ctx: Ctx, x: number, y: number, s: number, a: { dx: number; dy: number } | null, color: string) {
  const B: Bounds = [-2.6, 2.6, -2.6, 2.6], P = plane(x, y, s, s, B);
  ctx.save(); clipTo(ctx, P); paper(ctx, P, 1); ctx.restore();
  ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.18)"; ctx.lineWidth = 1; ctx.strokeRect(P.X(-2.6), P.Y(2.6), 5.2 * P.k, 5.2 * P.k); ctx.restore();
  if (a && Math.hypot(a.dx, a.dy) > 0.01) vec(ctx, P, [0, 0], [a.dx, a.dy], color, 3);
  else disc(ctx, P.X(0), P.Y(0), 3.5, color, null);
  tag(ctx, "Δx", P.X(2.6) - 2, P.Y(0) + 10, MUTED, 11, "right", 600);
  tag(ctx, "Δy", P.X(0) + 5, P.Y(2.6) + 9, MUTED, 11, "left", 600);
}

/* ------------------------------------------------------------------ */
/* 01a · The loop: one picture and one sentence in, one small move out  */
/* ------------------------------------------------------------------ */

export function LoopFig() {
  const T = vlaFig.loop;
  const [task, setTask] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(newClock());
  const run = task === 0 ? OVER : RIGHT_RUN;
  const N = run.steps.length;
  const { ref, props } = useTableFig((ctx, w, h, t) => {
    const pts = positions(run);
    const { s, ended } = tick(clock.current, t, 4, N, step);
    if (ended) { setPlaying(false); setStep(N); }
    else if (clock.current.on && Math.floor(s) !== step) setStep(Math.floor(s));
    const wide = w >= 620, on = clock.current.on;
    const L = wide ? tableIn(16, 40, w * 0.6 - 30, h - 56) : tableIn(10, 34, w - 20, (w - 20) / 1.5);
    const cur = Math.min(N, Math.floor(s)), frac = s - cur;
    const grasp = run.steps.findIndex((st) => st.a.g === 1);
    const here = along(pts, s), held = cur > grasp;
    const bowlNow: P = held ? here : task === 0 ? LEFT : RIGHT;
    const a = cur < N ? run.steps[cur].a : null;
    const gPrev = cur > 0 ? run.steps[cur - 1].a.g : 0, gNow = a ? lerp(gPrev, a.g, on ? frac : 0) : gPrev;
    const flash = on ? Math.max(0, 1 - frac * 3) : 0;
    const objs = { left: task === 0 ? bowlNow : LEFT, right: task === 1 ? bowlNow : RIGHT };

    drawTable(ctx, L, { names: NAMES, ...objs });
    cameraFrame(ctx, L, flash, T.cam);
    path(ctx, L, [...pts.slice(0, cur + 1), here], "rgba(31,36,48,0.3)", 1.6);
    if (a && Math.hypot(a.dx, a.dy) > 0.01) {
      const from = pts[cur], to: P = [from[0] + a.dx, from[1] + a.dy];
      gripper(ctx, L, to, a.g, C.out, 0.28);
      arrowPx(ctx, L.X(from[0]), L.Y(from[1]), L.X(to[0]), L.Y(to[1]), C.out, 2.8);
    }
    gripper(ctx, L, here, gNow);

    const aText = a ? `(${sg(a.dx)}, ${sg(a.dy)}, ${GRIP[a.g]})` : T.done;
    const stepText = `${T.step} ${cur} / ${N} · ${fmt(cur / HZ, 1)}${vlaFig.sec}`;
    if (wide) {
      const x0 = w * 0.6 + 6, pw = w - x0 - 16;
      // the picture the model gets: the same table, small
      const TH = tableIn(x0, 34, 150, 100);
      drawTable(ctx, TH, objs);
      cameraFrame(ctx, TH, flash);
      gripper(ctx, TH, here, gNow, INK);
      tag(ctx, "o_t", TH.x + 2, TH.y + TH.h + 16, C.cam, 12.5, "left", 800);
      // the instruction
      const ix = TH.x + TH.w + 18, iw = x0 + pw - ix;
      tag(ctx, T.instrTag, ix, 44, C.cam, 12.5, "left", 700);
      box(ctx, ix, 58, iw, 52, "rgba(124,58,237,0.06)", rgba(C.cam, 0.6), 1.2);
      wrapTag(ctx, `"${T.instr[task]}"`, ix + 10, 76, iw - 20, INK, 13, 18, 700);
      // into the model
      const by = 184;
      arrowPx(ctx, TH.x + TH.w / 2 + 30, TH.y + TH.h + 6, TH.x + TH.w / 2 + 30, by - 4, rgba(C.cam, 0.7), 1.6);
      arrowPx(ctx, ix + iw / 2, 114, ix + iw / 2, by - 4, rgba(C.cam, 0.7), 1.6);
      box(ctx, x0, by, pw, 38, "rgba(31,36,48,0.05)", "rgba(31,36,48,0.4)", 1.3);
      text(ctx, T.model, x0 + pw / 2, by + 19, INK, 14, "center", 800);
      arrowPx(ctx, x0 + 55, by + 40, x0 + 55, by + 64, rgba(C.out, 0.8), 1.8);
      // out comes one action
      actionDial(ctx, x0, by + 68, 110, a, C.out);
      const tx = x0 + 128;
      tag(ctx, `${T.out} = (Δx, Δy, ${T.gripName})`, tx, by + 86, MUTED, 12.5, "left", 600);
      tag(ctx, aText, tx, by + 114, C.out, a ? 19 : 14, "left", 800);
      tag(ctx, stepText, tx, by + 146, INK, 13, "left", 700);
      wrapTag(ctx, T.again, tx, by + 172, x0 + pw - tx, MUTED, 12, 17, 600);
    } else {
      const y0 = L.y + L.h + 22;
      tag(ctx, `${T.instrTag}  "${T.instr[task]}"`, 12, y0, C.cam, 12.5, "left", 700);
      tag(ctx, `${T.model}  →  ${T.out}`, 12, y0 + 26, INK, 12.5, "left", 700);
      actionDial(ctx, 12, y0 + 42, 96, a, C.out);
      const tx = 124;
      tag(ctx, `(Δx, Δy, ${T.gripName})`, tx, y0 + 56, MUTED, 12, "left", 600);
      tag(ctx, aText, tx, y0 + 80, C.out, a ? 16 : 12.5, "left", 800);
      tag(ctx, stepText, tx, y0 + 106, INK, 12.5, "left", 700);
      wrapTag(ctx, T.again, tx, y0 + 128, w - tx - 10, MUTED, 11.5, 16, 600);
    }
  });
  const play = () => {
    const c = clock.current;
    if (playing) { c.want = false; setPlaying(false); return; }
    c.from = step >= N ? 0 : step; c.want = true; c.on = false;
    if (step >= N) setStep(0);
    setPlaying(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={445}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.task}>
        <span>{T.task}</span>
        {T.tasks.map((n, i) => (
          <button key={n} type="button" className={task === i ? "on" : ""} onClick={() => { clock.current.want = false; setPlaying(false); setTask(i); setStep(0); }}>{n}</button>
        ))}
      </div>
      <div className="ad-ctl ad-seg"><button type="button" className={playing ? "on" : ""} onClick={play}>{playing ? T.pause : T.play}</button></div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.step} <b>{step}</b></span>
        <input type="range" min={0} max={N} step={1} value={step} onChange={(e) => { clock.current.want = false; setPlaying(false); setStep(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b · Behavior cloning: the loss is the square on the gap            */
/* ------------------------------------------------------------------ */

const LOSS_B: Bounds = [-2.7, 0.4, -1.05, 1.05];
const A0: P = [OVER.steps[0].a.dx, OVER.steps[0].a.dy];   // the demonstrator's first answer, 2 cm to the left

export function LossFig() {
  const T = vlaFig.loss;
  const pr = useRef<P>([PRED0.dx, PRED0.dy]);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useTableFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const L = wide ? tableIn(16, 44, w * 0.32 - 16, h - 64) : tableIn(10, 36, w - 20, 118);
    const P = wide ? plane(w * 0.34, 16, w * 0.42, h - 32, LOSS_B) : plane(10, L.y + L.h + 14, w - 20, h - (L.y + L.h + 14) - 92, LOSS_B);
    // one demonstration, 37 pairs
    tag(ctx, T.pairs, L.x, L.y - 18, C.gt, wide ? 12.5 : 12, "left", 700);
    drawTable(ctx, L, { names: wide ? NAMES : undefined });
    const pts = positions(OVER);
    path(ctx, L, pts, rgba(C.gt, 0.35), 1.4);
    pts.slice(0, PAIRS).forEach((q, i) => disc(ctx, L.X(q[0]), L.Y(q[1]), i === 0 ? 4.5 : 2.4, rgba(C.gt, i === 0 ? 1 : 0.65)));
    disc(ctx, L.X(START[0]), L.Y(START[1]), 9, null, C.cam, 1.6);
    tag(ctx, T.first, L.X(START[0]), L.Y(START[1]) - 17, C.cam, 12, "right", 700);
    if (wide) seg(ctx, L.X(START[0]) + 10, L.Y(START[1]), P.X(LOSS_B[0]), P.Y(0), rgba(C.cam, 0.25), 1, [4, 4]);

    // the action plane of the first picture
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.5); ctx.restore();
    tag(ctx, T.plane, P.X(LOSS_B[0]) + 4, P.Y(1.05) + 12, MUTED, 12, "left", 600);
    tag(ctx, "Δx", P.X(LOSS_B[0]) + 4, P.Y(0) + 12, MUTED, 11.5, "left", 600);
    const A: P = A0, Q = pr.current, gx = A[0] - Q[0], gy = A[1] - Q[1], e2 = gx * gx + gy * gy;
    if (e2 > 1e-4) {
      // the square on the gap: its area is the loss
      let nx = -gy, ny = gx;
      if (ny < 0 || (Math.abs(ny) < 1e-9 && nx < 0)) { nx = -nx; ny = -ny; }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(P.X(Q[0]), P.Y(Q[1])); ctx.lineTo(P.X(A[0]), P.Y(A[1])); ctx.lineTo(P.X(A[0] + nx), P.Y(A[1] + ny)); ctx.lineTo(P.X(Q[0] + nx), P.Y(Q[1] + ny));
      ctx.closePath();
      ctx.fillStyle = rgba(C.out, 0.16); ctx.fill();
      ctx.strokeStyle = rgba(C.out, 0.55); ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
      seg(ctx, P.X(Q[0]), P.Y(Q[1]), P.X(A[0]), P.Y(Q[1]), MUTED, 1, [3, 3]);
      seg(ctx, P.X(A[0]), P.Y(Q[1]), P.X(A[0]), P.Y(A[1]), MUTED, 1, [3, 3]);
    }
    vec(ctx, P, [0, 0], A, C.gt, 3.4);
    vec(ctx, P, [0, 0], Q, C.out, 3.4);
    tag(ctx, `${T.demo} (${sg(A[0])}, ${sg(A[1])})`, P.X(A[0] / 2), P.Y(0) + (Q[1] < -0.12 ? -16 : 18), C.gt, 12.5, "center", 700);
    const qx = P.X(Q[0]), qy = P.Y(Q[1]);
    tag(ctx, `${T.pred} (${sg(Q[0])}, ${sg(Q[1])})`, qx + 14, qy + (Q[1] >= 0 ? -20 : 20), C.out, 12.5, "left", 700);
    grip(ctx, qx, qy, C.out, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, qx + 14, qy + (Q[1] >= 0 ? -42 : 42), rgba(C.out, 0.9), 12, "left", 600);
    f.add({ id: "q", x: qx, y: qy, move: (px, py) => {
      let u = clamp(P.U(px), -2.62, 0.3), v = clamp(P.V(py), -0.98, 0.98);
      if (Math.hypot(u - A0[0], v - A0[1]) < 0.05) { u = A0[0]; v = A0[1]; }
      pr.current = [u, v];
      if (!moved) setMoved(true);
    } });

    // readout
    const rx = wide ? w * 0.78 + 4 : 14, ry = wide ? 70 : h - 74;
    tag(ctx, T.loss, rx, ry, MUTED, 13, "left", 700);
    tag(ctx, fmt(e2, 2), wide ? rx : rx + 50, wide ? ry + 34 : ry, C.out, wide ? 32 : 24, "left", 800);
    const legs = `= ${fmt(Math.abs(gx), 2)}² + ${fmt(Math.abs(gy), 2)}²`;
    tag(ctx, "‖â − a*‖²", rx, wide ? ry + 74 : ry + 28, INK, 13, "left", 700);
    tag(ctx, legs, wide ? rx : rx + 82, wide ? ry + 98 : ry + 28, INK, 13, "left", 600);
    if (wide) {
      box(ctx, rx, ry + 128, 16, 16, rgba(C.out, 0.16), rgba(C.out, 0.55), 1.2, 2);
      tag(ctx, T.area, rx + 24, ry + 136, MUTED, 12.5, "left", 600);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={340} hm={480}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { pr.current = [PRED0.dx, PRED0.dy]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02a · Two answers for one picture: the bowl of the squared error     */
/* ------------------------------------------------------------------ */

const MSE_B: Bounds = [-2.95, 0.25, -1.7, 1.7];
const MSE_START: P = [-2.3, 0.8];
const RINGS = [1.6, 2.0, 2.88, 4.0];

/** The two demonstrations around the 뚝배기, up to the moment they close on the bowl. */
function drawDemos(ctx: Ctx, L: TL, alpha = 1) {
  path(ctx, L, positions(OVER).slice(0, REACH + 1), rgba(C.gt, 0.85 * alpha), 2);
  path(ctx, L, positions(UNDER).slice(0, REACH + 1), rgba(C.gt, 0.85 * alpha), 2, [6, 5]);
}

function forkDot(ctx: Ctx, L: TL, label?: string) {
  disc(ctx, L.X(BRANCH[0]), L.Y(BRANCH[1]), 5, C.cam, "#ffffff", 1.4);
  if (label) tag(ctx, label, L.X(BRANCH[0]) + 9, L.Y(BRANCH[1]) - 13, C.cam, 12, "left", 700);
}

export function MseFig() {
  const T = vlaFig.mse;
  const ah = useRef<P>([...MSE_START]);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useTableFig((ctx, w, h, t, f) => {
    const wide = w >= 620;
    const L = wide ? tableIn(16, 30, w * 0.47 - 16, h * 0.64) : tableIn(10, 30, w - 20, (w - 20) / 1.5);
    const P: Plane = wide ? plane(w * 0.5, 14, w * 0.5 - 16, h - 28, MSE_B) : plane(10, L.y + L.h + 26, w - 20, h - (L.y + L.h + 26) - 86, MSE_B);
    const a = ah.current, act = { dx: a[0], dy: a[1] }, mse = mseVsDemos({ ...act, g: 0 });
    const ray = repeatPath(BRANCH, act, 9), hit = ray.hit > 0;

    // the table: where the answer leads if the policy keeps giving it
    drawTable(ctx, L, { names: NAMES, clear: 1 });
    drawDemos(ctx, L, 0.8);
    path(ctx, L, ray.path, hit ? C.bad : C.out, 2.4, [5, 4], 2.6);
    if (hit) { const e = ray.path[ray.path.length - 1]; xMark(ctx, L.X(e[0]), L.Y(e[1]), 6); }
    forkDot(ctx, L, T.fork);

    // the plane of answers at the fork, with the bowl-shaped mean squared error
    ctx.save(); clipTo(ctx, P); paper(ctx, P, 0.5);
    RINGS.forEach((lv) => {
      const r = Math.sqrt(lv - MSE_FLOOR);
      disc(ctx, P.X(A_MEAN.dx), P.Y(A_MEAN.dy), r * P.k, lv === 2.88 ? rgba(C.out, 0.04) : null, rgba(C.out, lv === 2.88 ? 0.45 : 0.25), 1.1);
    });
    ctx.restore();
    RINGS.forEach((lv) => {
      const r = Math.sqrt(lv - MSE_FLOOR), x = P.X(A_MEAN.dx + r * 0.72), y = P.Y(-r * 0.69);
      if (x < P.X(MSE_B[1]) - 12 && y < P.Y(MSE_B[2]) - 8) tag(ctx, fmt(lv, 2), x, y, rgba(C.out, 0.8), 11, "center", 700);
    });
    tag(ctx, T.plane, P.X(MSE_B[0]) + 4, P.Y(MSE_B[3]) + 12, MUTED, 12, "left", 600);
    seg(ctx, P.X(A_MEAN.dx) - 6, P.Y(0), P.X(A_MEAN.dx) + 6, P.Y(0), C.out, 1.6);
    seg(ctx, P.X(A_MEAN.dx), P.Y(0) - 6, P.X(A_MEAN.dx), P.Y(0) + 6, C.out, 1.6);
    tag(ctx, T.min, P.X(A_MEAN.dx) - 9, P.Y(0) + 13, rgba(C.out, 0.95), 11.5, "right", 700);
    // the two demonstrations' answers
    [A_OVER, A_UNDER].forEach((d) => seg(ctx, P.X(a[0]), P.Y(a[1]), P.X(d.dx), P.Y(d.dy), rgba(C.gt, 0.7), 1.4, [4, 4]));
    disc(ctx, P.X(A_OVER.dx), P.Y(A_OVER.dy), 6, C.gt, "#ffffff", 1.4);
    disc(ctx, P.X(A_UNDER.dx), P.Y(A_UNDER.dy), 6, C.gt, "#ffffff", 1.4);
    tag(ctx, T.up, P.X(A_OVER.dx) + 12, P.Y(A_OVER.dy) - 4, C.gt, 12.5, "left", 700);
    tag(ctx, T.down, P.X(A_UNDER.dx) + 12, P.Y(A_UNDER.dy) + 4, C.gt, 12.5, "left", 700);
    vec(ctx, P, [0, 0], a, C.out, 3);
    const x = P.X(a[0]), y = P.Y(a[1]);
    grip(ctx, x, y, C.out, t, f.fresh && !f.reduce);
    const flip = x - 130 > P.X(MSE_B[0]), lx = flip ? x - 16 : x + 16, al = flip ? "right" : "left";
    tag(ctx, T.answer, lx, y + (a[1] > 1.35 ? 16 : -16), C.out, 12.5, al, 700);
    if (f.fresh) tag(ctx, T.hint, lx, y + (a[1] > 1.35 ? 34 : 6), rgba(C.out, 0.9), 12, al, 600);
    f.add({ id: "a", x, y, move: (px, py) => {
      let u = clamp(P.U(px), -2.85, 0.1), v = clamp(P.V(py), -1.6, 1.6);
      for (const s of [A_OVER, A_UNDER, A_MEAN]) if (Math.hypot(u - s.dx, v - s.dy) < 0.07) { u = s.dx; v = s.dy; }
      ah.current = [u, v];
      if (!moved) setMoved(true);
    } });

    // readout
    const e1 = (a[0] - A_OVER.dx) ** 2 + (a[1] - A_OVER.dy) ** 2, e2 = (a[0] - A_UNDER.dx) ** 2 + (a[1] - A_UNDER.dy) ** 2;
    const rx = wide ? 22 : 14, ry = wide ? L.y + L.h + 34 : h - 70;
    tag(ctx, T.mse, rx, ry, MUTED, 13, "left", 700);
    tag(ctx, fmt(mse, 2), rx + (wide ? 118 : 104), ry, C.out, wide ? 26 : 22, "left", 800);
    tag(ctx, `= (${fmt(e1, 2)} + ${fmt(e2, 2)}) / 2`, rx + (wide ? 196 : 170), ry, INK, 12.5, "left", 600);
    tag(ctx, hit ? T.hit : T.clear, rx, ry + 32, hit ? C.bad : C.gt, 13, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={390} hm={650}>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { ah.current = [...MSE_START]; setMoved(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02b · Follow the mean into the 뚝배기, or draw one way              */
/* ------------------------------------------------------------------ */

export function RollFig() {
  const T = vlaFig.roll;
  const [pol, setPol] = useState(0);
  const [way, setWay] = useState(0);
  const [tally, setTally] = useState<[number, number]>([0, 0]);
  const [step, setStep] = useState(-1);          // -1: show the whole path
  const [playing, setPlaying] = useState(false);
  const clock = useRef(newClock());
  const pts: P[] = pol === 0 ? MEAN_RUN.path : positions(way === 0 ? OVER : UNDER).slice(0, REACH + 1);
  const N = pts.length - 1;
  const { ref, props } = useTableFig((ctx, w, h, t) => {
    const { s: s0, ended } = tick(clock.current, t, 5, N, step < 0 ? N : step);
    if (ended) { setPlaying(false); setStep(-1); }
    const s = clock.current.on ? s0 : step < 0 ? N : step;
    const wide = w >= 620;
    const L = wide ? tableIn(16, 34, w * 0.64 - 16, h - 50) : tableIn(10, 30, w - 20, (w - 20) / 1.5);
    drawTable(ctx, L, { names: NAMES, clear: 1 });
    drawDemos(ctx, L, 0.45);
    const here = along(pts, s), cur = Math.floor(s);
    path(ctx, L, [...pts.slice(0, cur + 1), here], C.out, 2.6, undefined, 0);
    pts.slice(0, cur + 1).forEach((q) => disc(ctx, L.X(q[0]), L.Y(q[1]), 2.6, C.out, null));
    const end = s >= N - 1e-6;
    gripper(ctx, L, here, pol === 1 && end ? 1 : 0);
    if (pol === 0 && end) xMark(ctx, L.X(here[0]), L.Y(here[1]), 7);
    forkDot(ctx, L);
    if (pol === 1) {
      // the two probabilities at the fork
      const bx = L.X(BRANCH[0]) + 12, by = L.Y(BRANCH[1]), bw = wide ? 34 : 26;
      [0, 1].forEach((i) => {
        const y = by + (i === 0 ? -22 : 22), chosen = i === way && s > 4;
        ctx.fillStyle = "rgba(15,23,42,0.07)"; ctx.fillRect(bx, y - 6, bw, 12);
        ctx.fillStyle = chosen ? C.out : rgba(C.out, 0.45); ctx.fillRect(bx, y - 6, bw * 0.5, 12);
        tag(ctx, wide ? `${i === 0 ? T.up : T.down} 50%` : "50%", bx + bw + 5, y, chosen ? C.out : MUTED, wide ? 12 : 11, "left", 700);
      });
    } else tag(ctx, "Δy = 0", L.X(BRANCH[0]) + 10, L.Y(BRANCH[1]) + 18, C.out, 12, "left", 700);

    // readout
    const rx = wide ? w * 0.66 + 4 : 14, ry = wide ? 54 : L.y + L.h + 28, rw = wide ? w - rx - 16 : w - 28;
    tag(ctx, T.policies[pol], rx, ry, INK, 14, "left", 800);
    if (pol === 0) {
      wrapTag(ctx, T.mean, rx, ry + 28, rw, MUTED, 12.5, 18, 600);
      if (end) {
        tag(ctx, `${T.hit} · ${fmt((MEAN_RUN.hit + 1) / HZ, 1)}${vlaFig.sec}`, rx, ry + (wide ? 70 : 54), C.bad, wide ? 18 : 15, "left", 800);
        tag(ctx, `${T.fork} ${T.afterFork} ${MEAN_RUN.hit + 1 - BRANCH_AT} step`, rx, ry + (wide ? 100 : 80), MUTED, 12.5, "left", 600);
      }
    } else {
      if (s > 4) tag(ctx, `${T.drawn}: ${way === 0 ? T.up : T.down} · ${T.around}`, rx, ry + 28, C.gt, wide ? 15 : 13.5, "left", 800);
      tag(ctx, `${T.tally}: ${T.up} ${tally[0]} · ${T.down} ${tally[1]}`, rx, ry + (wide ? 58 : 52), MUTED, 12.5, "left", 600);
      if (wide) wrapTag(ctx, T.after, rx, ry + 92, rw, MUTED, 12.5, 18, 600);
    }
  });
  const play = () => {
    const c = clock.current;
    c.from = 0; c.want = true; c.on = false;
    setStep(0); setPlaying(true);
  };
  const redraw = () => {
    const wNext = Math.random() < 0.5 ? 0 : 1;
    setWay(wNext);
    setTally((v) => (wNext === 0 ? [v[0] + 1, v[1]] : [v[0], v[1] + 1]));
    const c = clock.current;
    c.from = 0; c.want = true; c.on = false;
    setStep(0); setPlaying(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={410} hm={390}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.policy}>
        {T.policies.map((n, i) => (
          <button key={n} type="button" className={pol === i ? "on" : ""} onClick={() => { clock.current.want = false; setPlaying(false); setPol(i); setStep(-1); }}>{n}</button>
        ))}
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" className={playing ? "on" : ""} onClick={play}>{T.play}</button>
        {pol === 1 ? <button type="button" onClick={redraw}>{T.redraw}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03a · A number becomes the index of a bin                            */
/* ------------------------------------------------------------------ */

function chipRow(ctx: Ctx, x: number, y: number, items: { s: string; col: string; fill: string; lw?: number; cap?: string }[], gap = 8, size = 13) {
  let cx = x;
  const out: number[] = [];
  items.forEach((it) => {
    const cw = textWidth(ctx, it.s, size, 700) + 22;
    box(ctx, cx, y - 15, cw, 30, it.fill, it.col, it.lw ?? 1.3, 7);
    text(ctx, it.s, cx + cw / 2, y + 0.5, it.col, size, "center", 700);
    if (it.cap) tag(ctx, it.cap, cx + cw / 2, y + 27, MUTED, 11.5, "center", 600);
    out.push(cx + cw / 2);
    cx += cw + gap;
  });
  return { centers: out, end: cx };
}

export function BinsFig() {
  const T = vlaFig.bins;
  const [ni, setNi] = useState(BIN_STEPS.length - 1);
  const val = useRef(A_OVER.dy);
  const [moved, setMoved] = useState(false);
  const n = BIN_STEPS[ni];
  const { ref, props } = useTableFig((ctx, w, h, t, f) => {
    const wide = w >= 620, v = val.current, b = binOf(v, n), c = binCenter(b, n), bw = binWidth(n);
    const toks = [binOf(A_OVER.dx, n), b, 0];
    // what the model reads, then what it writes
    const reads = [{ s: T.prompt, col: C.cam, fill: "rgba(124,58,237,0.06)" }, { s: T.text, col: C.cam, fill: "rgba(124,58,237,0.06)" }];
    const writes = toks.map((k, i) => ({ s: String(k), col: C.out, fill: i === 1 ? rgba(C.out, 0.16) : "#ffffff", lw: i === 1 ? 2.2 : 1.3, cap: T.slots[i] }));
    let dyChip: number;
    if (wide) {
      tag(ctx, T.reads, 40, 18, MUTED, 12, "left", 600);
      const r1 = chipRow(ctx, 40, 44, reads);
      arrowPx(ctx, r1.end + 2, 44, r1.end + 30, 44, MUTED, 1.6);
      tag(ctx, T.writes, r1.end + 40, 18, C.out, 12, "left", 700);
      dyChip = chipRow(ctx, r1.end + 40, 44, writes, 8, 14).centers[1];
    } else {
      tag(ctx, T.reads, 14, 16, MUTED, 12, "left", 600);
      chipRow(ctx, 14, 40, reads, 6, 12);
      tag(ctx, T.writes, 14, 72, C.out, 12, "left", 700);
      dyChip = chipRow(ctx, 14, 96, writes, 8, 13).centers[1];
    }
    // the ruler with its bins
    const rx0 = wide ? 40 : 16, rx1 = w - rx0, ry = wide ? 150 : 180, rh = 24;
    const X = (u: number) => rx0 + ((u - BIN_LO) / (BIN_HI - BIN_LO)) * (rx1 - rx0);
    const cellW = (rx1 - rx0) / n;
    ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(rx0, ry, rx1 - rx0, rh);
    for (let i = 0; i <= n; i++) {
      const major = n <= 32 || i % (n / 8) === 0;
      if (!major && cellW < 2.4) continue;
      seg(ctx, rx0 + i * cellW, ry + (major ? 0 : rh * 0.55), rx0 + i * cellW, ry + rh, major ? "rgba(15,23,42,0.35)" : "rgba(15,23,42,0.14)", 1);
    }
    ctx.fillStyle = rgba(C.out, 0.85); ctx.fillRect(rx0 + b * cellW, ry, Math.max(2.5, cellW), rh);
    (wide ? [-2.5, -1.25, 0, 1.25, 2.5] : [-2.5, 0, 2.5]).forEach((u) => tag(ctx, u === 0 ? "0" : Math.abs(u) === 2.5 ? sg(u, 1) : sg(u, 2), X(u), ry + rh + 14, MUTED, 11.5, u === -2.5 ? "left" : u === 2.5 ? "right" : "center", 600));
    // connector from the lit bin to the Δy token
    ctx.save(); ctx.strokeStyle = rgba(C.out, 0.45); ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(dyChip, wide ? 80 : 132); ctx.bezierCurveTo(dyChip, ry - 50, X(c), ry - 60, X(c), ry - 32); ctx.stroke(); ctx.restore();
    // the value: a triangle on the ruler
    const vx = X(v);
    seg(ctx, vx, ry - 18, vx, ry + rh + 2, C.cam, 1.6);
    ctx.save(); ctx.fillStyle = C.cam; ctx.beginPath(); ctx.moveTo(vx, ry - 4); ctx.lineTo(vx - 8, ry - 20); ctx.lineTo(vx + 8, ry - 20); ctx.closePath(); ctx.fill(); ctx.restore();
    tag(ctx, `Δy = ${sg(v, 2)}`, vx + (vx > w - 120 ? -12 : 12), ry - 26, C.cam, 13, vx > w - 120 ? "right" : "left", 800);
    if (f.fresh) { grip(ctx, vx, ry - 13, C.cam, t, !f.reduce); tag(ctx, T.hint, vx + (vx > w - 160 ? -20 : 20), ry - 46, rgba(C.cam, 0.9), 12, vx > w - 160 ? "right" : "left", 600); }
    f.add({ id: "v", x: (rx0 + rx1) / 2, y: ry - 2, w: rx1 - rx0 + 20, hh: 64, move: (px) => {
      let u = clamp(BIN_LO + ((px - rx0) / (rx1 - rx0)) * (BIN_HI - BIN_LO), -2.49, 2.49);
      if (Math.abs(u - A_OVER.dy) < 0.012) u = A_OVER.dy;
      val.current = u;
      if (!moved) setMoved(true);
    } });

    // the magnifier: a few bins around the value
    const lo = Math.max(0, b - 3), hi = Math.min(n - 1, b + 3), cnt = hi - lo + 1;
    const my = ry + rh + 64, mh = 46, mx0 = rx0, mx1 = rx1, mc = (mx1 - mx0) / cnt;
    const MX = (u: number) => mx0 + ((u - (BIN_LO + lo * bw)) / (cnt * bw)) * (mx1 - mx0);
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.035)";
    ctx.beginPath(); ctx.moveTo(X(BIN_LO + lo * bw), ry + rh); ctx.lineTo(X(BIN_LO + (hi + 1) * bw), ry + rh); ctx.lineTo(mx1, my); ctx.lineTo(mx0, my); ctx.closePath(); ctx.fill(); ctx.restore();
    for (let i = 0; i < cnt; i++) {
      const k = lo + i, on = k === b;
      box(ctx, mx0 + i * mc + 1, my, mc - 2, mh, on ? rgba(C.out, 0.2) : "#ffffff", on ? C.out : "rgba(15,23,42,0.2)", on ? 2 : 1, 4);
      tag(ctx, String(k), mx0 + i * mc + mc / 2, my + mh + 14, on ? C.out : MUTED, on ? 13 : 11.5, "center", on ? 800 : 600);
    }
    tag(ctx, `${T.zoom} · ${T.bin}`, mx0, my - 12, MUTED, 11.5, "left", 600);
    const cxp = MX(c), vxp = MX(v);
    seg(ctx, vxp, my - 4, vxp, my + mh + 2, C.cam, 1.8);
    disc(ctx, cxp, my + mh / 2, 5, C.out, "#ffffff", 1.4);
    if (Math.abs(vxp - cxp) > 3) seg(ctx, Math.min(vxp, cxp), my + mh / 2, Math.max(vxp, cxp), my + mh / 2, C.bad, 2);

    // readouts
    const yR = my + mh + 46;
    const r1 = `${T.bin} ${b} · ${T.center} ${sg(c, 4)} · ${T.err} ${fmt(Math.abs(c - v), 4)} cm`;
    const r2 = `${T.width} 5 / ${n} = ${fmt(bw, n >= 64 ? 4 : 3)} cm`;
    if (wide) { tag(ctx, r1, rx0, yR, INK, 13.5, "left", 700); tag(ctx, r2, rx1, yR, MUTED, 12.5, "right", 600); }
    else { tag(ctx, r1, rx0, yR, INK, 12, "left", 700); tag(ctx, r2, rx0, yR + 22, MUTED, 12, "left", 600); }
  });
  return (
    <Figure canvasRef={ref} props={props} h={370} hm={405}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.bins}>
        <span>{T.bins}</span>
        {BIN_STEPS.map((m, i) => <button key={m} type="button" className={ni === i ? "on" : ""} onClick={() => setNi(i)}>{m}</button>)}
      </div>
      {moved ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { val.current = A_OVER.dy; setMoved(false); }}>Δy = +1.20</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03b · Cross-entropy at the fork: half on each answer, none between   */
/* ------------------------------------------------------------------ */

const B_UP = binOf(A_OVER.dy), B_DOWN = binOf(A_UNDER.dy), B_MID = binOf(0);
const ceOf = (p: number, q: number) => -Math.log(1 - q) - (Math.log(p) + Math.log(1 - p)) / 2;

export function CeFig() {
  const T = vlaFig.ce;
  const st = useRef({ p: 0.9, q: 0 });
  const [drawn, setDrawn] = useState<number | null>(null);
  const [moved, setMoved] = useState(false);
  const { ref, props } = useTableFig((ctx, w, h, t, f) => {
    const wide = w >= 620, { p, q } = st.current;
    const pu = (1 - q) * p, pd = (1 - q) * (1 - p), ce = ceOf(p, q);
    const cx0 = wide ? 36 : 18, cx1 = wide ? w * 0.56 : w - 18, base = wide ? h - 78 : 262, top = 64, H = base - top;
    const X = (u: number) => cx0 + ((u - BIN_LO) / (BIN_HI - BIN_LO)) * (cx1 - cx0);
    tag(ctx, T.prob, cx0, 22, INK, 13, "left", 700);
    seg(ctx, cx0, base, cx1, base, "rgba(15,23,42,0.35)", 1.2);
    for (let i = 0; i <= BINS; i += 16) seg(ctx, X(BIN_LO + (i * (BIN_HI - BIN_LO)) / BINS), base, X(BIN_LO + (i * (BIN_HI - BIN_LO)) / BINS), base + 4, "rgba(15,23,42,0.25)", 1);
    [-2.5, -1.2, 0, 1.2, 2.5].forEach((u) => tag(ctx, u === 0 ? "0" : sg(u, 1), X(u), base + 15, MUTED, 11.5, "center", 600));
    const bars = [
      { b: B_UP, v: pu, col: C.out, name: T.up, demo: true },
      { b: B_MID, v: q, col: "#8b93a1", name: T.mid, demo: false },
      { b: B_DOWN, v: pd, col: C.out, name: T.down, demo: true },
    ];
    const bwid = wide ? 14 : 11;
    bars.forEach((br, i) => {
      const x = X(binCenter(br.b)), y = base - br.v * H;
      ctx.fillStyle = "rgba(15,23,42,0.04)"; ctx.fillRect(x - bwid / 2, top, bwid, H);
      ctx.fillStyle = br.col; ctx.fillRect(x - bwid / 2, y, bwid, br.v * H);
      if (br.demo) disc(ctx, x, base + 30, 4.5, C.gt, null);
      tag(ctx, `${Math.round(br.v * 100)}%`, x + bwid / 2 + 5, clamp(y + 2 + (f.fresh && i === 0 ? 20 : 0), top + 8, base - 12), br.col === C.out ? C.out : MUTED, 12.5, "left", 800);
      tag(ctx, `${T.bin} ${br.b}`, x, top - 12, br.demo ? C.out : MUTED, wide ? 12 : 11, "center", 700);
      const gy = Math.max(top + 4, y);
      if (f.fresh && i === 0) { grip(ctx, x, gy, C.out, t, !f.reduce); tag(ctx, T.hint, wide ? x + 16 : x - 18, wide ? gy + 42 : gy + 4, rgba(C.out, 0.9), 12, wide ? "left" : "right", 600); }
      f.add({ id: `b${i}`, x, y: gy, r: 22, move: (_px, py) => {
        const val = clamp((base - py) / H, 0, 1), S = st.current;
        if (i === 1) S.q = clamp(val, 0, 0.9);
        else {
          const room = 1 - S.q, share = clamp(val / room, 0.02, 0.98);
          S.p = i === 0 ? share : 1 - share;
          if (Math.abs(S.p - 0.5) < 0.012) S.p = 0.5;
        }
        if (!moved) setMoved(true);
      } });
    });
    // the mean the squared error picked
    const mx = X(0);
    const tri = (x: number, y: number) => { ctx.save(); ctx.fillStyle = C.bad; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x - 6, y + 6); ctx.lineTo(x + 6, y + 6); ctx.closePath(); ctx.fill(); ctx.restore(); };
    tri(mx, base + 30);
    const ly = base + 54;
    disc(ctx, cx0 + 5, ly, 4.5, C.gt, null);
    tag(ctx, T.demoDot, cx0 + 15, ly, C.gt, 12, "left", 700);
    const lx2 = cx0 + 15 + textWidth(ctx, T.demoDot, 12, 700) + 22;
    tri(lx2, ly);
    tag(ctx, T.meanTri, lx2 + 10, ly, C.bad, 12, "left", 700);

    // the loss and its curve over the split
    const gx = wide ? w * 0.62 : 18, gw = wide ? w - gx - 24 : w - 36, gy0 = wide ? 30 : base + 86;
    tag(ctx, T.ce, gx, gy0, MUTED, 13, "left", 700);
    tag(ctx, fmt(ce, 3), gx, gy0 + 32, C.out, wide ? 30 : 24, "left", 800);
    tag(ctx, T.formula, gx + (wide ? 104 : 92), gy0 + 32, INK, 12.5, "left", 600);
    const py0 = gy0 + 78, ph = wide ? h - py0 - 56 : 94, CEMAX = 2.6;
    const PX = (s: number) => gx + s * gw, PY = (v: number) => py0 + ph - (Math.min(v, CEMAX) / CEMAX) * ph;
    ctx.fillStyle = "rgba(15,23,42,0.035)"; ctx.fillRect(gx, py0, gw, ph);
    ctx.save(); ctx.strokeStyle = rgba(C.out, 0.75); ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 96; i++) { const s = 0.02 + (0.96 * i) / 96, yy = PY(ceOf(s, q)); if (i) ctx.lineTo(PX(s), yy); else ctx.moveTo(PX(s), yy); }
    ctx.stroke(); ctx.restore();
    disc(ctx, PX(0.5), PY(ceOf(0.5, q)), 3.5, "#ffffff", C.out, 1.4);
    tag(ctx, fmt(ceOf(0.5, q), 3), PX(0.5), PY(ceOf(0.5, q)) + 15, rgba(C.out, 0.95), 11.5, "center", 700);
    disc(ctx, PX(p), PY(ce), 6, C.out, "#ffffff", 1.6);
    tag(ctx, "0", gx, py0 + ph + 13, MUTED, 11, "center", 600);
    tag(ctx, "1", gx + gw, py0 + ph + 13, MUTED, 11, "center", 600);
    tag(ctx, T.share, gx + gw / 2, py0 + ph + 13, MUTED, 11.5, "center", 600);
    tag(ctx, T.curve, gx, py0 - 12, MUTED, 11.5, "left", 600);
    // a draw from this distribution
    if (drawn !== null) {
      const tok = [B_UP, B_MID, B_DOWN][drawn], col = drawn === 1 ? C.bad : C.gt;
      tag(ctx, `${T.drawn} ${tok} · ${T.go[drawn]}`, gx, wide ? h - 26 : h - 18, col, 13.5, "left", 800);
    }
  });
  const draw = () => {
    const { p, q } = st.current, r = Math.random(), pu = (1 - q) * p;
    setDrawn(r < pu ? 0 : r < pu + q ? 1 : 2);
  };
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={575}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={draw}>{T.draw}</button>
        {moved ? <button type="button" onClick={() => { st.current = { p: 0.9, q: 0 }; setMoved(false); setDrawn(null); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

