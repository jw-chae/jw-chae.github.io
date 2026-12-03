import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/generative.json";
import { GenPage } from "@/components/study/gen-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "Latent diffusion에서 Sora까지: 이미지·영상 생성 모델의 구조",
  description: lesson.intro,
  alternates: { canonical: "/study/generative/" },
};

export default function GenerativeStudyPage() {
  return <GenPage />;
}
