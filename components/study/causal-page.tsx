"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/causal.json";
import { ChapterPage } from "./chapter-page";
import { causalCopy as t } from "./causal-copy";
import { causalDoubts } from "./causal-doubts";
import { CellsFig, CoinFig, DriftFig, MixFig, SplitFig, StoryFig, ThreeFig } from "./causal-figs-a";
import { AdjustFig, BerksonFig, EnvFig, OverlapFig, ShortcutFig, SurgeryFig, WeightsFig } from "./causal-figs-b";

const scenes: Record<string, () => ReactNode> = {
  "simpson:split": () => <SplitFig />,
  "simpson:mix": () => <MixFig />,
  "potential:cells": () => <CellsFig />,
  "potential:drift": () => <DriftFig />,
  "random:coin": () => <CoinFig />,
  "graph:three": () => <ThreeFig />,
  "graph:story": () => <StoryFig />,
  "collider:berkson": () => <BerksonFig />,
  "do:surgery": () => <SurgeryFig />,
  "do:adjust": () => <AdjustFig />,
  "ipw:weights": () => <WeightsFig />,
  "ipw:overlap": () => <OverlapFig />,
  "shortcut:cells": () => <ShortcutFig />,
  "shortcut:envs": () => <EnvFig />,
};

export function CausalPage() {
  return (
    <ChapterPage
      slug="causal"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={causalDoubts}
    />
  );
}
