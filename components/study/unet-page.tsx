import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/unet.json";
import { CutFig, LineFig, MergeFig, PlaneFig, SkipToggleFig, TrainFig, WhereFig } from "./unet-figs-a";
import { FieldFig, FuseFig, MaskFig, PatchFig, StampFig, TileFig, UWalkFig, WarpFig } from "./unet-figs-b";

const scenes = {
  "one:cut": <CutFig />,
  "one:plane": <PlaneFig />,
  "trace:merge": <MergeFig />,
  "trace:where": <WhereFig />,
  "fuse:skip": <SkipToggleFig />,
  "fuse:line": <LineFig />,
  "learn:train": <TrainFig />,
  "window:patch": <PatchFig />,
  "down:field": <FieldFig />,
  "down:mask": <MaskFig />,
  "up:stamp": <StampFig />,
  "skip:fuse": <FuseFig />,
  "ushape:walk": <UWalkFig />,
  "ushape:tile": <TileFig />,
  "augment:warp": <WarpFig />,
};

export function UnetPage() {
  return <ChapterPage slug="unet" lesson={lesson} scenes={scenes} />;
}
