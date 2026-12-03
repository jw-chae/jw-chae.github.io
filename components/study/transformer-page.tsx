import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/transformer.json";
import { ClockFig, HeadSplitFig, LinearMapFig } from "./tf-figs-b";
import { LayerNormFig, MlpFig, ResidualFig } from "./tf-figs-c";

const scenes = {
  "heads:map": <LinearMapFig />,
  "heads:split": <HeadSplitFig />,
  "posenc:fig": <ClockFig />,
  "block:residual": <ResidualFig />,
  "block:mlp": <MlpFig />,
  "block:ln": <LayerNormFig />,
};

export function TransformerPage() {
  return <ChapterPage slug="transformer" lesson={lesson} scenes={scenes} />;
}
