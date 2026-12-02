import type { Metadata } from "next";
import { BoundPage } from "@/components/study/bound-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "본 적 없는 데이터에서도 맞을까: 일반화 오차 한계",
  description: "Statistical learning theory study notes with interactive figures on one 20-point cat/dog set in the plane and one 15-point curve: training error against true risk for a line you drag, Hoeffding's inequality checked by resampling test sets, the multiple-comparisons trap and the union bound's log|H| term on coin-flip labels, shattering three and four points with lines, the growth function against 2^n, Rademacher complexity as fitting random signs, the polynomial U-curve split into bias and variance, a wide net that memorises coin labels, double descent and the minimum-norm interpolant, a margin band and a PAC-Bayes posterior over the line's angle, and four bounds read side by side on forty training sets.",
  alternates: { canonical: "/study/generalization/" },
};

export default function GeneralizationStudyPage() {
  return <BoundPage />;
}
