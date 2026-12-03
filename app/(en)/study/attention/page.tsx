import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/attention.json";
import { AttentionPage } from "@/components/study/attn-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "Attention은 왜 N²이고, 어떻게 줄이나",
  description: lesson.intro,
  alternates: { canonical: "/study/attention/" },
};

export default function AttentionStudyPage() {
  return <AttentionPage />;
}
