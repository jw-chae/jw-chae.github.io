import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/diffusion.json";
import { DiffusionPage } from "@/components/study/diff-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "Diffusion 모델은 어떻게 그림을 만드나",
  description: lesson.intro,
  alternates: { canonical: "/study/diffusion/" },
};

export default function DiffusionStudyPage() {
  return <DiffusionPage />;
}
