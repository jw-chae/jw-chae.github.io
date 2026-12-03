import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/lora.json";
import { LoraPage } from "@/components/study/lora-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "LoRA는 거대 모델을 어떻게 싸게 고쳐 쓰나",
  description: lesson.intro,
  alternates: { canonical: "/study/lora/" },
};

export default function LoraStudyPage() {
  return <LoraPage />;
}
