import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/vit.json";
import { CenterFig, EmaFig } from "./vit-figs-c";

const scenes = {
  "dino:ema": <EmaFig />,
  "dino:center": <CenterFig />,
};

export function VitPage() {
  return <ChapterPage slug="vit" lesson={lesson} scenes={scenes} />;
}
