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

export default function AnomalyStudyPage() {
  return <ChapterPage slug={chapter.slug} lesson={lesson} />;
}
