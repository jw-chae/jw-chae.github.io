import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/tokens.json";
import { KvSizeFig, PrefixFig } from "./tok-figs-b";

const scenes = {
  "kv:size": <KvSizeFig />,
  "prefixkv:curves": <PrefixFig />,
};

export function TokensPage() {
  return <ChapterPage slug="tokens" lesson={lesson} scenes={scenes} />;
}
