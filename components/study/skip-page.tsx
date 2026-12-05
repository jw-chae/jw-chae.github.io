import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/skip.json";
import { BalanceFig, MaskFig, MixFig, RouterFig, StoreFig } from "./skip-figs-a";
import { CfgFig, DriftFig, ReuseFig, SpreadFig, WalkFig, WhereFig } from "./skip-figs-b";

const scenes = {
  "route:router": <RouterFig />,
  "route:mix": <MixFig />,
  "count:store": <StoreFig />,
  "count:drop": <MixFig withK />,
  "balance:drift": <BalanceFig />,
  "mask:clock": <MaskFig />,
  "cache:drift": <DriftFig />,
  "cache:reuse": <ReuseFig />,
  "cache:where": <WhereFig />,
  "cache:cfg": <CfgFig />,
  "postcache:spread": <SpreadFig />,
  "postcache:walk": <WalkFig />,
};

export function SkipPage() {
  return <ChapterPage slug="skip" lesson={lesson} scenes={scenes} />;
}
