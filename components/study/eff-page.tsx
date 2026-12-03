"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/efficiency.json";
import { ChapterPage } from "./chapter-page";
import { effCopy as t } from "./eff-copy";
import { effDoubts } from "./eff-doubts";
import { AnatomyFig, AreaFig, RaceFig, RoofFig, SepBarsFig, SepRoofFig, SweepFig } from "./eff-figs-a";
import { BranchFig, CurveFig, LanesFig, RepFig, StagesFig, YoloOffsetFig, YoloPairFig } from "./eff-figs-b";

/** Essay figures, keyed "<section>:<name>" as the essay blocks in eff-essay-copy.ts name them. */
const scenes: Record<string, () => ReactNode> = {
  "count:sweep": () => <SweepFig />,
  "count:area": () => <AreaFig />,
  "bytes:race": () => <RaceFig />,
  "bytes:roof": () => <RoofFig />,
  "separable:anatomy": () => <AnatomyFig />,
  "separable:bars": () => <SepBarsFig />,
  "separable:roof": () => <SepRoofFig />,
  "twin:stages": () => <StagesFig />,
  "batch:lanes": () => <LanesFig />,
  "batch:curve": () => <CurveFig />,
  "repvit:scatter": () => <RepFig />,
  "yolov10:pair": () => <YoloPairFig />,
  "yolov10:offset": () => <YoloOffsetFig />,
  "branch:steps": () => <BranchFig />,
};

export function EfficiencyPage() {
  return (
    <ChapterPage
      slug="efficiency"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={effDoubts}
      related={t.related}
    />
  );
}
