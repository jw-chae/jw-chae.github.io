"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/vla.json";
import { ChapterPage } from "./chapter-page";
import { vlaCopy as t } from "./vla-copy";
import { vlaDoubts } from "./vla-doubts";
import { BinsFig, CeFig, LoopFig, LossFig, MseFig, RollFig } from "./vla-figs-a";
import { ChunkCountFig, ChunkPushFig, CostFig, FastDctFig, FastQuantFig, FastRateFig, FlowSampleFig, FlowTrainFig } from "./vla-figs-b";

const scenes: Record<string, () => ReactNode> = {
  "policy:loop": () => <LoopFig />,
  "policy:loss": () => <LossFig />,
  "fork:mse": () => <MseFig />,
  "fork:roll": () => <RollFig />,
  "tokens:bins": () => <BinsFig />,
  "tokens:ce": () => <CeFig />,
  "chunk:count": () => <ChunkCountFig />,
  "chunk:push": () => <ChunkPushFig />,
  "flow:train": () => <FlowTrainFig />,
  "flow:sample": () => <FlowSampleFig />,
  "fast:rate": () => <FastRateFig />,
  "fast:dct": () => <FastDctFig />,
  "fast:quant": () => <FastQuantFig />,
  "choose:cost": () => <CostFig />,
};

export function VlaPage() {
  return (
    <ChapterPage
      slug="vla"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={vlaDoubts}
      related={t.related}
    />
  );
}
