/** Registry of study chapters: drives the index page, the per-chapter kicker, and prev/next links. */

/** One section tells a three-part story, then points at the figure and hands over to the next question. */
export type StudySection = {
  id: string;
  num: string;
  kicker: string;
  question: string;
  story?: {
    origin: string[];
    need: string[];
    how: string[];
  };
  gist?: string[];                          // the answer in plain words and a picture, before any numbers
  lead?: string[];                          // walk form: where the reader stands before the first step
  walk?: { q: string; a: string[] }[];      // walk form: each answer raises the next question
  analogy?: string;
  formula?: string;      // LaTeX, newline = 

  symbols?: string[];    // each symbol of the formula tied back to the scene
  fine?: string[];       // what the figure simplified, said once and folded away
  essay?: { p?: string[]; fig?: string }[];   // essay form: short narration and full-width figures, in reading order
  takeaway: string;
  see?: string;
  bridge: string;
};

export type Prologue = {
  title: string;
  paragraphs: string[];
  timeline: { year: string; text: string }[];
};

export type Chapter = {
  slug: string;
  num: string;
  era: string;           // 개념이 등장한 해
  title: string;
  desc: string;
  href: string;
  tags: string[];
  figures: number;       // 직접 만져 볼 수 있는 그림 수 (0이면 표시하지 않음)
  external?: boolean;    // Study 밖의 페이지로 나가는 항목
};

export const chapters: Chapter[] = [
  {
    slug: "linalg", num: "01", era: "기초", title: "신경망은 왜 행렬 곱인가: 벡터, 내적, 랭크, SVD",
    desc: "곱빼기가 왜 2등일까?",
    href: "/study/linalg/", tags: ["vector", "matrix", "SVD"], figures: 17,
  },
  {
    slug: "probability", num: "02", era: "기초", title: "모델은 왜 확률을 내놓나: 분포, 베이즈, 최대우도",
    desc: "빨간 국물만 보고 매운맛을 맞힐 수 있을까?",
    href: "/study/probability/", tags: ["probability", "Bayes", "likelihood"], figures: 17,
  },
  {
    slug: "loss", num: "03", era: "기초", title: "손실 함수는 왜 그 모양인가: cross-entropy에서 focal loss까지",
    desc: "둘 다 주문을 틀렸는데 벌점도 같아야 할까?",
    href: "/study/loss/", tags: ["cross-entropy", "MSE", "focal loss"], figures: 14,
  },
  {
    slug: "optim", num: "04", era: "기초", title: "학습은 어떻게 바닥을 찾나: gradient descent와 수렴",
    desc: "소금을 얼마나 더 넣을까?",
    href: "/study/optim/", tags: ["gradient descent", "condition number", "SGD"], figures: 18,
  },
  {
    slug: "stochastic", num: "05", era: "기초", title: "잡음이 쌓이면 무엇이 되나: Markov chain에서 SDE까지",
    desc: "한 국자씩 뜰 때 생기는 오차는 어디로 갈까?",
    href: "/study/stochastic/", tags: ["Markov chain", "SDE", "Langevin"], figures: 17,
  },
  {
    slug: "generalization", num: "06", era: "기초", title: "본 적 없는 데이터에서도 맞을까: 일반화 오차 한계",
    desc: "단골 백 명을 다 맞혔는데 왜 새 손님 앞에서 틀릴까?",
    href: "/study/generalization/", tags: ["generalization bound", "VC dimension", "double descent"], figures: 18,
  },
  {
    slug: "trees", num: "07", era: "1984 · 2022", title: "표 앞에서는 왜 아직 트리가 이기나: 결정 트리에서 XGBoost, LightGBM까지",
    desc: "내일 몇 그릇 팔릴지 장부만 보고 맞혀 보자",
    href: "/study/trees/", tags: ["decision tree", "gradient boosting", "XGBoost"], figures: 18,
  },
  {
    slug: "svm", num: "08", era: "1992 · 1995", title: "가장 넓은 길을 내는 분류기: SVM과 kernel",
    desc: "싱거운 국과 짠 국 사이에 선을 어디에 그을까?",
    href: "/study/svm/", tags: ["SVM", "margin", "kernel trick"], figures: 15,
  },
  {
    slug: "causal", num: "09", era: "1974 · 2000", title: "상관은 언제 인과가 되나: potential outcome, 인과 그래프, do-operator",
    desc: "공짜 수육을 주면 손님이 다시 올까?",
    href: "/study/causal/", tags: ["potential outcome", "backdoor", "propensity score"], figures: 14,
  },
  {
    slug: "rl", num: "10", era: "1957 · 2017", title: "시행착오로 배우기: MDP에서 PPO까지",
    desc: "서른 번 손을 댔는데 별점은 딱 하나다",
    href: "/study/rl/", tags: ["MDP", "policy gradient", "PPO"], figures: 17,
  },
  {
    slug: "cnn", num: "11", era: "1989 · 2012", title: "CNN은 어떻게 이미지를 보는가",
    desc: "사진에서 뚝배기 테두리를 어떻게 찾을까?",
    href: "/study/cnn/", tags: ["convolution", "receptive field", "pooling"], figures: 12,
  },
  {
    slug: "resnet50", num: "12", era: "2015", title: "ResNet-50은 어떻게 layer 50개를 쌓았나",
    desc: "주방장 50명을 거치면 더 맛있어질까?",
    href: "/study/resnet50/", tags: ["bottleneck", "skip connection", "BatchNorm"], figures: 14,
  },
  {
    slug: "unet", num: "13", era: "2015", title: "U-Net은 왜 U자 모양인가",
    desc: "국밥 사진에서 파 한 조각만 오려 내자",
    href: "/study/unet/", tags: ["segmentation", "encoder-decoder", "skip connection"], figures: 15,
  },
  {
    slug: "transformer", num: "14", era: "2017", title: "Transformer는 어떻게 작동하는가",
    desc: "“두 번째 국밥만 파 빼고요”를 어떻게 읽을까?",
    href: "/study/transformer/", tags: ["self-attention", "positional encoding", "encoder-decoder"], figures: 14,
  },
  {
    slug: "gnn", num: "15", era: "2017 · 2019", title: "그래프 위의 신경망: message passing에서 GAT까지",
    desc: "어느 지점까지 재료 문제가 번질까?",
    href: "/study/gnn/", tags: ["message passing", "GCN", "GAT"], figures: 16,
  },
  {
    slug: "vit", num: "16", era: "2020 · 2023", title: "ViT는 사진을 어떻게 읽나",
    desc: "숟가락이 사진 세 조각에 걸치면 어떻게 될까?",
    href: "/study/vit/", tags: ["patch token", "DINOv2", "memory bank"], figures: 15,
  },
  {
    slug: "llm", num: "17", era: "2018 · 2022", title: "LLM은 어떻게 글을 쓰나",
    desc: "“국밥 한 그릇에 공깃밥은…” 다음에 무슨 말이 올까?",
    href: "/study/llm/", tags: ["next token", "BPE", "sampling"], figures: 11,
  },
  {
    slug: "rlhf", num: "18", era: "2017 · 2025", title: "LLM은 사람의 선호를 어떻게 배우나: RLHF, DPO, GRPO",
    desc: "손님은 왜 더 짧은 답을 골랐을까?",
    href: "/study/rlhf/", tags: ["RLHF", "DPO", "GRPO"], figures: 17,
  },
  {
    slug: "diffusion", num: "19", era: "2015 · 2020", title: "Diffusion 모델은 어떻게 그림을 만드나",
    desc: "신메뉴 사진 한 장을 새로 그려 보자",
    href: "/study/diffusion/", tags: ["DDPM", "denoising", "guidance"], figures: 13,
  },
  {
    slug: "generative", num: "20", era: "2021 · 2026", title: "Latent diffusion에서 Sora까지: 이미지·영상 생성 모델의 구조",
    desc: "국밥 사진 한 장에서 김이 피어오르는 영상까지",
    href: "/study/generative/", tags: ["latent", "DiT", "video"], figures: 18,
  },
  {
    slug: "lora", num: "21", era: "2021 · 2023", title: "LoRA는 거대 모델을 어떻게 싸게 고쳐 쓰나",
    desc: "본점 레시피 한 권으로 분점 열 곳을 운영하려면?",
    href: "/study/lora/", tags: ["행렬 기초", "low-rank", "QLoRA"], figures: 18,
  },
  {
    slug: "efficiency", num: "22", era: "기초", title: "빠른 모델은 무엇으로 재나",
    desc: "칼질을 반으로 줄였는데 왜 손님은 똑같이 기다릴까?",
    href: "/study/efficiency/", tags: ["FLOPs", "latency", "roofline"], figures: 14,
  },
  {
    slug: "reparam", num: "23", era: "2021 · 2025", title: "학습할 때와 쓸 때 모양이 다른 모델: RepVGG에서 LSNet까지",
    desc: "연습은 세 갈래로 하고 영업은 한 번에",
    href: "/study/reparam/", tags: ["re-parameterization", "RepViT", "LSNet"], figures: 13,
  },
  {
    slug: "yolo", num: "24", era: "2016 · 2024", title: "실시간 검출은 어떻게 빨라졌나: YOLO에서 YOLOv10까지",
    desc: "국밥 두 그릇을 놨는데 왜 여섯 그릇으로 셀까?",
    href: "/study/yolo/", tags: ["detection", "NMS", "YOLOv10"], figures: 12,
  },
  {
    slug: "detr", num: "25", era: "2020 · 2025", title: "NMS 없이 물체를 세는 법: DETR",
    desc: "직원 셋이 한 그릇씩 맡게 하려면?",
    href: "/study/detr/", tags: ["DETR", "set prediction", "Hungarian matching"], figures: 20,
  },
  {
    slug: "openvocab", num: "26", era: "2021 · 2025", title: "이름을 미리 정하지 않고 찾기: 열린 어휘 검출",
    desc: "오늘 처음 메뉴판에 올린 ‘들깨순대국’도 찾을 수 있을까?",
    href: "/study/openvocab/", tags: ["open vocabulary", "CLIP", "YOLOE"], figures: 12,
  },
  {
    slug: "vla", num: "27", era: "2022 · 2025", title: "VLA는 어떻게 말을 로봇의 움직임으로 바꾸나",
    desc: "“왼쪽 빈 그릇 좀 치워 줘”를 동작으로 바꾸기",
    href: "/study/vla/", tags: ["VLA", "action chunk", "flow matching"], figures: 14,
  },
  {
    slug: "tokens", num: "28", era: "2022 · 2025", title: "토큰을 덜 쓰면 얼마나 빨라지나: 가지치기와 합치기",
    desc: "흰 식탁보를 여덟 번이나 읽어야 할까?",
    href: "/study/tokens/", tags: ["token pruning", "token merging", "KV cache"], figures: 13,
  },
  {
    slug: "attention", num: "29", era: "2019 · 2024", title: "Attention은 왜 N²이고, 어떻게 줄이나",
    desc: "주문 백 줄이 서로 백 번씩 확인하면?",
    href: "/study/attention/", tags: ["attention", "FlashAttention", "linear attention"], figures: 13,
  },
  {
    slug: "compress", num: "30", era: "2015 · 2026", title: "큰 모델을 작게: 증류와 양자화",
    desc: "작은 분점에 본점 실력을 어떻게 옮길까?",
    href: "/study/compress/", tags: ["distillation", "quantization"], figures: 15,
  },
  {
    slug: "pruning", num: "31", era: "1989 · 2023", title: "가중치를 0으로: 가지치기, 그리고 증류·양자화와 무엇이 다른가",
    desc: "레시피 절반에 줄을 그었는데 왜 주방은 그대로 바쁠까?",
    href: "/study/pruning/", tags: ["pruning", "sparsity", "ResRep"], figures: 14,
  },
  {
    slug: "skip", num: "32", era: "2017 · 2026", title: "매번 다 계산하지 않기: MoE와 diffusion 캐싱",
    desc: "주문마다 전 직원을 다 불러야 할까?",
    href: "/study/skip/", tags: ["mixture of experts", "diffusion cache"], figures: 12,
  },
  {
    slug: "anomaly", num: "33", era: "지금", title: "정상 사진으로 흠집 찾기 · 메모리 기반 이상 탐지",
    desc: "멀쩡한 뚝배기만 보여 줬는데 금 간 곳을 찾을 수 있나?",
    href: "/study/anomaly/", tags: ["DINOv2", "memory bank"], figures: 0,
  },
];

export const chapterBySlug = (slug: string) => chapters.find((c) => c.slug === slug)!;

export function neighbors(slug: string): { prev?: Chapter; next?: Chapter } {
  const i = chapters.findIndex((c) => c.slug === slug);
  return { prev: i > 0 ? chapters[i - 1] : undefined, next: i < chapters.length - 1 ? chapters[i + 1] : undefined };
}

export const studyIndexCopy = {
  kicker: "Study",
  title: "국밥 한 그릇으로 배우는 AI",
  sub: "어제와 같은 비율로 양념을 넣었는데 왜 곱빼기가 덜 닮았다고 나올까? 국밥집에서 생긴 일로 시작해 숫자를 직접 바꿔 본다. 각 절을 펼치면 같은 계산이 사진과 신경망에서 어떻게 쓰이는지 그림과 수식으로 따라갈 수 있다. 마지막에는 한 가지 질문에 내 말로 답해 본다.",
  figures: "그림",
  read: "읽기",
  out: "연구 페이지로",
};

export const chapterLabels = {
  see: "그림에서 볼 것", takeaway: "한 줄로", toc: "이 챕터의 질문", prev: "이전 챕터", next: "다음 챕터", index: "챕터 목록",
  origin: "왜 나왔나", need: "왜 필요한가", how: "무엇을 어떻게 했나", analogy: "비유", gist: "핵심 직관", bridge: "다음 질문", doubts: "여기서 드는 의문",
  walkFold: "실제 숫자로 자세히 따라가기", symbolsFold: "수식 기호 풀이", fine: "그림에서 단순화한 것",
};
