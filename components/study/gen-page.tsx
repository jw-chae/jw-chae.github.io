"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/generative.json";
import { ChapterPage } from "./chapter-page";
import { genCopy as t } from "./gen-copy";
import { genDoubts } from "./gen-doubts";
import { BudgetFig, CodeFig, CostFig, PatchFig, PoolFig, TokensFig } from "./gen-figs-a";
import { BindFig, PairsFig, ScheduleFig, SteerFig, StepsFig } from "./gen-figs-b";
import { BookFig, ClipPoolFig, ClipWalkFig, CubeFig, QuantFig, TailFig, WriteFig } from "./gen-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "latent:pool": () => <PoolFig />,
  "latent:patch": () => <PatchFig />,
  "latent:code": () => <CodeFig />,
  "latent:budget": () => <BudgetFig />,
  "dit:tokens": () => <TokensFig />,
  "dit:cost": () => <CostFig />,
  "flow:steps": () => <StepsFig />,
  "flow:schedule": () => <ScheduleFig />,
  "flow:pairs": () => <PairsFig />,
  "text:steer": () => <SteerFig />,
  "text:bind": () => <BindFig />,
  "native:quantize": () => <QuantFig />,
  "native:book": () => <BookFig />,
  "native:write": () => <WriteFig />,
  "video:tail": () => <TailFig />,
  "video:cube": () => <CubeFig />,
  "clip:walk": () => <ClipWalkFig />,
  "clip:pool": () => <ClipPoolFig />,
};

export function GenPage() {
  return (
    <ChapterPage
      slug="generative"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={genDoubts}
      related={t.related}
    />
  );
}
