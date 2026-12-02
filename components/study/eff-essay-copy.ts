import type { StudySection } from "./chapters";

/** Efficiency chapter as essays in the user's blog voice: narration between full-width figures. Overlaid on the older section text by id (see eff-copy.ts). */

export const effIntro = {
  sub: "파라미터 수, FLOPs, latency는 전부 \"빠르다\"를 재는 숫자처럼 보이지만 생각보다 자주 엇갈린다. ResNet-50의 3×3 conv 하나를 골라 직접 세어 보고, 손으로 정한 장치 위에서 시간을 재 보면서 곱셈을 줄였는데 왜 그만큼 안 빨라지는지 따라가 본다. 끝에서는 그 말로 RepViT와 YOLOv10의 표를 읽는다.",
  title: "이야기의 시작: \"빠르다\"를 숫자 하나로 적고 싶었다",
  paragraphs: [
    "LoRA 덕분에 거대 모델을 고쳐 쓰는 건 싸졌다. 근데 다 고친 모델을 실제로 돌릴 때는 원래 모델만큼 무겁다. 휴대폰이나 공장 카메라 옆에 붙은 작은 보드에서 돌리려면 결국 쓸 때의 계산 자체를 줄여야 하고, 그러려면 \"빠르다\"를 무엇으로 잴지부터 정해야 한다. 이게 생각보다 간단하지 않다.",
    "제일 손쉬운 잣대는 모델을 돌려 보지 않고도 셀 수 있는 숫자다. 가중치가 몇 개인지(파라미터 수), 곱셈과 덧셈을 몇 번 하는지(FLOPs). 종이 위에서 셀 수 있으니 장치도 필요 없다. 2017년 MobileNet은 conv 하나를 두 단계로 쪼개 계산을 8분의 1에서 9분의 1로 줄였는데, 정작 같은 논문에 곱셈 수가 적은 것만으로는 부족하고 그 연산이 장치에서 효율적으로 돌아가야 한다는 단서가 붙어 있었다.",
    "2018년 ShuffleNet V2는 그 단서를 정면으로 파고들었다. FLOPs는 속도를 간접적으로 잴 뿐이고, 실제 속도는 메모리에 접근하는 비용(memory access cost)과 장치의 성격에 달려 있다는 것이다. 곱셈 수가 같아도 숫자를 메모리에서 가져오는 시간이 다르면 속도가 다르다. 컴퓨터 구조 쪽에서는 이 관계를 이미 2009년에 roofline 모델이 그림 한 장으로 정리해 두었다.",
    "Guiguang Ding 교수 연구실의 경량 모델 논문들이 표에 장치에서 직접 잰 시간을 적는 것도 그래서다. 2023년 RepViT는 iPhone 12에서 잰 latency로, 2024년 YOLOv10은 T4 GPU에서 후처리까지 넣어 잰 latency로 모델을 비교한다.",
    "이번 장은 layer 하나를 끝까지 들고 간다. ResNet-50 병목 블록 한가운데에 있는 3×3 conv다. 이 layer의 파라미터, FLOPs, memory traffic을 직접 세고, 손으로 정한 장치 위에서 시간을 계산해 본 다음 한 번에 하나씩 바꿔 본다. layer를 쪼개 보고, 곱셈 수가 똑같은 다른 layer와 나란히 놓아 보고, 한 번에 넣는 사진 수를 늘려 본다.",
    "다 읽고 나면 곱셈을 줄였는데 왜 그만큼 안 빨라지는지, 같은 모델이 왜 장치마다 다른 속도를 내는지, latency와 throughput 중 무엇을 봐야 하는지가 꽤 자연스럽게 설명이 될 것이다. 뒤 챕터들이 당연하다는 듯 쓰는 memory-bound, arithmetic intensity, ridge point도 여기서 그림으로 한 번 감을 잡아 두자.",
  ],
};

export const effEssay: Record<string, Partial<StudySection>> = {
  count: {
    takeaway: "파라미터는 저장된 가중치의 개수이고 MACs는 그 가중치를 쓴 횟수다. 해상도는 앞의 것을 그대로 두고 뒤의 것만 바꾼다.",
    essay: [
      {
        p: [
          "흔히 파라미터가 적은 모델이 빠르다고들 한다. 틀린 말 같지는 않은데, 그러려면 파라미터 수와 계산량이 같이 움직여야 한다. 정말 그런지 layer 하나를 직접 세어 보자.",
          "따라갈 layer는 ResNet-50 첫 단계(layer1)의 병목(bottleneck) 블록 한가운데에 있는 3×3 conv다. 가로세로 56칸짜리 feature map 64장을 받아 같은 모양의 feature map 64장을 낸다. 커널 하나는 3×3 창을 입력 채널 64장에 한 장씩 대니 숫자가 3 × 3 × 64 = 576개고, 출력 채널마다 커널이 하나씩 있으니 전부 576 × 64 = 36,864개다. 이게 이 layer의 파라미터 수다.",
          "conv는 이 커널 한 벌을 도장처럼 들고 feature map의 모든 자리에 한 번씩 찍는다. 아래에서 feature map의 모서리를 끌어 크기를 바꿔 보자.",
        ],
        fig: "count:sweep",
      },
      {
        p: [
          "도장을 한 번 찍을 때마다 MAC(multiply-accumulate, 곱하고 더하기 한 쌍)이 36,864번 든다. 커널의 숫자 하나하나가 그 자리의 입력 하나와 한 번씩 곱해지니, 한 자리에 드는 MAC 수가 딱 파라미터 수다. 56×56이면 자리가 3,136곳이라 전부 36,864 × 3,136 = 약 1억 1560만 MACs가 된다.",
          "곱셈과 덧셈을 따로 세면 FLOPs(floating-point operations)이고, MAC 한 번이 FLOP 2개라 이 layer는 2억 3121만 FLOPs다. 같은 layer인데 단위에 따라 숫자가 두 배 차이 나니, 논문 표를 비교할 때는 무엇을 셌는지부터 봐야 한다.",
          "모서리를 끌어 보면 차이가 확실하게 보인다. 112×112로 키우면 자리가 4배라 MACs도 4배인데, 도장은 그대로라 파라미터는 하나도 안 는다. 같은 모델에 큰 사진을 넣으면 계산만 불어나는 셈이다.",
          "그럼 무엇을 바꾸면 둘이 같이 움직일까. MACs가 도장 크기 곱하기 찍는 자리 수라는 걸 그대로 그리면 직사각형 하나가 된다. 가로가 파라미터, 세로가 자리 수, 넓이가 MACs다. 버튼을 누르기 전에 직사각형이 어느 쪽으로 변할지 먼저 맞혀 보자.",
        ],
        fig: "count:area",
      },
      {
        p: [
          "해상도를 절반으로 줄이면 직사각형이 납작해질 뿐 폭은 꿈쩍도 안 한다. 채널을 두 배로 늘리면 커널 하나가 두 배로 커지고 커널 수도 두 배가 되어 폭이 4배로 늘고, 3×3 창을 1×1로 바꾸면 폭이 9분의 1로 준다. 채널과 커널 크기는 파라미터와 MACs를 같은 비율로 움직이는데, 해상도만은 한쪽만 움직인다.",
          "그러니 파라미터 수는 계산량을 대신하지 못한다. 적어도 계산량은 셌으니, 이제 이걸 시간으로 바꿔 볼 차례다.",
        ],
      },
    ],
    symbols: [
      "k: 커널 창의 한 변. 이 layer는 3",
      "C_in, C_out: 입력 채널과 출력 채널의 수. 둘 다 64",
      "H, W: 출력 feature map의 세로와 가로. 둘 다 56이고, H × W가 커널을 찍는 자리의 수다",
      "params: 저장된 가중치의 개수. 식에 H와 W가 없다",
      "MACs: 곱셈-덧셈 쌍의 횟수. params에 자리 수를 곱한 것이다",
    ],
    fine: [
      "bias, BatchNorm, ReLU는 세지 않았다. bias는 가중치의 0.17%, ReLU의 비교는 FLOPs의 0.09%다.",
      "가장자리를 0으로 채워(padding) 출력 feature map이 입력과 같은 크기로 남는다고 놓았다.",
      "그림의 커널은 한 바퀴를 몇 초에 맞춰 천천히 돈다. 실제 장치는 여러 자리를 동시에 계산한다.",
    ],
    bridge: "MACs를 셌다. 장치가 1초에 몇 번 계산하는지 알면 나눗셈 한 번으로 시간이 나올 것 같다. 근데 곱셈을 하려면 곱할 숫자가 먼저 계산하는 자리까지 와 있어야 한다.",
  },

  bytes: {
    takeaway: "layer 하나의 시간은 계산 시간과 메모리 I/O 시간 가운데 긴 쪽이다. 어느 쪽이 긴지는 layer의 arithmetic intensity와 장치의 ridge point를 비교하면 안다.",
    essay: [
      {
        p: [
          "시간을 재려면 장치가 있어야 한다. 이번 장에서는 설명용 장치를 하나 직접 정해 두자. 1초에 FLOP 4조 개(4 TFLOP/s)를 계산하고, 메모리에서 1초에 400억 바이트(40GB/s)를 가져오는 장치다. 실제 어느 칩의 값도 아니고, 두 속도가 따로 있다는 걸 보이려고 고른 숫자다.",
          "계산만 보면 간단하다. 앞 절의 2억 3121만 FLOPs를 초당 4조 개로 나누면 57.8µs다. 근데 칩이 곱셈을 하려면 가중치와 입력이 먼저 칩 안까지 와 있어야 하고, 다 만든 출력은 다시 메모리에 써 둬야 한다. 공방으로 치면 칩 안의 계산 장치와 작은 메모리(SRAM)가 작업대, 칩 밖의 큰 메모리(DRAM)가 창고다. 손이 아무리 빨라도 재료가 수레로 와야 일을 한다.",
          "이 layer가 창고와 주고받는 바이트, 곧 memory traffic은 가중치, 입력 feature map, 출력 feature map을 합친 것이다. 가중치가 36,864개, 입력과 출력 feature map이 56 × 56 × 64 = 200,704개씩이고 숫자 하나가 2바이트라 (36,864 + 2 × 200,704) × 2 = 876,544바이트, 약 0.88MB다. 아래에서 메모리 막대의 끝을 왼쪽에서 오른쪽으로 끌어 대역폭을 낮춰 보자.",
        ],
        fig: "bytes:race",
      },
      {
        p: [
          "두 막대는 동시에 자란다. 수레가 다음 재료를 실어 오는 동안 손은 이미 와 있는 재료로 일하니까, layer가 끝나는 시점은 둘 중 늦게 끝나는 쪽이다. 40GB/s에서는 메모리 I/O가 876,544바이트 ÷ 40GB/s = 21.9µs로 계산보다 먼저 끝나서, 이 layer의 시간은 계산이 정한 57.8µs다. 이런 layer를 compute-bound라고 부른다.",
          "대역폭을 낮추면 한동안은 메모리 막대만 길어지고 시간은 그대로다. 그러다 15.2GB/s를 지나는 순간 메모리 막대가 계산을 추월하고, 그때부터는 끝나는 선이 메모리 막대에 붙어서 따라간다. 10GB/s에서는 87.7µs가 걸리고 손은 그중 34%를 재료를 기다리며 논다. 이제 이 layer는 memory-bound다.",
          "막대의 구성도 눈여겨볼 만하다. 0.88MB 중 92%가 입력과 출력 feature map이고 가중치는 8%뿐이다. 이 layer에서는 파라미터보다 activation이 훨씬 무겁다.",
          "그럼 layer마다 어느 쪽에 걸릴지를 장치를 돌려 보기 전에 알 수 있을까. 바이트 하나를 가져와서 계산을 몇 번 하는지만 보면 된다. 이 값을 arithmetic intensity라 부르고, 이 layer는 FLOPs를 memory traffic으로 나눠 263.8 FLOP/byte다. 장치 쪽에도 같은 단위의 숫자가 있다. 손을 쉬지 않게 하려면 바이트 하나로 몇 번은 계산해야 하는지, 계산 속도를 대역폭으로 나눈 P/B이고, 이 장치는 4조 ÷ 400억 = 100이다. 이 둘을 한 장에 놓은 게 roofline이다. 점을 좌우로 끌어 보자.",
        ],
        fig: "bytes:roof",
      },
      {
        p: [
          "가로축은 arithmetic intensity, 세로축은 layer가 실제로 낼 수 있는 계산 속도다. 점이 오른쪽에 있는 동안은 평평한 지붕, 곧 장치의 최대 계산 속도에 닿아 있어서 시간이 57.8µs에서 꿈쩍도 안 한다. 꺾이는 지점을 지나 왼쪽으로 넘어가면 점은 대역폭이 정하는 비탈을 따라 미끄러지고 시간이 쭉 늘어난다. FLOPs가 같아도 바이트를 많이 옮기는 layer일수록 느리다는 얘기다. 이 꺾이는 지점이 ridge point다.",
          "대역폭을 10GB/s로 바꾸면 비탈 전체가 내려앉으면서 ridge point가 400으로 밀려나고, 263.8에 있던 원래 layer가 비탈 위로 떨어진다. 막대 그림에서 본 memory-bound가 이 그림에서는 이렇게 보인다.",
          "다시 40GB/s로 돌아가면 이 layer는 지붕 위, compute-bound다. 시간을 계산이 정하고 있으니 곱셈만 줄이면 시간도 그만큼 줄어야 맞다.",
        ],
      },
    ],
    symbols: [
      "P: 장치의 최대 계산 속도(FLOP/s). 손으로 정한 4조",
      "B: 메모리 대역폭(bytes/s). 손으로 정한 40GB이고, 첫 그림에서 메모리 막대의 끝이 이 값을 바꾼다",
      "bytes: memory traffic. 가중치, 입력 feature map, 출력 feature map의 바이트를 더한 것",
      "I: layer의 arithmetic intensity. 이 layer는 263.8",
      "P/B: 장치의 ridge point. 두 제한이 만나는 arithmetic intensity이고 40GB/s에서 100",
    ],
    fine: [
      "장치의 두 속도는 설명을 위해 손으로 정했고, 숫자 하나는 2바이트(FP16)로 적는다.",
      "모든 숫자를 창고에서 딱 한 번 읽거나 쓴다고 셌다. 작업대가 좁아 같은 숫자를 여러 번 가져오면 memory traffic은 이보다 크다.",
      "계산과 메모리 I/O가 완전히 겹친다고 놓고 긴 쪽만 썼다. 전혀 겹치지 않으면 둘을 더해 79.7µs다.",
      "실제 장치에는 일을 시킬 때마다 드는 고정 시간처럼 이 그림에 없는 시간이 더 있다.",
      "roofline 그림에서 점을 끄는 것은 FLOPs를 그대로 두고 바이트만 바꾼 가상의 layer다.",
    ],
  },

  separable: {
    takeaway: "MACs를 줄이면 compute-bound인 동안만 시간이 준다. memory traffic이 그대로면 어느 순간부터는 곱셈을 더 줄여도 시간이 줄지 않는다.",
    essay: [
      {
        p: [
          "3×3 conv는 사실 한 번에 두 가지 일을 한다. 이웃한 자리를 모으는 일과 채널을 섞는 일이다. 2017년 Howard 등의 MobileNet은 이 둘을 layer 두 개로 떼어 냈다. 출력 숫자 하나가 무엇을 읽는지 보면 차이가 바로 보인다. 아래에서 두 방식을 오가 보자.",
        ],
        fig: "separable:anatomy",
      },
      {
        p: [
          "보통 3×3 conv에서 출력 숫자 하나는 입력 64장을 관통하는 3×3×64 벽돌을 통째로 읽는다. MAC 576번이다. 쪼갠 쪽은 먼저 채널마다 따로 3×3 창을 댄다. 커널 하나가 채널 하나만 맡으니 숫자 하나에 MAC 9번이고, 이웃은 모으되 채널은 섞지 않는다. 이걸 depthwise conv라 부른다. 그다음 한 자리에서 채널 64개를 꿰뚫는 1×1 바늘로 가중합을 낸다. 채널은 섞되 이웃은 안 보는 pointwise conv, 곧 1×1 conv이고 MAC 64번이다.",
          "둘을 이은 게 depthwise separable convolution이다. 출력 하나에 9번과 64번, 합쳐 73번이니 원래의 7.89분의 1이다. 물론 같은 계산은 아니다. 가중치가 36,864개에서 4,672개로 줄어든 만큼 낼 수 있는 출력의 종류가 좁아지고, MobileNet 논문도 계산이 8에서 9분의 1로 주는 대신 정확도가 조금 내려간다고 적었다.",
          "곱셈이 7.89분의 1이 됐으니 시간도 그쯤 될까. 이번엔 버튼을 누르기 전에 시간 막대가 어디서 멈출지 먼저 짐작해 보자.",
        ],
        fig: "separable:bars",
      },
      {
        p: [
          "MACs 막대는 0.13으로 확 쪼그라드는데 memory traffic 막대는 0.93에서 버티고, 시간은 0.35, 그러니까 2.85배 빨라지는 데서 멈춘다. 02절에서 본 대로 이 layer의 바이트는 92%가 feature map인데, 쪼개도 feature map의 모양은 그대로라 옮길 짐이 거의 안 준다. 손이 할 일은 8분의 1이 됐는데 수레가 실어 올 재료는 그대로인 셈이다.",
          "두 layer를 따로 돌리면 더 나쁘다. depthwise가 낸 feature map을 창고에 썼다가 pointwise가 다시 읽어 와야 해서 memory traffic이 오히려 1.84배로 늘고, 시간은 0.70에 머문다. 0.35가 나오려면 두 layer를 한 단계로 묶어(fusion) 가운데 feature map이 작업대를 떠나지 않게 해야 한다.",
          "roofline에 올려 보면 왜 그런지 한눈에 보인다. 이번에는 비탈을 위아래로 끌어 대역폭을 바꿔 보자.",
        ],
        fig: "separable:roof",
      },
      {
        p: [
          "원래 layer는 263.8로 지붕 위에 있었는데, 쪼갠 layer는 arithmetic intensity가 36.1로 떨어져 ridge point 100 아래의 비탈로 내려왔다. 곱셈을 줄이다 보니 계산 시간이 메모리 I/O 시간 밑으로 내려가 버렸고, 거기서부터는 곱셈을 더 줄여도 시간이 안 준다.",
          "비탈을 80GB/s까지 올리면 원래 layer는 지붕에 붙은 채 그대로인데 쪼갠 layer만 따라 올라가서 5.69배 빨라진다. 반대로 20GB/s로 내리면 fusion으로 돌려도 1.42배에 그치고, 따로 돌리면 아예 원래 layer보다 느려진다. 곱셈이 8분의 1인 layer가 더 느린 장치가 있다는 얘기다.",
          "그래서 MobileNet은 곱셈의 거의 전부를 1×1 conv에 몰아 두었다. 이 layer에서도 남은 MACs의 88%가 pointwise에 있고, 논문의 표에서는 망 전체 MACs의 94.86%가 1×1 conv였다. 1×1 conv는 메모리에서 숫자를 다시 늘어놓을 필요 없이 바로 행렬 곱(GEMM)으로 돌릴 수 있다. 곱셈 수가 적은 것만으로는 부족하다는 걸 처음부터 알고 설계한 것이다.",
        ],
      },
    ],
    symbols: [
      "D_K: 창의 한 변. 3",
      "M, N: 입력 채널과 출력 채널. 둘 다 64",
      "D_F: feature map의 한 변. 56. 분자와 분모에 다 있어서 비율에서는 사라진다",
      "min(P, B × I): roofline. arithmetic intensity가 I인 layer가 낼 수 있는 가장 높은 계산 속도이고, 셋째 그림의 꺾인 선이다",
    ],
    fine: [
      "첫 그림은 채널 64장을 8장으로, feature map을 7×7로 줄여 그렸다.",
      "장치는 depthwise 계산도 최고 속도로 해 준다고 놓았다. 실제로는 채널을 섞지 않는 depthwise가 큰 행렬 곱의 꼴이 아니라 최고 속도를 다 쓰지 못하는 경우가 많고, 그러면 쪼갠 layer는 그림보다 느리다.",
      "fusion은 두 layer의 가운데 feature map이 칩 안에 다 들어간다고 놓았다.",
    ],
  },

  twin: {
    takeaway: "MACs가 같아도 파라미터, activation, 시간은 따로 움직인다. 가져온 숫자 하나를 몇 번 다시 쓰는지가 시간을 가른다.",
    essay: [
      {
        p: [
          "ResNet-50 안에는 이 layer와 MACs가 정확히 같은 layer가 하나 더 있다. 마지막 단계(layer4)의 병목 블록 가운데에 있는 3×3 conv다. feature map은 7×7로 작은 대신 채널이 512개다. 둘을 앞쪽 layer와 뒤쪽 layer라 부르자.",
          "우연은 아니다. ResNet은 단계가 바뀔 때마다 feature map의 한 변을 절반으로 줄이고 채널을 두 배로 늘린다. 자리 수는 4분의 1이 되고 채널의 제곱은 4배가 되니 MACs에서 둘이 서로 지워진다. 아래에서 단계를 하나씩 넘기며 네 숫자가 어떻게 움직이는지 보자.",
        ],
        fig: "twin:stages",
      },
      {
        p: [
          "MACs 선은 처음부터 끝까지 평평하다. 그런데 파라미터 선은 단계마다 4배씩 뛰어서 layer4에서는 64배, 2,359,296개가 된다. 파라미터에는 feature map 크기가 안 들어가니 채널의 제곱만큼 고스란히 는다. activation은 반대로 단계마다 절반이 되어 8분의 1까지 내려간다. 01절에서는 해상도가 파라미터를 그대로 두고 MACs만 바꿨는데, 이번에는 MACs가 그대로인데 파라미터가 64배다.",
          "제일 재밌는 건 시간 선이다. 세 단계 동안은 평평하다가 layer4에서 갑자기 2.08배로 튄다. 계산은 네 단계 모두 57.8µs인데, layer4는 memory traffic이 4.82MB로 불어나 메모리 I/O가 120.5µs가 되기 때문이다. 오른쪽 roofline에서 점이 ridge point를 넘어 비탈로 미끄러지는 게 바로 그 순간이다.",
          "이유는 가중치 하나를 몇 번 쓰느냐에 있다. 앞쪽 layer에서 가중치 하나는 3,136곳에서 쓰이지만 layer4에서는 49곳에서만 쓰인다. 창고에서 힘들게 실어 온 도장을 몇 번 찍지도 못하고 돌려보내는 셈이라 바이트당 계산이 적고, arithmetic intensity가 48.0까지 떨어진다. 파라미터가 많아서 느리다기보다, 가져온 숫자를 다시 쓰는 횟수가 적어서 느린 것이다.",
        ],
      },
    ],
    symbols: [
      "C: 입력 채널이자 출력 채널. 앞쪽 layer는 64, 뒤쪽 layer는 512",
      "H: feature map의 한 변. 56과 7",
      "H W: 가중치 하나가 쓰이는 자리의 수. 한 번 가져온 숫자를 몇 번 쓰는지다",
    ],
    fine: [
      "상자의 앞면은 feature map의 가로세로에, 깊이는 채널 수에 비례하게 그렸다.",
      "layer2와 layer3은 각 단계 병목 블록 가운데의 3×3 conv를 같은 규칙으로 셌다. 각 단계 첫 블록의 3×3 conv는 stride 2로 해상도를 줄여서 모양이 조금 다르다.",
      "선 그래프의 세로축은 layer1을 1로 놓은 로그 눈금이다. 장치는 02절과 같다.",
    ],
    bridge: "뒤쪽 layer는 4.7MB짜리 가중치를 창고에서 실어 와 사진 한 장에만 쓰고 돌려보낸다. 사진 여러 장을 한꺼번에 넣으면 같은 가중치를 한 번 가져와 여러 장에 쓸 수 있다. 그럼 빨라질까. 빨라진다면 무엇이 빨라지는 걸까.",
  },

  batch: {
    takeaway: "latency는 입력 하나가 기다리는 시간이고 throughput은 1초에 끝내는 입력의 수다. batch는 throughput을 올릴 수 있지만 latency를 줄여 주지는 않는다.",
    essay: [
      {
        p: [
          "\"빠르다\"는 말에는 사실 두 가지 뜻이 섞여 있다. 사진 한 장을 넣고 답이 나오기까지 얼마나 걸리나(latency), 그리고 1초에 사진을 몇 장 끝내나(throughput). 사진을 한 장씩 넣으면 둘은 그냥 역수 관계라 구분할 필요가 없다. 둘이 갈라지는 건 사진 여러 장을 한꺼번에 넣을 때, 곧 batch를 키울 때다.",
          "batch를 키우면 가중치는 batch 전체에 한 번만 가져오면 되고, feature map만 사진마다 따로 오간다. 뒤쪽 layer에서 batch를 하나씩 늘려 보자.",
        ],
        fig: "batch:lanes",
      },
      {
        p: [
          "계산 막대는 사진 한 장마다 57.8µs씩 정직하게 늘어난다. 그런데 메모리 막대는 거의 안 는다. 4.7MB짜리 가중치 덩어리는 한 번만 실어 오면 되고, 사진마다 붙는 건 0.1MB짜리 얇은 feature map 조각뿐이라서다. 그래서 두 장을 넣으면 123.0µs, 한 장일 때의 120.5µs와 별 차이 없는 시간에 두 장이 끝나고, throughput이 초당 8,301장에서 16,262장으로 두 배 가까이 뛴다.",
          "근데 사진 한 장 입장에서는 빨라진 게 하나도 없다. 혼자 들어가면 120.5µs 뒤에 답이 나오는데, 둘이 같이 들어가면 둘 다 123.0µs 뒤에 나온다. throughput은 두 배가 됐는데 latency는 오히려 조금 늘었다.",
          "batch 3부터는 계산 막대가 메모리 막대를 추월한다. layer가 compute-bound가 되고, 그 뒤로는 아무리 넣어도 초당 17,300장에서 멈춘다. 손이 이미 쉬지 않고 돌고 있어서다. 앞쪽 layer로 바꿔 보면 처음부터 17,300장이다. 원래 compute-bound였고 가중치가 memory traffic의 8%뿐이라 나눠 쓸 게 거의 없다. 이 layer에서 batch를 키우면 latency만 는다.",
          "이 관계를 그래프 하나로 그려 보면 이렇다. 가로가 latency, 세로가 throughput이다. 점을 끌어 batch를 바꿔 보자.",
        ],
        fig: "batch:curve",
      },
      {
        p: [
          "뒤쪽 layer의 점은 처음엔 거의 수직으로 솟는다. latency는 그대로인데 throughput만 오르는 구간이다. 그러다 천장에 닿는 순간 수평으로 꺾여서, 그다음부터는 오른쪽으로만, 곧 기다리는 시간만 늘어난다. 앞쪽 layer는 처음부터 천장에 붙어 옆으로만 간다. 사진이 줄지어 들어오는 서버라면 꺾이는 지점까지 batch를 키우는 게 이득이고, 카메라에서 한 장씩 들어와 바로 답해야 하는 곳이라면 batch 1의 latency가 전부다.",
          "batch를 키우면 옮길 바이트도 그만큼 는다. 가중치는 한 벌이지만 feature map은 사진마다 한 벌씩이라, batch 7부터는 파라미터가 64분의 1인 앞쪽 layer가 오히려 바이트를 더 옮긴다. batch 8에서 앞쪽 layer가 6.50MB, 뒤쪽 layer가 5.52MB다. 파라미터 수는 실행 중의 메모리도 대신하지 못한다.",
        ],
      },
    ],
    symbols: [
      "n: batch 크기. 두 그림의 손잡이",
      "F: 사진 한 장의 FLOPs. 두 layer가 같다",
      "W: 가중치의 바이트. batch 전체에 한 번 가져온다",
      "A: 사진 한 장의 입력과 출력 feature map 바이트",
      "latency: 한 batch가 끝나기까지의 시간. 그 batch에 든 사진 하나가 기다리는 시간이다",
      "throughput: 1초에 끝내는 사진 수",
    ],
    fine: [
      "latency는 batch가 계산을 시작한 순간부터 쟀다. 사진이 모일 때까지 기다리는 시간은 넣지 않았다.",
      "장치는 일이 아무리 작아도 최고 속도로 계산한다고 놓았다. 실제 GPU는 일이 작으면 계산 장치 일부만 일해서, compute-bound layer도 batch를 키우면 throughput이 오르는 경우가 있다.",
      "막대 그림은 batch 8까지, 곡선 그림은 batch 16까지 그렸다. 장치는 02절과 같다.",
    ],
    bridge: "그러니 \"빠르다\"를 말하려면 장치와 batch를 같이 말해야 한다. 휴대폰에서 사진 한 장을 바로 처리해야 한다면 batch 1의 latency가 맞는 잣대다. RepViT 논문이 바로 그 조건을 표에 적었다. 그 표를 이 장의 말로 읽어 보자.",
  },

  repvit: {
    takeaway: "RepViT는 휴대폰에서 사진을 한 장씩 처리하는 쓰임에 맞춰 iPhone 12의 batch 1 latency로 모델을 비교했다. 같은 표에서 MACs가 같은 모델끼리 latency가 1.45배까지 갈리고, GPU throughput으로 재면 순서가 뒤집히기도 한다.",
    essay: [
      {
        p: [
          "2023년 Ao Wang, Hui Chen, Zijia Lin, Jungong Han, Guiguang Ding은 휴대폰용 경량 모델을 설계하고 있었다. 경쟁 상대는 두 갈래였다. MobileNet처럼 conv로 만든 경량 CNN과, ViT를 가볍게 줄인 경량 ViT다. 이 논문이 CVPR 2024에 실린 RepViT다.",
          "논문은 FLOPs나 모델 크기가 휴대폰에서의 실제 latency와 잘 맞지 않는다고 보고, 아예 장치에서 직접 재기로 한다. iOS 16의 iPhone 12에서 Core ML Tools로 변환한 모델을 batch 1로 돌린 시간이다. 이 장의 말로 하면 한 장치에서 사진 한 장씩의 latency다. 설계도 이 잣대로 했다. MobileNetV3-L에서 출발해 구조를 한 단계씩 바꿀 때마다 iPhone latency와 ImageNet 정확도를 다시 쟀고, 1.01ms에 71.5%이던 출발점이 마지막에는 0.87ms에 77.4%가 됐다.",
          "그럼 이 표에서 MACs는 latency를 얼마나 잘 맞힐까. 점 하나가 표의 모델 하나다. 세로축을 iPhone latency와 GPU throughput 사이에서 바꿔 보자. 두 경우 모두 위로 갈수록 빠르다.",
        ],
        fig: "repvit:scatter",
      },
      {
        p: [
          "MACs가 1.3 GMACs로 똑같은 세 모델부터 보자. 가로 위치는 같은데 높이가 다르다. latency가 1.1ms에서 1.6ms까지 갈려서, 가장 느린 EfficientFormerV2-S2가 가장 빠른 RepViT-M1.1의 1.45배다. 파라미터도 답이 아니다. 그중 EfficientFormer-L1과 EfficientFormerV2-S2는 파라미터가 1230만 개와 1260만 개로 거의 같은데 latency는 1.4ms와 1.6ms다.",
          "EfficientFormerV2-S0과 RepViT-M0.9는 더 극적이다. 앞의 것이 MACs가 절반(0.4 대 0.8 GMACs)이고 파라미터도 적은데 iPhone latency는 둘 다 0.9ms다. 정확도는 뒤의 것이 78.7%로 75.7%보다 높다. MACs를 절반으로 줄인 게 이 장치에서는 시간으로 돌아오지 않은 것이다. 03절의 쪼갠 layer처럼 MACs 말고도 시간을 정하는 게 있다는 뜻인데, 그게 정확히 무엇인지까지 표가 나눠 보여 주지는 않는다.",
          "세로축을 GPU throughput으로 바꾸면 점들이 다시 늘어선다. RTX 3090에서, 메모리에 들어가는 가장 큰 2의 거듭제곱 batch로 잰 값이다. iPhone에서 똑같이 0.9ms였던 두 모델이 초당 4,817장과 1,274장, 3.8배로 갈라진다. 순서가 아예 뒤집히는 쌍도 있다. EfficientFormerV2-S1은 iPhone에서는 EfficientFormer-L1보다 빠른데, GPU에서는 세 배 가까이 적게 처리한다.",
          "결국 어느 모델이 빠른지는 장치와 batch를 말해야 정해진다. 휴대폰에서 한 장씩 처리하는 쓰임이라면 iPhone의 batch 1 latency가 그 쓰임에 맞는 잣대고, RepViT는 그걸 앞세우면서 GPU throughput도 옆에 같이 적어 두었다.",
        ],
      },
    ],
    fine: [
      "숫자는 모두 RepViT 논문(arXiv 2307.09283 v8) 표 1이 보고한 값이다. latency가 0.1ms 단위로 적혀 있어서, 0.9ms인 두 모델이 정확히 같은 시간이라는 뜻은 아니다.",
      "latency는 iPhone 12와 Core ML Tools의 조합 하나에서 잰 값이다. 다른 휴대폰이나 변환 도구에서는 순서가 달라질 수 있다.",
      "가로축과 세로축 모두 로그 눈금이다.",
    ],
  },

  yolov10: {
    takeaway: "YOLOv10은 end-to-end latency와 forward latency를 나란히 적었다. FLOPs는 10% 줄었는데 end-to-end latency는 46% 줄었고, 그 차이의 대부분이 망 밖의 후처리에 있었다.",
    essay: [
      {
        p: [
          "분류 모델은 망이 낸 숫자에서 바로 답을 고르면 끝이지만, 검출 모델은 한 단계가 더 있다. YOLO 계열은 학습할 때 물체 하나에 예측 여러 개를 정답으로 짝지어 왔고(one-to-many), 그래서 쓸 때는 망이 비슷한 bounding box를 잔뜩 내놓는다. 겹친 상자 중 하나만 남기고 나머지를 지우는 후처리가 NMS(non-maximum suppression)다.",
          "NMS에는 학습된 숫자가 하나도 없다. 상자들의 점수와 겹친 정도(IoU)를 보고 지울 상자를 고르는 규칙일 뿐이라 파라미터에도 FLOPs에도 잡히지 않는다. 근데 장치에서는 분명히 시간이 든다. 2024년 Ao Wang 등의 YOLOv10은 이 NMS를 없앤 모델이고, 그래서 시간을 재는 방식부터 바꿨다. T4 GPU, TensorRT FP16, batch 1에서 망 뒤에 NMS까지 붙여 잰 end-to-end Latency와 forward만 잰 Latency^f를 한 표에 나란히 적은 것이다.",
          "같은 COCO AP 52.5를 내는 YOLOv9-C와 YOLOv10-B를 네 잣대로 비교해 보자. 다른 쌍도 골라 볼 수 있다.",
        ],
        fig: "yolov10:pair",
      },
      {
        p: [
          "파라미터는 24.5%, FLOPs는 9.9%, forward latency는 7.5% 줄었다. 여기까지는 조금 가벼워진 정도인데, end-to-end latency는 45.7%가 줄었다. 논문이 latency 46% 감소라고 요약한 숫자다. 같은 두 모델을 두고 네 잣대가 7.5%에서 46%까지 벌어진다.",
          "아래 막대가 그 이유다. YOLOv9-C는 두 열의 차이가 4.44ms, end-to-end의 42%가 망 뒤의 후처리에서 나온다. YOLOv10-B는 그 차이가 0.07ms다. 줄어든 시간의 대부분이 망 안이 아니라 망 뒤에서 나왔다.",
          "작은 모델로 바꾸면 더 극단적이다. YOLOv8-N과 YOLOv10-N은 forward latency가 거의 같고 YOLOv10 쪽이 오히려 조금 느린데, end-to-end는 6.16ms 대 1.84ms다. 이전 모델은 시간의 71%를 후처리에 쓴다. 이번엔 여섯 모델을 한 평면에 놓고 NMS를 빼 보자.",
        ],
        fig: "yolov10:offset",
      },
      {
        p: [
          "점선 대각선이 후처리가 0인 자리다. YOLOv10 세 모델은 처음부터 대각선에 거의 붙어 있고, 이전 모델 셋은 크기와 상관없이 4.39ms에서 4.74ms만큼 위에 떠 있다. NMS를 빼면 셋이 거의 같은 거리만큼 떨어져 대각선에 내려앉는다. 망이 작아지면 forward는 짧아지는데 후처리는 따라 줄지 않으니, 작은 모델일수록 망만 재면 실제로 기다리는 시간을 크게 놓친다.",
          "이 절에서 가져갈 건 잣대다. 망만의 시간과 사용자가 기다리는 시간은 다를 수 있고, 둘을 나란히 적어야 무엇이 줄었는지 보인다. NMS를 어떻게 없앴는지는 YOLO 챕터의 몫이다.",
        ],
      },
    ],
    symbols: [
      "Latency: T4 GPU, TensorRT FP16, batch 1에서 후처리까지 넣어 잰 end-to-end latency. 논문이 보고한 값",
      "Latency^f: 같은 조건에서 forward만 잰 시간. 논문이 보고한 값",
      "post: 두 값의 차이. 이 장이 뺄셈으로 얻은 값이다",
    ],
    fine: [
      "숫자는 YOLOv10 논문(arXiv 2405.14458 v2) 표 1의 값이다. 후처리 몫은 Latency에서 Latency^f를 뺀 것으로, 논문이 따로 적은 값이 아니다.",
      "표의 시간은 COCO 검증 사진 전체의 평균이다. 물체가 많은 사진에서 NMS가 얼마나 걸리는지는 이 표로 알 수 없다.",
      "NMS는 TensorRT 플러그인으로 같은 T4에서 돌렸고 입출력 시간은 뺐다. 장치는 이 조합 하나다.",
    ],
    bridge: "두 논문 모두 무엇을 재는지를 바꿔서 숫자에 잡히지 않던 시간을 드러냈다. 이 장의 layer로 돌아가 보면 아직 세지 않은 게 하나 있다. ResNet의 병목 블록에는 conv 옆으로 입력을 그대로 출력에 더하는 shortcut이 붙어 있었다. 그 갈래(branch)는 쓸 때 시간을 얼마나 잡아먹을까.",
  },

  branch: {
    takeaway: "shortcut의 더하기는 FLOPs를 0.09% 늘리지만 이 장치에서 시간을 52% 늘린다. 학습에 꼭 필요한 갈래가 쓸 때는 memory traffic만 늘리는 짐이 된다.",
    essay: [
      {
        p: [
          "ResNet 챕터에서 깊은 망을 학습할 수 있게 해 준 바로 그 선, shortcut이다. 블록의 출력은 conv의 결과에 입력을 그대로 더한 conv(x) + x다. 이 장의 layer에 shortcut을 붙이고, 더하기는 conv가 끝난 뒤 따로 한 단계로 돈다고 하자.",
          "더하기는 출력 숫자마다 한 번, 200,704번이다. conv의 FLOPs에 비하면 0.09%고 파라미터는 하나도 없다. 숫자로는 거의 공짜다. 정말 공짜인지 shortcut을 켜 보자.",
        ],
        fig: "branch:steps",
      },
      {
        p: [
          "shortcut을 켜면 conv 뒤에 단계가 하나 붙는데, 계산 줄은 거의 비어 있고 메모리 줄만 길다. 더하기를 하려면 conv가 낸 feature map과 입력 feature map 두 장을 창고에서 가져오고, 더한 결과 한 장을 다시 써야 한다. 덧셈 한 번에 6바이트를 옮기니 arithmetic intensity가 0.17, ridge point 100보다 한참 아래인 전형적인 memory-bound 단계다.",
          "옮기는 바이트가 200,704 × 6 = 1,204,224바이트라 40GB/s로 이 단계 하나에만 30.1µs가 걸리고 블록 전체는 57.8µs에서 87.9µs가 된다. FLOPs는 0.09% 늘었는데 시간은 52% 늘었다. 게다가 입력 feature map은 conv가 끝났다고 지울 수도 없다. 더할 때까지 들고 있어야 한다.",
          "layer를 03절의 쪼갠 layer로 바꾸면 더 아프다. 원래 20.3µs짜리 layer에 같은 더하기가 붙어 50.4µs, 2.48배가 된다. layer가 가벼울수록 메모리만 쓰는 갈래의 몫이 커진다.",
          "그럼 쓸 때는 shortcut을 떼 버리면 되지 않을까. 쓸 때만 보면 그렇다. 근데 ResNet 챕터에서 본 대로 이 선이 없으면 깊은 망은 얕은 망보다도 학습이 안 됐다. 학습할 때 꼭 필요한 갈래가 쓸 때는 memory traffic만 늘리는 짐이 되는 것이다. RepViT 논문에도 바로 이 부담을 겨냥한 문장이 있다. 구조를 다시 매개변수화(re-parameterization)하면 쓸 때 skip connection에 드는 계산과 메모리 비용을 없앨 수 있다는 것이다.",
        ],
      },
    ],
    symbols: [
      "conv(x): 이 장이 들고 온 3×3 conv의 출력",
      "+ x: shortcut. 입력 feature map을 그대로 더한다",
      "두 max: 단계마다 계산 시간과 메모리 I/O 시간 가운데 긴 쪽. 단계와 단계는 차례로 돌므로 더한다",
    ],
    fine: [
      "실제 ResNet-50의 shortcut은 1×1, 3×3, 1×1 세 conv를 한꺼번에 건너뛰고 채널 256개짜리 feature map에 더해진다. 여기서는 이 장의 3×3 conv 하나에 붙여 셌다.",
      "더하기를 conv 단계 안에 묶어 돌리면(fusion) 쓰고 다시 읽는 몫이 사라진다. 그림은 따로 도는 경우다.",
      "장치는 02절과 같은 손으로 정한 값이다.",
    ],
  },
};

export const effRelated = {
  title: "이 챕터와 내 연구",
  text: "메모리 기반 이상 탐지는 사진의 patch마다 memory bank에 저장된 정상 patch 전부와 거리를 잰다. 이 장의 말로 하면 bank는 가중치와 같은 자리에 있다. 쓸 때마다 창고에서 가져와야 하는 고정된 숫자 더미다. patch 하나만 비교하면 bank의 숫자 하나를 가져와 MAC 한 번을 하는 셈이라 arithmetic intensity가 약 1이고, 이 장의 장치에서는 영락없는 memory-bound다. 사진 한 장의 patch 784개를 한꺼번에 비교하면 같은 bank를 한 번 가져와 784번 쓴다. bank에 patch 16,384개, patch마다 숫자 1,024개라고 손으로 정하면 arithmetic intensity가 약 750까지 올라 compute-bound가 된다. 05절의 batch와 똑같은 이야기다. coreset으로 bank를 줄이는 것도 모델을 줄이는 일처럼 보이지만, 실제로 아끼는 건 질의마다의 memory traffic과 MACs다.",
  link: "/anomaly/",
  linkText: "Anomaly detection, visually →",
};

/** Every label drawn on the efficiency canvases. */
export const effFig = {
  sweep: {
    map: "feature map", hint: "모서리를 끌어 보자", params: "파라미터", macs: "MACs", same: "그대로", base: "56×56 = 1",
    stamped: "찍은 자리", perPos: "한 자리에 MAC 36,864번 = 파라미터 수", size: "크기", kernels: "도장 한 벌: 커널 64개, 하나에 3×3×64",
  },
  area: {
    width: "파라미터 (커널 한 벌의 숫자 수)", height: "커널을 찍는 자리 H×W", base: "원래 layer", area: "넓이 = MACs",
    rows: ["파라미터", "자리 수", "MACs"], variants: ["원래", "해상도 절반", "채널 두 배", "1×1 커널"], rule: "MACs = 파라미터 × 자리 수", change: "바꾸기",
  },
  race: {
    compute: "계산", peak: "4 TFLOP/s", memory: "메모리 I/O", wait: "기다림", parts: ["가중치", "입력", "출력"], time: "이 layer의 시간",
    mb: "memory-bound", cb: "compute-bound", hint: "끝을 끌어 대역폭을 낮춰 보자", hintShort: "끝을 끌어 보자", bw: "대역폭",
  },
  roof: {
    x: "arithmetic intensity (FLOP/byte)", y: "낼 수 있는 FLOP/s", roofName: "지붕: 최대 계산 속도 4 TFLOP/s", slope: "비탈: 대역폭", ridge: "ridge point",
    ghost: "원래 자리", layer: "3×3 conv", hint: "좌우로 끌어 보자", intensity: "arithmetic intensity", speed: "낼 수 있는 속도", time: "시간",
    mb: "memory-bound", cb: "compute-bound", flops: "FLOPs는 그대로 2억 3121만", bw: "대역폭", reset: "원래 layer로",
  },
  anat: {
    input: "입력", mid: "depthwise 출력", output: "출력", both: "이웃과 채널을 한 번에", gather: "이웃 모으기", mix: "채널 섞기",
    per: "출력 숫자 하나에 드는 MAC", dw: "depthwise", pw: "pointwise", modes: ["보통 3×3", "depthwise + pointwise"], mode: "layer", replay: "다시 보기",
  },
  sepbars: {
    variants: ["보통 3×3", "dw+pw fusion", "dw+pw 따로"], rows: ["MACs", "memory traffic", "시간"], base: "보통 3×3 = 1",
    mb: "memory-bound", cb: "compute-bound", layer: "layer",
  },
  seproof: {
    names: ["보통 3×3", "dw+pw fusion", "dw", "pw"], hint: "비탈을 위아래로 끌어 보자", times: ["보통 3×3", "fusion", "따로"], head: "이 대역폭에서 걸리는 시간",
    faster: "배 빠름", slower: "배 느림", bw: "대역폭",
  },
  stages: {
    uses: "가중치 하나가 쓰이는 자리", names: ["layer1", "layer2", "layer3", "layer4"], lines: ["파라미터", "MACs", "activation", "시간"],
    hint: "좌우로 끌어 단계를 넘겨 보자", timeIs: "이 장치에서 걸리는 시간", rx: "FLOP/byte", ry: "FLOP/s", ridge: "ridge",
    mb: "memory-bound", cb: "compute-bound", stage: "단계",
  },
  lanes: {
    compute: "계산", memory: "메모리 I/O", weights: "가중치", maps: "사진마다 feature map", lat: "latency", thr: "throughput", perSec: "장/초",
    mb: "memory-bound", cb: "compute-bound", held: "옮기는 바이트", hint: "끌어서 사진을 더 넣어 보자", layer: "layer", layers: ["앞쪽 layer (layer1)", "뒤쪽 layer (layer4)"], n: "batch",
  },
  curve: {
    x: "latency (µs)", y: "throughput (장/초)", ceiling: "점선: 계산이 쉬지 않을 때 17,300장/초", layers: ["앞쪽 layer", "뒤쪽 layer"], batch: "batch",
    hint: "점을 끌어 보자", lat: "latency", perSec: "장/초",
  },
  rep: {
    x: "GMACs", up: ["위로 갈수록 빠르다 (iPhone 12 latency, batch 1)", "위로 갈수록 많이 처리한다 (RTX 3090, 큰 batch)"], params: "파라미터", perSec: "장/초",
    legend: ["RepViT", "EfficientFormerV2", "그 밖의 경량 모델"], tap: "점을 누르면 그 모델의 값이 나온다", source: "RepViT 논문 표 1",
    y: "세로축", ys: ["iPhone 12 latency", "RTX 3090 throughput"], mark: "표시", marks: ["없음", "같은 1.3 GMACs", "0.9ms의 두 모델", "뒤집히는 두 모델"],
  },
  yolo: {
    base: "이전 모델 = 1", rows: ["파라미터", "FLOPs", "forward latency", "end-to-end latency"], forward: "forward", post: "후처리", ap: "COCO AP",
    source: "YOLOv10 논문 표 1 · T4, TensorRT FP16, batch 1", pair: "비교", pairs: ["v9-C 대 v10-B", "v8-N 대 v10-N", "v8-S 대 v10-S"],
  },
  offset: {
    x: "forward latency (ms)", y: "end-to-end latency (ms)", diag: "후처리 0", head: "이전 모델의 후처리 몫", share: "end-to-end에서 차지하는 비율",
    toggle: "NMS", keep: "그대로", drop: "후처리 빼기",
  },
  branch: {
    x: "x", conv: "3×3 conv", sep: "dw+pw", y: "y", shortcut: "shortcut", compute: "계산", memory: "메모리 I/O", stepAdd: "더하기 단계", stepConv: "conv 단계",
    total: "합", rows: ["FLOPs", "memory traffic", "시간"], vsOne: "shortcut이 없을 때 대비", branches: "shortcut", opts: ["끔", "켬"], layer: "layer", layers: ["보통 3×3", "dw+pw fusion"],
  },
};
