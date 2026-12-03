import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/reparam.json";
import { BatchFig, BlockFig, CostFig, FoldFig, MergeFig } from "./rep-figs-a";
import { AblationFig, FarFig, PathFig, ScaleFig, SmallFig, SpeedFig, StackFig } from "./rep-figs-b";

const scenes = {
  "branches:block": <BlockFig />,
  "branches:cost": <CostFig />,
  "merge:edit": <MergeFig />,
  "bn:fold": <FoldFig />,
  "bn:batch": <BatchFig />,
  "repvgg:stack": <StackFig />,
  "repvgg:speed": <SpeedFig />,
  "why:path": <PathFig />,
  "why:ablation": <AblationFig />,
  "repvit:dw": <CostFig depthwise />,
  "repvit:pb": <SmallFig />,
  "lsnet:far": <FarFig />,
  "lsnet:scale": <ScaleFig />,
};

export function RepPage() {
  return <ChapterPage slug="reparam" lesson={lesson} scenes={scenes} />;
}
