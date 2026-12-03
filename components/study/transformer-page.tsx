"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/transformer.json";
import { ChapterPage } from "./chapter-page";
import { tfCopy as t } from "./tf-copy";
import { tfVoiceDoubts } from "./tf-voice-doubts";
import { LearnScene, TranslateScene, TwoHeadScene } from "./tf-walk-scenes";
import { DotFig, PickFig, ScoreFig, ShareFig, ValueFig } from "./tf-figs-where";
import { HandFig, LearnFig, RnnFig, TwoHeadFig } from "./tf-figs-a";
import { ClockFig, EmbedFig, HeadSplitFig, LinearMapFig, OrderFig, SelfFig } from "./tf-figs-b";
import { EncDecFig, LayerNormFig, MaskFig, MlpFig, OutputFig, ResidualFig } from "./tf-figs-c";
import { MatrixScene, SelfReadScene, WordOrderScene } from "./tf-rest-scenes";
import { BlockScene } from "./tf-scenes";
import { EmbedScene, EncDecScene, MaskScene, OutputScene, PositionScene, RnnFadeScene } from "./tf-scenes2";

const scenes: Record<string, () => ReactNode> = {
  hand: () => <TranslateScene />,
  "hand:fig": () => <HandFig />,
  "twohead:fig": () => <TwoHeadFig />,
  "learn:fig": () => <LearnFig />,
  "rnn:fig": () => <RnnFig />,
  "embed:fig": () => <EmbedFig />,
  "attention:fig": () => <SelfFig />,
  "heads:map": () => <LinearMapFig />,
  "heads:split": () => <HeadSplitFig />,
  "order:fig": () => <OrderFig />,
  "posenc:fig": () => <ClockFig />,
  "block:residual": () => <ResidualFig />,
  "block:mlp": () => <MlpFig />,
  "block:ln": () => <LayerNormFig />,
  "mask:fig": () => <MaskFig />,
  "encdec:fig": () => <EncDecFig />,
  "output:fig": () => <OutputFig />,
  "where:dot": () => <DotFig />,
  "where:score": () => <ScoreFig />,
  "where:share": () => <ShareFig />,
  "where:value": () => <ValueFig />,
  "where:pick": () => <PickFig />,
  twohead: () => <TwoHeadScene />,
  learn: () => <LearnScene />,
  rnn: () => <RnnFadeScene />,
  embed: () => <EmbedScene />,
  attention: () => <SelfReadScene />,
  heads: () => <MatrixScene />,
  order: () => <WordOrderScene />,
  posenc: () => <PositionScene />,
  block: () => <BlockScene />,
  mask: () => <MaskScene />,
  encdec: () => <EncDecScene />,
  output: () => <OutputScene />,
};

export function TransformerPage() {
  return <ChapterPage slug="transformer" lesson={lesson} title={t.title} sub={t.sub} prologue={t.prologue} sections={t.sections} scenes={scenes} doubts={tfVoiceDoubts} />;
}
