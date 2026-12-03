import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/gnn.json";
import { MultisetFig } from "./gnn-figs-b";

const scenes = {
  "wl:multiset": <MultisetFig />,
};

export function GnnPage() {
  return <ChapterPage slug="gnn" lesson={lesson} scenes={scenes} />;
}
