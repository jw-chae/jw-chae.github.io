import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/rlhf.json";
import { RlhfPage } from "@/components/study/rlhf-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "LLM은 사람의 선호를 어떻게 배우나: RLHF, DPO, GRPO",
  description: lesson.intro,
  alternates: { canonical: "/study/rlhf/" },
};

export default function RlhfStudyPage() {
  return <RlhfPage />;
}
