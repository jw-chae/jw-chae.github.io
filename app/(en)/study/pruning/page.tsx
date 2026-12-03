import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/pruning.json";
import { PrunePage } from "@/components/study/prune-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "가중치를 0으로: 가지치기, 그리고 증류·양자화와 무엇이 다른가",
  description: lesson.intro,
  alternates: { canonical: "/study/pruning/" },
};

export default function PruningStudyPage() {
  return <PrunePage />;
}
