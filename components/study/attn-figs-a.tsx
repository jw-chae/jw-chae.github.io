"use client";

/** Attention 01 and 02 as essays: the score table growing with the 국밥 photo, the tables a forward pass keeps, softmax one tile at a time. */

import { useRef, useState } from "react";
import { COL, INK, MUTED, clamp, disc, ease, fmt, grip, lerp, paper, plane, rgba, seg, shareBar, tag, text, useFig, type Bounds } from "./fig-kit";
import { Figure } from "./fig-frame";
import { attnFig } from "./attn-essay-labels";
import {
  CROP_OUT, CROP_S, GPU, KIND, KK_CELL, KK_PX, PATCH, PHOTO_SIDE, ROWS_DOWN, ROWS_UP, SIDES, VITB, VITB_PARAMS, X, cellAt, headTable, layerTables, quadShare,
  streamRows, tokensAt,
} from "./attn-math";
import { KIND_DOT, bytes, drawCrop, drawPhoto, usePhoto } from "./attn-draw";
import { Seg, box, comma, useStamp } from "./attn-fig-util";

const TABLE = COL.b;
const N_MAX = tokensAt(SIDES[SIDES.length - 1]);

/* ------------------------------------------------------------------ */
/* 01a · The photo gets bigger, the score table swells                  */
/* ------------------------------------------------------------------ */

export function TableFig() {
  const T = attnFig.table;
  const [si, setSi] = useState(4);
  const sel = useRef({ x: KK_PX.x, y: KK_PX.y });
  const zoom = useRef({ from: SIDES[3], to: SIDES[4], t0: -10 });
  const img = usePhoto();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100) return;
    const wide = w >= 620, side = SIDES[si], N = tokensAt(side), g = side / PATCH;
    const Z = zoom.current;
    if (Z.to !== side) { Z.from = Z.to; Z.to = side; Z.t0 = t; }
    const e = f.reduce ? 1 : ease((t - Z.t0) / 0.9), N0 = tokensAt(Z.from), grew = Z.from < Z.to;
    const S = wide ? 286 : Math.floor((w - 48) / 2), cx = 16, cy = wide ? 44 : 40, tx = cx + S + (wide ? 56 : 16), ty = cy, D = S;

    // the photo cut into 16-pixel patches
    tag(ctx, `${side}px · ${g} × ${g} ${T.patches}`, cx, cy - 16, INK, 13, "left", 800);
    drawPhoto(ctx, img.current, cx, cy, S);
    const c = S / g;
    if (c >= 4) {
      ctx.save(); ctx.strokeStyle = `rgba(20,24,33,${c > 12 ? 0.32 : 0.16})`; ctx.lineWidth = 1; ctx.beginPath();
      for (let k = 1; k < g; k++) { ctx.moveTo(cx + k * c, cy); ctx.lineTo(cx + k * c, cy + S); ctx.moveTo(cx, cy + k * c); ctx.lineTo(cx + S, cy + k * c); }
      ctx.stroke(); ctx.restore();
    }
    box(ctx, cx, cy, S, S, 0, null, "rgba(15,23,42,0.25)", 1);
    const [pr, pc] = cellAt(sel.current, g), isKk = (() => { const [kr, kc] = cellAt(KK_PX, g); return kr === pr && kc === pc; })();
    const px = cx + pc * c, py = cy + pr * c, pcx = px + c / 2, pcy = py + c / 2;
    ctx.save(); ctx.fillStyle = rgba(COL.q, 0.6); ctx.fillRect(px, py, Math.max(c, 2), Math.max(c, 2)); ctx.strokeStyle = COL.q; ctx.lineWidth = 2; ctx.strokeRect(px, py, c, c); ctx.restore();
    grip(ctx, pcx, pcy, COL.q, t, f.fresh && !f.reduce);
    if (isKk) tag(ctx, T.kk, pcx + 16, pcy - 14, COL.q, 13, "left", 800);
    if (f.fresh) tag(ctx, T.hint, wide ? pcx + 18 : cx + 6, wide ? pcy + 22 : cy + S - 12, COL.q, 12, "left", 600);
    f.add({ id: "photo", x: cx + S / 2, y: cy + S / 2, w: S, hh: S, move: (mx, my) => {
      sel.current = { x: clamp(((mx - cx) / S) * PHOTO_SIDE, 0, PHOTO_SIDE - 0.1), y: clamp(((my - cy) / S) * PHOTO_SIDE, 0, PHOTO_SIDE - 0.1) };
    } });

    // the score table, with a camera that zooms out as it grows
    const k0 = D / N0, k1 = D / N, k = Math.exp(lerp(Math.log(k0), Math.log(k1), e)), cur = N * k, prev = N0 * k;
    tag(ctx, wide ? `${T.table} ${comma(N)} × ${comma(N)}` : `${comma(N)} × ${comma(N)}`, tx, ty - 16, INK, 13, "left", 800);
    ctx.save();
    ctx.beginPath(); ctx.rect(tx, ty, D, D); ctx.clip();
    ctx.fillStyle = rgba(TABLE, 0.1); ctx.fillRect(tx, ty, cur, cur);
    if (k >= 4) {
      ctx.strokeStyle = rgba(TABLE, 0.22); ctx.lineWidth = 1; ctx.beginPath();
      const n = Math.min(N, Math.ceil(D / k));
      for (let i = 1; i < n; i++) { ctx.moveTo(tx + i * k, ty); ctx.lineTo(tx + i * k, ty + Math.min(cur, D)); ctx.moveTo(tx, ty + i * k); ctx.lineTo(tx + Math.min(cur, D), ty + i * k); }
      ctx.stroke();
    }
    ctx.strokeStyle = rgba(TABLE, 0.7); ctx.lineWidth = 1.5; ctx.strokeRect(tx + 0.5, ty + 0.5, cur - 1, cur - 1);
    if (Z.from !== Z.to && grew) {
      ctx.fillStyle = "rgba(31,36,48,0.06)"; ctx.fillRect(tx, ty, prev, prev);
      ctx.setLineDash([4, 3]); ctx.strokeStyle = "rgba(31,36,48,0.6)"; ctx.lineWidth = 1.4; ctx.strokeRect(tx + 0.5, ty + 0.5, prev - 1, prev - 1); ctx.setLineDash([]);
    }
    const row = pr * g + pc, ry = ty + row * k;
    ctx.fillStyle = rgba(COL.q, 0.9); ctx.fillRect(tx, ry, Math.min(cur, D), Math.max(k, 2));
    ctx.restore();
    if (Z.from !== Z.to && grew && e > 0.85 && prev >= 22) tag(ctx, `${Z.from}px${wide ? ` ${T.prev}` : ""}`, tx + prev + 5, ty + 11, "rgba(31,36,48,0.8)", 11.5, "left", 700);
    // a pointer from the patch to its row
    const rowY = ry + Math.max(k, 2) / 2;
    if (wide) {
      seg(ctx, tx + D + 4, rowY, tx + D + 20, rowY, COL.q, 2);
      tag(ctx, `${T.rowOf}`, tx + D + 24, rowY - 9, COL.q, 12, "left", 700);
      tag(ctx, `${T.scores} ${comma(N)}개`, tx + D + 24, rowY + 9, COL.q, 12, "left", 700);
    }

    // readouts
    const ratio = Z.from !== Z.to ? Z.to / Z.from : 0, tokR = ratio * ratio, tabR = tokR * tokR;
    const ratioTxt = ratio ? `${T.tokX} ×${tokR >= 1 ? comma(tokR) : `1/${comma(1 / tokR)}`} · ${T.tabX} ×${tabR >= 1 ? comma(tabR) : `1/${comma(1 / tabR)}`}` : "";
    if (wide) {
      const x0 = tx + D + 24, y0 = cy + 6;
      const rowOnTop = rowY < cy + 150;
      const yy = rowOnTop ? y0 + 160 : y0;
      text(ctx, T.tokens, x0, yy, MUTED, 12, "left", 700);
      text(ctx, comma(N), x0, yy + 24, INK, 24, "left", 800);
      text(ctx, `${T.table} ${comma(N * N)}${T.cells}`, x0, yy + 52, INK, 13, "left", 700);
      if (ratio) { text(ctx, T.times, x0, yy + 80, MUTED, 12, "left", 700); text(ctx, ratioTxt, x0, yy + 100, COL.q, 14, "left", 800); }
    } else {
      const y0 = cy + S + 20;
      text(ctx, `${T.tokens} ${comma(N)}`, 16, y0, INK, 13.5, "left", 800);
      text(ctx, `${T.table} ${comma(N * N)}${T.cells}`, w - 16, y0, INK, 12.5, "right", 700);
      text(ctx, `${T.rowOf}: ${T.scores} ${comma(N)}개`, 16, y0 + 24, COL.q, 12.5, "left", 700);
      if (ratio) text(ctx, `${T.times} ${ratioTxt}`, 16, y0 + 48, COL.q, 12.5, "left", 800);
    }

    // the share of one ViT-B layer's multiply-adds
    const q = quadShare(N), yb = wide ? cy + S + 24 : cy + S + 90;
    tag(ctx, T.share, 16, yb, INK, 13, "left", 800);
    shareBar(ctx, 16, yb + 12, w - 32, 20, [1 - q, q], ["rgba(31,36,48,0.32)", TABLE], [T.perToken, T.between]);
  });
  return (
    <Figure canvasRef={ref} props={props} h={410} hm={376}>
      <label className="ad-ctl" style={{ flex: "1 1 260px" }}>
        <span>{T.side} <b>{SIDES[si]}px</b></span>
        <input type="range" min={0} max={SIDES.length - 1} step={1} value={si} onChange={(ev) => setSi(Number(ev.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 01b · What a forward pass keeps: 12 layers × 12 heads of tables      */
/* ------------------------------------------------------------------ */

export function MemoryFig() {
  const T = attnFig.memory;
  const [si, setSi] = useState(4);
  const [train, setTrain] = useState(false);
  const stamp = useStamp();
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100) return;
    const wide = w >= 620, side = SIDES[si], N = tokensAt(side), L = VITB.layers, H = VITB.heads;
    const SWEEP = 4.2, HOLD = 2.6, el = stamp(`${si}${train}`, t);
    const ph = f.reduce ? SWEEP + 1 : el % (SWEEP + HOLD), running = ph < SWEEP;
    const cur = running ? Math.min(L - 1, Math.floor((ph / SWEEP) * L)) : L - 1;
    const C = wide ? Math.min((h - 136) / L, (w * 0.44 - 70) / H) : (w - 66) / H;
    const gx = wide ? 70 : 50, gy = 50;
    tag(ctx, T.heads, gx + (H * C) / 2, gy - 16, MUTED, 12, "center", 700);
    const sq = Math.max(1.2, (C - 4) * (N / N_MAX));
    for (let l = 0; l < L; l++) {
      const alive = train ? l <= cur : l === cur, done = l < cur || !running;
      for (let hd = 0; hd < H; hd++) {
        const mx = gx + hd * C + C / 2, my = gy + l * C + C / 2;
        ctx.save(); ctx.strokeStyle = "rgba(15,23,42,0.08)"; ctx.lineWidth = 1; ctx.strokeRect(gx + hd * C + 0.5, gy + l * C + 0.5, C - 1, C - 1); ctx.restore();
        ctx.save();
        if (alive) ctx.fillStyle = rgba(TABLE, 0.85);
        else ctx.fillStyle = done ? "rgba(15,23,42,0.1)" : "rgba(15,23,42,0.04)";
        ctx.fillRect(mx - sq / 2, my - sq / 2, sq, sq);
        ctx.restore();
      }
      if (l === 0 || l === L - 1) text(ctx, `${l + 1}${T.layer}`, gx - 8, gy + l * C + C / 2, MUTED, 11.5, "right", 700);
    }
    if (running) {
      ctx.save(); ctx.strokeStyle = COL.q; ctx.lineWidth = 2; ctx.strokeRect(gx - 2, gy + cur * C - 1, H * C + 4, C + 2); ctx.restore();
      if (wide) tag(ctx, T.now, gx + H * C + 10, gy + cur * C + C / 2, COL.q, 12, "left", 700);
    }

    // bytes held
    const one = headTable(N), layer = layerTables(N), alive = layer * (train ? cur + 1 : 1), wts = VITB_PARAMS * 2;
    if (wide) {
      const x0 = gx + H * C + 140, y0 = gy + 10;
      text(ctx, T.one, x0, y0, MUTED, 12, "left", 700);
      text(ctx, `${comma(N)}² × 2바이트 = ${bytes(one)}`, x0, y0 + 22, INK, 15, "left", 800);
      text(ctx, T.perLayer, x0, y0 + 58, MUTED, 12, "left", 700);
      text(ctx, bytes(layer), x0, y0 + 80, INK, 15, "left", 800);
      text(ctx, T.alive, x0, y0 + 116, MUTED, 12, "left", 700);
      text(ctx, bytes(alive), x0, y0 + 144, TABLE, 28, "left", 800);
      text(ctx, train ? T.kept : T.dropped, x0, y0 + 176, MUTED, 12.5, "left", 600);
    } else {
      const y0 = gy + L * C + 22;
      text(ctx, `${T.one} ${bytes(one)}`, 16, y0, INK, 12.5, "left", 700);
      text(ctx, `${T.perLayer} ${bytes(layer)}`, w - 16, y0, INK, 12.5, "right", 700);
      text(ctx, T.alive, 16, y0 + 30, MUTED, 12, "left", 700);
      text(ctx, bytes(alive), w - 16, y0 + 30, TABLE, 20, "right", 800);
      text(ctx, train ? T.kept : T.dropped, 16, y0 + 54, MUTED, 12, "left", 600);
    }

    // the GPU's memory
    const bx = 16, bw = w - 32, by = h - 40, bh = 22, cap = GPU.mem;
    tag(ctx, T.gpu, bx, by - 14, INK, 13, "left", 800);
    box(ctx, bx, by, bw, bh, 4, "rgba(15,23,42,0.05)", "rgba(15,23,42,0.35)", 1.2);
    const ww = Math.max(1.5, (wts / cap) * bw), tw = Math.min(bw - ww, (alive / cap) * bw);
    ctx.save(); ctx.fillStyle = "rgba(31,36,48,0.45)"; ctx.fillRect(bx, by, ww, bh); ctx.fillStyle = rgba(TABLE, 0.85); ctx.fillRect(bx + ww, by, Math.max(tw, alive > 0 ? 1 : 0), bh); ctx.restore();
    const lab = `${T.tables} ${bytes(alive)} · ${Math.round((alive / cap) * 1000) / 10}%`;
    if (tw > 200) text(ctx, lab, bx + ww + tw - 8, by + bh / 2, "#ffffff", 12.5, "right", 800);
    else tag(ctx, lab, bx + ww + tw + 8, by + bh / 2, TABLE, 12.5, "left", 800);
    tag(ctx, `${T.weights} ${bytes(wts)}`, bx + bw, by - 14, MUTED, 11.5, "right", 600);
  });
  return (
    <Figure canvasRef={ref} props={props} h={420} hm={500}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.side} <b>{SIDES[si]}px</b></span>
        <input type="range" min={0} max={SIDES.length - 1} step={1} value={si} onChange={(ev) => setSi(Number(ev.target.value))} />
      </label>
      <Seg label={T.mode} value={train ? "train" : "infer"} options={["infer", "train"] as const} names={(o) => (o === "train" ? T.train : T.infer)} onChange={(o) => setTrain(o === "train")} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Softmax one tile at a time: running max, running sum            */
/* ------------------------------------------------------------------ */

const OUT_B: Bounds = [-2.1, 1.75, -1.05, 3.05];

export function StreamFig() {
  const T = attnFig.stream;
  const [n, setN] = useState(1);
  const [up, setUp] = useState(false);
  const img = usePhoto();
  const anim = useRef({ key: "1false", lastN: 1, lastUp: false, grow: false, t0: -10, from: null as number[] | null, shown: null as number[] | null });
  const { ref, props } = useFig((ctx, w, h, t, f) => {
    if (w < 100) return;
    const wide = w >= 620, order = up ? ROWS_UP : ROWS_DOWN, steps = streamRows(order);
    const A = anim.current, key = `${n}${up}`;
    if (A.key !== key) { A.grow = n === A.lastN + 1 && up === A.lastUp; A.from = A.shown; A.key = key; A.t0 = t; A.lastN = n; A.lastUp = up; }
    const e = f.reduce || !A.grow ? 1 : ease((t - A.t0) / 0.9);
    const arrival = order.flatMap((r) => [0, 1, 2, 3].map((c) => r * 4 + c));
    const st = n > 0 ? steps[n - 1] : null, prevSt = n > 1 ? steps[n - 2] : null;

    // bar heights e^(s − m), old bars shrinking by the correction factor while the new tile grows
    const hgt = arrival.map((j, p) => {
      if (!st || p >= 4 * n) return 0;
      if (p >= 4 * (n - 1)) return Math.exp(CROP_S[j] - st.m) * (A.grow ? e : 1);
      const m0 = A.grow && prevSt ? prevSt.m : st.m, r = A.grow && prevSt ? lerp(1, st.rescale, e) : 1;
      return Math.exp(CROP_S[j] - m0) * r;
    });
    const ell = hgt.reduce((a, b) => a + b, 0);
    const target = st ? st.out : null;
    const shown = target ? (A.from && A.grow ? [lerp(A.from[0], target[0], e), lerp(A.from[1], target[1], e)] : target) : null;
    A.shown = shown;

    // layout
    const S = wide ? 200 : 150, cx = 16, cy = wide ? 48 : 40;
    const bx0 = wide ? cx + S + 44 : 16, bx1 = wide ? Math.min(w - 330, 620) : w - 16;
    const BH = wide ? 132 : 104, yb = wide ? cy + S : cy + S + 54 + BH;
    const P = wide ? plane(bx1 + 26, 30, w - bx1 - 42, h - 96, OUT_B) : plane(cx + S + 12, 26, w - cx - S - 28, S + 10, OUT_B);

    // the crop: one row is one tile
    tag(ctx, wide ? T.cropTitle : T.cropShort, cx, cy - 16, INK, 12.5, "left", 800);
    drawCrop(ctx, img.current, cx, cy, S);
    const cs = S / 4, readRows = order.slice(0, n);
    for (let r = 0; r < 4; r++) {
      const isRead = readRows.includes(r);
      if (!isRead) { ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.72)"; ctx.fillRect(cx, cy + r * cs, S, cs); ctx.restore(); }
      for (let c = 0; c < 4; c++) {
        const j = r * 4 + c;
        if (isRead) tag(ctx, fmt(CROP_S[j]), cx + c * cs + cs - 4, cy + r * cs + cs - 9, INK, 11, "right", 700);
        else text(ctx, fmt(CROP_S[j]), cx + c * cs + cs - 4, cy + r * cs + cs - 9, "rgba(31,36,48,0.35)", 11, "right", 700);
      }
    }
    for (let k = 1; k < 4; k++) seg(ctx, cx, cy + k * cs, cx + S, cy + k * cs, "rgba(255,255,255,0.9)", 2);
    if (n > 0) { const r = order[n - 1]; ctx.save(); ctx.strokeStyle = COL.q; ctx.lineWidth = 2.5; ctx.strokeRect(cx + 1, cy + r * cs + 1, S - 2, cs - 2); ctx.restore(); }
    const kc = KK_CELL % 4, kr = Math.floor(KK_CELL / 4);
    ctx.save(); ctx.strokeStyle = COL.q; ctx.lineWidth = 2; ctx.setLineDash([3, 2]); ctx.strokeRect(cx + kc * cs + 3, cy + kr * cs + 3, cs - 6, cs - 6); ctx.restore();
    tag(ctx, T.names.kkak, cx + kc * cs + cs / 2, cy + kr * cs + 13, COL.q, 11.5, "center", 800);
    if (wide) order.forEach((r, i) => tag(ctx, `${T.tile} ${i + 1}`, cx + S + 6, cy + r * cs + cs / 2, i < n ? INK : MUTED, 11, "left", 700));

    // bars, in arrival order, grouped by tile
    const gg = wide ? 14 : 8, gap = wide ? 4 : 2.5, bw = (bx1 - bx0 - 3 * gg - 16 * gap) / 16;
    const bxOf = (p: number) => bx0 + p * (bw + gap) + Math.floor(p / 4) * gg;
    seg(ctx, bx0 - 4, yb - BH, bx1, yb - BH, "rgba(31,36,48,0.45)", 1, [4, 4]);
    tag(ctx, T.base, bx1, yb - BH - 10, MUTED, 11.5, "right", 700);
    seg(ctx, bx0 - 4, yb, bx1, yb, "rgba(31,36,48,0.4)", 1);
    arrival.forEach((j, p) => {
      const x = bxOf(p), v = hgt[p];
      if (p >= 4 * n) { box(ctx, x, yb - 6, bw, 6, 1, null, "rgba(31,36,48,0.25)", 1, [2, 2]); return; }
      ctx.save(); ctx.fillStyle = KIND_DOT[KIND[j]]; ctx.fillRect(x, yb - v * BH, bw, v * BH); ctx.restore();
    });
    for (let i = 0; i < 4; i++) text(ctx, `${T.tile} ${i + 1}`, bxOf(4 * i) + 2 * (bw + gap) - gap / 2, yb + 13, i < n ? INK : MUTED, 11, "center", 700);
    tag(ctx, st ? `${T.m} = ${fmt(st.m)}` : T.none, bx0, yb - BH - 30, INK, 13, "left", 800);
    if (st && n > 1 && st.rescale < 0.999) {
      const xm = (bxOf(0) + bxOf(4 * (n - 1) - 1) + bw) / 2;
      tag(ctx, `${T.rescale} ${fmt(st.rescale)}`, xm, yb - BH + 14, COL.q, 12.5, "center", 800);
    }
    // the running sum as a stacked bar
    const ly = yb + 32, lw = bx1 - bx0, LMAX = 4.2;
    tag(ctx, `${T.l} = ${st ? fmt(ell) : "0"}`, bx0, ly, INK, 12.5, "left", 800);
    box(ctx, bx0, ly + 10, lw, 12, 2, "rgba(15,23,42,0.05)");
    let lx = bx0;
    arrival.forEach((j, p) => { if (p < 4 * n) { const ww = (hgt[p] / LMAX) * lw; ctx.save(); ctx.fillStyle = KIND_DOT[KIND[j]]; ctx.fillRect(lx, ly + 10, Math.max(0, ww - 0.5), 12); ctx.restore(); lx += ww; } });

    // the output in the plane of V: where the 깍두기's read lands
    ctx.save();
    ctx.beginPath(); ctx.rect(P.X(OUT_B[0]), P.Y(OUT_B[3]), (OUT_B[1] - OUT_B[0]) * P.k, (OUT_B[3] - OUT_B[2]) * P.k); ctx.clip();
    paper(ctx, P, 1);
    X.forEach((x, j) => { const isRead = arrival.indexOf(j) < 4 * n; disc(ctx, P.X(x[0]), P.Y(x[1]), 4.5, isRead ? KIND_DOT[KIND[j]] : rgba("#7a828f", 0.22)); });
    ctx.restore();
    text(ctx, T.lum, P.X(OUT_B[1]) - 2, P.Y(0) + 11, MUTED, 11, "right", 600);
    text(ctx, T.red, P.X(0) + 5, P.Y(OUT_B[3]) + 9, MUTED, 11, "left", 600);
    ctx.save(); ctx.strokeStyle = COL.win; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(P.X(CROP_OUT[0]), P.Y(CROP_OUT[1]), 11, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    const trail = steps.slice(0, n).map((s) => s.out);
    for (let i = 1; i < trail.length; i++) seg(ctx, P.X(trail[i - 1][0]), P.Y(trail[i - 1][1]), P.X(trail[i][0]), P.Y(trail[i][1]), rgba(COL.q, 0.35), 1.5, [3, 3]);
    trail.slice(0, -1).forEach((o) => disc(ctx, P.X(o[0]), P.Y(o[1]), 3, rgba(COL.q, 0.45)));
    if (shown) disc(ctx, P.X(shown[0]), P.Y(shown[1]), 6.5, COL.q, "#ffffff", 1.5);

    // legend
    const lgx = wide ? P.X(OUT_B[0]) : 16, lgy = wide ? h - 50 : h - 46;
    disc(ctx, lgx + 6, lgy, 5.5, COL.q);
    text(ctx, `${T.now}${shown ? `  [${fmt(shown[0])}, ${fmt(shown[1])}]` : ""}`, lgx + 18, lgy, INK, 12, "left", 700);
    ctx.save(); ctx.strokeStyle = COL.win; ctx.lineWidth = 2; ctx.setLineDash([3, 2]); ctx.beginPath(); ctx.arc(lgx + 6, lgy + 22, 6, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    const same = n === 4 && e > 0.95;
    text(ctx, `${T.exact}  [${fmt(CROP_OUT[0])}, ${fmt(CROP_OUT[1])}]${same ? `  ${T.same}` : ""}`, lgx + 18, lgy + 22, same ? COL.win : INK, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={372} hm={480}>
      <label className="ad-ctl" style={{ flex: "1 1 220px" }}>
        <span>{T.tiles} <b>{n}</b></span>
        <input type="range" min={0} max={4} step={1} value={n} onChange={(ev) => setN(Number(ev.target.value))} />
      </label>
      <Seg label={T.order} value={up ? "up" : "down"} options={["down", "up"] as const} names={(o) => (o === "up" ? T.up : T.down)} onChange={(o) => setUp(o === "up")} />
    </Figure>
  );
}
