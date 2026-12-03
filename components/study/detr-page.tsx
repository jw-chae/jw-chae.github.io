"use client";

import type { ReactNode } from "react";
import lesson from "./gukbap/detr.json";
import { ChapterPage } from "./chapter-page";
import { detrCopy as t } from "./detr-copy";
import { detrDoubts } from "./detr-doubts";
import { FlatFig, NmsFig, PartsFig, PeFig, ReadFig, SlotReadFig, SlotsFig } from "./detr-figs-a";
import { AssignFig, CostFig, NmsLayersFig, OrderFig, SelfFig } from "./detr-figs-b";
import { BankFig, CountFig, DeformFig, DnFig, RtFig, SpreadFig, StrideFig, TeacherFig } from "./detr-figs-c";

const scenes: Record<string, () => ReactNode> = {
  "set:slots": () => <SlotsFig />,
  "set:nms": () => <NmsFig />,
  "tokens:flat": () => <FlatFig />,
  "tokens:pe": () => <PeFig />,
  "query:read": () => <ReadFig />,
  "query:parts": () => <PartsFig />,
  "query:slots": () => <SlotReadFig />,
  "match:cost": () => <CostFig />,
  "match:assign": () => <AssignFig />,
  "match:order": () => <OrderFig />,
  "dedup:self": () => <SelfFig />,
  "dedup:nms": () => <NmsLayersFig />,
  "cost:spread": () => <SpreadFig />,
  "cost:stride": () => <StrideFig />,
  "deform:points": () => <DeformFig />,
  "deform:count": () => <CountFig />,
  "later:dn": () => <DnFig />,
  "later:rt": () => <RtFig />,
  "sfod:rule": () => <BankFig />,
  "sfod:thr": () => <TeacherFig />,
};

export function DetrPage() {
  return (
    <ChapterPage
      slug="detr"
      lesson={lesson}
      title={t.title}
      sub={t.sub}
      prologue={t.prologue}
      sections={t.sections}
      scenes={scenes}
      doubts={detrDoubts}
      related={t.related}
    />
  );
}
