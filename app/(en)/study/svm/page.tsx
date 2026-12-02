import type { Metadata } from "next";
import { SvmPage } from "@/components/study/svm-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "가장 넓은 길을 내는 분류기: SVM과 kernel",
  description: "Support vector machine study notes with interactive figures on one cookie inspection line: the perceptron stopping at whichever separating line its visiting order reaches, the widest street and its support vectors, soft margin and the price C, hinge against logistic loss, the dual solved pair by pair with SMO and why only the Gram matrix matters, lifting a ring of defects onto a paraboloid, the kernel trick, the RBF width from underfit to overfit, the classifier as a vote of similarities to stored support vectors, the n by n kernel matrix against one GPU, and the neural tangent kernel of a wide network that barely moves during training.",
  alternates: { canonical: "/study/svm/" },
};

export default function SvmStudyPage() {
  return <SvmPage />;
}
