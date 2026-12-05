import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/resnet50.json";
import { DepthFig, MosaicFig, OneLineFig, PathsFig, TrainFig } from "./resnet50-figs-a";
import { BottleneckFig, ConvFig, FlowFig, ProjectFig } from "./resnet50-figs-b";
import { BatchNormFig, NormAxesFig, ReluFig, SkipFig, TrunkFig } from "./resnet50-figs-c";

const scenes = {
  "one:line": <OneLineFig />,
  "one:pattern": <MosaicFig />,
  "chain:depth": <DepthFig />,
  "chain:paths": <PathsFig />,
  "train:race": <TrainFig />,
  "basics:conv": <ConvFig />,
  "flow:shapes": <FlowFig />,
  "bottleneck:cost": <BottleneckFig />,
  "onebyone:proj": <ProjectFig />,
  "trunk:two": <TrunkFig />,
  "skip:blocks": <SkipFig />,
  "bn:dist": <BatchNormFig />,
  "bn:axes": <NormAxesFig />,
  "block:relu": <ReluFig />,
};

export function ResNet50Page() {
  return <ChapterPage slug="resnet50" lesson={lesson} scenes={scenes} />;
}
