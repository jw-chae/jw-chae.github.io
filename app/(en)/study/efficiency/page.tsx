import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/efficiency.json";
import { EfficiencyPage } from "@/components/study/eff-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "빠른 모델은 무엇으로 재나",
  description: lesson.intro,
  alternates: { canonical: "/study/efficiency/" },
};

export default function EfficiencyStudyPage() {
  return <EfficiencyPage />;
}
