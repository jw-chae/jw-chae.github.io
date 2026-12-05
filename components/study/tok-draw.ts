/** Drawing helpers for the token-reduction scenes: the 국밥 crop, with the bare plate painted in for the early video frames, and group tints. */

import { useEffect, useRef } from "react";
import type { Ctx } from "./kit";
import { BARE_SHAPE, CROP, KK } from "./tok-math";

/** Tints for tokens that stand for two or more patches. Deliberately not green or red, which mean "same" and "differs". */
export const TINTS = ["194,115,0", "124,58,237", "14,127,199", "120,130,40", "190,60,160", "90,100,120", "160,90,40", "40,140,150"];
export const tint = (i: number, a = 0.32) => `rgba(${TINTS[i % TINTS.length]},${a})`;

/** Loads the 국밥 table photo once per scene. The ref stays null until the image has arrived; the canvases repaint every frame, so it then appears. */
export function useMealImage() {
  const ref = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    const img = new window.Image();
    img.onload = () => { ref.current = img; };
    img.src = "/study/gukbap-table.webp";
  }, []);
  return ref;
}

/** The 4 × 4 crop of the table drawn into an S × S box, or only patch `cell` of it enlarged to S. With `bare`, the 깍두기 in cell 11 is
 *  painted over exactly where the measurement painted it: an ellipse in the plate's white, clipped to that cell. */
export function mealCrop(ctx: Ctx, img: HTMLImageElement | null, x: number, y: number, S: number, bare = false, cell?: number) {
  const c = CROP.size / 4;
  const sx = cell === undefined ? CROP.x : CROP.x + (cell % 4) * c, sy = cell === undefined ? CROP.y : CROP.y + Math.floor(cell / 4) * c;
  const sw = cell === undefined ? CROP.size : c, k = S / sw;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, S, S); ctx.clip();
  ctx.fillStyle = "#efebe6"; ctx.fillRect(x, y, S, S);
  if (img) {
    ctx.drawImage(img, sx, sy, sw, sw, x, y, S, S);
    if (bare) {
      const kx = CROP.x + (KK % 4) * c, ky = CROP.y + Math.floor(KK / 4) * c;
      ctx.beginPath(); ctx.rect(x + (kx - sx) * k, y + (ky - sy) * k, c * k, c * k); ctx.clip();
      ctx.fillStyle = BARE_SHAPE.fill;
      ctx.beginPath(); ctx.ellipse(x + (BARE_SHAPE.cx - sx) * k, y + (BARE_SHAPE.cy - sy) * k, BARE_SHAPE.rx * k, BARE_SHAPE.ry * k, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
