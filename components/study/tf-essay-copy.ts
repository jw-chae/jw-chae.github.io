import type { StudySection } from "./chapters";

/** Transformer sections rewritten as essays: narration between full-width figures. Overlaid on the older section text by id. */
export const tfEssay: Record<string, Partial<StudySection>> = {
  hand: {
    takeaway: "번역문은 왼쪽부터 쓰지만 원문은 필요한 위치를 골라 읽는다. 쓰는 쪽(decoder)과 읽는 쪽(encoder)이 따로 있다.",
    essay: [
      {
        p: [
          "Transformer는 번역 모델로 처음 제안됐다(Vaswani et al., 2017). 그래서 구조를 보기 전에 짧은 문장 하나를 직접 번역해 본다. 영어 I love cats를 한국어 \"나는 고양이를 사랑한다\"로 옮긴다.",
          "아래에서 한국어 칸을 왼쪽부터 채운다. 칸마다 영어의 어느 단어를 읽어야 그 칸을 쓸 수 있는지 눌러 보라.",
        ],
        fig: "hand:fig",
      },
      {
        p: [
          "쓰는 순서와 읽는 순서가 다르다. 한국어는 첫째, 둘째, 셋째 칸을 차례로 채웠지만 영어는 첫째, 셋째, 둘째 단어 순서로 읽었다. 그래서 선이 서로 엇갈린다.",
          "번역 모델에서 원문을 읽어 표현을 만드는 쪽을 encoder, 번역문을 한 토큰씩 쓰는 쪽을 decoder라 한다. decoder는 한 칸을 쓸 때마다 원문의 어느 위치든 다시 읽을 수 있어야 한다.",
          "문제는 번역기가 둘째 칸을 채우기 전에는 \"고양이를\"이라는 말을 아직 모른다는 점이다. 쓸 말을 모르는 채로 어디를 읽을지부터 정해야 한다. 다음 절이 그 계산, attention이다.",
        ],
      },
    ],
    fine: ["한국어는 띄어쓰기 단위로 나눴다. 실제 모델은 더 작은 subword 토큰으로 나눈다."],
  },

  twohead: {
    takeaway: "attention 하나는 weight 한 세트라 두 단서를 따로 가져오기 어렵다. head를 여럿 두면 각자 다른 곳을 읽고, 출력을 이어 붙여 함께 쓴다.",
    essay: [
      {
        p: [
          "한국어는 명사 뒤에 조사를 붙인다. I love cats는 \"고양이를\"이고 I talk to cats는 \"고양이에게\"다. \"를\"인지 \"에게\"인지는 cats가 아니라 동사가 정한다.",
          "그런데 02절의 attention은 weight가 cats 한 곳에 몰려 있었다. 아래 그림에서 head 2를 끈 채로 동사를 바꿔 보라. 그다음 head 2를 켜고 다시 바꿔 보라.",
        ],
        fig: "twohead:fig",
      },
      {
        p: [
          "head 1만 있으면 동사를 바꿔도 확률이 48:48에서 움직이지 않는다. attention weight는 합이 1이라서 cats를 많이 읽을수록 동사는 덜 읽게 되고, 가중합한 출력에는 어느 성분이 어느 단어에서 왔는지가 남지 않는다.",
          "head 2를 켜면 Q, K, V를 만드는 가중치가 따로 있는 attention이 하나 더 생긴다. head 2의 Q는 동사의 K 쪽을 향해 있어서 동사에 weight 0.83을 준다. 두 head의 출력을 이어 붙이면(concatenate) 다음 layer는 cats의 정보와 동사의 정보를 함께 받는다.",
          "이제 동사를 바꾸면 head 2의 출력만 바뀌고, \"고양이를\" 97.5%와 \"고양이에게\" 97.5%가 자리를 바꾼다. 이것이 multi-head attention이다. 두 head의 Q도 끌어서 돌려 볼 수 있다.",
          "어느 head가 무엇을 볼지 정해 주는 사람은 없다. head마다 가중치가 서로 다른 초기값에서 출발해 따로 학습될 뿐이다. 학습된 모델에는 특정한 관계를 주로 보는 head도 있고, 여러 가지를 섞어 보는 head도 있다.",
        ],
      },
    ],
    fine: [
      "두 head의 Q, K, V와 출력을 logit으로 바꾸는 가중치는 그림이 성립하도록 손으로 정했다.",
      "실제 모델은 이어 붙인 출력에 행렬 W_O를 곱해 다음 계산으로 넘긴다. 여기서는 그 대신 logit을 바로 계산했다.",
    ],
  },

  learn: {
    takeaway: "데이터에 있는 정답은 다음 말뿐이다. 그 cross-entropy loss의 gradient가 logit을 내는 가중치와 attention score를 함께 고친다.",
    essay: [
      {
        p: [
          "02절의 번역기는 이미 학습을 마친 상태였다. 학습 데이터에 있는 정답은 \"다음 말은 고양이를\"뿐이고, \"cats에 attention weight 0.79를 줘라\" 같은 정답은 어디에도 없다.",
          "그런데도 weight가 cats로 가는 것은 계산 전체가 미분 가능한 한 줄로 이어져 있기 때문이다. attention weight가 출력 벡터를 정하고, 출력 벡터가 후보의 logit을 정한다. 정답에 준 확률이 낮을수록 cross-entropy loss가 크다. 이 loss의 gradient를 끝에서부터 거꾸로 보내면(backpropagation) logit을 내는 가중치와 attention score가 함께 고쳐진다. 재생을 눌러 보라.",
        ],
        fig: "learn:fig",
      },
      {
        p: [
          "처음에는 세 단어의 weight가 0.33씩이고 후보 넷의 확률도 25%씩이다. 학습이 시작되면 정답의 확률이 먼저 오르고 weight는 조금 늦게 따라온다. 출력 쪽이 읽어 온 벡터를 쓰는 법을 배워야, 무엇을 더 읽으면 loss가 줄어드는지가 gradient에 드러나기 때문이다. 20 step에 cats의 weight는 0.83, 120 step에 0.95가 된다.",
          "왜 하필 cats인가. 이 그림은 문장 쌍 두 개로 학습했다. I love cats는 \"고양이를\", I love dogs는 \"개를\"이다. 두 문장에서 I와 love의 V는 같고 셋째 단어의 V만 다르다. 두 정답을 다 맞히려면 셋째 단어를 읽을 수밖에 없다.",
          "학습이 끝난 뒤 실제로 번역할 때는 정답이 없으므로 loss도 gradient도 없다. 확률이 가장 높은 후보를 쓰고, 방금 쓴 말을 입력에 붙여 다음 칸으로 넘어간다.",
        ],
      },
    ],
    fine: [
      "학습시킨 것은 세 단어의 attention score와 logit을 내는 행렬뿐이다. V는 02절의 값으로 고정했다.",
      "gradient descent의 learning rate는 0.6이고, 두 문장 쌍의 loss 평균을 줄였다.",
    ],
  },

  rnn: {
    takeaway: "RNN의 hidden state도 단어 벡터의 가중합이지만 weight를 거리가 정한다. attention은 weight를 Q와 K가 정하므로 먼 단어도 바로 읽는다.",
    formula: "h_t = \\lambda\\, h_{t-1} + (1-\\lambda)\\, x_t\nw^{\\mathrm{RNN}}_t \\propto \\lambda^{\\,T-t} \\qquad \\text{vs.} \\qquad w^{\\mathrm{attn}}_t = \\mathrm{softmax}_t(q\\cdot k_t)",
    symbols: [
      "h_t: t번째 단어까지 읽은 hidden state",
      "λ: 이전 상태를 남기는 비율. 그림의 슬라이더",
      "w^RNN_t: 끝에서 T−t칸 앞 단어의 weight. λ^{T−t}에 비례하고 거리만으로 정해진다",
      "softmax(q·k_t): attention weight. 내용으로 정해진다",
    ],
    essay: [
      {
        p: [
          "Transformer 이전, 문장을 다루던 주된 신경망은 RNN이었다. RNN은 단어를 하나씩 읽으면서 hidden state라는 벡터 하나를 갱신한다. 가장 단순하게 쓰면 h_t = λ h_{t−1} + (1−λ) x_t다. 새 단어가 들어올 때마다 이전 상태에 λ를 곱하고 새 단어를 섞는다.",
          "이 식을 풀어 쓰면 마지막 hidden state도 단어 벡터들의 가중합이 된다. 다만 weight를 내용이 아니라 거리가 정한다. 끝에서 k칸 앞의 단어는 λ^k에 비례하는 weight를 받는다. 아래에서 cats 뒤에 단어를 붙여 보라.",
        ],
        fig: "rnn:fig",
      },
      {
        p: [
          "cats 뒤에 단어가 하나 붙을 때마다 RNN에서 cats의 weight는 λ배 이상으로 줄어든다. λ가 0.8이면 바로 뒤에서 0.41이던 weight가 일곱 단어 뒤에는 0.05다. attention에서 cats의 weight는 Q와 cats의 K가 정하므로 cats가 몇 칸 앞에 있는지와 상관이 없다. 단어가 늘면 softmax를 나눠 갖는 후보가 늘어 0.79에서 0.58로 조금 줄어들 뿐이다.",
          "계산 순서도 다르다. RNN은 h_t를 구하려면 h_{t−1}이 있어야 하므로 단어 수만큼 차례로 계산한다. attention은 모든 위치의 score를 행렬 곱 한 번으로 동시에 구한다. 긴 문장에서 학습이 빨라진 이유가 이것이다.",
          "2014년 Bahdanau 등은 RNN 번역기에 attention을 보조 장치로 붙였다. 2017년 Transformer는 RNN을 빼고 attention만 남겼다. 그러면 단어마다의 벡터를 처음부터 다시 만들어야 한다. 다음 절이 그 첫 단계다.",
        ],
      },
    ],
    fine: [
      "RNN을 선형 점화식 하나로 단순화했다. 실제 RNN과 LSTM은 비선형 함수와 gate를 거치지만, 먼 단어의 정보가 여러 단계를 거쳐야 전해진다는 점은 같다.",
      "두 weight 모두 합이 1이 되도록 나눠서 그렸다. cats 뒤에 붙는 단어들의 K는 그림을 위해 손으로 정했다.",
    ],
  },

  embed: {
    takeaway: "토큰은 id로 embedding table의 한 행을 꺼내 벡터가 된다. 학습이 끝나면 비슷하게 쓰이는 토큰의 행이 비슷한 방향을 가리킨다.",
    essay: [
      {
        p: [
          "attention은 벡터끼리의 내적으로 움직인다. 그러면 cats라는 글자는 어떻게 벡터가 되나. 먼저 vocabulary에서 번호(token id)를 찾고, embedding table에서 그 번호의 행을 꺼낸다. 이 행이 그 토큰의 embedding이다. 곱하거나 더하는 계산은 없고 꺼내기만 한다.",
          "아래 표는 토큰 여덟 개에 숫자 두 개짜리 행을 둔 embedding table이다. 행 하나가 평면 위의 화살표 하나다. 표의 행을 눌러 두 단어를 고르면 둘의 cosine similarity가 나온다. 화살표 끝을 끌면 표의 숫자가 함께 바뀐다.",
        ],
        fig: "embed:fig",
      },
      {
        p: [
          "cats와 dogs는 거의 같은 방향을 가리켜서 cosine similarity가 0.94이고, cats와 apples는 직교해서 0이다. 이 값을 정해 준 사람은 없다. table은 무작위 값에서 출발해 loss의 gradient로 고쳐진다. I love cats와 I love dogs처럼 같은 자리에 쓰이는 단어는 다음 말을 맞히는 데 거의 같은 방식으로 쓰여야 하므로, 학습이 끝나면 비슷한 방향의 행을 갖게 된다.",
          "2017년 Transformer는 약 3만 7천 개의 subword 토큰에 행마다 512개의 숫자를 두었다. 원문과 번역문이 같은 table을 쓰고, 출력층의 후보 벡터로도 같은 행렬을 다시 쓴다(weight tying).",
          "embedding은 토큰 하나만 보고 꺼낸 값이라 문맥을 모른다. I love cats의 cats와 I chase cats의 cats는 같은 행이다. 문맥이 벡터에 들어가려면, 꺼낸 벡터들이 같은 문장 안에서 서로를 읽어야 한다.",
        ],
      },
    ],
    fine: ["표의 숫자는 그림을 위해 손으로 정했다."],
  },

  attention: {
    takeaway: "self-attention에서는 같은 문장의 토큰마다 동시에 query가 되어 문장 전체를 읽고, 읽어 온 가중합을 자기 벡터에 더한다.",
    essay: [
      {
        p: [
          "02절에서는 번역문의 한 칸이 원문을 읽었다. 같은 계산을 한 문장 안에서도 한다. 문장의 토큰마다 Q, K, V를 만들고, 토큰 하나하나가 query가 되어 문장 전체를 읽는다. 이것이 self-attention이다. 여기서는 행렬 없이 embedding x를 그대로 Q, K, V로 쓴다.",
          "query를 고르면 그 토큰이 세 단어의 V를 weight대로 가중합한 화살표가 자기 벡터 끝에 이어 붙는다. 읽어 온 것을 덮어쓰지 않고 더하는 이 연결을 residual connection이라 한다. 모두를 누르면 세 토큰이 동시에 움직인다.",
        ],
        fig: "attention:fig",
      },
      {
        p: [
          "오른쪽 표가 attention matrix다. 행은 읽는 토큰, 열은 읽히는 토큰이고 행마다 합이 1이다. 세 행은 서로를 기다리지 않으므로 행렬 곱 한 번으로 동시에 계산된다.",
          "대각선이 진하다. I는 자기 자신에 0.67, cats는 0.68을 준다. x를 그대로 Q와 K로 쓰면 자기 자신과의 내적 ‖x‖²가 대개 가장 크기 때문이다. 이래서는 다른 토큰을 거의 읽지 못한다. 무엇을 찾을지(Q)와 어떻게 찾아질지(K)를 따로 정하려면 x에 행렬을 곱해야 한다.",
        ],
      },
    ],
    fine: ["W_Q, W_K, W_V를 단위행렬로 두었고 √d 나누기를 뺐다."],
  },

  heads: {
    takeaway: "x에 행렬 W_Q, W_K, W_V를 곱해 Q, K, V를 만든다. 읽는 법은 이 행렬에 저장되고, head를 나눠도 parameter 수는 그대로다.",
    essay: [
      {
        p: [
          "행렬을 곱한다는 것은 평면 전체를 한 번에 옮기는 것이다. 2×2 행렬의 두 열은 기저 벡터 (1, 0)과 (0, 1)이 옮겨 가는 자리이고, 나머지 모든 점은 그 두 열의 조합으로 따라간다.",
          "그림이 화면에 들어오면 평면이 단위행렬에서 W_Q로 옮겨 간다. 슬라이더로 다시 돌려 볼 수 있다. 이 W_Q는 평면을 90도 돌리고 두 배로 늘린다. cats의 Q는 cats의 K에서 벗어나 love의 K 쪽으로 돌아간다. 초록과 빨강 화살표 끝을 끌면 W_Q의 두 열을 직접 바꿀 수 있다.",
        ],
        fig: "heads:map",
      },
      {
        p: [
          "W_Q 하나만 바꿨는데 cats가 가장 많이 읽는 곳이 자기 자신(0.68)에서 love(0.72)로 옮겨 갔다. 실제 모델에서는 W_Q, W_K, W_V가 모두 따로 있고 무작위 값에서 출발해 학습된다. 읽는 법은 특정 문장이 아니라 이 행렬에 저장되므로, 처음 보는 문장에도 같은 행렬을 곱해 읽는다.",
          "head가 여럿이면 head마다 이 세 행렬이 따로 있다. 그러면 계산이 head 수만큼 늘어날까. 2017년 Transformer는 숫자 512개짜리 벡터를 head 수만큼 나눠 쓴다. head 수를 바꿔 보라.",
        ],
        fig: "heads:split",
      },
      {
        p: [
          "head가 8개면 head 하나는 64차원에서 Q와 K를 비교한다. W_Q, W_K, W_V의 parameter는 head 수와 상관없이 786,432개이고, 두 토큰 사이의 score를 내는 곱셈도 모두 합쳐 512번이다. 큰 attention 한 번을 작은 attention 여러 번으로 바꾼 것이고, 대가는 head 하나가 쓰는 차원이 작아지는 것이다. head들의 출력을 이어 붙인 512개에 행렬 W_O를 곱해 다음 계산으로 넘긴다.",
        ],
      },
    ],
    fine: ["그림에서는 W_K와 W_V를 단위행렬로 두고 W_Q만 바꿨다."],
  },

  order: {
    takeaway: "attention은 내적과 가중합뿐이라 위치를 모른다. 위치마다 정해진 벡터를 embedding에 더해야 순서가 구별된다.",
    essay: [
      {
        p: [
          "08절까지의 계산 어디에도 cats가 몇 번째 자리에 있는지는 들어가지 않았다. 그러면 단어는 같고 순서만 다른 두 문장, Dogs chase cats와 Cats chase dogs는 어떻게 될까. 아래 그림은 두 문장을 08절의 head로 읽은 출력이다. positional encoding을 켜고 꺼 보라.",
        ],
        fig: "order:fig",
      },
      {
        p: [
          "positional encoding을 끄면 두 문장에서 같은 단어의 출력이 정확히 같은 점에 놓인다. 쫓는 쪽과 쫓기는 쪽이 바뀌었는데 dogs의 벡터는 그대로다. attention은 입력 순서를 바꾸면 출력도 같은 순서로 바뀔 뿐인 permutation equivariant 연산이기 때문이다.",
          "해결은 위치마다 정해진 벡터 PE(p)를 embedding에 더하는 것이다. 켜 보면 dogs와 cats의 출력이 두 문장 사이에서 각각 1.74, 1.33만큼 떨어진다. 두 문장 모두 가운데 자리를 지킨 chase는 0.17만 움직인다. 같은 단어도 놓인 자리에 따라 다른 벡터가 된다.",
        ],
      },
    ],
    fine: ["PE는 숫자 두 개짜리 sinusoid를 썼다."],
  },

  posenc: {
    takeaway: "sinusoidal positional encoding은 속도가 다른 회전 여러 개의 좌표를 모은 것이다. 위치마다 다르고, 두 위치의 내적은 거리에만 달려 있다.",
    essay: [
      {
        p: [
          "자리마다 더할 벡터에는 어떤 숫자를 넣어야 할까. 첫째 자리에 1, 둘째 자리에 2를 넣으면 긴 문장에서 숫자가 끝없이 커져 embedding을 덮어 버린다. Transformer는 크기가 일정한 벡터를 쓴다.",
          "차원 두 개를 한 쌍으로 묶어 바늘 하나로 본다. 위치 p에서 i번째 바늘은 각도 p/10000^{2i/d}만큼 돌아가 있고, 그 끝의 (sin, cos) 좌표가 PE의 두 숫자다. 앞쪽 바늘은 빠르게, 뒤쪽 바늘은 아주 느리게 돈다. 재생을 눌러 보라.",
        ],
        fig: "posenc:fig",
      },
      {
        p: [
          "가운데 줄무늬는 위치 0부터 50까지의 PE를 늘어놓은 것이다. 빠른 바늘의 차원은 촘촘하게, 느린 바늘의 차원은 천천히 바뀐다. 모든 위치가 서로 다른 무늬를 갖고, 숫자의 크기는 늘 −1과 1 사이다.",
          "아래 곡선은 위치 p의 PE와 다른 위치들의 PE의 내적이다. p에서 가장 높고, 멀어지면 대체로 낮아진다. 위치를 옮겨도 곡선은 모양 그대로 따라 움직이고, 바로 옆 위치와의 값은 어디서나 0.94다. 두 PE의 내적이 위치의 차이에만 달려 있기 때문이다. 논문은 이 성질 덕분에 모델이 상대적인 위치를 쉽게 배울 수 있으리라고 보았고, 위치마다 벡터를 학습시키는 방식도 거의 같은 결과를 냈다고 적었다.",
        ],
      },
    ],
    fine: ["그림은 d = 16으로 그렸다. 2017년 Transformer는 d = 512다. 곡선은 내적을 d/2로 나눈 값이다."],
  },

  block: {
    takeaway: "블록 하나는 attention과 MLP 두 단계이고, 둘 다 결과를 residual로 더한다. attention은 토큰 사이에서 정보를 옮기고, MLP는 토큰 하나 안에서 그 정보를 조합한다.",
    essay: [
      {
        p: [
          "Transformer는 attention 하나로 끝나지 않는다. 블록을 여러 layer 쌓고, 블록 하나는 두 단계로 되어 있다. 먼저 토큰들이 서로를 읽고(attention), 그다음 토큰마다 혼자서 읽어 온 것을 다시 계산한다(MLP, feed-forward network라고도 한다). 두 단계 모두 결과를 덮어쓰지 않고 원래 벡터에 더한다.",
          "아래는 cats의 벡터가 블록 두 개를 지나는 길이다. 각 단계가 화살표 하나를 더한다. 연결 방식을 덮어쓰기로 바꿔 비교해 보라.",
        ],
        fig: "block:residual",
      },
      {
        p: [
          "더하는 쪽에서는 처음의 cats 벡터가 끝까지 남고 layer마다 작은 수정이 쌓인다. layer를 관통하는 이 벡터의 흐름을 residual stream이라 부른다. ResNet의 shortcut과 같은 생각이고, gradient가 깊은 layer까지 그대로 전해지는 길이기도 하다. 덮어쓰면 첫 단계에서 이미 처음 방향이 사라진다.",
          "그러면 MLP는 무엇을 계산하나. attention 출력은 V들의 가중합이라, 섞기 전에 어느 토큰에도 없던 것은 만들 수 없다. 03절의 조사를 다시 보자. 한국어의 \"에게\"는 말을 거는 대상이 생물일 때 쓰고, 생물이 아니면 \"에\"를 쓴다. 고양이에게 말을 걸지만 벽에 말을 건다. 동사와 대상이 둘 다 맞아야 하는 AND 조건이다.",
          "아래 평면의 가로축은 동사가 talk to 쪽인 정도, 세로축은 대상이 생물인 정도다. MLP의 뉴런 하나는 입력을 한 방향으로 projection해 bias를 더하고, ReLU로 음수를 0으로 자른다. 그래서 뉴런마다 평면을 직선 하나로 나누고 한쪽에서만 켜진다. 점을 끌거나 예문을 눌러 보라.",
        ],
        fig: "block:mlp",
      },
      {
        p: [
          "\"에게\" 뉴런은 방향 (1, 1)로 projection하고 bias −1.2를 더한다. 두 값이 모두 1에 가까운 오른쪽 위에서만 양수가 되어 켜지고, 조건 하나만 맞으면 꺼진다. ReLU가 AND를 만든 것이다. 켜진 뉴런은 W₂의 자기 열, 곧 자기 출력 방향을 그 값만큼 residual stream에 더한다. 2017년 Transformer의 MLP는 숫자 512개를 뉴런 2048개로 늘렸다가 다시 512개로 줄인다.",
          "마지막 부품은 LayerNorm이다. 더하기를 거듭하면 벡터의 크기가 layer마다 달라진다. attention score는 내적이라 크기가 커지면 softmax가 포화된다. 그래서 attention과 MLP에 넣기 직전에 벡터 하나의 평균을 0, 표준편차를 1로 맞춘다. 왼쪽 막대를 끌어 보라.",
        ],
        fig: "block:ln",
      },
      {
        p: [
          "막대 하나를 키워도 LayerNorm 뒤의 값은 평균 0, 표준편차 1을 유지한다. 크기 순서는 그대로이고 크기만 맞춰진다. 평균과 표준편차는 그 토큰의 벡터 안에서만 계산하므로 다른 토큰이나 다른 문장을 보지 않는다.",
          "지금 표준인 Pre-LN은 이 정규화를 attention과 MLP 앞에 두고, 2017년 원래 논문은 더한 뒤에 두었다(Post-LN). 깊게 쌓을수록 Pre-LN이 안정적으로 학습되어 바뀌었다. 블록은 들어간 모양 그대로 나오므로 몇 층이든 이어 붙일 수 있고, 2017년 Transformer는 여섯 layer를 쌓았다.",
        ],
      },
    ],
    fine: [
      "residual 그림의 화살표, MLP 뉴런의 가중치와 bias는 그림을 위해 손으로 정했다. 실제 뉴런이 이렇게 사람이 읽을 수 있는 조건 하나에 대응한다는 보장은 없다.",
      "LayerNorm이 학습하는 scale과 shift(γ, β)는 생략했다.",
    ],
  },

  mask: {
    takeaway: "학습 때는 정답 번역문 전체를 한 번에 넣고, 각 위치가 자기보다 뒤의 위치를 읽지 못하도록 attention score의 위쪽 삼각형을 −∞로 가린다.",
    essay: [
      {
        p: [
          "학습할 때 decoder에는 정답 번역문을 오른쪽으로 한 칸 민 것을 통째로 넣는다. <시작>, 나는, 고양이를, 사랑한다를 넣고, 각 위치가 그다음 말 나는, 고양이를, 사랑한다, <끝>을 맞히게 한다. 문장 하나로 문제 네 개를 동시에 푸는 셈이고, 이렇게 정답을 입력으로 넣는 방식을 teacher forcing이라 한다.",
          "문제는 decoder의 self-attention이 입력 전체를 읽을 수 있다는 점이다. mask를 끈 채로 행을 눌러 보라. 빨간 테두리는 그 위치가 맞혀야 할 정답이 들어 있는 칸이다.",
        ],
        fig: "mask:fig",
      },
      {
        p: [
          "mask가 없으면 \"나는\" 위치가 맞힐 말 \"고양이를\"이 바로 옆 칸에 있고, 그 칸에 weight 0.54를 준다. 정답을 베끼는 법을 배우면 실제 번역에서는 쓸 수 없다. 실제 번역에서는 그 칸이 아직 비어 있기 때문이다.",
          "mask를 켜면 각 행에서 자기보다 오른쪽 칸의 score를 −∞로 바꾼 뒤 softmax에 넣는다. e^{−∞} = 0이라 그 칸의 weight는 정확히 0이 되고, 남은 칸끼리 다시 합이 1이 된다. 이 causal mask 덕분에 정답 문장을 한 번에 넣어도 각 위치는 실제로 그 칸을 쓸 때 있을 말만 읽는다. GPT 같은 decoder-only 언어 모델도 같은 mask로 학습한다.",
        ],
      },
    ],
    fine: ["mask 전의 score는 그림을 위해 손으로 정했다."],
  },

  encdec: {
    takeaway: "encoder가 원문을 토큰마다의 벡터로 만들어 두면, decoder는 한 토큰을 쓸 때마다 자기가 쓴 앞부분(masked self-attention)과 원문 벡터들(cross-attention)을 읽는다.",
    essay: [
      {
        p: [
          "부품이 다 모였다. 2017년 Transformer는 encoder 블록 여섯 개와 decoder 블록 여섯 개로 되어 있다. encoder는 원문 I love cats를 블록들에 통과시켜 토큰마다 벡터 하나씩을 만든다. 이 벡터들은 번역이 끝날 때까지 그대로 둔다.",
          "decoder 블록에는 attention이 두 개 있다. 하나는 지금까지 쓴 번역문끼리 읽는 masked self-attention이고, 다른 하나는 encoder의 벡터들을 읽는 cross-attention이다. cross-attention에서 Q는 decoder 쪽에서, K와 V는 encoder 벡터에서 만든다. 02절의 계산이 바로 이것이었다. 한 칸씩 진행해 보라.",
        ],
        fig: "encdec:fig",
      },
      {
        p: [
          "<시작>에서 \"나는\"을 쓸 때는 I에 0.84, \"나는\"에서 \"고양이를\"을 쓸 때는 cats에 0.79, \"고양이를\"에서 \"사랑한다\"를 쓸 때는 love에 0.78을 준다. 01절에서 손으로 해 본 읽기 순서 1, 3, 2가 cross-attention의 weight로 나타난다. 방금 쓴 말은 decoder의 다음 입력으로 들어간다. 이것을 autoregressive generation이라 한다.",
          "이 구조의 절반씩이 이후의 모델이 됐다. encoder만 쓰면 BERT, decoder만 쓰면 GPT다. decoder만 쓰는 모델에는 cross-attention이 없고, 원문과 이어질 글을 한 줄로 이어 masked self-attention 하나로 읽는다.",
        ],
      },
    ],
    fine: ["cross-attention weight는 02절의 값과 그림을 위해 손으로 정한 값이다."],
  },

  output: {
    takeaway: "decoder의 마지막 벡터와 후보 벡터의 내적이 logit이고, softmax로 확률이 된다. cross-entropy loss를 logit으로 미분하면 확률에서 정답 여부를 뺀 값이 나온다.",
    essay: [
      {
        p: [
          "decoder의 맨 위에서 나온 벡터로 다음 말을 고른다. 후보는 vocabulary 전체, 수만 개다. 후보마다 벡터가 하나씩 있고 decoder 벡터와의 내적이 그 후보의 logit이다. 2017년 Transformer는 이 후보 벡터로 embedding table의 행을 그대로 다시 썼다. 02절의 후보 방향이 이것이다.",
          "logit을 softmax에 넣어 확률을 만들고, 정답에 준 확률의 음의 로그 −log p가 cross-entropy loss다. 정답에 25%를 주면 1.39, 50%면 0.69, 99%면 0.01이다. 아래는 후보 여섯 개에서 학습을 한 step씩 진행하는 그림이다.",
        ],
        fig: "output:fig",
      },
      {
        p: [
          "loss를 logit으로 미분하면 식이 아주 단순하다. 후보 k의 gradient는 p_k − 1[k = 정답]이다. 정답이 아닌 후보는 자기가 받은 확률만큼 logit이 내려가고, 정답은 1 − p만큼 올라간다. 그림의 화살표가 그 양이다. 처음 13.7%였던 \"고양이를\"이 한 step에 31.7%, 다섯 step에 80%가 된다.",
          "gradient는 logit에서 멈추지 않는다. 후보 벡터, decoder의 모든 블록, cross-attention의 W_Q, W_K, W_V, encoder, embedding table까지 같은 loss의 gradient가 거꾸로 전해진다(backpropagation). 04절에서 attention score가 고쳐진 것도 이 길을 통해서다.",
        ],
      },
    ],
    fine: ["logit의 처음 값은 그림을 위해 손으로 정했고, learning rate 1로 logit만 직접 고쳤다."],
  },
};

/** Canvas labels of the essay figures. */
export const tfFig = {
  hand: {
    src: "영어 원문", tgt: "한국어 번역", hand: "쓰는 칸", play: "순서대로 보기", reset: "처음부터",
    src3: ["I", "love", "cats"], tgt3: ["나는", "고양이를", "사랑한다"],
    say: {
      start: "한국어 첫 칸부터 채운다. 영어의 어느 단어를 읽을까?",
      s1: "둘째 칸이다. 이번에는 영어의 어디를 읽을까?",
      s2: "영어 셋째 단어를 읽고 한국어 둘째 칸을 채웠다. 셋째 칸은?",
      done: "다 채웠다. 쓰기는 왼쪽부터였지만 읽기는 1, 3, 2번째 단어 순서였다.",
      early: "love를 먼저 쓰면 \"나는 사랑한다\"가 되어, 무엇을 사랑하는지가 뒤로 밀린다.",
      wrong: "이 칸에 들어갈 말은 그 단어에서 나오지 않는다.",
    },
  },
  twohead: { verb: "동사", love: "love", talk: "talk to", head2: "head 2", on: "켬", off: "끔", h1: "head 1", h2: "head 2", offTag: "꺼짐", concat: "두 head의 출력을 이어 붙인 벡터", prob: "다음 말의 확률", reset: "Q 되돌리기" },
  learn: { play: "재생", pause: "멈춤", step: "학습 step", loss: "loss", pAns: "P(고양이를)", wCats: "cats의 attention weight", weights: "attention weight", probs: "후보의 확률" },
  rnn: { after: "cats 뒤 단어 수", lam: "λ", chart: "cats의 weight", seq: "RNN은 차례로 계산", par: "attention은 한 번에" },
  embed: { table: "embedding table", id: "id", word: "토큰", reset: "표 되돌리기", hint: "행을 눌러 두 단어를 고르고, 화살표 끝을 끌어 보자" },
  self: { query: "query", all: "모두", matrix: "attention matrix (행마다 합 1)", rowsum: "행: 읽는 토큰 · 열: 읽히는 토큰" },
  linmap: { qcats: "cats의 Q", matrix: "현재 W_Q", reads: "cats의 attention weight", without: "W_Q 없이:", apply: "W_Q 적용", reset: "W_Q 되돌리기", hint: "초록과 빨강 화살표 끝을 끌어 보자" },
  split: { vector: "토큰 벡터 512차원을 head 수로 나눈다", dh: "head 하나의 차원 d_h", params: "W_Q, W_K, W_V의 parameter", mults: "두 토큰의 score에 드는 곱셈", heads: "head 수" },
  order: { a: "문장 A", b: "문장 B", pos: "위치", gap: "두 문장 사이 거리", pe: "positional encoding", off: "끔", on: "켬" },
  clock: { dials: "PE의 차원 쌍마다 바늘 하나", stripes: "위치 0~50의 PE (주황 +, 파랑 −)", sim: "위치 p의 PE와 다른 위치 PE의 내적", play: "재생", pause: "멈춤", pos: "위치 p" },
  residual: { mode: "연결 방식", add: "더하기 (residual)", over: "덮어쓰기", step: "단계", steps: ["x (embedding)", "+ attention 1", "+ MLP 1", "+ attention 2", "+ MLP 2"], keep: "처음 cats 방향으로의 projection" },
  mlp: { ax: "동사가 talk to 쪽 (x₁)", ay: "대상이 생물 (x₂)", neurons: "뉴런: projection + bias, 그리고 ReLU", out: "다음 말의 조사", presets: "예문", pre: ["talk to cats", "love cats", "talk to walls"], n: ["에게 뉴런", "에 뉴런", "를 뉴런"], parts: ["에게", "에", "를"] },
  ln: { before: "LayerNorm 전", after: "LayerNorm 후", mean: "평균", sd: "표준편차", hint: "왼쪽 막대 끝을 위아래로 끌어 보자", reset: "되돌리기" },
  mask: { mask: "causal mask", on: "켬", off: "끔", rows: ["<시작>", "나는", "고양이를", "사랑한다"], answers: ["나는", "고양이를", "사랑한다", "<끝>"], reader: "읽는 위치", read: "읽히는 위치", answer: "맞힐 말", leak: "정답 칸의 weight", cheat: "맞힐 말을 보고 베낄 수 있다", fair: "아직 쓰지 않은 말은 읽지 못한다" },
  encdec: { enc: "encoder × 6", dec: "decoder × 6", src: ["I", "love", "cats"], start: "<시작>", out: ["나는", "고양이를", "사랑한다"], next: "다음 칸", reset: "처음부터", cross: "cross-attention weight", memory: "encoder 출력", done: "다음은 <끝>" },
  output: { cands: ["고양이를", "개를", "사랑한다", "나는", "고양이에게", "<끝>"], logit: "logit (화살표: 한 step의 이동 −(p − y))", prob: "확률", gradNote: "초록이 정답이다. 정답의 logit은 1 − p만큼 오르고 나머지는 p만큼 내려간다.", step: "한 step 학습", reset: "처음으로", loss: "loss", steps: "학습 step" },
};
