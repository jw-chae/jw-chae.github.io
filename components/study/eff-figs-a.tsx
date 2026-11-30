"use client";

/** Efficiency essay figures for 01 (parameters and MACs), 02 (compute and memory, the roofline), 03 (depthwise separable). */

import { useEffect, useRef, useState } from "react";
import { useInView } from "@/components/anomaly/lib";
import { AREA, BW_MAX, BW_MIN, DEVICE, DW, H_MAX, H_MIN, L1, L1_COST, PER_NUMBER, PW, SEP_FUSED, cost, countAt, sepCompare, withBw } from "./eff-math";
import { COL, INK, MUTED, clamp, disc, grip, lerp, rgba, seg, span, tag, text, textWidth, useFig } from "./fig-kit";
import type { Ctx } from "./kit";
import { Figure } from "./fig-frame";
import { effFig } from "./eff-essay-copy";
import { C, RI, RP, RX, RY, follow, hatch, int, mb, ridgeMark, roofBox, roofGrid, roofLegend, roofLine, times, tween, us, useStamp } from "./eff-figkit";

const PEAK = DEVICE.peak;
const BASE = countAt(56);

/** Horizontal bar on a light track; v is a share of the track. */
function bar(ctx: Ctx, x: number, y: number, w: number, h: number, v: number, color: string) {
  ctx.save();
  ctx.fillStyle = "rgba(15,23,42,0.06)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, v)) * w, h);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* 01a · The kernel stamps every position; resize the map               */
/* ------------------------------------------------------------------ */

export function SweepFig() {
  const T = effFig.sweep;
  const [H, setH] = useState(56);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620;
    const S = wide ? Math.min(h - 76, w * 0.4) : w - 80;
    const c = S / H_MAX, side = H * c;
    const mx = wide ? 36 : (w - S) / 2, my = wide ? 46 : 40;
    const cnt = countAt(H);
    // the footprint of the largest map, and the map itself
    tag(ctx, `${T.map} ${H}×${H}`, mx, my - 20, INK, 13.5, "left", 800);
    ctx.save();
    ctx.strokeStyle = "rgba(15,23,42,0.14)"; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
    ctx.strokeRect(mx + 0.5, my + 0.5, S, S);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = "#ffffff"; ctx.fillRect(mx, my, side, side);
    ctx.strokeStyle = "rgba(15,23,42,0.45)"; ctx.lineWidth = 1.4; ctx.strokeRect(mx + 0.5, my + 0.5, side, side);
    ctx.restore();
    // the sweep: one pass, a short hold, again
    const run = 2.8, cyc = 4.3;
    const el = F.reduce ? run : stamp(String(H), t) % cyc;
    const p = clamp(el / run, 0, 1);
    const n = cnt.positions, done = Math.min(n, Math.floor(p * n));
    const row = Math.floor(done / H), col = done % H;
    ctx.save();
    ctx.fillStyle = rgba(C.cmp, 0.26);
    ctx.fillRect(mx, my, side, Math.min(row, H) * c);
    if (row < H) ctx.fillRect(mx, my + row * c, col * c, c);
    ctx.restore();
    if (p < 1) {
      const x0 = mx + Math.max(0, col - 1) * c, y0 = my + Math.max(0, row - 1) * c;
      const x1 = mx + Math.min(H, col + 2) * c, y1 = my + Math.min(H, row + 2) * c;
      ctx.save();
      ctx.fillStyle = rgba(C.mem, 0.55); ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.strokeStyle = C.mem; ctx.lineWidth = 2; ctx.strokeRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2);
      ctx.restore();
      disc(ctx, (x0 + x1) / 2, (y0 + y1) / 2, 11, null, rgba(C.mem, 0.45), 1.4);
    }
    // the corner handle
    const hx = mx + side, hy = my + side;
    grip(ctx, hx, hy, C.cmp, t, F.fresh && !F.reduce);
    if (F.fresh) tag(ctx, T.hint, hx + 20, hy + 2, C.cmp, 12, "left", 700);
    F.add({
      id: "corner", x: hx, y: hy, r: 24,
      move: (px, py) => {
        const s = (px - mx + (py - my)) / 2, nh = clamp(Math.round(s / c), H_MIN, H_MAX);
        if (nh !== H) setH(nh);
      },
    });
    // readouts: the parameter count stays, the MAC count follows the area
    const rx = wide ? Math.max(mx + S + 56, w * 0.5) : 16, rw = wide ? w - rx - 30 : w - 32;
    let ry = wide ? 44 : my + S + 34;
    const gap = wide ? 74 : 66, bh = wide ? 12 : 10, big = wide ? 22 : 18;
    const tickX = rx + rw / 4;
    const row3 = (name: string, val: string, color: string, v: number, note: string, right: string, atTick: boolean) => {
      tag(ctx, name, rx, ry, color, 13.5, "left", 800);
      tag(ctx, val, rx + rw, ry - 2, color, big, "right", 800);
      bar(ctx, rx, ry + 16, rw, bh, v, color);
      seg(ctx, tickX, ry + 12, tickX, ry + 20 + bh, rgba(INK, 0.55), 1.4);
      tag(ctx, note, rx, ry + 30 + bh, MUTED, 12, "left", 600);
      if (atTick) tag(ctx, right, tickX + 6, ry + 30 + bh, rgba(INK, 0.7), 12, "left", 600);
      else tag(ctx, right, rx + rw, ry + 30 + bh, color, 13, "right", 800);
      ry += gap;
    };
    row3(T.params, int(cnt.params), C.par, 1 / 4, T.same, T.base, true);
    const doneMacs = done * cnt.perPos;
    row3(T.macs, int(doneMacs), C.cmp, doneMacs / BASE.macs / 4, `${T.stamped} ${int(done)} / ${int(n)}`, times(cnt.macs / BASE.macs), false);
    tag(ctx, T.perPos, rx, ry - (wide ? 4 : 2), MUTED, 12, "left", 600);
    // the stamp set itself: 64 kernels of 3×3×64, the same whatever the map size
    if (wide) {
      const ky = ry + 26, kc = 11, kg = 3;
      for (let i = 0; i < 64; i++) {
        const x = rx + (i % 16) * (kc + kg), y = ky + Math.floor(i / 16) * (kc + kg);
        ctx.save(); ctx.fillStyle = rgba(C.par, 0.22); ctx.fillRect(x, y, kc, kc); ctx.strokeStyle = rgba(C.par, 0.8); ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, kc - 1, kc - 1); ctx.restore();
      }
      tag(ctx, T.kernels, rx + 16 * (kc + kg) + 12, ky + 2 * (kc + kg) - kg / 2, C.par, 12.5, "left", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={400} hm={540}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.size}>
        <span>{T.size}</span>
        {[28, 56, 112].map((v) => <button key={v} type="button" className={H === v ? "on" : ""} onClick={() => setH(v)}>{`${v}×${v}`}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b · MACs as a rectangle: parameters across, positions up            */
/* ------------------------------------------------------------------ */

export function AreaFig() {
  const T = effFig.area;
  const [sel, setSel] = useState(0);
  const tw = useRef({ w: tween(1), h: tween(1) });
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, a = AREA[sel], b = AREA[0];
    const rw = follow(tw.current.w, a.params / b.params, t, F.reduce), rh = follow(tw.current.h, a.positions / b.positions, t, F.reduce);
    const ox = wide ? 92 : 58, oy = wide ? h - 62 : 226;
    const maxW = wide ? w * 0.6 - ox : w - ox - 18, W1 = maxW / 4, H1 = wide ? oy - 40 : 186;
    // axes
    seg(ctx, ox, oy, ox + maxW + 8, oy, rgba(C.par, 0.6), 1.6);
    seg(ctx, ox, oy, ox, oy - H1 - 12, rgba(INK, 0.45), 1.6);
    tag(ctx, T.width, ox, oy + 38, C.par, 12, "left", 700);
    ctx.save(); ctx.translate(ox - (wide ? 54 : 40), oy - H1 / 2); ctx.rotate(-Math.PI / 2); text(ctx, T.height, 0, 0, INK, 12, "center", 700); ctx.restore();
    // the original rectangle, dashed
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = rgba(INK, 0.4); ctx.lineWidth = 1.3; ctx.strokeRect(ox, oy - H1, W1, H1); ctx.restore();
    if (sel !== 0) tag(ctx, T.base, ox + W1 + 6, oy - H1 + 10, MUTED, 11.5, "left", 600);
    // the current rectangle
    const cw = rw * W1, ch = rh * H1;
    ctx.save(); ctx.fillStyle = rgba(C.cmp, 0.2); ctx.fillRect(ox, oy - ch, cw, ch); ctx.strokeStyle = C.cmp; ctx.lineWidth = 2.2; ctx.strokeRect(ox, oy - ch, cw, ch); ctx.restore();
    const lab = `${T.area} ${times(a.macs / b.macs)}`;
    if (cw > textWidth(ctx, lab, 13, 800) + 16 && ch > 30) text(ctx, lab, ox + cw / 2, oy - ch / 2, C.cmp, 13, "center", 800);
    else tag(ctx, lab, ox + cw + 8, oy - ch / 2, C.cmp, 13, "left", 800);
    // values on the axes
    seg(ctx, ox + cw, oy - 4, ox + cw, oy + 4, C.par, 2);
    tag(ctx, int(a.params), ox + cw, oy + (wide ? 18 : 18), C.par, 12, cw > maxW * 0.7 ? "right" : "center", 700);
    seg(ctx, ox - 4, oy - ch, ox + 4, oy - ch, INK, 2);
    tag(ctx, int(a.positions), ox - 7, oy - ch, INK, 12, "right", 700);
    // readouts
    const rx = wide ? w * 0.64 : 16, ry0 = wide ? 70 : oy + 70, lh = wide ? 46 : 30;
    const rows: [string, string, string][] = [
      [T.rows[0], `${times(a.params / b.params)}  ${int(a.params)}`, C.par],
      [T.rows[1], `${times(a.positions / b.positions)}  ${int(a.positions)}`, INK],
      [T.rows[2], `${times(a.macs / b.macs)}  ${int(a.macs)}`, C.cmp],
    ];
    if (wide) tag(ctx, T.variants[sel], rx, ry0 - 34, INK, 15, "left", 800);
    rows.forEach(([k, v, col], i) => {
      tag(ctx, k, rx, ry0 + i * lh, col, 13, "left", 800);
      tag(ctx, v, wide ? w - 24 : w - 16, ry0 + i * lh, col, wide ? 15 : 13, "right", 800);
    });
    tag(ctx, T.rule, rx, ry0 + 3 * lh + (wide ? 0 : -6), MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={350} hm={420}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.change}>
        {T.variants.map((s, i) => <button key={s} type="button" className={sel === i ? "on" : ""} onClick={() => setSel(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02a · Computing and moving bytes run side by side; the longer wins   */
/* ------------------------------------------------------------------ */

const SHARE = [L1_COST.wBytes / L1_COST.bytes, (L1.read * 2) / L1_COST.bytes, (L1.write * 2) / L1_COST.bytes];

export function RaceFig() {
  const T = effFig.race;
  const [bw, setBw] = useState(40);
  const tm = useRef(tween(L1_COST.memory));
  const intro = useRef({ want: false, t0: -1 });
  const { ref: wrapRef, inView } = useInView<HTMLDivElement>(0.4);
  useEffect(() => { if (inView) intro.current.want = true; }, [inView]);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, cs = cost(L1, 1, withBw(bw));
    const mem = follow(tm.current, cs.memory, t, F.reduce), comp = cs.compute, end = Math.max(comp, mem);
    // the first time it is seen, both bars grow on one clock
    const I = intro.current;
    let clock = 1e9;
    if (!F.reduce) {
      if (!I.want) clock = 0;
      else { if (I.t0 < 0) I.t0 = t; clock = Math.max(0, (t - I.t0 - 0.3) * 55); }
    }
    const ax0 = wide ? 150 : 16, ax1 = w - (wide ? 34 : 16), tMax = 100;
    const X = (v: number) => ax0 + (Math.min(v, tMax) / tMax) * (ax1 - ax0);
    const lh = wide ? 34 : 28, y1 = wide ? 60 : 62, y2 = wide ? 128 : 132, ya = y2 + lh + 18;
    // lane names
    if (wide) {
      tag(ctx, T.compute, 24, y1 + lh / 2 - 8, C.cmp, 14, "left", 800);
      tag(ctx, T.peak, 24, y1 + lh / 2 + 10, MUTED, 12, "left", 600);
      tag(ctx, T.memory, 24, y2 + lh / 2 - 8, C.mem, 14, "left", 800);
      tag(ctx, `${bw} GB/s`, 24, y2 + lh / 2 + 10, MUTED, 12, "left", 600);
    } else {
      tag(ctx, `${T.compute} · ${T.peak}`, ax0, y1 - 11, C.cmp, 12.5, "left", 800);
      tag(ctx, `${T.memory} · ${bw} GB/s`, ax0, y2 - 11, C.mem, 12.5, "left", 800);
    }
    // tracks
    ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(ax0, y1, ax1 - ax0, lh); ctx.fillRect(ax0, y2, ax1 - ax0, lh); ctx.restore();
    // compute bar
    const cShow = Math.min(comp, clock);
    ctx.save(); ctx.fillStyle = C.cmp; ctx.fillRect(ax0, y1, X(cShow) - ax0, lh); ctx.restore();
    if (cShow >= comp - 0.01) {
      const s = us(comp);
      if (X(comp) - ax0 > textWidth(ctx, s, 13, 800) + 14) text(ctx, s, X(comp) - 8, y1 + lh / 2, "#ffffff", 13, "right", 800);
    }
    // waiting: the compute units idle until the bytes arrive
    if (mem > comp + 0.05 && clock > comp) {
      const xw = X(comp), ww = X(Math.min(mem, clock)) - xw;
      hatch(ctx, xw, y1, ww, lh, rgba(C.cmp, 0.45));
      const s = `${T.wait} ${Math.round((1 - comp / mem) * 100)}%`;
      if (ww > textWidth(ctx, s, 12, 700) + 12) tag(ctx, s, xw + ww / 2, y1 + lh / 2, C.cmp, 12, "center", 700);
    }
    // memory bar, split by what is moved
    const mShow = Math.min(mem, clock), mw = X(mShow) - ax0;
    const cols = [C.memW, C.memIn, C.memOut];
    let cx = ax0;
    SHARE.forEach((sh, i) => {
      const sw = mw * sh;
      ctx.save(); ctx.fillStyle = cols[i]; ctx.fillRect(cx, y2, Math.max(0, sw - 1), lh); ctx.restore();
      if (i > 0 && sw > textWidth(ctx, T.parts[i], 12, 700) + 10 && mShow >= mem - 0.01) text(ctx, T.parts[i], cx + sw / 2, y2 + lh / 2, "#ffffff", 12, "center", 700);
      cx += sw;
    });
    if (mShow >= mem - 0.01) {
      const s = us(mem), lx = X(mem) + (clock >= end ? 24 : 8);
      if (lx + textWidth(ctx, s, 13, 800) < ax1 + 10) tag(ctx, s, lx, y2 + lh / 2, C.mem, 13, "left", 800);
      else tag(ctx, s, X(mem), y2 - 11, C.mem, 13, "right", 800);
    }
    // the finish line
    if (clock >= end) {
      const xf = X(end);
      seg(ctx, xf, y1 - 12, xf, y2 + lh + 6, INK, 2, [5, 4]);
      const s = `${T.time} ${us(end)}`, al = xf > ax1 - 90 ? "right" : xf < ax0 + 90 ? "left" : "center";
      tag(ctx, s, xf, wide ? y1 - 22 : y1 - 30, INK, 13.5, al, 800);
    }
    // the time axis
    for (let v = 0; v <= tMax; v += 20) {
      const x = X(v);
      seg(ctx, x, ya - 6, x, ya - 1, rgba(INK, 0.4), 1);
      text(ctx, v === tMax ? `${v} µs` : String(v), x, ya + 7, MUTED, 11.5, v === tMax ? "right" : "center", 600);
    }
    // what the bytes are, and which side sets the time
    const legY = ya + (wide ? 30 : 30);
    let lx = ax0;
    T.parts.forEach((p, i) => {
      ctx.save(); ctx.fillStyle = cols[i]; ctx.fillRect(lx, legY - 6, 12, 12); ctx.restore();
      const s = `${p} ${Math.round(SHARE[i] * 100)}%`;
      tag(ctx, s, lx + 17, legY, MUTED, 12, "left", 600);
      lx += textWidth(ctx, s, 12, 600) + 34;
    });
    tag(ctx, `= ${mb(L1_COST.bytes)}`, lx - 10, legY, MUTED, 12, "left", 700);
    const bound = mem > comp ? T.mb : T.cb;
    tag(ctx, bound, wide ? ax1 : ax1, wide ? legY : legY + 24, mem > comp ? C.mem : C.cmp, 13.5, "right", 800);
    // drag the end of the memory bar
    const hx = X(cs.memory), hy = y2 + lh / 2;
    if (clock >= end) {
      grip(ctx, hx, hy, C.mem, t, F.fresh && !F.reduce);
      if (F.fresh) tag(ctx, wide ? T.hint : T.hintShort, wide ? hx + 18 : hx + 64, wide ? (y1 + lh + y2) / 2 : hy, C.mem, 12, "left", 700);
    }
    F.add({
      id: "mem", x: hx, y: hy, r: 24,
      move: (px) => {
        const tt = clamp(((px - ax0) / (ax1 - ax0)) * tMax, 5, tMax);
        const nb = clamp(Math.round(L1_COST.bytes / (tt * 1e-6) / 1e9), BW_MIN, BW_MAX);
        if (nb !== bw) setBw(nb);
      },
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={262} hm={290} wrapRef={wrapRef}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.bw} <b>{bw} GB/s</b></span>
        <input type="range" min={BW_MIN} max={BW_MAX} step={1} value={bw} onChange={(e) => setBw(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02b · The roofline: drag the layer across the ridge point            */
/* ------------------------------------------------------------------ */

export function RoofFig() {
  const T = effFig.roof;
  const [low, setLow] = useState(false);
  const [moved, setMoved] = useState(false);
  const iRef = useRef(L1_COST.intensity);
  const tb = useRef(tween(40e9));
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620;
    const R = wide ? roofBox(72, 30, w * 0.6 - 72, h - 80) : roofBox(56, 30, w - 70, h - 240);
    const bwv = follow(tb.current, low ? 10e9 : 40e9, t, F.reduce);
    roofGrid(ctx, R, T.x, T.y, !wide);
    if (low) roofLine(ctx, R, PEAK, 40e9, 0.2, 2);
    roofLine(ctx, R, PEAK, bwv, 1, 3);
    roofLegend(ctx, R, T.roofName, `${T.slope} ${Math.round(bwv / 1e9)} GB/s`);
    ridgeMark(ctx, R, PEAK, bwv, `${T.ridge} ${Math.round(PEAK / bwv)}`);
    // where the chapter's conv sits, once the dot has been moved
    const I0 = L1_COST.intensity;
    if (moved) {
      const gx = RX(R, I0), gy = RY(R, Math.min(PEAK, bwv * I0));
      disc(ctx, gx, gy, 6, "#ffffff", rgba(INK, 0.45), 1.6);
      tag(ctx, T.ghost, gx, gy + 18, MUTED, 11.5, "center", 600);
    }
    const I = iRef.current, p = Math.min(PEAK, bwv * I), x = RX(R, I), y = RY(R, p);
    const memb = bwv * I < PEAK - 1;
    seg(ctx, x, y + 9, x, R.y + R.h, rgba(INK, 0.25), 1, [3, 3]);
    disc(ctx, x, y, 8.5, memb ? C.mem : C.cmp, "#ffffff", 2.2);
    grip(ctx, x, y, memb ? C.mem : C.cmp, t, F.fresh && !F.reduce);
    tag(ctx, T.layer, x + (x > R.x + R.w - 80 ? -14 : 14), y + 16, INK, 12.5, x > R.x + R.w - 80 ? "right" : "left", 800);
    if (F.fresh) tag(ctx, T.hint, x, y + 38, INK, 12, "center", 700);
    F.add({ id: "dot", x, y, r: 26, move: (px) => { iRef.current = clamp(RI(R, px), 2, 1500); if (!moved) setMoved(true); } });
    // readouts
    const rx = wide ? w * 0.6 + 36 : 16, ry = wide ? 58 : R.y + R.h + 62, lh = wide ? 50 : 32;
    const time = (L1_COST.flops / p) * 1e6;
    const rows: [string, string, string][] = [
      [T.intensity, `${I.toFixed(1)} FLOP/B`, INK],
      [T.speed, `${(p / 1e12).toFixed(2)} TFLOP/s`, memb ? C.mem : C.cmp],
      [T.time, us(time), INK],
    ];
    rows.forEach(([k, v, col], i) => {
      tag(ctx, k, rx, ry + i * lh, MUTED, 12.5, "left", 700);
      tag(ctx, v, wide ? w - 24 : w - 16, ry + i * lh, col, wide ? 17 : 14, "right", 800);
    });
    tag(ctx, memb ? T.mb : T.cb, rx, ry + 3 * lh - (wide ? 6 : 4), memb ? C.mem : C.cmp, 13.5, "left", 800);
    tag(ctx, T.flops, rx, ry + 3 * lh + (wide ? 22 : 20), MUTED, 12, "left", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={520}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.bw}>
        <span>{T.bw}</span>
        <button type="button" className={!low ? "on" : ""} onClick={() => setLow(false)}>40 GB/s</button>
        <button type="button" className={low ? "on" : ""} onClick={() => setLow(true)}>10 GB/s</button>
        {moved ? <button type="button" onClick={() => { iRef.current = L1_COST.intensity; setMoved(false); }}>{T.reset}</button> : null}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03a · What one output number reads: a brick, or a patch then a needle */
/* ------------------------------------------------------------------ */

type Stk = { x: number; y: number; s: number; n: number; d: number; dx: number; dy: number };
const cellXY = (S: Stk, k: number, r: number, c: number) => [S.x + c * S.s + k * S.dx, S.y + r * S.s - k * S.dy];
const STK_N = 7, STK_D = 8, MID = 3;

function slices(ctx: Ctx, S: Stk, alpha: number) {
  if (alpha <= 0.01) return;
  for (let k = S.d - 1; k >= 0; k--) {
    const [x, y] = cellXY(S, k, 0, 0), L = S.n * S.s;
    ctx.save();
    ctx.fillStyle = `rgba(15,23,42,${0.03 * alpha})`; ctx.fillRect(x, y, L, L);
    ctx.strokeStyle = `rgba(15,23,42,${(k === 0 ? 0.5 : 0.2) * alpha})`; ctx.lineWidth = k === 0 ? 1.3 : 1;
    ctx.strokeRect(x + 0.5, y + 0.5, L, L);
    ctx.restore();
  }
  const [x0, y0] = cellXY(S, 0, 0, 0);
  ctx.save(); ctx.strokeStyle = `rgba(15,23,42,${0.1 * alpha})`; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 1; i < S.n; i++) { ctx.moveTo(x0 + i * S.s, y0); ctx.lineTo(x0 + i * S.s, y0 + S.n * S.s); ctx.moveTo(x0, y0 + i * S.s); ctx.lineTo(x0 + S.n * S.s, y0 + i * S.s); }
  ctx.stroke(); ctx.restore();
}

/** Highlight rows × cols cells starting at (r, c) on slice k. */
function mark(ctx: Ctx, S: Stk, k: number, r: number, c: number, rows: number, cols: number, color: string, a: number) {
  if (a <= 0.01) return;
  const [x, y] = cellXY(S, k, r, c);
  ctx.save();
  ctx.fillStyle = rgba(color, 0.5 * a); ctx.fillRect(x, y, cols * S.s, rows * S.s);
  ctx.strokeStyle = rgba(color, 0.95 * a); ctx.lineWidth = 1.4; ctx.strokeRect(x + 0.5, y + 0.5, cols * S.s - 1, rows * S.s - 1);
  ctx.restore();
}

const stkW = (S: Stk) => S.n * S.s + (S.d - 1) * S.dx;
const centre = (S: Stk, k: number) => { const [x, y] = cellXY(S, k, MID, MID); return [x + S.s / 2, y + S.s / 2]; };

export function AnatomyFig() {
  const T = effFig.anat;
  const [sep, setSep] = useState(false);
  const [run, setRun] = useState(0);
  const tm = useRef(tween(0));
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, m = follow(tm.current, sep ? 1 : 0, t, F.reduce, 6);
    const el = F.reduce ? 9 : stamp(`${sep}${run}`, t);
    const s = wide ? 16 : 9, dx = wide ? 10 : 5, dy = wide ? 7 : 4;
    const top = wide ? 30 : 24, y = top + (STK_D - 1) * dy;
    // on a phone the step names sit under the stack they produce
    const opY = y + STK_N * s + 32;
    const opName = (label: string, x: number, color: string, a: number) => {
      if (a > 0.5) tag(ctx, label, x, opY, color, 11, "center", 700);
    };
    const base: Stk = { x: 0, y, s, n: STK_N, d: STK_D, dx, dy }, sw = stkW(base);
    const at = (cx: number): Stk => ({ ...base, x: cx - sw / 2 });
    const In = at(lerp(w * (wide ? 0.27 : 0.25), w * (wide ? 0.17 : 0.15), m));
    const Md = at(w * 0.5);
    const Out = at(lerp(w * (wide ? 0.73 : 0.75), w * (wide ? 0.83 : 0.85), m));
    slices(ctx, In, 1);
    slices(ctx, Md, m);
    slices(ctx, Out, 1);
    const ny = y + STK_N * s + (wide ? 20 : 16), fs = wide ? 12.5 : 11;
    tag(ctx, T.input, In.x + sw / 2, ny, INK, fs, "center", 700);
    if (m > 0.5) tag(ctx, T.mid, Md.x + sw / 2, ny, rgba(INK, m), fs, "center", 700);
    tag(ctx, T.output, Out.x + sw / 2, ny, INK, fs, "center", 700);
    const arrowY = y + STK_N * s / 2 - (STK_D * dy) / 2;
    const arrow = (x1: number, x2: number, color: string, a: number) => {
      if (a <= 0.02 || x2 - x1 < 10) return;
      seg(ctx, x1, arrowY, x2 - 6, arrowY, rgba(color, a), 2);
      ctx.save(); ctx.fillStyle = rgba(color, a); ctx.beginPath(); ctx.moveTo(x2, arrowY); ctx.lineTo(x2 - 8, arrowY - 5); ctx.lineTo(x2 - 8, arrowY + 5); ctx.closePath(); ctx.fill(); ctx.restore();
    };
    if (!sep) {
      // a 3×3×64 brick, front slice to back, then one output number
      for (let k = STK_D - 1; k >= 0; k--) mark(ctx, In, k, MID - 1, MID - 1, 3, 3, C.cmp, span(el, 0.15 + 0.07 * k, 0.3 + 0.07 * k));
      const g = span(el, 0.85, 1.15);
      arrow(In.x + sw + 6, Out.x - 6, C.cmp, g * (1 - m));
      mark(ctx, Out, 0, MID, MID, 1, 1, C.cmp, span(el, 1.1, 1.3));
      if (wide && g > 0.5) tag(ctx, T.both, (In.x + sw + Out.x) / 2, arrowY - 18, C.cmp, 12.5, "center", 700);
      if (!wide) opName(T.both, Out.x + sw / 2, C.cmp, g);
    } else {
      // depthwise: each channel's own 3×3 patch makes one number on that channel
      for (let k = STK_D - 1; k >= 0; k--) {
        const a = span(el, 0.2 + 0.11 * (STK_D - 1 - k), 0.34 + 0.11 * (STK_D - 1 - k));
        mark(ctx, In, k, MID - 1, MID - 1, 3, 3, C.ok, a);
        mark(ctx, Md, k, MID, MID, 1, 1, C.ok, a);
      }
      const g1 = span(el, 0.2, 0.5);
      arrow(In.x + sw + 6, Md.x - 6, C.ok, g1 * m);
      if (wide && g1 > 0.5) tag(ctx, T.gather, (In.x + sw + Md.x) / 2, arrowY - 18, C.ok, 12.5, "center", 700);
      if (!wide) opName(T.gather, Md.x + sw / 2, C.ok, g1);
      // pointwise: a 1×1 needle through every channel makes one output number
      const g2 = span(el, 1.25, 1.55);
      if (g2 > 0) {
        const [fx, fy] = centre(Md, 0), [bx, by] = centre(Md, STK_D - 1);
        seg(ctx, fx, fy, bx, by, rgba(C.par, g2), 4, undefined, "round");
        for (let k = 0; k < STK_D; k++) { const [cx, cy] = centre(Md, k); disc(ctx, cx, cy, 2.6, rgba(C.par, g2), null); }
      }
      arrow(Md.x + sw + 6, Out.x - 6, C.par, g2 * m);
      if (wide && g2 > 0.5) tag(ctx, T.mix, (Md.x + sw + Out.x) / 2, arrowY - 18, C.par, 12.5, "center", 700);
      if (!wide) opName(T.mix, Out.x + sw / 2, C.par, g2);
      mark(ctx, Out, 0, MID, MID, 1, 1, C.par, span(el, 1.5, 1.7));
    }
    // the count behind one number
    const ry = ny + (wide ? 38 : 46), big = wide ? 20 : 15;
    if (!sep) {
      tag(ctx, T.per, w / 2, ry, MUTED, 12.5, "center", 700);
      tag(ctx, `3 × 3 × 64 = ${PER_NUMBER.std}`, w / 2, ry + (wide ? 30 : 26), C.cmp, big, "center", 800);
    } else {
      const total = PER_NUMBER.dw + PER_NUMBER.pw;
      tag(ctx, T.per, w / 2, ry, MUTED, 12.5, "center", 700);
      const a = `${T.dw} ${PER_NUMBER.dw}`, b = ` + ${T.pw} ${PER_NUMBER.pw}`, c2 = ` = ${total}`;
      const wa = textWidth(ctx, a, big, 800), wb = textWidth(ctx, b, big, 800), wc = textWidth(ctx, c2, big, 800);
      const x0 = w / 2 - (wa + wb + wc) / 2, yy = ry + (wide ? 30 : 26);
      tag(ctx, a, x0, yy, C.ok, big, "left", 800);
      tag(ctx, b, x0 + wa, yy, C.par, big, "left", 800);
      tag(ctx, c2, x0 + wa + wb, yy, INK, big, "left", 800);
      tag(ctx, `${PER_NUMBER.std} ÷ ${total} = ${(PER_NUMBER.std / total).toFixed(2)}`, w / 2, yy + (wide ? 28 : 24), MUTED, 12.5, "center", 700);
    }
  });
  return (
    <Figure canvasRef={ref} props={props} h={330} hm={260}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.mode}>
        {T.modes.map((s, i) => <button key={s} type="button" className={sep === (i === 1) ? "on" : ""} onClick={() => setSep(i === 1)}>{s}</button>)}
        <button type="button" onClick={() => setRun((r) => r + 1)}>{T.replay}</button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03b · MACs, bytes and time of the split layer, against the original   */
/* ------------------------------------------------------------------ */

const SEP40 = sepCompare(40);
const SEP_ROWS = [SEP40.std, SEP40.fused, SEP40.split];

export function SepBarsFig() {
  const T = effFig.sepbars;
  const [sel, setSel] = useState(0);
  const tw = useRef([tween(1), tween(1), tween(1)]);
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620, r = SEP_ROWS[sel], b = SEP_ROWS[0];
    const vals = [r.flops / b.flops, r.bytes / b.bytes, r.time / b.time];
    const abs = [`${(r.flops / 2e6).toFixed(1)}M MACs`, mb(r.bytes), us(r.time)];
    const memb = r.parts.some((p) => p.bound === "memory");
    const cols = [C.cmp, C.mem, memb ? C.mem : C.cmp];
    const bx = wide ? 168 : 16, bw = wide ? w - bx - 150 : w - 32, scale = 2;
    const y0 = wide ? 52 : 46, gap = wide ? 66 : 74, bh = wide ? 26 : 22;
    tag(ctx, T.variants[sel], wide ? 24 : 16, 20, INK, 14, "left", 800);
    vals.forEach((v0, i) => {
      const v = follow(tw.current[i], v0, t, F.reduce), y = y0 + i * gap + (wide ? 0 : 18);
      if (wide) tag(ctx, T.rows[i], 24, y + bh / 2, cols[i], 13.5, "left", 800);
      else tag(ctx, T.rows[i], bx, y - 12, cols[i], 13, "left", 800);
      bar(ctx, bx, y, bw, bh, v / scale, cols[i]);
      const tx = bx + bw / scale;
      seg(ctx, tx, y - 5, tx, y + bh + 5, rgba(INK, 0.6), 1.6);
      const s = v0.toFixed(2);
      const ex = bx + (bw * Math.min(v, scale)) / scale;
      if (ex - bx > textWidth(ctx, s, 13, 800) + 14) text(ctx, s, ex - 8, y + bh / 2, "#ffffff", 13, "right", 800);
      else tag(ctx, s, ex + 8, y + bh / 2, cols[i], 13, "left", 800);
      tag(ctx, abs[i], wide ? w - 24 : w - 16, wide ? y + bh / 2 : y - 12, MUTED, 12.5, "right", 700);
    });
    const ty = y0 + 3 * gap + (wide ? -10 : 8);
    tag(ctx, T.base, bx + bw / scale, ty, MUTED, 11.5, "center", 600);
    tag(ctx, memb ? T.mb : T.cb, wide ? w - 24 : w - 16, ty, memb ? C.mem : C.cmp, 13, "right", 800);
  });
  return (
    <Figure canvasRef={ref} props={props} h={260} hm={330}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.layer}>
        <span>{T.layer}</span>
        {T.variants.map((s, i) => <button key={s} type="button" className={sel === i ? "on" : ""} onClick={() => setSel(i)}>{s}</button>)}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 03c · The same layers on the roofline; drag the slope (bandwidth)    */
/* ------------------------------------------------------------------ */

const SEP_DOTS = [
  { I: cost(L1).intensity, main: true, k: 0 },
  { I: cost(SEP_FUSED).intensity, main: true, k: 1 },
  { I: cost(DW).intensity, main: false, k: 2 },
  { I: cost(PW).intensity, main: false, k: 3 },
];
const SLOPE_I = 8;

export function SepRoofFig() {
  const T = effFig.seproof;
  const [bw, setBw] = useState(40);
  const tb = useRef(tween(40e9));
  const { ref, props } = useFig((ctx, w, h, t, F) => {
    const wide = w >= 620;
    const R = wide ? roofBox(72, 30, w * 0.58 - 72, h - 80) : roofBox(56, 30, w - 70, h - 240);
    const bwv = follow(tb.current, bw * 1e9, t, F.reduce, 10);
    roofGrid(ctx, R, effFig.roof.x, effFig.roof.y, !wide);
    roofLine(ctx, R, PEAK, bwv, 1, 3);
    roofLegend(ctx, R, effFig.roof.roofName, `${effFig.roof.slope} ${bw} GB/s`);
    ridgeMark(ctx, R, PEAK, bwv, `${effFig.roof.ridge} ${Math.round(PEAK / bwv)}`);
    // the two halves of the split layer, joined
    const pt = (I: number) => [RX(R, I), RY(R, Math.min(PEAK, bwv * I))];
    const [ax, ay] = pt(SEP_DOTS[2].I), [bx2, by2] = pt(SEP_DOTS[3].I);
    seg(ctx, ax, ay, bx2, by2, rgba(INK, 0.25), 1.2, [3, 3]);
    SEP_DOTS.forEach((d) => {
      const [x, y] = pt(d.I), memb = bwv * d.I < PEAK - 1, col = memb ? C.mem : C.cmp;
      disc(ctx, x, y, d.main ? 8 : 5.5, d.main ? col : "#ffffff", d.main ? "#ffffff" : col, 2);
      const name = T.names[d.k];
      if (d.k === 0) tag(ctx, name, x, y + 23, INK, 12.5, "center", 800);
      else if (d.k === 1) tag(ctx, name, x - 12, y - 12, INK, 12.5, "right", 800);
      else tag(ctx, name, x + (d.k === 2 ? -10 : 9), y + 15, MUTED, 11.5, d.k === 2 ? "right" : "left", 700);
    });
    // the slope handle
    const hx = RX(R, SLOPE_I), hy = RY(R, bwv * SLOPE_I);
    grip(ctx, hx, hy, C.mem, t, F.fresh && !F.reduce);
    tag(ctx, `${bw} GB/s`, hx - 14, hy - 4, C.mem, 12.5, "right", 800);
    if (F.fresh) tag(ctx, T.hint, hx + 18, hy - 22, C.mem, 12, "left", 700);
    F.add({
      id: "slope", x: hx, y: hy, r: 26,
      move: (_px, py) => {
        const nb = clamp(Math.round(RP(R, py) / SLOPE_I / 1e9), BW_MIN, BW_MAX);
        if (nb !== bw) setBw(nb);
      },
    });
    // times at this bandwidth
    const r = sepCompare(bw);
    const rx = wide ? w * 0.58 + 36 : 16, ry = wide ? 70 : R.y + R.h + 84, lh = wide ? 48 : 34;
    const rows: [string, number, number, string][] = [
      [T.times[0], r.std.time, 1, r.std.parts[0].bound],
      [T.times[1], r.fused.time, r.speedFused, r.fused.parts[0].bound],
      [T.times[2], r.split.time, r.speedSplit, r.split.parts.some((p) => p.bound === "memory") ? "memory" : "compute"],
    ];
    tag(ctx, T.head, rx, ry - (wide ? 30 : 24), INK, 13, "left", 800);
    rows.forEach(([k, tm, sp, bd], i) => {
      const y = ry + i * lh, col = bd === "memory" ? C.mem : C.cmp;
      tag(ctx, k, rx, y, col, 13, "left", 800);
      tag(ctx, us(tm), rx + (wide ? 118 : 120), y, INK, wide ? 15 : 13.5, "left", 800);
      if (i > 0) tag(ctx, `${sp >= 1 ? sp.toFixed(2) + T.faster : (1 / sp).toFixed(2) + T.slower}`, wide ? w - 24 : w - 16, y, sp >= 1 ? COL.win : COL.neg, 12.5, "right", 800);
    });
  });
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={520}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.bw} <b>{bw} GB/s</b></span>
        <input type="range" min={BW_MIN} max={BW_MAX} step={1} value={bw} onChange={(e) => setBw(Number(e.target.value))} />
      </label>
    </Figure>
  );
}
