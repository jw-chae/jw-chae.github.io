import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/vit.json";
import { EmbedFig, GridFig, MapFig, ReadFig, SwapFig } from "./vit-figs-a";
import { ClsFig, FixedFig, PosFig, ReachFig, ShuffleFig } from "./vit-figs-b";
import { BankFig, CenterFig, CrackFig, DinoStepFig, EmaFig } from "./vit-figs-c";

const scenes = {
  "patch:grid": <GridFig />,
  "patch:embed": <EmbedFig />,
  "look:read": <ReadFig />,
  "look:map": <MapFig />,
  "swap:fig": <SwapFig />,
  "cls:fig": <ClsFig />,
  "shuffle:fig": <ShuffleFig />,
  "pos2d:fig": <PosFig />,
  "compare:reach": <ReachFig />,
  "compare:fixed": <FixedFig />,
  "dino:step": <DinoStepFig />,
  "dino:ema": <EmaFig />,
  "dino:center": <CenterFig />,
  "memory:bank": <BankFig />,
  "memory:crack": <CrackFig />,
};

export function VitPage() {
  return <ChapterPage slug="vit" lesson={lesson} scenes={scenes} />;
}
