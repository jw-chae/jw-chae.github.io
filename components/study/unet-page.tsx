"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/unet.json";
import { ChapterPage } from "./chapter-page";
import { unetCopy as t } from "./unet-copy";
import { unetDoubts } from "./unet-doubts";
import { CutFig, LineFig, MergeFig, PlaneFig, SkipToggleFig, TrainFig, WhereFig } from "./unet-figs-a";
import { FieldFig, FuseFig, MaskFig, PatchFig, StampFig, TileFig, UWalkFig, WarpFig } from "./unet-figs-b";

const scenes: Record<string, () => ReactNode> = {
  "one:cut": () => <CutFig />,
  "one:plane": () => <PlaneFig />,
  "trace:merge": () => <MergeFig />,
  "trace:where": () => <WhereFig />,
  "fuse:skip": () => <SkipToggleFig />,
  "fuse:line": () => <LineFig />,
  "learn:train": () => <TrainFig />,
  "window:patch": () => <PatchFig />,
  "down:field": () => <FieldFig />,
  "down:mask": () => <MaskFig />,
  "up:stamp": () => <StampFig />,
  "skip:fuse": () => <FuseFig />,
  "ushape:walk": () => <UWalkFig />,
  "ushape:tile": () => <TileFig />,
  "augment:warp": () => <WarpFig />,
};

export function UnetPage() {
  return <ChapterPage slug="unet" lesson={lesson} title={t.title} sub={t.sub} prologue={t.prologue} sections={t.sections} scenes={scenes} doubts={unetDoubts} />;
}
