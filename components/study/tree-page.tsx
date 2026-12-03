"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/trees.json";
import { ChapterPage } from "./chapter-page";
import { treeCopy as t } from "./tree-copy";
import { treeDoubts } from "./tree-doubts";
import { ConcaveFig, DepthFig, ForestFig, PruneFig, ShakeFig, SplitFig } from "./tree-figs-a";
import { AdaFig, GainFig, GradFig, LeafFig, ResidualFig, ShrinkFig } from "./tree-figs-b";
import { GossFig, HistFig, JumpFig, LeafWiseFig, NoiseFig, RotateFig } from "./tree-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "split:drag": () => <SplitFig />,
  "split:concave": () => <ConcaveFig />,
  "grow:depth": () => <DepthFig />,
  "grow:prune": () => <PruneFig />,
  "forest:shake": () => <ShakeFig />,
  "forest:avg": () => <ForestFig />,
  "ada:rounds": () => <AdaFig />,
  "gbm:residual": () => <ResidualFig />,
  "gbm:grad": () => <GradFig />,
  "gbm:shrink": () => <ShrinkFig />,
  "xgb:leaf": () => <LeafFig />,
  "xgb:gain": () => <GainFig />,
  "lgbm:hist": () => <HistFig />,
  "lgbm:goss": () => <GossFig />,
  "lgbm:leafwise": () => <LeafWiseFig />,
  "tabular:jump": () => <JumpFig />,
  "tabular:noise": () => <NoiseFig />,
  "tabular:rotate": () => <RotateFig />,
};

export function TreePage() {
  return (
    <ChapterPage
      slug="trees"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={treeDoubts}
      related={t.related}
    />
  );
}
