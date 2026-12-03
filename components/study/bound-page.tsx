import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/generalization.json";
import { GapLineFig, GapRedrawFig, HoeffDrawFig, HoeffRateFig, UnionPickFig, UnionPriceFig } from "./bound-figs-a";
import { BiasVarFig, DegreeFig, GrowthFig, RadCurveFig, ShatterFig, SignsFig } from "./bound-figs-b";
import { DdCurveFig, DdNormFig, MarginFig, MemoFig, PacBayesFig, ReadFig } from "./bound-figs-c";

const scenes = {
  "gap:line": <GapLineFig />,
  "gap:redraw": <GapRedrawFig />,
  "hoeffding:draw": <HoeffDrawFig />,
  "hoeffding:rate": <HoeffRateFig />,
  "union:pick": <UnionPickFig />,
  "union:price": <UnionPriceFig />,
  "vc:shatter": <ShatterFig />,
  "vc:growth": <GrowthFig />,
  "rademacher:signs": <SignsFig />,
  "rademacher:curve": <RadCurveFig />,
  "ucurve:degree": <DegreeFig />,
  "ucurve:biasvar": <BiasVarFig />,
  "deep:memo": <MemoFig />,
  "deep:curve": <DdCurveFig />,
  "deep:norm": <DdNormFig />,
  "beyond:margin": <MarginFig />,
  "beyond:pacbayes": <PacBayesFig />,
  "read:bounds": <ReadFig />,
};

export function BoundPage() {
  return <ChapterPage slug="generalization" lesson={lesson} scenes={scenes} />;
}
