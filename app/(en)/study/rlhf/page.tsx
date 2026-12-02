import type { Metadata } from "next";
import { RlhfPage } from "@/components/study/rlhf-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "LLM은 사람의 선호를 어떻게 배우나: RLHF, DPO, GRPO",
  description: "Study notes on learning from preferences and rewards after pretraining, with interactive figures on one cat-food question and six fixed answers: why next-token pretraining and SFT leave wrong answers in place, the InstructGPT pipeline, a Bradley-Terry reward model fitted to draggable pairwise wins, the KL-regularised objective as a hill and its closed-form optimum as a beta slider, reward-model overoptimisation where the proxy score keeps rising while the true preference turns down, policy gradient with and without a baseline, an ideal critic assigning credit to tokens, PPO's clipped ratio, DPO's implicit reward and its training on the same pairs, GRPO group advantages with a rule-based verifiable reward, a harder question where answers grow longer because longer working is right more often, and a comparison of memory and where each method lands.",
  alternates: { canonical: "/study/rlhf/" },
};

export default function RlhfStudyPage() {
  return <RlhfPage />;
}
