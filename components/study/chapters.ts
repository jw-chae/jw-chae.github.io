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
    desc: "고양이 머리 그림을 숫자 표로 놓고 파란 눈 한 칸을 벡터로 따라간다. 두 칸을 비교하는 내적과 코사인, layer 하나인 행렬 곱, layer가 보지 못하는 방향(null space)을 세는 rank, 그림을 rank-1 성분 몇 개로 다시 쌓는 SVD와 가장 크게 퍼진 방향을 찾는 PCA까지.",
    href: "/study/linalg/", tags: ["vector", "matrix", "SVD"], figures: 17,
  },
  {
    slug: "probability", num: "02", era: "기초", title: "모델은 왜 확률을 내놓나: 분포, 베이즈, 최대우도",
    desc: "고양이 그림을 256칸으로 나누고 어두운 칸 하나를 집는다. 어둡다는 것만 알 때 귀일 확률은 얼마인지에서 출발해 softmax, 조건부 확률과 베이즈, 평균과 분산, 가우시안과 최대우도, cross-entropy와 KL까지 같은 칸들 위에서 센다.",
    href: "/study/probability/", tags: ["probability", "Bayes", "likelihood"], figures: 17,
  },
  {
    slug: "loss", num: "03", era: "기초", title: "손실 함수는 왜 그 모양인가: cross-entropy에서 focal loss까지",
    desc: "고양이와 컵 그림 한 장에서 고양이의 클래스와 bounding box가 loss에 보태는 숫자와 그 기울기를 따라간다. cross-entropy가 왜 negative log-likelihood이고 틀린 답을 세게 미는지, 정답이 잘못 적혔을 때의 Huber, 배경 anchor 12만 개를 상대하는 focal loss, label smoothing, 짝으로 배우는 triplet loss, 여러 loss 더하기까지.",
    href: "/study/loss/", tags: ["cross-entropy", "MSE", "focal loss"], figures: 14,
  },
  {
    slug: "optim", num: "04", era: "기초", title: "학습은 어떻게 바닥을 찾나: gradient descent와 수렴",
    desc: "새끼 고양이 여덟 마리에 직선 하나를 긋는 loss 지형 위에서 gradient와 Hessian이 한 점에서 무엇을 알려 주는지, learning rate가 왜 2/L을 넘으면 터지는지, 볼록성과 condition number가 수렴 속도를 어떻게 정하는지 끌어 보며 따라간다. SGD의 noise floor와 줄어드는 learning rate, momentum과 Adam, layer 두 개짜리 모델의 saddle point를 지나, 논문의 수렴 정리 O(1/√T)를 가정, 막는 양, 속도로 나눠 읽는다.",
    href: "/study/optim/", tags: ["gradient descent", "condition number", "SGD"], figures: 18,
  },
  {
    slug: "stochastic", num: "05", era: "기초", title: "잡음이 쌓이면 무엇이 되나: Markov chain에서 SDE까지",
    desc: "직선 위의 입자들을 세 자리 사이에서 뛰게 하는 데서 출발해 동전 걷기, Brownian motion, SDE로 넘어간다. Itô 공식의 곡률 항, 밀도가 따르는 Fokker–Planck 식, score만으로 표본을 뽑는 Langevin과 그 한계를 같은 입자 구름 위에서 따라가고, 잡음에서 출발한 입자들이 reverse SDE로 30 대 70 두 봉우리에 정확히 내려앉는 데까지 간다.",
    href: "/study/stochastic/", tags: ["Markov chain", "SDE", "Langevin"], figures: 17,
  },
  {
    slug: "generalization", num: "06", era: "기초", title: "본 적 없는 데이터에서도 맞을까: 일반화 오차 한계",
    desc: "평면 위의 고양이와 개 점 20개, 곡선 위의 점 15개로 훈련 오차가 진짜 오차를 얼마나 속이는지 직접 잰다. 미리 정한 직선 하나의 Hoeffding, 후보를 고를 때의 union bound, 직선이 점 3개는 shatter하고 4개는 못 하는 VC dimension, 무작위 부호를 맞히는 Rademacher complexity를 거쳐, 무작위 라벨을 외우는 딥넷과 double descent, margin과 PAC-Bayes, 그리고 논문의 bound를 읽는 법까지.",
    href: "/study/generalization/", tags: ["generalization bound", "VC dimension", "double descent"], figures: 18,
  },
  {
    slug: "trees", num: "07", era: "1984 · 2022", title: "표 앞에서는 왜 아직 트리가 이기나: 결정 트리에서 XGBoost, LightGBM까지",
    desc: "아파트 거래 30건을 예/아니오 질문으로 쪼개며 Gini와 gain, 깊이와 가지치기를 손으로 따라간다. 흔들리는 트리를 평균 내는 random forest, 틀린 집에 무게를 싣는 AdaBoost, 잔차를 맞히는 gradient boosting을 지나 XGBoost의 −G/(H+λ)와 LightGBM의 histogram, GOSS, leaf-wise까지. 마지막에는 매끈하고 회전에 무관한 학습기가 왜 표 앞에서 트리에 지는지 직접 실험한다.",
    href: "/study/trees/", tags: ["decision tree", "gradient boosting", "XGBoost"], figures: 18,
  },
  {
    slug: "svm", num: "08", era: "1992 · 1995", title: "가장 넓은 길을 내는 분류기: SVM과 kernel",
    desc: "쿠키 공장 검사대에서 탄 쿠키를 가르는 직선 하나로 시작한다. perceptron이 보는 순서마다 다른 선에서 멈추는 걸 보고, 가장 넓은 길과 가장자리의 support vector, 선을 넘어온 쿠키에 벌점을 매기는 soft margin과 hinge loss, 쿠키끼리의 내적만 보는 dual을 따라간다. 사방에서 나오는 불량을 kernel로 들어 올려 가르고, RBF의 γ, 닮음의 투표, n² 표와 neural tangent kernel까지.",
    href: "/study/svm/", tags: ["SVM", "margin", "kernel trick"], figures: 15,
  },
  {
    slug: "causal", num: "09", era: "1974 · 2000", title: "상관은 언제 인과가 되나: potential outcome, 인과 그래프, do-operator",
    desc: "신장 결석 환자 700명의 표 하나가 합치면 B 수술이, 돌 크기로 나누면 A 수술이 낫다고 말한다. 환자마다 일어났을 두 결과를 적는 potential outcome과 무엇이 무엇을 일으키는지 적는 인과 그래프로, 동전 던지기, backdoor adjustment, propensity score 가중치가 각각 '개입하면 어떻게 될까'를 데이터에서 어떻게 계산하는지 따라간다. 병원 안에서만 생기는 collider bias와 배경을 외우는 분류기까지.",
    href: "/study/causal/", tags: ["potential outcome", "backdoor", "propensity score"], figures: 14,
  },
  {
    slug: "rl", num: "10", era: "1957 · 2017", title: "시행착오로 배우기: MDP에서 PPO까지",
    desc: "계단 바로 앞에 충전기가 놓인 5×5 바닥에서, 바퀴가 미끄러지는 로봇 청소기에게 점수만 주고 길을 가르친다. value가 충전기에서부터 번져 나오는 value iteration, 경험만으로 Q 표를 채우는 Q-learning, 들쭉날쭉한 REINFORCE와 그 흔들림을 줄이는 baseline과 actor-critic, 그리고 한 걸음을 KL과 clip으로 묶는 TRPO와 PPO까지 같은 바닥 위에서 계산한다.",
    href: "/study/rl/", tags: ["MDP", "policy gradient", "PPO"], figures: 17,
  },
  {
    slug: "cnn", num: "11", era: "1989 · 2012", title: "CNN은 어떻게 이미지를 보는가",
    desc: "컴퓨터에게 사진은 숫자 15만 개일 뿐이다. 고양이가 한 뼘만 옮겨 가도 숫자가 전부 바뀐다. 뇌의 시각 세포에서 실마리를 얻어, 작은 돋보기 하나로 사진 전체를 훑는 구조가 나오기까지.",
    href: "/study/cnn/", tags: ["convolution", "receptive field", "pooling"], figures: 12,
  },
  {
    slug: "resnet50", num: "12", era: "2015", title: "ResNet-50은 어떻게 layer 50개를 쌓았나",
    desc: "깊게 쌓을수록 좋다고 믿었는데, layer 56개짜리 망이 20개짜리보다 못했다. \"아무것도 하지 않기\"를 기본값으로 만든 선 하나가 그 문제를 풀었다. 그 설계도를 처음부터 읽는다.",
    href: "/study/resnet50/", tags: ["bottleneck", "skip connection", "BatchNorm"], figures: 14,
  },
  {
    slug: "unet", num: "13", era: "2015", title: "U-Net은 왜 U자 모양인가",
    desc: "답이 한 단어가 아니라 그림이어야 할 때. 넓게 보면 경계가 뭉개지고 좁게 보면 잡음에 속는다. 줄였다가 키우고, 그 사이를 skip connection으로 이어 둘 다 얻는다.",
    href: "/study/unet/", tags: ["segmentation", "encoder-decoder", "skip connection"], figures: 15,
  },
  {
    slug: "transformer", num: "14", era: "2017", title: "Transformer는 어떻게 작동하는가",
    desc: "한 단어씩 차례로 읽던 기계는 앞 내용을 잊었고 느렸다. 차례를 버리고 모든 토큰이 서로를 한 번에 보게 한 구조를, 단어를 숫자로 바꾸는 데서부터 마지막에 단어가 나오는 곳까지 부품 하나씩 조립한다.",
    href: "/study/transformer/", tags: ["self-attention", "positional encoding", "encoder-decoder"], figures: 14,
  },
  {
    slug: "gnn", num: "15", era: "2017 · 2019", title: "그래프 위의 신경망: message passing에서 GAT까지",
    desc: "34명짜리 가라테 클럽이 둘로 쪼개졌다. 두 리더의 편만 알려 주고 친구 관계만으로 나머지 32명이 누구를 따라갔는지 맞힌다. 번호를 바꾸면 무너지는 MLP, 이웃의 말을 모으는 message passing, 여기서 직접 학습시킨 GCN과 GAT, layer를 쌓으면 모두가 같아지는 oversmoothing, WL test가 그은 한계, 그리고 mask를 걷은 GAT로서의 Transformer까지.",
    href: "/study/gnn/", tags: ["message passing", "GCN", "GAT"], figures: 16,
  },
  {
    slug: "vit", num: "16", era: "2020 · 2023", title: "ViT는 사진을 어떻게 읽나",
    desc: "문장을 위해 만든 구조에 사진을 잘라 넣었다. patch 토큰, [CLS] 토큰, 평면에서의 자리(position embedding), 라벨 없이 학습하는 DINO, 그리고 그 토큰으로 결함을 찾는 원리까지.",
    href: "/study/vit/", tags: ["patch token", "DINOv2", "memory bank"], figures: 15,
  },
  {
    slug: "llm", num: "17", era: "2018 · 2022", title: "LLM은 어떻게 글을 쓰나",
    desc: "다음에 올 토큰의 확률을 맞히는 놀이가 전부다. 토큰을 쪼개는 법, 번역기의 절반만 떼어 낸 구조, 확률에서 고르는 법, 그럴듯한 거짓말이 나오는 이유, 그리고 왜 거대해야 하는지.",
    href: "/study/llm/", tags: ["next token", "BPE", "sampling"], figures: 11,
  },
  {
    slug: "rlhf", num: "18", era: "2017 · 2025", title: "LLM은 사람의 선호를 어떻게 배우나: RLHF, DPO, GRPO",
    desc: "다음 토큰 맞히기로 배운 모델은 글을 흉내 낼 뿐 어느 답이 나은지는 모른다. 고양이 사료 질문 하나와 답 여섯 개로, 사람이 고른 쌍을 Bradley–Terry 점수로 바꾸는 reward model, 점수를 쫓되 SFT 모델에서 멀어지지 않게 하는 KL, 점수를 끝까지 올리면 진짜 선호가 꺾이는 reward hacking을 계산한다. 같은 장난감 위에서 PPO, DPO, GRPO를 직접 학습시켜 각자 무엇을 메모리에 올리고 어디에 도착하는지 비교하고, 정답 검사만으로 답이 길어지는 R1의 RL까지 간다.",
    href: "/study/rlhf/", tags: ["RLHF", "DPO", "GRPO"], figures: 17,
  },
  {
    slug: "diffusion", num: "19", era: "2015 · 2020", title: "Diffusion 모델은 어떻게 그림을 만드나",
    desc: "그림을 망가뜨리기는 쉽고 되살리기는 어렵다. 가우시안 잡음을 조금씩 섞는 길을 정해 두고, 그 길을 한 step씩 거꾸로 걷는 법을 배운다. 신경망이 무엇을 받아 무엇을 맞히는지, 그 답으로 어떻게 그림에 도착하고 원하는 그림을 시키는지 점 하나로 따라간다.",
    href: "/study/diffusion/", tags: ["DDPM", "denoising", "guidance"], figures: 13,
  },
  {
    slug: "generative", num: "20", era: "2021 · 2026", title: "Latent diffusion에서 Sora까지: 이미지·영상 생성 모델의 구조",
    desc: "2020년의 diffusion에서 나노바나나, GPT Image 2, Sora까지는 부품을 다섯 번쯤 갈아 끼운 거리다. 압축된 공간, Transformer, 직선 길, 글을 읽는 눈, 그리고 LLM이 직접 그리는 것. 영상은 거기에 시간 축을 더한다.",
    href: "/study/generative/", tags: ["latent", "DiT", "video"], figures: 18,
  },
  {
    slug: "lora", num: "21", era: "2021 · 2023", title: "LoRA는 거대 모델을 어떻게 싸게 고쳐 쓰나",
    desc: "모델이 너무 커져서 내 일에 맞게 고쳐 쓸 수가 없게 됐다. 모델은 한 글자도 고치지 않고, 바뀌어야 할 양만 작은 행렬 두 개로 적어 덧붙인다. 행렬과 rank의 기초부터 시작해 merge와 QLoRA까지.",
    href: "/study/lora/", tags: ["행렬 기초", "low-rank", "QLoRA"], figures: 18,
  },
  {
    slug: "efficiency", num: "22", era: "기초", title: "빠른 모델은 무엇으로 재나",
    desc: "파라미터 수, FLOPs, memory traffic, latency, throughput은 서로 다른 숫자이고 자주 어긋난다. ResNet-50의 3×3 conv 하나를 직접 세고 설명을 위해 손으로 정한 장치에서 시간을 계산한 뒤, 곱셈이 적은데 느린 경우가 왜 생기는지 따라간다. 그 말로 RepViT와 YOLOv10의 표를 읽는다.",
    href: "/study/efficiency/", tags: ["FLOPs", "latency", "roofline"], figures: 14,
  },
  {
    slug: "reparam", num: "23", era: "2021 · 2025", title: "학습할 때와 쓸 때 모양이 다른 모델: RepVGG에서 LSNet까지",
    desc: "학습할 때는 branch가 셋인 블록이 배우고, 추론할 때는 그것을 3×3 conv 하나로 바꿔 돌린다. 세 branch와 BatchNorm을 kernel 하나로 접는 계산을 손으로 한 뒤, RepVGG가 왜 빨라지는지(FLOPs가 아니라 memory traffic)와 왜 굳이 branch로 학습하는지를 읽는다. RepViT와 PBConv, 합치기가 멈추는 LSNet은 짧게 본다.",
    href: "/study/reparam/", tags: ["re-parameterization", "RepViT", "LSNet"], figures: 13,
  },
  {
    slug: "yolo", num: "24", era: "2016 · 2024", title: "실시간 검출은 어떻게 빨라졌나: YOLO에서 YOLOv10까지",
    desc: "사진 한 장에서 물체 여럿의 bounding box와 클래스를 한 번에 낸다. 고양이와 컵이 있는 사진 한 장으로 cell 하나가 적는 숫자, IoU와 NMS를 손으로 계산하고, YOLOv10이 label assignment를 바꿔 NMS를 없앤 방법과 latency를 줄인 설계를 따라간다.",
    href: "/study/yolo/", tags: ["detection", "NMS", "YOLOv10"], figures: 12,
  },
  {
    slug: "detr", num: "25", era: "2020 · 2025", title: "NMS 없이 물체를 세는 법: DETR",
    desc: "정해진 개수의 슬롯에 답을 집합으로 적고, 물체가 없는 슬롯은 \"no object\"를 적는다. 고양이와 컵 그림 한 장으로 슬롯 하나가 토큰을 읽는 cross-attention, Hungarian matching, 슬롯끼리 중복을 줄이는 과정을 손으로 따라가고, Deformable DETR, DINO, RT-DETR과 정답 없는 새 환경의 FRANCK까지.",
    href: "/study/detr/", tags: ["DETR", "set prediction", "Hungarian matching"], figures: 20,
  },
  {
    slug: "openvocab", num: "26", era: "2021 · 2025", title: "이름을 미리 정하지 않고 찾기: 열린 어휘 검출",
    desc: "학습 때 정한 클래스만 찾던 검출기가 처음 받은 이름도 찾게 됐다. CLIP의 contrastive loss를 짝 세 개로 직접 학습시켜 보고, 그 비교를 cell마다 하는 YOLOE의 head와 visual prompt, prompt-free까지 같은 고양이 그림으로 따라간다. YOLO-World와 Grounding DINO는 마지막에 나란히 놓는다.",
    href: "/study/openvocab/", tags: ["open vocabulary", "CLIP", "YOLOE"], figures: 12,
  },
  {
    slug: "vla", num: "27", era: "2022 · 2025", title: "VLA는 어떻게 말을 로봇의 움직임으로 바꾸나",
    desc: "사진과 지시문을 받은 모델이 집게의 다음 0.1초를 숫자 몇 개로 낸다. 위에서 내려다본 탁자 하나의 꽃병 앞 갈림길에서, 사람의 시범을 MSE로 따라 하면 왜 꽃병으로 가는지 계산하고, RT-2와 OpenVLA의 action token, ACT의 action chunk, π0의 flow matching, FAST의 압축 토큰이 각각 어떻게 한쪽 길을 고르고 무엇을 잃는지 따라간다.",
    href: "/study/vla/", tags: ["VLA", "action chunk", "flow matching"], figures: 14,
  },
  {
    slug: "tokens", num: "28", era: "2022 · 2025", title: "토큰을 덜 쓰면 얼마나 빨라지나: 가지치기와 합치기",
    desc: "토큰 수를 반으로 줄이면 계산은 대개 반쯤 준다. 무엇을 버리고 무엇을 합칠지가 남는다. [CLS]가 보는 곳으로 고르는 법, 비슷한 토큰을 평균 내는 법, 영상을 장면 단위로 끊는 법, KV cache를 layer마다 다르게 줄이는 법.",
    href: "/study/tokens/", tags: ["token pruning", "token merging", "KV cache"], figures: 13,
  },
  {
    slug: "attention", num: "29", era: "2019 · 2024", title: "Attention은 왜 N²이고, 어떻게 줄이나",
    desc: "고양이 그림을 2048픽셀까지 키우면 점수 표가 계산과 메모리를 다 먹는다. 눈 patch 하나의 점수 한 행을 따라가며 FlashAttention, window attention, linear attention, GQA가 각각 무엇을 아끼고 무엇을 잃는지 센다.",
    href: "/study/attention/", tags: ["attention", "FlashAttention", "linear attention"], figures: 13,
  },
  {
    slug: "compress", num: "30", era: "2015 · 2026", title: "큰 모델을 작게: 증류와 양자화",
    desc: "큰 모델의 답을 작은 모델에게 베끼게 하는 증류, 숫자를 적는 비트를 줄이는 양자화. 고양이 사진 한 장의 세 확률에서 student가 라벨에 없는 무엇을 베끼는지, 가중치 하나가 float 값, 저장된 정수, 되돌린 값으로 어떻게 갈라지는지 계산하고 DINO-PCB, CAIT, Quantized Prompt로 간다.",
    href: "/study/compress/", tags: ["distillation", "quantization"], figures: 15,
  },
  {
    slug: "pruning", num: "31", era: "1989 · 2023", title: "가중치를 0으로: 가지치기, 그리고 증류·양자화와 무엇이 다른가",
    desc: "고양이 머리 그림의 색으로 부위를 맞히는 작은 망을 실제로 학습시키고, 가중치를 0으로 적을 때 눈 칸 하나의 답이 어떻게 바뀌는지 따라간다. 다시 학습이 메우는 것, 0이 많아도 GPU에서 빨라지지 않는 이유와 2:4, 뉴런을 통째로 지우는 ResRep, LLM을 다시 학습 없이 지우는 Wanda, 그리고 가지치기, 양자화, 증류 가운데 언제 무엇을 고를지까지.",
    href: "/study/pruning/", tags: ["pruning", "sparsity", "ResRep"], figures: 14,
  },
  {
    slug: "skip", num: "32", era: "2017 · 2026", title: "매번 다 계산하지 않기: MoE와 diffusion 캐싱",
    desc: "토큰마다 expert 몇 개만 계산하는 MoE, 이웃한 step의 계산을 다시 쓰는 diffusion caching. 토큰 하나와 점 하나를 손으로 따라가며 건너뛰어도 답이 거의 그대로인 때와 오차가 쌓이는 때를 본다. MaskMoE, PoSTCache, RA-CFGCache를 그림으로 따라가고, CartesianMoE와 DSMoE는 짧게 다룬다.",
    href: "/study/skip/", tags: ["mixture of experts", "diffusion cache"], figures: 12,
  },
  {
    slug: "anomaly", num: "33", era: "지금", title: "Memory-bank anomaly detection",
    desc: "위에서 만든 토큰 위에서 정상 증거를 어떻게 모으고, 남기고, 믿는가. 내 연구 페이지로 이어진다.",
    href: "/anomaly/", tags: ["DINOv2", "memory bank"], figures: 0, external: true,
  },
];

export const chapterBySlug = (slug: string) => chapters.find((c) => c.slug === slug)!;

export function neighbors(slug: string): { prev?: Chapter; next?: Chapter } {
  const i = chapters.findIndex((c) => c.slug === slug);
  return { prev: i > 0 ? chapters[i - 1] : undefined, next: i < chapters.length - 1 ? chapters[i + 1] : undefined };
}

export const studyIndexCopy = {
  kicker: "Study",
  title: "기초부터 다시, 눈으로",
  sub: "논문을 쓰면서 당연하게 넘긴 것들을 하나씩 다시 세운다. 앞의 여섯 챕터는 모든 챕터가 기대는 수학, 곧 선형대수, 확률, 손실 함수, 최적화, 확률과정, 일반화 이론이다. 그다음 네 챕터는 딥러닝 이전부터 이어져 온 트리, SVM, 인과추론, 강화학습이고, 그 뒤의 챕터는 개념이 세상에 나온 순서대로 놓았다. 각 챕터는 \"그 전에는 무엇이 안 됐나\"에서 시작해, 왜 필요했고 무엇을 어떻게 했는지를 차례로 따라간다. 설명마다 직접 만져 볼 수 있는 그림이 붙어 있다.",
  figures: "그림",
  read: "읽기",
  out: "연구 페이지로",
};

export const chapterLabels = {
  see: "그림에서 볼 것", takeaway: "한 줄로", toc: "이 챕터의 질문", prev: "이전 챕터", next: "다음 챕터", index: "챕터 목록",
  origin: "왜 나왔나", need: "왜 필요한가", how: "무엇을 어떻게 했나", analogy: "비유", gist: "핵심 직관", bridge: "다음 질문", doubts: "여기서 드는 의문",
  walkFold: "실제 숫자로 자세히 따라가기", symbolsFold: "수식 기호 풀이", fine: "그림에서 단순화한 것",
};
