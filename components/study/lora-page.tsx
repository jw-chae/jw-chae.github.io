"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/lora.json";
import { ChapterPage } from "./chapter-page";
import { loraCopy as t } from "./lora-copy";
import { loraDoubts } from "./lora-doubts";
import { FullTuneFig, HourglassFig, PlaidFig, PlaneMapFig, PushFig, SquashFig, StorageFig, WiresFig } from "./lora-figs-a";
import { AlphaFig, LayersFig, RankFloorFig, ShapesFig, SideTrainFig } from "./lora-figs-b";
import { FitFig, FoldFig, MixFig, ModulesFig, SnapFig } from "./lora-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "wall:stack": () => <StorageFig />,
  "matrix:wires": () => <WiresFig />,
  "matrix:tune": () => <FullTuneFig />,
  "simple:plaid": () => <PlaidFig />,
  "simple:hourglass": () => <HourglassFig />,
  "direction:map": () => <PlaneMapFig />,
  "direction:squash": () => <SquashFig />,
  "direction:push": () => <PushFig />,
  "rank:layers": () => <LayersFig />,
  "lora:shapes": () => <ShapesFig />,
  "learn:train": () => <SideTrainFig />,
  "train:rank": () => <RankFloorFig />,
  "train:alpha": () => <AlphaFig />,
  "merge:fold": () => <FoldFig />,
  "merge:mix": () => <MixFig />,
  "where:modules": () => <ModulesFig />,
  "qlora:snap": () => <SnapFig />,
  "qlora:fit": () => <FitFig />,
};

export function LoraPage() {
  return (
    <ChapterPage
      slug="lora"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={loraDoubts}
      related={t.related}
    />
  );
}
