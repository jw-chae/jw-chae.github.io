"use client";

import { useId, useState } from "react";

function Grid({values, side, label}: {values: number[]; side: number; label: string}) {
  return <svg viewBox={`0 0 ${side*26} ${side*26}`} role="img" aria-label={label+" "+values.join(", ")}>
    {values.map((v,i)=><g key={i} transform={`translate(${(i%side)*26} ${Math.floor(i/side)*26})`}>
      <rect x="1" y="1" width="24" height="24" rx="2" fill={v>0?"#d2e4c7":"#eeeae2"}/>
      <text x="13" y="16" fontSize="9" textAnchor="middle" fill="#233227">{v}</text>
    </g>)}
  </svg>;
}

export function KitchenMask({mode}:{mode:"up"|"skip"}) {
  const [gain,setGain]=useState(2);
  const [detail,setDetail]=useState(false);
  const id=useId();
  const fine=[0,1,0,0, 0,0,0,0, 0,0,0,0, 0,0,1,0];
  const low=[1,0,0,1], kernel=[1,0,0,1];
  const wide=Array.from({length:16},(_,i)=>low[Math.floor(i/8)*2+Math.floor((i%4)/2)]);
  const expanded=wide.map((x,i)=>mode==="up"?gain*x*kernel[Math.floor(i/4)%2*2+i%2]:Number((x+(detail?fine[i]:0))*(detail ? 0.5 : 1)));
  return <figure className="meal-panel meal-map"><figcaption>{mode==="up"?"작은 대파 지도의 한 칸이 어디에 찍힐까?":"작은 지도에서 사라진 대파의 자리"}</figcaption>
    <div className="meal-map-pair"><div><Grid values={mode==="up"?low.map(x=>x*gain):fine} side={mode==="up"?2:4} label="입력"/><span>{mode==="up"?"입력 2 × 2":"원래 대파 표시"}</span></div>
    <div><Grid values={expanded} side={4} label="출력"/><span>{mode==="up"?"출력 4 × 4":"decoder 출력"}</span></div></div>
    {mode==="up"?<><label htmlFor={id}>입력에서 대파가 있는 칸의 값 · {gain}</label><input id={id} type="range" min="1" max="4" value={gain} onChange={e=>setGain(e.target.valueAsNumber)}/><output>stride 2, kernel [1, 0; 0, 1]. 입력값 {gain}을 곱하면 한 칸에서 [{gain}, 0; 0, {gain}]가 나온다. kernel과 stride가 같아 옆 칸과 겹치지 않는다.</output></>:<>
      <div className="meal-options"><button aria-pressed={!detail} onClick={()=>setDetail(false)}>낮은 해상도만</button><button aria-pressed={detail} onClick={()=>setDetail(true)}>skip도 읽기</button></div>
      <output>{detail?"확대한 값과 skip 값을 두 channel로 붙이고 [0.5, 0.5]를 곱해 더했다. 둘 다 1인 실제 대파 칸은 1, 옆 칸은 0.5다.":"2×2 구역마다 최댓값을 골라 다시 확대한 결과다. 대파가 한 칸뿐이어도 이웃 네 칸에 모두 1이 찍힌다."}</output></>}
  </figure>;
}

export function BowlBoxes({loss=false}:{loss?:boolean}) {
  const id=useId();
  const [shift,setShift]=useState(12);
  const side=loss?64:128, area=side*side, overlap=Math.max(0,side-shift)*side, union=2*area-overlap, iou=overlap/union, enclosing=(side+shift)*side, giou=iou-(enclosing-union)/enclosing;
  return <figure className="meal-panel meal-map"><figcaption>{loss?"두 상자가 만나지 않아도 벌점이 달라질까?":"같은 뚝배기를 가리킨 두 후보"}</figcaption>
    <svg className="meal-box-photo" viewBox="0 0 256 256" role="img" aria-label="상차림에 기준 상자 A와 가로로 옮긴 후보 B를 겹친 그림">
      <image href="/study/gukbap-table.webp" width="256" height="256"/>
      <rect x={16+shift} y="54" width={Math.max(0,side-shift)} height={side} fill="#ffdd57" opacity=".26"/>
      <rect x="16" y="54" width={side} height={side} stroke="white" strokeWidth="2.5" fill="none"/>
      <rect x={16+shift} y="54" width={side} height={side} stroke="#ffcf36" strokeWidth="2.5" strokeDasharray="5 2" fill="none"/>
    </svg>
    <label htmlFor={id}>후보 B를 오른쪽으로 {shift}px</label><input id={id} type="range" min="0" max="112" step="1" value={shift} onChange={e=>setShift(e.target.valueAsNumber)}/>
    <output>교집합 {overlap.toLocaleString("ko-KR")} ÷ 합집합 {union.toLocaleString("ko-KR")} = IoU {iou.toFixed(3)}. {loss?`둘을 감싸는 상자의 면적은 ${enclosing}이다. GIoU = IoU − (감싸는 면적 − 합집합) / 감싸는 면적 = ${giou.toFixed(3)}, loss는 ${(1-giou).toFixed(3)}이다.`:`점수 A 0.91, B 0.76, 같은 종류, 문턱 0.5일 때 ${iou>.5?"낮은 점수 B를 지운다.":"두 상자를 모두 남긴다."}` }</output>
  </figure>;
}


export function ServiceMix() {
  const [adjust,setAdjust]=useState(false);
  const groups=[{label:"수육 서비스",repeat:adjust ? 0.5 : 0.9,rates:[.8,.1]}, {label:"서비스 없음",repeat:adjust ? 0.5 : 0.1,rates:[.9,.2]}];
  return <figure className="meal-panel meal-map"><figcaption>단골 비율을 같게 두면 누가 더 돌아올까?</figcaption>
    <div className="meal-options"><button aria-pressed={!adjust} onClick={()=>setAdjust(false)}>장부 그대로</button><button aria-pressed={adjust} onClick={()=>setAdjust(true)}>양쪽 모두 단골 50%</button></div>
    {groups.map(({label,repeat,rates})=><div key={label} className="meal-mix"><b>{label}</b>
      <svg viewBox="0 0 200 38" role="img" aria-label={label+" 단골 "+Math.round(100*repeat)+"%, 단골 재방문율 "+rates[0]*100+"%, 신규 재방문율 "+rates[1]*100+"%"}>
        <rect width={200*repeat} height="38" fill="#e4eede"/><rect x={200*repeat} width={200*(1-repeat)} height="38" fill="#fae3c7"/>
        <rect width={200*repeat} y={38*(1-rates[0])} height={38*rates[0]} fill="#45765a"/><rect x={200*repeat} width={200*(1-repeat)} y={38*(1-rates[1])} height={38*rates[1]} fill="#ac622e"/>
      </svg><span>단골 {Math.round(repeat*100)}%, 신규 {Math.round((1-repeat)*100)}% · 총 재방문율 {Math.round(100*(repeat*rates[0]+(1-repeat)*rates[1]))}%</span></div>)}
    <p className="meal-caption">초록은 단골, 주황은 신규다. 가로 폭은 각 집단이 차지하는 비중, 짙게 칠한 높이는 집단 안의 재방문율이다. 짙은 두 부분의 넓이를 더하면 전체 재방문율이 된다.</p>
  </figure>;
}

export function TwoHeads() {
  const [test,setTest]=useState(false);
  return <figure className="meal-panel meal-map"><figcaption>뚝배기 한 개에 배정한 세 후보</figcaption>
    <div className="meal-options"><button aria-pressed={!test} onClick={()=>setTest(false)}>학습</button><button aria-pressed={test} onClick={()=>setTest(true)}>추론</button></div>
    <div className="meal-map-pair">{[true,false].map(m=><div key={String(m)}><Grid side={2} values={m?(test?[0,0,0,0]:[1,1,1,0]):[1,0,0,0]} label={m?"one-to-many":"one-to-one"}/><span>{m?"one-to-many":"one-to-one"} · {m&&test?"사용 안 함":"양성 "+(m?3:1)+"칸"}</span></div>)}</div>
    <p className="meal-caption">{test?"추론에는 one-to-one head만 사용한다. 이 예에서는 한 물체를 맡은 한 칸이 상자를 낸다.":"공유한 feature를 두 head에 보낸다. 이 예에서 one-to-many는 세 칸을 양성으로, one-to-one은 그중 한 칸만 양성으로 학습한다."}</p>
  </figure>;
}

export function DeliveryError() {
  const [last,setLast]=useState(40);
  const id=useId();
  const times=[9,10,10,11,last];
  const mean=times.reduce((a,b)=>a+b,0)/times.length, median=times.slice().sort((a,b)=>a-b)[2];
  let lo=Math.min(...times),hi=Math.max(...times);
  for(let i=0;i<42;i++){const m=(lo+hi)/2;const slope=times.reduce((a,t)=>a+Math.max(-2,Math.min(2,m-t)),0);if(slope<0)lo=m;else hi=m;}
  const huber=(lo+hi)/2;
  return <figure className="meal-panel meal-map"><figcaption>배달 다섯 건으로 다음 배달 시간을 정해 보자</figcaption>
    <label htmlFor={id}>마지막 배달 기록 · {last}분</label><input id={id} type="range" min="10" max="60" value={last} onChange={e=>setLast(e.target.valueAsNumber)}/>
    <div className="meal-mix"><svg viewBox="0 0 240 54" role="img" aria-label={"배달 시간 "+times.join(", ")+"분"}>
      <path d="M5 45H235" fill="none" stroke="#998675"/>
      {times.map((n,i)=><circle key={i} cx={5+n*3.8} cy={6+i*7.5} r="3.4" fill={i===4?"#993e23":"#45765a"}/>)}
      {[10,30,50].map(n=><text key={n} x={5+n*3.8} y="53" fontSize="6" textAnchor="middle">{n}분</text>)}
    </svg></div><output>배달 기록 [{times.join(", ")}]분. 합한 loss가 가장 작은 예측은 제곱 오차에서 평균 {mean.toFixed(1)}분, 절댓값 오차에서 중앙값 {median}분, Huber(δ=2분)에서 {huber.toFixed(1)}분이다.</output>
    <p className="meal-caption">마지막 기록을 40분에서 60분으로 바꾸자. Huber에서 이 한 건이 보내는 기울기의 절댓값은 이미 2에 도달해 더 커지지 않는다.</p>
  </figure>;
}
