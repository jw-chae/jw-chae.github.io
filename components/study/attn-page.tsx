import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/attention.json";
import { MemoryFig } from "./attn-figs-a";
import { WhereFig } from "./attn-figs-b";
import { CacheFig, HeadsFig, OrderFig } from "./attn-figs-c";

const scenes = {
  "wall:memory": <MemoryFig />,
  "flash:where": <WhereFig />,
  "linear:order": <OrderFig />,
  "decode:heads": <HeadsFig />,
  "decode:ctx": <CacheFig />,
};

export function AttentionPage() {
  return <ChapterPage slug="attention" lesson={lesson} scenes={scenes} />;
}
