"use client";

import { useId, useState } from "react";

const inputs = [
  { word: "국밥", x: [1, 0] },
  { word: "둘", x: [1, 2] },
  { word: "주세요", x: [-1, 0] },
];
const fmt = (n: number) => Number(n.toFixed(3)).toString();

export function OrderCache() {
  const [decode, setDecode] = useState(false);
  const [cache, setCache] = useState(true);
  const title = useId();
  const words = inputs.slice(0, decode ? 3 : 2);
  const current = words[words.length - 1];
  const query = current.x[0];
  const rows = words.map(({word,x}) => ({word, x, key:x[1], value:x[0]+x[1], score:query*x[1]}));
  const peak = Math.max(...rows.map(r=>r.score));
  const weights = rows.map(r=>Math.exp(r.score-peak));
  const sum = weights.reduce((a,b)=>a+b,0);
  const output = rows.reduce((total,r,i)=>total+r.value*weights[i]/sum,0);
  const reused = decode && cache ? words.length - 1 : 0;
  return <figure className="meal-panel order-cache" aria-labelledby={title}>
    <figcaption id={title}>주방 전표 한 줄이 늘어날 때</figcaption>
    <div className="meal-options"><button type="button" aria-pressed={!decode} onClick={()=>setDecode(false)}>국밥 / 둘</button>
      <button type="button" aria-pressed={decode} onClick={()=>setDecode(true)}>‘주세요’ 붙이기</button>
      <label className="meal-switch"><input type="checkbox" checked={cache} onChange={e=>setCache(e.target.checked)}/> KV cache 켜기</label></div>
    <p className="meal-caption">한 head에서 x = (a, b), Q = a, K = b, V = a + b로 정했다. 숫자 하나짜리 head라 √d = 1이다.</p>
    <div className="meal-tickets">{rows.map((r,i)=><div key={r.word} className={"meal-ticket "+(i<reused?"kept":"fresh")}>
      <span>{i<reused?"저장값 읽기":decode && i<words.length-1?"다시 계산":"새로 계산"}</span>
      <strong>{r.word}</strong><small>x = ({r.x.join(", ")})</small>
      <b>K = {r.key}　V = {r.value}</b>
    </div>)}</div>
    <p className="meal-caption">현재 ‘{current.word}’의 Q = {query}. 이 Q를 모든 K에 차례로 곱해 보자.</p>
    <table className="meal-table"><thead><tr><th>참고할 줄</th><th>Q × K</th><th>softmax</th><th>비중 × V</th></tr></thead>
    <tbody>{rows.map((r,i)=><tr key={r.word}><th>{r.word}</th><td>{query} × {r.key} = {r.score}</td><td>{fmt(weights[i]/sum)}</td><td>{fmt(weights[i]/sum*r.value)}</td></tr>)}</tbody></table>
    <output aria-live="polite"><b>이 head의 출력 {fmt(output)}</b> · 이번에 K,V를 만든 자리 {words.length-reused}개 · 저장값을 읽은 자리 {reused}개</output>
    <p className="meal-caption">{decode ? "cache를 껐다 켜 보자. ‘둘’의 K와 V를 다시 만드는 횟수는 달라지지만, 현재 Q가 읽은 결과는 같다." : "‘둘’의 K는 2다. ‘주세요’를 붙였을 때도 K가 2일지, Q × K도 그대로일지 먼저 예상해 보자."}</p>
  </figure>;
}
