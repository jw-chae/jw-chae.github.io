import type { StudySection } from "./chapters";

/** Open-vocabulary detection as essays in the user's blog voice: narration between full-width figures.
 *  Merged over the older section text by id (see ov-copy.ts). */
export const ovEssay: Record<string, Partial<StudySection>> = {
  closed: {
    takeaway: "닫힌 head에서 클래스 하나는 box로 학습된 가중치 한 행, 곧 특징 공간의 한 방향이다. 행이 없는 이름은 점수가 나오지 않고, 손으로 적은 행으로는 아무것도 가를 수 없다.",
    formula: "\\text{score}_c(\\text{cell}) = \\sigma\\big(\\mathbf{w}_c \\cdot \\mathbf{I}_{\\text{cell}} + b\\big), \\qquad c \\in \\{\\text{cat}, \\text{cup}\\}",
    symbols: [
      "I_cell: 마지막 1×1 합성곱이 그 cell에서 받는 특징. 그림의 점 하나",
      "w_c: 클래스 c의 가중치 행. 그림의 화살표 하나. 행은 학습 때 정한 클래스 수만큼만 있다",
      "b: bias. σ: sigmoid",
      "score: cell과 클래스의 점수. cell A의 고양이 점수는 0.96",
    ],
    essay: [
      {
        p: [
          "검출기가 클래스를 고르는 마지막 순간부터 보자. YOLO의 head는 cell마다 특징 벡터 I를 하나 만들고, 마지막 1×1 합성곱이 여기에 클래스마다 한 행씩 있는 가중치를 곱한다. 행과 특징의 내적에 sigmoid를 씌운 값이 그 cell의 클래스 점수다.",
          "그림에서는 특징을 숫자 두 개로 줄였다. 그러면 cell 하나가 평면의 점 하나, 클래스 하나가 화살표 하나다. 아래에서 칠할 이름을 바꿔보자.",
        ],
        fig: "closed:fig",
      },
      {
        p: [
          "고양이를 고르면 고양이 행 화살표 쪽으로 멀리 나가 있는 점들, 곧 가슴이 든 A(0.96)와 얼굴이 든 B, 엉덩이가 든 C가 밝아진다. 컵을 고르면 컵이 든 E만 켜진다. 내적은 점이 화살표 방향으로 얼마나 나가 있는지를 재는 점수이니, 클래스 하나는 특징 공간에서 \"이쪽이 고양이\"라고 가리키는 방향이다. 이 방향은 고양이 box가 그려진 사진 수천 장으로 학습하면서 loss가 조금씩 돌려 맞춘 결과다.",
          "이제 샴고양이를 눌러보자. 사진 속 고양이가 바로 샴고양이인데 그림이 텅 빈다. head에 샴고양이 행이 없으니 계산할 내적 자체가 없는 것이다. 학습 때 정한 목록 밖으로는 한 발짝도 못 나가는 이런 head를 closed-set head라고 부른다.",
          "그럼 행을 손으로 하나 적어 넣으면 어떨까. 사람이 방향을 정할 근거가 없으니, 그나마 덜 엉뚱한 추측은 고양이 행을 그대로 베끼는 것이다. \"고양이 행 베끼기\"를 눌러보자.",
        ],
      },
      {
        p: [
          "샴고양이 화살표가 고양이 화살표 위에 그대로 포개지고, 열여섯 cell의 점수도 고양이와 똑같다. 이름표만 새로 붙였지 아무것도 가르지 못하는 행이다. 샴고양이를 다른 고양이와 가르는 방향은 샴고양이 box가 그려진 사진으로 다시 학습해야 나온다. 새 이름마다, 새 부품마다 사진을 찍고 box를 그리고 학습을 다시 돌려야 한다는 얘기다.",
          "다시 학습하지 않으려면 이름을 받는 즉시 그 방향을 계산해 주는 무언가가 있어야 한다. 그리고 그 방향이 cell의 특징과 내적해서 뜻이 있으려면, 이름과 사진이 애초에 같은 공간에 놓여 있어야 한다. 다행히 사진과 그 옆에 붙은 글이라면 인터넷에 차고 넘친다.",
        ],
      },
    ],
    fine: [
      "특징을 숫자 두 개로 줄이고 점과 행을 손으로 정했다. 실제 특징은 수백 개다.",
      "화살표는 방향이 잘 보이도록 길게 그렸다. 점수는 점을 화살표 위로 내린 projection의 길이에 행의 길이를 곱한 값이다.",
      "점수에는 bias −4를 더한 뒤 sigmoid를 씌웠다. 검출기가 분류 bias를 음수로 두어 학습 전 점수를 0 근처에서 시작하게 하는 방식을 흉내 냈다.",
      "닫힌 head의 두 행은 04절의 열린 head와 고양이·컵 점수가 같아지도록 정했다.",
    ],
  },

  clip: {
    takeaway: "CLIP은 batch 안의 N × N cosine 가운데 실제 짝 N개가 엇갈린 짝보다 높아지도록 두 encoder를 함께 학습한다. 맞는 짝을 당기는 것만으로는 부족하고, 엇갈린 짝을 밀어내야 가려낼 수 있다.",
    symbols: [
      "u_i: i번째 사진의 embedding, 길이 1. 그림의 실선 화살표",
      "v_j: j번째 글의 embedding, 길이 1. 그림의 점선 화살표",
      "s: 배율. 이 그림은 10, 논문은 1/τ로 학습하며 1/0.07에서 시작",
      "z_ij: 사진 i와 글 j의 logit, 곧 softmax에 들어가는 점수",
      "앞의 log: 사진 i가 글 N개 가운데 자기 글에 준 확률. 뒤의 log: 글 i가 사진 N개 가운데 자기 사진에 준 확률",
      "N: batch의 짝 수. 이 그림은 3, 논문은 32,768",
    ],
    essay: [
      {
        p: [
          "2021년 OpenAI의 Radford 등은 인터넷에서 사진과 그 사진에 붙어 있던 글 4억 쌍을 모았다. 라벨은 없다. \"이 사진은 고양이\" 같은 정답 대신 있는 건 어느 사진에 어느 글이 붙어 있었는가 하나뿐이다. 이것만으로 사진을 벡터로 바꾸는 image encoder와 글을 벡터로 바꾸는 text encoder를 처음부터 함께 학습한 모델이 CLIP이다. 두 벡터의 길이를 1로 맞추면 내적이 곧 cosine similarity가 된다.",
          "학습이 무엇을 하는지는 짝 세 개짜리 batch로 충분히 보인다. 우리 그림에서 잘라 낸 고양이, 컵, 빈 벽 조각에 각각 \"벽 앞에 앉은 샴고양이\", \"흰 머그컵\", \"복숭아색 빈 벽\"이라는 글이 붙어 있었다고 하자. 사진 셋과 글 셋 사이의 cosine 아홉 개를 표로 만들면 대각선 셋이 실제로 붙어 있던 짝(positive pair)이고 나머지 여섯이 엇갈린 짝(negative pair)이다. 재생을 눌러보자.",
        ],
        fig: "clip:train",
      },
      {
        p: [
          "처음 벡터는 엉망이다. 고양이 사진은 자기 글(0.09)보다 머그컵 글(0.87)과 훨씬 가깝게 놓여 있다. 학습은 이걸 고양이 사진의 행에서 글 셋 가운데 제 짝을 고르는 분류 문제로 본다. cosine에 10을 곱해 softmax를 씌우고, 정답에 준 확률의 −log가 loss다. 같은 일을 글 쪽에서도 열마다 한 번 더 해서 평균하는데, 논문은 이걸 대칭 cross-entropy라고 부른다. 처음 loss는 7.26이다. 글 셋에 똑같이 나눠 찍었을 때의 loss(ln 3 = 1.10)보다도 훨씬 나쁘다.",
          "step이 돌기 시작하면 같은 색 화살표끼리, 곧 사진과 제 글이 서로를 향해 돌아가고 다른 색과는 멀어진다. 60 step 뒤 loss는 0.009까지 떨어지고 고양이 사진은 제 글에 0.99를 준다. 근데 대각선 cosine의 평균은 0.72에서 멈춘다. 맞는 짝이 딱 붙지 않아도 엇갈린 짝보다 높기만 하면 loss는 거의 0이 된다는 뜻이다.",
          "차라리 맞는 짝을 끝까지 당겨서 cosine을 1로 만들면 더 좋지 않을까. 아래에서 여섯 화살표를 한 점으로 모아보자.",
        ],
        fig: "clip:collapse",
      },
      {
        p: [
          "맞는 짝의 cosine은 1까지 올라가는데 loss는 오히려 ln 3 = 1.10까지 치솟는다. 아홉 칸이 전부 같아지니 softmax가 셋에 똑같이 나뉘고, 어느 사진에 어느 글이 붙어 있었는지 전혀 가려내지 못한다. 맞는 짝을 가깝게 만드는 것만 목표였다면 이 한 점이 최고의 답이었을 것이다. 모든 걸 한 점에 모아 버리는 이 실패를 collapse라고 부른다.",
          "그래서 엇갈린 짝이 필요하다. 제 글에 가까운 것만으로는 안 되고, 남의 글과 헷갈리지 않아야 점수를 받는다. 비교할 상대가 많을수록 기준이 빡빡해지니 CLIP은 batch를 32,768쌍으로 키웠다. 사진 하나가 매번 3만 개가 넘는 엇갈린 글과 비교된다.",
          "모델에게 알려 준 건 \"i번째 글은 i번째 사진에 붙어 있었다\" 하나뿐이다. 고양이라는 클래스도, box도, 샴고양이가 고양이의 한 종이라는 사실도 아무도 말해 주지 않았다. 고양이 사진이 \"샴고양이\"가 든 글 쪽에 놓이는 건 4억 쌍 가운데 그런 짝이 많았기 때문일 뿐이다.",
        ],
      },
    ],
    fine: [
      "벡터를 숫자 두 개로 줄였다. 길이가 1이라 원 위의 화살표가 된다. 실제 CLIP의 embedding은 수백 차원이다.",
      "처음 각도는 각 사진이 다른 짝의 글 옆에 놓이도록 손으로 정했고, 학습은 여섯 벡터의 각도를 gradient descent로 직접 고쳤다(learning rate 0.01, 배율 10 고정). 실제 학습이 고치는 것은 벡터가 아니라 두 encoder의 가중치와 배율이다.",
      "\"한 점으로 모으기\"는 학습된 여섯 벡터를 그 평균 방향 쪽으로 보간한 뒤 길이를 1로 맞춘 것이다.",
    ],
  },

  zeroshot: {
    takeaway: "학습이 끝난 CLIP에서 이름은 text encoder가 찍어 주는 화살표라, 이름을 추가해도 재학습 없이 목록 안의 확률만 다시 나뉜다. 다만 사진 전체를 벡터 하나로 묶기 때문에 사진 하나에 답도 하나뿐이다.",
    symbols: [
      "u: 사진의 embedding. 그림의 주황 화살표",
      "t_c: 이름 c를 prompt에 끼워 text encoder에 넣은 embedding. 그림의 이름 화살표",
      "u · t_c: 사진과 이름 한 쌍의 cosine. 고양이 box와 고양이에서 0.978. 목록이 바뀌어도 그대로다",
      "s: 배율 1/τ. p(c | image): 목록 안에서 이름 c의 확률. 목록의 합이 1이다",
    ],
    essay: [
      {
        p: [
          "이제 분류는 허무할 정도로 간단해진다. 이름마다 \"A photo of a {이름}.\" 같은 문장을 만들어 text encoder에 넣고, 사진은 image encoder에 넣는다. 사진 화살표와 가장 같은 방향을 보는 이름 화살표가 답이다. 그 분류 문제의 라벨로 학습한 적이 없다는 뜻에서 zero-shot 분류라고 부르고, 이름을 끼워 넣는 문장을 prompt라고 부른다.",
          "아래에서 사진을 바꿔 보고, 목록에 이름도 더해보자.",
        ],
        fig: "zeroshot:list",
      },
      {
        p: [
          "사진 전체를 넣으면 화살표 하나가 고양이와 컵 사이 어딘가를 가리킨다. 고양이 87%, 컵 13%. 사진에 컵이 있다는 사실은 13%라는 몫으로만 남았고, 그 컵이 어디 있는지는 아무 데도 남지 않았다. 벡터가 사진 전체에 하나뿐이니 당연하다.",
          "이번엔 고양이 box를 고르고 샴고양이를 목록에 더해보자. 사진 화살표는 꿈쩍도 안 하고 고양이와의 cosine도 0.978 그대로다. 그런데 확률은 고양이 100%에서 45.9%로 반 토막이 나고 샴고양이가 54.1%를 가져간다. cosine은 사진과 이름 한 쌍의 숫자이고, 확률은 목록 전체에 달린 숫자라서 그렇다. 모자는 더해 봐야 화살표가 반대쪽을 보고 있어서 가져가는 몫이 없다.",
          "가만 보면 01절의 닫힌 head와 계산 모양이 똑같다. 이름마다 화살표가 하나 있고, 사진 화살표와 내적한 값이 그 이름의 점수다. CLIP 논문도 이 부분을 입력과 가중치의 길이를 1로 맞추고 bias 없이 temperature로 나누는 선형 분류기라고 쓰고, text encoder를 그 분류기의 가중치를 글에서 만들어 내는 network라고 부른다. 다른 건 행이 어디서 왔느냐 하나다. 01절의 행은 box로 학습한 숫자였고, 여기 행은 문장 하나를 text encoder에 통과시켜 얻은 숫자다. 단어를 넣으면 행을 찍어 내 주는 기계가 생긴 셈이다.",
          "근데 고양이와 샴고양이처럼 cosine이 0.978과 0.995로 거의 같으면, 확률이 얼마나 갈릴지는 앞에 곱하는 배율이 정한다. 02절에서 cosine에 곱했던 그 10이다. 배율 10이면 cosine 차이 0.016이 10배로 벌어져 두 확률의 비가 e^0.16 = 1.18이 되고, 그래서 54.1% 대 45.9%로 갈렸다. 배율을 바꿔보자.",
        ],
        fig: "zeroshot:temp",
      },
      {
        p: [
          "배율이 1이면 고양이와 샴고양이가 44%, 45%로 거의 반씩 나누고, 100이면 0.016밖에 안 되는 cosine 차이가 샴고양이 84%로 벌어진다. 그동안 cosine은 한 번도 안 변했다. CLIP은 이 배율을 temperature τ의 역수로 두고 같이 학습했다. 1/0.07, 곧 약 14.3에서 시작하고, 학습이 불안정해지지 않게 100을 넘지 못하도록 잘라 두었다.",
          "결과는 꽤 놀라웠다. 논문의 가장 큰 모델(ViT-L/14@336px)은 ImageNet의 라벨 붙은 학습 사진 128만 장을 하나도 쓰지 않고 zero-shot으로 76.2%를 맞혔다. 그 사진으로 직접 학습한 원래의 ResNet-50과 같은 정확도다. 이름만 덜렁 넣기보다 \"A photo of a {label}.\"에 끼워 넣으면 1.3%, 문장 80개의 embedding을 평균하면 3.5%가 더 올랐다. 학습 때 본 글이 대개 한 문장이었으니 그 모양에 맞춰 준 것이다.",
          "다만 사진 하나에 답 하나라는 한계는 그대로다. 컵 box를 잘라 넣으면 컵이 100%로 또렷해지지만, 검출기에는 후보 box가 수천 개다. 그걸 하나하나 잘라 image encoder에 넣을 수는 없다.",
        ],
      },
    ],
    fine: [
      "사진과 이름의 벡터는 숫자 두 개로 손으로 정했다. 고양이 box는 샴고양이 쪽에 조금 더 가깝게 두었다. 실제 모델에서 더 구체적인 이름이 늘 이긴다는 보장은 없다.",
      "배율 그래프는 고양이 box와 이름 셋(고양이, 샴고양이, 컵)으로 그렸다.",
    ],
  },

  region: {
    takeaway: "마지막 1×1 합성곱이 클래스 점수 대신 cell마다 object embedding을 내게 하면, 점수는 그 embedding과 이름 화살표의 내적이 된다. 이름을 더해도 모델은 그대로이고, 학습 때 이름 쪽에 맞춰 움직이는 건 검출기다.",
    formula: "O = I \\circledast K \\in \\mathbb{R}^{N \\times D}, \\qquad \\text{Label} = O \\cdot P^{\\top} : \\mathbb{R}^{N \\times D} \\times \\mathbb{R}^{D \\times C} \\rightarrow \\mathbb{R}^{N \\times C}\n\\text{YOLO-World: } s_{k,j} = \\alpha \\cdot \\mathrm{L2}(e_k) \\cdot \\mathrm{L2}(w_j)^{\\top} + \\beta",
    symbols: [
      "I: 마지막 1×1 합성곱이 받는 특징. K: 그 합성곱의 가중치",
      "O: cell마다 하나씩 나오는 object embedding. 그림의 점. N은 cell의 수",
      "P: 이름 C개의 text embedding. 그림의 이름 화살표",
      "Label: cell과 이름의 모든 쌍의 내적. sigmoid를 씌우면 점수가 되고, cell A의 고양이 점수는 0.96",
      "e_k, w_j: YOLO-World의 기호로 object embedding과 text embedding. α와 β는 학습되는 배율과 이동",
    ],
    essay: [
      {
        p: [
          "답은 의외로 작은 수술이다. 01절 head의 마지막 1×1 합성곱은 클래스 수만큼 점수를 냈다. 이걸 text embedding과 같은 길이의 벡터를 내도록 바꾸기만 하면 된다. cell마다 하나씩 나오는 이 벡터를 object embedding이라고 부르고, 점수는 object embedding과 이름 화살표의 내적에 sigmoid를 씌운 값이다. YOLOE 논문은 이 부분을 object embedding head라고 부른다.",
          "아래 오른쪽 평면의 점 열여섯 개가 cell들의 object embedding이다. 이름 화살표 끝을 잡고 빙글빙글 돌려보자.",
        ],
        fig: "region:drag",
      },
      {
        p: [
          "화살표가 고양이 쪽을 지나면 가슴이 든 A(0.96)와 얼굴이 든 B가 확 밝아지고, 아래로 돌려 컵 쪽을 가리키면 고양이는 꺼지고 컵 cell E가 켜진다. 점을 화살표 위로 내린 projection이 길수록 밝다. 03절의 CLIP은 사진 한 장에 벡터 하나였는데, 여기는 cell마다 하나라서 이름과 위치가 한꺼번에 나온다.",
          "이제 샴고양이를 눌러보자. 01절에서 그림을 텅 비게 만들던 바로 그 이름이다. 모델은 하나도 안 바뀌었다. 합성곱 가중치도, 열여섯 개의 점도 그대로고 화살표 하나가 새로 생겼을 뿐이다. 그런데 cell A가 0.92로 켜진다. text encoder가 샴고양이를 고양이 바로 옆에 놓아 두었기 때문이다. 반대로 모자는 사진 속 어떤 점과도 방향이 안 맞아서 어디서도 0.05를 넘지 않는다. 메뉴판만 바꿨지 주방은 그대로인 것과 같다.",
          "점들은 어떻게 저 자리에 가 있게 됐을까. 같은 공간에 놓이도록 맞추는 쪽은 검출기다. YOLOE는 학습 자료에 나오는 이름의 text embedding을 미리 한 번 계산해 저장해 두고, 학습하는 동안 text encoder는 아예 돌리지 않는다. 정답 box가 있는 cell은 그 이름 화살표 쪽으로, 아닌 cell은 반대쪽으로, 이름마다 binary cross-entropy로 밀어 줄 뿐이다. 학습 자료에는 고양이와 컵만 있고 샴고양이는 한 번도 나오지 않는다고 하자. 재생을 눌러보자.",
        ],
        fig: "region:align",
      },
      {
        p: [
          "화살표들은 꿈쩍도 안 하고 점들만 움직인다. 고양이 cell들은 고양이 화살표 쪽으로, E는 컵 쪽으로 달려가고 벽 cell들은 둘 다에서 비켜난다. 그리고 그림을 샴고양이로 칠해 두면, loss에 한 번도 등장하지 않은 샴고양이의 cell A 점수가 0.02에서 0.92까지 같이 따라 올라간다. 검출기는 고양이 화살표에 맞췄을 뿐인데 text encoder가 샴고양이를 그 옆에 놓아 두었으니 공짜로 따라온 것이다. open-vocabulary 검출이 기대는 건 결국 이 공짜다.",
          "거꾸로 말하면 공짜라서 한계도 있다. 이 그림에서 샴고양이 점수가 고양이 점수에 딱 붙어 움직이듯, 검출기가 고양이끼리 구별하도록 학습된 적이 없다면 이름을 아무리 구체적으로 줘도 점수는 갈리지 않는다.",
        ],
      },
    ],
    fine: [
      "object embedding과 이름 화살표 모두 숫자 두 개다. 이름 화살표는 길이 1이고, 방향이 잘 보이도록 길게 그렸다.",
      "점들의 자리는 cell마다 학습이 끝났을 때의 고양이·컵 점수를 손으로 정해 두고(A는 고양이 0.96, E는 컵 0.95) 거꾸로 풀었다. 학습 그림은 짧은 벡터에서 출발해 그 점수를 soft target으로 둔 binary cross-entropy를 gradient descent로 200 step 줄인다.",
      "정답 cell은 중심이 정답 box 안에 드는 cell(고양이 A, B, C, D, 컵 E)로 정했다. 실제 검출기는 YOLO 장에서 본 label assignment로 고른다.",
      "YOLO-World의 head는 두 벡터의 길이를 1로 맞춘 뒤 내적하고, 학습되는 배율 α와 이동 β를 붙인다.",
    ],
  },

  fold: {
    takeaway: "f_θ는 이름에만 붙으므로 이름이 정해지면 한 번 계산하고 끝난다. 남은 두 곱셈은 미리 곱해 1×1 합성곱 하나로 접히고, 그 모양은 01절의 닫힌 head와 같다.",
    formula: "\\text{train: } \\text{Label} = (I \\circledast K) \\cdot f_{\\theta}(P)^{\\top}\n\\text{deploy: } K' = f_{\\theta}(P) \\cdot K \\in \\mathbb{R}^{C \\times D'}, \\qquad \\text{Label} = I \\circledast K'",
    symbols: [
      "f_θ(P): 다듬은 이름 화살표 P̃. 이름 목록이 정해지면 고정된다",
      "K: object embedding head의 마지막 1×1 합성곱",
      "K′: 미리 곱한 가중치. 이름마다 한 행이고, 그 행이 그림 왼쪽의 화살표 Kᵀ P̃다",
      "I ⊛ K′: cell의 특징에 K′을 바로 곱한 값. cell A의 고양이는 7.387",
    ],
    essay: [
      {
        p: [
          "04절 끝의 고민을 다시 꺼내 보자. 지금 쓰는 이름 화살표는 CLIP이 사진 전체와 글을 맞추며 만든 것이라, 검출기의 cell과는 한 번도 맞춰진 적이 없다. 앞선 YOLO-World는 이 어긋남을 줄이려고 이름을 neck에서 사진의 특징과 섞었다(07절). 섞으면 정확해지지만 무겁다.",
          "2025년 칭화대 Guiguang Ding 교수 연구실의 Ao Wang 등이 낸 YOLOE(ICCV 2025)가 섞는 단계가 얼마나 무거운지 표 5에서 재 두었다. YOLOv10을 낸 그 연구실이다. 클래스가 1203개인 LVIS에서 섞는 단계를 빼자 31.9 AP가 30.0으로 떨어지는 대신 T4 GPU에서 1.28배 빨라졌고, text encoder를 MobileCLIP으로 바꾸자 31.5까지 올라왔다. 남은 숙제는 섞지 않고 맞춤만 좋게 하는 것이다.",
          "YOLOE의 답이 RepRTA(Re-parameterizable Region-Text Alignment)다. 이름 화살표 P에 작은 network f_θ를 붙여 P̃ = f_θ(P)로 다듬은 뒤 object embedding과 내적한다. 논문의 f_θ는 SwiGLU FFN 블록 하나짜리 비선형 network다. 학습 때는 cell의 특징 I에 마지막 합성곱 K를 곱해 object embedding O = KI를 만들고, 그걸 다시 P̃와 내적한다. 곱셈이 두 번이다. 아래 오른쪽 평면에서 이름 화살표 P를 잡고 돌려보자.",
        ],
        fig: "fold:fig",
      },
      {
        p: [
          "P를 돌리면 f_θ를 지난 P̃가 따라 돈다. 이 예의 f_θ는 고양이 화살표를 고양이 cell들 쪽으로 몇 도 더 돌려 놓는다. 그리고 왼쪽 평면, 곧 합성곱 K를 지나기 전의 특징 공간에서도 화살표 하나가 같이 움직인다. P̃에 K의 전치를 곱해 특징 공간으로 되돌려 보낸 Kᵀ P̃다.",
          "아래 두 숫자를 보자. 오른쪽에서 두 번 곱해 얻은 cell A의 점수 (K I_A) · P̃와, 왼쪽에서 화살표 하나와 한 번 곱한 I_A · Kᵀ P̃가 어디로 돌려도 똑같다. 고양이라면 둘 다 7.387이다. 행렬 곱은 묶는 순서를 바꿔도 결과가 같으니 당연한 일이다. (K I_A) · P̃ = I_Aᵀ Kᵀ P̃ = I_A · (Kᵀ P̃)로, 괄호 위치만 옮겼을 뿐이다.",
          "여기서 중요한 건 f_θ가 사진을 전혀 보지 않는다는 점이다. 받는 건 이름 화살표뿐이다. 쓸 사람이 찾을 이름 목록을 정하는 순간 P가 정해지고, 그러면 P̃도, 왼쪽 화살표들도 정해진다. f_θ가 아무리 비선형이어도 목록을 정할 때 한 번 돌리고 결과만 남기면 끝이다. 사진이 천 장 들어와도 다시 돌릴 일이 없다. 흔히 비선형인 f_θ가 접힌다고 오해하는데, 접히는 건 그 뒤의 선형 곱셈 둘이다.",
          "이름마다 하나씩 생긴 왼쪽 화살표들을 행으로 쌓은 것이 접힌 가중치 K′이다. 행 하나가 특징 공간의 화살표 하나, 01절의 닫힌 head와 모양이 똑같다. 사진마다 남는 건 I에 K′을 곱하는 평범한 1×1 합성곱 하나다. 논문 표현을 빌리면, 쓸 때의 YOLOE는 클래스가 정해진 YOLO와 구조가 같고 추가 비용이 0이다. 재매개변수화 장에서 나란히 놓인 갈래들을 더해 합성곱 하나로 만들고, LoRA 장에서 B·A를 W에 더해 행렬 하나로 만든 것과 같은 종류의 트릭이다. 셋 다 사이에 비선형이 없어서 된다.",
          "효과는 같은 표 5에 있다. L 모델에 RepRTA를 더하자 LVIS AP가 31.5에서 33.5로 올랐고 속도는 그대로였다. 섞는 단계가 있던 31.9보다도 높다. 처음 보는 이름으로 잰 비교(표 1)에서는 작은 모델 YOLOE-v8-S가 27.9 AP로 YOLO-Worldv2-S의 24.4보다 3.5 높고, T4에서 초당 305.8장 대 216.4장으로 1.4배 빠르며, 학습은 12.0시간 대 41.7시간으로 3분의 1도 안 걸렸다.",
        ],
      },
    ],
    fine: [
      "f_θ는 hidden unit 두 개짜리 SwiGLU FFN에 residual을 붙여 손으로 정했다. 접기는 f_θ가 무엇을 내든 성립한다.",
      "K는 평면을 −28° 돌리고 방향마다 다르게 늘리는 2×2 행렬로 정했다. 실제 K는 channel 수백 개를 받아 수백 개를 내는 1×1 합성곱이다.",
      "실제 head의 내적 앞뒤에 붙는 고정된 곱셈과 덧셈(쓸 때의 BatchNorm, 배율, bias)도 선형이라 같은 식으로 함께 접힌다.",
      "표 5의 본문은 RepRTA의 효과를 2.3% AP로 쓰지만, 표의 두 값은 31.5와 33.5로 2.0 차이다. 그리고 L 모델 하나, LVIS minival 하나에서 잰 값이다.",
      "접기는 찾을 이름이 사진보다 먼저 정해질 때 성립한다. 이름이 사진마다 바뀐다면 그때마다 f_θ와 곱셈을 다시 해야 한다.",
    ],
  },

  prompts: {
    takeaway: "visual prompt는 box 안 cell들의 특징을 가중합해 이름 화살표 자리에 넣고, prompt-free는 '무언가 있다' 화살표 하나로 물체가 있을 법한 cell만 골라 큰 이름 목록과 견준다. 마지막 계산은 셋 다 object embedding과의 내적이다.",
    formula: "\\mathbf{p}_{\\text{visual}} = \\frac{\\sum_{j \\in \\text{box}} w_j\\, \\mathbf{s}_j}{\\lVert \\sum_{j \\in \\text{box}} w_j\\, \\mathbf{s}_j \\rVert}, \\quad \\sum_{j \\in \\text{box}} w_j = 1 \\qquad \\mathcal{O}' = \\{\\, o \\in \\mathcal{O} \\mid o \\cdot P_s^{\\top} > \\delta \\,\\}",
    symbols: [
      "s_j: box 안 위치 j의 의미 특징(semantic branch). 그림의 회색·보라 화살표",
      "w_j: activation branch가 낸 가중치. box 안에서 softmax로 합이 1",
      "p_visual: 이름 화살표 자리에 들어가는 prompt embedding. 그림의 주황 화살표",
      "P_s: 모든 물체를 한 이름으로 묶어 찾도록 따로 학습한 화살표 하나. δ: 남길 문턱, 논문 기본값 0.001",
      "𝒪′: 남은 위치. 이 그림의 기본값에서 16개 중 10개. 남은 위치만 이름 4585개와 견준다",
    ],
    essay: [
      {
        p: [
          "YOLOE는 prompt를 세 가지로 받는다. 글로 대는 이름(text prompt), 사진 위에 그린 box(visual prompt), 그리고 아무것도 주지 않는 prompt-free다. 재밌는 건 점수를 내는 마지막 계산이 셋 다 같다는 것이다. cell의 object embedding과 어떤 화살표의 내적. 달라지는 건 그 화살표를 어디서 가져오느냐뿐이다.",
          "먼저 visual prompt. 공장의 처음 보는 부품처럼 이름으로 말하기 어려운 물건은 그냥 손가락으로 가리키는 게 빠르다. YOLOE의 SAVPE(Semantic-Activated Visual Prompt Encoder)는 사용자가 그린 box를 받아, box 안 위치들의 의미 특징을 가중치를 매겨 더한 벡터를 이름 화살표 자리에 넣는다. 가중치는 activation branch가 사진의 특징과 box를 함께 보고 내는데, box 안에서 softmax로 합이 1이 되게 맞춘다. 아래에서 box 모서리를 끌거나 box를 통째로 옮겨보자.",
        ],
        fig: "prompts:visual",
      },
      {
        p: [
          "box를 고양이에 두르면 안에 든 네 cell A, B, C, D가 섞이는데, 가중치는 가슴이 든 A가 0.42로 가장 크고 거의 벽뿐인 D는 0.07이다. 그렇게 만든 화살표가 고양이 쪽을 가리키니 사진의 고양이가 그대로 켜진다. box를 컵으로 옮기면 컵이 켜진다. 이름은 한 번도 말하지 않았다.",
          "가중치는 왜 필요할까. \"넉넉한 box\"를 눌러 벽까지 크게 잡은 다음, 섞는 법을 mask pooling으로 바꿔보자. box 안 아홉 cell을 똑같은 몫으로 섞으니 벽의 방향이 끼어들어 화살표가 고양이에서 벗어나고, cell A의 점수가 0.96에서 0.76으로 떨어진다. SAVPE는 벽 cell에 작은 가중치를 주니 0.96이 그대로 나온다. 논문의 표 6에서도 SAVPE가 mask pooling보다 1.5 AP 높다(31.9 대 30.4).",
          "이번엔 아무것도 주지 않는 경우다. YOLOE는 이름 4585개짜리 목록을 안에 넣어 두고, prompt 없이 쓰면 위치마다 이 목록에서 가장 맞는 이름을 찾는다. 문제는 양이다. 논문이 기준으로 삼은 모델의 예측 위치(anchor point)는 8400개라, 모든 위치를 목록과 견주면 사진 한 장에 약 3,850만 번의 내적이 필요하다. 그런데 위치 대부분에는 물체가 없다. 빈 벽에 이름 4585개를 대 보는 건 버리는 계산이다.",
          "그래서 LRPC(Lazy Region-Prompt Contrast)는 '무언가 있다'만 찾도록 따로 학습한 화살표 P_s 하나를 먼저 댄다. 점수가 문턱 δ를 넘는 cell만 남기고, 남은 cell만 큰 목록과 견준다. 손님이 없는 테이블에는 메뉴판을 갖다주지 않는 것과 같다. 아래에서 δ 선을 위아래로 끌어보자.",
        ],
        fig: "prompts:free",
      },
      {
        p: [
          "논문의 기본값 δ = 0.001이면 열여섯 cell 가운데 열 개가 남고, 벽 cell들은 목록과 견줄 필요도 없이 빠진다. 문턱을 0.1까지 올리면 고양이 box와 컵 box에 중심이 드는 다섯 cell만 남는다.",
          "실제 숫자는 표 7에 있다. YOLOE-v8-S는 LRPC 없이 모든 위치를 견주면 LVIS에서 21.0 AP에 초당 56.5장이고, 기본값으로 건너뛰면 AP는 21.0 그대로에 초당 95.8장, 1.7배 빠르다. δ를 0.01로 올리면 106장까지 빨라지지만 AP가 20.8로 떨어지기 시작한다. 어디서부터 진짜 물체를 놓치는지는 결국 사진과 모델에 달렸다. 그리고 안에 넣어 둔 목록에 없는 이름은 당연히 나오지 않는다.",
        ],
      },
    ],
    fine: [
      "SAVPE는 원래 의미 특징의 channel을 A = 16개 묶음으로 나눠 묶음마다 가중치를 따로 낸다(논문 식 4). 그림은 묶음 하나로 줄였다.",
      "의미 특징은 각 cell의 object embedding 방향으로 대신했고, activation branch의 출력은 cell마다 손으로 정했다. box 안 cell은 중심이 box 안에 드는 cell이다.",
      "논문의 식 (5)는 o · P_s를 δ와 바로 견주게 적었지만, 공개된 Ultralytics 구현은 그 값에 sigmoid를 씌워 δ와 견준다. 그림은 구현을 따랐고 P_s와 bias는 손으로 정했다.",
      "prompt-free 그림에서 남은 cell에 적힌 이름은 이 장의 이름 넷 가운데 가장 맞는 것이고, 그 점수가 0.1보다 낮으면 −로 적었다. 실제로는 4585개 가운데서 고른다.",
    ],
  },

  fusion: {
    takeaway: "YOLO-World는 이름으로 neck의 특징에 gate를 달고, Grounding DINO는 이름과 사진을 섞은 뒤 이름으로 query의 출발점을 고른다. 섞으면 맞춤이 좋아지지만, 같은 사진이라도 목록이 바뀌면 사진 쪽 계산이 바뀐다.",
    symbols: [
      "X_l: neck의 한 layer에서 위치마다 나오는 특징. 이 그림에서는 cell의 object embedding으로 대신했다",
      "W_j: j번째 이름의 text embedding",
      "δ: sigmoid. cell A에서 고양이·컵 목록이면 δ(7.18) = 0.999",
      "X_I, X_T: 사진 token과 글 token. Max는 글 token 쪽으로 가장 큰 값을 남긴다",
      "N_q: 고르는 query 수. 논문은 900, 이 그림은 3",
    ],
    essay: [
      {
        p: [
          "04절의 head에서 사진 쪽 계산은 이름을 전혀 모른다. cell A의 object embedding은 찾는 이름이 고양이든 컵이든 같고, 이름 목록은 마지막 내적에서만 쓰인다. YOLOE 이전의 open-vocabulary 검출기들은 반대로 이름을 훨씬 앞에서 사진의 특징과 섞었다. 찾을 물건의 이름을 듣고 방에 들어가면 눈이 그쪽으로 가서 더 잘 찾는다. 대신 찾는 물건이 바뀔 때마다 방을 다시 둘러봐야 한다.",
          "대표적인 둘을 같은 cell들 위에서 돌려보자. 아래에서 이름 목록을 바꿔 가며 보면 된다.",
        ],
        fig: "fusion:gate",
      },
      {
        p: [
          "왼쪽은 2024년 Tianheng Cheng 등의 YOLO-World다. YOLOv8에 CLIP의 text encoder를 붙이고, neck 안에서 위치마다 특징을 모든 이름 화살표와 내적해 가장 큰 값에 sigmoid를 씌운 뒤 그 값을 특징에 곱한다. 논문은 이걸 max-sigmoid attention이라고 부른다. 목록이 고양이와 컵이면 cell A의 gate는 0.999라 특징이 거의 그대로 다음 layer로 가고, 벽 cell은 0.4 언저리로 줄어든다. 목록을 컵만으로 바꾸면 같은 사진, 같은 cell A인데 남은 내적이 컵과의 −0.60 하나뿐이라 gate가 σ(−0.60) = 0.355로 떨어지고, 벽 cell과 다를 게 없어진다. 이름 목록이 사진 쪽 계산을 바꾼 것이다.",
          "오른쪽은 2023년 Shilong Liu 등의 Grounding DINO다. DETR 계열 검출기 DINO 위에 지었는데, 사진 token과 글 token이 cross-attention으로 서로를 읽은 다음 사진 token마다 글 token과의 내적 가운데 가장 큰 값을 매겨 상위 900개를 decoder query의 출발점으로 고른다(language-guided query selection). 그림은 cell 열여섯 개 중 셋만 고른다. 목록이 고양이와 컵이면 A, E, B가 뽑히고, 컵만 남기면 E와 컵 아래, 컵 옆 cell로 바뀐다. DETR 장의 object query는 어느 사진에서나 같은 벡터로 출발했는데, 여기서는 query가 출발하는 자리부터 이름 목록에 따라 달라진다.",
          "셋을 나란히 놓으면 차이는 이름이 어디까지 들어오느냐 하나로 정리된다. 목록을 바꾸면서 어느 블록이 다시 계산되는지 지켜보자.",
        ],
        fig: "fusion:where",
      },
      {
        p: [
          "YOLOE에서 목록을 바꾸면 같은 사진에서 달라지는 건 마지막 1×1 합성곱의 출력뿐이고, 그 가중치 K′은 목록을 정할 때 한 번 만든다. YOLO-World는 neck부터, Grounding DINO는 feature enhancer부터 출력이 달라진다. YOLO-World도 목록이 정해지면 이름을 neck의 가중치 안으로 재매개변수화해 text encoder를 떼어 내지만(prompt-then-detect), 섞는 layer 자체는 사진마다 돌아야 한다.",
          "섞어서 얻는 건 맞춤이다. YOLOE 논문의 표 5에서 YOLO-World 방식의 섞는 단계를 빼자 LVIS AP가 31.9에서 30.0으로 떨어졌고, Grounding DINO의 큰 모델은 COCO 사진을 학습에 하나도 쓰지 않고 COCO에서 52.5 AP를 냈다. 대신 계산이 무거워진다. 같은 표 5에서 섞는 단계를 빼자 T4에서 초당 80.0장이던 속도가 102.5장이 됐다.",
          "YOLOE는 이름을 학습 때만 다듬고 그걸 합성곱 하나로 접어서, 섞지 않고도 같은 표에서 섞은 쪽보다 높은 33.5 AP를 냈다. 이 장을 한 줄로 줄이면 이렇다. 이름은 마지막에 대고, 맞춤은 학습 때 해 둔다.",
        ],
      },
    ],
    fine: [
      "두 연산 모두 이 장의 cell embedding과 이름 화살표에 그대로 적용했다. 실제 YOLO-World는 neck의 특징 X_l에, Grounding DINO는 사진 token과 BERT의 글 token에 적용한다.",
      "구조도에는 이름이 들어오는 자리만 그렸다. YOLO-World의 neck에는 사진 특징으로 이름 embedding을 고치는 Image-Pooling Attention도 있고, Grounding DINO의 decoder는 사진과 글을 함께 읽는다.",
    ],
  },
};

/** Every label drawn on the canvases. */
export const ovFig = {
  names: { cat: "국밥", siam: "들깨순대국", cup: "밥그릇", hat: "종지" },
  closed: {
    paint: "칠할 이름", noRow: "행이 없다", noRowSub: "이 head는 고양이와 컵의 점수만 낸다", rowWord: "행", copied: "샴고양이 행 (베낀 것)",
    plane: "cell의 특징 I", cellA: "cell A", score: "점수", same: "16 cell 모두 고양이와 같은 점수", rows: "head의 행은 고양이와 컵 2개뿐",
    missing: "행이 없다", retrain: "새 행은 그 이름의 box를 그린", retrain2: "사진으로 다시 학습해야 생긴다", rowCtl: "샴고양이 행", rowOpts: ["없음", "고양이 행 베끼기"],
  },
  clip: {
    capShort: ["샴고양이 글", "머그컵 글", "빈 벽 글"], colShort: ["샴고양이 글", "머그컵 글", "빈 벽 글"], step: "학습 step",
    table: "cosine 표 (행: 사진, 열: 글)", rowSoft: "고양이 사진이 글 셋에 나눠 준 확률 (×10, softmax)", loss: "loss", ln3: "ln 3 = 1.10",
    play: "재생", pause: "멈춤", one: "한 step", reset: "처음으로",
  },
  collapse: { diag: "맞는 짝 cosine의 평균", loss: "loss", ln3: "ln 3", rowSoft: "고양이 사진이 글 셋에 나눠 준 확률", slider: "한 점으로 모으기" },
  zeroshot: { pic: "사진", pics: ["전체", "고양이 box", "컵 box"], add: "목록에 더하기", u: "사진 u", head: "목록 안의 확률 (×10, softmax)", sum: "목록 안의 합은 늘 100%" },
  temp: { xAxis: "배율 s = 1/τ (로그 눈금)", hint: "끌어 보자", scale: "배율", same: "cosine은 그대로, 확률만 날카로워진다" },
  region: { paint: "칠한 이름", noName: "이름 없는 방향", pick: "이름", hint: "돌려 보자", cellA: "cell A", score: "점수" },
  align: {
    unseen: "학습에 없던 이름", frozen: "이름 화살표는 고정, 움직이는 건 cell의 점", step: "학습 step", paint: "칠할 이름", chart: "cell A의 점수",
    play: "재생", pause: "멈춤", reset: "처음으로",
  },
  fold: {
    embPlane: "object embedding 공간 (O = K I)", featPlane: "특징 공간 (I)", kRow: "Kᵀ f_θ(P), K′의 한 행", hint: "P를 돌려 보자", kMap: "I에 K를 곱하면 O",
    two: "두 걸음", one: "한 걸음", diff: "차이", once: "f_θ와 Kᵀ 곱은 이름이 정해질 때 한 번, 사진마다는 I · K′ 하나", pick: "이름",
  },
  visual: {
    paint: "visual prompt로 칠한 사진", hint: "모서리를 끌자", empty: "box 안에 cell 중심이 없다", textOf: "글", prompt: "prompt embedding",
    modeS: "SAVPE: 가중치로 섞기", modeP: "mask pooling: 같은 몫으로", cells: "box 안 cell", scoreA: "cell A 점수", scoreE: "cell E 점수",
    mix: "box 안을 섞는 법", savpe: "SAVPE", pool: "mask pooling", loose: "넉넉한 box", reset: "처음 box로",
  },
  free: {
    paint: "남은 cell과 가장 맞는 이름", axis: "cell마다 σ(o · P_s + b), 로그 눈금", default: "논문 기본값", hint: "선을 끌자",
    kept: "남은 cell", compare: "이름 4585개와의 내적", all: "모든 cell이면", real: "논문 기준: anchor point 8400개라면", real2: "8400 × 4585 = 38,514,000",
  },
  gate: {
    yw: "YOLO-World", ywSub: "neck의 gate σ(max o · t)", gd: "Grounding DINO", gdSub: "query로 뽑힌 cell (상위 3)", gateA: "cell A의 gate", picks: "뽑힌 cell:",
    ywNote: "gate만큼 줄어든 특징이 다음 layer로 간다", gdNote: "decoder query가 이 자리에서 출발한다", list: "이름 목록", lists: ["고양이 · 컵", "컵만"],
    cellNames: { 10: "컵 옆", 15: "컵 아래" } as Record<number, string>,
  },
  where: {
    list: "이름 목록", lists: ["고양이 · 컵", "컵만"], listNow: "이름 목록", nameIn: "+ 이름", legend: "보라 테두리: 이름이 들어오는 블록", redoHead: "주황: 목록을 바꾸면 같은 사진에서도 다시 계산되는 블록",
    models: [
      { name: "YOLOE", blocks: ["사진", "backbone", "neck", "head", "1×1 conv K′", "점수"], entry: [4], redo: "K′부터", note: "K′은 목록을 정할 때 한 번 만든다" },
      { name: "YOLO-World", blocks: ["사진", "backbone", "neck · gate", "head · 내적", "점수"], entry: [2, 3], redo: "neck부터", note: "섞는 layer가 사진마다 돈다" },
      { name: "Grounding DINO", blocks: ["사진", "backbone", "feature enhancer", "query 고르기", "decoder", "점수"], entry: [2, 3, 4], redo: "enhancer부터", note: "사진 token과 글 token을 함께 읽는다" },
    ],
  },
};

/** The chapter's opening in the user's voice. */
export const ovVoiceIntro = {
  sub: "검출기는 학습 때 정한 이름만 찾는다. 그럼 이름도 벡터로 만들어 버리면 어떨까. CLIP이 사진과 글을 한 공간에 놓는 법을 배운 데서 출발해, YOLOE가 그 비교를 cell마다 하면서도 쓸 때는 합성곱 하나로 접어 넣는 데까지, 고양이 그림 한 장 위에서 이름 화살표를 직접 돌려 보며 따라간다.",
  title: "이야기의 시작: 처음 듣는 이름",
  paragraphs: [
    "YOLO나 DETR 같은 검출기는 생각보다 융통성이 없다. COCO로 학습했다면 사람, 자동차, 고양이처럼 미리 정해 둔 80개 이름 안에서만 답한다. 공장에 오늘 처음 들어온 부품을 찾으라고 하거나 사진 속 고양이가 샴고양이인지 물으면 답을 못 한다. 그 이름이 들어갈 자리가 모델 안에 아예 없기 때문이다. 쓰는 순간에 처음 들은 이름도 찾아내는 검출을 open-vocabulary detection이라고 부른다.",
    "핵심 아이디어는 생각보다 단순하다. 이름도 글이니 벡터로 바꿀 수 있고, 사진의 각 위치도 벡터로 바꿀 수 있다. 둘을 같은 공간에 놓기만 하면 \"샴고양이는 어디 있나\"는 \"샴고양이 벡터와 같은 방향을 보는 위치는 어디인가\"라는 내적 문제가 된다. 2021년 CLIP이 사진과 글을 한 공간에 놓는 법을 인터넷 사진 4억 장으로 배웠고, 그 뒤의 검출기들은 이 비교를 사진의 위치마다 어떻게 할지를 두고 갈라졌다.",
    "이번 장도 YOLO 장의 그림을 그대로 들고 간다. 가로세로 160픽셀에 샴고양이 한 마리와 흰 컵 하나, 그 위에 4×4 격자. 따라갈 것은 고양이 가슴이 든 cell A와, 학습 때 한 번도 본 적 없는 이름 \"샴고양이\"다. 이름 화살표를 직접 돌려 사진의 어느 cell이 밝아지는지 보면서, CLIP의 contrastive learning부터 칭화대 Guiguang Ding 교수 연구실의 YOLOE가 그 계산을 쓸 때 합성곱 하나로 접어 넣는 방법까지 같이 따라가 보자.",
    "다 읽고 나면 세 가지가 분명해질 것이다. 처음 듣는 이름이 어떻게 벡터가 되는지, 그 벡터가 cell A에서 어떻게 점수를 받는지, 그리고 그 계산이 쓸 때 왜 YOLO의 평범한 1×1 합성곱 하나로 접히는지. 이름을 사진과 미리 섞는 YOLO-World와 Grounding DINO는 마지막 절에서 나란히 놓는다.",
  ],
};

/** Bridges to the next section, in the same voice. */
export const ovBridge: Record<string, string> = {
  closed: "이름을 받는 즉시 방향을 계산해 줄 무언가가 필요하다. 그 방향이 cell의 특징과 내적해서 뜻이 있으려면 사진과 글이 같은 공간에 있어야 한다. CLIP은 사진과 설명글의 짝만으로 그걸 어떻게 배웠을까?",
  clip: "학습이 끝나면 text encoder는 아무 글이나 받아 벡터를 낸다. \"샴고양이\"도 글이다. 이름 화살표와 사진 화살표를 견주면 무엇이 나올까?",
  zeroshot: "후보 box마다 image encoder를 다시 돌리면 사진 한 장에 encoder를 수천 번 돌려야 한다. 검출기가 cell마다 이름과 견줄 벡터를 한 번에 내게 할 수는 없을까?",
  region: "지금 쓰는 이름 화살표는 CLIP이 사진 전체와 글을 맞추며 만든 것이라, 검출기의 cell과는 한 번도 맞춰진 적이 없다. 그 어긋남을 줄이면 정확도가 오를 텐데, 쓸 때의 계산을 하나도 늘리지 않고 그렇게 할 수 있을까?",
  fold: "글로 이름을 대는 건 prompt의 한 가지일 뿐이다. 말로 설명하기 어려운 물건은 손가락으로 가리키고 싶고, 아무것도 주지 않고 보이는 걸 다 찾으라고 할 때도 있다. 그때 이름 화살표 자리에는 무엇이 들어갈까?",
  prompts: "YOLOE는 쓸 때 이름을 사진과 섞지 않는 쪽을 골랐다. 그 전의 검출기들은 반대로 이름을 사진의 특징과 일찍 섞었다. 섞으면 무엇을 얻고 무엇을 잃을까?",
  fusion: "여기까지의 모델은 글로 받은 이름을 사진의 위치와 견주어 \"어디에 있나\"에 답하고 끝났다. 찾은 컵을 로봇 팔로 집어 옮기려면, 사진과 글을 함께 읽는 모델은 무엇을 출력해야 할까? 그 답대로 팔이 움직이면 사진이 바뀌고, 바뀐 사진이 다시 다음 입력이 된다.",
};
