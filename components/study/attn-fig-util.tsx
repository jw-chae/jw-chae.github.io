"use client";

/** Small helpers shared by the attention essay figures: an animation clock, a rounded box, a segmented control, a log axis. */

import { useRef } from "react";
import type { Ctx } from "./kit";
import { MUTED, SANS } from "./fig-kit";

/** Animation clock that restarts whenever `key` changes; returns seconds since the last change. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/** Rounded rectangle, filled and/or stroked. */
export function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | null, stroke: string | null = null, lw = 1.2, dash?: number[]) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { if (dash) ctx.setLineDash(dash); ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  ctx.restore();
}

/** Thousands separators. */
export const comma = (v: number) => Math.round(v).toLocaleString("en-US");

/** Segmented control in the figure's control row. */
export function Seg<T extends string | number>({ label, value, options, names, onChange }: {
  label?: string; value: T; options: readonly T[]; names: (o: T) => string; onChange: (o: T) => void;
}) {
  return (
    <div className="ad-ctl ad-seg" role="group" aria-label={label}>
      {label ? <span>{label}</span> : null}
      {options.map((o) => (
        <button type="button" key={String(o)} className={o === value ? "on" : ""} onClick={() => onChange(o)}>{names(o)}</button>
      ))}
    </div>
  );
}

/** A log-scale mapping of [lo, hi] onto pixels [a, b]. */
export const logMap = (lo: number, hi: number, a: number, b: number) => (v: number) => a + ((Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * (b - a);

/** Small muted axis text. */
export function axisText(ctx: Ctx, s: string, x: number, y: number, align: CanvasTextAlign = "center", size = 11.5) {
  ctx.save();
  ctx.font = `600 ${size}px ${SANS}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = MUTED;
  ctx.fillText(s, x, y);
  ctx.restore();
}
