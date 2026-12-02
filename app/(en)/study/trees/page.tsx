import type { Metadata } from "next";
import { TreePage } from "@/components/study/tree-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "표 앞에서는 왜 아직 트리가 이기나: 결정 트리에서 XGBoost, LightGBM까지",
  description: "Decision tree and gradient boosting study notes with interactive figures on one small table of apartment sales: dragging a split threshold and watching Gini and gain, impurity as a concave curve and gain as its chord gap, depth against train and test accuracy, CART cost-complexity pruning as lines R(T) + alpha|T|, bootstrap resampling and the bagging and random forest variance floor rho sigma squared, AdaBoost reweighting, gradient boosting as fitting residuals and as gradient descent in prediction space, shrinkage, the XGBoost leaf weight -G/(H+lambda) and split gain with gamma, LightGBM histogram bins, GOSS and leaf-wise growth, and why trees still beat smooth, rotation-invariant learners on tabular data.",
  alternates: { canonical: "/study/trees/" },
};

export default function TreesStudyPage() {
  return <TreePage />;
}
