/** Canvas and control labels of the GNN essay figures. The running graph is a broth supply network of 34 places:
 *  place 1 is the 본점 kitchen, place 34 the 육수 공장, the other 32 are 가게 linked by who passes broth or goods to whom. */
const HUB_A = 0, HUB_B = 33;

export const gnnFig = {
  sides: { hi: "본점 쪽", john: "공장 쪽", none: "아직 모름" },
  /** Short side names for readouts such as "공장 50.7%". */
  short: { hi: "본점", john: "공장" },
  m: (i: number) => (i === HUB_A ? "본점" : i === HUB_B ? "공장" : `가게 ${i + 1}`),
  reset: "처음으로",
  adj: {
    graph: "육수 거래망", matrix: "인접 행렬 A (34 × 34)", cell: "칸 (i, j) = 1: i번과 j번 사이에 거래가 있다",
    renumber: "번호 다시 매기기", original: "원래 번호", ways: "번호를 매기는 방법 34! ≈ 2.95 × 10³⁸가지",
    hint: "가게를 눌러 보자", row: (n: number, d: number) => `${n}번 줄: 거래처 ${d}곳`, numbering: (k: number) => (k === 0 ? "처음 장부 번호" : `다시 매긴 번호 #${k}`),
    same: "그림은 그대로, 행렬은 딴판",
  },
  perm: {
    mlp: "행렬을 펴서 읽는 MLP", rule: "이웃만 보는 규칙", mlpSub: "행렬 1156칸을 읽고 칸마다 답. 처음 번호로 34곳의 답을 다 외웠다", mlpSubShort: "행렬 1156칸을 읽고 칸마다 답, 정답을 다 외움", ruleSub: "자기와 거래처의 평균을 3번",
    renumber: "번호 다시 매기기", original: "원래 번호", correct: "맞힌 가게", of: "/ 32", numbering: (k: number) => (k === 0 ? "처음 장부 번호" : `다시 매긴 번호 #${k}`),
    wrong: "틀림",
  },
  spread: {
    round: "round", reached: "증거가 닿은 가게", tied: "양쪽 증거가 같아 동점", correct: "맞힌 가게", of: "/ 32",
    field: (name: string, k: number, c: number) => `${name}의 receptive field: ${k} hop 안 ${c}곳`, hint: "가게를 눌러 보자",
    state: "지금 값 (본점 증거, 공장 증거)", msg: "거래처들이 보내는 값", empty: "아직 아무 증거도 없다",
  },
  agg: {
    how: "모으는 법", hows: ["sum", "mean", "max"], plane: "round 2의 값", xAxis: "본점 증거", yAxis: "공장 증거",
    tie: "동점선", friends: (name: string, d: number) => `${name}의 거래처 ${d}곳`, result: "모은 결과", verdict: "판정", hint: "다른 가게도 눌러 보자",
    ray: "mean과 같은 방향",
    wrongNote: (truth: string) => `실제로는 ${truth}`,
  },
  norm: {
    how: "무게", hows: ["sum: Ã", "mean: D̃⁻¹Ã", "GCN: D̃^(−1/2) Ã D̃^(−1/2)"], short: ["sum", "mean", "GCN"],
    total: "받는 무게의 합", after: "모두 1에서 시작해 3번 곱한 값", bars: "가게별 값 (거래처 수 순)", maxmin: "가장 큰 값 / 가장 작은 값",
    heavy: "가장 무거운 거래처", light: "가장 가벼운 거래처", hint: "가게를 눌러 보자", friends: "거래처",
  },
  train: {
    graph: "그래프", graphs: ["Â 사용 (GCN)", "Â = I (그래프 없이)"], play: "재생", pause: "멈춤", step: "step", correct: "맞힌 가게", of: "/ 32",
    loss: "loss (본점, 공장)", plane: "두 logit (z_본점, z_공장)", line: "경계 z_본점 = z_공장", labeled: "라벨을 준 두 곳", hiSide: "본점 쪽으로 판정", johnSide: "공장 쪽으로 판정",
  },
  smooth: {
    L: "곱한 횟수 L", strip: "공장 증거의 몫", tie: "동점 50%", correct: "맞힌 가게", of: "/ 32", range: "몫의 폭 (가장 큰 값 − 가장 작은 값)",
    limit: (v: string) => `모두 ${v}로 모인다`, hi: "본점", john: "공장",
  },
  eigen: {
    L: "곱한 횟수 L", bars: "Â의 eigenvalue 34개: 막대 = λ, 칠한 부분 = |λ|^L", l1: "λ₁ = 1", chart: "몫의 폭 (log 눈금)", rate: "λ₂^L",
    survive: "살아남는 방향: λ₁ 하나", now: "지금",
  },
  attn: {
    model: "모델", models: ["GCN", "GAT"], share: "받는 몫", pred: "이 가게의 답", hint: "가게를 눌러 보자", self: "자기",
    truth: (s: string) => `실제: ${s}`, wrong: "틀림", right: "맞음", label: "라벨", gcnNote: "거래처 수로 정해진 무게", gatNote: "학습한 attention (둘째 layer)",
  },
  score: {
    scale: "a_r 배율", member: "가게", stick: "모든 가게가 쓰는 잣대 a_r · z_j", weights: "이 가게가 거래처에게 주는 attention",
    pred: "이 가게의 답", trained: "학습된 값 1", uniform: "0이면 모두 같은 몫: mean", reverse: "음수면 잣대를 거꾸로 쓴다: 공장 쪽으로 쏠림", hiEnd: "본점 쪽", johnEnd: "공장 쪽",
  },
  wl: {
    pair: "두 거래망", pairs: ["한 줄 vs 고리 + 둘", "큰 고리 vs 작은 고리 둘", "decalin vs bicyclopentyl"], round: "round",
    hist: "색 히스토그램", split: (r: number) => `round ${r}에서 히스토그램이 갈린다: 다른 그래프`, same: "아직 히스토그램이 같다",
    never: "몇 round를 돌려도 같다: WL은 둘을 구별하지 못한다", names: [["여섯 곳 한 줄", "네 곳 고리 + 두 곳"], ["여섯 곳 고리", "세 곳 고리 둘"], ["decalin", "bicyclopentyl"]],
  },
  mset: {
    preset: "예", presets: ["모두 같은 색", "{초록, 빨강} vs {초록, 빨강, 빨강}", "{초록, 빨강} vs 두 배"], tap: "이웃을 누르면 색이 바뀐다", add: "+ 이웃", remove: "− 이웃",
    v: "v", v2: "v′", same: "같다: 구별 못 함", diff: "다르다", aggs: ["sum", "mean", "max"], red: "빨강", green: "초록",
  },
  sample: {
    S: "이웃 샘플 수 S", redraw: "다시 뽑기", tree: (name: string) => `${name}의 computation tree`, l1: "1 hop: S곳", l2: "2 hop: 각자 S곳",
    cost: "계산에 드는 node", full: "샘플 없이", friends: (d: number) => `거래처 ${d}곳`, est: "2 hop 평균 (02절 round 2의 공장 몫)", exact: "전부 쓴 값", sampled: "샘플로 낸 값", hint: "가게를 눌러 보자",
  },
  readout: {
    rounds: "readout 전에 돈 round", mols: ["ethanol", "dimethyl ether"], formula: "C₂H₆O", bp: ["끓는점 약 78 °C", "끓는점 약 −24 °C"],
    hist: "readout: node 값을 모두 더한 것", same: "readout이 같다: 두 분자를 구별 못 한다", diff: "readout이 다르다: 구별된다",
    note: "색 = 원소 + 이웃 원소의 multiset (WL)",
  },
  mask: {
    mode: "attention 범위", modes: ["거래처만 (GAT)", "모두 (mask 없음)"], matrix: "attention mask (34 × 34)", friends: "거래처와 자기에게 간 attention",
    correct: "맞힌 가게", of: "/ 32", top: "가장 많이 받는 가게", hint: "가게를 눌러 보자", pred: "이 가게의 답",
  },
  pos: {
    k: "eigenvector", line: (k: number) => `v${"₀₁₂₃₄₅₆₇"[k]}의 값`, split: "0을 기준으로 가르면", correct: "맞힌 곳", of: "/ 34", lambda: "eigenvalue",
    neg: "음수", posv: "양수",
  },
};
