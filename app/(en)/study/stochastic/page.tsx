import type { Metadata } from "next";
import { StoPage } from "@/components/study/sto-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "잡음이 쌓이면 무엇이 되나: Markov chain에서 SDE까지",
  description: "Stochastic-process study notes with interactive figures on particles along a line: a three-spot Markov chain with an editable transition matrix and its mixing rate, random walks whose spread grows like the square root of n, the Brownian limit and quadratic variation, Euler–Maruyama and the Ornstein–Uhlenbeck process that turns a two-bump density into Gaussian noise, Itô's lemma and its extra curvature term, the Fokker–Planck equation and its stationary balance, Langevin sampling with the score and its slow mixing between separated modes, SGLD, and the reverse-time SDE and probability flow ODE that bring noise back to the data.",
  alternates: { canonical: "/study/stochastic/" },
};

export default function StochasticStudyPage() {
  return <StoPage />;
}
