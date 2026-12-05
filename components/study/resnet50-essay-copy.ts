import type { StudySection } from "./chapters";

/** ResNet-50 sections rewritten as essays: narration between full-width figures. Overlaid on the older section text by id.
 *  Every number here is printed by resnet50-essay-math.ts or resnet50-math.ts. */
export const rnEssay: Record<string, Partial<StudySection>> = {
  one: {
    takeaway: "shortcut이 없는 layer는 가중치가 0이면 입력을 지우고, 있는 layer는 가중치가 0이면 입력을 그대로 내보낸다. 할 수 있는 계산은 같고, w = 0에서 하는 일만 다르다.",
    essay: [
      {
        p: [
          "프롤로그의 생각 실험에서 출발해보자. 잘 학습된 20-layer 망 뒤에 layer를 하나 더 얹는다. 새 layer가 받은 걸 그대로 내보내기만 하면 망의 답은 하나도 달라지지 않는다. 손해 볼 일이 전혀 없다.",
          "그 새 layer 하나만 떼어서 보자. layer가 실제로 받는 건 feature map이라는 큰 숫자 배열이지만, 여기서는 그중 숫자 하나만 따라간다. 값은 2다. layer가 하는 계산도 가중치 w를 곱하는 곱셈 한 번으로 줄인다. 아래에서 점을 끌어 w를 바꿔보자. 출력이 입력 2와 같아지는 건 w가 얼마일 때일까.",
        ],
        fig: "one:line",
      },
      {
        p: [
          "shortcut을 끈 채로 끌어 보면 출력이 2가 되는 건 w가 정확히 1일 때뿐이다. w가 0이면 출력도 0이다. 이런 layer에게 w = 0은 아무것도 안 하는 게 아니라 들어온 걸 지워 버리는 것이다.",
          "문제는 학습이 바로 그 0 근처에서 시작한다는 점이다. 신경망의 가중치는 0 주변의 작은 난수에서 출발한다. 그러니 새로 얹은 layer는 입력을 지우는 자리 근처에서 출발해, 본전인 w = 1까지 스스로 찾아가야 한다. layer를 얹는 순간 망은 일단 나빠지고 보는 것이다.",
          "이제 shortcut을 켜 보자. layer의 출력에 입력을 그대로 더해 주는 선 하나다. 직선이 왼쪽으로 정확히 1만큼 미끄러지고, 출력이 2가 되는 자리가 w = 0으로 옮겨 온다. 식으로 쓰면 2 + w × 2 = (1 + w) × 2라서 이 layer가 할 수 있는 계산은 하나도 늘거나 줄지 않았다. 바뀐 건 w = 0일 때 무슨 일이 일어나느냐뿐이다. 근데 학습이 늘 0 근처에서 출발한다는 걸 생각하면 이게 작은 차이가 아니다.",
          "이때 더해지는 양 w × 2를 F(x)라고 쓰고 residual이라 부른다. 출력에서 입력을 빼고 남은 나머지라는 뜻이다. F를 계산하는 길을 residual branch, 입력을 그 옆으로 돌려 더해 주는 선을 shortcut 또는 skip connection이라 한다. ResNet의 Res가 바로 이 residual이다. 원고 고치기로 치면 shortcut 없는 layer는 원고를 처음부터 다시 쓰는 사람이고, shortcut 있는 layer는 원고는 그대로 두고 빨간 펜으로 고칠 곳만 적는 사람이다. 고칠 데가 없으면 아무것도 안 적으면 되고, 그게 w = 0이다.",
        ],
      },
      {
        p: [
          "실제 layer에서는 w가 숫자 하나가 아니다. 256채널을 받아 256채널을 내는 3×3 conv 하나에만 가중치가 589,824개 있다. 이 layer가 입력을 그대로 통과시키려면 가중치가 어떤 모양이어야 할까. 아래는 채널 수를 줄여서 그 가중치를 한 장에 펼친 것이다. 작은 칸 하나가 가중치 하나이고, 선으로 나뉜 3×3 묶음 하나는 출력 채널 하나가 입력 채널 하나를 볼 때 쓰는 kernel 조각이다.",
        ],
        fig: "one:pattern",
      },
      {
        p: [
          "shortcut이 없으면 그대로 통과시키는 가중치는 아주 특정한 무늬여야 한다. 출력 채널마다 자기와 같은 번호의 입력 채널, 그 kernel의 한가운데 한 칸만 1이고 나머지는 전부 0이어야 한다. 대각선을 따라 주황 점이 박힌 게 그 무늬다. 256채널이면 589,824칸 중 256칸이다. 학습을 시작할 때 가중치는 0 주변에 표준편차 0.03쯤으로 흩어져 있으니, 그 256칸은 각자 표준편차의 34배쯤 떨어진 1까지 가야 한다.",
          "shortcut을 켜면 주황 점이 통째로 사라진다. 이제 그대로 통과는 가중치가 전부 0인 상태이고, 가중치 하나하나는 이미 그 근처에서 출발한다. 다만 여기까지 본 건 그대로 통과가 가중치 공간의 어디에 있느냐일 뿐이다. 깊은 망이 실제로 왜 학습되지 않았는지는 아직 하나도 설명하지 못했다. 그걸 보려면 layer를 여러 개 쌓아 봐야 한다.",
        ],
      },
    ],
    fine: [
      "layer의 계산을 가중치 하나를 곱하는 곱셈으로 줄였다. 실제 layer는 conv이고, 음수를 0으로 바꾸는 ReLU도 거친다. ReLU의 자리는 11절에서 다룬다.",
      "가중치 펼침 그림은 3×3 conv를 C채널에서 C채널로 그린 것이다. 출발점의 난수는 He 초기화, 곧 표준편차 √(2/(9C))로 뽑았다. 256채널이면 표준편차가 0.03이다.",
      "가중치 하나하나가 0 근처라는 뜻이지 layer 전체의 출력이 0이라는 뜻은 아니다. 난수 가중치로 계산한 F(x)는 0이 아니다.",
    ],
  },

  chain: {
    takeaway: "shortcut이 없으면 값도 gradient도 layer마다 w를 곱하며 사라지고, 있으면 1 + w를 곱하며 살아남는다. 곱을 풀어 보면 shortcut만 따라가는 길 하나가 늘 1로 남는다.",
    essay: [
      {
        p: [
          "같은 숫자 2를 이번엔 layer 여러 개에 차례로 통과시켜 보자. layer마다 가중치가 하나씩 있고, 아직 학습 전이라 치고 0.1과 −0.1을 섞어 두었다.",
          "학습에는 두 방향의 계산이 필요하다. 하나는 값이 입력에서 출력으로 가는 forward다. 다른 하나는 출력에서 거꾸로 돌아오며 각 layer의 값이 출력을 얼마나 움직이는지 구하는 backward이고, 이렇게 구한 수가 gradient다. 학습은 이 gradient를 보고 가중치를 고친다. 아래에서 파란 선이 각 layer를 지난 값, 빨간 선이 각 layer로 돌아온 gradient다. 세로축은 로그라서 한 칸 내려갈 때마다 만분의 일이 된다. layer 수를 늘려 보자.",
        ],
        fig: "chain:depth",
      },
      {
        p: [
          "shortcut이 없으면 두 선이 나란히 곤두박질친다. layer 여덟 개만 지나도 2는 0.00000002가 되고, 출력에서 출발한 gradient는 첫 layer에 닿을 때 0.0000001이다. layer 수를 56으로 올리면 값은 2 × 10⁻⁵⁶까지 떨어진다. 사실상 0이다.",
          "가중치 하나가 고쳐지는 양은 두 수의 곱이다. 그 layer에 들어온 값, 그리고 그 layer로 돌아온 gradient다. 앞쪽 layer는 값은 멀쩡히 받는데 gradient를 못 받고, 뒤쪽 layer는 gradient는 받는데 값이 이미 사라졌다. 어느 쪽이든 곱은 0에 가깝고, layer가 여덟 개면 어느 layer에서나 0.0000002다. 이게 vanishing gradient다.",
          "shortcut을 켜면 그림이 확 달라진다. 가중치는 하나도 안 바꿨는데 두 선이 거의 수평으로 버틴다. layer마다 곱해지는 수가 w에서 1 + w, 곧 1.1이나 0.9로 바뀌었기 때문이다. layer 여덟 개를 지난 값은 1.92, 첫 layer로 돌아온 gradient는 0.87이고, layer를 56개까지 늘려도 값은 1.51로 남는다. 그러면 첫 layer 가중치의 gradient는 들어온 값 2에 0.87을 곱한 1.75로, shortcut이 없을 때의 0.0000002보다 약 870만 배 크다.",
        ],
      },
      {
        p: [
          "왜 하필 살아남는지는 곱셈을 풀어 보면 보인다. (1 + w₁)(1 + w₂)⋯(1 + w₈)를 전개하면 항 하나하나가 입력에서 출력으로 가는 길 하나다. 블록마다 shortcut으로 건너뛸지 branch를 지날지를 고르니 길은 2⁸ = 256개이고, branch를 k번 지난 길은 w를 k번 곱한 만큼만 실어 나른다. 아래 막대는 k가 같은 길들을 묶어 그 합을 로그 눈금으로 그린 것이다. 막대를 눌러 그 길들을 보고, w를 바꿔 보자.",
        ],
        fig: "chain:paths",
      },
      {
        p: [
          "맨 왼쪽 막대, 어느 branch도 지나지 않고 shortcut만 따라간 길은 w가 얼마든 1이다. 가중치가 전부 0이어도 이 길은 끊기지 않는다. 반대로 shortcut을 끄면 남는 건 맨 오른쪽, layer 여덟 개를 전부 지나는 길 하나뿐이다. w = 0.1이면 그 길이 실어 나르는 건 10⁻⁸이다.",
          "그럼 shortcut 없이 가중치를 1 근처에서 출발시키면 되지 않을까. 숫자 하나짜리 layer에서는 정말 그렇다. w를 1로 올려 보면 shortcut 없는 망의 길 하나가 1을 그대로 실어 나른다. 실제로도 shortcut 없는 망은 layer를 지나도 값의 크기가 유지되도록 난수의 크기를 맞춰 출발시키고, 10절의 BatchNorm으로 크기를 붙잡아 둔다. ResNet 논문이 비교한 shortcut 없는 망도 그렇게 학습시켰고, 저자들은 gradient가 사라지지 않았다고 적었다. 그런데도 깊은 쪽이 더 못했다.",
          "그러니 이 계산을 실제 망이 실패한 이유의 증명으로 읽으면 안 된다. 여기서 확인한 건 구조다. shortcut이 없으면 입력도 gradient도 모든 layer를 차례로 지나는 길 하나로만 반대편에 닿는다. shortcut이 있으면 layer들이 뭘 하든 상관없이 닿는 길이 늘 하나 있다.",
        ],
      },
    ],
    fine: [
      "layer마다 곱셈 한 번인 사슬이다. ReLU도 BatchNorm도 뺐다.",
      "가중치 0.1과 −0.1의 배치는 손으로 정했고, layer가 여덟 개를 넘으면 같은 배치를 되풀이한다.",
      "gradient는 출력에서 1로 출발시켰다. 실제 학습에서는 여기에 loss의 기울기가 곱해진다.",
      "path 그림은 모든 layer의 w를 같은 값으로 두었다. 값이 10⁻¹⁰보다 작은 막대는 바닥에 붙여 그렸다.",
    ],
  },

  train: {
    takeaway: "같은 가중치에서 출발해 같은 방식으로 학습시키면 shortcut 없는 8-layer 망은 2-layer 망보다 훨씬 느리고, shortcut 있는 8-layer 망이 가장 빠르다. 낼 수 있는 답이 모자란 게 아니라 거기까지 가는 길이 막힌 것이다.",
    essay: [
      {
        p: [
          "gradient 0.0000002는 training step 한 번만 놓고 본 값이다. 실제로 수십 step을 돌리면 어떻게 될까. 프롤로그의 이상한 결과를 작게 재현해 보자.",
          "망은 셋이다. shortcut 없는 2-layer, shortcut 없는 8-layer, shortcut 있는 8-layer. 가중치는 02절의 값에서 출발하고, 2-layer 망은 그중 앞의 두 개를 쓴다. 입력은 여전히 2이고 문제는 하나, 출력을 3으로, 곧 입력의 1.5배로 만드는 것이다. step마다 출력과 정답의 차이로 loss를 재고 02절의 gradient 방향으로 가중치를 조금씩 옮긴다. 재생을 눌러 세 망이 정답 깃발까지 달려가는 걸 지켜보자.",
        ],
        fig: "train:race",
      },
      {
        p: [
          "shortcut 있는 8-layer 망은 출발부터 1.92로 정답 근처에 서 있고, 두 step 만에 loss가 0.01 아래로 내려간다. 끝난 뒤 가중치를 보면 한 layer가 1.5배를 떠맡은 게 아니라 layer 여덟 개가 각자 조금씩, 0.1은 0.15로, −0.1은 −0.04로 움직였다.",
          "2-layer 망은 처음엔 굼뜨다가 점점 빨라져 34 step에 들어온다. 둘을 곱해 1.5가 되려면 가중치 두 개가 각각 0.1에서 √1.5 = 1.22까지 가야 했다. 그리고 shortcut 없는 8-layer 망은 그림 끝까지 0에서 꿈쩍도 안 한다. 같은 방식으로 계속 돌리면 약 139만 step째에야 들어온다.",
          "깊은 망도 가중치만 맞으면 3을 정확히 낼 수 있다. 낼 수 있는 답이 모자란 게 아니라 거기까지 가는 길이 막힌 것이다. 훈련 데이터에서조차 깊은 쪽이 못한 이 현상을 ResNet 논문은 degradation이라 불렀다.",
        ],
      },
      {
        p: [
          "목표를 \"그대로\"로 바꾸면 차이가 더 확 드러난다. 정답이 입력과 같은 2, 곧 프롤로그에서 새로 얹은 layer들에게 바랐던 바로 그 일이다. shortcut 있는 망은 loss 0.003에서 시작해 움직일 필요가 거의 없다. 2-layer 망은 가중치 두 개를 0.1에서 1까지 옮기느라 45 step이 걸린다. shortcut 없는 망에게는 아무것도 하지 않는 것조차 따로 배워야 하는 일이다.",
          "물론 이 작은 실험의 깊은 망이 얼어붙은 건 가중치를 일부러 0 근처에 뒀기 때문이고, 실제 망은 크기를 맞춘 출발점을 쓰고도 깊은 쪽이 못했다. ResNet 논문도 이유를 단정하지 않고 가설을 내놓았다. 깊은 쪽 layer들이 할 일이 입력을 조금 고치는 쪽에 가깝다면, 출력을 처음부터 새로 만드는 것보다 고칠 부분인 residual만 찾는 편이 쉬울 것이라는 가설이다. 그리고 그 구조가 실제로 layer 152개까지 학습된다는 걸 실험으로 보였다.",
        ],
      },
    ],
    fine: [
      "입력 하나, 정답 하나로 gradient descent를 실제로 돌린 값이다. learning rate는 0.02이고, loss는 출력과 정답의 차이를 제곱해 반으로 나눈 값이다.",
      "출발 가중치는 02절의 0.1과 −0.1이다. 목표가 \"그대로\"일 때 shortcut 없는 8-layer 망은 약 208만 step째에야 들어온다.",
      "loss 그래프는 10⁻⁴ 아래를 바닥에 붙여 그렸다.",
    ],
  },

  basics: {
    takeaway: "이미지는 H×W×C 숫자 배열이다. conv는 작은 kernel을 밀며 겹친 값끼리 곱해 더해 새 숫자판인 feature map을 만들고, 출력 채널 수는 kernel의 개수다.",
    essay: [
      {
        p: [
          "여기서부터는 설계도다. 설계도는 CNN 챕터의 부품으로 적혀 있으니 딱 한 번만 짧게 되짚고 가자. 이미 익숙하다면 건너뛰어도 된다.",
          "컴퓨터에게 사진은 세로 H, 가로 W, 채널 C로 쌓인 숫자 배열이다. 컬러 사진이면 빨강, 초록, 파랑 세 장이 겹쳐 있어 C가 3이다. 앞의 세 절에서 따라간 숫자 2는 이런 배열의 한 위치, 한 채널에 적힌 값이었다.",
          "convolution, 줄여서 conv는 kernel이라는 작은 숫자표를 이 배열 위로 밀면서 겹친 값끼리 곱해 더해 숫자 하나씩을 뽑는 연산이다. 아래에서 3×3 창을 상차림 위로 끌고 다녀 보자. 이 kernel은 왼쪽 열이 −1, 오른쪽 열이 +1이다.",
        ],
        fig: "basics:conv",
      },
      {
        p: [
          "창의 오른쪽이 왼쪽보다 밝은 자리, 곧 세로 경계에서 출력이 확 켜진다. 검은 뚝배기 테두리를 따라 파란 칸과 빨간 칸이 줄지어 서는 게 보일 것이다. 창을 끝까지 훑어 만든 이 새 숫자판이 feature map이다. 물론 실제 kernel의 숫자는 사람이 정하지 않는다. 앞에서 w가 고쳐진 것과 똑같이 학습된다.",
          "kernel을 여러 개 쓰면 feature map도 그 수만큼 나오니, 출력 채널 수는 곧 kernel의 개수다. 그리고 kernel은 입력 채널을 전부 본다. 64채널을 받는 3×3 kernel 하나는 사실 3×3×64 크기다.",
          "stride를 2로 바꿔 보자. 창이 두 칸씩 건너뛰니 출력의 가로세로가 14에서 7로 절반이 된다. ResNet이 feature map을 줄이는 방법이 바로 이것이다.",
        ],
      },
    ],
    fine: [
      "상차림 사진을 16×16 흑백으로 줄여 입력 channel 하나로 썼다. 가장자리를 0으로 채우는 padding은 하지 않았다.",
      "kernel의 숫자는 세로 경계를 잡도록 손으로 정했다.",
    ],
  },

  flow: {
    takeaway: "stage가 바뀔 때마다 가로세로는 절반, 채널은 두 배다. 칸은 거칠어지고 칸마다 적는 숫자는 많아진다.",
    essay: [
      {
        p: [
          "사진 한 장을 ResNet-50에 넣고 feature map의 모양이 어떻게 변하는지 처음부터 끝까지 따라가 보자. 아래에서 단계를 고르면 사진 위에 그 단계의 격자가 깔린다. 격자 한 칸이 feature map의 한 위치이고, 옆의 점 하나하나가 그 한 칸에 적힌 숫자, 곧 채널이다. 사진 위의 주황 칸을 끌어 옮겨 볼 수도 있다.",
        ],
        fig: "flow:shapes",
      },
      {
        p: [
          "입구는 stem이라 부른다. 7×7 conv와 max pooling이 둘 다 stride 2로 가로세로를 224에서 56으로 줄인다. 그다음이 본론인 stage 네 개이고, torchvision 코드에서는 layer1부터 layer4라고 부른다. layer1은 가로세로를 그대로 두고 채널만 256으로 늘리고, 그 뒤로는 규칙이 딱 하나다. stage가 바뀔 때마다 가로세로는 절반, 채널은 두 배.",
          "단계를 넘겨 보면 칸 하나가 덮는 사진의 범위가 4픽셀, 8픽셀, 16픽셀, 32픽셀로 넓어지고, 그 칸에 적힌 숫자는 256개에서 2048개로 는다. 위치의 정밀함을 내주고 칸마다 적을 자리를 받아 오는 셈인데, 넓은 영역을 대표하는 칸일수록 적어 둘 게 많으니 꽤 남는 장사다.",
          "이 규칙엔 계산 쪽 이유도 있다. 블록 한가운데의 3×3 conv는 위치 수 × 입력 채널 × 출력 채널에 비례하는 곱셈을 하는데, 위치가 4분의 1이 되고 채널이 양쪽에서 두 배가 되면 서로 지워진다. layer1의 3×3 conv 한 번에 약 1.16억 번의 곱셈이 드는데, layer2부터 layer4까지도 이 숫자가 똑같다. 어느 stage에 놓인 블록이든 계산량이 일정하게 맞춰져 있다.",
          "마지막 stage의 7×7×2048에서는 모든 위치를 평균 내서(global average pooling) 숫자 2048개짜리 한 줄로 만들고, fully connected layer가 그것을 1000개 클래스의 점수로 바꾼다. 분류의 답에는 물체가 어디 있는지가 필요 없으니 여기서 위치를 버린다.",
          "주황 테두리가 붙은 layer2와 layer3, 곧 28×28×512와 14×14×1024가 이상 탐지 논문 PatchCore가 꺼내 쓰는 중간 feature map이다. 너무 앞쪽은 칸이 사진을 좁게 보고, 너무 뒤쪽은 ImageNet 분류에 너무 맞춰져 있어 그 중간을 쓴다.",
        ],
      },
    ],
    fine: [
      "사진 위의 격자는 feature map 한 칸이 사진에서 차지하는 자리를 stride로 계산해 그린 것이다. 한 칸이 실제로 보는 범위(receptive field)는 그보다 훨씬 넓다.",
      "곱셈 수는 bottleneck 블록 가운데의 3×3 conv 하나를 사진 한 장 기준으로 센 것이다.",
    ],
  },

  bottleneck: {
    takeaway: "1×1로 채널을 줄이고, 좁은 채널에서 3×3을 하고, 1×1로 되돌린다. 넓은 3×3 하나보다 가중치가 8.5분의 1이다.",
    essay: [
      {
        p: [
          "stage 안의 블록 하나하나가 앞의 세 절에서 본 shortcut 달린 layer다. 숫자 2 자리에 56×56×256 feature map이 통째로 들어갈 뿐이다. 그럼 곱셈 한 번으로 줄여 놓았던 residual branch는 실제로 어떻게 생겼을까.",
          "가장 단순한 답은 VGG처럼 3×3 conv를 쓰는 것이다. 문제는 가중치 수다. conv의 가중치 수는 kernel 칸 수 × 입력 채널 × 출력 채널이라 채널이 늘면 제곱으로 는다. 256채널에서 3×3 conv 하나만 써도 가중치가 약 59만 개다. ResNet-50은 이걸 피하려고 branch의 가운데를 잘록하게 만든다. 아래 블록의 허리를 좌우로 끌어 보자. 오른쪽 사각형의 넓이가 각 conv의 가중치 수다.",
        ],
        fig: "bottleneck:cost",
      },
      {
        p: [
          "1×1 conv가 채널을 256에서 64로 줄이고, 비싼 3×3은 그 좁은 64채널에서만 하고, 다시 1×1이 256으로 되돌린다. 세 conv를 다 합쳐도 가중치가 69,632개, 넓은 3×3 하나의 8.5분의 1이다. 가운데가 병목처럼 잘록하다고 해서 bottleneck 블록이라 부른다.",
          "허리를 더 조이면 더 싸지지만 공짜는 아니다. 허리가 4분의 1일 때는 가중치의 53%가 정작 이웃을 보는 3×3에 쓰이는데, 8분의 1로 조이면 그게 36%로 줄고 나머지는 줄였다 늘리는 1×1이 가져간다. 반대로 허리를 끝까지 풀면 넓은 3×3 하나보다도 비싸진다. 4는 그 사이의 타협점인데, 논문은 왜 4인지를 따로 실험으로 보이지는 않았다.",
          "C를 2048까지 바꿔 봐도 8.5배는 그대로다. 양쪽 다 C의 제곱에 비례하기 때문이다. 이렇게 싸게 만든 블록을 3, 4, 6, 3개 쌓은 게 ResNet-50이고, 블록 수만 늘리면 ResNet-101, ResNet-152가 된다.",
          "근데 걸리는 게 하나 있다. 숫자 256개를 64개로 줄였다가 되돌리면, 그 사이에 뭔가 잃어버리지 않을까. 그걸 따지려면 1×1 conv가 정확히 무슨 일을 하는지부터 봐야 한다.",
        ],
      },
    ],
    fine: [
      "가중치 수만 셌다. 곱셈 수는 여기에 위치 수를 곱한 것이라, 같은 자리의 블록끼리 비교하면 비율이 같다.",
      "오른쪽 회색 사각형 안에 bottleneck의 세 조각을 같은 축척으로 겹쳐 그렸다. BatchNorm의 γ, β 같은 작은 항은 뺐다.",
    ],
  },

  onebyone: {
    takeaway: "1×1 conv는 위치마다 채널 값 벡터에 같은 행렬을 곱한다. 행 하나가 projection 방향 하나이고, 이웃 위치는 보지 않는다.",
    essay: [
      {
        p: [
          "1×1 conv는 얼핏 쓸모없어 보인다. 옆 픽셀을 전혀 안 보는 kernel로 무슨 무늬를 잡겠나. 근데 04절에서 봤듯 kernel은 입력 채널을 전부 본다. 그러니 1×1 kernel 하나는 한 위치에 쌓인 채널 값 전부를 받아 가중합 하나를 낸다. 가로세로로는 아무것도 안 하고 채널 방향으로만 섞는 셈이다.",
          "채널이 둘뿐이면 한 위치의 채널 값은 평면 위의 점 하나다. 아래 feature map의 16개 위치가 평면의 점 16개가 된다. 1×1 kernel의 가중치도 숫자 두 개, 곧 화살표 하나이고, 가중합은 점을 그 화살표 방향으로 내린 projection이다. 화살표 끝을 끌어 돌려보자.",
        ],
        fig: "onebyone:proj",
      },
      {
        p: [
          "화살표를 돌리면 16개 점이 한꺼번에 새 자리로 내려앉고 출력 map의 색이 통째로 바뀐다. 모든 위치가 같은 가중치를 쓰기 때문이다. 한 위치의 계산에 이웃 위치는 전혀 끼지 않으니 가로세로 배치는 그대로이고, 위치마다 적힌 숫자의 개수만 바뀐다. 결국 1×1 conv는 위치마다 같은 행렬 W를 곱하는 행렬 곱이다.",
          "실제 bottleneck은 256개를 64개로 줄이니, 256차원 공간에 화살표 64개를 두고 각각으로 projection하는 것이다. 늘릴 때는 화살표를 들어온 채널보다 많이 두면 된다. 그래서 bottleneck이 줄였다가 되돌릴 수 있었다. 2013년 Network in Network가 이 연산의 쓸모를 보였고, 2014년 GoogLeNet이 채널을 싸게 줄이는 도구로 본격적으로 썼다.",
          "그런데 A와 B를 보자. 처음 화살표에서는 두 점이 같은 자리로 내려앉아 출력이 둘 다 2.00이다. 원래는 (3, 1)과 (1, 3)으로 전혀 다른 위치였는데, 이 1×1 conv를 지나면 구별할 수가 없다. 줄이는 한 이런 일은 피할 수 없다. 그럼 bottleneck은 이걸 어떻게 견딜까.",
        ],
      },
    ],
    fine: [
      "채널 2개를 1개로 줄이는 1×1 conv로 그렸다. 실제 layer1은 256개를 64개로 줄인다.",
      "점의 값은 손으로 정했다. 출력 map의 숫자가 w·x, 곧 가중합이다.",
    ],
  },

  trunk: {
    takeaway: "256은 블록 사이를 오가는 feature map의 폭이고 64는 블록 하나가 수정을 계산하는 폭이다. 한 블록이 줄이며 놓친 차이는 shortcut을 타고 다음 블록으로 넘어간다.",
    symbols: [
      "x: 한 위치의 채널 값. 그림에서는 둘, layer1에서는 256개",
      "W_1: 줄이는 1×1 conv. 그림에서는 (0.5, 0.5) 방향으로 읽는다",
      "W_2: 가운데 3×3 conv. 이웃 위치도 함께 쓴다. 그림에서는 0.8을 곱하는 것으로 줄였다",
      "W_3: 늘리는 1×1 conv. 그림에서 F를 (0.25, −0.25) 방향으로 써 넣는다",
      "φ: ReLU. 음수를 0으로 바꾼다",
      "맨 앞의 x: shortcut. 줄이기 전의 값이 그대로 더해진다. BatchNorm은 빼고 적었고 11절의 식에 다 들어 있다",
    ],
    essay: [
      {
        p: [
          "좁은 채널로 계산이 된다면 처음부터 feature map을 64채널로 만들면 될 것 같다. 이 의문은 앞 절의 A와 B를 블록 하나에 통과시켜 보면 풀린다. feature map은 채널 둘, branch 안쪽은 채널 하나로 줄여서 따라가자. 256과 64의 관계를 2와 1로 줄인 것이다.",
          "블록 1은 앞 절의 화살표 방향으로 줄인다. A도 B도 2.00이 된다. 그 2를 3×3 자리에서 0.8배하고, 1×1로 다시 두 채널로 늘린 F를 원래 점에 더한다. F는 같은 숫자 하나에서 나왔으니 A에도 B에도 똑같은 화살표다. 그다음 블록 2는 다른 방향으로 읽는다. 아래에서 feature map의 폭을 바꿔 보자.",
        ],
        fig: "trunk:two",
      },
      {
        p: [
          "넓게 두면 블록 1은 A와 B를 구별하지 못한 채 같은 F를 더했지만, 두 점은 여전히 다른 자리에 있다. 차이는 branch 안에서 사라졌을 뿐 shortcut을 탄 입력에는 그대로 남아 있었다. 블록 2가 자기 방향으로 읽으니 A는 2.80, B는 −1.20으로 뚜렷이 갈린다.",
          "처음부터 좁게로 바꾸면 평면이 블록 1의 선 하나로 납작해지고 A와 B는 한 점으로 합쳐진다. 그 뒤로는 어느 블록이 어떤 방향으로 읽어도 둘을 가를 수 없다. 둘의 차이는 이 숫자에 들어온 적이 없기 때문이다.",
          "그래서 256과 64는 하는 일이 다르다. 256은 블록과 블록 사이를 오가는 feature map의 폭이고, 뒤의 모든 블록이 읽을 수 있는 것의 전부다. 64는 블록 하나가 수정 한 번을 계산하는 동안만 쓰는 폭이다. 파란 화살표를 끌어 블록 1과 같은 방향으로 맞춰 보면 넓게 두어도 두 값이 다시 같아진다. 블록마다 다른 방향으로 읽기 때문에 한 블록이 놓친 걸 다른 블록이 주워 담을 수 있는 것이다.",
          "branch까지 넓히면 놓치는 건 줄겠지만 06절에서 센 대로 8.5배 비싸진다. bottleneck은 같은 비용으로 넓은 branch 하나 대신 좁은 branch 여럿을 쌓는 쪽에 건 설계다.",
        ],
      },
    ],
    fine: [
      "채널 둘짜리 feature map과 채널 하나짜리 branch로 줄였다. 3×3 conv 자리는 0.8을 곱하는 것으로, 이웃 위치를 쓰는 부분은 뺐다.",
      "블록 1의 가중치와 A, B는 구별이 사라지도록 일부러 골랐다.",
      "처음부터 좁게는 망의 입구가 블록 1과 같은 방향으로 미리 줄여 둔 경우다.",
    ],
  },

  skip: {
    takeaway: "모양이 같으면 x를 그대로 더하고(identity shortcut, 실선), stage가 바뀌어 모양이 다르면 1×1 conv로 맞춘 뒤 더한다(projection shortcut, 점선). 16개 블록 중 각 stage의 첫 블록 4개만 점선이다.",
    essay: [
      {
        p: [
          "출력은 입력에 F를 더한 것이었다. feature map끼리 더할 때는 같은 위치, 같은 채널끼리 더하니 두 배열의 H×W×C가 정확히 같아야 한다. 숫자 하나일 때는 신경 쓸 일이 없던 조건이다.",
          "근데 05절에서 stage가 바뀔 때 가로세로는 절반, 채널은 두 배가 된다고 했다. 그때는 어떻게 더할까. 아래 줄의 블록 16개 가운데 하나를 눌러 보자. 블록 위로 넘어가는 선이 그 블록의 shortcut이다.",
        ],
        fig: "skip:blocks",
      },
      {
        p: [
          "대부분의 블록은 들어온 모양과 나가는 모양이 같아서 x를 그대로 더한다. 구조도에 실선으로 그리는 identity shortcut이다. 16개 중 12개가 이렇다.",
          "각 stage의 첫 블록은 다르다. layer2의 첫 블록이라면 x는 56×56×256인데 branch는 28×28×512를 낸다. 흔히 쓰는 구현에서는 branch 가운데 3×3이 stride 2로 가로세로를 줄인다. 그래서 shortcut에도 1×1 conv를 하나 넣어 stride 2로 칸을 하나씩 걸러 집으면서 채널을 512로 늘린다. 구조도에 점선으로 그리는 projection shortcut이다. layer1의 첫 블록도 여기 드는데, 가로세로는 그대로지만 stem에서 온 64채널을 256으로 늘려야 해서 stride 없이 채널만 맞춘다.",
          "점선 블록은 01절의 약속을 지키지 못한다. branch가 0을 내도 입력이 1×1 conv의 가중치를 거쳐 나오니 그대로 통과가 아니다. 그래도 16개 중 4개뿐이고, ResNet 논문은 모든 shortcut에 conv를 넣어 봐도 차이가 작았다며 모양이 바뀌는 곳에만 넣는 쪽을 골랐다.",
        ],
      },
    ],
    fine: [
      "블록 그림의 상자 크기는 feature map의 가로세로와 채널 수를 대략의 비율로만 그렸다.",
      "원래 논문은 stride 2를 첫 1×1 conv에 두었고, torchvision 등 지금 흔히 쓰는 구현은 3×3 conv에 둔다.",
    ],
  },

  bn: {
    takeaway: "BatchNorm은 채널마다 따로, batch와 위치에 걸친 값들을 평균 0, 분산 1로 맞춘 뒤 학습되는 γ와 β로 폭과 위치를 다시 정한다.",
    essay: [
      {
        p: [
          "shortcut이 지나갈 길은 열렸다. 근데 02절의 path 그림에서 w를 올려 보면 막대의 합이 금방 불어났다. shortcut은 값이 지워지지 않게 해 줄 뿐, 크기가 일정하게 유지된다고 약속하지는 않는다. 블록마다 1.1배씩만 커져도 ResNet-152처럼 블록이 50개면 1.1⁵⁰ ≈ 117배가 된다.",
          "shortcut 없는 망에서는 이 문제가 더 일찍부터 골칫거리였다. layer마다 값의 크기가 조금씩 어긋나면 layer 수십 개를 지난 뒤에는 터지거나 0에 붙는다. 게다가 학습 중엔 앞 layer의 가중치가 계속 바뀌니 뒤 layer가 받는 값의 분포도 계속 흔들린다. 어떤 채널은 수십에서 놀고 어떤 채널은 1도 안 되는 데서 논다. 뒤 layer는 무늬를 배우기 전에 이 크기부터 쫓아가야 한다.",
          "2015년 초 Google의 Ioffe와 Szegedy가 낸 Batch Normalization이 이걸 겨냥했다. 생각은 시험 점수를 표준점수로 바꾸는 것과 똑같다. 아래는 conv 하나가 낸 채널 하나의 값들을 한데 모은 히스토그램이다. 채널을 바꿔 보고, 아래 분포의 손잡이를 끌어 보자.",
        ],
        fig: "bn:dist",
      },
      {
        p: [
          "위쪽에서 c17은 40 근처에 넓게 퍼져 있고 c18은 0 옆에 바늘처럼 붙어 있다. 크기가 100배쯤 차이 난다. 그런데 평균 μ를 빼고 표준편차 σ로 나누면 둘 다 0을 중심으로 폭 1인 같은 자리에 놓인다. 이게 정규화다.",
          "다만 모든 채널을 평균 0, 분산 1로 묶어 버리면 망이 쓸 수 있는 값의 범위까지 묶인다. 어떤 채널은 정말 큰 값이 필요할 수도 있다. 그래서 채널마다 학습되는 숫자 두 개 γ와 β를 두어 y = γx̂ + β로 폭과 위치를 다시 정하게 한다. 손잡이를 끌어 보면 γ는 분포를 벌리고 β는 통째로 옮긴다. 전에는 앞의 layer 수십 개가 얽혀서 정하던 크기를 이제는 숫자 두 개가 직접 정하는 것이다.",
          "그럼 평균은 정확히 어떤 값들로 낼까. 이름의 Batch가 그 답이다. 학습은 사진 여러 장을 한 번에 넣는데, 이 묶음이 mini-batch다. 아래에서 채널을 눌러 보고, LayerNorm으로도 바꿔 보자.",
        ],
        fig: "bn:axes",
      },
      {
        p: [
          "BatchNorm은 채널 하나를 골라 batch의 모든 사진, 모든 위치의 값을 모아 μ와 σ를 낸다. 채널끼리는 섞지 않으니 γ와 β도 채널마다 한 쌍이다. layer1에서 batch가 32장이면 채널 하나당 100,352개를 모은다. LayerNorm은 방향이 반대다. 다른 사진은 보지 않고 한 장 안에서만 평균을 낸다. Transformer는 이걸 token 하나의 벡터 안에서 한다.",
          "ResNet은 BatchNorm이 나온 같은 해 말에 나왔고, 모든 conv 바로 뒤에 BatchNorm을 넣었다. shortcut은 지나갈 길을 열고, BatchNorm은 그 길 위의 크기를 붙잡는다. ResNet-50은 이 둘을 함께 쓴다.",
        ],
      },
    ],
    fine: [
      "히스토그램은 사진 8장 × 위치 6 × 6 = 288개 값을 손으로 정한 평균과 표준편차로 뽑아 그렸다.",
      "학습 중에는 batch의 평균과 분산을 쓰고, 학습이 끝난 뒤에는 학습 동안 모아 둔 이동 평균을 쓴다.",
      "축 그림은 사진 4장, 채널 4개, 위치 4 × 4로 줄여 그렸다.",
    ],
  },

  block: {
    takeaway: "conv, BN, ReLU를 두 번, conv와 BN을 한 번 더 하고, x를 더한 뒤 마지막에 ReLU를 건다. ReLU가 더하기 뒤에 있어야 residual이 입력을 내리는 쪽으로도 고칠 수 있다.",
    essay: [
      {
        p: [
          "부품이 다 나왔다. conv, BatchNorm, ReLU, 그리고 shortcut이다. 블록 하나를 빠짐없이 쓰면 이렇다. 1×1 conv, BN, ReLU. 3×3 conv, BN, ReLU. 1×1 conv, BN. 그다음 shortcut으로 온 x를 더하고, 마지막에 ReLU를 한 번 건다.",
          "ReLU는 음수를 0으로 바꾸는 아주 단순한 함수지만 빠지면 안 된다. conv는 곱하고 더하기뿐이라 ReLU 없이 이어 붙이면 conv 한 번으로 합쳐진다. 02절의 사슬이 layer 여덟 개였는데도 결국 곱셈 한 번이었던 것처럼.",
          "눈여겨볼 건 마지막 ReLU의 자리다. 왜 마지막 BN 바로 뒤가 아니라 더하기 뒤일까. 숫자 2로 돌아가 보자. 아래에서 점을 끌어 w를 바꿔 보고, 마지막 ReLU의 자리를 옮겨 보자. 지금은 w가 음수라 residual이 입력을 깎는 쪽이다.",
        ],
        fig: "block:relu",
      },
      {
        p: [
          "더하기 뒤에 두면 출력은 ReLU(2 + F)다. w가 −0.1이면 F가 −0.2라서 2가 1.8로 내려간다. 올리는 쪽으로도 내리는 쪽으로도 고칠 수 있다.",
          "더하기 앞으로 옮기면 F가 ReLU를 먼저 지나 0 이상만 남는다. w를 아무리 음수로 끌어도 출력은 2에서 꿈쩍도 안 한다. 늘리는 방향으로만 고칠 수 있는 빨간 펜은 반쪽짜리다. 그래서 ResNet은 마지막 ReLU를 더하기 뒤에 둔다.",
          "이제 구조도를 다시 보면 상자 50개가 아니라 stem 하나, 같은 블록의 반복, 마지막 평균과 FC로 읽힐 것이다. 한 문장으로 정리하면 ResNet-50은 해상도를 단계적으로 줄이며 채널을 늘리고, bottleneck으로 계산을 누르고, shortcut과 BatchNorm으로 깊은 망의 학습을 붙잡은 구조다.",
        ],
      },
    ],
    fine: [
      "residual branch 전체를 F = w × 2 하나로 줄였다. 실제 F는 conv 세 개와 BN, ReLU를 지난 값이다.",
      "더하기 앞으로 옮긴 배치는 비교를 위한 것이고, ResNet이 쓰는 배치는 더하기 뒤다.",
    ],
  },
};

/** Canvas labels of the essay figures. */
export const rnFig = {
  line: {
    shortcut: "shortcut", off: "없음", on: "있음", line: "shortcut: x를 그대로", body: "layer: w × x", bodyF: "residual F",
    hint: "끌어서 w를 바꿔 보자", axisW: "가중치 w", axisY: "출력 y", start: "가중치가 출발하는 곳", equal: "출력 = 입력",
    same: "입력과 같다", erased: "입력이 지워졌다", differs: "입력과 다르다",
  },
  mosaic: {
    shortcut: "shortcut", off: "없음", on: "있음", channels: "channel 수 C",
    title: (c: number) => `${c} channel 3×3 conv · 칸 하나가 가중치 하나`,
    cells: (n: string) => `가중치 ${n}개`,
    targetPlain: (n: number) => `그대로 통과: ${n}칸만 1, 나머지는 0`,
    targetShort: "그대로 통과: 전부 0",
    start: (s: string) => `출발점: 0 주변의 난수, 표준편차 ${s}`,
    realPlain: (total: string, ones: number, k: string) => `256 channel이면 ${total}칸 중 ${ones}칸이 1 (표준편차의 ${k}배)`,
    realShort: (total: string) => `256 channel이어도 ${total}칸 전부 0`,
    legendOne: "1이어야 하는 칸", legendInit: "출발점의 난수",
  },
  depth: {
    depth: "layer 수", shortcut: "shortcut", off: "없음", on: "있음", play: "재생", axisX: "layer",
    value: "값 (forward)", grad: "gradient (backward)", floor: "아래 끝은 10⁻¹⁴보다 작은 값",
    out: (l: number) => `layer ${l}개를 지난 값`, d1: "첫 layer에 닿은 gradient", upd: "첫 layer w의 gradient",
  },
  paths: {
    weight: "모든 layer의 w", shortcut: "shortcut", off: "없음", on: "있음", inp: "입력", out: "출력",
    pathOf: (k: number, n: number) => `branch를 ${k}번 지나는 길 ${n}개 중 하나`,
    onlyPath: "shortcut이 없으면 길은 layer 여덟 개를 다 지나는 이것 하나",
    count: (n: string) => `${n}개`, hint: "막대를 눌러 보자",
    sumShort: "모든 길의 합 (1 + w)⁸", sumPlain: "길 하나뿐: w⁸", outVal: (v: string) => `출력 = 2 × 합 = ${v}`, axisBars: "막대: branch k번 지난 길들의 합",
  },
  train: {
    play: "재생", pause: "멈춤", goal: "목표", goals: ["1.5배", "그대로"], step: "학습 step",
    nets: ["shortcut 없음 · 2-layer", "shortcut 없음 · 8-layer", "shortcut 있음 · 8-layer"], short: ["2-layer", "8-layer", "residual 8-layer"],
    target: (v: string) => `정답 ${v}`, stepAxis: "학습 step", lossAxis: "loss",
    below: "loss 0.01 아래:", steps: (n: number) => `${n} step`, never: ["약 139만 step", "약 208만 step"],
  },
  conv: {
    input: "입력: 16 × 16 상차림 (흑백 channel 하나)", hint: "창을 끌어 보자", kernel: "3×3 kernel", sum: "곱해 더한 값",
    output: (n: number) => `출력 feature map ${n} × ${n}`, stride: "stride",
  },
  flow: {
    names: ["input", "conv1", "pool", "layer1", "layer2", "layer3", "layer4", "avg pool", "FC"],
    perCell: (n: string) => `주황 칸 하나에 적힌 숫자 ${n}개`, scores: (n: number) => `클래스 점수 ${n}개`,
    shape: "H × W × C", count: "숫자의 총 개수", footprint: "한 칸이 덮는 사진 픽셀", macs: "블록 속 3×3 conv의 곱셈 수",
    patchcore: "PatchCore가 꺼내 쓰는 layer", prev: "이전 단계", next: "다음 단계",
  },
  bottle: {
    channels: "블록 channel C", ratio: "허리", hint: "허리를 좌우로 끌어 보자",
    inC: (c: number) => `입력 ${c}`, mid: (m: number) => `${m}`, outC: (c: number) => `출력 ${c}`,
    reduce: "1×1 conv", mid3: "3×3 conv", expand: "1×1 conv", pieces: "bottleneck의 가중치 (넓이)", naive: "넓은 3×3 하나",
    same: "bottleneck 합과 같은 넓이", total: "bottleneck 합", saving: (v: string) => `${v}분의 1`, costlier: (v: string) => `${v}배 더 비싸다`,
    share: (p: number) => `그중 3×3의 몫 ${p}%`,
  },
  proj: {
    ch1: "channel 1 · 새우젓", ch2: "channel 2 · 다대기", hint: "화살표 끝을 끌어 보자", inMap: "입력: channel 2개", outMap: "출력: w · x 한 개",
    same: "같은 값: 구별할 수 없다", differ: "다른 값", reset: "w 되돌리기", tap: "점이나 칸을 누르면 그 위치를 표시한다",
  },
  trunk: {
    width: "feature map의 폭", wide: "넓게 (channel 2개)", narrow: "처음부터 좁게 (channel 1개)", reset: "블록 2 방향 되돌리기",
    merged: "A, B가 한 점", line1: "블록 1이 읽는 방향", line2: "블록 2가 읽는 방향",
    wideTitle: "feature map은 channel 2개, branch는 1개", narrowTitle: "feature map부터 channel 1개",
    read1: "블록 1이 읽은 값", addF: "블록 1이 더한 F", read2: "블록 2가 읽은 값", same: "같음", differ: "다름", bothSame: "A, B에 똑같이",
  },
  skip: {
    hint: "블록을 눌러 보자", count: "실선 12개 · 점선 4개", branch: "residual branch",
    shape: (H: number, C: number) => `${H}×${H}×${C}`, shortShape: (H: number, C: number) => `${H}²×${C}`,
    c1s: "1×1", c3short: "3×3", c3ss: "3×3, s2",
    c1: (c: number) => `1×1, ${c}`, c3: (c: number) => `3×3, ${c}`, c3s: (c: number) => `3×3, ${c}, s2`,
    projS2: "1×1 conv, stride 2", proj1: "1×1 conv", dashed: "점선: projection shortcut", solid: "실선: identity shortcut",
    whySame: "들어온 모양과 나가는 모양이 같다. x를 그대로 더한다.",
    whyS2: (h: number, c: number, oh: number, oc: number) => `x는 ${h}×${h}×${c}, F는 ${oh}×${oh}×${oc}. shortcut의 1×1 conv가 칸을 하나씩 걸러 집고 channel을 늘려 맞춘다.`,
    why1: (c: number, oc: number) => `가로세로는 같지만 channel이 ${c}에서 ${oc}로 는다. 1×1 conv로 channel 수만 맞춘다.`,
  },
  bn: {
    channel: "channel", reset: "γ, β 되돌리기", before: "정규화 전: 두 channel을 같은 축에", after: "정규화 후: y = γ · (x − μ) / σ + β",
    hint: "β와 γ 손잡이를 끌어 보자", raw: (id: string) => `${id} 원래 값`, norm: "정규화 후", mean: "평균", sd: "표준편차",
  },
  axes: {
    mode: "정규화", bn: "BatchNorm", ln: "LayerNorm", image: (n: number) => `사진 ${n}`,
    bnTitle: (c: number) => `BatchNorm: channel c${c}의 값을 사진 4장에 걸쳐 모은다`,
    lnTitle: (n: number) => `LayerNorm: 사진 ${n} 한 장의 값을 channel 전부에 걸쳐 모은다`,
    bnCount: (n: number, s: number) => `사진 ${n}장 × 위치 ${s}개 = ${n * s}개로 평균 하나`,
    bnReal: (v: string) => `layer1, batch 32장: 32 × 56 × 56 = ${v}개`, bnPairs: "channel마다 μ, σ와 γ, β가 따로",
    lnCount: (c: number, s: number) => `channel ${c}개 × 위치 ${s}개 = ${c * s}개로 평균 하나`,
    lnReal: (v: string) => `layer1의 사진 한 장: 256 × 56 × 56 = ${v}개`, lnPairs: "사진마다 μ, σ가 따로, 다른 사진은 보지 않는다",
    hint: "칸 더미를 눌러 고를 수 있다",
  },
  relu: {
    place: "마지막 ReLU", after: "더한 뒤 (ResNet)", before: "더하기 전",
    ops: ["1×1 conv", "BN", "ReLU", "3×3 conv", "BN", "ReLU", "1×1 conv", "BN"], add: "+ x",
    axisW: "residual branch의 가중치 w", axisY: "블록 출력 y", cannot: "입력을 내릴 수 없다", equal: "입력 그대로 2", hint: "끌어서 w를 바꿔 보자",
  },
};
