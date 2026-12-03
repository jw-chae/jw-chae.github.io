"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/optim.json";
import { ChapterPage } from "./chapter-page";
import { optCopy as t } from "./opt-copy";
import { optDoubts } from "./opt-doubts";
import { BoundFig, CompassFig, FitFig, RunFig, SurfaceFig, TaylorFig } from "./opt-figs-a";
import { BatchFig, ChordFig, FloorFig, ModesFig, PLFig, UnitsFig } from "./opt-figs-b";
import { AdamFig, BallFig, DialFig, EscapeFig, GapFig, SaddleFig } from "./opt-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "land:fit": () => <FitFig />,
  "land:surface": () => <SurfaceFig />,
  "grad:compass": () => <CompassFig />,
  "grad:taylor": () => <TaylorFig />,
  "step:bound": () => <BoundFig />,
  "step:run": () => <RunFig />,
  "convex:chord": () => <ChordFig />,
  "convex:pl": () => <PLFig />,
  "cond:units": () => <UnitsFig />,
  "cond:modes": () => <ModesFig />,
  "sgd:batch": () => <BatchFig />,
  "sgd:floor": () => <FloorFig />,
  "mom:ball": () => <BallFig />,
  "mom:adam": () => <AdamFig />,
  "saddle:surface": () => <SaddleFig />,
  "saddle:escape": () => <EscapeFig />,
  "read:dial": () => <DialFig />,
  "read:gap": () => <GapFig />,
};

export function OptPage() {
  return (
    <ChapterPage
      slug="optim"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={optDoubts}
    />
  );
}
