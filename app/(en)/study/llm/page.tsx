import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/llm.json";
import { LlmPage } from "@/components/study/llm-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "LLM은 어떻게 글을 쓰나",
  description: lesson.intro,
  alternates: { canonical: "/study/llm/" },
};

export default function LlmStudyPage() {
  return <LlmPage />;
}
