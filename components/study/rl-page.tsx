import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/rl.json";
import { ClipFig } from "./rl-figs-c";

const scenes = {
  "ppo:clip": <ClipFig />,
};

export function RlPage() {
  return <ChapterPage slug="rl" lesson={lesson} scenes={scenes} />;
}
