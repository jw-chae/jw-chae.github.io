"use client";

import { useState } from "react";

type Experiment = {
  title: string;
  label: string;
  min: number;
  max: number;
  step: number;
  initial: number;
  result: (value: number) => string;
};

const round = (n: number) => Math.round(n * 100) / 100;
const count = (n: number) => n.toLocaleString("ko-KR");

const experiments: Partial<Record<string, Experiment>> = {
  "01-dot": {
    title: "새우젓과 다대기를 같은 비율로 늘려 보자",
    label: "어제 그릇의 몇 배인가", min: 1, max: 6, step: 1, initial: 2,
    result: n => `[${n}, ${3 * n}]의 내적은 ${10 * n}점이다. 옆자리의 24점보다 ${10 * n > 24 ? "높다" : "낮다"}. 코사인은 여전히 1이다.`,
  },
  "02-bayes": {
    title: "순한 국밥에도 빨간 양념을 넣으면?",
    label: "순한맛 90그릇 중 빨간 그릇 수", min: 0, max: 90, step: 1, initial: 18,
    result: n => `빨간 국밥 ${8 + n}그릇 중 8그릇이 맵다. 매울 확률은 ${(800 / (8 + n)).toFixed(1)}%다.`,
  },
  "03-name": {
    title: "정답이 순대국일 때의 손실",
    label: "정답에 준 확률 (%)", min: 1, max: 100, step: 1, initial: 49,
    result: n => `벌점 ${round(-Math.log(n / 100))} · ${n > 50 ? "순대국이 앞선다." : n === 50 ? "두 메뉴가 동점이다." : "아직 돼지국밥이 앞선다."}`,
  },
  "04-step": {
    title: "소금 3g에서 출발해 세 번 고쳐 보자",
    label: "학습률", min: 0, max: 1.1, step: 0.05, initial: 0.5,
    result: n => {
      let x = 3;
      const trace = [x];
      for (let i = 0; i < 3; i++) {
        x -= 2 * n * (x - 5);
        trace.push(round(x));
      }
      return trace.join("g → ") + "g · 목표 5g";
    },
  },
  "09-do": {
    title: "단골 비율을 똑같이 맞춰 보자",
    label: "두 집단에 적용할 단골 비율 (%)", min: 0, max: 100, step: 5, initial: 50,
    result: n => `서비스를 받으면 ${round(10 + 0.7 * n)}%, 못 받으면 ${round(20 + 0.7 * n)}%가 돌아온다. 차이는 −10%p다.`,
  },
  "10-ppo": {
    title: "청양고추를 넣고 평소보다 좋은 점수를 받았다",
    label: "바뀐 선택 확률 (%)", min: 1, max: 50, step: 1, initial: 12,
    result: n => `선택 확률은 기존 10%의 ${round(n / 10)}배다. 이 사례가 목적함수에 더하는 값은 이득 추정치의 ${round(Math.min(n / 10, 1.2))}배다.`,
  },
  "14-where": {
    title: "첫 줄의 값이 10이고 둘째 줄의 값이 30이라면?",
    label: "둘째 줄에 둘 비중 (%)", min: 0, max: 100, step: 5, initial: 90,
    result: n => `10 × ${round(1 - n / 100)} + 30 × ${round(n / 100)} = ${round(10 + 0.2 * n)}`,
  },
  "21-lora": {
    title: "1,000 × 1,000 보정표를 두 장으로 나누면?",
    label: "보정 랭크 r", min: 1, max: 512, step: 1, initial: 4,
    result: n => `학습할 숫자는 ${count(2000 * n)}개로, 원래 100만 개의 ${round(n / 5)}%다.`,
  },
  "28-merge": {
    title: "밝기가 80인 칸 하나를 밝기가 100인 칸들과 합쳐 보자",
    label: "밝기가 100인 칸 수", min: 1, max: 19, step: 1, initial: 3,
    result: n => `총 ${n + 1}칸 · 가중평균 ${round((100 * n + 80) / (n + 1))} · 어두운 칸의 몫 ${round(100 / (n + 1))}%`,
  },
  "29-wall": {
    title: "정사각형 사진의 모든 조각이 서로를 읽으면?",
    label: "한 변에 놓인 패치 수", min: 2, max: 64, step: 1, initial: 16,
    result: n => `패치 ${count(n * n)}개 · 비교표 ${count(n ** 4)}칸`,
  },
  "33-consensus": {
    title: "같은 위치를 본 세 사진첩의 점수를 비교해 보자",
    label: "셋째 사진첩의 이상 점수", min: 0, max: 1, step: 0.05, initial: 0.9,
    result: n => `0.1, 0.2, ${n} → 평균 ${round((0.3 + n) / 3)} · 중앙값 ${Math.min(0.2, Math.max(0.1, n))}`,
  },
};

export function GukbapLab({ name }: { name: string }) {
  const experiment = experiments[name];
  if (!experiment) return null;
  return <Slider key={name} id={"lab-" + name} experiment={experiment} />;
}

function Slider({ id, experiment }: { id: string; experiment: Experiment }) {
  const { title, label, min, max, step, initial, result } = experiment;
  const [value, setValue] = useState(initial);
  return (
    <div className="st-lab">
      <h3>{title}</h3>
      {id === "lab-02-bayes" && <BayesGrid mildRed={value}/>}
      <label htmlFor={id}>{label} <b>{value}</b></label>
      <input type="range" id={id} min={min} max={max} step={step} value={value}
        onChange={(e) => setValue(e.currentTarget.valueAsNumber)} />
      <output htmlFor={id}>{result(value)}</output>
    </div>
  );
}

function BayesGrid({mildRed}:{mildRed:number}) {
  return <figure className="meal-bayes"><svg viewBox="0 0 200 85" role="img" aria-label={`매운 국밥 10개 중 8개, 순한 국밥 90개 중 ${mildRed}개가 빨갛다`}>
    {Array.from({length:100},(_,i)=>{
      const spicy=i<10, red=spicy?i<8:i-10<mildRed, col=i%20,row=Math.floor(i/20);
      return <g key={i} transform={`translate(${10*col+1} ${16*row+1})`}><path d="M0 5h8q-1 5-4 5T0 5Z" fill={red?"#a54026":"#f1e9d8"} stroke="#715a46" strokeWidth=".65"/>
        {spicy&&<circle cx="4" cy="3" r="1.6" fill="#442b1e"/>}</g>;
    })}
  </svg><figcaption>한 그릇씩 모두 100개다. 점은 매운맛, 색은 국물이 빨간지를 표시한다. 빨간 그릇만 추려 그중 점이 찍힌 것을 세어 보자.</figcaption></figure>;
}
