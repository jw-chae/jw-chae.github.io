import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/tokens.json";
import { AreaFig, AttnFig, KeepFig, MatchFig, MergeFig, PropFig, TokensFig } from "./tok-figs-a";
import { CollapseFig, CutFig, KvSizeFig, KvStepFig, PrefixFig, SegFig } from "./tok-figs-b";

const scenes = {
  "cost:tokens": <TokensFig />,
  "cost:area": <AreaFig />,
  "prune:attn": <AttnFig />,
  "prune:keep": <KeepFig />,
  "merge:pairs": <MergeFig />,
  "merge:prop": <PropFig />,
  "merge:bipartite": <MatchFig />,
  "vtc:where": <CutFig />,
  "fastvid:collapse": <CollapseFig />,
  "fastvid:cut": <SegFig />,
  "kv:steps": <KvStepFig />,
  "kv:size": <KvSizeFig />,
  "prefixkv:curves": <PrefixFig />,
};

export function TokensPage() {
  return <ChapterPage slug="tokens" lesson={lesson} scenes={scenes} />;
}
