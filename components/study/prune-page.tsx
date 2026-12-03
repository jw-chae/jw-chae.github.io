import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/pruning.json";
import { CsrFig, SnapFig, WholeFig } from "./prune-figs-b";

const scenes = {
  "sparse:csr": <CsrFig />,
  "sparse:24": <SnapFig />,
  "structured:whole": <WholeFig />,
};

export function PrunePage() {
  return <ChapterPage slug="pruning" lesson={lesson} scenes={scenes} />;
}
