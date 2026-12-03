import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/skip.json";
import { BalanceFig, MixFig, RouterFig, StoreFig } from "./skip-figs-a";

const scenes = {
  "route:router": <RouterFig />,
  "route:mix": <MixFig />,
  "count:store": <StoreFig />,
  "balance:drift": <BalanceFig />,
};

export function SkipPage() {
  return <ChapterPage slug="skip" lesson={lesson} scenes={scenes} />;
}
