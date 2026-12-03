"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/tokens.json";
import { ChapterPage } from "./chapter-page";
import { tokCopy as t } from "./tok-copy";
import { tokDoubts } from "./tok-doubts";
import { AreaFig, AttnFig, KeepFig, MatchFig, MergeFig, PropFig, TokensFig } from "./tok-figs-a";
import { CollapseFig, CutFig, KvSizeFig, KvStepFig, PrefixFig, SegFig } from "./tok-figs-b";

const scenes: Record<string, () => ReactNode> = {
  "cost:tokens": () => <TokensFig />,
  "cost:area": () => <AreaFig />,
  "prune:attn": () => <AttnFig />,
  "prune:keep": () => <KeepFig />,
  "merge:pairs": () => <MergeFig />,
  "merge:prop": () => <PropFig />,
  "merge:bipartite": () => <MatchFig />,
  "vtc:where": () => <CutFig />,
  "fastvid:collapse": () => <CollapseFig />,
  "fastvid:cut": () => <SegFig />,
  "kv:steps": () => <KvStepFig />,
  "kv:size": () => <KvSizeFig />,
  "prefixkv:curves": () => <PrefixFig />,
};

export function TokensPage() {
  return (
    <ChapterPage
      slug="tokens"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={tokDoubts}
      related={t.related}
    />
  );
}
