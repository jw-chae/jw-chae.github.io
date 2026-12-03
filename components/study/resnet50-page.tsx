"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/resnet50.json";
import { ChapterPage } from "./chapter-page";
import { resnetCopy as t } from "./resnet50-copy";
import { resnet50Doubts } from "./resnet50-doubts";
import { DepthFig, MosaicFig, OneLineFig, PathsFig, TrainFig } from "./resnet50-figs-a";
import { BottleneckFig, ConvFig, FlowFig, ProjectFig } from "./resnet50-figs-b";
import { BatchNormFig, NormAxesFig, ReluFig, SkipFig, TrunkFig } from "./resnet50-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "one:line": () => <OneLineFig />,
  "one:pattern": () => <MosaicFig />,
  "chain:depth": () => <DepthFig />,
  "chain:paths": () => <PathsFig />,
  "train:race": () => <TrainFig />,
  "basics:conv": () => <ConvFig />,
  "flow:shapes": () => <FlowFig />,
  "bottleneck:cost": () => <BottleneckFig />,
  "onebyone:proj": () => <ProjectFig />,
  "trunk:two": () => <TrunkFig />,
  "skip:blocks": () => <SkipFig />,
  "bn:dist": () => <BatchNormFig />,
  "bn:axes": () => <NormAxesFig />,
  "block:relu": () => <ReluFig />,
};

export function ResNet50Page() {
  return (
    <ChapterPage
      slug="resnet50"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={resnet50Doubts}
      related={t.related}
      heroExtra={(
        <>
          <div className="st-rules" role="list">
            {t.rules.map((r, i) => (
              <div className="st-rule" role="listitem" key={r}><span>{i + 1}</span>{r}</div>
            ))}
          </div>
          <p className="st-depth">
            {t.depth.parts.map((p, i) => <b key={i}>{p}</b>)}
            <em>{t.depth.text}</em>
          </p>
        </>
      )}
    />
  );
}
