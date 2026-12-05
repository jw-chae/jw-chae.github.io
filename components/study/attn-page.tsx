import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/attention.json";
import { MemoryFig, StreamFig, TableFig } from "./attn-figs-a";
import { MaskFig, ReachFig, TileFig, WhereFig } from "./attn-figs-b";
import { CacheFig, HeadsFig, MapFig, OrderFig, PoolFig, SharpFig } from "./attn-figs-c";

const scenes = {
  "wall:table": <TableFig />,
  "wall:memory": <MemoryFig />,
  "online:stream": <StreamFig />,
  "flash:where": <WhereFig />,
  "flash:tile": <TileFig />,
  "window:mask": <MaskFig />,
  "window:reach": <ReachFig />,
  "linear:order": <OrderFig />,
  "linear:sharp": <SharpFig />,
  "linear:pool": <PoolFig />,
  "decode:heads": <HeadsFig />,
  "decode:ctx": <CacheFig />,
  "choose:map": <MapFig />,
};

export function AttentionPage() {
  return <ChapterPage slug="attention" lesson={lesson} scenes={scenes} />;
}
