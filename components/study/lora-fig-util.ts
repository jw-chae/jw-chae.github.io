"use client";

/** Drawing helpers shared by the LoRA essay figures: matrices as cells, signed bars, the chapter's colours. */

import { useRef } from "react";
import { INK, MUTED, fmt, rgba, tag, text } from "./fig-kit";
import type { Ctx } from "./kit";

/** One colour per role, kept across the chapter. */
export const LC = {
  pos: "#d9480f",       // a positive number in a cell
  neg: "#1c6fd1",       // a negative number in a cell
  w: "#475569",         // the frozen base matrix W and what it outputs
  dw: "#c27300",        // ΔW, B·A, and whatever the branch adds
  a: "#7c3aed",         // A
  b: "#0f9d6a",         // B
  x: "#334155",         // the input
  target: "#e0314f",    // the output the task wants
  ad2: "#7c3aed",       // a second adapter
};

/** Fill for a signed number: warm for +, cool for −, stronger with size. */
export function signedFill(v: number, scale: number) {
  const a = Math.min(1, Math.abs(v) / (scale || 1));
  if (a < 0.004) return "#f3f4f6";
  return rgba(v > 0 ? LC.pos : LC.neg, 0.1 + 0.72 * a);
}

export type GridOpts = {
  scale?: number;                       // |v| at full colour
  digits?: number;                      // decimals in the cell text (−1: no text)
  ring?: (i: number, j: number) => string | null;   // colour of an outline per cell
  frame?: string;
  fs?: number;
  alpha?: number;                       // fade the whole grid
};

/** A matrix as a block of cells with its numbers. Returns the block's width and height. */
export function grid(ctx: Ctx, x: number, y: number, cell: number, M: number[][], o: GridOpts = {}) {
  const n = M.length, m = M[0].length, scale = o.scale ?? Math.max(1e-9, ...M.flat().map(Math.abs));
  const digits = o.digits ?? 1, fs = o.fs ?? Math.min(14, Math.max(11, cell * 0.3));
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  M.forEach((row, i) => row.forEach((v, j) => {
    const cx = x + j * cell, cy = y + i * cell;
    ctx.fillStyle = signedFill(v, scale);
    ctx.fillRect(cx + 1, cy + 1, cell - 2, cell - 2);
    if (digits >= 0) {
      const strong = Math.abs(v) / scale > 0.62;
      text(ctx, fmt(v, digits), cx + cell / 2, cy + cell / 2 + 0.5, strong ? "#ffffff" : INK, fs, "center", 700);
    }
    const r = o.ring?.(i, j);
    if (r) { ctx.strokeStyle = r; ctx.lineWidth = 2; ctx.strokeRect(cx + 2, cy + 2, cell - 4, cell - 4); }
  }));
  ctx.strokeStyle = o.frame ?? "rgba(15,23,42,0.28)";
  ctx.lineWidth = o.frame ? 2 : 1;
  ctx.strokeRect(x, y, m * cell, n * cell);
  ctx.restore();
  return { w: m * cell, h: n * cell };
}

/** A vertical bar for a signed value from a baseline (positive up). */
export function vbar(ctx: Ctx, x: number, base: number, w: number, v: number, k: number, color: string, clampPx = 1e9) {
  const hgt = Math.max(-clampPx, Math.min(clampPx, v * k));
  ctx.save();
  ctx.fillStyle = color;
  if (hgt >= 0) ctx.fillRect(x - w / 2, base - hgt, w, hgt);
  else ctx.fillRect(x - w / 2, base, w, -hgt);
  ctx.restore();
  return base - hgt;
}

/** A horizontal bar for a signed value from a zero line (positive right). */
export function hbarS(ctx: Ctx, zero: number, y: number, h: number, v: number, k: number, color: string, clampPx = 1e9) {
  const len = Math.max(-clampPx, Math.min(clampPx, v * k));
  ctx.save();
  ctx.fillStyle = color;
  if (len >= 0) ctx.fillRect(zero, y - h / 2, len, h);
  else ctx.fillRect(zero + len, y - h / 2, -len, h);
  ctx.restore();
  return zero + len;
}

/** A short vertical arrow from y1 to y2 at x (used for "what the branch adds"). */
export function varrow(ctx: Ctx, x: number, y1: number, y2: number, color: string, lw = 3) {
  const d = y2 - y1;
  if (Math.abs(d) < 1.5) return;
  const head = Math.min(Math.abs(d) * 0.6, 9), s = Math.sign(d);
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2 - s * head * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y2); ctx.lineTo(x - head * 0.62, y2 - s * head); ctx.lineTo(x + head * 0.62, y2 - s * head); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Plus, equals and similar operators between blocks. */
export function op(ctx: Ctx, s: string, x: number, y: number, size = 22) {
  text(ctx, s, x, y, MUTED, size, "center", 700);
}

/** A small caption above a block. */
export function cap(ctx: Ctx, s: string, x: number, y: number, color = INK, size = 12.5, align: CanvasTextAlign = "left") {
  tag(ctx, s, x, y, color, size, align, 800);
}

/** Animation clock that restarts whenever `key` changes. */
export function useStamp() {
  const r = useRef({ key: "", t0: 0 });
  return (key: string, t: number) => {
    if (r.current.key !== key) { r.current.key = key; r.current.t0 = t; }
    return t - r.current.t0;
  };
}

/** A number with thousands separators. */
export const big = (n: number) => Math.round(n).toLocaleString("en-US");

/** A vector of numbers as "[a, b, c]". */
export const vecStr = (v: number[], d = 1) => `[${v.map((x) => fmt(x, d)).join(", ")}]`;
