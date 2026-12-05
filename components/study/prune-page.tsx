import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/pruning.json";
import { CutFig, MarginFig, ObdFig, RetrainFig, TicketFig } from "./prune-figs-a";
import { CsrFig, L1Fig, SnapFig, WholeFig } from "./prune-figs-b";
import { AreaFig, CsgdFig, ReconFig, ResRepFig, WandaFig } from "./prune-figs-c";

const scenes = {
  "magnitude:cut": <CutFig />,
  "magnitude:margin": <MarginFig />,
  "magnitude:obd": <ObdFig />,
  "retrain:curve": <RetrainFig />,
  "retrain:ticket": <TicketFig />,
  "sparse:csr": <CsrFig />,
  "sparse:24": <SnapFig />,
  "structured:whole": <WholeFig />,
  "structured:l1": <L1Fig />,
  "ding:csgd": <CsgdFig />,
  "ding:resrep": <ResRepFig />,
  "llm:wanda": <WandaFig />,
  "llm:recon": <ReconFig />,
  "compare:area": <AreaFig />,
};

export function PrunePage() {
  return <ChapterPage slug="pruning" lesson={lesson} scenes={scenes} />;
}
