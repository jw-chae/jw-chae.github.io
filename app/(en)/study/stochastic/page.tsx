import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/stochastic.json";
import { StoPage } from "@/components/study/sto-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "잡음이 쌓이면 무엇이 되나: Markov chain에서 SDE까지",
  description: lesson.intro,
  alternates: { canonical: "/study/stochastic/" },
};

export default function StochasticStudyPage() {
  return <StoPage />;
}
