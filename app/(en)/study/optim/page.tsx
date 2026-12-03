import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/optim.json";
import { OptPage } from "@/components/study/opt-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "학습은 어떻게 바닥을 찾나: gradient descent와 수렴",
  description: lesson.intro,
  alternates: { canonical: "/study/optim/" },
};

export default function OptimStudyPage() {
  return <OptPage />;
}
