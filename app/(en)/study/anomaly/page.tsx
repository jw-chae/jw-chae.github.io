import type { Metadata } from "next";
import { ChapterPage } from "@/components/study/chapter-page";
import { chapterBySlug } from "@/components/study/chapters";
import lesson from "@/components/study/gukbap/anomaly.json";
import "../../../anomaly.css";
import "../../../study.css";

const chapter = chapterBySlug("anomaly");

export const metadata: Metadata = {
  title: chapter.title,
  description: lesson.intro,
  alternates: { canonical: chapter.href },
};

const topics = {
  tokens: "패치와 특징 벡터",
  eligibility: "정상 후보 고르기",
  support: "흠집 주변의 정상 영역",
  memory: "메모리 뱅크와 대표 표본",
  routing: "비교할 집단 고르기",
  projection: "이웃으로 복원하기",
  consensus: "여러 기록의 의견 모으기",
  map: "한 장의 이상 점수",
} satisfies Record<keyof typeof lesson.sections, string>;

export default function AnomalyStudyPage() {
  return (
    <ChapterPage
      slug={chapter.slug}
      lesson={lesson}
      title={chapter.title}
      sub="뚝배기를 검사하는 카메라와 사진에서 특징을 뽑는 모델은 그대로 둔다. 정상으로 간주할 사진과 비교하는 법을 바꿔 가며 어느 그릇의 판정이 달라지는지 살펴보자."
      prologue={{
        title: "어떤 조건을 같게 두고 비교할까?",
        paragraphs: ["새 그릇의 흠집을 찾는 일과 정상 사진첩을 깨끗하게 만드는 일은 어디까지 함께 갈까? 각 절 끝의 링크를 따라가면 영문 연구 페이지에서 해당 단계를 실험해 볼 수 있다."],
        timeline: [],
      }}
      sections={Object.entries(topics).map(([id, kicker], i) => ({
        id, kicker, num: String(i + 1).padStart(2, "0"), researchHref: "/anomaly/#" + id,
      }))}
      scenes={{}}
      doubts={{}}
    />
  );
}
