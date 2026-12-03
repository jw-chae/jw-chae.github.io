import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/openvocab.json";
import { FoldFig } from "./ov-figs-b";

const scenes = {
  "fold:fig": <FoldFig />,
};

export function OpenVocabPage() {
  return <ChapterPage slug="openvocab" lesson={lesson} scenes={scenes} />;
}
