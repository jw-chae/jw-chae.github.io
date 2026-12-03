"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

export type MealView = "rgb" | "edge" | "patch";
const photo = "/study/gukbap-table.webp";
const side = 256;
const stops = [
  { label: "깍두기", x: 180, y: 68 },
  { label: "뚝배기 테두리", x: 79, y: 194 },
  { label: "흰 식탁", x: 24, y: 25 },
  { label: "숟가락", x: 234, y: 88 },
];
const titles = { rgb: "이 한 점을 RGB 세 칸에 옮겨 보자", edge: "밝기 두 개로 경계의 방향을 재 보자", patch: "격자를 바꿔도 사진의 숫자 개수는 같을까?" };
const clamp = (v: number) => Math.max(0, Math.min(side - 1, Math.floor(v)));
const channels = ["R", "G", "B"];
const gray = (rgb: number[]) => Math.round(0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]);

export function MealPhoto({ mode }: { mode: MealView }) {
  const titleId = useId();
  const [point, setPoint] = useState(mode === "edge" ? stops[1] : stops[0]);
  const [patch, setPatch] = useState(16);
  const [direction, setDirection] = useState<"x" | "y">("x");
  const [pixels, setPixels] = useState<Uint8ClampedArray>();
  const [failed, setFailed] = useState(false);
  const drag = useRef(false);
  useEffect(() => {
    let active = true;
    const image = new Image();
    image.onload = () => {
      if (!active) return;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = side;
      const ctx = canvas.getContext("2d", {willReadFrequently: true});
      if (!ctx) { setFailed(true); return; }
      ctx.drawImage(image, 0, 0, side, side);
      setPixels(ctx.getImageData(0, 0, side, side).data);
    };
    image.onerror = () => { if (active) setFailed(true); };
    image.src = photo;
    return () => { active = false; };
  }, []);
  function choose(x: number, y: number) {
    setPoint({x: clamp(x), y: clamp(y), label: ""});
  }
  function pointer(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    choose((e.clientX - rect.left) / rect.width * side, (e.clientY - rect.top) / rect.height * side);
  }
  function move(e: KeyboardEvent<SVGSVGElement>) {
    const delta: Record<string, number[]> = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] };
    const step = delta[e.key];
    if (step) { e.preventDefault(); choose(point.x + step[0], point.y + step[1]); }
  }
  const x = mode === "edge" && direction === "x" ? Math.min(254, point.x) : point.x;
  const y = mode === "edge" && direction === "y" ? Math.min(254, point.y) : point.y;
  const color = (px: number, py: number) => channels.map((_, c) => pixels?.[4 * (py * side + px) + c] ?? 0);
  const rgb = color(x, y);
  const neighbor = color(x + Number(direction === "x" && mode === "edge"), y + Number(direction === "y" && mode === "edge"));
  const startX = Math.floor(x / patch) * patch, startY = Math.floor(y / patch) * patch;
  const grid = side / patch;
  const box = mode === "patch" ? [startX, startY, patch, patch] : [x, y, mode === "edge" && direction === "x" ? 2 : 1, mode === "edge" && direction === "y" ? 2 : 1];
  const lens = mode === "patch" ? box : [Math.min(244,Math.max(0,x-5)), Math.min(244,Math.max(0,y-5)),12,12];
  const selected = <rect x={box[0]} y={box[1]} width={box[2]} height={box[3]} fill="none" stroke="#ffcd35" strokeWidth={mode === "patch" ? 1.4 : 0.22} />;
  return <figure className="meal-photo meal-panel" aria-labelledby={titleId}>
    <figcaption id={titleId}>{titles[mode]}</figcaption>
    <div className="meal-photo-grid">
      <svg viewBox="0 0 256 256" tabIndex={0} role="group" aria-label="상차림에서 누르거나 방향키로 픽셀 선택" className="meal-board"
        onKeyDown={move} onPointerDown={e => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); pointer(e); }}
        onPointerMove={e => { if (drag.current) pointer(e); }} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
        <image href={photo} width={256} height={256} />
        {mode === "patch" && <path d={Array.from({length:grid-1},(_,i) => "M"+((i+1)*patch)+" 0v256 M0 "+((i+1)*patch)+"h256").join(" ")} fill="none" stroke="#fff" strokeOpacity=".68" strokeWidth=".65"/>}
        {mode === "patch" ? selected : <g fill="none"><circle cx={x+.5} cy={y+.5} r="6" stroke="#26221c" strokeWidth="2.5"/><circle cx={x+.5} cy={y+.5} r="6" stroke="#ffcd35" strokeWidth="1.2"/></g>}
      </svg>
      <div className="meal-read">
        <svg className="meal-lens" viewBox={lens.join(" ")} role="img" aria-label="선택한 자리 확대"><image href={photo} width={256} height={256} style={{imageRendering:"pixelated"}}/>{selected}</svg>
        <span className="meal-small">{mode === "patch" ? "선택한 patch" : "선택한 픽셀"} · ({x}, {y})</span>
        {mode === "rgb" && pixels && <><strong>RGB [{rgb.join(", ")}]</strong><div className="meal-rgb">{rgb.map((v,i) => <div key={i}><span>{channels[i]}</span><meter min="0" max="255" value={v} aria-label={channels[i]}/><b>{v}</b></div>)}</div></>}
        {mode === "edge" && pixels && <><strong>{gray(neighbor)} − {gray(rgb)} = {gray(neighbor)-gray(rgb)}</strong><span>선택한 칸에서 {direction === "x" ? "오른쪽" : "아래"}으로 밝기가 {gray(neighbor) === gray(rgb) ? "같다." : gray(neighbor) > gray(rgb) ? "커진다." : "작아진다."}</span></>}
        {mode === "patch" && <><strong>{grid} × {grid} = {grid**2} tokens</strong><span>한 칸은 {patch} × {patch} × 3 = {(patch**2*3).toLocaleString("ko-KR")}개 숫자다. 전체 {grid**2}칸에 담긴 숫자는 196,608개다.</span></>}
        {mode !== "patch" && !pixels && <span role="status">{failed ? "사진 데이터를 읽을 수 없습니다." : "색을 읽는 중…"}</span>}
      </div>
    </div>
    <div className="meal-options" aria-label="관찰할 자리">{stops.map(p => <button type="button" key={p.label} aria-pressed={point.x===p.x && point.y===p.y} onClick={() => setPoint(p)}>{p.label}</button>)}</div>
    {mode === "patch" && <div className="meal-options"><span>patch 한 변</span>{[8,16,32,64].map(p => <button type="button" key={p} aria-pressed={p===patch} onClick={() => setPatch(p)}>{p}px</button>)}</div>}
    {mode === "edge" && <div className="meal-options"><span>filter [−1, 1]</span>{(["x","y"] as const).map(d => <button type="button" key={d} aria-pressed={direction===d} onClick={() => setDirection(d)}>{d==="x"?"가로":"세로"}</button>)}</div>}
    <p className="meal-caption">같은 생성 상차림을 256 × 256 RGB 입력으로 읽었다. {mode==="rgb" ? "깍두기 안과 흰 접시를 번갈아 눌러 어느 좌표가 가장 많이 달라지는지 보자." : mode==="edge" ? "밝기는 0.299R + 0.587G + 0.114B를 반올림한 값이다. 테두리를 한 칸씩 건너 보자." : "깍두기와 접시가 함께 든 칸을 골라 격자를 바꿔 보자. 오른쪽은 그 칸의 실제 픽셀이다."}</p>
  </figure>;
}
