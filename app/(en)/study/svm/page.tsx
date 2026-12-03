import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/svm.json";
import { SvmPage } from "@/components/study/svm-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "가장 넓은 길을 내는 분류기: SVM과 kernel",
  description: lesson.intro,
  alternates: { canonical: "/study/svm/" },
};

export default function SvmStudyPage() {
  return <SvmPage />;
}
