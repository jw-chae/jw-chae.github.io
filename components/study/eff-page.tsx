import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/efficiency.json";
import { AnatomyFig, AreaFig, RaceFig, RoofFig, SepBarsFig, SepRoofFig, SweepFig } from "./eff-figs-a";
import { BranchFig, CurveFig, LanesFig, RepFig, StagesFig, YoloOffsetFig, YoloPairFig } from "./eff-figs-b";

const scenes = {
  "count:sweep": <SweepFig />,
  "count:area": <AreaFig />,
  "bytes:race": <RaceFig />,
  "bytes:roof": <RoofFig />,
  "separable:anatomy": <AnatomyFig />,
  "separable:bars": <SepBarsFig />,
  "separable:roof": <SepRoofFig />,
  "twin:stages": <StagesFig />,
  "batch:lanes": <LanesFig />,
  "batch:curve": <CurveFig />,
  "repvit:scatter": <RepFig />,
  "yolov10:pair": <YoloPairFig />,
  "yolov10:offset": <YoloOffsetFig />,
  "branch:steps": <BranchFig />,
};

export function EfficiencyPage() {
  return <ChapterPage slug="efficiency" lesson={lesson} scenes={scenes} />;
}
