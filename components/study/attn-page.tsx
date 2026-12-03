"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/attention.json";
import { ChapterPage } from "./chapter-page";
import { attnCopy as t } from "./attn-copy";
import { attnDoubts } from "./attn-doubts";
import { MemoryFig, StreamFig, TableFig } from "./attn-figs-a";
import { MaskFig, ReachFig, TileFig, WhereFig } from "./attn-figs-b";
import { CacheFig, HeadsFig, MapFig, OrderFig, PoolFig, SharpFig } from "./attn-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "wall:table": () => <TableFig />,
  "wall:memory": () => <MemoryFig />,
  "online:stream": () => <StreamFig />,
  "flash:where": () => <WhereFig />,
  "flash:tile": () => <TileFig />,
  "window:mask": () => <MaskFig />,
  "window:reach": () => <ReachFig />,
  "linear:order": () => <OrderFig />,
  "linear:sharp": () => <SharpFig />,
  "linear:pool": () => <PoolFig />,
  "decode:heads": () => <HeadsFig />,
  "decode:ctx": () => <CacheFig />,
  "choose:map": () => <MapFig />,
};

export function AttentionPage() {
  return (
    <ChapterPage
      slug="attention"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={attnDoubts}
      related={t.related}
    />
  );
}
