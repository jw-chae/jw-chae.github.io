/** Canvas and control labels of the GNN essay figures. */
export const gnnFig = {
  sides: { hi: "Mr. Hi 편", john: "John A. 편", none: "아직 모름" },
  m: (i: number) => `회원 ${i + 1}`,
  reset: "처음으로",
  adj: {
    graph: "친구 관계 그래프", matrix: "인접 행렬 A (34 × 34)", cell: "칸 (i, j) = 1: 회원 i와 j가 친구",
    renumber: "번호 다시 매기기", original: "원래 번호", ways: "번호를 매기는 방법 34! ≈ 2.95 × 10³⁸가지",
    hint: "회원을 눌러 보자", row: (n: number, d: number) => `회원 ${n}의 줄: 친구 ${d}명`, numbering: (k: number) => (k === 0 ? "논문의 번호" : `다시 매긴 번호 #${k}`),
    same: "그림은 그대로, 행렬은 딴판",
  },
  perm: {
    mlp: "행렬을 펴서 읽는 MLP", rule: "이웃만 보는 규칙", mlpSub: "행렬 1156칸을 읽고 칸마다 답. 원래 번호로 34명의 답을 다 외웠다", mlpSubShort: "행렬 1156칸을 읽고 칸마다 답, 정답을 다 외움", ruleSub: "자기와 친구의 평균을 3번",
    renumber: "번호 다시 매기기", original: "원래 번호", correct: "맞힌 회원", of: "/ 32", numbering: (k: number) => (k === 0 ? "논문의 번호" : `다시 매긴 번호 #${k}`),
    wrong: "틀림",
  },
  spread: {
    round: "round", reached: "증거가 닿은 회원", tied: "양쪽 증거가 같아 동점", correct: "맞힌 회원", of: "/ 32",
    field: (n: number, k: number, c: number) => `회원 ${n}의 receptive field: ${k} hop 안 ${c}명`, hint: "회원을 눌러 보자",
    state: "지금 값 (Mr. Hi 증거, John A. 증거)", msg: "친구들이 보내는 값", empty: "아직 아무 증거도 없다",
  },
  agg: {
    how: "모으는 법", hows: ["sum", "mean", "max"], plane: "round 2의 값", xAxis: "Mr. Hi 증거", yAxis: "John A. 증거",
    tie: "동점선", friends: (n: number, d: number) => `회원 ${n}의 친구 ${d}명`, result: "모은 결과", verdict: "판정", hint: "다른 회원도 눌러 보자",
    ray: "mean과 같은 방향",
    wrongNote: (truth: string) => `실제로는 ${truth}`,
  },
  norm: {
    how: "무게", hows: ["sum: Ã", "mean: D̃⁻¹Ã", "GCN: D̃^(−1/2) Ã D̃^(−1/2)"], short: ["sum", "mean", "GCN"],
    total: "받는 무게의 합", after: "모두 1에서 시작해 3번 곱한 값", bars: "회원별 값 (친구 수 순)", maxmin: "가장 큰 값 / 가장 작은 값",
    heavy: "가장 무거운 친구", light: "가장 가벼운 친구", hint: "회원을 눌러 보자", friends: "친구",
  },
  train: {
    graph: "그래프", graphs: ["Â 사용 (GCN)", "Â = I (그래프 없이)"], play: "재생", pause: "멈춤", step: "step", correct: "맞힌 회원", of: "/ 32",
    loss: "loss (회원 1, 34)", plane: "두 logit (z_Hi, z_John)", line: "경계 z_Hi = z_John", labeled: "라벨을 준 두 사람", hiSide: "Mr. Hi 쪽으로 판정", johnSide: "John A. 쪽으로 판정",
  },
  smooth: {
    L: "곱한 횟수 L", strip: "John A. 증거의 몫", tie: "동점 50%", correct: "맞힌 회원", of: "/ 32", range: "몫의 폭 (가장 큰 값 − 가장 작은 값)",
    limit: (v: string) => `모두 ${v}로 모인다`, hi: "회원 1", john: "회원 34",
  },
  eigen: {
    L: "곱한 횟수 L", bars: "Â의 eigenvalue 34개: 막대 = λ, 칠한 부분 = |λ|^L", l1: "λ₁ = 1", chart: "몫의 폭 (log 눈금)", rate: "λ₂^L",
    survive: "살아남는 방향: λ₁ 하나", now: "지금",
  },
  attn: {
    model: "모델", models: ["GCN", "GAT"], share: "받는 몫", pred: "이 회원의 답", hint: "회원을 눌러 보자", self: "자기",
    truth: (s: string) => `실제: ${s}`, wrong: "틀림", right: "맞음", gcnNote: "친구 수로 정해진 무게", gatNote: "학습한 attention (둘째 layer)",
  },
  score: {
    scale: "a_r 배율", member: "회원", stick: "모든 회원이 쓰는 잣대 a_r · z_j", weights: "이 회원이 친구에게 주는 attention",
    pred: "이 회원의 답", trained: "학습된 값 1", uniform: "0이면 모두 같은 몫: mean", reverse: "음수면 잣대를 거꾸로 쓴다: John A. 쪽으로 쏠림", hiEnd: "Mr. Hi 쪽", johnEnd: "John A. 쪽",
  },
  wl: {
    pair: "두 그래프", pairs: ["6-path vs 사각형+선", "육각형 vs 삼각형 둘", "decalin vs bicyclopentyl"], round: "round",
    hist: "색 히스토그램", split: (r: number) => `round ${r}에서 히스토그램이 갈린다: 다른 그래프`, same: "아직 히스토그램이 같다",
    never: "몇 round를 돌려도 같다: WL은 둘을 구별하지 못한다", names: [["6-path", "사각형 + 선"], ["육각형", "삼각형 둘"], ["decalin", "bicyclopentyl"]],
  },
  mset: {
    preset: "예", presets: ["모두 같은 색", "{초록, 빨강} vs {초록, 빨강, 빨강}", "{초록, 빨강} vs 두 배"], tap: "이웃을 누르면 색이 바뀐다", add: "+ 이웃", remove: "− 이웃",
    v: "v", v2: "v′", same: "같다: 구별 못 함", diff: "다르다", aggs: ["sum", "mean", "max"], red: "빨강", green: "초록",
  },
  sample: {
    S: "이웃 샘플 수 S", redraw: "다시 뽑기", tree: (n: number) => `회원 ${n}의 computation tree`, l1: "1 hop: S명", l2: "2 hop: 각자 S명",
    cost: "계산에 드는 node", full: "샘플 없이", friends: (d: number) => `친구 ${d}명`, est: "2 hop 평균 (02절의 round 2 값)", exact: "전부 쓴 값", sampled: "샘플로 낸 값", hint: "회원을 눌러 보자",
  },
  readout: {
    rounds: "readout 전에 돈 round", mols: ["ethanol", "dimethyl ether"], formula: "C₂H₆O", bp: ["끓는점 약 78 °C", "끓는점 약 −24 °C"],
    hist: "readout: node 값을 모두 더한 것", same: "readout이 같다: 두 분자를 구별 못 한다", diff: "readout이 다르다: 구별된다",
    note: "색 = 원소 + 이웃 원소의 multiset (WL)",
  },
  mask: {
    mode: "attention 범위", modes: ["친구만 (GAT)", "모두 (mask 없음)"], matrix: "attention mask (34 × 34)", friends: "친구와 자기에게 간 attention",
    correct: "맞힌 회원", of: "/ 32", top: "가장 많이 받는 회원", hint: "회원을 눌러 보자", pred: "이 회원의 답",
  },
  pos: {
    k: "eigenvector", line: (k: number) => `v${"₀₁₂₃₄₅₆₇"[k]}의 값`, split: "0을 기준으로 가르면", correct: "맞힌 회원", of: "/ 34", lambda: "eigenvalue",
    neg: "음수", posv: "양수",
  },
};
