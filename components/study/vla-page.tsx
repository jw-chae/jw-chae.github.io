import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/vla.json";
import { ChunkCountFig, CostFig, FastDctFig, FastQuantFig } from "./vla-figs-b";

const scenes = {
  "chunk:count": <ChunkCountFig />,
  "fast:dct": <FastDctFig />,
  "fast:quant": <FastQuantFig />,
  "choose:cost": <CostFig />,
};

export function VlaPage() {
  return <ChapterPage slug="vla" lesson={lesson} scenes={scenes} />;
}
