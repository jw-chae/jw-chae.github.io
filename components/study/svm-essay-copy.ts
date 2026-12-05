/** Canvas and control labels of the SVM essay figures. Computed numbers are not written here; the figures compose them.
 *  Scene: a 국밥 kitchen's pass. Every bowl gets two readings, x₁ = how much saltier than the house standard (염도계),
 *  x₂ = how much richer/denser than the standard (농도계). The cook tastes it: 정상 (y = −1) or 불량 (y = +1). */
export const svmFig = {
  axes: {
    x: "x₁ 염도 (기준보다 짠 정도)", y: "x₂ 농도 (기준보다 진한 정도)", xShort: "x₁ 염도", yShort: "x₂ 농도",
    good: "정상 그릇", bad: "불량 그릇",
  },
  perc: {
    order: "보는 순서", all: "모두", play: "재생", pause: "멈춤", visit: "본 그릇", fixes: "선을 고친 횟수",
    start: "아직 선이 없다. 그릇을 하나씩 보며 틀릴 때마다 선을 고친다",
    done: "한 바퀴를 도는 동안 한 번도 틀리지 않았다. 여기서 멈춘다",
    wrong: "을 잘못 갈랐다. w에 y·x를, b에 y를 더한다",
    right: "맞게 갈렸다. 선은 그대로 둔다",
    rule: "틀렸다고 치는 조건은 y(w·x + b) ≤ 0이다. 정상 그릇은 y = −1, 불량은 +1",
    allHead: "다섯 순서, 다섯 개의 선",
    allText: "다섯 선 모두 그릇 열세 개를 다 맞게 가른다. 어느 선에서 멈출지는 그릇을 보는 순서가 정했다",
  },
  pick: {
    hint: "선의 끝을 끌어 보자", near: "가장 가까운 그릇까지 거리", tomorrow: "내일의 그릇", unit: "개", wrongOf: "중 잘못 가른 것",
    note: "흐린 점은 같은 그릇을 염도계와 농도계로 다시 잰 값이다. 선이 잘못 가른 것만 진하게 칠했다",
    reset: "perceptron의 선으로",
  },
  turn: {
    dir: "방향 u", hint: "화살표 끝을 돌려 보자", width: "길 폭", overlap: "두 쪽이 겹친다",
    curve: "방향에 따른 가장 넓은 길의 폭", peak: "가장 넓은 곳", percTicks: "perceptron의 다섯 방향",
  },
  sv: {
    hint: "멀리 있는 그릇을 끌어 보자", noLine: "직선 하나로는 가를 수 없다", noLineNote: "이러면 hard margin은 답이 없다. 다음 절의 이야기다",
    width: "길 폭", count: "가장자리에 닿은 그릇 (support vector)", unit: "개",
    idle: "고리 친 그릇 셋이 길의 가장자리에 닿아 있다. 아무 그릇이나 끌어 보자",
    same: "길은 처음 그대로다. 방금 옮긴 그릇은 답에 아무 영향이 없다",
    changed: "길이 움직였다. 가장자리에 닿은 그릇이 바뀌었거나 움직였다",
    curbs: "가운데 실선 w·x + b = 0, 점선 가장자리 w·x + b = ±1", reset: "처음 자리로",
  },
  soft: {
    hint: "이 그릇을 끌어 보자", width: "길 폭", slack: "Σξ, 가장자리를 넘어온 정도", count: "support vector", unit: "개",
    hard: "hard margin이었다면 길 폭", none: "답 없음", note: "옅은 점선은 hard margin의 가장자리다", reset: "처음 자리로",
  },
  loss: {
    loss: "loss", modes: ["hinge", "logistic"], hint: "멀리 있는 그릇을 끌어 보자", chart: "그릇 하나의 loss와 y·f(x)",
    hinge: "hinge", logistic: "logistic", pulling: "선을 당기는 그릇", weakest: "가장 약한 당김", reset: "처음 자리로",
  },
  dual: {
    alphas: "그릇별 α", objs: "primal과 dual", primal: "primal", dualName: "dual", gap: "차이", step: "SMO step",
    nonzero: "0이 아닌 α", unit: "개", play: "재생", pause: "멈춤",
  },
  gram: {
    spec: "기준 (0, 0)", hint: "고리를 돌려 보자", matrix: "Gram 행렬 x_i · x_j", turned: "돌린 각도", changed: "처음과 달라진 칸",
    alpha: "0이 아닌 α", noLine: "직선으로 가를 수 없다", reset: "처음으로",
  },
  lift: {
    lift: "들어 올리기", view: "돌려 보기", flat: "바닥에서 직선 하나로", of: "개 중", wrongTail: "개를 잘못 가른다",
    up: "들어 올린 뒤 평면 하나로", allRight: "개를 모두 맞게 가른다", circle: "그 평면을 바닥으로 내리면 반지름", circleTail: "인 원",
    rings: "흐린 고리는 기준에서 1, 2, 3만큼 벗어난 그릇이 올라가는 높이다",
  },
  trick: {
    hint: "x 끝을 끌어 보자", phiRow: "φ로 옮긴 뒤 내적", kRow: "그냥 내적하고 d제곱", same: "같다",
    img: "국밥 사진이라면", phiLen: "φ의 길이", kCost: "kernel은 곱셈", kCostTail: "번과 거듭제곱 한 번",
    phi2: "두 숫자짜리 x의 φ는 숫자", unit: "개", d: "차수 d",
  },
  bump: {
    center: "그릇 z", hint: "z를 끌어 보자", profile: "거리에 따른 닮음 k = exp(−γ‖x − z‖²)", dist: "거리 ‖x − z‖",
    half: "k = 0.5가 되는 거리", inside: "k > 0.5인 그릇", unit: "개",
  },
  gamma: {
    chart: "γ에 따른 오답률", under: "underfit", over: "overfit", testLine: "시험 그릇", trainLine: "학습 그릇 (점선)", sv: "support vector",
    train: "학습 그릇 오답", test: "시험 그릇 오답", showTest: "시험 그릇", unit: "개", off: "숨기기", on: "보기",
  },
  vote: {
    query: "새 그릇 x", hint: "새 그릇을 끌어 보자", tug: "support vector들의 표", pos: "불량 쪽", neg: "정상 쪽",
    verdict: ["정상으로 판정", "불량으로 판정"], top: "가장 큰 표 셋", reset: "처음 자리로",
  },
  cost: {
    square: "kernel 행렬의 넓이 (한 변이 n에 비례)", imagenet: "ImageNet 학습 사진", about: "약", manJang: "만 장", gpu: "GPU 메모리",
    here: "지금 행렬은 점 하나", cells: "kernel 행렬", cellUnit: "칸", bytesLabel: "4바이트 float로", maxFit: "GPU 한 장에 들어가는 n의 최대",
    net: "신경망은 한 epoch에 사진 n장을 한 번씩 읽는다",
    note: "n을 10배로 늘리면 신경망의 한 epoch는 10배, kernel 행렬은 100배가 된다",
  },
  ntk: {
    chart: "학습하는 동안 kernel이 움직인 정도", formula: "‖Θ_t − Θ_0‖ / ‖Θ_0‖", width: "폭 m", step: "step", change: "움직인 정도",
    wrong: "학습 그릇 오답", finals: "다 돌린 폭", wait: "그림이 화면에 들어오면 학습을 시작한다", retrain: "다시 학습",
  },
};
