/** Canvas labels for the RLHF essay figures (rlhf-figs-a/b/c.tsx). The prose lives in gukbap/rlhf.json.
 *  The toy: a customer at the 국밥 counter asks for the bill; 순대국 9,000원 × 3 + 수육 15,000원 = 42,000원. */

export const rlhfFig = {
  prompt: "순대국 셋에 수육 하나면 얼마예요? (순대국 9,000원, 수육 15,000원)",
  /** Short names: 단답 "4만 2천 원이요", 풀이 (worked, 42,000), 인사 (greeting-padded, 42,000), 실수 (dropped carry, 32,000), 어림 ("한 4만 원쯤"), 되묻기. */
  names: ["단답", "풀이", "인사", "실수", "어림", "되묻기"],
  full: [
    "4만 2천 원이요.",
    "9,000 × 3 + 15,000 = 42,000원이요.",
    "네 손님! 찾아 주셔서 정말 감사합니다. 계산해 보면 모두 4만 2천 원입니다. 맛있게 드시고 또 오세요!",
    "9,000 × 3 + 15,000 = 32,000원이요.",
    "한 4만 원쯤요.",
    "그럼 수육 대자는 얼마예요?",
  ],
  /** Word-level tokens; their counts are LEN in rlhf-essay-math.ts, and answers 1 and 3 share their first six. */
  tokens: [
    ["4만", "2천", "원이요."],
    ["9,000", "×", "3", "+", "15,000", "=", "42,000", "원이요."],
    ["네", "손님!", "찾아", "주셔서", "정말", "감사합니다.", "계산해", "보면", "모두", "4만", "2천", "원입니다.", "맛있게", "드시고", "또", "오세요!"],
    ["9,000", "×", "3", "+", "15,000", "=", "32,000", "원이요."],
    ["한", "4만", "원쯤요."],
    ["그럼", "수육", "대자는", "얼마예요?"],
  ],

  sft: {
    ask: "질문:", model: "모델", models: ["사전학습만", "SFT 뒤"], draw: "열 번 뽑기",
    right: "정답 42,000원", wrong: "틀렸거나 답이 아님", pRight: "정답이 나올 확률",
    preNote: "75%는 질문을 하나 더 이어 쓴다", sftNote: "답처럼 생긴 글, 맞든 틀리든",
    picked: "고른 답", tally: "열 번 중 정답", hint: "막대를 누르면 그 답을 읽을 수 있다",
  },
  pipe: {
    stage: "단계", tabs: ["1 · SFT", "2 · reward model", "3 · RL"], short: ["1 · SFT", "2 · RM", "3 · RL"],
    stages: ["1 · SFT", "2 · reward model", "3 · RL (PPO)"],
    what: [
      "사람이 쓴 좋은 답을 따라 쓴다",
      "답 여러 개를 사람이 순위로 매기고, 그 순위로 답마다 점수 하나를 내는 모델을 학습한다",
      "점수가 높아지게 강화학습을 하되 SFT 모델에서 멀어지지 않게 붙잡는다",
    ],
    whatShort: ["좋은 답을 따라 쓴다", "고른 쪽으로 점수를 배운다", "점수 쪽으로 민다"],
    data: ["InstructGPT: 프롬프트 약 13k", "프롬프트 33k, 한 번에 답 4~9개를 순위로", "프롬프트 31k"],
    rmAxis: "답마다 점수 하나 (02절에서 학습)",
    acc: "정답이 나올 확률", top: "점수 1등:",
    note: [
      "답처럼 생긴 글을 쓰게 됐지만 절반은 틀리거나 답이 아니다.",
      "틀린 답은 아래로 잘 내려갔다. 그런데 1등이 인사를 잔뜩 붙인 답이다.",
      "틀린 답이 거의 사라졌다. 점선 눈금이 출발점인 SFT 모델이다.",
    ],
  },
  bt: {
    axis: "점수 r", gap: "차이 Δ", hint: "인사 답의 점을 끌어 보자", shift: "막대를 끌면 둘이 함께 움직인다",
    gapAxis: "Δ = r(인사) − r(풀이)", curve: "σ(Δ): 인사 답이 이길 확률", pWin: "인사 답이 이길 확률",
    chosen: "손님이 고른 답", note: "두 점을 함께 옮기면 확률도 loss도 그대로다. 점수는 차이만 의미가 있다.", reset: "처음으로",
  },
  fit: {
    head: "손님의 비교 25번 · 칸 하나가 비교 한 번", hint: "가운데 검은 막대를 끌어 승패를 바꿔 보자",
    axis: "학습된 점수 r", loss: "loss", coin: "점수가 모두 같으면", reset: "처음 데이터로",
  },
  hill: {
    er: "보상 E[r]", bk: "β·KL", j: "목표 = 보상 − β·KL", jNo: "목표 = 보상 (KL 없음)", ref: "SFT 비율", star: "꼭대기",
    xAxis: "인사 답에 거는 비율 p", hint: "검은 점을 끌어 보자", klTerm: "KL 항", onOff: ["켬", "끔"],
    noteOn: "직선에서 그릇을 빼니 언덕이 됐다. 꼭대기는 SFT 비율보다 오른쪽이지만 끝까지 가지는 않는다.",
    noteOff: "KL 항이 없으면 목표는 직선이고 꼭대기는 오른쪽 끝, 인사 답만 쓰는 모델이다.",
    reset: "처음으로",
  },
  tilt: {
    head: "π*(y) ∝ π_ref(y) · exp(r(y)/β) · 막대 위 숫자는 곱하는 배율",
    er: "보상 E[r]", kl: "KL(π*‖π_ref)",
    note: "β가 크면 배율이 모두 1 근처라 SFT 모델 그대로이고, 작으면 1등 답이 전부를 가져간다.",
    legend: "점선 눈금: 출발점인 SFT 모델 π_ref", dir: "· 오른쪽으로 갈수록 작아진다",
  },
  hack: {
    xAxis: "KL(π‖π_ref)", proxy: "reward model 점수", gold: "진짜 선호", peak: "진짜 선호의 꼭대기",
    hint: "오른쪽으로 끌면 β가 작아진다", len: "평균 길이(토큰)", reset: "β = 1로",
  },
  pg: {
    step: "뽑은 횟수", drew: "방금 뽑은 답:", first: "아직 하나도 뽑지 않았다. 검은 눈금이 03절의 꼭대기 π*다",
    traceHead: "인사 답의 확률", stepAxis: "뽑은 횟수", gap: "π*와 가장 큰 차이",
    base: "기준선 b", modes: ["없음", "없음, 점수 +3", "평균 보상"],
    one: "한 번 뽑기", hundred: "100번 더", again: "처음부터",
    notes: [
      "점수가 대체로 0 주변이라 그럭저럭 가지만, 300번 뒤에도 눈금에서 꽤 떨어져 있다.",
      "점수에 3을 더했을 뿐인데 거의 모든 R이 양수다. 뽑히는 대로 밀리다 한 답으로 무너진다.",
      "R에서 평균을 빼면 좋은 답만 올라가고 나쁜 답은 내려간다. 막대가 눈금에 붙는다.",
    ],
  },
  critic: {
    pick: "답", written: "쓴 토큰", vHead: "V: 여기서부터 기대하는 reward model 점수", hint: "점을 끌어 토큰을 써 보자",
    xAxis: "쓴 토큰 수", v0: "V(질문)", vNow: "지금 V", reward: "끝에 받는 점수 r",
    notes: [
      "'9,000'에서 풀이 두 답의 평균으로 오르고, '42,000'에서 크게 뛴다. 공은 그 한 토큰에 몰린다.",
      "'9,000 × 3 + 15,000 ='까지는 풀이 답과 똑같다. '32,000'을 쓰는 순간 기대가 떨어진다. 탓은 그 토큰에 있다.",
      "첫 토큰 '네'에서 이미 끝까지 결정된다. 그 뒤 열다섯 토큰은 기대를 바꾸지 않는다.",
      "첫 토큰에서 정해진다. 짧은 정답이라 점수는 중간이다.",
    ],
  },
  clip: {
    flat: "기울기 0", xAxis: "ρ = π / π_old", raw: "ρ·A", clipped: "clip 뒤의 목표", hint: "점을 끌어 ρ를 바꿔 보자",
    obj: "목표", slope: "기울기", stop: "기울기 0, 더 밀지 않음", old: "뽑을 때", now: "지금",
    notePos: "좋은 답은 확률을 20%까지만 올려 준다. 그 이상은 같은 batch로 더 밀지 않는다.",
    noteNeg: "나쁜 답은 확률을 20%까지만 내린다. 이미 많이 내렸으면 그만둔다.",
    adv: "advantage A", signs: ["양수 (+1)", "음수 (−1)"], reset: "처음으로",
  },
  implicit: {
    barsHead: "policy π · 막대 꼭대기를 끌어 보자", hint: "끌어 올려 보자", axis: "β log π/π_ref",
    rings: "빈 원: reward model 점수 (평균을 맞춤)", loss: "DPO loss", min: "reward model의 최소", coin: "동전 던지기",
    toStar: "03절의 π*", toRef: "π_ref로", allZero: "여섯 점이 모두 0에 겹쳐 있다",
  },
  dpo: {
    step: "step", lossHead: "DPO loss", rmLine: "reward model의 최소", right: "순서를 맞힌 비교", gap: "π*와 가장 큰 차이",
    note: "답을 뽑지 않고, reward model도 없이 쌍만으로 학습한다. 검은 눈금은 03절의 꼭대기 π*다.",
    play: "학습", pause: "멈춤",
  },
  group: {
    head: "한 질문에 뽑은 답 ·", mean: "보상 평균", sd: "표준편차", tiny: "0.1% 미만",
    nothing: "모두 같은 보상이라 advantage가 전부 0, 이 group에서는 배울 게 없다",
    acc: "정답률", same: "group 전체가 같은 보상일 확률", policy: "policy", policies: ["SFT 모델", "학습 뒤"], again: "다시 뽑기",
  },
  grpo: {
    step: "step", groupNow: "이번 group", accLine: "정답률 (오른쪽 눈금)", goldLine: "진짜 선호", proxyLine: "reward model 점수",
    acc: "정답률", gold: "진짜 선호", proxy: "reward model",
    notes: [
      "틀린 답이 사라진다. 정답 셋 사이에서는 원래 가장 흔하던 짧은 답이 늘어난다.",
      "reward model이 좋아하는 인사 답 하나로 몰린다. KL 계수가 작아 04절의 오른쪽 끝까지 간다.",
    ],
    source: "보상", sources: ["정답 검사", "reward model"], play: "학습", pause: "멈춤",
  },
  think: {
    step: "step", ways: ["바로 답", "한 줄 풀이", "풀이 + 검산", "검산 + 다른 방법"], right: "정답", tok: "토큰",
    lenLine: "평균 길이 (왼쪽 눈금, 토큰)", accLine: "정답률 (오른쪽 눈금)", len: "평균 길이", acc: "정답률",
    note: "보상은 맞으면 1, 틀리면 0뿐이다. 길이에는 아무것도 주지 않았다.",
    play: "학습", pause: "멈춤",
  },
  needs: {
    method: "방식", methods: ["PPO", "DPO", "GRPO + RM", "GRPO + 규칙"],
    slots: ["policy", "π_ref", "reward model", "value model"],
    slotWhat: ["학습하는 모델", "KL을 재려고 얼려 둔 SFT 모델", "답에 점수를 매긴다", "토큰마다 기준선을 낸다"],
    trained: "학습", frozen: "고정", none: "없음",
    dataHead: "데이터:", data: ["프롬프트, 그리고 쌍으로 학습한 reward model", "선호 쌍 (이긴 답, 진 답)", "프롬프트, 그리고 쌍으로 학습한 reward model", "프롬프트와 정답, 그리고 검사 규칙"],
    sampleHead: "학습 중에 답을 뽑나:", sample: ["예, 프롬프트마다", "아니오, 모아 둔 쌍만 본다", "예, 프롬프트마다 G개", "예, 프롬프트마다 G개"],
    memHead: "7B 모델 기준 메모리 (가중치, gradient, optimizer 상태)",
    memNote: "학습하는 모델은 파라미터당 16바이트, 얼려 둔 모델은 2바이트로 셌다. activation과 KV cache는 뺐다.",
  },
  land: {
    xAxis: "KL(π‖π_ref)", yAxis: "진짜 선호", pathLabel: "04절의 β 길", pick: "방식",
    methods: ["RLHF (05절)", "DPO (06절)", "GRPO + RM", "GRPO + 규칙"], acc: "정답률", gold: "진짜 선호",
    notes: [
      "clip 없는 policy gradient로 300번 뽑은 결과. 03절의 꼭대기 π*와 거의 같다.",
      "같은 쌍으로 학습했으니 RLHF와 같은 곳에 도착한다.",
      "KL 계수 0.04로 reward model을 끝까지 믿었다. 인사 답 하나만 남는다.",
      "다른 보상을 최적화했으니 곡선 위가 아닌 곳에 앉는다. 짧은 정답이 대부분이다.",
    ],
  },
};
