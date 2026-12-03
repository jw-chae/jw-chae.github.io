import type { Metadata } from "next";
import lesson from "@/components/study/gukbap/unet.json";
import { UnetPage } from "@/components/study/unet-page";
import "../../../anomaly.css";
import "../../../study.css";

export const metadata: Metadata = {
  title: "U-Net은 왜 U자 모양인가",
  description: lesson.intro,
  alternates: { canonical: "/study/unet/" },
};

export default function UnetStudyPage() {
  return <UnetPage />;
}
