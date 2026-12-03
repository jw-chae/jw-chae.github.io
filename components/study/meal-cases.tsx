"use client";

import { useId, useState } from "react";

export type WorkedComparison = { cases: {label: string; calculation: string}[]; explanation: string };

export function MealCases({ example }: {example: WorkedComparison}) {
  const [active,setActive] = useState(0);
  const id = useId();
  return <div className="meal-cases">
    <div className="meal-options" role="group" aria-label="비교할 조건">
      {example.cases.map((item,i)=><button type="button" key={item.label} aria-pressed={active===i} aria-controls={id} onClick={()=>setActive(i)}>{item.label}</button>)}
    </div>
    <output id={id} aria-live="polite" className="meal-equation">{example.cases[active].calculation}</output>
    <noscript><p>{example.cases[1].label} · {example.cases[1].calculation}</p></noscript>
  </div>;
}
