import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/rl.json";
import { RlPage } from "@/components/study/rl-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "시행착오로 배우기: MDP에서 PPO까지",
  description: lesson.intro,
  alternates: { canonical: "/study/rl/" },
};

export default function RlStudyPage() {
  return <RlPage />;
}
