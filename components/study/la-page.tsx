import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/linalg.json";
import { CubeFig, GridFig, OpsFig, PolarFig, RowFig, ShadeFig } from "./la-figs-a";
import { CollapseFig, ColorFig, FlatFig, FoldFig } from "./la-figs-b";
import { CloudFig, RsrFig, SpinFig, StackFig } from "./la-figs-c";
import { AbsFig, SheetFig } from "./la-figs-d";

const scenes = {
  "table:cube": <CubeFig />,
  "table:ops": <OpsFig />,
  "dot:polar": <PolarFig />,
  "dot:shade": <ShadeFig />,
  "layer:rows": <RowFig />,
  "layer:grid": <GridFig />,
  "compose:fold": <FoldFig />,
  "compose:abs": <AbsFig />,
  "compose:color": <ColorFig />,
  "rank:gray": <CollapseFig />,
  "rank:flat": <FlatFig />,
  "svd:rsr": <RsrFig />,
  "svd:sheet": <SheetFig />,
  "svd:stack": <StackFig />,
  "pca:cloud": <CloudFig />,
  "pca:spin": <SpinFig />,
  "pca:keep": <CloudFig keep />,
};

export function LinalgPage() {
  return <ChapterPage slug="linalg" lesson={lesson} scenes={scenes} />;
}
