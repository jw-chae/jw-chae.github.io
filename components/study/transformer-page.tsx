import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/transformer.json";
import { HandFig, LearnFig, RnnFig, TwoHeadFig } from "./tf-figs-a";
import { ClockFig, EmbedFig, HeadSplitFig, LinearMapFig, OrderFig, SelfFig } from "./tf-figs-b";
import { EncDecFig, LayerNormFig, MaskFig, MlpFig, OutputFig, ResidualFig } from "./tf-figs-c";
import { DotFig, PickFig, ScoreFig, ShareFig, ValueFig } from "./tf-figs-where";

/** The figures follow the user's own translation example (I love cats), as in his intro; the section openings use the 국밥 order slip. */
const scenes = {
  "hand:fig": <HandFig />,
  "where:dot": <DotFig />,
  "where:score": <ScoreFig />,
  "where:share": <ShareFig />,
  "where:value": <ValueFig />,
  "where:pick": <PickFig />,
  "twohead:fig": <TwoHeadFig />,
  "learn:fig": <LearnFig />,
  "rnn:fig": <RnnFig />,
  "embed:fig": <EmbedFig />,
  "attention:fig": <SelfFig />,
  "heads:map": <LinearMapFig />,
  "heads:split": <HeadSplitFig />,
  "order:fig": <OrderFig />,
  "posenc:fig": <ClockFig />,
  "block:residual": <ResidualFig />,
  "block:mlp": <MlpFig />,
  "block:ln": <LayerNormFig />,
  "mask:fig": <MaskFig />,
  "encdec:fig": <EncDecFig />,
  "output:fig": <OutputFig />,
};

export function TransformerPage() {
  return <ChapterPage slug="transformer" lesson={lesson} scenes={scenes} />;
}
