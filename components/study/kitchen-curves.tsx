"use client";

import { useId, useState } from "react";

type Curve = { title: string; input: string; unit: string; output: string; min: number; max: number; step: number; initial: number; f: (x: number) => number; explain: (x: number) => string };
const n = (x: number) => Number(x.toFixed(3)).toLocaleString("ko-KR");
const curves: Record<string, Curve> = {
  "stochastic-walk": {title:"배식기 오차가 퍼지는 폭",input:"독립적인 ±1g 오차 횟수",unit:"회",output:"표준편차 (g)",min:1,max:100,step:1,initial:25,f:Math.sqrt,explain:x=>"분산 "+x+"g²의 제곱근이 한 기계의 끝점이 흔들리는 전형적인 폭이다."},
  "generalization-hoeffding": {title:"같은 오차 폭을 약속하려면 몇 명을 맛보게 해야 할까?",input:"독립 시식 인원",unit:"명",output:"양측 실패확률 상한",min:40,max:400,step:5,initial:100,f:x=>Math.min(1,2*Math.exp(-0.02*x)),explain:x=>"오차 폭 0.1, 고정 레시피 한 가지에서 상한은 min(1, 2 exp(−0.02 × "+x+"))이다."},
  "trees-gbm": {title:"첫 번째 잔차를 얼마나 보탤까?",input:"잔차 30그릇에 곱할 보폭",unit:"",output:"새 판매 예측 (그릇)",min:0,max:1,step:0.05,initial:0.1,f:x=>140+30*x,explain:x=>"140 + "+n(x)+" × 30. 이 주문표에서 다음 나무가 맡을 잔차는 "+n(30*(1-x))+"그릇이다."},
  "svm-rbf": {title:"국밥 두 그릇의 농도 차이와 RBF",input:"표준화한 농도 차이",unit:"",output:"kernel 값",min:0,max:3,step:0.05,initial:1,f:x=>Math.exp(-x*x),explain:x=>"γ = 1일 때 exp(−"+n(x)+"²). 같은 농도에서 1이고 멀어질수록 0에 가까워진다."},
  "resnet50-chain": {title:"주문 신호를 매번 절반씩 전달하면",input:"거치는 layer",unit:"개",output:"처음 신호에서 남은 몫",min:0,max:10,step:1,initial:4,f:x=>0.5**x,explain:x=>"입력 1이 주 경로에서 0.5를 "+x+"번 곱한다. F=0인 항등 shortcut은 같은 깊이에서 1을 그대로 전달한다."},
  "unet-learn": {title:"대파 정답 마스크와 얼마나 겹칠까?",input:"정답 4칸과 예측 5칸의 교집합",unit:"칸",output:"Dice",min:0,max:4,step:1,initial:3,f:x=>2*x/9,explain:x=>"Dice = 2 × "+x+" / (4 + 5). 분모에는 정답 칸과 예측 칸을 각각 센다."},
  "gnn-gat": {title:"어느 납품처의 보고를 더 읽을까?",input:"값 8인 납품처의 비중",unit:"%",output:"합친 보고값",min:0,max:100,step:5,initial:90,f:x=>2+6*x/100,explain:x=>"두 납품처의 값은 2와 8이다. 나머지 "+(100-x)+"%는 값 2에 실린다."},
  "llm-sample": {title:"두 메뉴의 점수 차이를 그대로 두고 온도를 바꾸자",input:"temperature",unit:"",output:"1등 토큰 확률 (%)",min:0.1,max:3,step:0.05,initial:1,f:x=>100/(1+Math.exp(-1/x)),explain:x=>"점수 [2,1]을 "+n(x)+"로 나눈 뒤 softmax를 취했다. 최고점 메뉴의 이름은 그대로다."},
  "rlhf-rm": {title:"두 응대 문구의 점수 차이",input:"B의 보상 점수 − A의 보상 점수",unit:"",output:"B가 선호될 확률 (%)",min:-4,max:4,step:0.1,initial:2,f:x=>100/(1+Math.exp(-x)),explain:x=>"Bradley–Terry 모형에서 σ("+n(x)+")이다. 점수 차가 0인 주문을 확인해 보자."},
  "diffusion-forward": {title:"같은 국물 픽셀에 신호와 잡음을 섞자",input:"누적 신호 보존율",unit:"%",output:"잡음 섞인 밝기 (정규화값)",min:0,max:100,step:1,initial:64,f:x=>Math.sqrt(x/100)-Math.sqrt(1-x/100),explain:x=>"원본 +1, 고정 잡음 −1에서 √"+n(x/100)+" − √"+n(1-x/100)+"를 계산한다. 매번 같은 잡음을 써서 계수의 영향만 비교한다."},
  "generative-video": {title:"상차림의 몇 프레임을 함께 비교할까?",input:"256 tokens짜리 프레임",unit:"장",output:"시공간 비교 (백만 쌍)",min:1,max:24,step:1,initial:8,f:x=>(x*256)**2/1e6,explain:x=>"시공간 전체는 ("+x+" × 256)²쌍, 프레임 안에서만 읽으면 "+x+" × 256²쌍이다."},
  "efficiency-batch": {title:"한 번의 준비를 몇 그릇이 나눠 쓸까?",input:"한 묶음의 그릇",unit:"개",output:"처리량 (그릇/초)",min:1,max:16,step:1,initial:4,f:x=>1000*x/(4+2*x),explain:x=>"준비 4ms와 그릇당 2ms인 가상 주방이다. 이 묶음은 "+(4+2*x)+"ms가 걸린다. 그래프는 실제 장치 벤치마크가 아니다."},
  "reparam-merge": {title:"가운데 숫자를 합친 표 한 장도 같은 답을 낼까?",input:"가운데 식탁 그릇 수",unit:"그릇",output:"가운데 칸의 기여",min:0,max:10,step:1,initial:2,f:x=>2*x,explain:x=>"세 경로 (−1)×"+n(x)+" + 2×"+n(x)+" + 1×"+n(x)+"와 한 경로 2×"+n(x)+"의 값이 겹친다."},
  "yolo-nms": {title:"같은 그릇을 가리키는 두 후보",input:"면적 100인 상자 둘의 교집합",unit:"칸",output:"IoU",min:0,max:100,step:1,initial:80,f:x=>x/(200-x),explain:x=>"합집합은 "+(200-x)+"칸이다. IoU > 0.5에서 억제하면 낮은 점수 상자는 "+(x/(200-x)>0.5?"사라진다.":"남는다.")},
  "detr-match": {title:"두 직원에게 서로 다른 그릇을 맡기자",input:"B가 둘째 그릇을 맡을 비용",unit:"",output:"최소 총비용",min:0,max:9,step:0.25,initial:9,f:x=>Math.min(1+x,3),explain:x=>"A→첫째, B→둘째 비용은 "+n(1+x)+"이고 반대 배정은 3이다. "+(1+x===3?"두 배정이 동점이다.":1+x<3?"A가 첫째를 맡는다.":"A가 둘째를 맡는다.")},
  "openvocab-zeroshot": {title:"국밥 사진과 메뉴 이름 벡터의 각도",input:"두 단위벡터의 각도",unit:"°",output:"cosine similarity",min:0,max:180,step:1,initial:36,f:x=>Math.cos(x*Math.PI/180),explain:x=>"두 벡터 길이를 1로 맞췄으므로 내적은 cos("+x+"°)이다. 점수 자체는 주문이 맞을 확률이 아니다."},
  "vla-chunk": {title:"몇 동작마다 그릇을 다시 볼까?",input:"한 번에 실행할 동작",unit:"개",output:"초당 새 계획 횟수",min:1,max:10,step:1,initial:5,f:x=>20/x,explain:x=>"20Hz에서 "+x+"동작은 "+(50*x)+"ms다. 이 예는 중간 재계획 없이 묶음을 전부 실행한다."},
  "compress-quant": {title:"계량기의 반올림을 손으로 따라가자",input:"반올림 전 무게",unit:"g",output:"0.5g 눈금의 복원값",min:0,max:3,step:0.05,initial:1.2,f:x=>Math.round(2*x)/2,explain:x=>"정수 코드 "+Math.round(2*x)+"에 눈금 0.5g을 곱했다. 원래 값과의 차이는 "+n(Math.round(2*x)/2-x)+"g이다."},
  "pruning-magnitude": {title:"작은 가중치가 큰 입력을 만나면",input:"입력 활성값",unit:"",output:"가중치 0.01의 기여",min:0,max:100,step:1,initial:50,f:x=>0.01*x,explain:x=>"이 가중치를 0으로 두면 이 주문의 합계에서 "+n(x*0.01)+"만큼 빠진다."},
  "skip-count": {title:"주문마다 일하는 expert 수",input:"8명 중 선택한 expert",unit:"명",output:"실행하는 expert 가중치 (백만 개)",min:1,max:8,step:1,initial:2,f:x=>x,explain:x=>"한 명당 100만 개라 "+x+"백만 개를 사용한다. 여덟 전문가를 담아 둘 전체 저장량은 800만 개다."},
};

export const kitchenCurveNames = Object.keys(curves);
export function KitchenCurve({ name }: {name: string}) {
  const spec = curves[name];
  return spec ? <Plot key={name} spec={spec}/> : null;
}

function Plot({spec}: {spec: Curve}) {
  const id = useId();
  const [value,setValue] = useState(spec.initial);
  const length = Math.round((spec.max-spec.min)/spec.step);
  const samples = Array.from({length:length+1},(_,i) => spec.f(spec.min+i*spec.step));
  const low = Math.min(0,...samples), high = Math.max(...samples);
  // Rounded so server and client print identical SVG coordinates (float noise caused a hydration mismatch).
  const py = (y:number)=>Math.round((93-83*(y-low)/(high-low || 1))*100)/100;
  const px = (x:number)=>Math.round((7+286*(x-spec.min)/(spec.max-spec.min))*100)/100;
  const line = samples.map((y,i)=>px(spec.min+i*spec.step)+","+py(y)).join(" ");
  return <figure className="meal-panel meal-curve">
    <figcaption>{spec.title}</figcaption>
    <div className="meal-curve-value">{spec.output} <b>{n(spec.f(value))}</b></div>
    <svg viewBox="0 0 300 102" role="img" aria-label={spec.output+" 변화. 현재 "+n(spec.f(value))}>
      <path d="M7 8V93H293" className="meal-axis"/>
      <polyline points={line} className="meal-line"/>
      <line x1={px(value)} x2={px(value)} y1={py(spec.f(value))} y2="93" className="meal-guide"/>
      <circle cx={px(value)} cy={py(spec.f(value))} r="3.6" className="meal-dot"/>
    </svg>
    <label htmlFor={id}>{spec.input} <b>{n(value)}{spec.unit}</b></label>
    <input id={id} type="range" min={spec.min} max={spec.max} step={spec.step} value={value} onChange={e=>setValue(e.currentTarget.valueAsNumber)}/>
    <output htmlFor={id}>{spec.explain(value)}</output>
  </figure>;
}
