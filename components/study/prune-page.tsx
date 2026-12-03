"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/pruning.json";
import { ChapterPage } from "./chapter-page";
import { pruneCopy as t } from "./prune-copy";
import { pruneDoubts } from "./prune-doubts";
import { CutFig, MarginFig, ObdFig, RetrainFig, TicketFig } from "./prune-figs-a";
import { CsrFig, L1Fig, SnapFig, WholeFig } from "./prune-figs-b";
import { AreaFig, CsgdFig, ReconFig, ResRepFig, WandaFig } from "./prune-figs-c";

// Every section is an essay now; the older walk-form scenes (prune-scenes.tsx, prune-scenes2.tsx) are no longer shown.
const scenes: Record<string, () => ReactNode> = {
  "magnitude:cut": () => <CutFig />,
  "magnitude:margin": () => <MarginFig />,
  "magnitude:obd": () => <ObdFig />,
  "retrain:curve": () => <RetrainFig />,
  "retrain:ticket": () => <TicketFig />,
  "sparse:csr": () => <CsrFig />,
  "sparse:24": () => <SnapFig />,
  "structured:whole": () => <WholeFig />,
  "structured:l1": () => <L1Fig />,
  "ding:csgd": () => <CsgdFig />,
  "ding:resrep": () => <ResRepFig />,
  "llm:wanda": () => <WandaFig />,
  "llm:recon": () => <ReconFig />,
  "compare:area": () => <AreaFig />,
};

export function PrunePage() {
  return (
    <ChapterPage
      slug="pruning"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={pruneDoubts}
      related={t.related}
    />
  );
}
