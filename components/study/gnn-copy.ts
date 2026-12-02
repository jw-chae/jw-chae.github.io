import type { Prologue, StudySection } from "./chapters";

const prologue: Prologue = {
  title: "이야기의 시작: 둘로 쪼개진 가라테 클럽",
  paragraphs: [
    "CNN은 사진을 읽고 Transformer는 문장을 읽는다. 둘 다 입력에 정해진 모양이 있다. 사진은 격자이고 문장은 한 줄이다. 그런데 세상에는 그렇게 생기지 않은 데이터가 꽤 많다. 분자는 원자와 결합이고, SNS는 사람과 친구 관계, 논문은 인용, 도로는 교차로와 길이다. 점과 그 점들을 잇는 선만 있을 뿐 위아래도 앞뒤도 없다. 이런 데이터를 graph라 하고, 점을 node, 선을 edge라고 부른다. 그 위에서 도는 신경망이 graph neural network, 줄여서 GNN이다.",
    "핵심 아이디어는 생각보다 단순하다. 각 node가 이웃들의 값을 모아 자기 값을 고치고, 이걸 몇 번 되풀이한다. 동네에 소문이 퍼지는 걸 떠올리면 된다. 근데 이제 소문을 누구에게서 얼마나 믿고 들을지를 학습할 뿐.",
    "장면은 끝까지 하나다. 1970년대 초 미국의 한 대학 가라테 클럽이다. 인류학자 Wayne Zachary는 1970년부터 1972년까지 이 클럽 회원 34명이 클럽 밖에서 누구와 어울리는지를 기록했다. 그사이 강사 Mr. Hi와 관리자 John A.(둘 다 가명) 사이에 다툼이 붙었고, 클럽은 둘로 쪼개졌다. 회원 절반은 Mr. Hi를 따라 새 클럽을 차렸다. 우리가 던질 질문은 이것이다. 두 리더가 어느 편인지만 알려 주고 친구 관계를 보여 주면, 나머지 32명이 누구를 따라갔는지 맞힐 수 있을까? 사람은 친구 관계 그림을 보면 대충 감이 온다. 문제는 기계가 그림을 못 본다는 것이다. 이 챕터가 끝날 때쯤이면 message passing, GCN, GAT, oversmoothing, WL test 같은 말들이 이 클럽 하나 위에서 꽤 자연스럽게 이어질 것이고, Transformer가 사실 GNN의 한 종류라는 말이 왜 맞는지도 보일 것이다.",
  ],
  timeline: [
    { year: "1968", text: "Weisfeiler와 Lehman, 이웃의 색으로 색을 다듬는 colour refinement (WL test)" },
    { year: "1977", text: "Zachary, 가라테 클럽 34명의 친구 관계와 클럽이 쪼개진 기록" },
    { year: "2009", text: "Scarselli 등, 이웃의 state로 자기 state를 고치는 GNN 모델" },
    { year: "2017", text: "Kipf와 Welling의 GCN. Gilmer 등의 message passing 틀. Hamilton 등의 GraphSAGE" },
    { year: "2018", text: "Veličković 등의 GAT. Li, Han, Wu가 GCN을 Laplacian smoothing으로 읽고 oversmoothing을 짚음" },
    { year: "2019", text: "Xu 등, GNN은 WL보다 더 잘 가를 수 없음을 보이고 GIN을 제안" },
  ],
};

const sections: StudySection[] = [
  {
    id: "graph", num: "01", kicker: "graph · adjacency matrix · permutation",
    question: "친구 관계를 숫자로 적으면, 왜 MLP에 그냥 넣으면 안 되나?",
    takeaway: "그래프를 행렬로 적으면 번호를 어떻게 매기느냐에 따라 행렬이 달라진다. 행렬을 칸 단위로 읽는 모델은 번호가 바뀌면 엉뚱한 사람에게 답을 준다. 그래프 위의 모델은 번호를 섞으면 답도 같은 사람을 따라 섞여야 한다.",
    essay: [
      {
        p: [
          "회원 34명과 친구 관계 78개를 그리면 아래 왼쪽처럼 된다. 동그라미 하나가 회원이고, 선 하나가 \"클럽 밖에서도 어울리는 사이\"다. 파란 1이 강사 Mr. Hi, 주황 34가 관리자 John A.다. 사람 눈에는 이것만으로도 무리가 둘 보인다. 1 주변에 한 뭉치, 34 주변에 한 뭉치.",
          "문제는 기계에게 그림을 줄 수 없다는 것이다. 줄 수 있는 건 숫자 표다. 회원마다 번호를 붙이고, i와 j가 친구면 i행 j열 칸에 1을, 아니면 0을 적는다. 이 34 × 34 표를 adjacency matrix(인접 행렬)라고 부른다. 회원을 눌러 그 회원의 줄을 찾아보고, 번호 다시 매기기도 눌러 보자.",
        ],
        fig: "graph:adj",
      },
      {
        p: [
          "번호를 다시 매겨도 그림은 하나도 안 바뀐다. 같은 사람, 같은 친구 관계다. 근데 행렬은 딴판이 된다. 맨 윗줄에 모여 있던 Mr. Hi의 칸들이 다른 줄로 통째로 날아간다. 번호를 매기는 방법은 34!, 약 2.95 × 10³⁸가지이고, 그 하나하나가 같은 그래프를 적은 서로 다른 행렬이다. 번호는 우리가 편의상 붙인 이름표일 뿐 그래프의 일부가 아니라는 얘기다.",
          "문제는 이 행렬을 펴서 그대로 MLP에 넣을 때 생긴다. MLP의 가중치는 칸마다 하나씩이라, 1번 칸의 가중치는 \"1번 칸에 앉은 사람\"에 대해 배운다. 극단적으로 해보자. 행렬 1156칸을 받아 칸마다 \"이 자리 사람이 John A. 편일 확률\"을 내는 MLP에게 34명의 정답을 다 주고 외우게 한다. 오른쪽은 비교용으로, 리더 둘만 알고 친구 관계만 보는 규칙이다. 번호를 다시 매겨 보자.",
        ],
        fig: "graph:perm",
      },
      {
        p: [
          "원래 번호에서 MLP는 32명을 다 맞힌다. 정답을 외웠으니 당연하다. 그런데 번호를 바꾸는 순간 주저앉는다. 번호를 바꿔 가며 40번 재 보면 9명에서 22명 사이를 오가고, 평균은 16.7명이다. 32명의 딱 절반, 동전 던지기와 다를 게 없다. MLP가 외운 건 사람이 아니라 \"몇 번 칸은 Mr. Hi 편\"이었고, 번호가 바뀌면 그 칸에는 다른 사람이 앉는다. 오른쪽 규칙은 번호를 몇 번 바꿔도 31명 그대로다. 애초에 번호를 쳐다보지 않으니까.",
          "그래프 위의 모델이 지켜야 할 조건이 여기서 나온다. 번호를 섞으면 답도 같은 사람을 따라 똑같이 섞여야 한다. 회원마다 답을 내는 모델에게 이 성질을 permutation equivariance라고 부르고, 그래프 하나에 답 하나를 내는 모델이 번호를 섞어도 답이 아예 안 바뀌는 성질은 permutation invariance라고 부른다. CNN이 고양이가 옆으로 옮겨 가도 같은 고양이를 찾아야 하듯, 그래프 모델은 이름표가 바뀌어도 같은 사람을 알아봐야 한다.",
          "하나 짚고 가자. 오른쪽 규칙도 회원 9 한 명은 틀린다. 1977년 논문에서 Zachary 자신의 모형도 34명 중 33명을 맞혔는데, 틀린 한 명이 바로 9번이었다. 9번의 친구 다섯 중 셋이 John A. 쪽인데, 정작 본인은 Mr. Hi를 따라갔다. 이 회원은 챕터 내내 다시 나온다.",
        ],
      },
    ],
    formula: "A' = PAP^\\top, \\qquad f(PAP^\\top,\\, PX) = P\\, f(A, X)",
    symbols: [
      "A: 34 × 34 adjacency matrix. 친구면 1, 아니면 0. 1이 78쌍, 칸으로는 156개",
      "P: 번호를 다시 매기는 permutation matrix",
      "X: 회원마다 가진 입력. 여기서는 두 리더의 표시",
      "f: 회원마다 답을 내는 모델. 이 식을 지키면 permutation equivariant",
    ],
    fine: [
      "edge list는 networkx의 karate_club_graph()에서 가져왔고, 회원이 따라간 편은 그 \"club\" 속성(Zachary의 자료)을 썼다. 번호는 논문처럼 1부터 34까지다.",
      "선이 77개인 판도 있다. 원 논문에서 23번과 34번 사이 선이 애매하게 적혀 있어서다. 여기서는 78개짜리 표준 판을 쓴다.",
      "MLP는 1156칸 입력, ReLU 16개, 출력 34칸이고 Adam으로 200 step 학습했다. 번호 다시 매기기는 seed를 고정한 무작위 순열이고, 맞힌 수는 라벨이 주어진 두 리더를 뺀 32명 기준이다.",
      "오른쪽 규칙(자기와 친구의 평균을 3번)은 02절에서 만든다.",
    ],
    bridge: "답이 번호가 아니라 친구 관계에서 나와야 한다. 오른쪽 규칙은 대체 뭘 계산했길래 번호를 몰라도 되는 걸까?",
  },
  {
    id: "mp", num: "02", kicker: "message passing · aggregation · receptive field",
    question: "번호 없이 이웃만 보고 계산하려면 어떻게 하나?",
    takeaway: "message passing에서 각 node는 이웃의 값을 순서와 상관없는 방법(sum, mean, max)으로 모아 자기 값을 고친다. 한 round가 한 layer고, layer를 k개 쌓으면 k hop 안을 본다. 두 리더의 증거를 평균으로 세 round 퍼뜨리면 32명 중 31명이 맞는다.",
    essay: [
      {
        p: [
          "번호를 안 쓰고 회원을 구별할 방법은 하나뿐이다. 그 회원이 누구와 친한가. 그래서 이렇게 해보자. 처음에는 두 리더만 자기 편을 안다. Mr. Hi는 (1, 0), John A.는 (0, 1), 나머지는 아무것도 모르는 (0, 0)이다. 앞 숫자가 Mr. Hi 쪽 증거, 뒤 숫자가 John A. 쪽 증거다. 그리고 모두가 동시에 딱 한 가지 일을 한다. 나와 내 친구들의 값을 평균 내서 내 새 값으로 삼는다. 이걸 한 round라고 하자.",
          "round 막대를 밀어 보자. 회원을 누르면 그 회원이 친구들에게서 받는 값이 화살표로 보인다.",
        ],
        fig: "mp:spread",
      },
      {
        p: [
          "round 1에서는 두 리더의 친구들만 물든다. 32명 중 29명에게 증거가 닿는데, 그중 넷(9, 14, 20, 32)은 두 리더 모두와 친구라 양쪽 증거가 정확히 같아 동점이다. 나머지 25명은 다 맞는다. round 2에는 친구의 친구까지 닿아 32명 전원에게 증거가 가고 30명이 맞는다. round 3에서는 9번 하나만 빼고 31명이 맞는다. 01절 오른쪽의 규칙이 바로 이 round 3이다.",
          "회원 17을 눌러 보면 증거가 퍼지는 속도가 보인다. 17은 Mr. Hi와 2 hop, John A.와는 4 hop 떨어져 있어서 round 1에는 아무것도 모르다가 round 2에야 Mr. Hi 쪽 증거를 받는다. 보라색 범위가 회원 17의 값에 영향을 줄 수 있는 회원들이고, round마다 1 hop씩 넓어진다. CNN에서 layer를 쌓을수록 넓어지던 receptive field와 같은 얘기다. round를 k번 돌면 k hop 안만 본다.",
          "이 계산을 일반적인 꼴로 적은 게 message passing이다. 2017년 Gilmer 등은 그때까지 나온 여러 그래프 모델이 사실 같은 틀이라는 걸 보이고 이렇게 정리했다. 각 node가 이웃에게서 message를 받아 모으고(aggregate), 모은 것과 자기 값으로 새 값을 만든다(update). 이 한 round가 GNN의 한 layer다. 모든 회원이 같은 규칙을 쓰니 CNN이 모든 위치에 같은 kernel을 쓰는 것과 닮았고, 번호를 쓰지 않으니 01절의 조건도 저절로 지켜진다.",
          "다만 \"모은다\"에 조건이 하나 붙는다. 친구 목록에도 순서가 없으니, 순서가 바뀌어도 결과가 같아야 한다. 더하기(sum), 평균(mean), 최댓값(max)이 대표적이다. 셋이 정말 같은 답을 낼까? 아래는 회원 14가 친구 다섯의 round 2 값을 모으는 장면이다. 모으는 법을 바꿔 보자.",
        ],
        fig: "mp:agg",
      },
      {
        p: [
          "평면의 점 하나가 친구 한 명의 값이다. 가로가 Mr. Hi 증거, 세로가 John A. 증거이고, 점선보다 위로 가면 John A. 편이다. sum은 화살표를 이어 붙여 멀리까지 가지만 mean과 정확히 같은 방향이다. 평균은 합을 친구 수로 나눈 것일 뿐이니까. 그래서 판정도 같다. Mr. Hi 쪽 59%, 실제와 맞는다.",
          "max는 얘기가 다르다. 칸마다 가장 큰 값 하나만 남기니, 다섯 친구 중 John A. 본인의 큰 John A. 증거가 그대로 살아남고, Mr. Hi 쪽은 가장 센 친구 한 명 몫만 남는다. 결과는 John A. 52%, 틀린 답이다. 넷이 한쪽을 가리켜도 max는 그걸 한 번으로 센다.",
          "어느 하나가 늘 좋은 건 아니다. sum은 친구가 많을수록 값이 커지고, mean은 친구가 몇 명인지를 잊고, max는 같은 값이 몇 번 나왔는지를 잊는다. 이 차이는 06절에서 다시 중요해진다.",
        ],
      },
    ],
    formula: "m_v = \\mathrm{AGG}\\big(\\{\\, h_u : u \\in \\mathcal{N}(v) \\,\\}\\big), \\qquad h_v' = \\mathrm{UPDATE}(h_v,\\, m_v)",
    symbols: [
      "h_v: node v의 값. 여기서는 (Mr. Hi 증거, John A. 증거)",
      "N(v): v의 이웃. 회원 14라면 1, 2, 3, 4, 34",
      "AGG: 순서와 상관없이 모으는 함수. sum, mean, max",
      "UPDATE: 모은 것과 자기 값으로 새 값을 만드는 함수. 이 절의 규칙은 자기와 친구들의 평균",
    ],
    fine: [
      "이 절의 규칙에는 학습하는 것이 하나도 없다. 라벨을 그래프 위로 퍼뜨리는 label propagation(Zhu 등, 2003)과 같은 계열이다.",
      "Gilmer 등의 원래 식은 message 함수 M_t, update 함수 U_t, 그래프 전체를 읽는 readout R로 되어 있고, 이웃의 message를 더한다.",
      "aggregation 그림은 자기 자신을 빼고 친구 다섯의 round 2 값만 모았다.",
    ],
    bridge: "평균만 냈는데도 31명을 맞혔다. 그런데 이 규칙에는 배울 게 없다. 회원마다 나이나 출석 기록 같은 다른 정보가 있어도 넣을 자리가 없다. 게다가 sum으로 바꾸면 친구 많은 회원의 값이 커지기만 하고, mean으로 두면 친구 수가 사라진다. 학습하는 가중치를 넣으면서 이 크기 문제까지 푼 것이 GCN이다.",
  },
  {
    id: "gcn", num: "03", kicker: "GCN · normalization · semi-supervised",
    question: "학습하는 이웃 평균은 어떻게 생겼나?",
    takeaway: "GCN의 한 layer는 Â로 이웃을 가중 평균한 다음 W로 feature를 섞는다. Â는 자기 자신을 넣고 1/√(d̃_i d̃_j)로 무게를 매겨 값이 터지지도, 친구 수가 지워지지도 않게 한다. 클럽에서는 라벨 두 개로 32명 중 30명을 맞히고, 그래프를 빼면 18명으로 떨어진다.",
    essay: [
      {
        p: [
          "2017년 Kipf와 Welling의 GCN(Graph Convolutional Network)은 한 layer를 딱 두 동작으로 만든다. 먼저 이웃의 값을 가중 평균하고(그래프 쪽), 그다음 모든 회원의 값에 같은 행렬 W를 곱한다(feature 쪽). 앞의 것이 02절의 평균이고, 뒤의 것은 평범한 linear layer다. 논문의 식은 H′ = σ(ÂHW)이고, 결국 관건은 Â를 어떻게 만드느냐다.",
          "자기 자신도 친구로 치기 위해 A에 단위행렬을 더해 Ã = A + I를 만든다. 남는 문제는 무게다. 그냥 더하면(sum) 친구 16명인 Mr. Hi는 값 17개를 받고, 친구 1명인 회원 12는 2개를 받는다. 친구 수로 나누면(mean) 누구나 합이 1인 무게를 받는다. GCN은 그 사이를 택했다. 회원 i가 친구 j에게서 받는 무게를 1/√(d̃_i d̃_j)로 둔다. d̃는 자기를 포함한 친구 수다. 세 가지를 바꿔 가며 회원 1을 눌러 보자.",
        ],
        fig: "gcn:norm",
      },
      {
        p: [
          "sum에서는 선 굵기가 다 같고, 모두 1에서 시작해 세 번 곱하면 회원 1의 값이 858이 된다. 가장 큰 값과 가장 작은 값은 11배 벌어진다. layer마다 친구 수만큼 곱해지니 깊어질수록 값이 터진다. mean에서는 모두 정확히 1로 남는다. 크기는 얌전한데, 누가 친구가 많은지라는 정보가 통째로 지워진다. GCN의 무게에서는 회원 1의 값이 1.71이고, 가장 큰 값과 작은 값이 2.9배로 적당히 남는다.",
          "재밌는 건 선 굵기다. GCN에서 회원 1이 회원 12(친구 1명)에게서 받는 무게는 0.171인데, 회원 3(친구 10명)에게서는 0.073이다. 친구가 적은 친구의 말이 더 무겁다. 친구가 나 하나뿐인 사람이 나와 엮여 있다는 건 꽤 강한 신호이고, 아무하고나 친한 사람과의 인연은 그만큼 덜 특별하다는 얘기다. 이 D̃^(−1/2) Ã D̃^(−1/2)를 Â라고 쓰고, 논문은 이걸 renormalization trick이라고 불렀다.",
          "이제 학습을 해보자. Kipf와 Welling은 논문 부록에서 바로 이 클럽을 썼다. 회원에게는 아무 정보도 주지 않고 자기 번호 칸만 1인 one-hot 벡터(X = I)를 넣는다. layer는 두 개, hidden layer는 4칸이다. 라벨은 회원 1과 34 두 명에게만 주고, loss도 이 둘의 cross-entropy뿐이다. 나머지 32명은 학습 내내 정답으로 한 번도 나오지 않는다. 재생을 누르고, 그래프 없이(Â = I)로도 바꿔 보자.",
        ],
        fig: "gcn:train",
      },
      {
        p: [
          "학습 전에도 32명 중 20명이 맞는다. 가중치가 무작위인데도 Â를 두 번 곱하는 것만으로 비슷한 친구를 둔 회원끼리 값이 비슷해지기 때문이다. 논문 부록도 학습하지 않은 GCN의 출력을 이 클럽에 그려 보이고, 따로 학습해야 하는 DeepWalk embedding과 견줄 만하다고 적었다. 학습을 시작하면 10 step에 29명, 15 step에 30명이 맞고 거기서 멈춘다. 끝까지 틀리는 건 회원 3과 9, 둘 다 친구가 양쪽에 걸쳐 있는 사람이다.",
          "그래프를 빼면 얘기가 완전히 달라진다. 두 리더는 금방 외워서 loss는 GCN과 같은 0.0013까지 떨어지는데, 나머지 32명 중에서는 18명만 맞힌다. 찍은 거나 다름없다. 회원 5의 one-hot 칸에 붙은 가중치는 회원 5가 정답에 나와야 배우는데 그럴 일이 없으니까. GCN에서는 Â가 리더의 정답을 친구와 친구의 친구에게 실어 나른다. layer가 두 개면 2 hop이고, 이 클럽은 모든 회원이 두 리더 중 한 명과 2 hop 안에 있다.",
          "라벨 두 개로 30명. 이렇게 일부 node에만 라벨이 있고 나머지를 그래프로 메우는 문제를 semi-supervised node classification이라고 부른다. 논문의 본 실험은 논문 2,708편이 서로 인용하는 Cora 그래프에서 클래스마다 20편에만 라벨을 주고 81.5%를 맞혔다.",
        ],
      },
    ],
    formula: "H^{(l+1)} = \\sigma\\big(\\hat A\\, H^{(l)} W^{(l)}\\big), \\qquad \\hat A = \\tilde D^{-1/2}\\,(A + I)\\,\\tilde D^{-1/2}",
    symbols: [
      "H^(l): l번째 layer의 값, 회원마다 한 줄. 처음은 X = I (one-hot)",
      "W^(l): 학습하는 행렬, 모든 회원이 함께 쓴다. 여기서는 34 × 4와 4 × 2",
      "Â: 자기 포함 이웃의 가중 평균. 회원 1이 회원 12에게서 받는 무게 0.171, 회원 3에게서 0.073",
      "D̃: Ã의 행 합(자기 포함 친구 수)을 대각에 둔 행렬. 회원 1은 17",
      "σ: 비선형 함수. 첫 layer는 tanh, 마지막은 softmax",
    ],
    fine: [
      "학습 설정: tanh hidden layer 4칸, 출력 2칸, Adam(learning rate 0.01) 300 step, cross-entropy는 회원 1과 34만. Kipf와 Welling의 부록은 layer 3개짜리 GCN을 쓰고 modularity로 나눈 네 무리에 한 명씩 라벨을 줬다. 여기서는 실제로 갈라진 두 편에 맞췄다.",
      "초기값 seed를 바꿔 10번 학습하면 7번은 회원 3과 9를 틀려 30명, 3번은 9만 틀려 31명을 맞힌다. 그림은 seed 1이다.",
      "GCN의 식은 spectral graph convolution을 1차까지 근사해서 나왔다. 이 장은 그 유도를 건너뛰고 결과만 쓴다.",
      "세 무게를 비교한 막대는 모두 1에서 시작해 Ã, D̃⁻¹Ã, Â만 세 번 곱한 값이다(W 없음).",
    ],
    bridge: "layer 두 개로 2 hop을 봤다. layer를 더 쌓으면 더 멀리 보니까 더 잘 맞히지 않을까?",
  },
  {
    id: "smooth", num: "04", kicker: "oversmoothing · Laplacian smoothing · eigenvalue",
    question: "layer를 많이 쌓으면 더 멀리 보니 더 잘 맞히나?",
    takeaway: "Â를 거듭 곱하면 eigenvalue 1인 방향 하나만 남고 나머지는 |λ|^L로 사라진다. 클럽에서는 3번 곱해 31명을 맞히던 값이 64번 곱하면 모두 John A. 50.7%로 모인다. 이웃끼리 닮게 하는 성질이 GCN이 잘 되는 이유이자 깊게 쌓을 수 없는 이유다.",
    essay: [
      {
        p: [
          "직관적으로는 그럴 것 같다. layer 하나가 1 hop이니 layer를 늘리면 더 많은 회원의 말을 들을 수 있다. 실험은 간단하다. 02절처럼 두 리더의 증거에서 출발하되, 이번엔 GCN의 Â를 L번 곱한다. W는 빼고 섞는 부분만 본다.",
          "L을 밀어 보자. 오른쪽은 회원마다 John A. 증거의 몫을 한 줄에 하나씩 찍은 것이다. 위 17줄이 실제로 Mr. Hi를 따라간 회원, 아래 17줄이 John A. 편에 남은 회원이다.",
        ],
        fig: "smooth:layers",
      },
      {
        p: [
          "L = 3이면 위쪽 점은 거의 다 왼쪽, 아래쪽 점은 다 오른쪽에 있다. 31명이 맞는다. 그런데 계속 밀면 점들이 가운데로 슬금슬금 모여든다. L = 24에서 28명, 32에서 25명, 48이면 16명이다. L = 36에서는 Mr. Hi 본인의 점까지 동점선을 넘어간다. 그리고 L = 64가 되면 34명 전원이 \"John A. 50.7%\"라는 한 점에 모인다. 모두가 같은 말을 하니 아무도 구별이 안 된다. 이렇게 layer를 쌓을수록 node의 값이 서로 닮아 가다 구별할 수 없게 되는 현상을 oversmoothing이라고 부른다.",
          "왜 하필 50.7%일까. 그리고 왜 이렇게 될 수밖에 없을까. 답은 Â의 eigenvalue에 있다.",
        ],
        fig: "smooth:eigen",
      },
      {
        p: [
          "Â는 대칭 행렬이라 서로 수직인 eigenvector 34개로 분해된다. 어떤 값이든 이 34개 방향의 합으로 쓸 수 있고, Â를 한 번 곱하면 k번째 방향의 성분이 λ_k배가 된다. L번 곱하면 λ_k^L배다. 왼쪽 막대가 λ_k, 칠한 부분이 |λ_k|^L이다. L을 밀면 λ₁ = 1인 방향 하나만 꿈쩍도 안 하고, 나머지는 절댓값이 1보다 작아 차례로 바닥에 붙는다. 가장 오래 버티는 게 λ₂ = 0.896이다.",
          "끝까지 남는 방향 u₁은 회원마다 √(자기 포함 친구 수)에 비례한다. 그래서 L이 크면 회원 i의 값은 u₁의 i번째 성분 × (모두에게 같은 벡터)가 되고, 크기만 다를 뿐 모두 같은 방향을 가리킨다. 그 공통 벡터는 두 리더 자리의 성분이라, 자기 포함 친구 수대로 Mr. Hi(16 + 1)는 √17, John A.(17 + 1)는 √18에 비례하고, John A.의 몫은 √18 / (√17 + √18) = 4.243 / (4.123 + 4.243) = 50.7%가 된다. 친구가 한 명 더 많은 John A. 쪽으로 다 같이 살짝 기우는 것이다.",
          "오른쪽은 그 속도다. 점들의 몫이 퍼진 폭은 log 눈금에서 직선으로 줄고, 그 기울기가 λ₂^L과 같다. L이 20 늘 때마다 폭이 약 10분의 1이 된다(0.896²⁰ ≈ 0.11). 2018년 Li, Han, Wu는 GCN의 한 layer가 Laplacian smoothing의 한 형태라는 걸 보이고, 이걸 반복하면 연결된 그래프의 값이 √차수에 비례하는 꼴로 수렴한다고 정리했다. 이웃끼리 닮게 만드는 바로 그 성질이 GCN이 잘 되는 이유이자, 깊게 쌓을 수 없는 이유다.",
          "그래서 실제 GCN은 얕다. Kipf와 Welling의 부록 실험에서도 layer 2개나 3개가 가장 좋았고, 7개를 넘으면 residual connection 없이는 학습부터 어려웠다.",
        ],
      },
    ],
    formula: "\\hat A = \\sum_{k=1}^{34} \\lambda_k\\, u_k u_k^\\top, \\quad 1 = \\lambda_1 > \\lambda_\\ast = \\max_{k \\ge 2} |\\lambda_k|, \\qquad \\big\\lVert \\hat A^{L} X - u_1 u_1^\\top X \\big\\rVert_2 \\le \\lambda_\\ast^{L}\\, \\lVert X \\rVert_2",
    symbols: [
      "가정: 그래프가 연결되어 있고 모든 node에 self-loop가 있다(Ã = A + I). 그러면 λ₁ = 1은 한 번만 나오고, 나머지 eigenvalue는 −1과 1 사이에 있다",
      "λ_k, u_k: Â의 eigenvalue와 단위 eigenvector. 클럽에서 λ₂ = 0.896, 가장 작은 λ₃₄ = −0.420",
      "λ*: 1을 뺀 가장 큰 |λ|. 여기서는 λ₂ = 0.896이 수렴 속도를 정한다",
      "u₁: 성분이 √d̃_i / √(Σ d̃)인 벡터. 한계 u₁u₁ᵀX는 회원마다 u₁의 성분만큼 늘인 같은 벡터다",
      "X: 처음 값. 여기서는 두 리더의 증거",
    ],
    fine: [
      "실제 GCN은 layer마다 W와 비선형 함수를 끼운다. 이 그림은 Â만 반복해 곱한 경우다. Li 등은 무작위 가중치 GCN을 이 클럽에 layer 1개부터 5개까지 쌓아, layer가 깊어질수록 두 편의 점이 다시 섞이는 것을 그림으로 보였다.",
      "부등식의 근거: Â가 대칭이라 Â^L − u₁u₁ᵀ의 spectral norm이 λ*^L이다. self-loop가 있으면 그래프가 bipartite가 될 수 없어 −1이 eigenvalue로 나오지 않는다.",
      "막대의 칠한 부분은 부호를 떼고 |λ|^L만 그렸다. 음수 eigenvalue의 성분은 실제로는 L마다 부호가 바뀐다.",
      "residual connection, 처음 값을 layer마다 조금씩 다시 섞어 주기 등 oversmoothing을 늦추는 방법이 여럿 나왔다.",
    ],
    bridge: "GCN의 무게는 친구 수만으로 정해진다. 회원 9에게 John A.의 말과 회원 31의 말은, 친구 수가 같다면 똑같이 무겁다. 친구마다 얼마나 귀 기울일지를 회원이 스스로 정하게 할 수는 없을까?",
  },
  {
    id: "gat", num: "05", kicker: "GAT · attention · masked softmax",
    question: "친구마다 귀 기울이는 정도를 배우게 하려면?",
    takeaway: "GAT는 친구마다 점수를 매기고 친구들 사이에서 softmax한 무게로 값을 모은다. 점수 a_l·z_i + a_r·z_j에서 순위를 정하는 건 a_r·z_j뿐이라 모든 회원이 같은 잣대로 친구를 줄 세운다. 클럽에서는 Mr. Hi 같은 친구에게 귀를 몰아주다 회원 31과 32를 틀린다.",
    essay: [
      {
        p: [
          "2018년 Veličković 등의 GAT(Graph Attention Network)는 그 무게를 학습한다. Transformer 챕터에서 본 attention을 친구 사이에만 거는 것이다. 회원 i는 친구 j마다 점수 e_ij를 매기고, 친구들(자기 포함) 사이에서 softmax를 해 합이 1인 무게 α_ij를 만든다. 점수는 두 사람의 값을 W로 바꾼 z_i, z_j를 이어 붙여 벡터 a와 내적하고 LeakyReLU를 씌운 것이다.",
          "이 GAT를 클럽에 GCN과 똑같은 조건(X = I, layer 두 개, 라벨 두 개)으로 학습시켰다. 회원을 눌러 GCN의 무게와 GAT의 무게를 비교해 보자. 막대의 테두리가 다른 모델이 주는 몫이다.",
        ],
        fig: "gat:weights",
      },
      {
        p: [
          "GCN에서 회원 32는 자기 포함 일곱 명에게 친구 수에 따라 무게를 비교적 고르게 나눠 준다. GAT의 회원 32는 Mr. Hi 한 명에게 78%를 몰아준다. 그리고 Mr. Hi 편 97%라고 답한다. 틀렸다. 회원 31도 회원 2에게 81%를 몰아주고 똑같이 틀린다. GAT도 30명을 맞히지만 틀리는 사람이 GCN(3과 9)과 다르다. 이 GAT는 대체 뭘 배운 걸까?",
          "점수 식을 풀어 쓰면 답이 보인다. a를 반으로 나눠 a_l, a_r라고 하면 e_ij = LeakyReLU(a_l · z_i + a_r · z_j)다. 앞의 항은 듣는 사람 i의 몫이라 친구들 사이의 순위를 바꾸지 못한다. 순위를 정하는 건 뒤의 a_r · z_j뿐이고, 여기에는 i가 들어 있지 않다. 그러니 모든 회원이 같은 잣대로 친구를 줄 세운다. 아래 가로축이 그 잣대이고, 막대가 고른 회원이 친구에게 주는 attention이다. a_r의 배율을 바꿔 보자.",
        ],
        fig: "gat:score",
      },
      {
        p: [
          "학습된 잣대의 한쪽 끝은 \"Mr. Hi처럼 보이는 정도\"다. 그래서 친구 중에 Mr. Hi 같은 사람이 하나라도 있으면 귀가 그리로 확 쏠린다. 배율을 0으로 내리면 점수가 모두 같아져 친구마다 같은 몫을 주고, 02절의 mean과 똑같아진다. 이때 회원 32는 John A. 편 95%로 맞는다. 대신 회원 9가 John A. 91%로 틀린다. 배율 1에서는 정확히 그 반대다. attention이 뾰족해지면서 9를 살리고 32를 잃은 셈이다.",
          "Transformer의 attention과 비교하면 다른 점이 둘이다. 하나, softmax를 모든 토큰이 아니라 친구들 사이에서만 한다. 논문은 이걸 masked attention이라고 불렀다. 둘, 점수가 q_i · k_j 같은 곱이 아니라 두 항의 합이라, 듣는 사람이 바뀌어도 친구의 순위가 바뀌지 않는다. 2022년 Brody 등이 정확히 이 점을 짚어 GAT의 attention이 static하다고 했고, 연산 순서를 바꾼 GATv2로 고쳤다.",
          "논문은 Cora에서 head 8개(각 8칸)를 써서 83.0%를 보고했다. 같은 표의 GCN은 81.5%다. 클럽처럼 라벨이 두 개뿐이면 attention이 배울 거리도 적다. 초기값만 바꿔 열 번 학습하면 이 GAT는 24명에서 31명 사이를 오가고, GCN은 30명 아니면 31명이다.",
        ],
      },
    ],
    formula: "e_{ij} = \\mathrm{LeakyReLU}\\big(a^\\top [\\, W h_i \\,\\Vert\\, W h_j \\,]\\big), \\qquad \\alpha_{ij} = \\frac{\\exp(e_{ij})}{\\sum_{k \\in \\mathcal{N}(i) \\cup \\{i\\}} \\exp(e_{ik})}, \\qquad h_i' = \\sigma\\Big(\\sum_{j \\in \\mathcal{N}(i) \\cup \\{i\\}} \\alpha_{ij}\\, W h_j\\Big)",
    symbols: [
      "z_i = W h_i: 회원 i의 값을 W로 바꾼 것. 둘째 layer에서는 두 칸",
      "a = [a_l ; a_r]: 학습하는 attention 벡터. 점수는 a_l · z_i + a_r · z_j",
      "∥: 두 벡터를 이어 붙이기",
      "α_ij: 친구들(자기 포함) 사이에서 softmax한 무게. 회원 32가 회원 1에게 0.78",
      "LeakyReLU: 음수 쪽 기울기 0.2",
    ],
    fine: [
      "학습 설정: head 하나, 첫 layer 4칸(ELU), 둘째 layer 2칸, Adam 0.01과 weight decay 5 × 10⁻⁴로 300 step, dropout 없음. 그림은 seed 4로 학습한 둘째 layer의 attention이다.",
      "배율 그림은 학습된 모델에서 둘째 layer의 a_r만 바꾼 것이다. 그때 클럽 전체로는 배율 0에서 30명, 0.5에서 31명, 1에서 30명을 맞힌다.",
      "논문의 Cora 모델은 첫 layer에서 head 8개를 이어 붙여 64칸을 만들고, 출력 layer는 head 하나다. dropout 0.6을 입력과 attention 무게에 모두 걸었다.",
    ],
    bridge: "GCN과 GAT는 무게를 다르게 매길 뿐, 둘 다 이웃의 값을 모으는 message passing이다. 그렇다면 무게를 아무리 잘 매겨도 message passing으로는 끝내 가를 수 없는 그래프가 있을까?",
  },
  {
    id: "wl", num: "06", kicker: "WL test · GIN · expressivity",
    question: "message passing이 끝내 구별하지 못하는 그래프는?",
    takeaway: "이웃을 모아 값을 고치는 GNN은 WL colour refinement보다 더 잘 가를 수 없다. 육각형과 삼각형 둘, decalin과 bicyclopentyl은 WL도 GNN도 못 가른다. multiset을 뭉개지 않는 건 sum뿐이라, GIN은 sum과 MLP로 WL만큼 가른다.",
    essay: [
      {
        p: [
          "먼저 구별 못 하는 게 당연한 경우부터 보자. 가라테 클럽에서 회원 15, 16, 19, 21, 23은 친구가 정확히 33과 34 둘뿐이다. 다섯 사람이 그래프에서 완전히 같은 자리에 있으니, 번호를 안 보는 모델이라면 무엇이든 다섯에게 같은 답을 낼 수밖에 없다. 다행히 다섯 다 John A. 편이다. 궁금한 건 자리가 실제로 다른데도 못 가르는 경우다.",
          "이걸 재는 오래된 자가 있다. 1968년 Weisfeiler와 Lehman의 colour refinement, 흔히 WL test라고 부르는 것이다. 모든 node를 같은 색으로 칠하고 시작한다. round마다 각 node는 \"내 색 + 이웃 색들의 multiset\"을 새 색으로 삼는다. 두 그래프를 나란히 돌려 색 히스토그램이 달라지면 다른 그래프다. 02절의 message passing과 생긴 게 똑같다는 게 보일 것이다. 세 쌍을 골라 round를 밀어 보자.",
        ],
        fig: "wl:refine",
      },
      {
        p: [
          "첫 쌍은 node 6개, 선 5개에 차수까지 똑같은데 round 2에서 갈린다. 끝 node의 이웃이 차수 2인지 1인지가 그때 드러나기 때문이다. 둘째 쌍인 육각형과 삼각형 둘은 몇 round를 돌려도 안 갈린다. 모든 node가 이웃 둘을 가진 똑같은 처지라 색이 한 번도 나뉘지 않는다. 셋째 쌍은 decalin(육각 고리 둘이 한 변을 나눠 붙은 것)과 bicyclopentyl(오각 고리 둘이 선 하나로 이어진 것)의 탄소 뼈대다. 고리 크기가 다른데도 WL은 못 가른다.",
          "2019년 Xu 등은 이 관계를 정리했다. 이웃을 모아 값을 고치는 GNN은 어떤 것이든 WL보다 더 잘 가를 수 없다. WL이 같다고 하면 GNN의 출력도 같다. 반대로 이웃을 모으는 함수와 그래프 전체를 읽는 함수가 서로 다른 multiset을 하나도 뭉개지 않으면(injective), layer를 충분히 쌓은 GNN은 WL만큼 가른다. 02절의 sum, mean, max는 어떨까. multiset을 뭉개지 않을까? 가운데 node v와 v′의 이웃을 직접 바꿔 보자.",
        ],
        fig: "wl:multiset",
      },
      {
        p: [
          "이웃 색을 one-hot으로 놓으면 sum은 빨강 수와 초록 수를 그대로 센다. mean은 비율만 남기고, max는 어떤 색이 있었는지만 남긴다. {초록, 빨강}과 {초록, 빨강, 빨강}은 max에게 같고, {초록, 빨강}과 그 두 배는 mean에게도 max에게도 같다. 모두 같은 색이면 mean과 max는 이웃이 몇 명이든 같은 값을 낸다. 셋 중 multiset을 끝까지 가르는 건 sum 하나다.",
          "그래서 Xu 등이 내놓은 GIN(Graph Isomorphism Network)은 sum으로 모으고 그 결과를 MLP에 통과시킨다. 자기 값에는 (1 + ε)을 곱해 이웃과 섞여도 자기를 알아보게 한다. 이론상 WL만큼 가르는 GNN이다. GCN의 정규화된 평균이나 GraphSAGE의 mean, max는 이 기준으로는 한 수 아래다. 그렇다고 늘 sum이 나은 건 아니다. 논문도 node feature가 다양해서 잘 겹치지 않으면 mean이 sum만큼 가를 수 있고, node 분류에서 mean이 잘 통하는 게 그래서일 거라고 적었다.",
        ],
      },
    ],
    formula: "c_v^{(t+1)} = \\mathrm{hash}\\big(c_v^{(t)},\\ \\{\\!\\{ c_u^{(t)} : u \\in \\mathcal{N}(v) \\}\\!\\}\\big), \\qquad h_v^{(k)} = \\mathrm{MLP}^{(k)}\\Big((1 + \\epsilon^{(k)})\\, h_v^{(k-1)} + \\sum_{u \\in \\mathcal{N}(v)} h_u^{(k-1)}\\Big)",
    symbols: [
      "c_v^(t): WL에서 node v의 round t 색. 처음엔 모두 같은 색",
      "{{ }}: multiset. 같은 원소가 여러 번 들어갈 수 있는 집합",
      "hash: 서로 다른 입력에 서로 다른 색을 주는 함수",
      "h_v^(k), ε^(k), MLP^(k): GIN의 k번째 layer 값, 자기 값에 곱하는 수(학습하거나 고정), 다층 퍼셉트론",
    ],
    fine: [
      "WL이 \"다르다\"고 하면 확실히 다른 그래프지만, \"같다\"고 해서 같은 그래프라는 보장은 없다. 모든 node의 차수가 같은 regular graph가 대표적인 예외다.",
      "세 쌍의 색은 두 그래프를 한 사전으로 함께 칠했다. 가라테 클럽을 같은 식으로 칠하면 색이 1가지, 11가지, 27가지로 나뉘고 거기서 멈춘다. 같은 색으로 남는 회원들은 15·16·19·21·23처럼 서로 자리를 바꿔도 그래프가 그대로인 쌍둥이들이다.",
      "GIN의 정리는 node feature가 셀 수 있는 집합에서 온다고 가정한다. 첫 layer의 입력이 one-hot이면 sum만으로 injective라 그 앞에 MLP가 필요 없다고 논문은 적었다.",
    ],
    bridge: "WL과 GIN의 예는 node 몇 개짜리 그래프였다. 실제 그래프는 node가 수십만을 넘고, 분자처럼 그래프 하나에 답 하나를 내야 하는 일도 많다. 둘 다 34명짜리 클럽에서는 안 보이던 문제다.",
  },
  {
    id: "scale", num: "07", kicker: "GraphSAGE · neighbour sampling · readout",
    question: "node가 수십만이면, 그리고 그래프 하나에 답 하나가 필요하면?",
    takeaway: "GraphSAGE는 layer마다 이웃을 S개만 뽑아 계산량을 그래프 크기에서 떼어 내고, 모으는 함수를 배워 처음 보는 node에도 쓴다. 그래프 하나에 답 하나가 필요하면 node 값을 순서와 상관없이 합치는 readout을 쓰는데, readout은 message passing이 node에 새겨 둔 만큼만 가른다.",
    essay: [
      {
        p: [
          "layer 두 개짜리 GNN으로 회원 한 명의 출력을 내려면 그 회원의 친구, 그리고 친구의 친구 값이 모두 필요하다. 회원 34는 친구가 17명이고, 그 친구들의 친구까지 겹치는 것 포함해 다 세면 계산에 드는 node가 83개다. 클럽 전체가 34명인데 말이다. 실제 그래프에서는 이게 터진다. 2017년 Hamilton 등의 GraphSAGE 논문이 쓴 Reddit 그래프는 게시물 232,965개에 평균 이웃이 492개다. 2 hop이면 492² = 242,064로 그래프 전체보다 많다.",
          "GraphSAGE의 답은 뽑기다. layer마다 이웃을 정해진 수 S만큼만 무작위로 뽑아서 그것만 모은다. 그러면 계산량이 그래프 크기와 상관없이 S₁ × S₂로 묶인다. S를 바꾸고 다시 뽑아 보자.",
        ],
        fig: "scale:sample",
      },
      {
        p: [
          "S = 3이면 회원 34의 계산에 node 13개면 된다. 대신 답이 흔들린다. 02절 round 2의 값을 2 hop에 걸쳐 평균 낸 정확한 값은 0.755인데, 뽑을 때마다 0.58에서 0.84 사이를 오간다. S를 늘리면 흔들림이 준다. 논문은 S₁ = 25, S₂ = 10을 썼으니, Reddit에서도 게시물 하나에 2 hop 이웃 250개면 된다. layer를 2개에서 3개로 늘리면 성능은 0~5% 오르는 데 그치고 시간은 10~100배 늘었다고도 적었다.",
          "GraphSAGE가 바꾼 게 하나 더 있다. 03절의 GCN은 회원마다 one-hot 칸에 가중치를 뒀으니 새 회원이 들어오면 쓸 데가 없다. GraphSAGE는 node마다 embedding을 따로 두지 않고, node의 feature(게시물의 단어 같은 것)에서 이웃을 모으는 함수를 배운다. 그래서 학습 때 없던 node에도 그대로 쓸 수 있다. 논문 제목의 inductive가 이 뜻이다.",
          "이제 다른 종류의 질문. 지금까지는 회원 한 명마다 답을 냈다. 분자는 사정이 다르다. 분자 하나가 그래프 하나이고, 끓는점이나 독성 같은 답도 하나다. 그러니 마지막에 모든 node의 값을 합쳐 그래프 하나의 벡터를 만들어야 한다. 이걸 readout이라고 부른다. 원자 번호를 섞어도 같아야 하니 여기서도 sum, mean, max다. ethanol과 dimethyl ether로 해보자. 둘 다 C₂H₆O로 원자는 똑같고 연결만 다른데, 끓는점은 약 78도와 영하 24도로 100도 넘게 차이 난다. readout 전에 도는 round 수를 바꿔 보자.",
        ],
        fig: "scale:readout",
      },
      {
        p: [
          "message passing 없이 원자만 읽으면(round 0) readout은 탄소 2, 산소 1, 수소 6으로 똑같다. 분자식만 보는 셈이다. round 1을 돌면 산소가 \"이웃이 탄소와 수소인 산소\"와 \"이웃이 탄소 둘인 산소\"로 갈리고, readout도 따라 갈린다. readout은 node가 아는 것까지만 안다. 그래서 그래프 분류에서는 message passing으로 구조를 node 값에 새겨 넣은 다음에 읽는다.",
          "Gilmer 등의 2017년 논문이 정확히 이 일을 했다. 분자 13만여 개의 성질 13가지를 담은 QM9에서, message passing과 readout으로 13가지 중 11가지를 DFT 계산값에 대해 chemical accuracy 안으로 맞혔다. 02절의 message passing이라는 이름이 나온 곳도 이 분자 문제였다.",
        ],
      },
    ],
    formula: "h_v^{(k)} = \\sigma\\Big(W^{(k)} \\big[\\, h_v^{(k-1)} \\,\\Vert\\, \\mathrm{AGG}\\{ h_u^{(k-1)} : u \\in \\mathcal{S}_k(v) \\} \\big]\\Big), \\qquad h_G = \\mathrm{READOUT}\\{ h_v^{(K)} : v \\in G \\}",
    symbols: [
      "S_k(v): k번째 layer에서 v의 이웃 중 무작위로 뽑은 S_k개. 논문은 S₁ = 25, S₂ = 10",
      "∥: 자기 값과 모은 값을 이어 붙이기",
      "h_G: 그래프 하나를 나타내는 벡터",
      "READOUT: node 값을 순서와 상관없이 합치는 함수. sum, mean, max",
    ],
    fine: [
      "뽑기는 이웃이 S보다 적으면 중복을 허락했다(논문 구현의 방식). 그림의 값은 02절 round 2의 John A. 몫을 mean으로 두 번 모은 것이다.",
      "분자 그림의 색은 원자 종류에서 출발한 WL 색이고, readout은 one-hot 색을 모두 더한 sum이다. 실제 모델은 결합 종류나 원자 사이 거리 같은 edge feature도 쓴다.",
      "끓는점은 대략값이다(ethanol 약 78 °C, dimethyl ether 약 −24 °C).",
    ],
    bridge: "GAT의 attention은 Transformer의 attention과 꼭 닮았는데, softmax를 친구 사이에서만 했다. 그 mask를 걷어 내면 어떻게 될까? 그리고 Transformer는 mask 없이 무엇으로 구조를 알까?",
  },
  {
    id: "tf", num: "08", kicker: "Transformer · complete graph · positional encoding",
    question: "Transformer는 어떤 그래프 위의 GNN인가?",
    takeaway: "GAT에서 mask를 지우면 모든 node가 모든 node를 보는 complete graph가 되고, 구조를 잃은 모델은 클럽에서 16명밖에 못 맞힌다. Transformer의 self-attention이 바로 complete graph 위의 GNN이고, 잃어버린 구조는 positional encoding으로 돌려준다. 그래프에서는 Â의 eigenvector가 그런 위치가 될 수 있고, v₂ 하나로 32명이 갈린다.",
    essay: [
      {
        p: [
          "05절 GAT에서 \"친구 사이에서만\"이라는 mask를 지우면 모든 회원이 모든 회원에게 attention을 준다. 친구 관계는 사라지고 모든 쌍이 이어진 complete graph만 남는다. GAT 논문도 처음에 이렇게 적었다. 가장 일반적인 꼴은 모두가 모두를 보는 것이지만 그러면 그래프 구조가 전부 사라지니, mask로 구조를 넣는다고. 직접 걷어 보자. 학습된 GAT는 그대로 두고 attention 범위만 바꾼다.",
        ],
        fig: "tf:mask",
      },
      {
        p: [
          "친구만 볼 때 30명을 맞히던 모델이 mask를 걷자 16명으로 떨어진다. 모든 회원이 Mr. Hi 편이라고 답한다. John A. 본인도 Mr. Hi 편 95%다. 05절의 잣대를 기억하면 이유가 보인다. 34명 모두가 같은 잣대로 클럽 전체를 줄 세우니, 모두가 클럽에서 가장 \"Mr. Hi 같은\" 회원들에게 귀를 기울인다. John A.가 친구와 자기에게 주는 attention은 100%에서 30%로 준다. 구조가 없으면 John A.도 그냥 34명 중 한 명일 뿐이다. 한 layer에 오가는 message도 190개에서 34² = 1156개로 는다.",
          "Transformer의 self-attention이 정확히 이것이다. 문장의 토큰을 node로 보면, 모든 토큰이 모든 토큰에게 attention을 주는 complete graph 위의 GNN이다. 다른 점은 점수가 q_i · k_j라서 듣는 토큰마다 잣대가 달라진다는 것 하나다. 그리고 01절의 성질도 그대로 물려받는다. 토큰 순서를 섞으면 출력도 같은 토큰을 따라 섞일 뿐, attention 자체는 순서를 모른다. I love cats와 cats love I가 같은 토큰 묶음으로 보이는 셈이다.",
          "문장에는 친구 관계 대신 순서라는 구조가 있다. 그래서 Transformer는 mask 대신 토큰마다 자리를 적은 positional encoding을 값에 더한다. 구조를 edge로 주느냐, node의 값에 적어 주느냐의 차이다. 그래프에도 이렇게 자리를 적어 줄 수 있을까? 04절에서 본 Â의 eigenvector가 그 후보다. eigenvector 하나가 회원마다 숫자 하나씩을 준다. 골라 보자.",
        ],
        fig: "tf:pos",
      },
      {
        p: [
          "v₂, 곧 λ₂ = 0.896의 eigenvector는 부호만으로 클럽을 가른다. 34명 중 32명이 맞고, 틀리는 건 또 회원 3과 9다. 02절의 규칙과 03절의 GCN이 헤매던 바로 그 사람들이다. 04절에서 가장 늦게 사라지던 방향이 곧 그래프를 가장 크게 두 덩어리로 나누는 방향이었던 것이다. 뒤의 v₃, v₄로 갈수록 더 잘게 출렁이는 방향이라 두 편과는 덜 맞는다. 그래프용 Transformer는 이런 Laplacian eigenvector를 node의 positional encoding으로 넣어, 친구 관계를 모르는 attention에게 그래프 안의 자리를 알려 준다. 2020년 Dwivedi와 Bresson이 이 방식을 썼다.",
          "정리하면 이 장의 모델들은 한 문장으로 묶인다. 이웃에게서 모으고, 자기를 고친다. GCN은 친구 수로, GAT는 학습한 점수로 무게를 매기고, GIN은 sum으로 multiset을 뭉개지 않고, GraphSAGE는 이웃을 뽑아 쓴다. Transformer는 이웃을 \"모두\"로 넓히고 구조를 위치로 돌려준다.",
          "그리고 회원 9. 9를 맞힌 건 GAT 하나뿐이었는데, 그마저 Mr. Hi에게 귀를 몰아준 덕이었고 같은 이유로 31과 32를 틀렸다. 친구 관계만 놓고 보면 9는 John A. 쪽에 더 가깝고, Zachary의 모형도 9를 틀렸다. 그래프에 적히지 않은 이유로 내린 결정은 어떤 GNN도 그래프에서 읽어 내지 못한다.",
        ],
      },
    ],
    formula: "h_i' = \\sum_{j=1}^{n} \\mathrm{softmax}_j\\Big(\\frac{q_i^\\top k_j}{\\sqrt d}\\Big)\\, v_j, \\qquad x_i \\leftarrow x_i + p_i",
    symbols: [
      "j = 1..n 전체에 대한 합: 모든 토큰이 이어진 complete graph. GAT는 j ∈ N(i) ∪ {i}로 제한한다",
      "q_i, k_j, v_j: 토큰마다 W를 곱해 만든 query, key, value",
      "p_i: node나 토큰 i의 자리를 적은 positional encoding. 문장은 순서, 그래프는 eigenvector 같은 것",
    ],
    fine: [
      "mask를 걷은 그림은 학습된 GAT의 가중치를 그대로 두고 attention 범위만 바꾼 것이다. 처음부터 complete graph에서 학습한 모델이 아니다.",
      "eigenvector는 부호를 뒤집어도 eigenvector라 방향이 정해지지 않는다. 여기서는 John A. 쪽이 양수가 되게 맞췄고, positional encoding으로 쓸 때는 이 모호함을 따로 다뤄야 한다.",
      "Â의 eigenvector는 self-loop를 넣은 그래프의 정규화 Laplacian I − Â의 eigenvector와 같다. Dwivedi와 Bresson은 원래 그래프의 Laplacian을 썼다.",
    ],
    bridge: "다음 챕터의 ViT는 사진을 patch로 잘라 Transformer에 넣는다. 이 장의 말로 하면 patch를 node로 하는 complete graph에, 사진 속 자리를 positional encoding으로 더한 GNN이다.",
  },
];

export const gnnCopy = {
  title: "그래프 위의 신경망: message passing에서 GAT까지",
  sub: "친구 관계만 보고 클럽이 어떻게 쪼개질지 맞힐 수 있을까. 1970년대 가라테 클럽 34명 위에서, 번호를 바꾸면 무너지는 MLP부터 이웃의 말을 모으는 message passing, 친구 수로 무게를 매기는 GCN과 무게를 배우는 GAT, layer를 쌓으면 모두가 같아지는 oversmoothing, WL test가 말해 주는 한계, 그리고 Transformer가 왜 GNN인지까지 직접 밀고 눌러 보며 따라간다.",
  prologue,
  sections,
};
