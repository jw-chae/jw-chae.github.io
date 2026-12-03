import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/probability.json";
import { BellFig } from "./prob-figs-c";

const scenes = {
  "gauss:bell": <BellFig />,
};

export function ProbPage() {
  return <ChapterPage slug="probability" lesson={lesson} scenes={scenes} />;
}
