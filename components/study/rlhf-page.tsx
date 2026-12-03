import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/rlhf.json";
import { ClipFig } from "./rlhf-figs-b";
import { GroupFig, NeedsFig } from "./rlhf-figs-c";

const scenes = {
  "ppo:clip": <ClipFig />,
  "grpo:group": <GroupFig />,
  "compare:needs": <NeedsFig />,
};

export function RlhfPage() {
  return <ChapterPage slug="rlhf" lesson={lesson} scenes={scenes} />;
}
