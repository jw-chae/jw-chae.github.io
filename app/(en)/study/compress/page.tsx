import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/compress.json";
import { CmpPage } from "@/components/study/cmp-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "큰 모델을 작게: 증류와 양자화",
  description: lesson.intro,
  alternates: { canonical: "/study/compress/" },
};

export default function CompressStudyPage() {
  return <CmpPage />;
}
