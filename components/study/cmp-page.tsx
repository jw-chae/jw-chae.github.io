import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/compress.json";
import { SnapFig, SteFig } from "./cmp-figs-c";

const scenes = {
  "quant:snap": <SnapFig />,
  "qat:ste": <SteFig />,
};

export function CmpPage() {
  return <ChapterPage slug="compress" lesson={lesson} scenes={scenes} />;
}
