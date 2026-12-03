import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/detr.json";
import { DetrPage } from "@/components/study/detr-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "NMS 없이 물체를 세는 법: DETR",
  description: lesson.intro,
  alternates: { canonical: "/study/detr/" },
};

export default function DetrStudyPage() {
  return <DetrPage />;
}
