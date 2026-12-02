import type { Metadata } from "next";
import { CausalPage } from "@/components/study/causal-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "상관은 언제 인과가 되나: potential outcome, 인과 그래프, do-operator",
  description: "Causal inference study notes with interactive figures built on the kidney-stone table of Charig et al. (BMJ 1986): Simpson's paradox as two treatments read at different stone-size mixes, potential outcomes for the same 700 patients with a slider that turns the doctor's assignment rule from random to confounded, coin-flip randomization filling a histogram around the true ATE, fork, chain and collider with and without conditioning, Berkson's hospital collider, seeing versus doing as the backdoor adjustment, an adjustment-set picker on a five-node graph, inverse probability weights and the overlap problem, and shortcut learning with an invariance check in the spirit of IRM.",
  alternates: { canonical: "/study/causal/" },
};

export default function CausalStudyPage() {
  return <CausalPage />;
}
