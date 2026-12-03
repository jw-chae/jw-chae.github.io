import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/llm.json";
import { ScaleFig } from "./llm-figs-b";

const scenes = {
  "scale:law": <ScaleFig />,
};

export function LlmPage() {
  return <ChapterPage slug="llm" lesson={lesson} scenes={scenes} />;
}
