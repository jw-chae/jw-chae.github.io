import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/skip.json";
import { SkipPage } from "@/components/study/skip-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "매번 다 계산하지 않기: MoE와 diffusion 캐싱",
  description: lesson.intro,
  alternates: { canonical: "/study/skip/" },
};

export default function SkipStudyPage() {
  return <SkipPage />;
}
