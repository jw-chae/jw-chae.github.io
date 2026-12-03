import type { Metadata } from "next";
import { StudyIndex } from "@/components/study/study-index";
import "../../anomaly.css";
import "../../study.css";

export const metadata: Metadata = {
  title: "국밥 한 그릇으로 배우는 AI · Study",
  description: "국밥집의 주문과 조리 과정으로 선형대수부터 트랜스포머, 토큰 병합, 이상 탐지까지 배운다. 직접 계산하고 그림으로 확인하는 한국어 AI 공부 노트 33편.",
  alternates: { canonical: "/study/" },
};

export default function StudyPage() {
  return <StudyIndex />;
}
