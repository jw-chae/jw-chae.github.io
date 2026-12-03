import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/gnn.json";
import { GnnPage } from "@/components/study/gnn-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "그래프 위의 신경망: message passing에서 GAT까지",
  description: lesson.intro,
  alternates: { canonical: "/study/gnn/" },
};

export default function GnnStudyPage() {
  return <GnnPage />;
}
