import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/svm.json";
import { DualFig, GramFig, LossFig, PercFig, PickFig, SoftFig, SupportFig, TurnFig } from "./svm-figs-a";
import { BumpFig, CostFig, GammaFig, LiftFig, NtkFig, TrickFig, VoteFig } from "./svm-figs-b";

const scenes = {
  "perceptron:run": <PercFig />,
  "perceptron:pick": <PickFig />,
  "margin:turn": <TurnFig />,
  "margin:sv": <SupportFig />,
  "soft:c": <SoftFig />,
  "soft:loss": <LossFig />,
  "dual:steps": <DualFig />,
  "dual:gram": <GramFig />,
  "kernel:lift": <LiftFig />,
  "kernel:trick": <TrickFig />,
  "rbf:bump": <BumpFig />,
  "rbf:gamma": <GammaFig />,
  "vote:query": <VoteFig />,
  "scale:matrix": <CostFig />,
  "scale:ntk": <NtkFig />,
};

export function SvmPage() {
  return <ChapterPage slug="svm" lesson={lesson} scenes={scenes} />;
}
