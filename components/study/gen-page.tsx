import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/generative.json";
import { BudgetFig, CostFig } from "./gen-figs-a";
import { PairsFig, ScheduleFig, StepsFig } from "./gen-figs-b";
import { TailFig } from "./gen-figs-c";

const scenes = {
  "latent:budget": <BudgetFig />,
  "dit:cost": <CostFig />,
  "flow:steps": <StepsFig />,
  "flow:schedule": <ScheduleFig />,
  "flow:pairs": <PairsFig />,
  "video:tail": <TailFig />,
};

export function GenPage() {
  return <ChapterPage slug="generative" lesson={lesson} scenes={scenes} />;
}
