import type { Metadata } from "next";
import { GnnPage } from "@/components/study/gnn-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "그래프 위의 신경망: message passing에서 GAT까지",
  description: "Graph neural network study notes with interactive figures on Zachary's karate club (34 members, 78 friendships, the club split in two): the adjacency matrix and why renumbering the members breaks a matrix-reading MLP but not a neighbour rule, message passing that spreads the two leaders' evidence one hop per round, sum, mean and max aggregation, GCN's symmetric normalization and a GCN trained here from two labels, oversmoothing as repeated multiplication by Â and its eigenvalues, a GAT trained here and its attention weights, Weisfeiler-Lehman colour refinement and the multisets that mean and max confuse, GraphSAGE neighbour sampling, a readout over ethanol and dimethyl ether, and the Transformer as attention on the complete graph with positions from the graph's eigenvectors.",
  alternates: { canonical: "/study/gnn/" },
};

export default function GnnStudyPage() {
  return <GnnPage />;
}
