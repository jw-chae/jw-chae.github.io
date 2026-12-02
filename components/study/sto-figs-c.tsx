"use client";

/** Stochastic-process figures for 07 (Langevin sampling, slow mixing between bumps, SGLD)
 *  and 08 (the reverse-time SDE and the score field a diffusion network learns). */

import { useRef, useState } from "react";
import { INK, MUTED, clamp, fmt, grip, rgba, seg, tag } from "./fig-kit";
import { Figure } from "./fig-frame";
import { stoFig } from "./sto-essay-copy";
import {
  EPSS, FWD_T, LANG_STEPS, REV_N, REV_STEPS, SEPS, SG,
  bumps, column, fracBelow, fwdComps, gpdf, histDensity, langInit, langStep, leftAt, meanStd, mixPdf, reverseRun, rightSpread, scoreAt, sepCurve, settleTime, sgNoise, sgRun, valley,
  type LangState,
} from "./sto-essay-math";
import { C, axes, chart, fnLine, key, poly, sideBars, sideCurve, newClock, tick, useStoFig, wrap } from "./sto-figkit";

const pc = (v: number) => `${Math.round(v * 100)}%`;
const pc1 = (v: number) => `${(v * 100).toFixed(1)}%`;
const V0 = valley(bumps());

/* ------------------------------------------------------------------ */
/* 07a · Langevin: score steps plus noise                               */
/* ------------------------------------------------------------------ */

const LEPS = [0.002, 0.005, 0.01, 0.02, 0.05, 0.1];

export function LangFig() {
  const T = stoFig.lang;
  const [ei, setEi] = useState(1);
  const [noise, setNoise] = useState(true);
  const [play, setPlay] = useState(false);
  const sim = useRef<LangState>(langInit());
  const running = useRef(false);
  const { ref, props } = useStoFig((ctx, w, h) => {
    const S = sim.current, eps = LEPS[ei], c = bumps(), wide = w >= 620;
    if (running.current) {
      for (let r = 0; r < 3 && S.k < LANG_STEPS; r++) langStep(S, eps, noise, c);
      if (S.k >= LANG_STEPS) { running.current = false; setPlay(false); }
    }
    const ch = wide ? chart(50, 70, w * 0.68 - 50, h - 112, [-3, 3], [0, 1.6]) : chart(40, 64, w - 56, h - 236, [-3, 3], [0, 1.6]);
    axes(ctx, ch, { xt: [-3, -2, -1, 0, 1, 2, 3], yt: [0, 0.5, 1, 1.5], xf: (v) => `${v}`, yf: (v) => `${v}`, xl: "x" });
    const hd = histDensity(S.x, -3, 3, 60), k = ch.h / 1.6;
    ctx.save();
    hd.forEach((d, i) => { const x0 = ch.X(-3 + i * 0.1), x1 = ch.X(-3 + (i + 1) * 0.1), hh = Math.min(ch.h, d * k); ctx.fillStyle = rgba(-3 + (i + 0.5) * 0.1 < V0 ? C.left : C.right, 0.32); ctx.fillRect(x0 + 0.5, ch.y + ch.h - hh, x1 - x0 - 1, hh); });
    ctx.restore();
    fnLine(ctx, ch, (x) => mixPdf(x, c), INK, 2.2);
    seg(ctx, ch.X(V0), ch.y, ch.X(V0), ch.y + ch.h, "rgba(31,36,48,0.35)", 1, [3, 3]);
    // a strip of particles above the chart
    const sy = ch.y - (wide ? 40 : 36);
    for (let i = 0; i < 160; i++) { const x = S.x[i]; if (x < -3 || x > 3) continue; ctx.fillStyle = rgba(x < V0 ? C.left : C.right, 0.7); ctx.fillRect(ch.X(x) - 1.5, sy + ((i * 37) % 23) - 1.5, 3, 3); }
    tag(ctx, T.strip, ch.x, sy - 14, MUTED, 11.5, "left", 600);
    const left = fracBelow(S.x, V0);
    tag(ctx, `${T.left} ${pc(left)}`, ch.X(-1), ch.y + 14, C.left, 13, "center", 800);
    tag(ctx, `${T.right} ${pc(1 - left)}`, ch.X(1.1), ch.y + 14, C.right, 13, "center", 800);
    tag(ctx, T.target, ch.X(-1), ch.y + 32, MUTED, 11.5, "center", 600);
    tag(ctx, T.targetR, ch.X(1.1), ch.y + 32, MUTED, 11.5, "center", 600);
    const rx = wide ? ch.x + ch.w + 24 : ch.x - 18, ry = wide ? 76 : ch.y + ch.h + 38;
    tag(ctx, `step ${S.k} / ${LANG_STEPS}`, rx, ry, INK, 13.5, "left", 800);
    tag(ctx, `${T.time} kε = ${fmt(S.k * eps, 2)}`, rx, ry + (wide ? 24 : 21), MUTED, 12, "left", 600);
    const spread = rightSpread(S.x, V0);
    tag(ctx, `${T.spread} ${fmt(spread, 3)} (${T.want} 0.300)`, rx, ry + (wide ? 50 : 42), C.right, 12.5, "left", 700);
    if (wide) wrap(ctx, !noise ? T.noteOff : eps >= 0.05 ? T.noteBig : T.noteOn, rx, ry + 82, w - rx - 18, MUTED, 12, 17, 600);
  });
  const reset = () => { sim.current = langInit(); running.current = false; setPlay(false); };
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={470}>
      <div className="ad-ctl ad-seg">
        <button type="button" className={play ? "on" : ""} onClick={() => { if (sim.current.k >= LANG_STEPS) sim.current = langInit(); running.current = !play; setPlay(!play); }}>{play ? T.pause : T.play}</button>
        <button type="button" onClick={reset}>{T.reset}</button>
      </div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.noise}>
        <span>{T.noise}</span>
        <button type="button" className={noise ? "on" : ""} onClick={() => { setNoise(true); reset(); }}>{T.on}</button>
        <button type="button" className={!noise ? "on" : ""} onClick={() => { setNoise(false); reset(); }}>{T.off}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 180px" }}>
        <span>{T.eps} <b>{LEPS[ei]}</b></span>
        <input type="range" min={0} max={LEPS.length - 1} step={1} value={ei} onChange={(e) => { setEi(Number(e.target.value)); reset(); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07b · Farther bumps, exponentially slower weights                    */
/* ------------------------------------------------------------------ */

export function SepFig() {
  const T = stoFig.sep;
  const [si, setSi] = useState(2);
  const lt = useRef(1);
  const { ref, props } = useStoFig((ctx, w, h, t, f) => {
    const wide = w >= 620, m = SEPS[si], cv = sepCurve(m), c = bumps(m);
    const L = wide ? 46 : 36;
    const A = wide ? chart(L, 30, w * 0.42 - L, h - 96, [-3.2, 3.2], [0, 1.6]) : chart(L, 28, w - L - 14, 150, [-3.2, 3.2], [0, 1.6]);
    const B = wide ? chart(w * 0.5 + 10, 30, w * 0.5 - 40, h - 96, [-2, 5], [0.2, 0.55]) : chart(L + 8, A.y + A.h + 56, w - L - 22, 150, [-2, 5], [0.2, 0.55]);
    // which sample is nearest to the scrubbed time
    const lg = lt.current;
    let idx = 0;
    cv.t.forEach((tt, i) => { if (tt > 0 && Math.abs(Math.log10(tt) - lg) < Math.abs(Math.log10(cv.t[idx] || 1e-9) - lg)) idx = i; });
    const tNow = cv.t[idx];
    // left: the distribution at that time against the target
    axes(ctx, A, { xt: [-3, -2, -1, 0, 1, 2, 3], yt: [0, 0.5, 1, 1.5], xf: (v) => `${v}`, yf: (v) => `${v}` });
    const hx = cv.xs[1] - cv.xs[0], d = cv.dist[idx];
    ctx.save();
    d.forEach((q, i) => { const x = cv.xs[i], hh = Math.min(A.h, (q / hx) * (A.h / 1.6)); ctx.fillStyle = rgba(x < cv.v ? C.left : C.right, 0.35); ctx.fillRect(A.X(x - hx / 2) + 0.3, A.y + A.h - hh, Math.max(0.5, A.X(x + hx / 2) - A.X(x - hx / 2) - 0.6), hh); });
    ctx.restore();
    fnLine(ctx, A, (x) => mixPdf(x, c), INK, 2);
    tag(ctx, `${T.distAt} t = ${tNow < 10 ? fmt(tNow, 2) : Math.round(tNow).toLocaleString("en-US")}`, A.x + 4, A.y - 12, INK, 12.5, "left", 800);
    // right: the left share over (log) time
    const ticks = [-2, -1, 0, 1, 2, 3, 4, 5];
    axes(ctx, B, { xt: ticks, yt: [0.3, 0.4, 0.5], xf: (v) => (!wide && v % 2 !== 0 ? "" : v < 0 ? `${10 ** v}` : `${(10 ** v).toLocaleString("en-US")}`), yf: (v) => pc(v), xl: T.xl, size: wide ? 11 : 10 });
    tag(ctx, T.curveHead, B.x + 4, B.y - 12, INK, 12.5, "left", 800);
    seg(ctx, B.x, B.Y(cv.target), B.x + B.w, B.Y(cv.target), C.left, 1.4, [5, 4]);
    tag(ctx, `${T.goal} ${pc(cv.target)}`, B.x + B.w - 4, B.Y(cv.target) + 12, C.left, 11.5, "right", 700);
    const pts = cv.t.map((tt, i) => [tt > 0 ? Math.log10(tt) : -3, cv.left[i]]).filter(([x]) => x >= -2);
    poly(ctx, B, pts.length, (i) => pts[i][0], (i) => pts[i][1], C.left, 2.4);
    const half = settleTime(cv, 0.5);
    if (half < 1e5) { const hxp = B.X(Math.log10(half)); seg(ctx, hxp, B.y + 6, hxp, B.y + B.h, "rgba(31,36,48,0.45)", 1, [2, 3]); }
    const mx = B.X(clamp(lg, -2, 5)), my = B.Y(cv.left[idx]);
    seg(ctx, mx, B.y, mx, B.y + B.h, INK, 1.2);
    grip(ctx, mx, my, INK, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, mx + 14, my - 18, INK, 11.5, "left", 600);
    f.add({ id: "t", x: B.x + B.w / 2, y: B.y + B.h / 2, w: B.w + 16, hh: B.h, move: (px) => { lt.current = clamp(B.U(px), -2, 5); } });
    const ry = (wide ? B.y + B.h : B.y + B.h) + 40;
    const steps = half * 200;
    tag(ctx, `${T.gap} 2m = ${fmt(2 * m, 1)}`, wide ? A.x : A.x - 18, ry, INK, 12.5, "left", 800);
    tag(ctx, half < 1e5 ? `${T.half} t ≈ ${half < 10 ? fmt(half, 1) : Math.round(half).toLocaleString("en-US")} (${T.steps} ${Math.round(steps).toLocaleString("en-US")})` : T.never, wide ? B.x : A.x - 18, wide ? ry : ry + 22, C.left, 12.5, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={480}>
      <label className="ad-ctl" style={{ flex: "1 1 240px" }}>
        <span>{T.sep} <b>{fmt(2 * SEPS[si], 1)}</b></span>
        <input type="range" min={0} max={SEPS.length - 1} step={1} value={si} onChange={(e) => setSi(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 07c · SGLD: SGD with the right amount of noise                       */
/* ------------------------------------------------------------------ */

export function SgldFig() {
  const T = stoFig.sgld;
  const [ei, setEi] = useState(3);
  const [inject, setInject] = useState(true);
  const { ref, props } = useStoFig((ctx, w, h) => {
    const wide = w >= 620, eps = EPSS[ei], th = sgRun(eps, inject), nz = sgNoise(eps), m = nz.mean, ps = 1 / Math.sqrt(SG.N);
    const ch = wide ? chart(50, 30, w * 0.62 - 50, h - 74, [m - 0.55, m + 0.55], [0, 9]) : chart(40, 30, w - 56, h - 236, [m - 0.55, m + 0.55], [0, 9]);
    axes(ctx, ch, { xt: [0, 0.2, 0.4, 0.6, 0.8], yt: [0, 3, 6, 9], xf: (v) => fmt(v, 2), yf: (v) => `${v}`, xl: "θ" });
    const hd = histDensity(th, m - 0.55, m + 0.55, 44), k = ch.h / 9;
    ctx.save(); ctx.fillStyle = rgba(inject ? C.part : C.drift, 0.4);
    hd.forEach((d, i) => { const x0 = ch.X(m - 0.55 + i * 0.025), x1 = ch.X(m - 0.55 + (i + 1) * 0.025), hh = Math.min(ch.h, d * k); ctx.fillRect(x0 + 0.5, ch.y + ch.h - hh, x1 - x0 - 1, hh); });
    ctx.restore();
    fnLine(ctx, ch, (x) => gpdf(x, m, ps * ps), INK, 2.2);
    const peak = Math.max(...hd);
    if (peak > 9) tag(ctx, `↑ ${fmt(peak, 1)}`, ch.X(m) + 10, ch.y + 12, C.drift, 11.5, "left", 700);
    const sd = meanStd(th).std;
    const rx = wide ? ch.x + ch.w + 24 : ch.x - 18, ry = wide ? 40 : ch.y + ch.h + 38;
    key(ctx, rx, ry, INK, T.post, undefined, 12);
    key(ctx, rx, ry + 22, rgba(inject ? C.part : C.drift, 0.55), inject ? T.histSgld : T.histSgd, undefined, 12, true);
    tag(ctx, `${T.spread} ${fmt(sd, 3)} · ${T.want} ${fmt(ps, 3)}`, rx, ry + 50, inject ? C.part : C.drift, 13, "left", 800);
    // the two noises of one step
    const by = ry + (wide ? 92 : 78), bw = wide ? w - rx - 24 : w - 32, big = Math.max(nz.grad, nz.inject);
    tag(ctx, T.perStep, rx, by, INK, 12.5, "left", 800);
    const rows = [{ v: nz.grad, c: C.drift, l: T.gradNoise }, { v: inject ? nz.inject : 0, c: C.noise, l: T.injNoise }];
    rows.forEach((r, i) => {
      const y = by + 20 + i * 38;
      tag(ctx, r.l, rx, y, r.c, 12, "left", 700);
      ctx.save(); ctx.fillStyle = "rgba(15,23,42,0.05)"; ctx.fillRect(rx, y + 9, bw, 10); ctx.fillStyle = r.c; ctx.fillRect(rx, y + 9, Math.max(1, (r.v / big) * bw), 10); ctx.restore();
    });
    if (inject) tag(ctx, `${T.ratio} ${fmt(nz.grad / nz.inject, 2)}`, rx, by + 20 + 2 * 38 + 4, MUTED, 12, "left", 700);
  });
  return (
    <Figure canvasRef={ref} props={props} h={360} hm={575}>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.which}>
        <span>{T.which}</span>
        <button type="button" className={!inject ? "on" : ""} onClick={() => setInject(false)}>SGD</button>
        <button type="button" className={inject ? "on" : ""} onClick={() => setInject(true)}>SGLD</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 200px" }}>
        <span>{T.eps} <b>{EPSS[ei]}</b></span>
        <input type="range" min={0} max={EPSS.length - 1} step={1} value={ei} onChange={(e) => setEi(Number(e.target.value))} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08a · Running the noising backward with the score                    */
/* ------------------------------------------------------------------ */

const revCache = new Map<boolean, Float32Array>();
const revData = (ode: boolean) => { let a = revCache.get(ode); if (!a) { a = reverseRun(ode); revCache.set(ode, a); } return a; };

export function RevFig() {
  const T = stoFig.rev;
  const [ode, setOde] = useState(false);
  const [jj, setJj] = useState(0);
  const [play, setPlay] = useState(false);
  const clock = useRef(newClock());
  const jRef = useRef(0);
  const { ref, props } = useStoFig((ctx, w, h, t, f) => {
    const { s, ended } = tick(clock.current, t, 75, REV_STEPS, jRef.current);
    if (clock.current.on || ended) { const v = Math.round(s); if (v !== jRef.current) { jRef.current = v; setJj(v); } }
    if (ended) setPlay(false);
    const wide = w >= 620, A = revData(ode), n = REV_STEPS, j = jRef.current, tNow = FWD_T * (1 - j / n);
    const sideW = wide ? 160 : 88;
    const ch = chart(wide ? 44 : 34, 24, w - (wide ? 44 : 34) - sideW - 12, h - (wide ? 92 : 120), [0, FWD_T], [-3.2, 3.2]);
    axes(ctx, ch, { xt: [0, 1, 2, 3], yt: [-3, -2, -1, 0, 1, 2, 3], xf: (v) => `${v}`, yf: (v) => `${v}`, xl: "t", zero: true });
    tag(ctx, T.dir, ch.x + 6, ch.y + ch.h - 12, MUTED, 11.5, "left", 600);
    for (let k = 0; k < 44; k++) {
      const o = k * (n + 1), endL = A[o + n] < V0;
      poly(ctx, ch, (n >> 1) + 1, (i) => FWD_T * (1 - (2 * i) / n), (i) => A[o + 2 * i], rgba(endL ? C.left : C.right, 0.07), 1);
      poly(ctx, ch, j + 1, (i) => FWD_T * (1 - i / n), (i) => A[o + i], rgba(endL ? C.left : C.right, 0.45), 1);
    }
    const sx = ch.X(tNow);
    seg(ctx, sx, ch.y, sx, ch.y + ch.h, INK, 1.4);
    grip(ctx, sx, ch.y + 14, INK, t, f.fresh && !f.reduce);
    if (f.fresh) { const rt = sx - ch.x > 150; tag(ctx, T.hint, rt ? sx - 16 : sx + 16, ch.y + 34, INK, 11.5, rt ? "right" : "left", 600); }
    f.add({ id: "t", x: ch.x + ch.w / 2, y: ch.y + ch.h / 2, w: ch.w + 16, hh: ch.h, move: (px) => { clock.current.want = false; setPlay(false); const v = Math.round(clamp(1 - ch.U(px) / FWD_T, 0, 1) * n); jRef.current = v; setJj(v); } });
    const col = column(A, REV_N, n, j), comps = fwdComps(tNow);
    const xs0 = ch.x + ch.w + 6, kx = wide ? 110 : 60, mx = sideW - 8;
    sideBars(ctx, ch.Y, xs0, -3.2, 3.2, histDensity(col, -3.2, 3.2, 32), kx, rgba(C.part, 0.45), mx);
    sideCurve(ctx, ch.Y, xs0, -3.2, 3.2, (v) => mixPdf(v, comps), kx, C.noise, 1.8, undefined, mx);
    tag(ctx, `t = ${fmt(tNow, 2)}`, xs0, ch.y - 10, INK, 12, "left", 800);
    const left = fracBelow(col, V0), ry = ch.y + ch.h + (wide ? 40 : 36);
    tag(ctx, `${T.left} ${pc1(left)} · ${T.goal} 30%`, wide ? ch.x : ch.x - 20, ry, C.left, wide ? 13 : 12, "left", 800);
    tag(ctx, T.lang, wide ? ch.x + ch.w : ch.x - 20, wide ? ry : ry + 22, MUTED, 12, wide ? "right" : "left", 600);
  });
  const toggle = () => {
    const c = clock.current;
    if (play) { c.want = false; setPlay(false); return; }
    c.from = jRef.current >= REV_STEPS ? 0 : jRef.current; c.want = true; c.on = false;
    setPlay(true);
  };
  return (
    <Figure canvasRef={ref} props={props} h={380} hm={400}>
      <div className="ad-ctl ad-seg"><button type="button" className={play ? "on" : ""} onClick={toggle}>{play ? T.pause : T.play}</button></div>
      <div className="ad-ctl ad-seg" role="group" aria-label={T.how}>
        <span>{T.how}</span>
        <button type="button" className={!ode ? "on" : ""} onClick={() => setOde(false)}>{T.sde}</button>
        <button type="button" className={ode ? "on" : ""} onClick={() => setOde(true)}>{T.ode}</button>
      </div>
      <label className="ad-ctl" style={{ flex: "1 1 160px" }}>
        <span>t <b>{fmt(FWD_T * (1 - jj / REV_STEPS), 2)}</b></span>
        <input type="range" min={0} max={REV_STEPS} step={1} value={jj} onChange={(e) => { clock.current.want = false; setPlay(false); jRef.current = Number(e.target.value); setJj(Number(e.target.value)); }} />
      </label>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 08b · The score field and the share each point carries               */
/* ------------------------------------------------------------------ */

const GL = [124, 58, 237], GR = [15, 157, 106];
function shareColor(r: number) {
  const a = 0.36, c = r >= 0.5 ? GL : GR, s = Math.abs(r - 0.5) * 2;
  return [255 + (c[0] - 255) * a * (0.25 + 0.75 * s), 255 + (c[1] - 255) * a * (0.25 + 0.75 * s), 255 + (c[2] - 255) * a * (0.25 + 0.75 * s)];
}

export function FieldFig() {
  const T = stoFig.field;
  const probe = useRef<[number, number]>([1.2, 0.4]);
  const bg = useRef<HTMLCanvasElement | null>(null);
  const { ref, props } = useStoFig((ctx, w, h, t, f) => {
    const wide = w >= 620, A = revData(false), n = REV_STEPS;
    const ch = wide ? chart(44, 24, w * 0.66 - 44, h - 70, [0, FWD_T], [-3, 3]) : chart(34, 24, w - 48, h - 214, [0, FWD_T], [-3, 3]);
    if (!bg.current) {
      const cv = document.createElement("canvas"), GW = 150, GH = 120;
      cv.width = GW; cv.height = GH;
      const g = cv.getContext("2d");
      if (g) {
        const im = g.createImageData(GW, GH);
        for (let yy = 0; yy < GH; yy++) for (let xx = 0; xx < GW; xx++) {
          const tt = Math.max(0.004, ((xx + 0.5) / GW) * FWD_T), x = 3 - ((yy + 0.5) / GH) * 6, [r0, g0, b0] = shareColor(leftAt(x, tt)), o = 4 * (yy * GW + xx);
          im.data[o] = r0; im.data[o + 1] = g0; im.data[o + 2] = b0; im.data[o + 3] = 255;
        }
        g.putImageData(im, 0, 0);
      }
      bg.current = cv;
    }
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(bg.current, ch.x, ch.y, ch.w, ch.h); ctx.restore();
    axes(ctx, ch, { xt: [0, 1, 2, 3], yt: [-3, -2, -1, 0, 1, 2, 3], xf: (v) => `${v}`, yf: (v) => `${v}`, xl: "t", zero: true });
    for (let k = 0; k < 16; k++) { const o = k * (n + 1); poly(ctx, ch, n + 1, (i) => FWD_T * (1 - i / n), (i) => A[o + i], "rgba(31,36,48,0.18)", 1); }
    // score arrows
    for (let a = 0; a < (wide ? 13 : 8); a++) for (let b = 0; b < 13; b++) {
      const tt = 0.12 + (a * (FWD_T - 0.2)) / (wide ? 12 : 7), x = -2.7 + (b * 5.4) / 12, s = scoreAt(x, tt);
      const len = clamp(s * 0.09, -0.3, 0.3), px = ch.X(tt), py = ch.Y(x), qy = ch.Y(x + len);
      if (Math.abs(qy - py) < 2) { ctx.fillStyle = "rgba(31,36,48,0.4)"; ctx.fillRect(px - 1, py - 1, 2, 2); continue; }
      seg(ctx, px, py, px, qy, "rgba(31,36,48,0.55)", 1.3);
      const dir = Math.sign(qy - py);
      ctx.save(); ctx.fillStyle = "rgba(31,36,48,0.55)"; ctx.beginPath(); ctx.moveTo(px, qy + dir * 1); ctx.lineTo(px - 3.2, qy - dir * 4.5); ctx.lineTo(px + 3.2, qy - dir * 4.5); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    // the probe
    const [pt, pxv] = probe.current, gx = ch.X(pt), gy = ch.Y(pxv);
    const s = scoreAt(pxv, pt), r = leftAt(pxv, pt);
    grip(ctx, gx, gy, INK, t, f.fresh && !f.reduce);
    if (f.fresh) tag(ctx, T.hint, gx + 16, gy - 18, INK, 11.5, "left", 600);
    f.add({ id: "p", x: gx, y: gy, r: 22, move: (mx, my) => { probe.current = [clamp(ch.U(mx), 0.02, FWD_T), clamp(ch.V(my), -2.9, 2.9)]; } });
    const j = Math.round((1 - pt / FWD_T) * n), col = column(A, REV_N, n, j);
    let avg = 0; col.forEach((x) => { avg += leftAt(x, pt); });
    avg /= REV_N;
    const rx = wide ? ch.x + ch.w + 24 : ch.x - 18, ry = wide ? 40 : ch.y + ch.h + 36;
    tag(ctx, `t = ${fmt(pt, 2)} · x = ${fmt(pxv, 2)}`, rx, ry, INK, 13, "left", 800);
    tag(ctx, `score ∇log p_t = ${fmt(s, 2)}`, rx, ry + (wide ? 26 : 22), INK, 12.5, "left", 700);
    tag(ctx, `${T.share} r = ${pc(r)}`, rx, ry + (wide ? 50 : 44), r >= 0.5 ? C.left : C.right, 13, "left", 800);
    tag(ctx, `${T.avg} ${pc1(avg)}`, rx, ry + (wide ? 76 : 66), C.part, 12.5, "left", 700);
    const legend: [number, string][] = wide ? [[1, T.toLeft], [0.3, T.undecided], [0, T.toRight]] : [[1, T.toLeftShort], [0.3, T.undecidedShort], [0, T.toRightShort]];
    const ly = ry + (wide ? 112 : 96);
    legend.forEach(([v, l], i) => {
      const [r0, g0, b0] = shareColor(v), lx = wide ? rx : rx + i * ((w - rx) / 3), yy = wide ? ly + i * 22 : ly;
      ctx.save(); ctx.fillStyle = `rgb(${r0},${g0},${b0})`; ctx.fillRect(lx, yy - 6, 16, 12); ctx.strokeStyle = "rgba(15,23,42,0.2)"; ctx.strokeRect(lx, yy - 6, 16, 12); ctx.restore();
      tag(ctx, l, lx + 22, yy, MUTED, wide ? 12 : 11.5, "left", 600);
    });
    if (wide) wrap(ctx, T.note, rx, ly + 84, w - rx - 18, MUTED, 12, 17, 600);
  });
  return <Figure canvasRef={ref} props={props} h={400} hm={500} />;
}
