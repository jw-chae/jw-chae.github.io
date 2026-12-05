import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/llm.json";
import { BlankFig, BpeFig, ChainFig, ShiftFig, WindowFig } from "./llm-figs-a";
import { KnobsFig, LearnFig, LoopFig, ManyFig, ScaleFig, TailFig } from "./llm-figs-b";

const scenes = {
  "blank:dist": <BlankFig />,
  "next:window": <WindowFig />,
  "bpe:merge": <BpeFig />,
  "shift:grid": <ShiftFig />,
  "shift:chain": <ChainFig />,
  "learn:pull": <LearnFig />,
  "sample:text": <TailFig />,
  "sample:knobs": <KnobsFig />,
  "loop:write": <LoopFig />,
  "generate:many": <ManyFig />,
  "scale:law": <ScaleFig />,
};

export function LlmPage() {
  return <ChapterPage slug="llm" lesson={lesson} scenes={scenes} />;
}
