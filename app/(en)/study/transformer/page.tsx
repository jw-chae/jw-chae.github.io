import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/transformer.json";
import { TransformerPage } from "@/components/study/transformer-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "Transformer는 어떻게 작동하는가",
  description: lesson.intro,
  alternates: { canonical: "/study/transformer/" },
};

export default function TransformerStudyPage() {
  return <TransformerPage />;
}
