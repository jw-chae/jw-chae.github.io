import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/openvocab.json";
import { ClipTrainFig, ClosedFig, CollapseFig, TempFig, ZeroShotFig } from "./ov-figs-a";
import { AlignFig, FoldFig, RegionFig } from "./ov-figs-b";
import { FreeFig, GateFig, VisualFig, WhereFig } from "./ov-figs-c";

const scenes = {
  "closed:fig": <ClosedFig />,
  "clip:train": <ClipTrainFig />,
  "clip:collapse": <CollapseFig />,
  "zeroshot:list": <ZeroShotFig />,
  "zeroshot:temp": <TempFig />,
  "region:drag": <RegionFig />,
  "region:align": <AlignFig />,
  "fold:fig": <FoldFig />,
  "prompts:visual": <VisualFig />,
  "prompts:free": <FreeFig />,
  "fusion:gate": <GateFig />,
  "fusion:where": <WhereFig />,
};

export function OpenVocabPage() {
  return <ChapterPage slug="openvocab" lesson={lesson} scenes={scenes} />;
}
