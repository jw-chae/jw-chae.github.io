"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/probability.json";
import { ChapterPage } from "./chapter-page";
import { probCopy as t } from "./prob-copy";
import { probDoubts } from "./prob-doubts";
import { DarkFig, DrawFig, EvidenceFig, LogitFig, PileFig, ScopeFig, TempFig } from "./prob-figs-a";
import { BalanceFig, BayesCatFig, FactoryFig, SampleFig } from "./prob-figs-b";
import { BellFig, LikFig, ReshapeFig, ShiftFig, SquaresFig, SurpriseFig } from "./prob-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "dist:draw": () => <DrawFig />,
  "dist:scope": () => <ScopeFig />,
  "softmax:drag": () => <LogitFig />,
  "softmax:evidence": () => <EvidenceFig />,
  "softmax:temp": () => <TempFig />,
  "cond:dark": () => <DarkFig />,
  "cond:three": () => <PileFig />,
  "bayes:square": () => <BayesCatFig />,
  "bayes:factory": () => <FactoryFig />,
  "expect:balance": () => <BalanceFig />,
  "expect:sample": () => <SampleFig />,
  "gauss:bell": () => <BellFig />,
  "gauss:z": () => <ShiftFig />,
  "mle:slide": () => <LikFig />,
  "mle:squares": () => <SquaresFig />,
  "entropy:surprise": () => <SurpriseFig />,
  "entropy:reshape": () => <ReshapeFig />,
};

export function ProbPage() {
  return (
    <ChapterPage
      slug="probability"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={probDoubts}
      related={t.related}
    />
  );
}
