import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/causal.json";
import { CausalPage } from "@/components/study/causal-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "상관은 언제 인과가 되나: potential outcome, 인과 그래프, do-operator",
  description: lesson.intro,
  alternates: { canonical: "/study/causal/" },
};

export default function CausalStudyPage() {
  return <CausalPage />;
}
