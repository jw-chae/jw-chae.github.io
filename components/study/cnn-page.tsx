"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/cnn.json";
import { ChapterPage } from "./chapter-page";
import { cnnCopy as t } from "./cnn-copy";
import { cnnDoubts } from "./cnn-doubts";
import { CellMathFig, KernelEditFig, LearnedFig, ScanFig, TrainFig } from "./cnn-figs-a";
import { PokeFig, ShiftFig, StackFig, StrideFig } from "./cnn-figs-b";
import { CornerFig, GapFig, PoolFig } from "./cnn-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "cell:scan": () => <ScanFig />,
  "cell:math": () => <CellMathFig />,
  "kernel:edit": () => <KernelEditFig />,
  "learn:train": () => <TrainFig />,
  "learn:cat": () => <LearnedFig />,
  "why:shift": () => <ShiftFig />,
  "stride:grid": () => <StrideFig />,
  "reach:poke": () => <PokeFig />,
  "rf:stack": () => <StackFig />,
  "pool:shift": () => <PoolFig />,
  "hierarchy:corner": () => <CornerFig />,
  "pipeline:gap": () => <GapFig />,
};

export function CnnPage() {
  return <ChapterPage slug="cnn" lesson={lesson} title={t.title} sub={t.sub} prologue={t.prologue} sections={t.sections} scenes={scenes} doubts={cnnDoubts} />;
}
