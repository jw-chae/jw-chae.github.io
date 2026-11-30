"use client";

/** Re-parameterization essay figures for 01 (what the block computes, what it costs), 02 (the merge), 03 (BatchNorm folding). */

import { useEffect, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { INK, MUTED, clamp, disc, fmt, grip, rgba, seg, span, tag, text, textWidth, useFig } from "./fig-kit";
import { Figure } from "./fig-frame";
import { repFig } from "./rep-essay-copy";
import {
  B3_CENTER, B3_MAP, B3_OTHER, BN3, CENTER, CHANNELS, K1, K3, X, blockCost, branchSumMap, branchesAt, convMap, foldCentre, mergedKernel, mergedMap,
  otherShifted, scaleG, trainModeCentre, type Bn, type Grid,
} from "./rep-math";
import { AMB, BAD, C1, C3, CID, OK, box, cap, fillBox, grid, num, paddedImage, signTint, updown, useVDrag } from "./rep-fig-kit";

/* ------------------------------------------------------------------ */
/* 01a · Drag the window: three branches, one sum, one output cell      */
/* ------------------------------------------------------------------ */

const ALL = Array.from({ length: 25 }, (_, i) => i);

export function BlockFig() {
  const T = repFig.block;
  const pos = useRef<[number, number]>([2, 2]);
  const seen = useRef<Set<number>>(new Set([12]));
  const [count, setCount] = useState(1);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, [r, c] = pos.current, b = branchesAt(r, c);
    const ic = wide ? 36 : 24, ix = wide ? 20 : 8, iy = wide ? 44 : 34;
    cap(ctx, T.image, ix + ic, iy - 16, INK, 13);
    paddedImage(ctx, X, ix, iy, ic, (rr, cc) => (Math.abs(rr - r) <= 1 && Math.abs(cc - c) <= 1 ? rgba(AMB, 0.13) : null));
    tag(ctx, T.pad, ix + ic, iy + 7 * ic + 14, MUTED, 11.5, "left", 500);
    const wx = ix + c * ic, wy = iy + r * ic;
    box(ctx, wx, wy, 3 * ic, 3 * ic, AMB, 3);
    grip(ctx, wx + 3 * ic, wy + 3 * ic, AMB, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, wide ? ix + 7 * ic : w - 10 - 5 * 26, wide ? iy - 16 : 52 + 5 * 26 + 16, AMB, 12, wide ? "right" : "left", 700);
    f.add({
      id: "win", x: wx + 1.5 * ic, y: wy + 1.5 * ic, w: 3 * ic + 10, hh: 3 * ic + 10,
      move: (px, py) => {
        const nc = clamp(Math.floor((px - ix) / ic) - 1, 0, 4), nr = clamp(Math.floor((py - iy) / ic) - 1, 0, 4);
        if (nr !== pos.current[0] || nc !== pos.current[1]) {
          pos.current = [nr, nc];
          if (!seen.current.has(nr * 5 + nc)) { seen.current.add(nr * 5 + nc); setCount(seen.current.size); }
        }
      },
    });

    // the output map, filled where the window has been
    const oc = wide ? 34 : 26, ox = wide ? w - 24 - 5 * oc : w - 10 - 5 * oc, oy = wide ? 60 : 52;
    cap(ctx, T.out, ox, oy - 14, INK, 13);
    const sum = convMap(X, mergedKernel(K3, K1), 1, 1);
    grid(ctx, sum, ox, oy, oc, {
      label: (rr, cc) => (seen.current.has(rr * 5 + cc) ? num(sum[rr][cc]) : ""),
      fill: (rr, cc) => (rr === r && cc === c ? rgba(AMB, 0.2) : seen.current.has(rr * 5 + cc) ? "#ffffff" : "rgba(15,23,42,0.035)"),
      color: (rr, cc) => (rr === r && cc === c ? AMB : INK),
    });
    box(ctx, ox + c * oc, oy + r * oc, oc, oc, AMB, 2.6);
    if (wide) tag(ctx, T.fill, ox, oy + 5 * oc + 16, MUTED, 11.5, "left", 500);

    // the three branches
    const lx = wide ? ix + 7 * ic + 40 : 12, kc = wide ? 26 : 22, y1 = wide ? 52 : iy + 7 * ic + 42;
    const eq = (x: number, y: number, s: string) => text(ctx, s, x, y, MUTED, 16, "center", 600);
    cap(ctx, T.b3, lx, y1, C3, 13);
    grid(ctx, b.win, lx, y1 + 14, kc, { frame: AMB, color: (u, v) => (b.win[u][v] === 0 ? "rgba(107,114,128,0.55)" : INK) });
    eq(lx + 3 * kc + 12, y1 + 14 + 1.5 * kc, "×");
    grid(ctx, K3, lx + 3 * kc + 24, y1 + 14, kc, { frame: C3, fill: (u, v) => signTint(K3[u][v]) });
    eq(lx + 6 * kc + 38, y1 + 14 + 1.5 * kc, "=");
    tag(ctx, num(b.b3), lx + 6 * kc + 54, y1 + 14 + 1.5 * kc, C3, 22, "left", 800);
    const cs = wide ? 30 : 26, y2 = y1 + 14 + 3 * kc + 30, y3 = y2 + cs + 34;
    [[T.b1, C1, y2, `× ${num(K1)} =`, b.b1], [T.b0, CID, y3, "=", b.b0]].forEach(([name, col, yy, op, val]) => {
      const y = yy as number;
      cap(ctx, name as string, lx, y, col as string, 13);
      grid(ctx, [[X[r][c]]], lx, y + 12, cs, { frame: AMB });
      text(ctx, op as string, lx + cs + 12, y + 12 + cs / 2, MUTED, 15, "left", 600);
      tag(ctx, num(val as number), lx + cs + 12 + textWidth(ctx, op as string, 15) + 12, y + 12 + cs / 2, col as string, 20, "left", 800);
    });
    const ys = y3 + cs + 46;
    cap(ctx, T.sum, lx, ys - 14, MUTED, 12.5);
    const parts: [string, string][] = [[num(b.b3), C3], [" + ", MUTED], [num(b.b1), C1], [" + ", MUTED], [num(b.b0), CID], [" = ", MUTED], [num(b.sum), AMB]];
    let x = lx;
    parts.forEach(([s, col]) => { tag(ctx, s, x, ys + 8, col, 19, "left", 800); x += textWidth(ctx, s, 19, 800); });
  });
  const full = count >= 25;
  return (
    <Figure canvasRef={ref} props={props} h={350} hm={540}>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => {
          seen.current = full ? new Set([pos.current[0] * 5 + pos.current[1]]) : new Set(ALL);
          setCount(seen.current.size);
        }}>{full ? T.clear : T.all}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b, 06a · What the branches cost: a roofline timeline per channel  */
/* ------------------------------------------------------------------ */

export function CostFig({ depthwise = false }: { depthwise?: boolean }) {
  const T = repFig.cost;
  const [ci, setCi] = useState(2);
  const [dw, setDw] = useState(depthwise);
  const cur = useRef<number[] | null>(null);
  const last = useRef(-1);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, cost = blockCost(CHANNELS[ci], dw);
    const ops = [...cost.branch, ...cost.merged];
    // widths as fractions of the trained row; compute share inside each bar
    const goal = ops.flatMap((o) => [o.t / cost.tB, o.tc / o.t]);
    if (!cur.current || f.reduce) cur.current = [...goal];
    const dt = last.current < 0 ? 0 : Math.min(0.1, t - last.current);
    last.current = t;
    cur.current = cur.current.map((v, i) => v + (goal[i] - v) * Math.min(1, dt * 7));
    const G = cur.current;
    const names = dw ? [T.dw3, T.dw1, T.add, T.mergedDw] : [T.conv3, T.conv1, T.add, T.merged];
    const cols = [C3, C1, CID, C3];

    const tx = wide ? 168 : 14, tw = wide ? w - tx - 300 : w - 28, bh = wide ? 36 : 30;
    const rows = wide ? [74, 164] : [70, 178];
    tag(ctx, T.device, wide ? 20 : 14, 22, MUTED, 11.5, "left", 500);
    const drawBar = (k: number, x0: number, y: number) => {
      const bw = G[2 * k] * tw, share = G[2 * k + 1];
      fillBox(ctx, x0, y, bw, bh, rgba(cols[k], 0.22));
      fillBox(ctx, x0, y, bw * share, bh, cols[k]);
      ctx.save(); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + bw, y); ctx.lineTo(x0 + bw, y + bh); ctx.stroke(); ctx.restore();
      const s = names[k], sw = textWidth(ctx, s, 12, 700);
      if (sw + 10 < bw) (share > 0.55 ? text : tag)(ctx, s, x0 + bw / 2, y + bh / 2, share > 0.55 ? "#ffffff" : INK, 12, "center", 700);
      else tag(ctx, s, x0 + bw / 2, y + bh + 12, cols[k], 11.5, "center", 700);
      return bw;
    };
    const rowLabel = (s: string, y: number) => (wide ? tag(ctx, s, 20, y + bh / 2, INK, 13, "left", 700) : tag(ctx, s, tx, y - 12, INK, 12.5, "left", 700));
    rowLabel(T.trained, rows[0]);
    let x0 = tx;
    [0, 1, 2].forEach((k) => { x0 += drawBar(k, x0, rows[0]); });
    rowLabel(T.mergedRow, rows[1]);
    const mw = drawBar(3, tx, rows[1]);
    const us = (v: number) => `${v < 10 ? v.toFixed(1) : Math.round(v)} ${T.us}`;
    if (wide) tag(ctx, us(cost.tB), x0 + 8, rows[0] + bh / 2, INK, 12.5, "left", 700);
    else tag(ctx, us(cost.tB), w - 14, rows[0] - 12, INK, 12.5, "right", 700);
    if (wide) tag(ctx, us(cost.tM), tx + mw + 8, rows[1] + bh / 2, INK, 12.5, "left", 700);
    else tag(ctx, us(cost.tM), w - 14, rows[1] - 12, INK, 12.5, "right", 700);
    const mapsY = (y: number) => y + bh + (wide ? 18 : 30);
    tag(ctx, `${T.maps} ${cost.mapsB}${T.times}`, tx, mapsY(rows[0]), MUTED, 11.5, "left", 600);
    tag(ctx, `${T.maps} ${cost.mapsM}${T.times}`, tx, mapsY(rows[1]), MUTED, 11.5, "left", 600);

    // legend
    const ly = wide ? h - 26 : rows[1] + bh + 58;
    fillBox(ctx, tx, ly - 6, 14, 12, INK);
    tag(ctx, T.compute, tx + 20, ly, MUTED, 11.5, "left", 600);
    const lx2 = tx + 32 + textWidth(ctx, T.compute, 11.5);
    fillBox(ctx, lx2, ly - 6, 14, 12, rgba(INK, 0.22));
    tag(ctx, T.memory, lx2 + 20, ly, MUTED, 11.5, "left", 600);

    // the two ratios
    const macR = cost.macB / cost.macM, timeR = cost.tB / cost.tM;
    if (wide) {
      const rx = w - 210;
      tag(ctx, T.mac, rx, 74, MUTED, 13, "left", 650);
      tag(ctx, `${macR.toFixed(2)}배`, rx, 104, INK, 26, "left", 800);
      tag(ctx, T.time, rx, 154, MUTED, 13, "left", 650);
      tag(ctx, `${timeR.toFixed(2)}배`, rx, 188, AMB, 34, "left", 800);
    } else {
      const ry = h - 40;
      tag(ctx, T.mac, 14, ry - 24, MUTED, 12.5, "left", 650);
      tag(ctx, `${macR.toFixed(2)}배`, 14, ry + 4, INK, 22, "left", 800);
      tag(ctx, T.time, w / 2, ry - 24, MUTED, 12.5, "left", 650);
      tag(ctx, `${timeR.toFixed(2)}배`, w / 2, ry + 6, AMB, 28, "left", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={300} hm={370}>
      {depthwise ? (
        <div className="ad-ctl ad-seg" role="group" aria-label={T.kind}>
          <span>{T.kind}</span>
          <button type="button" className={!dw ? "on" : ""} onClick={() => setDw(false)}>{T.std}</button>
          <button type="button" className={dw ? "on" : ""} onClick={() => setDw(true)}>{T.dw}</button>
        </div>
      ) : null}
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.ch} <b>{CHANNELS[ci]}</b></span>
        <input type="range" min={0} max={CHANNELS.length - 1} step={1} value={ci} onChange={(e) => setCi(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Edit the kernels: the branch sum and the merged kernel agree   */
/* ------------------------------------------------------------------ */

const K3_0 = (): Grid => K3.map((row) => [...row]);

export function MergeFig() {
  const T = repFig.merge;
  const k3 = useRef<Grid>(K3_0());
  const k1 = useRef(K1);
  const [edited, setEdited] = useState(false);
  const [reluIn, setReluIn] = useState(false);
  const anim = useRef({ go: false, t0: -1 });
  const vd = useVDrag();
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.35);
  useEffect(() => { if (inView) anim.current.go = true; }, [inView]);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 120) return;
    const A = anim.current;
    if (A.go && A.t0 < 0) A.t0 = t;
    const p = f.reduce ? 1 : A.t0 < 0 ? 0 : clamp((t - A.t0) / 2.2, 0, 1);
    const grow = span(p, 0.05, 0.4), join = span(p, 0.45, 0.8), pulse = p > 0.8 && p < 1 ? Math.sin(((p - 0.8) / 0.2) * Math.PI) : 0;
    const wide = w >= 620, K = k3.current, k1v = k1.current, M = mergedKernel(K, k1v);
    const sepMap = branchSumMap(K, k1v, reluIn), oneMap = mergedMap(K, k1v);
    let gap = 0;
    sepMap.forEach((row, r) => row.forEach((v, c) => { gap = Math.max(gap, Math.abs(v - oneMap[r][c])); }));
    const kc = wide ? 32 : 26, op = (x: number, y: number, s: string) => text(ctx, s, x, y, MUTED, 20, "center", 600);
    const P = wide
      ? { k3: [30, 48], k1: [170, 48], id: [310, 48], m: [450, 48], ops: [[148, "+"], [288, "+"], [428, "="]] as [number, string][], opy: 48 }
      : { k3: [16, 40], k1: [134, 40], id: [252, 40], m: [40, 160], ops: [[115, "+"], [233, "+"]] as [number, string][], opy: 40 };
    const ctr = (u: number, v: number) => u === 1 && v === 1;
    const kernel = (g: Grid, at: number[], name: string, col: string, o: { centreOnly?: boolean; fade?: number; hi?: boolean } = {}) => {
      cap(ctx, name, at[0], at[1] - 12, col, 12.5);
      grid(ctx, g, at[0], at[1], kc, {
        frame: col, fill: (u, v) => (o.hi && ctr(u, v) ? rgba(AMB, 0.22 + 0.25 * pulse) : signTint(g[u][v])),
        alpha: (u, v) => (o.centreOnly && !ctr(u, v) ? grow * 0.85 : ctr(u, v) ? 1 : o.fade ?? 1),
        color: (u, v) => (o.centreOnly && !ctr(u, v) ? MUTED : INK),
      });
    };
    kernel(K, P.k3, T.k3, C3);
    kernel([[0, 0, 0], [0, k1v, 0], [0, 0, 0]], P.k1, T.k1, C1, { centreOnly: true });
    kernel([[0, 0, 0], [0, 1, 0], [0, 0, 0]], P.id, T.id, CID, { centreOnly: true });
    P.ops.forEach(([x, s]) => op(x, P.opy + 1.5 * kc, s));
    if (!wide) op(22, P.m[1] + 1.5 * kc, "=");
    ctx.save(); ctx.globalAlpha *= join;
    kernel(M, P.m, T.merged, AMB, { hi: true });
    ctx.restore();

    // drag handles on the 3×3 kernel and the 1×1 number
    K.forEach((row, u) => row.forEach((_, v) => {
      f.add({ id: `k${u}${v}`, x: P.k3[0] + (v + 0.5) * kc, y: P.k3[1] + (u + 0.5) * kc, w: kc, hh: kc,
        move: (_px, py) => { const nv = clamp(vd.value(`k${u}${v}`, py, k3.current[u][v]), -4, 4); if (nv !== k3.current[u][v]) { k3.current[u][v] = nv; setEdited(true); } } });
    }));
    f.add({ id: "k1", x: P.k1[0] + 1.5 * kc, y: P.k1[1] + 1.5 * kc, w: kc, hh: kc,
      move: (_px, py) => { const nv = clamp(vd.value("k1", py, k1.current), -4, 4); if (nv !== k1.current) { k1.current = nv; setEdited(true); } } });
    if (f.fresh) {
      updown(ctx, P.k3[0] + 1.5 * kc, P.k3[1] + 1.5 * kc, kc, AMB, t, !f.reduce);
      updown(ctx, P.k1[0] + 1.5 * kc, P.k1[1] + 1.5 * kc, kc, AMB, t, !f.reduce);
    }

    // the centre of the merged kernel, written out
    const cx = wide ? 590 : P.m[0] + 3 * kc + 22, cy = wide ? 72 : P.m[1] + 18;
    ctx.save(); ctx.globalAlpha *= join;
    cap(ctx, T.centre, cx, cy, MUTED, 12.5);
    const parts: [string, string][] = [[num(K[1][1]), C3], [" + ", MUTED], [num(k1v), C1], [" + ", MUTED], ["1", CID], [" = ", MUTED], [num(M[1][1]), AMB]];
    let x = cx;
    const fs = wide ? 22 : 18;
    parts.forEach(([s, col]) => { tag(ctx, s, x, cy + (wide ? 32 : 28), col, fs, "left", 800); x += textWidth(ctx, s, fs, 800); });
    ctx.restore();
    if (f.fresh) tag(ctx, T.hint, wide ? 590 : P.m[0] + 3 * kc + 22, wide ? 132 : P.m[1] + 76, AMB, 12, "left", 700);

    // the outputs: computed separately, and with the merged kernel
    const mc = wide ? 30 : 28, my = wide ? 222 : 300;
    const diff = (r: number, c: number) => Math.abs(sepMap[r][c] - oneMap[r][c]) > 1e-9;
    const mapAt = (g: Grid, x0: number, name: string, col: string, a = 1, mark = false) => {
      ctx.save(); ctx.globalAlpha *= a;
      cap(ctx, name, x0, my - 14, col, 12.5);
      grid(ctx, g, x0, my, mc, { frame: col, fill: (r, c) => (mark && diff(r, c) ? rgba(BAD, 0.16) : "#ffffff"), color: (r, c) => (mark && diff(r, c) ? BAD : INK) });
      if (mark) g.forEach((row, r) => row.forEach((_, c) => { if (diff(r, c)) box(ctx, x0 + c * mc + 2, my + r * mc + 2, mc - 4, mc - 4, BAD, 1.6); }));
      ctx.restore();
    };
    if (wide) {
      mapAt(X, 30, T.input, MUTED);
      mapAt(sepMap, 250, T.sep, C3, 1, true);
      mapAt(oneMap, 490, T.one, AMB, join);
      const gx = 720, ok = gap < 1e-9;
      cap(ctx, T.gap, gx, my + 10, MUTED, 13);
      tag(ctx, num(gap), gx, my + 52, ok ? OK : BAD, 40, "left", 800);
      if (!ok) tag(ctx, T.cut, gx, my + 92, BAD, 12, "left", 700);
    } else {
      mapAt(sepMap, 16, T.sepShort, C3, 1, true);
      mapAt(oneMap, w - 16 - 5 * mc, T.oneShort, AMB, join);
      const ok = gap < 1e-9, gy = my + 5 * mc + 30;
      tag(ctx, T.gap, 16, gy, MUTED, 12.5, "left", 650);
      tag(ctx, num(gap), 16 + textWidth(ctx, T.gap, 12.5, 650) + 12, gy, ok ? OK : BAD, 24, "left", 800);
      if (!ok) tag(ctx, T.cut, w - 16, gy, BAD, 11.5, "right", 700);
    }
  });
  const props2 = { ...props, onPointerDown: (e: Parameters<typeof props.onPointerDown>[0]) => { vd.reset(); props.onPointerDown(e); } };
  return (
    <Figure canvasRef={ref} props={props2} h={410} hm={510} wrapRef={wrapRef}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.relu}>
        <span>{T.relu}</span>
        <button type="button" className={!reluIn ? "on" : ""} onClick={() => setReluIn(false)}>{T.off}</button>
        <button type="button" className={reluIn ? "on" : ""} onClick={() => setReluIn(true)}>{T.on}</button>
      </div>
      <div className="ad-ctl ad-seg">
        <button type="button" onClick={() => { anim.current = { go: true, t0: -1 }; }}>{T.replay}</button>
        {edited ? <button type="button" onClick={() => { k3.current = K3_0(); k1.current = K1; setEdited(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03a · BatchNorm at inference is a straight line: fold it            */
/* ------------------------------------------------------------------ */

const ZB: [number, number] = [-5, 10];
const YB: [number, number] = [-4, 5];

export function FoldFig() {
  const T = repFig.fold;
  const bn = useRef<Bn>({ ...BN3 });
  const [edited, setEdited] = useState(false);
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, B = bn.current, F = foldCentre(B);
    const px0 = wide ? 56 : 44, px1 = wide ? 520 : w - 14, py0 = wide ? 30 : 30, py1 = wide ? h - 46 : 262;
    const Xz = (z: number) => px0 + ((z - ZB[0]) / (ZB[1] - ZB[0])) * (px1 - px0);
    const Yv = (v: number) => py0 + ((YB[1] - v) / (YB[1] - YB[0])) * (py1 - py0);
    const Zx = (x: number) => ZB[0] + ((x - px0) / (px1 - px0)) * (ZB[1] - ZB[0]);
    const Vy = (y: number) => YB[1] - ((y - py0) / (py1 - py0)) * (YB[1] - YB[0]);
    // paper
    for (let z = ZB[0]; z <= ZB[1]; z++) seg(ctx, Xz(z), py0, Xz(z), py1, "rgba(15,23,42,0.05)", 1);
    for (let v = YB[0]; v <= YB[1]; v++) seg(ctx, px0, Yv(v), px1, Yv(v), "rgba(15,23,42,0.05)", 1);
    seg(ctx, Xz(0), py0, Xz(0), py1, "rgba(15,23,42,0.28)", 1.2);
    seg(ctx, px0, Yv(0), px1, Yv(0), "rgba(15,23,42,0.28)", 1.2);
    [-4, 0, 4, 8].forEach((z) => text(ctx, num(z), Xz(z), py1 + 12, MUTED, 11, "center", 500));
    [-4, -2, 0, 2, 4].forEach((v) => text(ctx, num(v), px0 - 8, Yv(v), MUTED, 11, "right", 500));
    tag(ctx, T.z, px1, py1 + 28, MUTED, 12, "right", 650);
    tag(ctx, T.y, px0 + 6, py0 + 2, MUTED, 12, "left", 650);
    // the line, clipped to the box
    ctx.save();
    ctx.beginPath(); ctx.rect(px0, py0, px1 - px0, py1 - py0); ctx.clip();
    seg(ctx, Xz(ZB[0]), Yv(F.a * ZB[0] + F.bias), Xz(ZB[1]), Yv(F.a * ZB[1] + F.bias), C3, 3, undefined, "round");
    // the 25 outputs of the 3×3 branch go through the same line
    B3_MAP.flat().forEach((z) => disc(ctx, Xz(z), Yv(F.a * z + F.bias), 3.2, rgba(C3, 0.45)));
    // the centre: z = 7
    const zc = B3_CENTER, yc = F.a * zc + F.bias;
    seg(ctx, Xz(zc), Yv(0), Xz(zc), Yv(yc), AMB, 1.3, [4, 4]);
    seg(ctx, Xz(0), Yv(yc), Xz(zc), Yv(yc), AMB, 1.3, [4, 4]);
    disc(ctx, Xz(zc), Yv(yc), 6, "#ffffff", AMB, 2.6);
    // the intercept is the bias
    disc(ctx, Xz(0), Yv(F.bias), 5, OK);
    ctx.restore();
    tag(ctx, T.centre, Xz(zc) + (Xz(zc) + 110 > px1 ? -8 : 8), Yv(0) + 14, AMB, 11.5, Xz(zc) + 110 > px1 ? "right" : "left", 700);
    tag(ctx, `${T.icept} = ${fmt(F.bias)}`, Xz(0) + 10, Yv(F.bias) + (F.a >= 0 ? 14 : -14), OK, 12, "left", 700);
    // handles
    const ax = Xz(B.mu), ay = Yv(B.beta), bx = Xz(B.mu + B.sigma), by = Yv(B.beta + B.gamma);
    disc(ctx, ax, ay, 7, AMB, "#ffffff", 2);
    disc(ctx, bx, by, 7, C1, "#ffffff", 2);
    grip(ctx, ax, ay, AMB, t, f.fresh && !f.reduce);
    grip(ctx, bx, by, C1, t, f.fresh && !f.reduce);
    tag(ctx, T.hA, ax - 20, ay - 20, AMB, 12, "right", 700);
    tag(ctx, T.hB, bx > px1 - 110 ? bx - 20 : bx + 20, by - 20, C1, 12, bx > px1 - 110 ? "right" : "left", 700);
    if (f.fresh) tag(ctx, T.hint, px1 - 6, py1 - 14, AMB, 12, "right", 700);
    const r1 = (v: number) => Math.round(v * 10) / 10;
    f.add({ id: "a", x: ax, y: ay, move: (mx, my) => { bn.current = { ...bn.current, mu: r1(clamp(Zx(mx), -4, 8)), beta: r1(clamp(Vy(my), -3, 4)) }; setEdited(true); } });
    f.add({ id: "b", x: bx, y: by, move: (mx, my) => { const c = bn.current; bn.current = { ...c, sigma: r1(clamp(Zx(mx) - c.mu, 0.5, 6)), gamma: r1(clamp(Vy(my) - c.beta, -3, 4)) }; setEdited(true); } });

    // right: the kernel times the slope, the bias, both ways at the centre
    const rx = wide ? 566 : 16, ry = wide ? 44 : 334, kc0 = wide ? 22 : 20, kc1 = wide ? 30 : 28;
    cap(ctx, T.k, rx, ry - 12, C3, 12.5);
    grid(ctx, K3, rx, ry, kc0, { frame: C3, fill: (u, v) => signTint(K3[u][v]) });
    tag(ctx, `${T.times} = ${fmt(F.a)}`, rx + 3 * kc0 + 12, ry + 1.5 * kc0, INK, 13, "left", 700);
    const fx = wide ? w - 24 - 3 * kc1 : w - 16 - 3 * kc1, KF = scaleG(K3, F.a);
    cap(ctx, T.kf, fx, ry - 12, AMB, 12.5);
    grid(ctx, KF, fx, ry, kc1, { frame: AMB, fill: (u, v) => signTint(KF[u][v]), label: (u, v) => num(KF[u][v], 2) });
    const by2 = ry + 3 * kc1 + 30;
    tag(ctx, `${T.bias} = ${fmt(F.bias)}`, fx, by2, OK, 14, "left", 800);
    tag(ctx, `${T.slope} = ${fmt(F.a)}`, rx, by2, C3, 13, "left", 700);
    const vy = by2 + (wide ? 50 : 40), lh = wide ? 56 : 46;
    const lines: [string, string, string][] = [
      [T.viaBn, `(7 − ${fmt(B.mu, 1)}) / ${fmt(B.sigma, 1)} × ${fmt(B.gamma, 1)} ${B.beta < 0 ? "−" : "+"} ${fmt(Math.abs(B.beta), 1)}`, fmt(F.viaBn)],
      [T.viaFold, `${fmt(F.folded)} + (${fmt(F.bias)})`, fmt(F.viaFold)],
    ];
    lines.forEach(([name, expr, val], i) => {
      const y = vy + i * lh;
      cap(ctx, name, rx, y, MUTED, 12);
      tag(ctx, `${expr} =`, rx, y + 20, INK, wide ? 13.5 : 12.5, "left", 650);
      tag(ctx, val, w - (wide ? 24 : 16), y + 18, AMB, wide ? 24 : 20, "right", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={390} hm={584}>
      {edited ? <div className="ad-ctl ad-seg"><button type="button" onClick={() => { bn.current = { ...BN3 }; setEdited(false); }}>{T.reset}</button></div> : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03b · While training, the other image in the batch moves our output */
/* ------------------------------------------------------------------ */

const SHIFTS = [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3];
const Z_ALL = SHIFTS.flatMap((s) => B3_OTHER(s).flat()).concat(B3_MAP.flat());
const ZR: [number, number] = [Math.floor(Math.min(...Z_ALL)) - 1, Math.ceil(Math.max(...Z_ALL)) + 1];

export function BatchFig() {
  const T = repFig.batch;
  const [train, setTrain] = useState(true);
  const [si, setSi] = useState(2);
  const glide = useRef({ mu: 0, sd: 1, last: -1 });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 200 || h < 120) return;
    const wide = w >= 620, shift = SHIFTS[si], other = otherShifted(shift), oz = B3_OTHER(shift).flat(), ours = B3_MAP.flat();
    const st = trainModeCentre(other);
    const muT = train ? st.mean : BN3.mu, sdT = train ? st.std : BN3.sigma;
    const g = glide.current, dt = g.last < 0 ? 1 : Math.min(0.1, t - g.last);
    g.last = t;
    const k = f.reduce ? 1 : Math.min(1, dt * 7);
    g.mu += (muT - g.mu) * k; g.sd += (sdT - g.sd) * k;
    const out = (BN3.gamma * (B3_CENTER - g.mu)) / g.sd + BN3.beta;

    // the two images
    const tc = wide ? 20 : 17, tx = wide ? 20 : 16, ty = wide ? 52 : 42;
    const shade = (v: number) => rgba(INK, clamp(v / 9, 0, 1) * 0.55);
    const thumb = (img: Grid, x: number, y: number, name: string, col: string, a = 1) => {
      ctx.save(); ctx.globalAlpha *= a;
      cap(ctx, name, x, y - 12, col, 12.5);
      grid(ctx, img, x, y, tc, { frame: col, fill: (r, c) => shade(img[r][c]), color: (r, c) => (img[r][c] > 4.5 ? "#ffffff" : INK), label: (r, c) => num(img[r][c], 1), size: 11 });
      ctx.restore();
    };
    thumb(X, tx, ty, T.ours, C3);
    box(ctx, tx + CENTER[1] * tc, ty + CENTER[0] * tc, tc, tc, AMB, 2.2);
    const o2 = wide ? [tx, ty + 5 * tc + 40] : [w - 16 - 5 * tc, ty];
    thumb(other, o2[0], o2[1], T.other, MUTED, train ? 1 : 0.35);

    // the number line with both images' 3×3 branch outputs
    const lx0 = wide ? 180 : 16, lx1 = wide ? w - 290 : w - 16, ly = wide ? 150 : ty + 5 * tc + 112;
    const Xz = (z: number) => lx0 + ((z - ZR[0]) / (ZR[1] - ZR[0])) * (lx1 - lx0);
    tag(ctx, T.line, lx0, ly - 86, MUTED, 12, "left", 600);
    // the band: mean ± one standard deviation
    fillBox(ctx, Xz(g.mu - g.sd), ly - 66, Xz(g.mu + g.sd) - Xz(g.mu - g.sd), 120, rgba(AMB, 0.1));
    seg(ctx, Xz(g.mu), ly - 70, Xz(g.mu), ly + 58, AMB, 2);
    tag(ctx, `${T.mean} = ${fmt(g.mu)}`, Xz(g.mu) + 6, ly - 60, AMB, 12.5, "left", 800);
    tag(ctx, `${T.sd} = ${fmt(g.sd)}`, Xz(g.mu + g.sd) + 4, ly + 50, AMB, 12, "left", 700);
    seg(ctx, lx0, ly, lx1, ly, "rgba(15,23,42,0.3)", 1.2);
    for (let z = Math.ceil(ZR[0] / 4) * 4; z <= ZR[1]; z += 4) { seg(ctx, Xz(z), ly - 3, Xz(z), ly + 3, MUTED, 1); text(ctx, num(z), Xz(z), ly + 14, MUTED, 11, "center", 500); }
    const stack = (vals: number[], y: number, dir: number, col: string, a: number) => {
      const n = new Map<number, number>();
      vals.forEach((z) => { const k2 = Math.round(z * 2) / 2, i = n.get(k2) ?? 0; n.set(k2, i + 1); disc(ctx, Xz(z), y + dir * i * 7, 3.4, rgba(col, a)); });
    };
    stack(ours, ly - 16, -1, C3, 0.85);
    stack(oz, ly + 28, 1, "#7a828f", train ? 0.75 : 0.2);
    disc(ctx, Xz(B3_CENTER), ly - 16, 7, null, AMB, 2.4);
    tag(ctx, T.z7, Xz(B3_CENTER) + 10, ly - 30, AMB, 11.5, "left", 700);

    // the output
    const rx = wide ? w - 262 : 16, ry = wide ? 70 : ly + 118;
    cap(ctx, train ? T.stats : T.fixed, rx, ry - (wide ? 0 : 6), MUTED, 12);
    if (wide) {
      tag(ctx, T.out, rx, ry + 34, INK, 12.5, "left", 700);
      tag(ctx, fmt(out), rx, ry + 78, AMB, 38, "left", 800);
      tag(ctx, `(7 − μ) / σ × ${num(BN3.gamma)} + ${num(BN3.beta)}`, rx, ry + 118, MUTED, 12, "left", 600);
    } else {
      tag(ctx, T.out, rx, ry + 22, INK, 12, "left", 700);
      tag(ctx, fmt(out), w - 16, ry + 22, AMB, 28, "right", 800);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={310} hm={410}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        <span>{T.mode}</span>
        <button type="button" className={train ? "on" : ""} onClick={() => setTrain(true)}>{T.train}</button>
        <button type="button" className={!train ? "on" : ""} onClick={() => setTrain(false)}>{T.infer}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.shift} <b>{SHIFTS[si] > 0 ? "+" : ""}{num(SHIFTS[si], 1)}</b></span>
        <input type="range" min={0} max={SHIFTS.length - 1} step={1} value={si} onChange={(e) => setSi(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

