import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/probability.json";
import { DrawFig, EvidenceFig, LogitFig, PileFig, RedFig, ScopeFig, TempFig } from "./prob-figs-a";
import { BalanceFig, BayesBowlFig, FactoryFig, SampleFig } from "./prob-figs-b";
import { BellFig, LikFig, ReshapeFig, ShiftFig, SquaresFig, SurpriseFig } from "./prob-figs-c";

const scenes = {
  "dist:draw": <DrawFig />,
  "dist:scope": <ScopeFig />,
  "softmax:drag": <LogitFig />,
  "softmax:evidence": <EvidenceFig />,
  "softmax:temp": <TempFig />,
  "cond:red": <RedFig />,
  "cond:three": <PileFig />,
  "bayes:square": <BayesBowlFig />,
  "bayes:factory": <FactoryFig />,
  "expect:balance": <BalanceFig />,
  "expect:sample": <SampleFig />,
  "gauss:bell": <BellFig />,
  "gauss:z": <ShiftFig />,
  "mle:slide": <LikFig />,
  "mle:squares": <SquaresFig />,
  "entropy:surprise": <SurpriseFig />,
  "entropy:reshape": <ReshapeFig />,
};

export function ProbPage() {
  return <ChapterPage slug="probability" lesson={lesson} scenes={scenes} />;
}
