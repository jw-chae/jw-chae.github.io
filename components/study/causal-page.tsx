import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/causal.json";
import { ThreeFig } from "./causal-figs-a";
import { ServiceMix } from "./kitchen-maps";

const scenes = {
  "graph:three": <ThreeFig />,
  "do:surgery": <ServiceMix />,
};

export function CausalPage() {
  return <ChapterPage slug="causal" lesson={lesson} scenes={scenes} />;
}
