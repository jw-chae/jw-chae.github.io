import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/lora.json";
import { HourglassFig, PlaidFig, PlaneMapFig, SquashFig, StorageFig } from "./lora-figs-a";
import { AlphaFig, LayersFig, RankFloorFig, ShapesFig, SideTrainFig } from "./lora-figs-b";
import { FitFig, FoldFig, MixFig, ModulesFig, SnapFig } from "./lora-figs-c";

const scenes = {
  "wall:stack": <StorageFig />,
  "simple:plaid": <PlaidFig />,
  "simple:hourglass": <HourglassFig />,
  "direction:map": <PlaneMapFig />,
  "direction:squash": <SquashFig />,
  "rank:layers": <LayersFig />,
  "lora:shapes": <ShapesFig />,
  "learn:train": <SideTrainFig />,
  "train:rank": <RankFloorFig />,
  "train:alpha": <AlphaFig />,
  "merge:fold": <FoldFig />,
  "merge:mix": <MixFig />,
  "where:modules": <ModulesFig />,
  "qlora:snap": <SnapFig />,
  "qlora:fit": <FitFig />,
};

export function LoraPage() {
  return <ChapterPage slug="lora" lesson={lesson} scenes={scenes} />;
}
