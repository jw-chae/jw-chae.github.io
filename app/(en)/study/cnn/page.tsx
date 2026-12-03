import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/cnn.json";
import { CnnPage } from "@/components/study/cnn-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "CNN은 어떻게 이미지를 보는가",
  description: lesson.intro,
  alternates: { canonical: "/study/cnn/" },
};

export default function CnnStudyPage() {
  return <CnnPage />;
}
