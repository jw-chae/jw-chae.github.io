"use client";

import type { CSSProperties, ReactNode, RefObject } from "react";
import type { useDragProps } from "./fig-kit";

/** Card around an essay figure: the canvas at height h (hm on phones) and an optional control row. */
export function Figure({ canvasRef, props, h, hm, children, wrapRef }: {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  props: ReturnType<typeof useDragProps>;
  h: number; hm: number; children?: ReactNode;
  wrapRef?: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div ref={wrapRef} className="ad-scene st-fig" style={{ "--fig-h": `${h}px`, "--fig-hm": `${hm}px` } as CSSProperties}>
      <canvas ref={canvasRef} className="ad-canvas" aria-hidden="true" {...props} />
      {children ? <div className="ad-controls">{children}</div> : null}
    </div>
  );
}
