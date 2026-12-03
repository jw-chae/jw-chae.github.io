import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/openvocab.json";
import { OpenVocabPage } from "@/components/study/ov-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "이름을 미리 정하지 않고 찾기: 열린 어휘 검출",
  description: lesson.intro,
  alternates: { canonical: "/study/openvocab/" },
};

export default function OpenVocabStudyPage() {
  return <OpenVocabPage />;
}
