import type { MetadataRoute } from "next";

const base = "https://jw-chae.github.io";
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    { en: "/", zh: "/zh/" },
    { en: "/publications/", zh: "/zh/publications/" },
    { en: "/cv/", zh: "/zh/cv/" },
    { en: "/anomaly/", zh: "/zh/anomaly/" },
    { en: "/projects/", zh: "/zh/projects/" },
  ];

  const koOnly = ["/study/", "/study/linalg/", "/study/probability/", "/study/loss/", "/study/optim/", "/study/stochastic/", "/study/generalization/", "/study/trees/", "/study/svm/", "/study/causal/", "/study/rl/", "/study/cnn/", "/study/resnet50/", "/study/unet/", "/study/transformer/", "/study/gnn/", "/study/vit/", "/study/llm/", "/study/rlhf/", "/study/diffusion/", "/study/generative/", "/study/lora/", "/study/efficiency/", "/study/reparam/", "/study/yolo/", "/study/detr/", "/study/openvocab/", "/study/vla/", "/study/tokens/", "/study/attention/", "/study/compress/", "/study/pruning/", "/study/skip/", "/study/anomaly/"].map((url) => ({
    url: `${base}${url}`,
    lastModified: new Date("2026-12-03"),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return koOnly.concat(routes.flatMap(({ en, zh }) => [
    {
      url: `${base}${en}`,
      lastModified: new Date("2026-08-24"),
      changeFrequency: "monthly" as const,
      priority: en === "/" ? 1 : 0.8,
      alternates: { languages: { en: `${base}${en}`, "zh-CN": `${base}${zh}` } },
    },
    {
      url: `${base}${zh}`,
      lastModified: new Date("2026-08-24"),
      changeFrequency: "monthly" as const,
      priority: zh === "/zh/" ? 0.9 : 0.7,
      alternates: { languages: { en: `${base}${en}`, "zh-CN": `${base}${zh}` } },
    },
  ]));
}
