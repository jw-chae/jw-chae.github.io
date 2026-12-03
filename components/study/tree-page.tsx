import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/trees.json";
import { ConcaveFig, ForestFig } from "./tree-figs-a";
import { GainFig, ShrinkFig } from "./tree-figs-b";
import { HistFig } from "./tree-figs-c";

const scenes = {
  "split:concave": <ConcaveFig />,
  "forest:avg": <ForestFig />,
  "gbm:shrink": <ShrinkFig />,
  "xgb:gain": <GainFig />,
  "lgbm:hist": <HistFig />,
};

export function TreePage() {
  return <ChapterPage slug="trees" lesson={lesson} scenes={scenes} />;
}
