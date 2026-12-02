import type { Metadata } from "next";
import { RlPage } from "@/components/study/rl-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "시행착오로 배우기: MDP에서 PPO까지",
  description: "Reinforcement learning study notes with interactive figures on one 5 by 5 floor where a robot vacuum looks for its charging dock past a stairwell on slippery wheels: driving the agent by hand to feel a late reward, how the policy decides which data it sees, MDP transitions and discounted return, a Bellman backup and value iteration spreading values from the dock with its contraction bound, how slip and a penalty cell flip the optimal route, tabular Q-learning step by step and with epsilon-greedy exploration, REINFORCE and the noisy votes of single episodes, baselines, advantage, actor-critic and GAE's bias-variance trade-off, a trust-region slice where the surrogate and the true return part beyond a small KL, PPO's clipped objective, and runs with and without clipping.",
  alternates: { canonical: "/study/rl/" },
};

export default function RlStudyPage() {
  return <RlPage />;
}
