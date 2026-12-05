import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/yolo.json";
import { CellPickFig, IouFig, NmsRunFig, NmsThrFig, ThresholdFig } from "./yolo-figs-a";
import { ConsistFig, DownFig, HeadFig, MetricFig, RoadFig, RuleFig, SchemeFig } from "./yolo-figs-b";

const scenes = {
  "cell:pick": <CellPickFig />,
  "cell:thr": <ThresholdFig />,
  "nms:iou": <IouFig />,
  "nms:run": <NmsRunFig />,
  "nms:thr": <NmsThrFig />,
  "assign:metric": <MetricFig />,
  "assign:rule": <RuleFig />,
  "dual:scheme": <SchemeFig />,
  "dual:consist": <ConsistFig />,
  "design:road": <RoadFig />,
  "design:head": <HeadFig />,
  "design:down": <DownFig />,
};

export function YoloPage() {
  return <ChapterPage slug="yolo" lesson={lesson} scenes={scenes} />;
}
