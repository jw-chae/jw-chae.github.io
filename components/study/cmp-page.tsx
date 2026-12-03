"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/compress.json";
import { ChapterPage } from "./chapter-page";
import { cmpCopy as t } from "./cmp-copy";
import { cmpDoubts } from "./cmp-doubts";
import { LabelFig, PairFig, SpaceFig, SpringFig, TempFig, TrainFig } from "./cmp-figs-a";
import { CaitPruneFig, CaitTableFig, PcbEmbedFig, PcbFlowFig } from "./cmp-figs-b";
import { KmeansFig, OutlierFig, QatTrainFig, SnapFig, SteFig } from "./cmp-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "label:photo": () => <LabelFig />,
  "temp:soften": () => <TempFig />,
  "loss:spring": () => <SpringFig />,
  "loss:train": () => <TrainFig />,
  "feature:pair": () => <PairFig />,
  "feature:space": () => <SpaceFig />,
  "dinopcb:flow": () => <PcbFlowFig />,
  "dinopcb:embed": () => <PcbEmbedFig />,
  "cait:prune": () => <CaitPruneFig />,
  "cait:table": () => <CaitTableFig />,
  "quant:snap": () => <SnapFig />,
  "channel:outlier": () => <OutlierFig />,
  "qat:ste": () => <SteFig />,
  "qat:train": () => <QatTrainFig />,
  "qat:kmeans": () => <KmeansFig />,
};

export function CmpPage() {
  return (
    <ChapterPage
      slug="compress"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={cmpDoubts}
      related={t.related}
    />
  );
}
