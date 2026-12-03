import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/trees.json";
import { TreePage } from "@/components/study/tree-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "표 앞에서는 왜 아직 트리가 이기나: 결정 트리에서 XGBoost, LightGBM까지",
  description: lesson.intro,
  alternates: { canonical: "/study/trees/" },
};

export default function TreesStudyPage() {
  return <TreePage />;
}
