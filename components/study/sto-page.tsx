"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/stochastic.json";
import { ChapterPage } from "./chapter-page";
import { stoCopy as t } from "./sto-copy";
import { stoDoubts } from "./sto-doubts";
import { ChainFig, DriftFig, FanFig, LimitFig, MixFig, QvFig } from "./sto-figs-a";
import { FlowFig, FwdFig, ItoMeanFig, OuFig, StatFig, TaylorFig } from "./sto-figs-b";
import { FieldFig, LangFig, RevFig, SepFig, SgldFig } from "./sto-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "markov:chain": () => <ChainFig />,
  "markov:mix": () => <MixFig />,
  "walk:fan": () => <FanFig />,
  "walk:drift": () => <DriftFig />,
  "brown:limit": () => <LimitFig />,
  "brown:qv": () => <QvFig />,
  "sde:ou": () => <OuFig />,
  "sde:forward": () => <FwdFig />,
  "ito:taylor": () => <TaylorFig />,
  "ito:mean": () => <ItoMeanFig />,
  "fp:flow": () => <FlowFig />,
  "fp:stat": () => <StatFig />,
  "langevin:sample": () => <LangFig />,
  "langevin:sep": () => <SepFig />,
  "langevin:sgld": () => <SgldFig />,
  "reverse:paths": () => <RevFig />,
  "reverse:field": () => <FieldFig />,
};

export function StoPage() {
  return (
    <ChapterPage
      slug="stochastic"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={stoDoubts}
      related={t.related}
    />
  );
}
