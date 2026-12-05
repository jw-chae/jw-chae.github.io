import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/causal.json";
import { CellsFig, CoinFig, DriftFig, MixFig, SplitFig, StoryFig, ThreeFig } from "./causal-figs-a";
import { AdjustFig, BerksonFig, DoFig, EnvFig, OverlapFig, ShortcutFig, WeightsFig } from "./causal-figs-b";

const scenes = {
  "simpson:split": <SplitFig />,
  "simpson:mix": <MixFig />,
  "potential:cells": <CellsFig />,
  "potential:drift": <DriftFig />,
  "random:coin": <CoinFig />,
  "graph:three": <ThreeFig />,
  "graph:story": <StoryFig />,
  "collider:berkson": <BerksonFig />,
  "do:surgery": <DoFig />,
  "do:adjust": <AdjustFig />,
  "ipw:weights": <WeightsFig />,
  "ipw:overlap": <OverlapFig />,
  "shortcut:cells": <ShortcutFig />,
  "shortcut:envs": <EnvFig />,
};

export function CausalPage() {
  return <ChapterPage slug="causal" lesson={lesson} scenes={scenes} />;
}
