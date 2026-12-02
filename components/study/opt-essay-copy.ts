/** Every label drawn on the optimization essay canvases and their controls. */

const B = "절편 b (kg)", W = "기울기 w (kg/개월)";

export const optFig = {
  fit: {
    bName: B, wName: W, age: "나이 (개월)", kg: "몸무게 (kg)", hint: "직선 끝을 끌어 보자", loss: "평균 제곱 오차 f", minIs: "바닥", pointIs: "지도의 한 점 = 직선 하나",
    best: "바닥의 직선", bestBtn: "바닥의 직선 보기", reset: "처음 직선으로",
  },
  surface: {
    bottom: "바닥", hint: "끌어서 돌려 보자", bName: B, wName: W, above: "위에서 본 지도", level: "물 높이 f =", levelCtl: "물 높이", turn: "돌리기", topBtn: "위에서 보기",
  },
  compass: {
    bName: B, wName: W, grad: "∇f", hint: "화살표 끝을 돌려 보자", angle: "방향 (각도)", slope: "그 방향의 기울기", max: "∇f 방향", along: "주황 방향의 기울기", reset: "처음으로",
  },
  taylor: {
    bName: B, wName: W, hint: "점을 옮겨도 된다", hess: "Hessian H", eig: "고윳값", hessNote: "가장 큰 곡률이 L, 가장 작은 곡률이 μ다. 방향별 곡률 dᵀHd는 늘 그 사이에 있다.",
    tAxis: "θ에서 d 방향으로 간 거리 t", fAxis: "f(θ + t d)", gap: "곡률 몫", tangent: "1차 전개 (접선)", actual: "실제 f (= 2차 전개)", slope: "기울기 ∇f·d", curv: "곡률 dᵀHd",
    exact: "이 loss는 2차식이라 2차 전개가 곧 원래 함수다", dir: "방향 d", dirs: ["−∇f", "가장 완만한 방향", "가장 가파른 방향"], tCtl: "거리 t",
  },
  bound: {
    bName: B, wName: W, hint: "점을 옮겨 보자", etaAxis: "learning rate η", fAxis: "한 step 뒤의 f", start: "지금의 f", bound: "위로 덮는 2차식 (곡률 L)", actual: "실제",
    promise: "보장된 감소", none: "없음", real: "실제 감소", curvHere: "이 방향의 곡률", etaCtl: "learning rate η",
  },
  run: {
    bName: B, wName: W, hint: "출발점을 끌어 보자", stepAxis: "step", gapAxis: "f − f*", step: "step", blown: "튀어 나감", need: "f − f*가 처음의 1/1000이 되는 step", diverge: "발산한다",
    etaCtl: "learning rate η", play: "재생", pause: "멈춤",
  },
  chord: {
    bName: B, wName: W, uName: "u", vName: "v", hint: "A와 B를 끌어 보자", tAxis: "A에서 B까지", fAxis: "f", mid: "가운데", chord: "현", midF: "가운데의 f", midC: "현의 높이",
    notConvex: "곡선이 현 위로 올라간다: 볼록이 아니다", convex: "곡선이 늘 현 아래: 볼록", model: "모델", models: ["직선 w·x + b", "2-layer v·u·x"], reset: "처음 자리로",
  },
  pl: {
    bName: B, wName: W, hint: "점을 옮겨 보자", h: "남은 높이 f − f*", drop: "한 step이 보장하는 감소 |∇f|² / 2L", floor: "그 보장의 바닥 (μ/L)(f − f*)",
    kAxis: "step", hAxis: "f − f*", promise: "(1 − μ/L)^k", stepBtn: "한 step", tenBtn: "열 step", count: "step", reset: "처음으로",
  },
  units: {
    bName: "절편 b (kg)", wName: "기울기 w", start: "출발", unit: "나이의 단위:", centered: "평균 뺀 ", year: "년", month: "개월", week: "주", months: "개월",
    same: "단위와 상관없이 같다", need: "f − f*가 1/1000이 되는 step", sAxis: "단위", raw: "그대로", cen: "평균 뺌", unitCtl: "나이의 단위", centerBtn: "평균 나이 빼기", stdBtn: "표준화",
  },
  modes: {
    etaAxis: "learning rate η", factor: "한 step에 남는 비율 |1 − ηλ|", best: "가장 좋은 η에서", steepName: "가파른 방향 (λ = L)", softName: "완만한 방향 (λ = μ)",
    perStep: "씩", rate: "한 step의 수렴률", need: "느린 성분이 1/1000이 되기까지", unit: "단위", units: ["주", "개월", "년", "평균 뺀 개월"], etaCtl: "learning rate η",
  },
  batch: {
    bName: B, wName: W, hint: "점을 끌어 보자", age: "나이", kg: "kg", agree: "전체 gradient와 같은 쪽을 가리키는 고양이", spread: "batch gradient의 흩어짐 / |∇f|",
    legendFull: "주황: 여덟 마리 전부의 −∇f", legendBatch: "갈색: 뽑힌 batch의 −∇f", batch: "batch 크기", redraw: "다시 뽑기", nearBtn: "바닥 근처로", farBtn: "멀리로",
  },
  floor: {
    bName: B, wName: W, stepAxis: "step", gapAxis: "f − f*", gdRef: "점선: 여덟 마리 전부로 계산한 GD", step: "step", recent: "최근 100 step의 평균 f − f*",
    sched: "learning rate", scheds: ["고정 1/L", "줄어드는 1/(L(1 + t/40))"], batch: "batch", play: "재생", pause: "멈춤", reseed: "다른 뽑기",
  },
  ball: {
    bName: B, wName: W, hint: "출발점을 끌어 보자", stepAxis: "step", gapAxis: "f − f*", need: "1/1000까지", never: "닿지 못함", theory: "최적 값에서의 수렴률",
    method: "방법", methods: ["heavy ball", "Nesterov"], betaCtl: "momentum β", play: "재생", pause: "멈춤", polyak: "Polyak의 최적 값",
  },
  adam: {
    bName: "절편 b (kg)", wName: "기울기 w", units: ["주", "개월", "년"], perCoord: "좌표별 step 크기", stepAxis: "step", gapAxis: "f − f*", need: "1/1000까지", unit: "나이의 단위",
    play: "재생", pause: "멈춤",
  },
  saddle: {
    uName: "u", vName: "v", hint: "점을 끌어 보자", plateau: "ReLU가 꺼진 곳: 평평", eig: "Hessian 고윳값",
    kinds: ["saddle point: 한쪽은 오르막, 한쪽은 내리막", "minimum: 골짜기 바닥 (골을 따라서는 평평)", "비탈: gradient가 있다", "평평한 고원: gradient도 곡률도 0"],
    model: "모델", models: ["2-layer v·u·x", "ReLU v·relu(u·x)"], toSaddle: "원점으로", toValley: "골짜기로", toLeft: "왼쪽으로", turn: "돌리기",
  },
  escape: {
    uName: "u", vName: "v", line: "u = −v", hint: "출발점을 끌어 보자", stepAxis: "step", minG: "지금까지 가장 작은 |∇f|²", fThere: "그때의 f", bottom: "바닥",
    mode: "방법", modes: ["GD", "GD + 작은 잡음"], play: "재생", pause: "멈춤", reseed: "다른 잡음", reset: "처음 자리로",
  },
  dial: {
    kAxis: "step 수", qAxis: ["f(θ_k) − f*", "f(θ_k) − f*", "E|∇f(θ_R)|²"], boundL: "정리의 상한", actualGD: "실제 GD", actualSGD: "실제 SGD",
    assume: "가정", assumes: ["f가 볼록이고 L-smooth. η = 1/L의 GD.", "f가 μ-강볼록이고 L-smooth. η = 1/L의 GD.", "f가 L-smooth이고 아래로 막혀 있다. 볼록일 필요 없음. 확률 gradient는 평균이 맞고 분산이 σ² 이하. step γ = min(1/L, D_f/(σ√N))."],
    what: "무엇을 막나", whats: ["마지막 step의 loss가 바닥보다 얼마나 높은가", "마지막 step의 loss가 바닥보다 얼마나 높은가", "N step 가운데 무작위로 고른 한 step의 gradient 크기 제곱의 기댓값"],
    rate: "속도", rates: ["L|θ₀ − θ*|² / 2k, 곧 1/k", "(1 − μ/L)^k (f(θ₀) − f*), 곧 linear", "2L(f(θ₁) − f*)/N + 2σ√(2L(f(θ₁) − f*))/√N, 곧 1/√N"],
    needHead: "ε까지 필요한 step", steps: "step", tenX: ["ε를 10배 줄이면 step도 10배", "ε를 10배 줄일 때마다 step이 약 92개 더", "ε를 10배 줄이면 step은 결국 100배"],
    theorem: "정리", theorems: ["볼록", "강볼록", "비볼록 + SGD"], epsCtl: "목표 ε",
  },
  gap: {
    bName: "절편 b (kg)", wName: "기울기 w (kg/개월)", popBottom: "모집단의 바닥", trainBottom: "학습 데이터의 바닥", kittens: "학습에 쓴 고양이", count: "마리",
    trainLoss: "학습 데이터에서의 f:", popLoss: "새 고양이에서의 기대 오차:", best: "가장 좋은 직선의 기대 오차:", gap: "차이:",
    note: "회색 등고선은 학습 데이터의 지형, 초록 등고선은 새 고양이에게 기대되는 오차의 지형이다. 흐린 점은 앞서 뽑은 학습 데이터들의 바닥.",
    size: "학습 데이터 크기", redraw: "다시 뽑기",
  },
};
