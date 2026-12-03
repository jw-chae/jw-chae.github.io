"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/yolo.json";
import { ChapterPage } from "./chapter-page";
import { yoloCopy as t } from "./yolo-copy";
import { yoloDoubts } from "./yolo-doubts";
import { CellPickFig, IouFig, NmsRunFig, NmsThrFig, ThresholdFig } from "./yolo-figs-a";
import { ConsistFig, DownFig, HeadFig, MetricFig, RoadFig, RuleFig, SchemeFig } from "./yolo-figs-b";

const scenes: Record<string, () => ReactNode> = {
  "cell:pick": () => <CellPickFig />,
  "cell:thr": () => <ThresholdFig />,
  "nms:iou": () => <IouFig />,
  "nms:run": () => <NmsRunFig />,
  "nms:thr": () => <NmsThrFig />,
  "assign:metric": () => <MetricFig />,
  "assign:rule": () => <RuleFig />,
  "dual:scheme": () => <SchemeFig />,
  "dual:consist": () => <ConsistFig />,
  "design:road": () => <RoadFig />,
  "design:head": () => <HeadFig />,
  "design:down": () => <DownFig />,
};

export function YoloPage() {
  return (
    <ChapterPage
      slug="yolo"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={yoloDoubts}
    />
  );
}
