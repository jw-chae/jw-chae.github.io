import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/reparam.json";
import { RepPage } from "@/components/study/rep-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "학습할 때와 쓸 때 모양이 다른 모델: RepVGG에서 LSNet까지",
  description: lesson.intro,
  alternates: { canonical: "/study/reparam/" },
};

export default function ReparamStudyPage() {
  return <RepPage />;
}
