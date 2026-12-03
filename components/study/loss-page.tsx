import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/loss.json";

import { FocalCurveFig } from "./loss-figs-b";

import { BowlBoxes, DeliveryError } from "./kitchen-maps";

const scenes = {
  "robust:pull": <DeliveryError />,
  "focal:curve": <FocalCurveFig />,
  "sum:giou": <BowlBoxes loss />,
};

export function LossPage() {
  return <ChapterPage slug="loss" lesson={lesson} scenes={scenes} />;
}
