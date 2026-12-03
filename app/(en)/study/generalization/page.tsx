import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/generalization.json";
import { BoundPage } from "@/components/study/bound-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "본 적 없는 데이터에서도 맞을까: 일반화 오차 한계",
  description: lesson.intro,
  alternates: { canonical: "/study/generalization/" },
};

export default function GeneralizationStudyPage() {
  return <BoundPage />;
}
