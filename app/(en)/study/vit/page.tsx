import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/vit.json";
import { VitPage } from "@/components/study/vit-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "ViT는 사진을 어떻게 읽나",
  description: lesson.intro,
  alternates: { canonical: "/study/vit/" },
};

export default function VitStudyPage() {
  return <VitPage />;
}
