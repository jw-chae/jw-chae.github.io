import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/resnet50.json";
import { ResNet50Page } from "@/components/study/resnet50-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "ResNet-50은 어떻게 50층을 쌓았나",
  description: lesson.intro,
  alternates: { canonical: "/study/resnet50/" },
};

export default function ResNetStudyPage() {
  return <ResNet50Page />;
}
