import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/rlhf.json";
import { BtFig, FitFig, HackFig, HillFig, PipeFig, SftFig, TiltFig } from "./rlhf-figs-a";
import { ClipFig, CriticFig, DpoFig, ImplicitFig, PgFig } from "./rlhf-figs-b";
import { GroupFig, GrpoFig, LandFig, NeedsFig, ThinkFig } from "./rlhf-figs-c";

const scenes = {
  "why:sft": <SftFig />,
  "why:pipe": <PipeFig />,
  "rm:bt": <BtFig />,
  "rm:fit": <FitFig />,
  "kl:hill": <HillFig />,
  "kl:tilt": <TiltFig />,
  "hack:curve": <HackFig />,
  "ppo:pg": <PgFig />,
  "ppo:critic": <CriticFig />,
  "ppo:clip": <ClipFig />,
  "dpo:implicit": <ImplicitFig />,
  "dpo:train": <DpoFig />,
  "grpo:group": <GroupFig />,
  "grpo:train": <GrpoFig />,
  "grpo:think": <ThinkFig />,
  "compare:needs": <NeedsFig />,
  "compare:land": <LandFig />,
};

export function RlhfPage() {
  return <ChapterPage slug="rlhf" lesson={lesson} scenes={scenes} />;
}
