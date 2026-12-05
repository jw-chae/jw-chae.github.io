/** Every word drawn on the generalization chapter's canvases and controls. */
export const boundFig = {
  spicy: "매운맛",
  mild: "순한맛",
  axisX: "x₁ 국물이 붉은 정도",
  axisY: "x₂ 고추기름",
  gapLine: {
    hint: "끝점을 끌어 선을 옮겨 보자",
    train: "훈련 오차",
    truth: "진짜 오차",
    gap: "차이 (진짜 − 훈련)",
    wrong: "틀린 훈련 점",
    btn: ["처음 선", "ERM", "진짜 최선의 선"],
    show: "선",
    spicySide: "매운맛이라고 답하는 쪽",
    note: "진짜 오차는 분포를 아는 우리만 계산할 수 있다",
  },
  gapRedraw: {
    draw: "새 훈련 세트", many: "50번 더", reset: "지우기",
    x: "훈련 오차", y: "진짜 오차", diag: "두 오차가 같은 선",
    count: "뽑은 세트", meanTr: "평균 훈련 오차", meanR: "평균 진짜 오차", above: "진짜 오차가 더 큰 세트",
    erm: "이 세트의 ERM 선", best: "진짜 최선의 선", empty: "버튼을 눌러 훈련 세트를 뽑자",
  },
  hoeffDraw: {
    n: "시험 점 n", draw: "시험 세트 하나", many: "200번 더", reset: "지우기",
    fixed: "데이터를 보기 전에 정한 선", R: "R", band: "Hoeffding 범위", exact: "실제 95% 범위",
    outside: "범위 밖", count: "뽑은 시험 세트", rate: "이번 세트의 오차", hist: "시험 오차의 분포", axis: "시험 오차",
    shown: "그림의 점은 처음 200개", empty: "버튼을 눌러 시험 세트를 뽑자",
  },
  hoeffRate: {
    delta: "δ", hint: "가로선을 끌어 원하는 ε을 고르자", x: "시험 점 n", y: "ε",
    cur: "지금 δ", ref: "δ = 0.05", need: "필요한 n", exact: "실제 95% 범위 (R = 0.148)",
  },
  unionPick: {
    k: "후보 선 k", coin: "동전 다시 던지기", coinNote: "라벨은 동전 던지기라 국물과 아무 상관이 없다",
    best: "훈련 오차가 가장 낮은 후보", trainBest: "그 선의 훈련 오차", truth: "진짜 오차 (어떤 선이든)",
    hist: "동전 300번 던졌을 때 가장 낮은 훈련 오차", edge: "union bound가 허락하는 바닥", below0: "0 아래",
    mean: "평균",
  },
  unionPrice: {
    n: "점 수 n", k: "후보 수 k", x: "후보 수 k", y: "편차",
    bound: "union bound ε", exact: "서로 독립인 후보 k개, 실제 95% 최대 편차", need: "ε = 0.05에 필요한 n",
  },
  vcShatter: {
    m: "점 수", labs: "직선이 만드는 라벨링", shattered: "전부 된다: shattered", not: "안 되는 라벨링이 있다",
    impossible: "어떤 직선으로도 불가능", hint: "점을 끌어 보자", tap: "칸을 누르면 그 라벨링이 위에 그려진다", reset: "처음 배치",
  },
  vcGrowth: {
    n: "점 수 n", x: "점 수 n", y: "라벨링 수", all: "2ⁿ: 가능한 라벨링 전부", lines: "직선이 만드는 라벨링 Π(n)",
    sauer: "Sauer 상한", counted: "이 점들에서 실제로 센 수", ratio: "전체 중 직선이 만드는 비율",
  },
  radSigns: {
    cls: "class", classes: ["문턱", "직선", "외우기"], draw: "부호 뽑기", many: "100번 더", reset: "지우기",
    corr: "이번 부호와 맞춘 정도", avg: "세로 눈금: 지금까지의 평균", draws: "뽑은 횟수", sigma: "무작위 부호 σ",
    memo: "점마다 답을 외운다", empty: "버튼을 눌러 부호를 뽑자",
  },
  radCurve: {
    n: "점 수 n", x: "점 수 n", y: "Rademacher complexity", massart: "Massart 상한 (직선)", computing: "계산하는 중",
    classes: ["문턱", "직선", "외우기"],
  },
  degree: {
    d: "차수 d", train: "훈련 오차", test: "시험 오차", truth: "진짜 곡선", fit: "맞춘 다항식", y: "MSE (로그)", x: "차수 d",
    off: "그림 밖으로 튄다",
  },
  biasVar: {
    d: "차수 d", bias: "bias²", vr: "variance", noise: "noise", sum: "기대 시험 오차", fits: "잡음만 새로 뽑아 맞춘 곡선 20개",
    avg: "200번 맞춘 곡선의 평균", truth: "진짜 곡선", x: "차수 d", y: "오차 (로그)",
  },
  memo: {
    labels: "학습에 쓴 라벨", modes: ["진짜 라벨", "동전 라벨"], train: "훈련 오차", test: "시험 오차", graded: "진짜 라벨 4,000개로 채점",
    net: "은닉 뉴런 400개짜리 망 (마지막 layer만 학습)", flipped: "진짜와 다른 라벨",
  },
  ddCurve: {
    p: "feature 수 p", n: "점 수 n", train: "훈련 오차", test: "시험 오차", thresh: "p = n", fit: "맞춘 곡선", x: "feature 수 p", y: "MSE (로그)",
    classic: "고전적인 U", modern: "보간 영역", off: "그림 밖",
  },
  ddNorm: {
    p: "feature 수 p", w: "작게 만들 norm", ws: ["높은 차수에 1/(k+1)", "가중 없음"], norm: "계수 norm ‖a‖", test: "시험 오차",
    x: "feature 수 p", y: "‖a‖ (로그)", fit: "최소 norm 곡선",
  },
  margin: {
    gamma: "margin γ", D: "같은 점을 넣은 차원 D", hint: "점을 끌어 선을 돌려 보자", inside: "틈 안이거나 틀린 점",
    lossG: "띠 안이거나 틀린 점", term: "복잡도 항 2ρ / (γ√n)", needHead: "복잡도 항이 0.1이 되려면", needM: "margin 쪽", needV: "VC 쪽",
    at20: "n = 20에서", origin: "원점",
  },
  pacBayes: {
    s: "posterior 폭 s", emp: "Q의 훈련 오차", kl: "KL(Q‖P)", bound: "PAC-Bayes bound", risk: "Q의 진짜 오차", hint: "봉우리를 끌어 옮겨 보자",
    trainErr: "훈련 오차 (각도별)", trueRisk: "진짜 오차 (각도별)", prior: "prior P", post: "posterior Q", x: "직선의 각도",
  },
  read: {
    which: "bound", ws: ["VC", "Rademacher", "PAC-Bayes", "시험 세트"], delta: "δ",
    fail: "bound가 틀린 세트", vac: "1을 넘은 세트", avg: "평균 bound", truth: "진짜 오차", train: "훈련 오차",
    one: "1: 아무 정보도 없는 높이", sets: "훈련 세트 40개 (세트마다 점 20개)", tap: "막대를 눌러 그 세트를 보자", setName: "훈련 세트",
    gibbs: "Q에서 뽑은 직선의 진짜 오차", held: "따로 둔 시험 점 1,000개의 오차", testShort: "시험 오차",
  },
};
