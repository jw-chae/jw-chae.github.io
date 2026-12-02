import type { Prologue, StudySection } from "./chapters";
import { ovBridge, ovEssay, ovVoiceIntro } from "./ov-essay-copy";

const prologue: Prologue = {
  title: ovVoiceIntro.title,
  paragraphs: ovVoiceIntro.paragraphs,
  timeline: [
    { year: "2021", text: "CLIP, 사진과 설명글 4억 쌍으로 두 encoder를 함께 학습. 이름을 벡터로 바꿔 분류" },
    { year: "2023", text: "Grounding DINO, DETR 계열 검출기 안에서 글과 사진을 섞고 글로 query의 출발점을 고름" },
    { year: "2024", text: "YOLO-World, text embedding을 YOLO의 neck에 넣어 실시간 open-vocabulary 검출" },
    { year: "2025", text: "YOLOE, 쓸 때는 섞지 않고 text embedding을 head에 접어 넣음. visual prompt와 prompt-free까지 한 모델로" },
  ],
};

const oldSections: StudySection[] = [
  {
    id: "closed", num: "01", kicker: "닫힌 head",
    question: "학습 때 정하지 않은 이름은 왜 못 찾나?",
    gist: [
      "classification head의 마지막 layer에서 클래스 하나는 가중치 행렬의 한 행이다. cell의 특징과 그 행을 내적한 값이 그 클래스의 점수다. 행의 수는 학습 때 정한 클래스 수와 같아서, 목록에 없던 이름에는 점수를 낼 행 자체가 없다. 이런 head를 closed-set head, 곧 닫힌 head라 한다.",
      "자판기의 버튼과 같다. 버튼 하나가 클래스 하나이고, 버튼 뒤의 배선이 그 행의 숫자다. 배선은 그 음료를 실제로 팔아 보며, 곧 그 클래스의 box로 학습하며 맞춰졌다. 새 음료를 팔려면 버튼만 붙여서는 안 되고 배선을 다시 깔아야 한다. 비슷한 버튼의 배선을 베끼면 될 것 같지만, 그러면 두 버튼이 늘 같은 음료를 내놓는다.",
    ],
    lead: [
      "DETR 챕터는 이렇게 끝났다. class head는 학습 때 정한 클래스마다 점수 하나를 내고, 쓸 때 \"샴고양이\"를 찾으라고 이름을 새로 주면 head에 그 클래스의 자리가 없다. 이 절은 그 \"자리가 없다\"를 숫자로 본다.",
      "YOLO 챕터의 그림으로 돌아간다. 가로세로 160픽셀에 샴고양이 한 마리와 컵 하나가 있고 4×4 격자가 덮여 있다. YOLO는 격자의 칸 하나, 곧 grid cell마다 답을 적는다. cell A는 셋째 행 둘째 열로, 고양이의 크림색 가슴과 짙은 앞다리가 들어 있다. head의 분류 갈래 끝에는 1×1 합성곱이 하나 있다. cell마다 따로, 그 cell의 특징 벡터에 같은 가중치 행렬을 곱하는 layer다. cell A에서 이 합성곱이 받는 특징을 숫자 넷으로 줄여 [2, 0, 1, 0]이라 하자. 이 숫자와 아래의 가중치는 모두 설명을 위해 손으로 정했다.",
    ],
    walk: [
      {
        q: "이 head에서 클래스 하나는 무엇인가?",
        a: [
          "가중치의 한 행이다. 고양이 행은 [1, 0, 1, 0], 컵 행은 [0, 1, 0, 0.5]다. cell A의 특징 넷과 같은 자리끼리 곱해서 더하면, 곧 내적하면 고양이는 2 × 1 + 1 × 1 = 3이고 컵은 0이다. 이 값이 cell A의 클래스 점수의 바탕이다. 열여섯 cell에 같은 행을 대면 고양이 점수는 cell A에서 가장 높고, 얼굴이 든 B와 엉덩이가 든 C가 그다음이고, 벽뿐인 cell에서는 0에 가깝다.",
          "행의 수는 학습할 때 정한 클래스의 수와 같다. 고양이 행의 숫자 넷은 사람이 적은 것이 아니다. 고양이 box가 그려진 학습 사진들에서, 고양이 cell의 점수가 목표에 못 미친 만큼 loss가 이 행과 backbone을 고쳐 만든 값이다.",
        ],
      },
      {
        q: "샴고양이를 찾으라고 하면 무엇이 나오나?",
        a: [
          "그림에서 샴고양이를 골라 보라. 사진이 빈다. 사진 속 고양이가 바로 샴고양이인데 head는 아무 숫자도 내지 못한다. 샴고양이 행이 없기 때문이다. 이 head가 낼 수 있는 것은 고양이와 컵의 점수뿐이고, 그 고양이가 무슨 종인지 말할 자리가 출력 어디에도 없다. 모자도 마찬가지다.",
          "행을 새로 만들려면 샴고양이 box가 그려진 사진을 모아 다시 학습해야 한다. 새 이름마다 그렇다. 공장에서 부품이 바뀔 때마다 사진을 찍고 box를 그리고 학습을 다시 돌리는 일이다.",
        ],
      },
      {
        q: "행 하나를 손으로 적어 넣으면 안 되나?",
        a: [
          "샴고양이를 고른 채 \"손으로 적은 행\"을 켜 보라. 사람이 숫자 넷을 정할 근거가 없으니, 그나마 덜 엉뚱한 추측은 고양이 행을 그대로 베끼는 것이다. 그러면 샴고양이 점수는 열여섯 cell 모두에서 고양이 점수와 똑같다.",
          "이 행은 쓸모가 없다. 사진을 다른 무늬의 고양이로 바꿔도 두 점수는 계속 같다. 샴고양이 행이 쓸모 있으려면 샴고양이 box에서는 고양이 행보다 높고 다른 고양이에서는 낮아야 하는데, 그런 숫자는 샴고양이 box로 학습해야 나온다. 넷 가운데 어느 숫자가 \"짙은 갈색 귀\"를 뜻한다고 정해져 있지도 않다. 행의 숫자는 loss가 만든 값이고, 하나하나에 사람이 읽을 뜻이 붙어 있지 않다.",
        ],
      },
      {
        q: "그러면 행은 어디서 와야 하나?",
        a: [
          "다시 학습하지 않으려면, 이름을 받으면 행을 바로 계산해 주는 무언가가 있어야 한다. 조건이 둘이다. 하나, 검출 자료에 한 번도 나오지 않은 단어도 받아야 한다. 둘, 그렇게 나온 행을 cell A의 특징과 곱했을 때 뜻 있는 점수가 되어야 한다. 이름을 계산하는 쪽과 cell의 특징을 만드는 쪽이 같은 벡터 공간(embedding space)에 맞춰져 있어야 한다는 뜻이다.",
          "\"샴고양이\"라는 단어가 고양이 사진 옆에 적힌 곳은 검출 자료가 아니어도 많다. 인터넷의 사진 설명글이다. 그 짝들에서 단어와 사진을 같은 공간에 놓는 법을 배우면 된다. CLIP이 한 일이다.",
        ],
      },
    ],
    formula: "\\text{score}_c(\\text{cell}) = \\mathbf{w}_c \\cdot \\mathbf{I}_{\\text{cell}}, \\qquad c \\in \\{\\text{cat}, \\text{cup}\\}",
    symbols: [
      "I_cell: 1×1 합성곱이 그 cell에서 받는 특징. cell A에서 [2, 0, 1, 0]",
      "w_c: 클래스 c의 가중치 행. 고양이 [1, 0, 1, 0]. 행은 학습 때 정한 클래스 수만큼만 있다",
      "score_c: cell과 클래스의 점수. cell A의 고양이에서 3",
    ],
    takeaway: "닫힌 head에서 클래스 하나는 그 클래스의 box로 학습된 가중치 한 행이다. 행이 없는 이름은 점수가 나오지 않고, 손으로 적은 행에는 무엇을 가를 근거가 없다.",
    see: "사진의 cell마다 고른 이름의 점수가 색으로 칠해지고 숫자가 적힌다. 오른쪽에는 cell A의 특징 넷과 가중치 행, 그리고 고른 이름의 행과 cell A를 곱해 더한 계산이 나온다. 샴고양이나 모자를 고르면 사진이 비고 \"행이 없다\"가 나온다. 샴고양이에서 \"손으로 적은 행\"을 켜면 고양이 행을 베낀 행이 하나 생기고, 사진의 숫자가 고양이를 골랐을 때와 cell마다 똑같아진다. 숫자와 가중치는 모두 손으로 정했다.",
    bridge: "이름을 벡터로 바꿔 줄 무언가가 필요하다. 그 벡터가 cell A의 특징과 곱해 뜻이 있으려면 사진과 글을 같은 공간에 놓아야 한다. CLIP은 사진과 설명글의 짝만으로 그것을 어떻게 배웠나?",
  },
  {
    id: "clip", num: "02", kicker: "CLIP · contrastive learning",
    question: "사진과 글을 같은 공간에 놓는 법은 어떻게 배우나?",
    gist: [
      "사진과 그 사진에 붙어 있던 글을 짝으로 모은다. image encoder는 사진을, text encoder는 글을 같은 길이의 벡터로 바꾼다. 이 벡터를 embedding이라 한다. batch 안의 모든 사진과 모든 글 사이의 cosine similarity를 표로 만들고, 실제 짝(positive pair)의 값은 높이고 엇갈린 짝(negative pair)의 값은 낮추도록 두 encoder를 함께 고친다. 이것이 CLIP의 contrastive learning이다.",
      "단체 사진 여러 장과 이름표 여러 장을 한꺼번에 놓고 누가 누구인지 맞히는 놀이와 같다. 자기 이름표에 가까워지는 것만으로는 부족하고, 남의 이름표와 헷갈리지 않아야 점수를 받는다. 남의 이름표가 negative pair다. 맞는 짝만 가깝게 만들면 된다고 생각하기 쉽지만, 그러면 모든 벡터를 한 점에 모으는 것이 가장 쉬운 답이 되고 아무것도 가리지 못한다.",
    ],
    lead: [
      "2021년 OpenAI의 Alec Radford 등이 CLIP을 냈다. 인터넷에서 사진과 그 사진에 붙은 글 4억 쌍을 모았다. 글은 대개 이름 한 단어가 아니라 사진을 설명하는 한 문장이다. 논문은 이 자료로 image encoder와 text encoder를 처음부터 함께 학습했다.",
      "학습 자료에는 \"이 사진은 고양이다\" 같은 라벨이 없다. 있는 것은 어느 사진에 어느 글이 붙어 있었는지뿐이다. 이 절은 그 정보 하나로 무엇을 고치는지를 짝 세 개짜리 batch에서 손으로 본다.",
    ],
    walk: [
      {
        q: "두 encoder는 무엇을 받고 무엇을 내나?",
        a: [
          "image encoder는 사진의 픽셀을 받아 벡터 하나를 낸다. 논문은 ResNet과 ViT를 모두 썼다. text encoder는 Transformer다. 글을 토큰으로 자르고, 글 끝에 붙인 [EOS] 토큰 자리의 마지막 layer 출력을 그 글의 벡터로 쓴다.",
          "두 벡터는 길이가 다르다. 그래서 각자 선형 변환 하나를 지나 같은 길이 D로 옮긴 뒤 길이를 1로 맞춘다. 길이가 1인 두 벡터의 내적은 둘 사이 각도의 cosine, 곧 cosine similarity다. 1이면 같은 방향이고 0이면 직각이다. 이 예에서 D는 3이고 벡터는 모두 손으로 정했다. 실제 D는 수백이다.",
        ],
      },
      {
        q: "짝이 맞는지는 무엇으로 재나?",
        a: [
          "batch 하나에 짝이 N개 들어 있다. 이 예의 N은 3이다. 사진은 우리 그림에서 잘라 낸 세 조각이다. 고양이 box, 컵 box, 오른쪽 위의 빈 벽이다. 각 사진에 붙어 있던 글은 \"벽 앞에 앉은 샴고양이\", \"흰 머그컵\", \"복숭아색 빈 벽\"이라 하자. 사진 셋과 글 셋의 cosine을 모두 재면 3 × 3 = 9개의 숫자가 나온다.",
          "대각선의 셋이 실제로 붙어 있던 짝, 곧 positive pair이고 나머지 여섯은 엇갈린 짝, 곧 negative pair다. 그림의 순간을 \"학습 처음\"에 두라. 아홉 개가 모두 0 근처다. 고양이 사진과 자기 글의 cosine은 0.153인데 빈 벽 글과는 0.220으로 오히려 높다. 두 encoder가 아직 아무것도 맞추지 않았다.",
        ],
      },
      {
        q: "학습은 이 표의 무엇을 바꾸나?",
        a: [
          "고양이 사진의 행 셋에 10을 곱하고 softmax를 한다. 셋 가운데 어느 글이 이 사진의 짝인지에 대한 확률이다. 학습 처음에는 자기 글이 0.315, 빈 벽 글이 0.618이다. 맞는 짝의 확률에 −log를 씌운 1.154가 이 사진의 loss다. 정답에 준 확률이 낮을수록 커지는 cross-entropy, 곧 \"글 셋 가운데 제 짝 고르기\" 분류의 loss와 같은 꼴이다.",
          "글 쪽에서도 같은 일을 한다. 글 하나의 열 셋으로 softmax를 해서, 사진 셋 가운데 어느 것이 이 글의 짝인지를 본다. 사진 쪽 평균과 글 쪽 평균을 다시 평균한 1.393이 이 batch의 loss다. 논문이 대칭 cross-entropy라 부른 것이다. 아무것도 모르고 셋에 똑같이 나눠 줄 때의 값은 ln 3 = 1.099이고, 처음의 1.393은 그보다도 조금 나쁘다.",
          "loss가 고치는 것은 두 encoder의 가중치와 두 선형 변환, 그리고 10에 해당하는 배율이다. 맞는 짝의 cosine은 올리고 엇갈린 짝의 cosine은 내리는 쪽이다. 순간을 \"학습 뒤\"로 바꿔 보라. 대각선 셋이 0.926에서 0.980 사이로 오르고 엇갈린 짝은 그보다 낮게 남는다. 고양이 사진 행의 softmax에서 자기 글은 0.996이고, loss는 0.026이다.",
          "모델에게 말해 준 것은 \"i번째 글은 i번째 사진에 붙어 있었다\"뿐이다. 고양이라는 이름도, box도, 샴고양이가 고양이의 한 종이라는 사실도 말하지 않았다. 고양이 사진이 \"샴고양이\"가 들어간 글 쪽에 놓이는 것은 4억 쌍 가운데 그런 짝이 많았기 때문이고, 그 자리는 모델이 스스로 정했다.",
        ],
      },
      {
        q: "맞는 짝만 가깝게 만들면 안 되나?",
        a: [
          "순간을 \"모두 한 점\"으로 바꿔 보라. 사진 셋과 글 셋을 모두 같은 벡터로 보낸 경우다. 맞는 짝의 cosine은 셋 다 1로, 학습 뒤보다 높다. 맞는 짝을 가깝게 하는 것만 목표로 삼았다면 이것이 가장 좋은 답이다. 그런데 아홉 칸이 모두 같아서 softmax는 행마다 셋에 똑같이 나뉘고 loss는 ln 3이다. 어느 사진에 어느 글이 붙었는지를 전혀 가리지 못하는 상태다.",
          "그래서 엇갈린 짝이 필요하다. 맞는 짝의 cosine은 같은 batch의 엇갈린 짝보다 높을 때만 점수를 얻는다. batch가 클수록 견줄 엇갈린 짝이 많다. 논문의 batch 크기는 32,768이다. 사진 하나가 매번 3만 개가 넘는 엇갈린 글과 견준다.",
          "입력 하나만 바꿔 보자. 학습 뒤의 batch에서 빈 벽의 글을 고양이 글과 똑같은 벡터로 바꾸면, 고양이 사진의 행은 0.499와 0.499로 둘로 갈리고 loss는 0.923으로 오른다. 글 둘이 같으면 사진은 둘 가운데 무엇이 제 짝인지 알 수 없다.",
        ],
      },
      {
        q: "10은 어디서 왔나?",
        a: [
          "cosine에 곱하는 배율이다. 배율이 크면 softmax가 1등에게 몰리고 작으면 고르게 퍼진다. cosine 자체는 그대로다. 논문은 이 배율을 학습했다. temperature τ로 적고 배율은 1/τ다. 처음 값은 τ = 0.07, 곧 배율 약 14.3에서 시작하고, 학습이 불안정해지지 않도록 배율이 100을 넘지 않게 잘랐다.",
          "이 예의 10은 손으로 정했다. 같은 학습 뒤의 batch에서 배율을 1로 두면 loss는 0.781, 14.3이면 0.007이다. 벡터가 그대로여도 temperature에 따라 loss가 이만큼 달라진다.",
        ],
      },
    ],
    formula: "z_{ij} = s \\cdot \\mathbf{u}_i \\cdot \\mathbf{v}_j, \\qquad \\mathcal{L} = -\\frac{1}{2N} \\sum_{i=1}^{N} \\left[ \\log \\frac{e^{z_{ii}}}{\\sum_{j} e^{z_{ij}}} + \\log \\frac{e^{z_{ii}}}{\\sum_{j} e^{z_{ji}}} \\right]",
    symbols: [
      "u_i: i번째 사진의 embedding, 길이 1",
      "v_j: j번째 글의 embedding, 길이 1",
      "s: 배율. 논문은 1/τ로 학습하고 처음 값이 1/0.07, 이 예는 10",
      "z_ij: 사진 i와 글 j의 logit, 곧 softmax에 들어가는 점수. 학습 뒤 고양이 사진과 자기 글에서 9.26",
      "앞의 log: 사진 i가 글 N개 가운데 자기 글에 준 확률. 뒤의 log: 글 i가 사진 N개 가운데 자기 사진에 준 확률",
      "N: batch의 짝 수. 이 예는 3, 논문은 32,768",
    ],
    takeaway: "CLIP은 batch 안의 N × N개 cosine 가운데 실제 짝 N개가 엇갈린 짝보다 높아지도록 두 encoder를 함께 고친다. 맞는 짝을 가깝게 하는 것만으로는 가려낼 수 없고, 엇갈린 짝을 밀어내야 한다.",
    see: "왼쪽에 사진 조각 셋이, 위에 글 셋이 있고 그 사이가 3 × 3 표다. 초록 테두리가 실제로 붙어 있던 짝이다. \"내적 표\"는 아홉 개의 cosine이고 파랑이 진할수록 높다. \"사진마다 softmax\"는 행마다 10을 곱해 softmax한 확률이라 행마다 합이 1이고, 오른쪽에 맞는 짝의 −log가 붙는다. \"글마다 softmax\"는 같은 일을 열마다 한다. 아래에 두 평균과 loss가 나온다. 순간을 바꾸면 같은 사진과 글의 벡터만 바뀐다. \"모두 한 점\"에서는 맞는 짝의 cosine이 1인데도 loss가 ln 3이다. 벡터는 모두 손으로 정했다.",
    bridge: "학습이 끝나면 text encoder는 아무 글이나 받아 벡터를 낸다. \"샴고양이\"도 글이다. 이름의 벡터와 사진의 벡터를 견주면 무엇이 나오나?",
  },
  {
    id: "zeroshot", num: "03", kicker: "CLIP · zero-shot 분류",
    question: "학습이 끝난 CLIP으로 사진의 이름은 어떻게 고르나?",
    gist: [
      "이름마다 \"A photo of a {이름}.\" 같은 문장을 만들어 text encoder에 넣고, 사진은 image encoder에 넣는다. 사진의 embedding과 이름들의 embedding 사이 cosine similarity를 재고, temperature로 나눠 softmax하면 이름마다의 확률이 된다. 그 분류 문제의 라벨로 한 번도 학습하지 않았다는 뜻에서 zero-shot이라 한다. 이름을 끼워 넣는 문장을 prompt라 한다.",
      "닫힌 head에서 클래스 하나는 학습된 가중치 행이었다. 여기서는 그 행을 text encoder가 글에서 바로 계산해 준다. 단어를 넣으면 행을 만들어 주는 기계가 생긴 셈이다. 다만 이 확률은 \"사진이 고양이일 확률\"이 아니라 목록에 있는 이름들 사이의 나눔이다. 이름을 더하면 사진과 이름 한 쌍의 cosine은 그대로이고, 확률만 다시 나뉜다.",
    ],
    lead: [
      "분류 문제가 하나 주어졌다고 하자. 이름 목록이 있고, 사진마다 그 가운데 하나를 골라야 한다. CLIP 논문은 이것을 학습 없이 푼다.",
      "이 예의 prompt는 \"A photo of a {이름}.\"이고, 이름 넷의 embedding을 손으로 정했다. 고양이 [0.8, 0, 0.6], 컵 [0, 1, 0], 샴고양이 [0.6, 0, 0.8], 모자 [−0.6, 0, −0.8]이다. 이 챕터 끝까지 이름의 embedding은 이 넷이다. 배율은 앞 절처럼 10이다.",
    ],
    walk: [
      {
        q: "사진 전체와 이름 둘을 주면 무엇이 나오나?",
        a: [
          "그림에서 사진을 \"전체\"에, 이름 목록을 \"고양이 · 컵\"에 두라. 사진 전체의 embedding과 고양이의 cosine은 0.800, 컵과는 0.595다. 10을 곱해 softmax하면 고양이 88.6%, 컵 11.4%다.",
          "이 퍼센트는 목록에 있는 이름 둘 사이의 나눔이다. 둘을 더하면 100%다. 사진에 컵이 있다는 사실은 컵의 11.4%로만 남았고, 그 컵이 어디 있는지는 어디에도 없다. 벡터가 사진 전체에 하나뿐이기 때문이다.",
        ],
      },
      {
        q: "이름을 하나 더하면 무엇이 그대로이고 무엇이 달라지나?",
        a: [
          "목록을 \"+ 샴고양이\"로 바꿔 보라. 샴고양이와의 cosine은 0.789다. 고양이와 컵의 cosine은 그대로다. 사진도 이름도 그대로이니 당연하다. 달라진 것은 확률이다. 고양이 49.4%, 샴고양이 44.3%, 컵 6.3%가 됐다. 고양이는 88.6%에서 반 가까이로 줄었다. 가까운 이름이 하나 들어와 나눌 몫이 늘었기 때문이다.",
          "cosine은 사진과 이름 한 쌍의 숫자이고, 확률은 목록 전체에 달린 숫자다. 모자를 더해도 모자의 cosine은 음수라 확률은 0에 가깝고 나머지 셋은 거의 그대로다.",
          "사진을 \"고양이 box\"로 바꿔 보라. 앞 절의 고양이 조각이다. 이번에는 샴고양이 쪽 cosine이 조금 높고, 확률은 고양이 45.5%, 샴고양이 54.5%다. 이 예에서는 고양이 사진을 샴고양이 글 쪽에 조금 더 가깝게 정했다. 실제 모델에서 더 구체적인 이름이 늘 이긴다는 보장은 없다.",
        ],
      },
      {
        q: "이것은 01절의 가중치 행과 무엇이 같은가?",
        a: [
          "계산의 모양이 같다. 01절의 닫힌 head에서 클래스 하나는 가중치 한 행이었고, 그 행과 cell의 특징을 내적한 값이 점수였다. 여기서도 이름마다 벡터 하나가 있고, 사진의 벡터와 내적한 값이 그 이름의 점수다. CLIP 논문은 이 예측 layer를 입력과 가중치의 길이를 1로 맞추고 bias 없이 temperature로 나누는 선형 분류기라고 쓴다. 그리고 text encoder는 그 분류기의 가중치를 글에서 만들어 내는 망이라고 쓴다.",
          "다른 것은 행이 어디서 왔는지다. 01절의 행은 고양이 box로 학습한 숫자였다. 여기의 행은 \"A photo of a Siamese cat.\"을 text encoder에 넣어 얻은 숫자다. 샴고양이가 표시된 box도 사진도 없이 행이 생겼다. 이름 목록이 정해지면 행은 한 번만 계산해 두고 모든 사진에 다시 쓴다.",
        ],
      },
      {
        q: "왜 이름만 넣지 않고 prompt에 끼워 넣나?",
        a: [
          "학습 때 본 글은 대개 한 문장이었다. 이름 한 단어는 text encoder에게 낯선 입력이다. 논문은 사진 분류의 표준 데이터셋인 ImageNet에서, \"A photo of a {label}.\"을 쓰면 이름만 넣을 때보다 정확도가 1.3% 오른다고 보고했다. 문장 80개를 만들어 embedding을 평균하면 3.5%가 더 올랐다. 평균은 벡터 쪽에서 하므로, 한 번 계산해 두면 쓸 때의 비용은 문장 하나일 때와 같다.",
          "이름이 뜻을 하나로 정하지 못할 때도 있다. 논문은 ImageNet에 공사장의 크레인과 새인 두루미가 둘 다 crane이라는 이름으로 들어 있는 예를 든다. text encoder는 이름만으로는 어느 뜻인지 알 수 없다.",
        ],
      },
      {
        q: "결과는 어떻고, 무엇을 못 하나?",
        a: [
          "논문의 가장 좋은 모델은 ImageNet에서 zero-shot으로 76.2%를 맞혔다. ImageNet의 라벨이 붙은 학습 사진을 하나도 쓰지 않고, 그 사진들로 학습한 원래의 ResNet-50과 같은 정확도다.",
          "못 하는 것은 앞에서 본 그대로다. 사진 하나에 벡터 하나라서 고양이와 컵이 함께 있으면 답은 둘로 나뉠 뿐이고 위치는 나오지 않는다. 사진을 \"컵 box\"로 바꾸면 컵이 거의 100%다. box로 잘라 넣으면 이름이 또렷해진다. 그러면 후보 box마다 잘라서 image encoder에 넣으면 될까?",
        ],
      },
    ],
    formula: "p(c \\mid \\text{image}) = \\frac{\\exp(s \\cdot \\mathbf{u} \\cdot \\mathbf{t}_c)}{\\sum_{c' \\in \\text{list}} \\exp(s \\cdot \\mathbf{u} \\cdot \\mathbf{t}_{c'})}, \\qquad \\mathbf{t}_c = \\text{TextEncoder}(\\text{\"A photo of a } c\\text{.\"})",
    symbols: [
      "u: 사진의 embedding",
      "t_c: 이름 c를 prompt에 끼워 text encoder에 넣은 embedding. 고양이 [0.8, 0, 0.6]",
      "u · t_c: 사진과 이름 한 쌍의 cosine. 사진 전체와 고양이에서 0.800. 목록이 바뀌어도 그대로다",
      "p(c | image): 목록 안에서 이름 c의 확률. 목록의 합이 1이다. 고양이 · 컵에서 고양이 0.886",
    ],
    takeaway: "학습이 끝난 CLIP에서 이름은 text encoder가 계산한 가중치 행이다. 이름을 더해도 학습은 없고, cosine은 그대로이며 목록 안의 확률만 다시 나뉜다. 다만 사진 하나에 답이 하나다.",
    see: "왼쪽 사진에서 고른 부분만 밝게 남고 나머지는 흐려진다. 오른쪽에 목록의 이름마다 cosine, 10을 곱한 logit, 확률 막대가 나온다. 막대의 합은 100%다. 목록을 바꾸면 이미 있던 이름의 cosine은 그대로이고 막대만 다시 나뉜다. 사진을 \"고양이 box\"나 \"컵 box\"로 바꾸면 사진 embedding이 바뀌어 cosine이 함께 바뀐다. 사진과 이름의 embedding은 손으로 정했다.",
    bridge: "후보 box마다 image encoder를 다시 돌리면, 후보가 수천 개인 검출기에서는 사진 한 장에 encoder를 수천 번 돌려야 한다. 검출기가 cell마다 이름의 embedding과 견줄 벡터를 한 번에 내게 할 수는 없을까?",
  },
  {
    id: "region", num: "04", kicker: "cell마다 견주기",
    question: "cell마다 이름과 견주려면 head에서 무엇을 바꾸나?",
    gist: [
      "head의 마지막 1×1 합성곱이 클래스 수만큼의 점수 대신, text embedding과 같은 길이의 벡터를 cell마다 내게 한다. 이 벡터를 object embedding이라 한다. 점수는 object embedding과 이름의 text embedding의 내적이다. 학습은 정답 box가 있는 cell의 object embedding이 그 이름의 text embedding과 가까워지도록 검출기를 고친다. 이것을 region-text alignment라 한다.",
      "닫힌 head가 자판기 버튼이었다면, 이 head는 주문서를 읽는 점원이다. 손님이 이름을 적어 내면 text encoder가 그것을 벡터로 바꾸고, 점원은 매대의 칸마다 그 벡터와 얼마나 맞는지 잰다. 메뉴를 바꿔도 점원을 다시 뽑을 필요가 없다. 샴고양이를 안다는 것의 절반은 검출기가 아니라 text encoder에서 온다. 샴고양이를 고양이 가까이에 놓은 것은 text encoder다.",
    ],
    lead: [
      "01절의 cell A로 돌아간다. 1×1 합성곱이 cell A에서 받는 특징은 [2, 0, 1, 0]이었다. 닫힌 head는 이 특징을 클래스 수만큼의 행과 곱했다. 이제 행을 학습으로 만들지 않고 text encoder에서 받아 오려 한다. 그런데 text embedding은 길이가 3이고, cell의 특징은 넷이다. 길이부터 맞춰야 한다.",
    ],
    walk: [
      {
        q: "마지막 합성곱은 무엇을 내게 바꾸나?",
        a: [
          "클래스 수만큼의 점수 대신, text embedding과 같은 길이 D의 벡터를 내게 한다. 이 예에서 D는 3이다. 마지막 합성곱은 숫자 넷을 받아 셋을 내는 가중치가 된다. cell A의 [2, 0, 1, 0]이 [2.5, 0, 2]가 된다. 이것이 cell A의 object embedding이다. cell마다 하나씩, 사진 한 장의 열여섯 개가 한 번의 계산으로 나온다. YOLOE 논문은 이 부분을 object embedding head라 부른다.",
          "점수는 object embedding과 text embedding의 내적이다. cell A와 고양이는 2.5 × 0.8 + 2 × 0.6 = 3.2이고 컵은 0이다. cell N개의 벡터와 이름 C개의 벡터를 한 번에 곱하면 N × C개의 점수가 나온다. YOLO-World의 head도 같은 자리에서 내적을 한다. 다만 두 벡터의 길이를 1로 맞춘 뒤 내적하고, 학습되는 배율 α와 이동 β를 붙인다.",
        ],
      },
      {
        q: "이름을 하나 더하면 무엇이 그대로이고 무엇이 달라지나?",
        a: [
          "그림의 head를 \"text embedding\"에 두고 샴고양이를 골라 보라. 샴고양이 embedding이 하나 생겼을 뿐이다. 합성곱의 가중치도, cell마다의 object embedding도 그대로다. cell A의 샴고양이 점수는 3.1이다. 학습은 한 번도 다시 하지 않았다. 01절에서 사진이 비던 이름이다.",
          "3.1은 고양이 점수 3.2와 거의 같다. 두 이름의 embedding이 가깝게 놓였기 때문이다. 이 사진에서는 두 이름이 다 맞으니 문제가 없다. 그런데 사진의 샴고양이를 무늬가 다른 고양이로 바꿨을 때 cell A의 object embedding이 거의 그대로라면, 샴고양이 점수도 그 근처로 남는다. 점수를 내는 계산은 되지만, 그 점수가 샴고양이와 다른 고양이를 가를지는 object embedding과 text embedding이 학습에서 얼마나 잘 맞춰졌는지에 달렸다. 모자를 골라 보라. embedding이 고양이와 반대쪽이라 cell A에서 음수이고, 사진 어디에서도 높지 않다.",
          "03절의 CLIP과 견줘 보라. 그때는 사진 한 장에 벡터 하나였고, 여기는 cell마다 하나다. 고양이 점수는 가슴이 든 A에서 가장 높고 얼굴과 엉덩이가 든 B와 C가 그다음이며, 컵 점수는 컵이 든 E에서 높다. 이름과 위치가 함께 나온다.",
        ],
      },
      {
        q: "object embedding과 text embedding은 어떻게 맞춰지나?",
        a: [
          "object embedding을 내는 쪽은 검출기이고, text embedding을 내는 쪽은 CLIP 같은 text encoder다. 둘이 같은 공간에 있도록 학습되는 것은 검출기 쪽이다. 자료는 box와 클래스가 붙은 검출 자료와, 문장 속 낱말에 box가 붙은 grounding 자료다. 사진마다 그 사진에 나온 이름들이 그 사진의 이름 목록이 된다.",
          "정답을 어느 cell에 줄지, 곧 label assignment는 YOLO 챕터에서 본 방식대로 정한다. 고양이 box에 배정된 cell의 object embedding과 고양이 text embedding의 점수는 목표 쪽으로 올라가고, 배정되지 않은 cell과 이름의 점수는 내려가도록 고쳐진다. YOLOE는 이름마다 binary cross-entropy로 loss를 잰다. 그 loss가 head와 backbone을 고친다. YOLOE는 text embedding을 학습 전에 한 번 계산해 저장해 두고, 학습하는 동안 text encoder를 돌리지 않는다. 맞추는 쪽은 object embedding을 만드는 모델이다.",
          "그래서 검출 자료에 샴고양이 box가 하나도 없어도 샴고양이 점수가 나온다. cell A의 object embedding은 고양이 text embedding 쪽으로 맞춰졌고, 샴고양이 embedding은 text encoder가 고양이 가까이에 놓았다. 같은 이유로, 검출기가 고양이끼리를 가르도록 학습되지 않았다면 이름이 달라도 점수는 갈리지 않는다.",
        ],
      },
    ],
    formula: "O = R(I \\circledast K) \\in \\mathbb{R}^{N \\times D}, \\qquad \\text{Label} = O \\cdot P^{\\top} : \\mathbb{R}^{N \\times D} \\times \\mathbb{R}^{D \\times C} \\rightarrow \\mathbb{R}^{N \\times C}\n\\text{YOLO-World: } s_{k,j} = \\alpha \\cdot \\mathrm{L2}(e_k) \\cdot \\mathrm{L2}(w_j)^{\\top} + \\beta",
    symbols: [
      "I: 마지막 1×1 합성곱이 받는 특징. cell A에서 [2, 0, 1, 0]",
      "K: 마지막 1×1 합성곱의 가중치. 이 예에서 넷을 받아 셋을 낸다",
      "O: cell마다의 object embedding. cell A에서 [2.5, 0, 2]. N은 cell의 수",
      "P: 이름 C개의 text embedding. 고양이 [0.8, 0, 0.6]",
      "Label: cell과 이름마다의 점수. cell A와 고양이에서 3.2",
      "e_k, w_j: YOLO-World의 기호로 object embedding과 text embedding. α와 β는 학습되는 배율과 이동",
    ],
    takeaway: "마지막 합성곱이 클래스 점수 대신 object embedding을 내게 하면, cell마다 text embedding과의 내적으로 점수가 나온다. 이름을 더해도 모델은 그대로이고, 이름을 아는 몫의 절반은 text encoder에서 온다.",
    see: "사진의 cell마다 고른 이름의 점수가 색으로 칠해지고 cell 안에 숫자가 적힌다. 오른쪽에는 cell A의 계산이 있다. \"닫힌 head\"는 01절의 head로, 가중치가 고양이 행과 컵 행 두 행뿐이고 샴고양이나 모자를 고르면 사진이 빈다. \"text embedding\"에서는 cell A의 object embedding과 고른 이름의 embedding, 그리고 둘의 내적이 적힌다. 샴고양이를 고르면 cell A의 점수가 고양이와 거의 같은 3.1이다. 모자는 사진 어디에서도 높지 않다. 고양이 점수는 가슴이 든 A에서 가장 높고 꼬리와 발이 든 아래 행 두 cell에서도 조금 오른다. 특징, 가중치, embedding은 모두 설명을 위해 손으로 정했다.",
    bridge: "이 head에서 이름의 embedding은 CLIP의 text encoder가 준 그대로다. CLIP은 사진 전체와 글을 맞췄을 뿐, 검출기의 cell과 맞추도록 학습된 적이 없다. 그 어긋남을 줄이면 정확도가 오를 것이다. 그런데 쓸 때의 계산을 늘리지 않고 그렇게 할 수 있나?",
  },
  {
    id: "fold", num: "05", kicker: "YOLOE · 접어 넣기",
    question: "text embedding을 다듬는 장치는 쓸 때 사라지나?",
    gist: [
      "YOLOE는 학습할 때 text embedding을 작은 망 f_θ로 한 번 다듬어 object embedding과 더 잘 맞게 한다. 쓸 때는 찾을 이름이 먼저 정해지므로, f_θ를 그 이름들에 한 번 돌려 결과만 남긴다. 그러면 사진마다 남는 계산은 이어진 두 곱셈뿐이고, 둘을 미리 곱해 1×1 합성곱 하나로 접을 수 있다. 이 장치를 RepRTA(Re-parameterizable Region-Text Alignment)라 한다.",
      "메뉴가 정해지면 소스를 한 번 배합해 병에 담아 두는 주방과 같다. 배합법(f_θ)이 아무리 복잡해도 메뉴(이름 목록)가 같으면 결과는 같으니, 접시마다 새로 배합할 이유가 없다. 병이 접힌 가중치 K′이다. 흔히 비선형인 f_θ가 접힌다고 오해하는데, 접히는 것은 그 뒤의 두 선형 곱셈이다.",
    ],
    lead: [
      "2025년 칭화대의 Ao Wang 등과 Guiguang Ding이 YOLOE를 냈다. ICCV 2025 논문이고, YOLOv10을 낸 연구실이다. YOLOE의 head는 04절의 head다. 마지막 합성곱이 object embedding을 내고, 그것을 text embedding과 내적한다.",
      "왜 다듬어야 하나부터 보자. CLIP의 text embedding은 사진 전체와 글을 맞추며 만들어졌고, 검출기의 cell과는 맞춰진 적이 없다. 앞선 YOLO-World는 이 어긋남을 줄이려고 text embedding을 neck에서 사진의 특징과 섞었다. neck은 backbone과 head 사이에서 여러 크기의 특징을 섞는 부분이다. 섞는 방식은 07절에서 비교한다. YOLOE 논문의 표 5가 그 값을 쟀다. 클래스가 1203개인 검출 데이터셋 LVIS에서, 섞는 단계를 빼자 31.9 AP가 30.0 AP로 떨어지고 T4 GPU에서 1.28배 빨라졌다. text encoder를 MobileCLIP으로 바꾸자 31.5 AP로 돌아왔다. 남은 것은 섞지 않고 맞춤을 좋게 하는 길이다.",
    ],
    walk: [
      {
        q: "f_θ는 어디에 붙고 무엇을 받나?",
        a: [
          "text embedding에만 붙는다. 논문에서 f_θ는 SwiGLU FFN 블록 하나다. Transformer 블록 안의 MLP와 비슷한 작은 비선형 망이다. 받는 것은 이름 C개의 text embedding P이고 내는 것은 같은 모양의 다듬어진 embedding P̃다. 사진의 특징은 f_θ를 지나지 않는다.",
          "학습할 때 점수는 이렇게 나온다. cell의 특징 I에 마지막 합성곱 K를 곱해 object embedding O를 만들고, O와 P̃의 내적을 낸다. 고양이의 P̃를 [0.9, −0.1, 0.4]라 하자. f_θ가 실제로 어떤 값을 내는지는 학습이 정한다. 이 값은 접는 계산을 보려고 손으로 정했다.",
          "cell A의 O는 [2.5, 0, 2]이니 고양이 점수는 2.5 × 0.9 + 2 × 0.4 = 3.05다. 그림의 \"학습 때\"가 이 두 번의 곱셈이다.",
        ],
      },
      {
        q: "쓸 때는 무엇이 고정되나?",
        a: [
          "쓸 사람이 찾을 이름을 정하면 P가 정해진다. P가 정해지면 P̃도 정해진다. f_θ는 비선형 계산이지만 그 입력이 사진마다 바뀌지 않는다. 그래서 이름 목록을 정할 때 한 번 돌리면 끝이다. 사진이 천 장 들어와도 f_θ는 다시 돌지 않는다.",
          "남는 것은 사진마다 하는 두 곱셈이다. cell의 특징에 K를 곱하고, 그 결과에 P̃를 곱한다. 두 곱셈 사이에는 아무 비선형도 없다.",
        ],
      },
      {
        q: "이어진 두 곱셈을 미리 곱해 두면?",
        a: [
          "곱셈 둘을 차례로 하는 것과, 두 가중치를 먼저 곱해 가중치 하나로 만든 뒤 한 번 곱하는 것은 결과가 같다. 행렬 곱은 묶는 순서를 바꿔도 같기 때문이다. K′ = P̃ × K를 미리 계산한다. 고양이 행은 [1.1, −0.1, 0.85, −0.05]다. 그림의 \"미리 곱하기\"가 이 곱셈을 풀어 적는다.",
          "\"쓸 때\"에서는 cell A의 특징 [2, 0, 1, 0]에 이 행을 바로 곱한다. 1.1 × 2 + 0.85 × 1 = 3.05다. 두 번 곱해 얻은 값과 같다.",
          "K′은 이름 수만큼 행이 있고 행마다 숫자 넷이다. 01절의 닫힌 head와 모양이 똑같은 1×1 합성곱이다. 논문은 이렇게 해서 클래스가 정해진 YOLO와 똑같은 구조가 되고, 쓸 때 추가 비용이 없다고 쓴다.",
          "재매개변수화 챕터에서 본 생각과 같다. 거기서는 학습 때 나란히 놓은 갈래들을, 쓸 때 더해서 합성곱 하나로 만들었다. 여기서는 차례로 이어진 두 곱셈을 곱해서 하나로 만든다. 둘 다 그 사이에 비선형이 없어서 된다. LoRA 챕터에서 작은 행렬 둘의 곱 B·A를 원래 가중치 W에 더해 행렬 하나로 만든 것도 같은 종류다.",
        ],
      },
      {
        q: "이름 목록을 바꾸면 무엇을 다시 하나?",
        a: [
          "그림에서 이름 목록에 샴고양이와 모자를 더해 보라. f_θ를 새 이름에 한 번 돌리고 K′에 행 둘을 더한다. backbone도 neck도 K도 그대로다. 섞는 검출기라면 neck부터 다시 계산했을 자리다.",
          "사진마다의 계산은 이름 수에 따라서만 는다. 이 예에서 cell 하나당 곱해서 더하는 횟수는, 이름이 둘일 때 접지 않으면 18번이고 접으면 8번이다. 접은 head는 같은 수의 이름을 가진 닫힌 head와 계산이 같다.",
        ],
      },
      {
        q: "논문은 무엇을 보고했나?",
        a: [
          "표 5에서 L 모델에 RepRTA를 더하자 LVIS의 AP가 31.5에서 33.5가 됐고, T4의 속도는 그대로였다. 33.5는 섞는 단계가 있던 31.9보다도 높다. 본문은 2.3% 향상이라고 쓰지만 표의 두 값의 차이는 2.0이다.",
          "처음 보는 이름으로 잰 비교에서, 작은 모델 YOLOE-v8-S는 27.9 AP로 YOLO-Worldv2-S의 24.4보다 높고, T4에서 초당 305.8장 대 216.4장으로 빠르다. 학습 시간도 12.0시간 대 41.7시간이다.",
          "접기는 찾을 이름이 사진보다 먼저 정해져 있을 때 성립한다. 이름이 사진마다 바뀐다면 그때마다 f_θ와 곱셈을 다시 해야 한다. 그리고 표 5의 2.0 AP는 L 모델 하나, LVIS 하나에서 잰 값이다.",
        ],
      },
    ],
    formula: "\\text{train: } \\text{Label} = R(I \\circledast K) \\cdot f_{\\theta}(P)^{\\top}\n\\text{deploy: } K' = f_{\\theta}(P) \\cdot K \\in \\mathbb{R}^{C \\times D'}, \\qquad \\text{Label} = I \\circledast K'",
    symbols: [
      "f_θ(P): 다듬어진 text embedding P̃. 고양이 [0.9, −0.1, 0.4]. 이름 목록이 정해지면 고정된다",
      "K: object embedding head의 마지막 1×1 합성곱",
      "K′: 미리 곱한 가중치. 이름마다 한 행, 행마다 숫자 D′개. 고양이 행 [1.1, −0.1, 0.85, −0.05]",
      "I ⊛ K′: cell의 특징에 K′을 바로 곱한 점수. cell A의 고양이에서 3.05",
    ],
    takeaway: "f_θ는 text embedding에만 붙으므로 이름이 정해지면 한 번 계산하고 끝난다. 남은 두 곱셈은 미리 곱해 1×1 합성곱 하나로 접히고, 그 결과는 클래스가 정해진 YOLO의 classification head와 같다.",
    see: "\"학습 때\"는 cell A의 특징 넷이 K를 지나 object embedding 셋이 되고, 그것이 이름마다 P̃와 내적되어 점수가 되는 두 걸음의 곱셈이다. \"미리 곱하기\"는 P̃와 K를 곱해 K′을 만든다. 고양이 행의 계산이 풀어 적힌다. \"쓸 때\"는 같은 특징이 K′ 하나만 지나 점수가 된다. 아래에 두 길의 점수와 둘의 차이 0이 나온다. 이름 목록에 샴고양이와 모자를 더하면 P̃와 K′에 행이 둘씩 늘고, cell 하나당 곱해서 더하는 횟수가 함께 바뀐다. 모든 값은 손으로 정했다.",
    bridge: "글로 이름을 대는 것은 prompt의 한 가지다. 이름을 모를 때도 있다. 사진에서 \"이것과 같은 것\"을 가리키거나, 아예 아무것도 주지 않고 보이는 것을 다 찾으라고 할 수도 있다. 그때 text embedding의 자리에는 무엇이 들어가나?",
  },
  {
    id: "prompts", num: "06", kicker: "YOLOE · visual prompt와 prompt-free",
    question: "이름 대신 그림으로 가리키거나, 아무것도 주지 않으면?",
    gist: [
      "YOLOE는 세 가지 prompt를 한 모델로 받는다. 글로 대는 이름(text prompt), 사진 위에 그린 box(visual prompt), 그리고 아무것도 주지 않는 prompt-free다. 점수를 내는 마지막 계산은 셋 모두 같다. cell의 object embedding과 어떤 벡터의 내적이다. 다른 것은 그 벡터를 어디서 가져오는지다.",
      "visual prompt는 box 안 위치들의 특징을 가중치를 매겨 평균한 벡터를 text embedding 자리에 넣는다. 말로 설명하기 어려운 물건을 손가락으로 가리키는 것과 같다. prompt-free는 큰 이름 목록을 안에 넣어 두고, 물체가 있을 법한 위치만 골라 그 목록과 견준다. 손님이 없는 테이블에는 메뉴판을 펼치지 않는 셈이다.",
    ],
    lead: [
      "글 prompt는 04절과 05절에서 봤다. 이름의 text embedding을 object embedding과 내적했다. 이 절은 나머지 둘이다.",
    ],
    walk: [
      {
        q: "그림으로 가리키면 이름의 embedding은 어디서 오나?",
        a: [
          "사용자가 사진 위에 box를 그린다. 논문의 SAVPE(Semantic-Activated Visual Prompt Encoder)는 이것을 box 안이 1, 밖이 0인 mask로 받는다. 갈래가 둘이다. 의미 갈래는 prompt와 상관없이 위치마다 길이 D의 의미 특징을 낸다. 활성 갈래는 mask와 사진의 특징을 함께 보고, box 안의 위치마다 가중치를 낸다. 가중치는 box 안에서 합이 1이 되게 맞춘다.",
          "prompt embedding은 box 안 위치들의 의미 특징을 그 가중치로 더한 것이다. 이 예는 의미 특징을 cell의 object embedding으로 대신했다.",
          "그림의 \"visual prompt\"를 보라. 사용자가 고양이를 둘러 그린 box에 한가운데가 드는 cell은 A, B, C, D 넷이다. 가중치는 가슴이 든 A가 0.472로 가장 크고, 거의 벽뿐인 D가 0.095로 가장 작다. 활성 갈래의 출력을 손으로 정하고 계산한 값이다. 네 cell의 벡터를 이 가중치로 더하고 길이를 1로 맞춘 벡터가 고양이라는 이름의 embedding 자리에 들어간다. cell A에서 점수는 3.19다.",
          "가중치 없이 네 cell을 똑같은 몫으로 더하는 방법이 비교 대상인 mask pooling이다. 논문의 표 6에서 SAVPE가 1.5 AP 높다. 이 예로는 그 차이를 보일 수 없다. 네 cell의 의미 특징을 모두 고양이 쪽으로 손으로 정해서, 두 방법의 벡터가 거의 같은 방향이기 때문이다. 실제 box 안은 그렇지 않다. 이 box에서 고양이가 덮은 넓이는 57%이고 나머지는 벽과 바닥이다. 가중치를 매기면 그런 위치를 덜 넣을 수 있고, mask pooling은 모든 위치를 같은 몫으로 넣는다.",
        ],
      },
      {
        q: "아무것도 주지 않으면 무엇과 견주나?",
        a: [
          "YOLOE는 이름 4585개가 든 목록을 안에 넣어 둔다. prompt 없이 쓰면 위치마다 이 목록에서 가장 맞는 이름을 찾는다. 앞의 계산으로 하면 위치마다 이름 4585개와 내적을 한다. 논문이 기준으로 든 예측 위치, 곧 anchor point의 수는 8400개다. 사진 한 장에 38,514,000번의 내적이다.",
          "그런데 위치 대부분에는 물체가 없다. 4×4 예에서도 열여섯 cell 가운데 한가운데가 물체 안에 드는 cell은 다섯이다. 물체 없는 cell에 이름 4585개를 대 보는 것은 버리는 계산이다.",
        ],
      },
      {
        q: "어느 cell을 건너뛰나?",
        a: [
          "LRPC(Lazy Region-Prompt Contrast)가 하는 일이다. 모든 물체를 한 이름으로 묶어 찾도록 따로 학습한 벡터 P_s를 하나 둔다. cell마다 object embedding과 P_s의 내적을 내고, 그 값이 문턱 δ를 넘는 cell만 남긴다. 남은 cell만 큰 이름 목록과 견준다. 논문의 기본값은 δ = 0.001이다.",
          "이 벡터가 묻는 것은 YOLO 챕터에서 cell마다 적던 objectness(물체 점수)와 같다. 이름을 가리지 않고 \"여기에 무언가 있는가\"다. 다른 점은 계산이다. 여기서는 따로 학습한 벡터 하나와의 내적이다.",
          "그림의 \"prompt-free\"에서 δ를 바꿔 보라. cell마다의 값은 그림을 따라 손으로 정했다. 기본값이면 열여섯 cell 가운데 여덟이 남고 비교가 절반으로 준다. 문턱을 열 배 키우면 꼬리와 발이 든 cell도 빠져 다섯 cell이 남는다. 열 배 낮추면 열다섯 cell이 남아 거의 줄지 않는다.",
        ],
      },
      {
        q: "논문이 보고한 값은 무엇이고, 말하지 않는 것은 무엇인가?",
        a: [
          "표 7에서 LVIS의 prompt-free 검출을 T4에서 쟀다. YOLOE-v8-S는 LRPC 없이 모든 위치를 목록과 견주면 21.0 AP에 초당 56.5장이다. 기본값의 δ로 건너뛰면 AP는 21.0 그대로이고 초당 95.8장이다. 논문은 1.7배라고 썼다. δ를 더 키우면 더 빨라지지만 AP가 20.8로 조금 떨어진다.",
          "목록에 없는 이름은 나오지 않는다. 안에 넣어 둔 목록이 이 방식이 볼 수 있는 전부다. 그리고 δ를 키울수록 빨라지지만 어디부터 물체를 놓치는지는 사진과 모델에 따라 다르다.",
        ],
      },
    ],
    formula: "\\mathcal{O}' = \\{\\, o \\in \\mathcal{O} \\mid o \\cdot P_s^{\\top} > \\delta \\,\\}, \\qquad \\text{dot products per image} = |\\mathcal{O}'| \\times 4585",
    symbols: [
      "𝒪: 모든 위치의 object embedding. 이 예에서 16개, 논문의 기준에서 8400개",
      "P_s: 모든 물체를 한 이름으로 묶어 찾도록 학습한 벡터 하나",
      "δ: 남길 문턱. 논문의 기본값 0.001",
      "𝒪′: 남은 위치. 이 예에서 기본값의 δ로 8개",
      "4585: 안에 넣어 둔 이름 목록의 크기",
    ],
    takeaway: "visual prompt는 box 안 위치들의 특징을 가중치를 매겨 더해 text embedding을 대신하고, prompt-free 검출은 물체가 있을 법한 위치만 큰 이름 목록과 견준다. 마지막 계산은 셋 모두 object embedding과의 내적이다.",
    see: "\"visual prompt\"에서는 고양이를 두른 점선 box와 네 cell의 가중치가 나오고, 그 가중치로 만든 prompt embedding과 모든 cell의 내적이 색으로 칠해진다. 고양이 cell들이 높고 컵과 배경은 낮다. \"prompt-free\"에서는 cell마다 무언가 있는지의 값이 적히고, δ를 넘는 cell에만 테두리가 둘린다. 아래에 남은 cell 수와, 그 cell들을 큰 이름 목록과 견주는 횟수가 모든 cell을 견줄 때와 나란히 나온다. δ를 낮은 값부터 바꾸면 남는 cell이 15, 8, 5개로 준다. 가중치와 값은 손으로 정했다.",
    bridge: "YOLOE는 쓸 때 이름을 사진과 섞지 않는 길을 택했다. 그 전의 검출기들은 반대로 이름을 사진의 특징과 일찍 섞었다. 섞으면 무엇을 얻고 무엇을 치르나?",
  },
  {
    id: "fusion", num: "07", kicker: "비교 · YOLO-World와 Grounding DINO",
    question: "이름을 사진의 특징과 미리 섞으면 무엇을 얻고 무엇을 잃나?",
    gist: [
      "YOLO-World는 neck에서 위치마다 특징과 text embedding의 내적으로 gate, 곧 0과 1 사이의 곱하는 값을 만들어 찾는 이름과 닮은 위치의 특징을 키운다. Grounding DINO는 사진 토큰과 글 토큰이 서로를 읽게 하고, 이름과 잘 맞는 위치를 골라 DETR식 query의 출발점으로 쓴다. 둘 다 이름 목록이 사진 쪽 계산을 바꾼다. 이렇게 섞는 것을 vision-language fusion이라 한다.",
      "찾을 물건의 이름을 듣고 방에 들어가는 것과, 방을 다 둘러본 뒤 이름을 듣는 것의 차이다. 먼저 들으면 눈이 그쪽으로 가서 더 잘 찾지만, 찾는 물건이 바뀔 때마다 방을 다시 둘러봐야 한다. YOLOE는 둘러보기를 한 번만 하고 이름은 마지막에 대 본다.",
    ],
    lead: [
      "04절의 head에서 사진 쪽 계산은 이름을 모른다. cell A의 object embedding은 찾는 이름이 고양이든 컵이든 같다. 이름 목록은 마지막 내적에서만 쓰인다. YOLOE보다 앞선 open-vocabulary 검출기들은 이름을 더 앞에서 사진의 특징과 섞었다. 대표적인 둘을 같은 cell들에서 하나씩 짧게 보고, YOLOE와 나란히 놓는다. 이 절의 계산은 논문의 연산 하나를 이 예의 cell 벡터에 그대로 적용해 본 것이다.",
    ],
    walk: [
      {
        q: "YOLO-World는 이름을 어디에 넣나?",
        a: [
          "2024년 Tianheng Cheng 등이 낸 YOLO-World는 YOLOv8에 CLIP의 text encoder를 붙였다. 이름은 head 앞의 neck에서 이미 사진의 특징을 건드린다. 그 안의 블록은 위치마다 특징을 모든 text embedding과 내적하고, 그 가운데 가장 큰 값에 sigmoid를 씌워 특징에 곱한다. 논문의 이름으로 max-sigmoid attention이다.",
          "cell A에 해 보자. 이름 목록이 고양이와 컵이면 내적은 3.2와 0이고 큰 쪽은 3.2다. sigmoid를 씌우면 0.961이다. cell A의 특징은 거의 그대로 다음 layer로 간다. 벽뿐인 cell은 0.555배로 줄어든다. 찾는 이름과 닮은 위치는 살리고 아닌 위치는 줄이는 gate다. 목록을 \"컵만\"으로 바꾸면 cell A의 gate는 0.5로 내려간다. 같은 사진, 같은 cell A인데 이름 목록이 사진 쪽 계산을 바꿨다.",
          "그래서 이름 목록이 바뀌면 neck부터 다시 계산해야 한다. YOLO-World는 찾을 이름을 쓰기 전에 정해 두게 하고(prompt-then-detect), 목록이 정해지면 text embedding을 neck의 가중치 안으로 재매개변수화해 text encoder를 떼어 낸다.",
        ],
      },
      {
        q: "Grounding DINO는 이름을 어디에 넣나?",
        a: [
          "2023년 Shilong Liu 등이 낸 Grounding DINO는 DETR 계열의 검출기 DINO 위에 지었다. 섞는 곳이 세 군데다. 사진 토큰과 글 토큰이 cross-attention으로 서로를 읽고, 그다음 글로 query의 출발점을 고르고, 디코더에서 query가 사진과 글을 함께 읽는다.",
          "둘째 단계를 cell들에 해 보자. 논문은 사진 토큰마다 모든 글 토큰과 내적해 가장 큰 값을 남기고, 그 값이 높은 사진 토큰 900개를 디코더 query로 고른다. 이 예는 cell 16개를 사진 토큰으로, text embedding을 글 토큰으로 두고 3개를 고른다. 목록이 고양이와 컵이면 A, B, 그리고 컵이 든 E가 뽑힌다. 목록을 \"컵만\"으로 바꾸면 E, 컵 아래 cell, 엉덩이가 든 C가 뽑힌다.",
          "DETR 챕터의 object query는 학습이 끝나면 어느 사진에서나 같은 벡터로 출발했다. 여기서는 query가 출발하는 위치가 사진과 이름 목록에 따라 바뀐다. 같은 고양이의 A와 B가 둘 다 뽑혀도, 하나만 남기는 일은 DETR 챕터에서 본 Hungarian matching으로 학습한 디코더가 한다. 학습 때 정답 하나에 query 하나만 짝지어 배웠기 때문이다.",
        ],
      },
      {
        q: "섞으면 무엇을 얻고 무엇을 치르나?",
        a: [
          "얻는 것은 맞춤이다. YOLOE 논문의 표 5에서 YOLO-World 방식의 섞는 단계를 빼자 LVIS AP가 31.9에서 30.0으로 떨어졌다. Grounding DINO의 큰 모델은 COCO 사진을 학습에 하나도 쓰지 않고 COCO에서 52.5 AP를 냈다.",
          "치르는 것은 계산이다. 같은 표에서 섞는 단계를 빼자 T4에서 초당 80.0장이 102.5장이 됐다. Grounding DINO의 작은 모델은 계산량이 464 GFLOPs로, YOLO 챕터의 YOLOv10-S보다 21배쯤 크다. 그리고 둘 다 이름 목록이 바뀔 때마다 이름이 들어온 곳부터 다시 계산해야 한다.",
          "셋을 나란히 놓으면 이렇다. 마지막 계산은 셋 모두 위치나 query의 벡터를 이름의 벡터와 내적하는 것이다. 다른 것은 그 앞에서 이름이 어디까지 들어오는지다. YOLOE는 마지막 내적에서만, YOLO-World는 neck부터, Grounding DINO는 특징 단계부터 query 고르기와 디코더까지다. YOLOE는 05절에서 본 대로 학습 때만 text embedding을 다듬고 그것을 합성곱 하나로 접어서, 섞지 않고도 같은 표에서 섞은 쪽의 31.9보다 높은 33.5 AP를 냈다.",
        ],
      },
    ],
    formula: "\\text{YOLO-World: } X'_l = X_l \\cdot \\delta\\big(\\max_j (X_l W_j^{\\top})\\big)^{\\top}\n\\text{Grounding DINO: } \\mathbf{I}_{N_q} = \\mathrm{Top}_{N_q}\\big(\\mathrm{Max}^{(-1)}(X_I X_T^{\\top})\\big)",
    symbols: [
      "X_l: neck의 한 layer에서 위치마다의 특징. 이 예에서는 cell의 object embedding으로 대신했다",
      "W_j: j번째 이름의 text embedding",
      "δ: sigmoid. cell A에서 δ(3.2) = 0.961",
      "X_I, X_T: 사진 토큰과 글 토큰. Max는 글 토큰 쪽으로 가장 큰 값을 남긴다",
      "N_q: 고르는 query 수. 논문은 900, 이 예는 3",
    ],
    takeaway: "YOLO-World는 이름으로 neck의 특징에 gate를 달고, Grounding DINO는 이름과 사진을 섞은 뒤 이름으로 query의 출발점을 고른다. 섞으면 맞춤이 좋아지지만 목록이 바뀔 때마다 사진 쪽 계산을 다시 해야 한다. YOLOE는 쓸 때 섞지 않고 학습 때만 맞춤을 다듬는 쪽을 골랐다.",
    see: "\"YOLO-World gate\"에서는 cell마다 sigmoid를 씌운 gate의 값이 적히고 파랑으로 칠해진다. 오른쪽에 cell A의 내적, 그 가운데 큰 값, gate의 값이 나온다. 목록을 \"컵만\"으로 바꾸면 고양이 cell들의 gate가 내려가고, 컵이 든 E와 컵 아래 cell은 높게 남는다. \"Grounding DINO query\"에서는 cell마다 이름과의 내적 가운데 가장 큰 값이 적히고, 위의 셋에 주황 테두리와 순위가 붙는다. 목록을 바꾸면 고르는 cell이 A, B, E에서 E, 컵 아래 cell, C로 바뀐다. 계산은 논문의 연산을 이 예의 cell 벡터에 적용한 것이고, 벡터는 손으로 정했다.",
    bridge: "여기까지의 모델은 글로 받은 이름을 사진의 위치와 견주어 \"어디에 있나\"에 답하고 끝났다. 사진과 글을 함께 읽는 모델이 그다음을 하려면, 곧 찾은 컵을 로봇 팔로 집어 옮기려면 무엇을 출력해야 하나? 그 답대로 팔이 움직이면 사진이 바뀌고, 바뀐 사진이 다음 입력이 된다.",
  },
];

const sections: StudySection[] = oldSections.map((s) => ({ ...s, ...(ovEssay[s.id] ?? {}), bridge: ovBridge[s.id] ?? s.bridge }));

export const ovCopy = {
  title: "이름을 미리 정하지 않고 찾기: 열린 어휘 검출",
  sub: ovVoiceIntro.sub,
  prologue,
  sections,
  related: {
    title: "이 챕터와 내 연구",
    text: "YOLOE의 점수는 cell의 벡터와 text embedding의 내적이고, 이름이 정해지면 그 내적 전체가 1×1 합성곱 하나로 접힌다. memory bank 이상 탐지에서 patch 특징과 저장된 정상 특징 M개의 거리를 재는 첫 계산도 같은 꼴이다. 두 벡터의 거리를 제곱해 풀면 ‖a − b‖² = ‖a‖² − 2 a · b + ‖b‖²로 내적 항이 나오고, patch 하나와 bank 전체의 내적은 bank를 가중치로 쓰는 출력 M개짜리 1×1 합성곱과 같다. 다른 점은 견주는 상대다. open-vocabulary 검출은 글이 만든 text embedding 몇 개와 견주고, 이상 탐지는 정상 사진에서 모은 patch 벡터 수만 개와 견준다. LRPC가 물체가 있을 법한 위치만 큰 목록과 견준 것도, patch마다 bank 전체와 견주는 계산을 어디서 줄일지와 같은 물음이다. 다만 YOLOE는 버린 위치에서 아무것도 찾지 않으면 되지만, 이상 탐지는 버린 위치에 결함이 있으면 놓친다.",
    link: "/anomaly/",
    linkText: "Anomaly detection, visually →",
  },
  ui: {
    pic: { size: "사진 160 × 160, 격자 4 × 4", loading: "그림을 불러오는 중" },
    names: { cat: "고양이", cup: "컵", siam: "샴고양이", hat: "모자" },
    closed: {
      name: "칠할 이름", row: "샴고양이 행", rows: ["없음", "손으로 적은 행"], feat: "cell A의 특징 I", rowsOf: "가중치 행",
      noRow: "행이 없다", retrain: "새 행은 box를 그린 자료로 다시 학습해야 생긴다", copied: "고양이 행을 베낀 행", same: "고양이와 어느 cell에서나 같은 점수",
    },
    contrast: {
      view: "보기", views: ["내적 표", "사진마다 softmax", "글마다 softmax"], moment: "순간", moments: ["학습 처음", "학습 뒤", "모두 한 점"],
      imgs: ["고양이", "컵", "빈 벽"], caps: ["벽 앞에 앉은 샴고양이", "흰 머그컵", "복숭아색 빈 벽"], cap: "글",
      pair: "초록 테두리: positive pair", sumRow: "행마다 합 1", sumCol: "열마다 합 1", lossImg: "사진 쪽 평균", lossTxt: "글 쪽 평균", loss: "loss", diag: "positive pair cosine의 평균", ln3: "ln 3 = 1.099", scale: "배율 10",
    },
    zeroshot: {
      pic: "사진", pics: ["전체", "고양이 box", "컵 box"], list: "이름 목록", lists: ["고양이 · 컵", "+ 샴고양이", "+ 샴고양이 · 모자"],
      prompt: "prompt: A photo of a {이름}.", vec: "사진 embedding u", cos: "cos", share: "확률", sum: "목록 안의 합 100%",
    },
    region: {
      head: "head", heads: ["닫힌 head", "text embedding"], name: "칠할 이름",
      noRow: "행이 없다", retrain: "새 행은 자료로 다시 학습해야 생긴다", feat: "cell A의 특징 I", rowsOf: "가중치 행", objVec: "object emb. O",
      nameVec: "text emb. P", dotAB: "내적", same: "모델은 그대로, P에 한 행만 늘었다", allNames: "cell A의 점수",
    },
    fusion: {
      mode: "방식", modes: ["YOLO-World gate", "Grounding DINO query"], list: "이름 목록", lists: ["고양이 · 컵", "컵만"],
      gateTitle: "cell마다의 gate = σ(가장 큰 내적)", dots: "cell A와 이름의 내적", max: "가장 큰 값", gateA: "cell A의 gate", featA: "다음 layer로 가는 cell A의 특징",
      redo: "목록이 바뀌면 neck부터 다시 계산한다", maxTitle: "cell마다 이름과의 가장 큰 내적", pick: "query로 고른 cell", nq: "이 예는 3개, 논문은 900개", rank: "등",
      redoGd: "목록이 바뀌면 query의 출발점이 바뀐다",
    },
    fold: {
      step: "단계", steps: ["학습 때", "미리 곱하기", "쓸 때"], list: "이름 목록", lists: ["고양이 · 컵", "+ 샴고양이 · 모자"],
      feat: "cell A의 특징 I", k: "K", o: "object embedding O", pt: "다듬은 text embedding P̃", kp: "K′ = P̃ × K", rowOf: "의", row: "행", scores: "점수",
      twoStep: "두 걸음", oneStep: "K′ 한 번", diff: "차이", times: "번", macs: "cell당 곱해서 더하기", once: "이름이 정해질 때 한 번", perImage: "사진마다",
    },
    prompts: {
      mode: "prompt", modes: ["visual prompt", "prompt-free"], delta: "δ",
      weights: "box 안 네 cell의 가중치", prompt: "prompt embedding", scoreA: "cell A의 점수", any: "무언가 있는가",
      kept: "남은 cell", compare: "이름 4585개와의 비교", all: "모든 cell이면", real: "논문: anchor point 8400개 × 4585",
    },
  },
};
