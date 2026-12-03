"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/llm.json";
import { ChapterPage } from "./chapter-page";
import { llmCopy as t } from "./llm-copy";
import { llmDoubts } from "./llm-doubts";
import { BlankFig, BpeFig, ChainFig, ShiftFig, WindowFig } from "./llm-figs-a";
import { KnobsFig, LearnFig, LoopFig, ManyFig, ScaleFig, TailFig } from "./llm-figs-b";

const scenes: Record<string, () => ReactNode> = {
  "blank:dist": () => <BlankFig />,
  "next:window": () => <WindowFig />,
  "bpe:merge": () => <BpeFig />,
  "shift:grid": () => <ShiftFig />,
  "shift:chain": () => <ChainFig />,
  "learn:pull": () => <LearnFig />,
  "sample:text": () => <TailFig />,
  "sample:knobs": () => <KnobsFig />,
  "loop:write": () => <LoopFig />,
  "generate:many": () => <ManyFig />,
  "scale:law": () => <ScaleFig />,
};

export function LlmPage() {
  return <ChapterPage slug="llm" lesson={lesson} title={t.title} sub={t.sub} prologue={t.prologue} sections={t.sections} scenes={scenes} doubts={llmDoubts} />;
}
