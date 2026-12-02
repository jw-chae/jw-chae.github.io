import type { Metadata } from "next";
import { OptPage } from "@/components/study/opt-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "학습은 어떻게 바닥을 찾나: gradient descent와 수렴",
  description: "Optimization study notes with interactive figures on one running example, a line fitted to eight kittens' weights: the loss landscape over slope and intercept seen from above and from the side, the gradient as the steepest direction and the Taylor expansion along a line, the quadratic upper bound behind the 1/L step and the 2/L divergence threshold, convexity and the two-line proof of the linear rate, how the units of one feature set the condition number and the zig-zag, per-kitten gradients and the SGD noise floor with a decaying step, heavy-ball and Nesterov momentum, Adam's per-coordinate step size, a two-layer model's saddle point and ReLU plateau, and how to read a convergence theorem, ending on the gap between the training bottom and new data.",
  alternates: { canonical: "/study/optim/" },
};

export default function OptimStudyPage() {
  return <OptPage />;
}
