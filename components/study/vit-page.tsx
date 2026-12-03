"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/vit.json";
import { ChapterPage } from "./chapter-page";
import { vitCopy as t } from "./vit-copy";
import { vitDoubts } from "./vit-doubts";
import { EmbedFig, GridFig, MapFig, ReadFig, SwapFig } from "./vit-figs-a";
import { ClsFig, FixedFig, PosFig, ReachFig, ShuffleFig } from "./vit-figs-b";
import { BankFig, CenterFig, DinoStepFig, EmaFig, HazelFig } from "./vit-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "patch:grid": () => <GridFig />,
  "patch:embed": () => <EmbedFig />,
  "look:read": () => <ReadFig />,
  "look:map": () => <MapFig />,
  "swap:fig": () => <SwapFig />,
  "cls:fig": () => <ClsFig />,
  "shuffle:fig": () => <ShuffleFig />,
  "pos2d:fig": () => <PosFig />,
  "compare:reach": () => <ReachFig />,
  "compare:fixed": () => <FixedFig />,
  "dino:step": () => <DinoStepFig />,
  "dino:ema": () => <EmaFig />,
  "dino:center": () => <CenterFig />,
  "memory:bank": () => <BankFig />,
  "memory:hazel": () => <HazelFig />,
};

export function VitPage() {
  return <ChapterPage slug="vit" lesson={lesson} title={t.title} sub={t.sub} prologue={t.prologue} sections={t.sections} scenes={scenes} doubts={vitDoubts} related={t.related} />;
}
