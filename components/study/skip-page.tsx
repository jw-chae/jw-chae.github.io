"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/skip.json";
import { ChapterPage } from "./chapter-page";
import { skipCopy as t } from "./skip-copy";
import { skipDoubts } from "./skip-doubts";
import { BalanceFig, MaskFig, MixFig, RouterFig, StoreFig } from "./skip-figs-a";
import { CfgFig, DriftFig, ReuseFig, SpreadFig, WalkFig, WhereFig } from "./skip-figs-b";

// CartesianMoE and DSMoE are folded into the doubts of 04; RA-CFGCache closes 05.
const scenes: Record<string, () => ReactNode> = {
  "route:router": () => <RouterFig />,
  "route:mix": () => <MixFig />,
  "count:store": () => <StoreFig />,
  "count:drop": () => <MixFig withK />,
  "balance:drift": () => <BalanceFig />,
  "mask:clock": () => <MaskFig />,
  "cache:drift": () => <DriftFig />,
  "cache:reuse": () => <ReuseFig />,
  "cache:where": () => <WhereFig />,
  "cache:cfg": () => <CfgFig />,
  "postcache:spread": () => <SpreadFig />,
  "postcache:walk": () => <WalkFig />,
};

export function SkipPage() {
  return (
    <ChapterPage
      slug="skip"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={skipDoubts}
      related={t.related}
    />
  );
}
