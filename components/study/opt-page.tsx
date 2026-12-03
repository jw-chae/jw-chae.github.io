import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/optim.json";
import { ChordFig, ModesFig } from "./opt-figs-b";
import { BallFig, EscapeFig, SaddleFig } from "./opt-figs-c";

const scenes = {
  "convex:chord": <ChordFig />,
  "cond:modes": <ModesFig />,
  "mom:ball": <BallFig />,
  "saddle:surface": <SaddleFig />,
  "saddle:escape": <EscapeFig />,
};

export function OptPage() {
  return <ChapterPage slug="optim" lesson={lesson} scenes={scenes} />;
}
