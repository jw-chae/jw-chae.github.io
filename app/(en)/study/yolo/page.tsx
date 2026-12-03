import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/yolo.json";
import { YoloPage } from "@/components/study/yolo-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "실시간 검출은 어떻게 빨라졌나: YOLO에서 YOLOv10까지",
  description: lesson.intro,
  alternates: { canonical: "/study/yolo/" },
};

export default function YoloStudyPage() {
  return <YoloPage />;
}
