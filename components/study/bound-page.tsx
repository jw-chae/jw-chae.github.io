"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/generalization.json";
import { ChapterPage } from "./chapter-page";
import { boundCopy as t } from "./bound-copy";
import { boundDoubts } from "./bound-doubts";
import { GapLineFig, GapRedrawFig, HoeffDrawFig, HoeffRateFig, UnionPickFig, UnionPriceFig } from "./bound-figs-a";
import { BiasVarFig, DegreeFig, GrowthFig, RadCurveFig, ShatterFig, SignsFig } from "./bound-figs-b";
import { DdCurveFig, DdNormFig, MarginFig, MemoFig, PacBayesFig, ReadFig } from "./bound-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "gap:line": () => <GapLineFig />,
  "gap:redraw": () => <GapRedrawFig />,
  "hoeffding:draw": () => <HoeffDrawFig />,
  "hoeffding:rate": () => <HoeffRateFig />,
  "union:pick": () => <UnionPickFig />,
  "union:price": () => <UnionPriceFig />,
  "vc:shatter": () => <ShatterFig />,
  "vc:growth": () => <GrowthFig />,
  "rademacher:signs": () => <SignsFig />,
  "rademacher:curve": () => <RadCurveFig />,
  "ucurve:degree": () => <DegreeFig />,
  "ucurve:biasvar": () => <BiasVarFig />,
  "deep:memo": () => <MemoFig />,
  "deep:curve": () => <DdCurveFig />,
  "deep:norm": () => <DdNormFig />,
  "beyond:margin": () => <MarginFig />,
  "beyond:pacbayes": () => <PacBayesFig />,
  "read:bounds": () => <ReadFig />,
};

export function BoundPage() {
  return (
    <ChapterPage
      slug="generalization"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={boundDoubts}
    />
  );
}
