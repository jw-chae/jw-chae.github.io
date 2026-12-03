"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/loss.json";
import { ChapterPage } from "./chapter-page";
import { lossCopy as t } from "./loss-copy";
import { lossDoubts } from "./loss-doubts";
import { CombineFig, EtaFig, PullFig, PushFig, SlopeFig, SoftmaxFig, TowerFig, WhyFig } from "./loss-figs-a";
import { FocalCurveFig, GapFig, GiouFig, HeatFig, MixFig, TripletFig } from "./loss-figs-b";

const scenes: Record<string, () => ReactNode> = {
  "step:combine": () => <CombineFig />,
  "step:slope": () => <SlopeFig />,
  "step:eta": () => <EtaFig />,
  "name:softmax": () => <SoftmaxFig />,
  "name:tower": () => <TowerFig />,
  "push:curves": () => <PushFig />,
  "push:why": () => <WhyFig />,
  "robust:pull": () => <PullFig />,
  "focal:heat": () => <HeatFig />,
  "focal:curve": () => <FocalCurveFig />,
  "smooth:gap": () => <GapFig />,
  "pair:plane": () => <TripletFig />,
  "sum:giou": () => <GiouFig />,
  "sum:mix": () => <MixFig />,
};

export function LossPage() {
  return (
    <ChapterPage
      slug="loss"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={lossDoubts}
      related={t.related}
    />
  );
}
