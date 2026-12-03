import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/unet.json";
import { UWalkFig } from "./unet-figs-b";

import { KitchenMask } from "./kitchen-maps";

const scenes = {
  "up:stamp": <KitchenMask mode="up" />,
  "skip:fuse": <KitchenMask mode="skip" />,
  "ushape:walk": <UWalkFig />,
};

export function UnetPage() {
  return <ChapterPage slug="unet" lesson={lesson} scenes={scenes} />;
}
