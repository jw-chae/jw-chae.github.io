import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/tokens.json";
import { TokensPage } from "@/components/study/tok-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "토큰을 덜 쓰면 얼마나 빨라지나: 가지치기와 합치기",
  description: lesson.intro,
  alternates: { canonical: "/study/tokens/" },
};

export default function TokensStudyPage() {
  return <TokensPage />;
}
