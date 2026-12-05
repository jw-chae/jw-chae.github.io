import Link from "next/link";
import type { ReactNode } from "react";
import { Formula } from "@/components/anomaly/formula";
import { chapterBySlug, chapterLabels as L, neighbors } from "./chapters";
import { GukbapLab } from "./gukbap-lab";
import { KitchenCurve } from "./kitchen-curves";
import { MealCases, type WorkedComparison } from "./meal-cases";
import { MealPhoto, type MealView } from "./meal-photo";
import { OrderCache } from "./order-cache";

export type Related = { title: string; text: string; link: string; linkText: string };
type Example = {question: string; paragraphs: string[]};
type Section = Example & {
  topic: string; comparison: WorkedComparison; formula?: string; photo?: string; cache?: boolean;
  figures?: string[]; researchHref?: string; notes?: string[]; after?: string[];
  /** Narration and figures in reading order: each step is paragraphs, a figure, or both (paragraphs first).
   *  When present, the formula follows the walk instead of preceding the figures. */
  walk?: {p?: string[]; fig?: string}[];
  questions?: {q: string; a: string[]}[];
};
type Lesson = {
  intro: string; lead: string; authorIntro?: string; timeline?: {year:string;text:string}[];
  sections: Record<string,Section>; review: Example; related?: Related;
};

export function ChapterPage({slug,lesson,scenes={}}: {
  slug:string; lesson:Lesson; scenes?: Record<string,ReactNode>;
}) {
  const chapter=chapterBySlug(slug);
  const {prev,next}=neighbors(slug);
  const sections=Object.entries(lesson.sections);
  return <main id="main" className="ad-page st-page" lang="ko">
    <header className="st-hero"><div className="ad-hero-inner">
      <p className="ad-kicker"><Link href="/study/">국밥 한 그릇으로 배우는 AI</Link> · {chapter.num} · {chapter.era}</p>
      <h1 id="st-title">{chapter.title}</h1>
    </div></header>
    <section className="st-prologue" aria-labelledby="st-prologue-title">
      <div className="st-prologue-text">
        <h2 id="st-prologue-title">{chapter.desc}</h2>
        <p className="ad-body">{lesson.intro}</p><p className="ad-body">{lesson.lead}</p>
        {lesson.authorIntro && <p className="ad-body">{lesson.authorIntro}</p>}
        {!!lesson.timeline?.length && <details className="st-fold st-fold-sub"><summary>이 아이디어가 나온 순서</summary><ol className="st-timeline">{lesson.timeline.map(t=><li key={t.year+t.text}><b>{t.year}</b><span>{t.text}</span></li>)}</ol></details>}
      </div>
      <nav className="st-toc" aria-label={L.toc}><p>{L.toc}</p><ol>
        {sections.map(([id,s],i)=><li key={id}><a href={"#"+id}><span>{String(i+1).padStart(2,"0")}</span>{s.question}</a></li>)}
        <li><a href="#review"><span>Q</span>내 말로 설명해 보기</a></li>
      </ol></nav>
    </section>
    <div className="ad-stages">{sections.map(([id,s],i)=><section className="st-essay" key={id} id={id} aria-labelledby={id+"-title"}>
      <div className="st-essay-col st-essay-text">
        <p className="ad-num"><span>{String(i+1).padStart(2,"0")}</span> {s.topic}</p>
        <h2 id={id+"-title"}>{s.question}</h2>
        <p className="ad-body">{s.paragraphs[0]}</p>
        {s.photo && <MealPhoto mode={s.photo as MealView}/>}
        {s.cache && <><p className="ad-body">{s.paragraphs[1]}</p><OrderCache/></>}
        <MealCases example={s.comparison}/>
        <p className="ad-body">{s.comparison.explanation}</p>
        {s.paragraphs.slice(s.cache ? 2 : 1).map(p=><p key={p} className="ad-body">{p}</p>)}
        <GukbapLab name={chapter.num+"-"+id}/>
        <KitchenCurve name={slug+"-"+id}/>
        {s.formula && !s.walk && <Formula tex={s.formula}/>}
      </div>
      {s.figures?.map(key=><div className="st-essay-fig" key={key}>{scenes[key]}</div>)}
      {s.walk?.map((step,j)=><div key={j}>
        {step.p && <div className="st-essay-col st-essay-text">{step.p.map(p=><p className="ad-body" key={p}>{p}</p>)}</div>}
        {step.fig && <div className="st-essay-fig">{scenes[step.fig]}</div>}
      </div>)}
      <div className="st-essay-col st-essay-text">
        {s.formula && s.walk && <Formula tex={s.formula}/>}
        {s.after?.map(p=><p className="ad-body" key={p}>{p}</p>)}
        {s.notes?.map(p=><p className="ad-body" key={p}>{p}</p>)}
        {s.questions?.map(d=><details className="st-fold st-fold-sub" key={d.q}><summary>{d.q}</summary><div className="st-fold-body">{d.a.map(p=><p className="ad-body" key={p}>{p}</p>)}</div></details>)}
        {s.researchHref && <p className="ad-body"><Link href={s.researchHref}>연구 페이지에서 {s.topic} 살펴보기 →</Link></p>}
      </div>
    </section>)}
      <section className="st-essay" id="review" aria-labelledby="review-title"><div className="st-essay-col st-essay-text">
        <p className="ad-num">내 말로 설명해 보기</p><h2 id="review-title">{lesson.review.question}</h2>
        <details className="st-fold"><summary>내 답과 비교하기</summary><div className="st-fold-body">{lesson.review.paragraphs.map(p=><p className="ad-body" key={p}>{p}</p>)}</div></details>
      </div></section>
    </div>
    {lesson.related && <section className="ad-lineage-section"><h2>{lesson.related.title}</h2><p className="ad-body ad-lead">{lesson.related.text}</p><p className="ad-body"><Link href={lesson.related.link}>{lesson.related.linkText}</Link></p></section>}
    <nav className="st-pager" aria-label="챕터 이동">
      {prev?<Link className="st-pager-prev" href={prev.href}><span>← {L.prev} · {prev.num}</span>{prev.title}</Link>:<Link className="st-pager-prev" href="/study/"><span>←</span>{L.index}</Link>}
      {next?<Link className="st-pager-next" href={next.href}><span>{L.next} · {next.num} →</span>{next.title}</Link>:<Link className="st-pager-next" href="/study/"><span>→</span>{L.index}</Link>}
    </nav>
  </main>;
}
