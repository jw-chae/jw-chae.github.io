import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/probability.json";
import { ProbPage } from "@/components/study/prob-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "모델은 왜 확률을 내놓나: 분포, 베이즈, 최대우도",
  description: lesson.intro,
  alternates: { canonical: "/study/probability/" },
};

export default function ProbabilityStudyPage() {
  return <ProbPage />;
}
