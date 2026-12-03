import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/detr.json";
import { CountFig, RtFig } from "./detr-figs-c";

const scenes = {
  "deform:count": <CountFig />,
  "later:rt": <RtFig />,
};

export function DetrPage() {
  return <ChapterPage slug="detr" lesson={lesson} scenes={scenes} />;
}
