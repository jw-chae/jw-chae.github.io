import { ChapterPage } from "./chapter-page";
import lesson from "./gukbap/gnn.json";
import { AdjFig, AggFig, NormFig, PermFig, SpreadFig, TrainFig } from "./gnn-figs-a";
import { AttnFig, EigenFig, MultisetFig, ScoreFig, SmoothFig, WlFig } from "./gnn-figs-b";
import { EigPosFig, MaskFig, ReadoutFig, SampleFig } from "./gnn-figs-c";

const scenes = {
  "graph:adj": <AdjFig />,
  "graph:perm": <PermFig />,
  "mp:spread": <SpreadFig />,
  "mp:agg": <AggFig />,
  "gcn:norm": <NormFig />,
  "gcn:train": <TrainFig />,
  "smooth:layers": <SmoothFig />,
  "smooth:eigen": <EigenFig />,
  "gat:weights": <AttnFig />,
  "gat:score": <ScoreFig />,
  "wl:refine": <WlFig />,
  "wl:multiset": <MultisetFig />,
  "scale:sample": <SampleFig />,
  "scale:readout": <ReadoutFig />,
  "tf:mask": <MaskFig />,
  "tf:pos": <EigPosFig />,
};

export function GnnPage() {
  return <ChapterPage slug="gnn" lesson={lesson} scenes={scenes} />;
}
