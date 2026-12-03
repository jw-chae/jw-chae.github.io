import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/vla.json";
import { VlaPage } from "@/components/study/vla-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "VLA는 어떻게 말을 로봇의 움직임으로 바꾸나",
  description: lesson.intro,
  alternates: { canonical: "/study/vla/" },
};

export default function VlaStudyPage() {
  return <VlaPage />;
}
