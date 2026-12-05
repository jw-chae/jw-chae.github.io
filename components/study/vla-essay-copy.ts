/** Canvas and control labels of the VLA essay figures. The essay itself lives in gukbap/vla.json. */
export const vlaFig = {
  names: { pot: "뚝배기", tray: "쟁반", left: "왼쪽 빈 그릇", right: "오른쪽 빈 그릇" },
  sec: "초",
  grip: ["벌림", "쥠"],
  loop: {
    cam: "카메라 사진 o_t", instr: ["왼쪽 빈 그릇 좀 치워 줘", "오른쪽 빈 그릇 좀 치워 줘"], instrTag: "지시문 ℓ", model: "VLA  π_θ", out: "action a_t",
    gripName: "집게", task: "지시", tasks: ["왼쪽 그릇", "오른쪽 그릇"], play: "재생", pause: "멈춤", step: "step", again: "움직인 뒤 새 사진으로 다시 묻는다",
    done: "쟁반에 올렸다. 일이 끝났다", total: "전체",
  },
  loss: {
    pairs: "시범 한 번 = 사진과 답의 쌍 37개", first: "첫 사진", demo: "시범의 답 a*", pred: "모델의 답 â", loss: "loss", hint: "주황 화살표 끝을 끌어 보자",
    reset: "처음 답으로", area: "넓이 = loss", plane: "첫 사진에서 낸 action (Δx, Δy)",
  },
  mse: {
    up: "위로 간 시범 a*↑", down: "아래로 간 시범 a*↓", answer: "모델의 답 â", fork: "갈림길", mse: "평균 제곱 오차", min: "가장 낮은 곳 1.44",
    hit: "이 답을 계속 내면 뚝배기에 닿는다", clear: "이 답을 계속 내면 뚝배기를 비켜 간다", hint: "주황 점을 끌어 보자", reset: "처음 답으로",
    plane: "갈림길에서 낼 action (Δx, Δy)", ring: "같은 loss",
  },
  roll: {
    policy: "정책", policies: ["MSE로 배운 정책", "분포로 배운 정책"], play: "재생", redraw: "다시 뽑기", hit: "뚝배기에 닿음", around: "뚝배기를 비켜 감",
    up: "위", down: "아래", drawn: "뽑힌 쪽", tally: "지금까지 뽑은 결과", after: "한 번 갈라지면 사진이 달라져 봉우리가 하나만 남는다",
    mean: "갈림길에서 Δy = 0, 두 시범의 평균", fork: "갈림길", afterFork: "뒤",
  },
  bins: {
    prompt: "사진 토큰 …", text: "왼쪽 빈 그릇 좀 치워 줘", slots: ["Δx", "Δy", "집게"], bins: "칸 수", bin: "칸 번호", center: "되돌린 값", err: "오차",
    width: "칸 폭", hint: "삼각형을 끌어 보자", zoom: "확대", writes: "모델이 쓰는 action token", reads: "모델이 읽는 것", unit: "칸",
  },
  ce: {
    up: "위로 간 시범의 칸 189", down: "아래로 간 시범의 칸 66", mid: "평균 0의 칸 128", ce: "평균 cross-entropy", formula: "−(ln p↑ + ln p↓) / 2",
    curve: "위와 아래에 나눠 건 비율에 따른 loss", share: "위쪽 비율", hint: "막대 끝을 끌어 보자", draw: "뽑기", drawn: "뽑힌 토큰",
    go: ["위로 돈다", "뚝배기로 간다", "아래로 돈다"], prob: "Δy 토큰의 확률", reset: "처음으로", bin: "칸", demoDot: "시범에 있는 답", meanTri: "MSE가 고른 평균",
  },
  count: { k: "chunk 크기 k", looks: "사진을 보는 횟수", stay: "끝까지 시범 안에 남을 확률", chart: "k에 따른 확률", chunk: "chunk" },
  push: {
    k: "chunk 크기 k", play: "재생", old: "원래 자리", pushed: "2.1초에 손님이 여기로 민다", hint: "그릇을 끌어 보자", blind: "밀린 뒤 못 보고 움직인 step",
    air: "빈자리를 쥠", noAir: "빈자리를 쥐지 않음", done: "끝난 시각", k1: "k = 1이면", noPush: "그릇이 그대로다", reset: "처음 자리로", ref: "k = 1의 길",
  },
  train: {
    eps: "잡음 ε", demo: "시범 A", mix: "x_τ = (1 − τ)ε + τA", target: "배우는 정답: 레일 방향 A − ε", which: "시범", whiches: ["위로 간 시범", "아래로 간 시범"],
    hint: "τ를 끌어 보자", rails: "점마다 곧은 레일",
  },
  sample: {
    up: "+1  위로 도는 시범", down: "−1  아래로 도는 시범", mid: "0  평균, 뚝배기로 가는 길", split: "봉우리가 둘로", play: "재생", next: "다른 잡음",
    mean: "평균 chunk", count: "도착", hits: "뚝배기에 닿은 chunk", wait: "τ = 1까지 밀면 센다", axis: "위와 아래 사이 어디쯤", hint: "τ를 끌어 보자",
    meanLabel: "숫자 하나로 배운 chunk", up2: "위", down2: "아래", noise: "잡음 40개",
  },
  rate: { steps: "같은 움직임을 적는 step 수", tok: "칸 번호", diff: "앞 토큰과의 차", maxDiff: "이웃한 토큰의 차이 최대", same: "앞 토큰과 똑같은 토큰", unit: "칸", count: "개", dy: "Δy" },
  dct: { K: "더한 파형 수", orig: "원래 Δy", rec: "파형 K개의 합", coef: "DCT 계수", err: "최대 오차", hint: "계수 막대를 눌러 보자", added: "이번에 더한 파형" },
  quant: { gamma: "배율 γ", ints: "round(γ · c_k)", orig: "원래 Δy", rec: "반올림한 계수로 되돌린 값", nonzero: "0이 아닌 정수", err: "최대 오차", tail: "0이 이어지는 꼬리는 BPE가 묶는다" },
  cost: {
    methods: ["MSE 회귀", "step마다 action token", "flow matching chunk", "FAST token"], big: "큰 모델 forward", read: "새 사진을 읽음", small: "작은 action expert",
    sec: "1초 동안", hit: "평균으로 가서 뚝배기에 닿음", pick: "한쪽을 고름", hint: "줄을 눌러 보자", times: "번", bigS: "큰 모델", readS: "새 사진", smallS: "작은 모델",
  },
};
