import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/yolo.json";
import { BowlBoxes, TwoHeads } from "./kitchen-maps";
import { DownFig, HeadFig } from "./yolo-figs-b";

const scenes = {
  "nms:iou": <BowlBoxes />,
  "dual:scheme": <TwoHeads />,
  "design:head": <HeadFig />,
  "design:down": <DownFig />,
};

export function YoloPage() {
  return <ChapterPage slug="yolo" lesson={lesson} scenes={scenes} />;
}
