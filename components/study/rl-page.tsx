import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/rl.json";
import { BackupFig, LoopFig, ReturnFig, RouteFig, SweepFig, TransFig, VisitsFig } from "./rl-figs-a";
import { PgRunFig, QRunFig, TdFig, VotesFig } from "./rl-figs-b";
import { ClipFig, CurvesFig, GaeFig, PpoRunFig, StepFig } from "./rl-figs-c";

const scenes = {
  "loop:drive": <LoopFig />,
  "loop:visits": <VisitsFig />,
  "mdp:trans": <TransFig />,
  "mdp:return": <ReturnFig />,
  "value:backup": <BackupFig />,
  "value:sweep": <SweepFig />,
  "value:route": <RouteFig />,
  "q:td": <TdFig />,
  "q:run": <QRunFig />,
  "pg:run": <PgRunFig />,
  "pg:votes": <VotesFig />,
  "ac:votes": <VotesFig withBase />,
  "ac:curves": <CurvesFig />,
  "ac:gae": <GaeFig />,
  "ppo:step": <StepFig />,
  "ppo:clip": <ClipFig />,
  "ppo:run": <PpoRunFig />,
};

export function RlPage() {
  return <ChapterPage slug="rl" lesson={lesson} scenes={scenes} />;
}
