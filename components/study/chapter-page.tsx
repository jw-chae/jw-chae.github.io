"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Formula } from "@/components/anomaly/formula";
import { useInView } from "@/components/anomaly/lib";
import { chapterBySlug, chapterLabels as L, neighbors, type Prologue, type StudySection } from "./chapters";
import { GukbapLab } from "./gukbap-lab";
import type { Doubt, Doubts } from "./doubts";

export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const { ref, inView } = useInView<HTMLDivElement>(0.12);
  return <div ref={ref} className={`ad-reveal ${inView ? "in" : ""} ${className}`}>{children}</div>;
}

function StoryPart({ n, name, paragraphs }: { n: number; name: string; paragraphs: string[] }) {
  return (
    <div className="st-part">
      <h3><span>{n}</span>{name}</h3>
      {paragraphs.map((p, i) => <p className="ad-body" key={i}>{p}</p>)}
    </div>
  );
}

function Section({ s, index, doubts, children }: { s: StudySection; index: number; doubts: Doubt[]; children: ReactNode }) {
  const foldWalk = Boolean(s.gist && (s.walk?.length || s.lead?.length));
  return (
    <section className={`ad-stage st-section ${index % 2 === 1 ? "flip" : ""}`} id={s.id} aria-labelledby={`${s.id}-title`}>
      <Reveal className="ad-stage-copy">
        <p className="ad-num"><span>{s.num}</span> {s.kicker}</p>
        <h2 id={`${s.id}-title`}>{s.question}</h2>
        <p className="st-takeaway"><span>{L.takeaway}</span>{s.takeaway}</p>
        {s.gist ? (
          <div className="st-gist">
            <span>{L.gist}</span>
            {s.gist.map((p, i) => <p key={i}>{p}</p>)}
          </div>
        ) : null}
        {!foldWalk ? s.lead?.map((p, i) => <p className="ad-body" key={i}>{p}</p>) : null}
        {!foldWalk ? s.walk?.map((st, i) => (
          <div className="st-part st-step" key={st.q}>
            <h3><span>{i + 1}</span>{st.q}</h3>
            {st.a.map((p, j) => <p className="ad-body" key={j}>{p}</p>)}
          </div>
        )) : null}
        {s.story ? <StoryPart n={1} name={L.origin} paragraphs={s.story.origin} /> : null}
        {s.story ? <StoryPart n={2} name={L.need} paragraphs={s.story.need} /> : null}
        {s.analogy ? <p className="st-analogy"><span>{L.analogy}</span>{s.analogy}</p> : null}
        {s.story ? <StoryPart n={3} name={L.how} paragraphs={s.story.how} /> : null}
        {s.see ? <p className="ad-note"><b>{L.see}.</b> {s.see}</p> : null}
        {s.formula ? <Formula tex={s.formula} /> : null}
        {s.symbols ? (
          <details className="st-fold st-fold-sub">
            <summary>{L.symbolsFold}</summary>
            <div className="st-fold-body">
              <ul className="st-symbols">{s.symbols.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          </details>
        ) : null}
        {foldWalk ? (
          <details className="st-fold">
            <summary>
              {L.walkFold}
              {s.walk?.length ? <em>{s.walk.length}단계</em> : null}
            </summary>
            <div className="st-fold-body">
              {s.lead?.map((p, i) => <p className="ad-body" key={i}>{p}</p>)}
              {s.walk?.map((st, i) => (
                <div className="st-part st-step" key={st.q}>
                  <h3><span>{i + 1}</span>{st.q}</h3>
                  {st.a.map((p, j) => <p className="ad-body" key={j}>{p}</p>)}
                </div>
              ))}
            </div>
          </details>
        ) : null}
        {s.fine?.length ? (
          <details className="st-fold st-fold-sub">
            <summary>{L.fine}</summary>
            <div className="st-fold-body">
              <ul className="st-symbols">{s.fine.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          </details>
        ) : null}
        {doubts.length > 0 ? (
          <details className="st-fold st-fold-doubts">
            <summary>
              {L.doubts}
              <em>{doubts.length}</em>
            </summary>
            <div className="st-fold-body">
              {doubts.map((d) => (
                <div className="st-doubt" key={d.q}>
                  <p className="st-doubt-q"><span>Q</span>{d.q}</p>
                  {d.a.map((p, i) => <p className="st-doubt-a" key={i}>{p}</p>)}
                </div>
              ))}
            </div>
          </details>
        ) : null}
        <p className="st-bridge"><span>{L.bridge}</span>{s.bridge}</p>
      </Reveal>
      <Reveal className="ad-stage-visual st-sticky">{children}</Reveal>
    </section>
  );
}

function Fold({ title, cls = "st-fold st-fold-sub", count, children }: { title: string; cls?: string; count?: number; children: ReactNode }) {
  return (
    <details className={cls}>
      <summary>{title}{count ? <em>{count}</em> : null}</summary>
      <div className="st-fold-body">{children}</div>
    </details>
  );
}

type ResearchSection = Pick<StudySection, "id" | "num" | "kicker"> & { researchHref: string };
type Example = { question: string; paragraphs: string[] };
type Lesson = { intro: string; sections: Record<string, Example>; review: Example };

function ExampleText({ example }: { example: Example }) {
  return example.paragraphs.map((p, i) => <p className="ad-body" key={i}>{p}</p>);
}

/** Keep the original walkthrough and its full-width figures next to the corresponding example. */
function Walkthrough({ s, doubts, figure }: { s: StudySection; doubts: Doubt[]; figure: (key: string) => ReactNode }) {
  return (
    <details className="st-walkthrough">
      <summary className="st-essay-col"><span>그림과 수식</span>{s.question}</summary>
      <div className="st-essay-col">
        <p className="st-takeaway"><span>{L.takeaway}</span>{s.takeaway}</p>
      </div>
      {s.essay?.map((b, i) => (
        <div key={i}>
          {b.p ? <div className="st-essay-col st-essay-text">{b.p.map((p, j) => <p className="ad-body" key={j}>{p}</p>)}</div> : null}
          {b.fig ? <div className="st-essay-fig">{figure(b.fig)}</div> : null}
        </div>
      ))}
      <div className="st-essay-col">
        {s.formula ? <Formula tex={s.formula} /> : null}
        {s.symbols ? <Fold title={L.symbolsFold}><ul className="st-symbols">{s.symbols.map((t) => <li key={t}>{t}</li>)}</ul></Fold> : null}
        {s.fine?.length ? <Fold title={L.fine}><ul className="st-symbols">{s.fine.map((t) => <li key={t}>{t}</li>)}</ul></Fold> : null}
        {doubts.length > 0 ? (
          <Fold title={L.doubts} cls="st-fold st-fold-doubts" count={doubts.length}>
            {doubts.map((d) => (
              <div className="st-doubt" key={d.q}>
                <p className="st-doubt-q"><span>Q</span>{d.q}</p>
                {d.a.map((p, i) => <p className="st-doubt-a" key={i}>{p}</p>)}
              </div>
            ))}
          </Fold>
        ) : null}
        <p className="st-bridge"><span>{L.bridge}</span>{s.bridge}</p>
      </div>
    </details>
  );
}

export type Related = { title: string; text: string; link: string; linkText: string };

/** Shared chapter layout: hero, the story so far, a question list, story sections with figures, prev/next. */
export function ChapterPage({ slug, lesson, title, sub, prologue, sections, scenes, doubts, heroExtra, related }: {
  slug: string;
  lesson: Lesson;
  title: string;
  sub: string;
  prologue: Prologue;
  sections: (StudySection | ResearchSection)[];
  scenes: Record<string, () => ReactNode>;
  doubts: Doubts;
  heroExtra?: ReactNode;
  related?: Related;
}) {
  const chapter = chapterBySlug(slug);
  const { prev, next } = neighbors(slug);
  return (
    <main id="main" className="ad-page st-page" lang="ko">
      <section className="st-hero" aria-labelledby="st-title">
        <div className="ad-hero-inner">
          <p className="ad-kicker"><Link href="/study/">국밥 한 그릇으로 배우는 AI</Link> · {chapter.num} · {chapter.era}</p>
          <h1 id="st-title">{title}</h1>
        </div>
      </section>

      <section className="st-prologue" aria-labelledby="st-prologue-title">
        <div className="st-prologue-text">
          <h2 id="st-prologue-title">{chapter.desc}</h2>
          <p className="ad-body">{lesson.intro}</p>
          <Fold title={prologue.title}>
            <p className="ad-body">{sub}</p>
            {heroExtra}
            {prologue.paragraphs.map((p, i) => <p className="ad-body" key={i}>{p}</p>)}
            {prologue.timeline.length > 0 ? (
              <ol className="st-timeline">
                {prologue.timeline.map((t) => (
                  <li key={t.year + t.text}><b>{t.year}</b><span>{t.text}</span></li>
                ))}
              </ol>
            ) : null}
          </Fold>
        </div>
        <div className="st-prologue-side">
          <nav className="st-toc" aria-label={L.toc}>
            <p>{L.toc}</p>
            <ol>
              {sections.map((s) => (
                <li key={s.id}><a href={`#${s.id}`}><span>{s.num}</span>{lesson.sections[s.id].question}</a></li>
              ))}
              <li><a href="#review"><span>Q</span>내 말로 설명해 보기</a></li>
            </ol>
          </nav>
        </div>
      </section>

      <div className="ad-stages">
        {sections.map((s, i) => (
          "researchHref" in s || s.essay ? (
            <section className="st-essay" key={s.id} id={s.id} aria-labelledby={`${s.id}-title`}>
              <div className="st-essay-col st-essay-text">
                <p className="ad-num"><span>{s.num}</span> {s.kicker}</p>
                <h2 id={`${s.id}-title`}>{lesson.sections[s.id].question}</h2>
                <ExampleText example={lesson.sections[s.id]} />
                <GukbapLab name={`${chapter.num}-${s.id}`} />
              </div>
              {"researchHref" in s ? (
                <p className="st-essay-col ad-body">
                  <Link href={s.researchHref}>연구 페이지에서 그림 보기 · {s.kicker} →</Link>
                </p>
              ) : (
                <Walkthrough s={s} doubts={doubts[s.id] ?? []} figure={(k) => scenes[k]?.()} />
              )}
            </section>
          ) : (
            <Section s={s} index={i} doubts={doubts[s.id] ?? []} key={s.id}>{scenes[s.id]?.()}</Section>
          )
        ))}
        <section id="review" className="st-essay" aria-labelledby="review-title">
          <div className="st-essay-col st-essay-text">
            <p className="ad-num">내 말로 설명해 보기</p>
            <h2 id="review-title">{lesson.review.question}</h2>
            <Fold title="내 답과 비교하기"><ExampleText example={lesson.review} /></Fold>
          </div>
        </section>
      </div>

      {related ? (
        <section className="ad-lineage-section" aria-labelledby="st-related">
          <Reveal>
            <h2 id="st-related">{related.title}</h2>
            <p className="ad-body ad-lead">{related.text}</p>
            <p className="ad-body"><Link href={related.link}>{related.linkText}</Link></p>
          </Reveal>
        </section>
      ) : null}

      <nav className="st-pager" aria-label="chapters">
        {prev ? (
          <Link className="st-pager-prev" href={prev.href}><span>← {L.prev} · {prev.num}</span>{prev.title}</Link>
        ) : <Link className="st-pager-prev" href="/study/"><span>←</span>{L.index}</Link>}
        {next ? (
          <Link className="st-pager-next" href={next.href}><span>{L.next} · {next.num} →</span>{next.title}</Link>
        ) : <Link className="st-pager-next" href="/study/"><span>→</span>{L.index}</Link>}
      </nav>
    </main>
  );
}
