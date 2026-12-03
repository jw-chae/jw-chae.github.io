"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/linalg.json";
import { ChapterPage } from "./chapter-page";
import { laCopy as t } from "./la-copy";
import { laDoubts } from "./la-doubts";
import { CubeFig, GridFig, OpsFig, PolarFig, RowFig, ShadeFig } from "./la-figs-a";
import { CollapseFig, ColorFig, FlatFig, FoldFig } from "./la-figs-b";
import { CloudFig, RsrFig, SpinFig, StackFig } from "./la-figs-c";
import { AbsFig, SheetFig } from "./la-figs-d";

const scenes: Record<string, () => ReactNode> = {
  "table:cube": () => <CubeFig />,
  "table:ops": () => <OpsFig />,
  "dot:polar": () => <PolarFig />,
  "dot:shade": () => <ShadeFig />,
  "layer:rows": () => <RowFig />,
  "layer:grid": () => <GridFig />,
  "compose:fold": () => <FoldFig />,
  "compose:abs": () => <AbsFig />,
  "compose:color": () => <ColorFig />,
  "rank:gray": () => <CollapseFig />,
  "rank:flat": () => <FlatFig />,
  "svd:rsr": () => <RsrFig />,
  "svd:sheet": () => <SheetFig />,
  "svd:stack": () => <StackFig />,
  "pca:cloud": () => <CloudFig />,
  "pca:spin": () => <SpinFig />,
  "pca:keep": () => <CloudFig keep />,
};

export function LinalgPage() {
  return (
    <ChapterPage
      slug="linalg"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={laDoubts}
      related={t.related}
    />
  );
}
