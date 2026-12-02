import type { StudySection } from "./chapters";

/** The re-parameterization chapter as essays in the user's blog voice. Overlaid on the older section text by id (see rep-copy.ts). */

export const repIntro = {
  sub: "학습할 때는 branch가 셋인 블록으로 배우고, 쓸 때는 그 블록을 3×3 conv 하나로 바꿔 돌린다. 바꾸기 전과 후의 출력은 숫자 하나 다르지 않다. 5×5 사진 한 장 위에서 kernel을 직접 고쳐 가며 그 합치기를 해보고, RepVGG가 왜 빨라졌는지, 왜 굳이 branch로 학습하는지, 그리고 이 생각이 RepViT와 PBConv를 거쳐 LSNet에서 어디서 멈추는지 따라간다.",
  title: "이야기의 시작: 곱셈은 그대로인데 왜 느릴까",
  paragraphs: [
    "모델을 실제로 돌려 보면 금방 부딪히는 문제가 하나 있다. 정확도를 올리려고 블록을 복잡하게 만들수록 모델이 느려진다. 이상한 건 곱셈 횟수(FLOPs)로 세 보면 별로 늘지 않았는데도 느려진다는 점이다. ResNet의 shortcut처럼 branch가 여럿인 블록이 대표적이다. 학습은 잘 되는데, 쓸 때마다 branch를 하나씩 따로 계산하고, 결과를 메모리에 써 뒀다가 다시 읽어 와 더해야 한다.",
    "2021년 칭화대와 MEGVII의 Xiaohan Ding, Guiguang Ding 등이 낸 RepVGG의 아이디어는 생각보다 단순하다. 학습할 때는 branch가 셋인 블록으로 배우고, 학습이 끝나면 그 블록을 3×3 conv 하나로 바꿔 쓴다. 바꾼 뒤의 망은 어떤 사진을 넣어도 바꾸기 전과 똑같은 답을 낸다. 공사장의 비계를 떠올리면 된다. 지을 때는 비계를 둘러야 높이 올릴 수 있지만, 다 지으면 걷어 내고 건물만 쓴다. 근데 이제 걷어 낸 비계가 벽 속에 녹아 들어가 있을 뿐.",
    "한 구조의 가중치를 다른 구조의 가중치로 옮겨 적는다고 해서 이 방법을 structural reparameterization이라고 부른다. 같은 그룹은 이 생각을 계속 밀고 나갔다. RepViT는 mobile용 CNN의 depthwise conv에, PBConv는 kernel 안의 가운데가 아닌 자리에 같은 합치기를 썼다. LSNet은 kernel이 입력에 따라 바뀌는 연산을 들여오면서, 이 합치기가 어디서 멈추는지를 보여 준다.",
    "같이 들고 갈 재료는 딱 두 개다. 가로세로 5픽셀짜리 흑백 사진 한 장과 branch 셋짜리 블록 하나. 이 장이 끝날 때쯤이면 세 가지가 머릿속에 정리돼 있을 것이다. branch 셋이 어떻게 숫자 하나 틀리지 않고 kernel 하나가 되는지, 그게 FLOPs가 아니라 무엇을 줄여서 빨라지는지, 그리고 같은 함수인데 왜 굳이 branch를 단 모양으로 학습하는지.",
  ],
};

export const repEssay: Record<string, Partial<StudySection>> = {
  branches: {
    takeaway: "학습 때의 블록은 한 자리에서 3×3 창의 곱해서 더하기, 가운데 픽셀에 숫자 하나 곱하기, 가운데 픽셀 그대로를 따로 계산해 더한다. 곱셈은 1.11배밖에 안 늘지만, 쓸 때의 시간은 branch마다 feature map을 쓰고 다시 읽는 memory traffic 때문에 그보다 많이 는다.",
    essay: [
      {
        p: [
          "먼저 블록이 사진의 한 자리에서 실제로 무슨 계산을 하는지 보자. 사진은 가로세로 5픽셀, 채널 하나짜리 흑백 사진이고 픽셀마다 작은 정수가 적혀 있다. 블록 안에는 branch가 셋 있다. 3×3 conv, 1×1 conv, 그리고 입력을 아무것도 안 하고 그대로 내보내는 identity. 세 branch가 같은 사진을 받아 각자 계산하고, 블록은 세 결과를 자리끼리 더한다.",
          "아래에서 주황 창을 잡고 사진 위를 이리저리 옮겨보자.",
        ],
        fig: "branches:block",
      },
      {
        p: [
          "창이 어디에 있든 세 줄이 하는 일은 정해져 있다. 3×3 branch는 창 안의 픽셀 아홉 개와 kernel의 숫자 아홉 개를 같은 자리끼리 곱해서 더한다. 1×1 branch는 창 한가운데 픽셀 하나에 숫자 2를 곱하고, identity는 그 픽셀을 그대로 내보낸다. 사진 한가운데에서는 3×3 branch가 7을 내고, 가운데 픽셀이 2라 1×1 branch가 2 × 2 = 4, identity가 2를 낸다. 더하면 13이다. 이 13이 출력 feature map의 가운데 칸에 들어간다. 창이 지나간 자리마다 출력 map이 한 칸씩 채워진다.",
          "창을 가장자리로 끌고 가면 창의 일부가 사진 밖으로 삐져나간다. 사진 밖은 0이 적힌 칸으로 친다. 이걸 zero padding이라고 부른다. 그리고 하나 눈여겨볼 게 있다. 1×1과 identity 두 branch는 창 한가운데 픽셀 하나만 쓴다. 3×3 kernel의 가운데 숫자 −1도 바로 그 픽셀에 곱해진다. 같은 픽셀에 숫자 셋이 따로따로 곱해지고 있는 셈이다. 이 얘기는 02절에서 다시 꺼낸다.",
          "identity branch는 ResNet의 shortcut과 모양이 같다. 다른 점은 건너뛰는 게 conv 하나뿐이고, 더하기 전에 ReLU 같은 비선형이 끼어 있지 않다는 것이다. 실제 블록은 셋을 더한 뒤에 ReLU를 한 번 거는데, 이 장의 이야기는 전부 그 더하기 앞에서 끝나니 더하기까지만 따라가면 된다.",
        ],
      },
      {
        p: [
          "그럼 branch가 셋이면 계산도 세 배일까. 곱셈으로 세면 전혀 아니다. 한 자리에서 3×3 branch가 아홉 번, 1×1 branch가 한 번 곱하고 identity는 곱셈이 없다. 모두 열 번이라 3×3 conv 하나만 있을 때의 아홉 번보다 한 번 많은, 10 ÷ 9 = 1.11배다. 그런데 실제로 돌려 보면 그것보다 꽤 느리다.",
          "범인은 계산이 아니라 메모리 쪽에 있다. 실제 layer는 채널이 수십에서 수백 개라 feature map 한 장이 꽤 크다. branch마다 계산을 따로 시작하고, 결과 feature map을 메모리에 써 두고, 마지막 더하기에서 그걸 전부 다시 읽어 와야 한다. 아래는 손으로 정한 장치 하나에서 이 블록을 돌리는 시간이다. 채널 수를 바꿔 가며 두 줄의 길이를 비교해보자.",
        ],
        fig: "branches:cost",
      },
      {
        p: [
          "채널이 64개일 때 곱셈은 1.11배인데 시간은 1.84배다. 1×1 conv와 더하기는 곱셈이 금방 끝나 버려서 시간 대부분을 feature map을 읽고 쓰는 데 쓴다. 막대의 옅은 부분이 그 시간이다. 이렇게 계산보다 읽고 쓰는 양이 발목을 잡는 단계를 memory-bound라고 부르고, 메모리를 오가는 데이터의 양을 memory traffic이라고 부른다. branch 셋짜리 블록은 두 conv가 한 번씩 읽고 쓰고, 마지막 더하기가 세 장을 읽어 한 장을 쓰니 feature map을 여덟 번 옮긴다. conv 하나짜리는 읽고 쓰는 두 번이면 끝난다.",
          "채널을 줄일수록 차이는 더 벌어져서 16채널에서는 3.94배다. 반대로 채널을 늘리면 3×3 conv의 곱셈이 시간을 거의 다 차지해서 512채널에서 1.18배까지 좁혀진다. 결국 곱셈 수만 봐서는 이 블록이 얼마나 느린지 알 수가 없다는 얘기다. 효율 챕터에서 FLOPs와 latency가 어긋난다고 했던 게 딱 이 경우다. 그렇다면 쓸 때만이라도 branch를 없앨 수는 없을까.",
        ],
      },
    ],
    fine: [
      "사진과 kernel의 숫자는 설명을 위해 손으로 정했다. 채널은 하나다.",
      "시간 그림의 장치는 손으로 정했다. 초당 곱셈-덧셈 10조 번, 메모리 대역폭 초당 500GB, 숫자 하나 4바이트, 56×56 feature map 한 장(batch 1). kernel 하나의 시간은 곱셈 시간과 메모리 시간 가운데 큰 쪽으로 셌다(roofline).",
      "BatchNorm은 이미 conv에 접혀 있고 ReLU는 마지막 kernel에 붙어 있다고 쳤다. kernel을 띄울 때마다 드는 고정 시간과 Winograd 같은 3×3 전용 최적화는 넣지 않았다.",
    ],
    bridge: "세 branch 가운데 둘은 가운데 픽셀 하나만 쓰고, 3×3 kernel의 가운데 숫자도 그 픽셀에 곱해진다. 같은 픽셀에 숫자 셋을 따로 곱해서 더할 바에야, 곱할 숫자를 먼저 더해 두면 되지 않을까?",
  },

  merge: {
    takeaway: "1×1과 identity branch는 가운데만 차 있는 3×3 kernel로 고쳐 쓸 수 있다. 세 kernel을 자리끼리 더한 kernel 하나가 모든 자리에서 세 branch의 합과 똑같은 값을 낸다. branch 안에 비선형이 끼면 깨진다.",
    essay: [
      {
        p: [
          "01절에서 같은 픽셀에 숫자 셋이 따로 곱해지고 있었다. 곱할 숫자를 미리 더해 두면 어떨까. 방법은 허무할 정도로 단순하다. 1×1 branch의 숫자 2를 3×3 kernel의 한가운데에 적고 나머지 여덟 칸을 0으로 채운다. 이 kernel은 창의 가운데 픽셀에만 2를 곱하니 1×1 conv와 하는 일이 똑같다. identity도 가운데만 1인 3×3 kernel로 쓰면 된다. 아무것도 안 하는 branch마저 conv 하나로 적히는 셈이다.",
          "이렇게 세 kernel의 크기를 맞춘 다음 자리끼리 더해 kernel 하나로 만든다. 아래에서 kernel 칸을 위아래로 끌어 숫자를 바꿔보자. 볼 건 아래의 두 출력 map이다.",
        ],
        fig: "merge:edit",
      },
      {
        p: [
          "어느 칸을 어떻게 바꾸든 두 map은 한 몸처럼 같이 움직인다. 왼쪽은 세 branch를 따로 계산해서 더한 출력이고, 오른쪽은 합친 kernel 하나로 한 번에 계산한 출력이다. 25자리 모두 차이가 0이다.",
          "투명 필름 세 장을 떠올리면 쉽다. 필름마다 kernel의 숫자가 적혀 있고, 1×1과 identity의 필름에는 가운데에만 숫자가 있다. 사진 위에 세 장을 따로 대서 나온 값을 더하나, 세 장을 포개 겹친 숫자를 더한 한 장을 대나 결과는 같다. conv는 곱해서 더하기만 하는 linear 계산이라 kernel을 먼저 더하든 결과를 나중에 더하든 상관이 없다. LoRA 챕터에서 Wx + BAx를 (W + BA)x 하나로 합쳤던 것과 같은 종류의 계산이다.",
          "가장자리도 걱정할 필요가 없다. 1×1과 identity에서 온 숫자는 kernel의 가운데에만 있고, 가운데는 언제나 사진 안의 그 자리 픽셀에 놓인다. 그래서 zero padding이 결과를 바꾸지 않는다. RepVGG 논문이 두 conv의 stride를 같게 두고, 1×1 conv의 padding을 3×3보다 한 겹 적게(보통은 0) 두라고 적은 조건이 이 얘기다.",
          "합친 kernel의 가운데 값 2는 세 branch가 가운데 픽셀에 곱하던 −1, 2, 1을 더한 것이다. 그러니 사진 한가운데 픽셀을 1 올리면 가운데 출력은 정확히 2 오른다. 세 branch가 하던 일이 숫자 아홉 개에 전부 들어간 셈이다. 반대로 합친 kernel만 보고 원래 branch를 되찾을 수는 없다. 가운데 2를 세 숫자의 합으로 쪼개는 방법은 얼마든지 있으니까. 남는 건 합뿐이고, 쓸 때는 합만 있으면 된다.",
        ],
      },
      {
        p: [
          "그럼 무엇이 이 합치기를 깨뜨릴까. 그림에서 3×3 branch 안에 ReLU를 켜 보자. 처음 kernel 기준으로 3×3 branch의 출력 가운데 음수인 여섯 칸이 0으로 잘리면서 왼쪽 map만 바뀌고, 차이가 최대 4까지 벌어진다. 합친 kernel 쪽에는 ReLU를 끼워 넣을 자리가 없다. 더하기 전에 비선형이 하나라도 끼면 kernel을 먼저 더해 두는 계산이 성립하지 않는다. RepVGG가 branch 안에 비선형을 두지 않은 이유가 이것이다.",
        ],
      },
    ],
    fine: [
      "kernel 숫자는 −4에서 4 사이 정수로만 바뀌게 했다.",
      "채널이 하나라 1×1 conv가 숫자 하나 곱하기가 됐다. 채널이 여럿이면 출력 채널과 입력 채널의 짝마다 같은 계산을 한다.",
    ],
    bridge: "근데 실제 RepVGG 블록에는 branch마다 conv 뒤에 BatchNorm이 붙어 있다. BatchNorm은 평균을 빼고 표준편차로 나누는 계산이다. 곱해서 더하기가 아닌 게 끼어 있는데도 합칠 수 있을까?",
  },

  bn: {
    takeaway: "쓸 때의 BatchNorm은 기울기 γ/σ, 절편 β − γμ/σ인 직선 하나라서 기울기는 kernel에, 절편은 bias에 접혀 들어간다. 학습 때는 μ와 σ가 batch마다 바뀌어서 접을 수 없다.",
    essay: [
      {
        p: [
          "BatchNorm은 ResNet 챕터에서 conv마다 붙어 깊은 망의 학습을 안정시키던 그것이다. 채널마다 평균 μ를 빼고 표준편차 σ로 나눈 뒤 γ를 곱하고 β를 더한다. 문제는 쓸 때 μ와 σ를 어디서 가져오느냐다. 학습하는 동안 batch마다 구한 평균과 분산을 조금씩 섞어 따로 적어 두고(running mean, running variance), 학습이 끝나면 그 값을 고정한다. 그러니 쓸 때의 BatchNorm은 정해진 숫자 넷으로 하는 계산일 뿐이다.",
          "숫자 넷을 풀어 보면 들어온 값 z를 직선 하나에 통과시키는 일이다. 아래에서 직선 위의 두 점을 끌어 μ, σ, γ, β를 바꿔보자. 오른쪽 kernel이 어떻게 따라오는지 보면 된다.",
        ],
        fig: "bn:fold",
      },
      {
        p: [
          "직선을 아무리 비틀어도 일어나는 일은 두 가지뿐이다. 기울기 γ/σ가 kernel 아홉 칸에 그대로 곱해지고, 절편 β − γμ/σ가 bias라는 숫자 하나로 따로 붙는다. conv의 출력에 숫자를 곱하는 건 kernel에 그 숫자를 먼저 곱해 두는 것과 같기 때문이다. 이걸 BatchNorm folding이라고 부른다.",
          "처음 값 μ = 3, σ = 2, γ = 1, β = 0.5로 해보자. 가운데 자리의 conv 값 7이 BatchNorm을 지나면 (7 − 3)/2 + 0.5 = 2.5다. 접은 쪽은 γ/σ = 1/2을 곱해 반으로 줄인 kernel이 3.5를 내고, bias 0.5 − 1 × 3/2 = −1을 더해 똑같이 2.5다. 계산대에서 매번 환율을 곱하고 수수료를 더하는 대신, 가격표에 처음부터 원화 값을 고쳐 적어 두는 것과 같다.",
          "1×1 branch와 identity branch의 BatchNorm도 똑같이 접힌다. identity는 이제 가운데가 1이 아니라 γ/σ인 kernel이 된다. 세 branch 모두 kernel과 bias만 남으면 02절처럼 kernel끼리, bias끼리 더한다. 이 장의 숫자로는 합친 kernel 하나와 bias −2가 남고 가운데 자리에서 5.5가 나온다. branch마다 BatchNorm을 거쳐 더한 값과 같다.",
          "그럼 학습 때도 이렇게 미리 접어 두면 되지 않을까. 학습 때의 BatchNorm은 μ와 σ를 고정값이 아니라 함께 들어온 batch에서 그때그때 구한다. 우리 사진과 다른 사진 한 장이 같은 batch로 들어왔다고 하자. 아래에서 옆 사진의 밝기를 바꿔보자.",
        ],
        fig: "bn:batch",
      },
      {
        p: [
          "우리 사진은 하나도 안 바뀌었고 가운데 자리의 conv 값도 7 그대로인데, 옆 사진이 밝아질수록 batch 평균이 올라가면서 우리 사진의 출력이 끌려 내려간다. 옆 사진을 그대로 두면 2.27, 전체를 2만큼 밝게 하면 1.38이다. 같은 사진, 같은 자리인데 옆에 누가 있느냐에 따라 답이 달라지는 계산은 고정된 kernel 하나로 적을 수가 없다.",
          "추론 때로 바꾸면 μ와 σ가 고정값 3과 2에 박혀서 옆 사진이 뭐든 2.5가 나온다. 접을 수 있는 건 학습이 끝나 이 숫자들이 고정된 다음의 얘기다. 그리고 학습 때의 BatchNorm이 batch에 따라 달라진다는 이 성질은 05절에서 꽤 중요한 역할을 한다.",
        ],
      },
    ],
    fine: [
      "BatchNorm의 네 숫자는 손으로 정했다. σ에는 분산에 더하는 작은 ε이 들어 있다.",
      "실제 BatchNorm은 채널마다 숫자 넷을 따로 둔다. 채널이 하나라 한 벌이다.",
      "학습 때 그림의 batch는 사진 두 장이고, 평균과 표준편차는 두 사진의 3×3 branch 출력 50개로 실제로 계산했다. γ와 β는 추론 때와 같은 1과 0.5다.",
    ],
    bridge: "여기까지가 계산이다. branch 셋에 BatchNorm까지 붙은 블록도 쓸 때는 conv 하나와 bias 하나가 된다. 이런 블록만 쌓아 한 줄짜리 망을 만든 게 RepVGG다. 왜 굳이 이렇게까지 했고, 얻은 건 무엇일까?",
  },

  repvgg: {
    takeaway: "RepVGG는 branch를 학습 때만 두고, 쓸 때는 블록마다 3×3 conv 하나로 바꿔 VGG처럼 한 줄로 돌린다. 같은 B0이 정확도 75.14%를 그대로 둔 채 초당 1061장에서 1810장으로 빨라졌다.",
    essay: [
      {
        p: [
          "RepVGG는 칭화대, MEGVII, Aberystwyth 대학의 Xiaohan Ding, Xiangyu Zhang, Ningning Ma, Jungong Han, Guiguang Ding, Jian Sun이 쓴 CVPR 2021 논문이다. 출발점은 오래된 불만이었다. 2014년 VGG처럼 3×3 conv와 ReLU만 한 줄로 쌓은 망은 빠르고, 메모리도 덜 먹고, 고치기도 쉽다. GPU 라이브러리가 3×3 conv를 유독 잘 다듬어 놔서, 논문 표 1을 보면 같은 크기의 layer에서 3×3 conv가 1×1 conv보다 같은 시간에 3.8배 많은 연산을 해낸다. 문제는 정확도였다. 같은 조건으로 학습한 VGG-16의 ImageNet top-1은 72.21%에 그쳤다. 깊은 망이 잘 배우려면 ResNet처럼 branch가 있어야 했다.",
          "RepVGG가 바꾼 건 딱 하나, branch를 학습 때만 둔다는 것이다. 아래는 한 stage의 처음 네 layer다. 추론 때 모양으로 바꿔보자.",
        ],
        fig: "repvgg:stack",
      },
      {
        p: [
          "옆으로 뻗어 있던 1×1과 identity branch가 3×3 상자 안으로 빨려 들어가고, 남는 건 conv와 ReLU가 한 줄로 늘어선 VGG 모양이다. stage의 첫 layer는 stride 2로 크기를 반으로 줄여서 입력과 출력의 모양이 다르니 처음부터 identity branch가 없다. 나머지 layer는 01절부터 따라온 바로 그 블록이다.",
          "그럼 이걸로 얼마나 빨라졌을까. 논문 표 6은 같은 RepVGG-B0을 합치기 전 모양과 합친 뒤 모양으로 둘 다 재 놓았다. 아래에서 B0을 합쳐보자.",
        ],
        fig: "repvgg:speed",
      },
      {
        p: [
          "B0 점이 옆으로만 미끄러진다. 정확도는 75.14% 그대로인데 초당 처리하는 사진 수(throughput)가 1061장에서 1810장, 1.7배가 됐다. 같은 함수니까 정확도가 같은 건 당연하고, 빨라진 몫은 01절에서 본 그대로다. 줄어든 곱셈은 한 자리에서 열 번 중 한 번뿐이고, 진짜로 사라진 건 branch마다 따로 돌던 계산과 중간 feature map을 쓰고 다시 읽던 memory traffic이다.",
          "비슷한 크기의 ResNet과 놓고 보면 네 쌍 모두 RepVGG가 오른쪽 위에 있다. 정확도는 같거나 조금 높고 더 빠르다. 논문 초록이 앞세운 쌍은 RepVGG-A2와 ResNet-50인데, top-1이 76.48% 대 76.31%로 비슷하고 throughput이 1322장 대 719장, 83% 빠르다. VGG-16은 왼쪽 아래 구석에 있다. 똑같이 한 줄짜리 망인데 RepVGG-A0은 VGG-16보다 조금 더 정확하면서 여덟 배 가까이 빠르다.",
          "물론 조건은 따져 봐야 한다. 이 속도는 1080Ti 한 종류에서 batch 128로 잰 throughput이다. 사진 한 장을 받자마자 답해야 하는 mobile 기기의 latency와는 다른 얘기고, 논문도 RepVGG가 GPU와 전용 칩을 겨냥했으며 전력이 작은 기기에서는 MobileNet 같은 모델이 나을 수 있다고 적었다.",
        ],
      },
    ],
    fine: [
      "그림의 점은 모두 RepVGG 논문(arXiv 2101.03697v3)의 값이다. 네 쌍과 VGG-16은 표 4, B0의 두 자리는 표 6에서 왔다. 둘 다 ImageNet 120 epoch, 1080Ti, batch 128, fp32다.",
      "표 4의 B0 속도는 1817장으로 표 6의 1810장과 조금 다르다. 같은 표 안의 숫자끼리 비교하려고 B0은 표 6을 썼다.",
      "stage 그림에는 처음 layer 네 개의 모양만 그렸다. 실제 RepVGG-A는 stage마다 layer가 1, 2, 4, 14, 1개다.",
    ],
    bridge: "남는 질문이 있다. 학습이 끝난 RepVGG는 conv 한 줄과 똑같은 함수다. 그렇다면 처음부터 그 한 줄을 학습시켜도 같은 곳에 닿아야 하지 않을까? 그런데 표 6에서 branch 없이 학습한 B0은 72.39%였다.",
  },

  why: {
    takeaway: "branch는 망이 표현할 수 있는 함수를 늘리지 않는다. 같은 kernel을 다른 숫자들로 나눠 적으니 gradient의 한 step이 달라질 뿐이다. 합친 뒤 같은 함수라는 건 계산이고, branch로 학습하면 더 좋아진다는 건 실험 결과다.",
    essay: [
      {
        p: [
          "여기서 좀 이상한 점이 생긴다. 학습이 끝난 RepVGG는 conv 한 줄과 완전히 같은 함수다. 거꾸로 어떤 3×3 kernel이든 가운데 값을 나눠 가지면 branch 셋으로 적을 수 있다. branch가 있든 없든 망이 표현할 수 있는 함수는 똑같다는 얘기다. 그런데 표 6에서 처음부터 한 줄로 학습한 B0은 72.39%로, branch로 학습한 75.14%보다 2.75%포인트 낮았다. 갈 수 있는 곳이 같은데 도착한 곳이 다르다면, 달라진 건 가는 길이다.",
          "그 길이 어떻게 달라지는지 작은 문제로 보자. 01절의 사진에 목표 kernel을 댄 출력 25개를 정답으로 두고, kernel의 가운데 값과 윗줄 가운데 값 두 개만 학습한다. 아래 평면이 그 두 숫자에 대한 loss 지형이다. 출발점을 끌어다 놓고 두 길을 비교해보자.",
        ],
        fig: "why:path",
      },
      {
        p: [
          "합친 kernel을 직접 고치는 쪽은 등고선에 수직으로, 곧 gradient의 반대 방향으로 내려간다. branch로 고치는 쪽은 가운데 값 방향으로 기울어서 간다. 가운데 값은 3×3 branch의 가운데와 1×1 branch의 숫자, 손잡이 두 개의 합이다. 둘이 같은 gradient를 받아 함께 돌아가니 한 step에 두 배를 움직인다. 처음 출발점에서 첫 step에 합친 쪽은 가운데 값이 0.10 움직이고 branch 쪽은 0.21 움직인다. learning rate는 같은데도 그렇다.",
          "그렇다고 도착점이 달라지지는 않는다. 이 작은 문제는 답이 하나뿐이라 200 step쯤 가면 두 길 모두 목표 kernel에 닿는다. 중간에 branch 쪽 loss가 더 빨리 주는 것(20 step에 0.32 대 0.56)도 이 문제의 사정일 뿐이다. 이 예가 보여 주는 건 딱 하나, 같은 함수를 적는 숫자의 모양이 바뀌면 학습의 step이 바뀐다는 것이다. 그 길이 더 좋은 곳으로 이끄는지는 깊은 망과 학습 때의 BatchNorm과 수많은 사진이 함께 있어야 생기는 일이라 손으로 만든 문제로는 알 수 없다.",
          "그래서 여기부터는 실험을 봐야 한다. 아래는 RepVGG-B0을 120 epoch 학습하면서 branch를 하나씩 빼 본 표 6이다. branch를 켜고 꺼보자.",
        ],
        fig: "why:ablation",
      },
      {
        p: [
          "branch를 다 끄면 72.39%, identity만 켜면 74.79%, 1×1만 켜면 73.15%, 둘 다 켜면 75.14%다. 그런데 쓸 때의 모양은 네 경우 모두 똑같은 conv 한 줄이다. 쓸 때 같은 모양의 망이 학습 때의 모양에 따라 2.75%포인트 차이가 난 것이다.",
          "그럼 branch의 무엇이 효과를 냈을까. 논문 표 7이 실마리를 준다. 3×3 kernel에 가운데 1을 그냥 더해 놓고 그 합을 conv 하나로 학습하면(Trivial Re-param) 73.51%이고, BatchNorm을 branch마다 두지 않고 더한 뒤에 하나만 두면 73.52%다. 둘 다 75.14%에 한참 못 미친다. 논문의 설명은 03절의 그 성질로 돌아간다. 학습 때의 BatchNorm은 batch에 따라 달라지는 비선형 계산이라, branch마다 BatchNorm이 붙은 블록과 똑같이 학습되는 conv 하나는 만들 수가 없다는 것이다. 쓸 때 같다고 학습 때도 같은 건 아니다.",
          "branch 안에 ReLU를 넣으면 75.69%로 더 오르기도 한다. 하지만 02절에서 봤듯이 더하기 전에 비선형이 끼면 합치기가 깨진다. 논문도 쓸모는 없고 비교로만 남긴다고 적었다.",
        ],
      },
    ],
    fine: [
      "loss 지형은 kernel 아홉 칸 가운데 가운데 값과 윗줄 가운데 값만 움직이고, 나머지 일곱 칸은 목표 kernel 값에 고정한 단면이다.",
      "loss는 25자리 차이 제곱 평균의 절반이고 learning rate는 0.05다. 목표 kernel과 출발점은 손으로 정했다.",
      "branch 쪽은 3×3 branch의 가운데와 1×1의 숫자를 따로 고치지만 출력에는 그 합만 들어가므로, 단면에서는 가운데 값의 gradient에 2를 곱한 것과 같다. identity에는 고칠 숫자가 없다.",
      "막대의 숫자는 RepVGG 논문 표 6의 값이다(RepVGG-B0, ImageNet 120 epoch). 합치기 전 속도도 표 6에서 왔다.",
    ],
    bridge: "RepVGG는 GPU에서 큰 batch로 잰 throughput을 앞세웠다. 사진 한 장을 받아 바로 답해야 하는 mobile의 작은 망에서도 이 합치기가 쓸모가 있을까? 그리고 1×1이 아닌 작은 kernel을 가운데가 아닌 자리에 둬도 합쳐질까?",
  },

  repvit: {
    takeaway: "작은 kernel의 창이 3×3 창 안에 있고 kernel이 고정되어 있으면, 채널마다든 가운데가 아닌 자리든 더해서 kernel 하나로 만들 수 있다. RepViT는 mobile CNN의 depthwise conv에서 쓸 때의 skip connection을 없앴고, PBConv는 창 안의 자리마다 다른 몫을 학습 때만 배운다.",
    essay: [
      {
        p: [
          "휴대폰처럼 사진 한 장을 받자마자 답해야 하는 기기를 생각해보자. mobile용 CNN은 보통의 conv 대신 depthwise conv를 쓴다. 채널마다 자기 3×3 kernel을 따로 걸고 채널끼리는 섞지 않는 conv다. 곱셈이 확 줄어드는 대신 계산에 비해 읽고 쓰는 양이 많아서, 01절의 말로 하면 거의 언제나 memory-bound다.",
          "합치기 자체는 채널 하나만 떼어 보면 01절의 사진 그대로라 채널마다 따로 하면 끝이다. 궁금한 건 얼마나 빨라지느냐다. 01절과 같은 장치에서 이번엔 depthwise 블록을 돌려보자. 채널 수를 바꿔 보고, 보통 conv와도 번갈아 비교해보자.",
        ],
        fig: "repvit:dw",
      },
      {
        p: [
          "depthwise에서는 채널 수를 아무리 바꿔도 4.00배에서 꿈쩍도 안 한다. 곱셈이 워낙 적어서 세 kernel이 모두 memory-bound이고, 옮기는 feature map이 여덟 번 대 두 번이니 시간도 딱 그 비율로 난다. 채널이 적은 망일수록, 그리고 depthwise일수록 branch를 없애는 효과가 크다는 얘기다.",
          "RepViT는 칭화대의 Ao Wang, Hui Chen, Zijia Lin, Guiguang Ding과 Sheffield 대학의 Jungong Han이 쓴 CVPR 2024 논문이다. 출발점은 mobile CNN인 MobileNetV3-L이었고, 가벼운 ViT의 설계를 하나씩 옮겨 오면서 iPhone 12에서 latency를 쟀다. 첫 단계에서 depthwise conv를 블록 앞으로 떼어 내고, 학습 때만 3×3 depthwise, 1×1 depthwise, identity의 branch 셋으로 만들었다. 쓸 때는 depthwise conv 하나만 남으니 skip connection에 드는 계산과 메모리 비용이 사라진다고 논문은 적었다. 이 단계에서 latency가 1.01 ms에서 0.81 ms로 줄었다. 다만 이 단계는 SE layer의 자리도 함께 옮겼고, 정확도는 71.5%에서 68.3%로 잠깐 떨어졌다가 다음 단계들에서 되찾는다.",
          "합치기만의 정확도 몫은 표 6이 잰다. 학습 때 branch를 빼면 RepViT-M0.9가 78.47%, 두면 78.74%다. 0.2%포인트 남짓이라 작아 보이지만, 쓸 때의 모양이 같으니 latency를 조금도 늘리지 않고 얻는 몫이다.",
        ],
      },
      {
        p: [
          "그렇다면 1×1이 아닌 작은 kernel도 3×3에 합칠 수 있을까. 가운데가 아니라 한쪽 줄이나 귀퉁이에 놓인 kernel이라면? 아래에서 작은 kernel을 골라 3×3 창 안팎으로 끌고 다녀보자.",
        ],
        fig: "repvit:pb",
      },
      {
        p: [
          "작은 kernel이 3×3 창 안에 있는 한 어디에 놓든 그 숫자를 3×3 kernel의 해당 칸에 적어 더하면 끝이다. 따로 계산해 더한 값과 합친 kernel 하나로 계산한 값이 언제나 같다. 1×3을 가운데 줄에 두면 출력 자리의 왼쪽, 자기, 오른쪽 픽셀을 보는데, 이건 3×3 창의 가운데 줄과 정확히 같은 자리다. 02절과 같은 이유, 곧 모든 branch가 같은 창 안의 픽셀을 곱해서 더하기만 한다는 이유로 맞아떨어진다.",
          "작은 kernel을 창 밖으로 밀면 얘기가 달라진다. 합치는 것 자체는 여전히 되지만 3×3에 다 들어가지 않아서 kernel이 5×5로 커진다. 그러면 쓸 때 곱셈이 25/9배로 늘어나니, 쓸 때 계산을 늘리지 않는다는 재매개변수화의 장점이 사라진다.",
          "같은 그룹의 PBConv(Tianxiang Hao, Hui Chen, Guiguang Ding, IJCAI 2025)가 창 안의 이 자유를 쓴다. 저자들은 학습이 끝난 kernel의 아홉 자리가 똑같이 중요하지 않다는 데서 출발했다. 자리마다 가중치 크기의 분포는 과제와 데이터와 구조마다 다르고, 크기가 큰 자리를 지우면 성능이 더 떨어졌다. 그래서 작은 kernel 여러 개로 아홉 자리를 빠짐없이 덮는 조합을 무작위로 열 개 만들어 잠깐씩 학습해 보고, 초반 kernel의 자리별 크기가 얼마나 퍼졌는지를 보고 하나를 고른다. ImageNet의 ResNet-18에서 70.75%가 72.08%가 됐고, 학습이 끝나면 모든 branch가 원래의 3×3 하나로 합쳐지니 쓸 때의 계산은 그대로다.",
        ],
      },
    ],
    fine: [
      "시간 그림은 01절과 같은 손으로 정한 장치다. 실제 mobile 컴파일러는 연산을 묶어 돌리기도 해서 비율이 이렇게 깔끔하게 나오지 않는다.",
      "작은 kernel의 숫자는 손으로 정했다. 출력 자리는 사진 한가운데에 두었다.",
      "RepViT의 숫자는 arXiv 2307.09283v8, PBConv의 숫자는 IJCAI 2025 논문 표 1에서 왔다.",
    ],
    bridge: "지금까지의 kernel은 모두 자리와 사진에 상관없이 같은 아홉 숫자였다. 그래서 branch를 미리 더해 둘 수 있었다. kernel의 숫자가 자리마다, 사진마다 입력에서 새로 만들어진다면 어떻게 될까?",
  },

  lsnet: {
    takeaway: "고정 kernel은 자리와 사진에 상관없이 같은 숫자라서 branch를 미리 더해 둘 수 있다. LS convolution의 가중치는 넓게 본 입력에서 자리마다 새로 계산되니, 그 부분에는 미리 합칠 kernel이 없고 쓸 때도 계산해야 한다.",
    essay: [
      {
        p: [
          "지금까지의 합치기는 전부 한 가지 사실에 기대고 있었다. kernel이 자리와 사진에 상관없이 똑같은 아홉 숫자라는 것. LSNet은 바로 이 가정을 버린다.",
          "LSNet은 RepViT와 같은 저자들의 CVPR 2025 논문이고, 제목 See Large, Focus Small이 방법을 그대로 요약한다. 이웃을 섞는 일을 둘로 쪼갠다. 이웃과의 관계를 재는 일, 그리고 잰 관계대로 이웃의 값을 모으는 일. 보통의 conv에서는 둘 다 고정 kernel이 하고, self-attention에서는 둘이 같은 넓이에서 일어난다. LS convolution은 넓게 재고 좁게 모은다. 넓게 보는 단계(large-kernel perception)가 1×1 conv, 7×7 depthwise conv, 다시 1×1 conv를 거쳐 자리마다 3×3 가중치를 만들면, 좁게 모으는 단계(small-kernel aggregation)가 그 가중치로 그 자리의 3×3 이웃을 곱해 더한다.",
          "5×5 사진에서 장난감으로 만들어 보자. 넓게 보기는 그 자리를 가운데 둔 5×5 창의 평균 하나로 줄이고, 그 평균의 두 배를 kernel의 윗줄 가운데 값에 더해 그 자리의 가중치로 쓴다. 사진 한가운데에서는 평균이 30 ÷ 25 = 1.2라 윗줄 가운데 가중치가 1에서 1 + 2 × 1.2 = 3.4로 커진다. 그 자리 픽셀이 3이니 출력은 고정 kernel의 7에 2.4 × 3 = 7.2가 더해진 14.2다. 이제 왼쪽 위 모서리 픽셀을 위아래로 끌어보자. 이 픽셀은 가운데 자리의 3×3 창 밖에 있다.",
        ],
        fig: "lsnet:far",
      },
      {
        p: [
          "고정 3×3 kernel이라면 창 밖 픽셀을 아무리 바꿔도 가운데 출력은 7에서 꿈쩍도 안 한다. 장난감 LS 식에서는 달라진다. 모서리 픽셀이 넓은 창 안에는 들어 있어서 평균이 오르고, 윗줄 가운데 가중치가 커지면서 출력이 따라 오른다. 모서리를 6으로 올리면 14.2가 15.4가 된다. 좁은 창 안의 픽셀은 하나도 안 바뀌었는데 가중치가 바뀌어 출력이 바뀐 것이다. 아래 map을 보면 고정 kernel이었다면 25자리 모두 같았을 가중치가 자리마다 다르고, 모서리를 건드리면 그 픽셀을 넓은 창에 넣는 아홉 자리만 바뀐다.",
          "미리 합칠 수 없는 이유가 여기서 바로 나온다. 가중치가 입력에서 계산되니 사진을 넣어 보기 전에는 그 자리의 kernel이 존재하지 않는다. 더 근본적으로는 계산이 더 이상 linear가 아니다. 사진 전체를 s배 해보자.",
        ],
        fig: "lsnet:scale",
      },
      {
        p: [
          "고정 kernel의 출력은 직선을 따라간다. s = 2면 정확히 두 배인 14다. LS 식은 위로 휘어서, 14.2의 두 배인 28.4가 아니라 42.8이 된다. 가중치도 입력을 따라 커지니 입력이 두 번 곱해진 꼴이다. 02절의 합치기는 linear라는 성질 위에 서 있었으니 여기서는 설 자리가 없다.",
          "그렇다고 LSNet 전체가 합칠 수 없는 건 아니다. 공개 코드를 보면 LSNet은 한 stage 안에서 블록을 번갈아 쌓는다. 첫째, 셋째처럼 홀수 번째 블록은 RepViT에서 본 branch 셋짜리 depthwise 모듈(RepVGGDW)을 쓰고, 여기에는 합치는 함수(fuse)가 붙어 있다. 짝수 번째 블록은 LS convolution을 쓰는데(마지막 stage는 attention), 거기에는 그런 함수가 없다. 고정된 부분은 합치고, 입력에 따라 바뀌는 부분은 쓸 때도 계산한다.",
          "결과는 어땠을까. ImageNet에서 LSNet-B는 같은 표의 RepViT-M1.1과 FLOPs가 1.3G로 같으면서 top-1이 80.3% 대 79.4%로 높고, RTX3090에서 잰 throughput도 3996장 대 3604장으로 조금 많다. LSNet-T를 100 epoch 학습한 비교에서는 좁게 모으는 단계를 고정 kernel의 depthwise conv로 바꾸면 정확도가 1.5%포인트 떨어졌다. 다만 이 논문의 표에는 mobile latency가 없다. 입력에서 가중치를 만드는 계산이 휴대폰에서 실제로 얼마나 걸리는지는 이 표로는 알 수 없다.",
        ],
      },
    ],
    fine: [
      "LS 식은 채널 하나짜리 장난감이다. 넓게 보기를 5×5 평균 하나로 줄였고, 실제 LS convolution의 1×1 conv, 정규화, 비선형, 채널 묶음(group)은 뺐다. 식과 숫자는 손으로 정했다.",
      "LSNet의 숫자는 arXiv 2503.23135v1의 표 1과 표 7에서 왔다. 공개 코드는 저자들의 GitHub 저장소(jameslahm/lsnet)의 model/lsnet.py를 보았다.",
    ],
    bridge: "이 챕터는 사진 한 장을 분류하는 backbone을 빠르게 하는 이야기였다. 물체 여럿의 자리와 클래스를 한꺼번에 내야 하는 detection에서는 backbone 뒤에도 시간이 든다. 한 물체 위에 겹쳐 뜬 bounding box를 지우는 NMS가 그렇다. 그 단계는 왜 필요했고, 없앨 수 있을까? 다음 챕터의 YOLOv10이 이 질문에서 시작한다.",
  },
};

/** Every label drawn on the canvases. */
export const repFig = {
  block: {
    image: "입력 사진 5×5", pad: "회색 칸은 사진 밖 (zero padding, 0)", b3: "3×3 branch", b1: "1×1 branch", b0: "identity branch",
    sum: "세 branch의 합", out: "출력 feature map", hint: "주황 창을 끌어 보자", fill: "창이 지나간 자리가 채워진다", clear: "출력 map 비우기", all: "전부 채우기",
  },
  cost: {
    conv3: "3×3 conv", conv1: "1×1 conv", add: "더하기", merged: "합친 3×3 conv", dw3: "3×3 dw", dw1: "1×1 dw", mergedDw: "합친 3×3 dw",
    trained: "branch 셋 그대로", mergedRow: "합친 뒤", compute: "곱셈에 쓴 시간", memory: "메모리를 기다린 시간", maps: "feature map 이동", times: "번",
    mac: "곱셈", time: "시간", us: "µs", ch: "채널 수 C", kind: "conv 종류", std: "보통 conv", dw: "depthwise conv",
    device: "손으로 정한 장치 · 56×56 feature map 한 장",
  },
  merge: {
    k3: "3×3 branch", k1: "1×1 branch", id: "identity", merged: "합친 kernel", centre: "합친 kernel의 가운데", input: "입력 사진",
    sep: "세 branch를 따로 계산해 더함", one: "합친 kernel 하나로", sepShort: "따로 계산해 더함", oneShort: "합친 kernel 하나로",
    gap: "25자리 최대 차이", hint: "칸을 위아래로 끌어 보자", relu: "3×3 branch 안에 ReLU", on: "켬", off: "끔", reset: "kernel 되돌리기", replay: "다시 보기", cut: "ReLU에 잘린 자리",
  },
  fold: {
    z: "conv 출력 z", y: "BatchNorm 출력", hA: "(μ, β)", hB: "(μ + σ, β + γ)", slope: "기울기 γ/σ", icept: "절편 β − γμ/σ", dots: "사진 25자리의 z",
    k: "3×3 branch kernel", kf: "접은 kernel", times: "× γ/σ", bias: "bias", viaBn: "conv 뒤에 BatchNorm", viaFold: "접은 kernel + bias",
    centre: "가운데 자리 z = 7", hint: "두 점을 끌어 보자", reset: "처음 값으로",
  },
  batch: {
    mode: "언제", train: "학습 때", infer: "추론 때", ours: "우리 사진", other: "옆 사진", shift: "옆 사진 밝기",
    line: "3×3 branch 출력 z, 사진마다 25개", mean: "μ", sd: "σ", fixed: "고정된 μ = 3, σ = 2", stats: "batch 50개에서 구한 μ, σ",
    out: "우리 사진 가운데의 BatchNorm 출력", z7: "가운데 z = 7 (그대로)",
  },
  stack: {
    mode: "모양", train: "학습 때", deploy: "추론 때", layer: "layer", stride: "stride 2", relu: "ReLU", id: "identity",
    ops: "kernel 실행", writes: "feature map 쓰기", times: "번", note: "한 stage의 처음 네 layer",
  },
  speed: {
    x: "초당 처리하는 사진 수 (1080Ti, batch 128)", y: "ImageNet top-1 %", seg: "RepVGG-B0", before: "합치기 전", after: "합친 뒤",
    b0: "RepVGG-B0", same: "정확도 75.14%는 그대로", src: "논문 표 4, 표 6 · 120 epoch", per: "장/초", tap: "점을 누르면 짝이 보인다",
  },
  path: {
    x: "kernel 가운데 값", y: "윗줄 가운데 값", merged: "합친 kernel을 직접", branch: "branch로", target: "목표 kernel", hint: "출발점을 끌어 보자",
    step: "step", loss: "loss", reset: "출발점 되돌리기", first: "첫 step에 가운데 값이 움직인 양",
  },
  abl: {
    id: "identity branch", one: "1×1 branch", on: "켬", off: "끔", train: "학습 때 모양", deploy: "쓸 때 모양", same: "네 경우 모두 같다",
    acc: "top-1", speed: "합치기 전 초당 사진 수", src: "RepVGG-B0 · ImageNet 120 epoch · 논문 표 6", all: "네 경우",
  },
  small: {
    shapes: ["1×1", "1×3", "3×1", "2×2"], pick: "작은 kernel", win: "3×3 창", placed: "3×3 칸에 적음", base: "3×3 branch", merged: "합친 kernel",
    merged5: "합친 kernel (5×5로 커짐)", out: "3×3 창을 벗어났다", outNote: "합치면 5×5 kernel, 곱셈 25/9배", sep: "따로 계산해 더함", one: "합친 kernel 하나로", gap: "25자리 최대 차이",
    hint: "주황 kernel을 끌어 보자", centre: "가운데 자리",
  },
  far: {
    wide: "넓게 보는 5×5 창", narrow: "좁게 모으는 3×3 창", corner: "모서리", fixed: "고정 3×3 kernel", ls: "LS 식 (장난감)", wts: "LS 가중치", kernel: "고정 kernel",
    mean: "넓게 본 평균", map: "25자리마다 쓰인 윗줄 가운데 가중치", changed: "모서리 때문에 바뀐 자리", hint: "위아래로 끌어 보자", reset: "모서리 되돌리기", out: "가운데 출력",
  },
  scale: {
    s: "사진 전체 × s", out: "가운데 자리 출력", fixed: "고정 3×3", ls: "LS 식", line: "LS를 s = 1에서 직선으로 늘렸다면", hint: "끌어 보자",
  },
};
