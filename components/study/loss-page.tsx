import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/loss.json";
import { CombineFig, EtaFig, PullFig, PushFig, SlopeFig, SoftmaxFig, TowerFig, WhyFig } from "./loss-figs-a";
import { FocalCurveFig, GapFig, GiouFig, HeatFig, MixFig, TripletFig } from "./loss-figs-b";

const scenes = {
  "step:combine": <CombineFig />,
  "step:slope": <SlopeFig />,
  "step:eta": <EtaFig />,
  "name:softmax": <SoftmaxFig />,
  "name:tower": <TowerFig />,
  "push:curves": <PushFig />,
  "push:why": <WhyFig />,
  "robust:pull": <PullFig />,
  "focal:heat": <HeatFig />,
  "focal:curve": <FocalCurveFig />,
  "smooth:gap": <GapFig />,
  "pair:plane": <TripletFig />,
  "sum:giou": <GiouFig />,
  "sum:mix": <MixFig />,
};

export function LossPage() {
  return <ChapterPage slug="loss" lesson={lesson} scenes={scenes} />;
}
