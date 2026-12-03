"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/diffusion.json";
import { ChapterPage } from "./chapter-page";
import { diffCopy as t } from "./diff-copy";
import { diffDoubts } from "./diff-doubts";
import { CloudFig, KickFig, MseFig, PhotoFig, PostFig, RainFig } from "./diff-figs-a";
import { CrowdFig, FieldFig, GuideBendFig, GuideMixFig, MakeFig, WalkFig, WhyFig } from "./diff-figs-b";

const scenes: Record<string, () => ReactNode> = {
  "dist:rain": () => <RainFig />,
  "dist:add": () => <KickFig />,
  "bayes:post": () => <PostFig />,
  "bayes:mse": () => <MseFig />,
  "forward:photo": () => <PhotoFig />,
  "forward:cloud": () => <CloudFig />,
  "denoise:make": () => <MakeFig />,
  "denoise:why": () => <WhyFig />,
  "denoise:field": () => <FieldFig />,
  "sample:walk": () => <WalkFig />,
  "sample:cloud": () => <CrowdFig />,
  "guide:mix": () => <GuideMixFig />,
  "guide:bend": () => <GuideBendFig />,
};

export function DiffusionPage() {
  return <ChapterPage slug="diffusion" lesson={lesson} title={t.title} sub={t.sub} prologue={t.prologue} sections={t.sections} scenes={scenes} doubts={diffDoubts} related={t.related} />;
}
