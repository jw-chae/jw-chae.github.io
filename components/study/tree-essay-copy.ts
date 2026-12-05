/** Canvas and control labels of the trees chapter's figures. The prose lives in gukbap/trees.json. */

const xl = "강수량 (mm)", yl = "기온 (°C)";

export const treeFig = {
  split: {
    xl, yl, hint: "선을 끌어 보자", yes: "예", no: "아니오", rich: "많음", cheap: "적음",
    parent: "나누기 전 Gini", child: "두 쪽의 가중 평균", gain: "gain", curve: "문턱값마다의 gain", best: "최고",
    featName: "열", feats: ["강수량 (세로선)", "기온 (가로선)"],
  },
  concave: {
    xl: "p (많이 팔린 날의 비율)", names: ["Gini", "entropy", "오분류율"], parent: "부모", gain: "gain", left: "따뜻한 쪽", right: "추운 쪽",
    hint: "끌어 보자", setup: "01의 첫 질문: 따뜻한 13일과 추운 17일로 나눈다", unit: "일", atParent: "부모의 impurity", onChord: "현 위의 값 (자식 가중 평균)",
    flat: "두 쪽 모두 다수가 '적음'이다. 틀리는 날 수가 그대로라 오분류율의 gain은 0이다.",
    notes: [
      "Gini는 아무 데서나 휘어 있어서 자식이 조금만 순수해져도 틈이 생긴다.",
      "entropy도 어디서나 휘어 있다. 단위는 bit이고 반반일 때 1이다.",
      "오분류율은 0.5에서 꺾인 직선 두 개다. 따뜻한 쪽을 0.35쯤으로 끌어 보자.",
    ],
    kind: "impurity", reset: "처음으로",
  },
  depth: {
    xl, yl, treeHead: "질문의 사다리 (leaf: 많이 팔린 날 / 전체)", yn: ["예", "아니오"] as [string, string], depthAxis: "최대 깊이",
    train: "장부 30일", test: "새 날 400일", leaves: "leaf", depth: "최대 깊이",
  },
  prune: {
    treeHead: "끝까지 키운 트리 (숫자는 그 가지가 잘리는 α)", yn: ["예", "아니오"] as [string, string], g: "α", cost: "R(T) + α|T|",
    leaf: "leaf", hint: "α를 끌어 보자", train: "장부 오차", test: "새 날 오차",
  },
  shake: {
    xl, yl, draw: "bootstrap 표본", out: "빠진 날", unit: "일", probe: "11mm · 10°C인 날의 답", answer: ["적음", "많음"],
    history: "지금까지 뽑은 표본마다의 답", note: "점이 클수록 여러 번 뽑힌 날, 흐린 점은 이번에 빠진 날이다. 점선은 직전 표본의 경계다.",
    again: "다시 뽑기", reset: "처음으로",
  },
  forest: {
    xl, yl, share: "많음 표", bAxis: "트리 수 B", varAxis: "금색 날 투표의 분산", modes: ["bagging", "random forest"],
    rho: "트리끼리의 상관 ρ", acc: "새 날 정확도", single: "트리 하나 (원래 장부)", mode: "방식", b: "트리 수 B",
  },
  ada: {
    xl, yl, round: "라운드", rich: "많음", eps: "무게 단 오차 ε", wrongN: "틀린 날", unit: "일", beta: "β = ε/(1−ε)", vote: "투표 무게 log(1/β)",
    share: "다음 라운드에서 틀린 날의 무게 합", roundAxis: "라운드", richSide: "이쪽을 많음으로", bound: "bound", trainErr: "장부 오차", next: "다음 라운드", reset: "처음으로",
  },
  residual: {
    xl, yl, trees: "더한 트리", eok: "그릇", train: "장부 MSE", test: "새 날 MSE",
    nextNote: "칸의 색과 숫자: 다음 트리가 그 칸의 날들에 더할 그릇 수. 막대: 잔차 = 실제 − 예측",
    done: "12그루를 더했다. 막대: 잔차 = 실제 − 예측", treesAxis: "트리 수", add: "트리 하나 더", reset: "처음으로",
  },
  grad: {
    xl: "가장 덜 팔린 날의 예측 F₁ (그릇)", yl: "가장 많이 팔린 날의 예측 F₂ (그릇)", answer: "정답", pred: "지금 예측", hint: "끌어 보자",
    lossName: ["제곱 손실 ½(y − F)²", "절댓값 손실 |y − F|"], res: "잔차 y − F", ngrad: "−∂L/∂F", loss: "손실 합",
    notes: [
      "화살표가 늘 정답을 똑바로 가리키고, 멀수록 길다. negative gradient가 잔차 그 자체다. 한 걸음마다 남은 거리가 절반이 된다.",
      "화살표는 부호만 본다. 정답이 얼마나 멀든 길이가 같다(그림은 30그릇 길이로 그렸다). 한 걸음은 축마다 10그릇씩이라 정답 근처에서는 왔다 갔다 한다.",
    ],
    kind: "손실", kinds: ["제곱", "절댓값"], reset: "처음으로", step: "한 걸음", steps: "걸음 수",
  },
  shrink: {
    mAxis: "트리 수 M (로그 눈금)", yAxis: "새 날 MSE (그릇²)", floor: "잡음 바닥 100", bestM: "가장 좋은 트리 수", bestTest: "그때 새 날 MSE", at200: "200그루일 때",
    note: "실선은 새 날, 점선은 장부 30일의 MSE다. 흐린 선은 다른 ν다.", nu: "학습률 ν", bars: "ν마다 닿는 가장 낮은 새 날 MSE",
  },
  leaf: {
    wAxis: "leaf 값 w", yAxis: "leaf의 손실 합", exact: "실제 최솟값", leafName: "기온 11.7°C 이하 leaf", unit: "일", rich: "많음",
    trueLoss: ["실제 손실 (제곱)", "실제 손실 (log loss)"], quad: "2차 근사 Gw + ½(H+λ)w²",
    sqNote0: "h = 1이라 H는 날 수 17이고, w*는 이 17일의 잔차 평균이다. λ를 올리면 잔차가 0인 가상의 날을 λ일만큼 끼워 넣고 평균 내는 것과 같아진다.",
    sqNote: "h = 1이라 H는 날 수다. λ = {l}이면 잔차가 0인 가상의 날 {l}일을 끼워 넣고 평균 내는 것과 같다.",
    logNote: "첫 예측은 log-odds {b}, h = p(1−p)다. 실제 log loss의 최솟값과 2차 근사의 꼭짓점이 가깝다.",
    kind: "손실", kinds: ["제곱 (판매량)", "log loss (많이 팔렸나)"],
  },
  xgain: {
    xl, yl, hint: "선을 끌어 보자", left: "예 쪽", right: "아니오 쪽", gain: "gain", cut: "두 열 중 최고로 자른다:", noCut: "두 열 어디서도 gain이 γ를 넘지 못한다. 자르지 않는다",
    curve: "문턱값마다의 gain (γ 빼기 전)", featName: "열", feats: ["강수량 (세로선)", "기온 (가로선)"],
  },
  hist: {
    wait: "그림이 보이면 2,000일로 계산한다", xl: "강수량 (mm)", yl: "split gain", exactBest: "전부 훑은 최고", min: "mm",
    histHead: "bin마다 적어 두는 것: 날 수 (막대 높이)와 gradient 합 (색: 주황은 평균보다 많이 팔린 쪽)", binsUnit: "bins", cands: "문턱값 후보", binBest: "bin 경계 중 최고",
    ratio: "전부 훑은 최고 대비", note: "회색 선은 문턱값 190개를 전부 훑은 gain, 주황 점은 bin 경계에서만 잰 gain이다.", bins: "bin 수",
  },
  goss: {
    wait: "그림이 보이면 2,000일로 계산한다", strip: "2,000일을 |g| 큰 순서로 (색: 이번에 쓰는 행)", top: "상위 a = 10%", xl: "기온 문턱값 (°C)", yl: "gain (전체 최고 = 100%)",
    allBest: "전체 행의 최고", methods: ["GOSS", "무작위 추출"], used: "쓰는 행", picked: "이 표본이 고른 split", lost: "잃은 gain",
    avgHead: "표본 80번의 평균 손실", method: "추출", aIs: "a = 0.1", again: "다시 뽑기", area: "기온",
  },
  leafwise: {
    wait: "그림이 보이면 2,000일로 계산한다", xl: "mm", yl: "°C", names: ["level-wise", "leaf-wise"], depth: "깊이", explained: "설명하는 몫",
    note: "칸의 숫자는 그 칸에서 많이 팔린 날의 비율, 금색 선은 마지막에 더한 split이다. 둘 다 split을 L − 1번 했다.", leaves: "leaf 수 L",
  },
  jump: {
    wait: "그림이 보이면 계산한다", xl: "강수량 (mm)", yl: "판매량 (그릇)", station: "10mm", min: "mm", slice: "기온",
    tree: "boosted tree", kern: "RBF kernel 회귀", truth: "점선: 장부를 만든 규칙(참값)", mseHead: "참값과의 MSE, 펴는 정도 ℓ에 따라", smooth: "정답을 펴는 정도 ℓ (mm)",
  },
  noise: {
    wait: "그림이 보이면 200일로 계산한다", cols: ["강수량", "기온"], noiseCols: "잡음 열", xl, yl, probe: "금색 날", near: "가장 가까운 이웃", nearUnit: "(mm·°C)", unit: "일", min: "mm",
    tree: "boosted tree", kern: "RBF kernel 회귀", noiseSplit: "잡음 열 split", gainShare: "그 gain 몫", kAxis: "잡음 열 수 k", k: "잡음 열 수 k",
  },
  rotate: {
    wait: "그림이 보이면 200일로 계산한다", xl: "돌린 열 A (기온 쪽)", yl: "돌린 열 B (잡음 쪽)", boundary: "많이 팔리기 시작하는 선", tree: "boosted tree", kern: "RBF kernel 회귀",
  },
};
