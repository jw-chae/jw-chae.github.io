import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/loss.json";
import { LossPage } from "@/components/study/loss-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "손실 함수는 왜 그 모양인가: cross-entropy에서 focal loss까지",
  description: lesson.intro,
  alternates: { canonical: "/study/loss/" },
};

export default function LossStudyPage() {
  return <LossPage />;
}
