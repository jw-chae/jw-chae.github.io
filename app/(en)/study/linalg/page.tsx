import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/linalg.json";
import { LinalgPage } from "@/components/study/la-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "신경망은 왜 행렬 곱인가: 벡터, 내적, 랭크, SVD",
  description: lesson.intro,
  alternates: { canonical: "/study/linalg/" },
};

export default function LinalgStudyPage() {
  return <LinalgPage />;
}
