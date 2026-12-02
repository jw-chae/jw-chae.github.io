/** The stochastic-process chapter's opening in the user's voice, and every label drawn on its canvases. */

export const stoIntro = {
  sub: "diffusion 모델, score-based 모델, SGD를 다루는 이론 논문이 모두 같은 언어로 쓰여 있다. 입자 하나는 제멋대로 튀지만, 입자 천 개가 만드는 구름은 놀라울 만큼 정확한 규칙을 따른다. 직선 위의 입자들을 동전 던지기에서 출발시켜, 아무 정보 없는 잡음에서 원하는 분포로 내려앉히는 데까지 끌고 간다.",
  title: "이야기의 시작: 꽃가루 속 알갱이는 왜 멈추지 않나",
  paragraphs: [
    "diffusion 논문을 펼치면 첫 쪽부터 dx = f(x, t)dt + g(t)dw 같은 식이 나온다. SGD가 왜 평평한 바닥을 좋아하는지 따지는 이론 논문도, posterior에서 표본을 뽑는 논문도 비슷한 식으로 시작한다. 처음 보면 dw가 대체 뭔지, 왜 미분 규칙이 갑자기 달라지는지 막막한데, 핵심 아이디어는 생각보다 단순하다. 입자 하나가 어디로 갈지는 모르지만, 입자 수천 개가 만드는 구름의 모양은 정확하게 계산할 수 있다는 것이다.",
    "이야기는 1827년 여름에 시작한다. 식물학자 Robert Brown이 현미경으로 물에 띄운 꽃가루를 보다가, 꽃가루에서 나온 작은 알갱이들이 쉬지 않고 떨리는 걸 발견했다. 왜 떠는지는 78년 동안 수수께끼였다. 1905년 Einstein이 답을 냈다. 보이지 않는 물 분자들이 사방에서 알갱이를 두드리고, 그 두드림이 쌓이면 알갱이가 움직인 거리의 제곱이 평균적으로 시간에 비례해 커진다는 것이다. 몇 년 뒤 Perrin이 이 예측을 정밀하게 재서 확인했고, 물질이 띄엄띄엄한 알갱이로 되어 있다는 걸 보인 공로로 1926년 노벨 물리학상을 받았다.",
    "그 뒤 수학자들이 이 떨림을 계산할 수 있는 언어로 다듬었다. Markov는 다음 상태가 지금 상태에만 달린 과정을, Wiener는 떨림 그 자체를 엄밀한 대상으로 세웠고, Itô는 그 위에서 미분하는 법을 만들었다. Fokker와 Planck는 구름 전체가 따르는 방정식을 썼다. 그리고 2021년 Song 등은 이 도구들로 diffusion 모델을 다시 썼다. 잡음을 섞는 과정을 거꾸로 돌리는 데 필요한 건 딱 하나, score뿐이라는 1982년 Anderson의 결과를 가져와서.",
    "이번 장에서는 직선 위의 입자 구름 하나를 끝까지 따라간다. 목표는 −1 근처에 30%, +1 근처에 70%가 모인 봉우리 두 개짜리 분포다. 세 자리 사이를 뛰는 입자에서 출발해 동전 걷기, Brownian motion, SDE, Itô의 미분, Fokker–Planck를 차례로 거치고, 마지막에는 순수한 잡음에서 출발한 입자들이 정확히 30 대 70으로 두 봉우리에 내려앉게 만든다. 이 장이 끝날 때쯤이면 diffusion 논문의 첫 쪽이 왜 그렇게 생겼는지가 꽤 자연스럽게 들어올 것이다.",
  ],
};

/** Every label drawn on the stochastic-process canvases. */
export const stoFig = {
  chain: {
    spots: ["−1", "0", "+1"], from: ["−1에서", "0에서", "+1에서"], to: ["−1", "0", "+1"],
    barsNote: "입자 비율 (점선: 오래 지난 뒤)", rows: "다음 자리를 정하는 확률 (한 줄이 한 자리)", hint: "칸 경계를 끌어 보자",
    step: "step", pi: "오래 지난 뒤 π:", lam: "λ₂ =", one: "한 step", play: "재생", pause: "멈춤", start: "출발", restore: "처음 규칙으로",
  },
  mix: {
    xl: "step n", yl: "π까지 거리 (로그 눈금)", fromL: "−1에서 출발", fromR: "+1에서 출발", ref: "점선: λ₂ⁿ과 같은 기울기",
    piHead: "이 규칙의 π", spots: ["−1", "0", "+1"], ratio: "π(+1) ÷ π(−1) =", half: "거리가 절반이 되는 데", steps: "step",
    leave: "양 끝에서 가운데로 나갈 확률 ℓ",
  },
  fan: {
    straight: "한쪽으로만 걸으면", hint: "끌어서 n 바꾸기", xl: "걸음 수 n", spread: "흩어진 폭(표준편차)",
    n: "걸음 수 n", play: "재생", pause: "멈춤",
  },
  drift: {
    xl: "걸음 수 n", meanLine: "쏠림 (2p − 1)n", at: "n = 400에서", lean: "쏠림", spread: "흩어진 폭",
    cross: "점선 n* 왼쪽에서는 흩어짐이, 오른쪽에서는 쏠림이 더 크다. 쏠림은 n으로, 흩어짐은 √n으로 크기 때문이다.",
    none: "p = 0.5면 쏠림이 없어 흩어짐만 남는다.", later: "쏠림이 400걸음 안에는 흩어짐을 못 따라잡는다. 그래도 언젠가는 이긴다.",
    p: "앞면 확률 p",
  },
  limit: {
    xl: "시각 t", stepSize: "한 걸음 크기", end: "t = 1에서 흩어진 폭", slope: "한 걸음의 기울기 |Δx/Δt| =",
    noteRoot: "쪼갤수록 길은 거칠어지는데 t = 1의 폭은 1 근처에 그대로다. 기울기는 √n으로 끝없이 커진다.",
    noteLin: "쪼갤수록 입자들이 0에 얼어붙는다. 폭이 1/√n로 줄기 때문이다.",
    size: "한 걸음 크기", pieces: "조각 수 n",
  },
  qv: {
    pathB: "Brownian 길과 n조각 꺾은선", pathS: "매끈한 곡선과 n조각 꺾은선", sumHead: "Σ(ΔX)²를 t까지 누적", diag: "y = t",
    noteB: "조각을 늘리면 제곱의 합은 t에 붙고, 절댓값의 합은 √n으로 끝없이 커진다.",
    noteS: "매끈한 곡선은 절댓값의 합이 길이로 수렴하고, 제곱의 합은 0으로 간다.",
    which: "길", b: "Brownian", s: "매끈한 곡선", pieces: "조각 수 n",
  },
  ou: {
    hint: "출발점을 위아래로 끌어 보자", atEnd: "t = 4의 입자", step: "한 step (Δt = 0.01):", driftPart: "당김 −θxΔt", noisePart: "떨림 폭 g√Δt",
    stat: "멈추는 폭", sim: "입자 300개", mean: "t = 4의 평균", theta: "당기는 세기 θ", g: "떨림 세기 g",
  },
  fwd: {
    hint: "끌어서 t 바꾸기", neg: "x < 0인 입자", exact: "식:", tv: "N(0, 1)까지 거리", play: "재생", pause: "멈춤",
    data: "데이터 (−1 : +1)", datas: ["30 : 70", "70 : 30"],
  },
  taylor: {
    one: "출발점 X = 1에서 한 step", lin: "접선 몫 2XΔX", curv: "곡률 몫 (ΔX)²",
    noteB: "한 step에서는 곡률 몫이 하찮다. 걸음 수를 늘리면 더 하찮아진다.",
    noteS: "매끈한 걸음에서는 곡률 몫이 Δt²라 아예 보이지 않는다.",
    sums: "1초 동안 누적: X² − 1 = 접선 몫 합 + 곡률 몫 합", linSum: "접선 몫 합", curvSum: "곡률 몫 합", actual: "실제 X² − 1",
    which: "걸음", b: "Brownian ±√Δt", s: "매끈한 0.9Δt", again: "다시 뽑기", steps: "1초의 걸음 수",
  },
  itoMean: {
    names: ["x²", "cos x", "eˣ"], at: "평균 E φ(gW_t),", sim: "입자 2,000개", ito: "Itô 공식", naive: "보통 chain rule",
    notes: [
      "φ'' = 2라 매 순간 g²씩 더해진다. 보통 chain rule은 0에 머문다고 한다.",
      "φ''이 음수인 곳이 많아 평균이 내려간다. e^(−g²t/2)를 따라간다.",
      "φ'' = φ라 평균이 스스로를 키운다. e^(g²t/2)를 따라간다. 꼬리가 길어 입자 평균이 흔들린다.",
    ],
    g: "떨림 세기 g",
  },
  flow: {
    peak: "꼭대기", rate: "∂p/∂t: 밀도가 지금 변하는 방향", driftTerm: "drift 몫 −∂(fp)/∂x", diffTerm: "diffusion 몫 (g²/2)∂²p/∂x²", sum: "둘의 합",
    notes: [
      "drift만: 봉우리가 0 쪽으로 밀려가며 좁아진다. 주황이 +인 쪽으로 밀도가 이동한다.",
      "diffusion만: 봉우리 꼭대기는 깎이고(−) 옆구리는 채워진다(+). 곡률 그대로다.",
      "둘 다: 두 몫이 더해져 N(0, 1)로 간다.",
    ],
    which: "켜는 몫", modes: ["drift만", "diffusion만", "둘 다"], play: "재생", pause: "멈춤",
  },
  stat: {
    topHead: "결국 멈추는 밀도", botHead: "밀도가 p일 때 x를 지나는 흐름", ps: "멈추는 밀도 (p의 2/g² 제곱)", p: "목표 p",
    leftShare: "왼쪽 봉우리 몫", fDrift: "drift가 미는 흐름 f·p", fDiff: "diffusion이 펴는 흐름", fNet: "알짜 흐름 J",
    balanced: "g = √2: 두 흐름이 모든 곳에서 정확히 맞서 알짜 흐름이 0이다. p가 그대로 멈춘다.",
    sharpen: "g가 작다: 미는 흐름이 이겨 알짜 흐름이 봉우리를 향한다. 큰 봉우리가 더 커진다.",
    flatten: "g가 크다: 펴는 흐름이 이겨 알짜 흐름이 봉우리를 떠난다. 분포가 평평해진다.",
    balancedShort: "g = √2: 알짜 흐름 0, p 그대로", sharpenShort: "g < √2: 봉우리 쪽으로 쏠림", flattenShort: "g > √2: 평평해짐",
    g: "떨림 세기 g",
  },
  lang: {
    strip: "입자 160개", left: "왼쪽", right: "오른쪽", target: "목표 30%", targetR: "목표 70%", time: "흐른 시간", spread: "오른쪽 봉우리 폭", want: "목표",
    noteOn: "봉우리 안의 모양은 금방 맞는다. 왼쪽 몫은 출발 때 골짜기 왼쪽에 있던 비율에서 좀처럼 내려오지 않는다.",
    noteOff: "잡음을 끄면 score만 따라 오르는 gradient ascent다. 입자들이 꼭대기 두 점에 모여 폭이 0이 된다.",
    noteBig: "ε가 크면 빨리 움직이는 대신 봉우리가 뚱뚱해진다.",
    play: "재생", pause: "멈춤", reset: "처음부터", noise: "잡음", on: "켬", off: "끔", eps: "step 크기 ε",
  },
  sep: {
    distAt: "분포", xl: "시간 (로그 눈금)", curveHead: "골짜기 왼쪽 몫", goal: "목표", hint: "끌어서 시간 바꾸기",
    gap: "봉우리 사이", half: "목표까지 절반:", steps: "ε = 0.005 step으로", never: "목표까지 절반도 못 온다",
    sep: "봉우리 사이 거리 2m",
  },
  sgld: {
    post: "posterior N(ȳ, 1/100)", histSgld: "SGLD 사슬 400개의 θ", histSgd: "SGD 사슬 400개의 θ", spread: "흩어진 폭", want: "posterior",
    perStep: "한 step의 잡음 (분산)", gradNoise: "미니배치 gradient 잡음 ε²V", injNoise: "넣은 잡음 2ε", ratio: "미니배치 잡음 ÷ 넣은 잡음 =",
    which: "방법", eps: "step 크기 ε",
  },
  rev: {
    dir: "t = 3에서 0으로 거꾸로", hint: "끌어서 t 바꾸기", left: "골짜기 왼쪽에 도착", goal: "목표", lang: "07절 Langevin은 600 step 뒤 44%",
    play: "재생", pause: "멈춤", how: "걷는 법", sde: "reverse SDE", ode: "probability flow ODE",
  },
  field: {
    hint: "점을 끌어 보자", share: "왼쪽 봉우리에서 왔을 몫", avg: "이 시각 입자 1,000개의 r 평균",
    toLeft: "r = 100%: 왼쪽으로 간다", undecided: "r = 30%: 원래 비율 그대로", toRight: "r = 0%: 오른쪽으로 간다",
    toLeftShort: "r 100%", undecidedShort: "r 30%", toRightShort: "r 0%",
    note: "화살표는 그 점의 score다. 큰 t에서는 그냥 0 쪽을 가리키고, 작은 t에서는 가까운 봉우리를 가리킨다.",
  },
};
