/** Canvas and control labels of the RL essay figures. */
export const rlFig = {
  names: { dock: "테이블", pit: "육수 솥", start: "배식구", pen: "젖은 칸" },
  dirs: ["위", "오른쪽", "아래", "왼쪽"],
  dirTo: ["위로", "오른쪽으로", "아래로", "왼쪽으로"],
  drive: {
    agent: "agent", agentSub: "서빙 로봇", env: "environment", envSub: "홀, 바닥, 솥",
    action: "action a_t", feedback: "state s_t+1, reward r_t+1", feedbackShort: "s_t+1, r_t+1",
    rewards: "이번 episode에 받은 reward", hint: "버튼이나 옆 칸을 눌러 움직여 보자",
    moved: (d: number) => `${["위로", "오른쪽으로", "아래로", "왼쪽으로"][d]} 한 칸`,
    bumped: (d: number) => `${["위는", "오른쪽은", "아래는", "왼쪽은"][d]} 막혀 있어 제자리`,
    slipped: (want: number, got: number) => `${["위를", "오른쪽을", "아래를", "왼쪽을"][want]} 눌렀는데 ${["위로", "오른쪽으로", "아래로", "왼쪽으로"][got]} 미끄러졌다`,
    dock: "테이블에 국밥을 내려놓았다. reward +1, episode 끝", pit: "육수 솥에 부딪혔다. reward −1, episode 끝", time: "40 step이 지났다. 국밥이 다 식었다. episode 끝",
    ret: "return", tally: (d: number, p: number) => `지금까지 테이블 ${d}번, 솥 ${p}번`, again: "처음부터", step: "step",
    noLabel: "어느 방향이 정답이었는지는 끝까지 아무도 말해 주지 않는다",
  },
  visits: {
    policies: ["아무렇게나", "오른쪽만", "길을 아는"], head: "episode 1000개 중 그 칸을 한 번이라도 밟은 비율",
    ends: ["테이블", "솥", "40 step 초과"], never: (n: number) => `한 번도 안 밟은 칸 ${n}개`, trails: "처음 12개 episode의 길",
  },
  trans: {
    cell: "칸", action: "action", slip: "미끄러질 확률", head: "p(s′ | s, a): 이 칸에서 이 방향을 고르면", hint: "칸을 눌러 바꿔 보자",
    intended: "의도한 쪽", veer: "옆으로 샘", stay: "막혀서 제자리", empty: "빈 칸", dockR: "테이블, reward +1", pitR: "육수 솥, reward −1",
    sum: "합", markov: "어떻게 여기까지 왔는지는 상관없다. 지금 칸과 고른 방향만 본다",
  },
  ret: {
    gamma: "할인율 γ", rows: ["지름길, 성공", "지름길, 솥에 부딪힘", "우회로, 성공"], weight: "γ^k", G: "G",
    expect: "policy로 끝없이 굴린 평균 (미끄러질 확률 0.2)", pols: ["지름길만 고집", "우회로"], fall: (p: string) => `지름길 policy가 솥에 부딪힐 확률 ${p}`,
    rewards: "받은 reward와 할인 가중치 γ^k",
  },
  backup: {
    head: "이 칸에서 각 방향을 고르면 받을 기댓값 Q*(s, a)", best: "가장 큰 값이 V*(s)", hint: "칸이나 막대를 눌러 보자",
    calc: "p × (reward + γ × V*(도착 칸))", sum: "합", value: "V*",
  },
  sweep: {
    k: "sweep", play: "재생", pause: "멈춤", start: "배식구 칸", changed: "이번 sweep에 처음 0을 벗어난 칸",
    err: "모든 칸 중 V*와의 가장 큰 차이", bound: "상한 0.9^k × 0.944", errNow: "최대 오차", boundNow: "상한",
  },
  route: {
    slip: "미끄러질 확률", clear: "젖은 칸 말리기", hint: "칸을 눌러 막 걸레질한 젖은 칸(지날 때마다 −0.5)을 만들어 보자", value: "배식구 칸 V*",
    names: { short: "지름길", up: "위쪽 우회로", down: "아래쪽 우회로", other: "다른 길" }, steps: "step", fall: "솥에 부딪힐 확률",
  },
  td: {
    step: "한 step", nextChange: "다음 변화까지", episode: "episode 끝까지", reset: "처음부터", ep: "episode", st: "step",
    explore: "탐험 (ε)", greedy: "Q가 가장 큰 쪽", none: "아직 한 step도 가지 않았다", reward: "reward", target: "목표값",
    update: "Q(s, a)", alpha: "α = 0.2만큼 옮김", zero: "목표값도 0, 지금 Q도 0이라 바뀌는 게 없다", went: "고른 방향",
    landed: "떨어진 칸", maxNext: "도착 칸의 가장 큰 Q", legendHead: "Q(s, 네 방향)", legend: "칸 하나를 네 삼각형으로 나눠, 그 칸에서 각 방향을 고를 때의 Q를 색으로 칠한다. 초록은 +, 빨강은 −.", end: "episode 끝. 다음 step은 배식구에서", done: "기록한 30 episode를 다 봤다",
  },
  qrun: {
    eps: "ε", episode: "episode", play: "재생", pause: "멈춤", vstar: "최적값 0.362", curve: "Q가 가장 큰 쪽만 따를 때 배식구 칸의 value",
    seeds: "회색: 다른 seed 9개", found: (n: number) => `1000 episode 뒤 우회로를 찾은 seed ${n}/10`, value: "지금 value", thisSeed: "seed 7",
  },
  pgrun: {
    episode: "episode", play: "재생", pause: "멈춤", vstar: "최적값 0.362", curve: "배식구 칸의 value J(θ)", pause350: "350에서 멈춰 따로 본다",
    pS: "배식구 칸의 확률", dips: "10 episode 만에 0.05 넘게 떨어진 곳",
  },
  votes: {
    one: "episode 1개", many: "50개 더", all: "4000개 전부", reset: "처음부터", base: "baseline", baseOpts: ["끔", "켬"],
    axis: "이 episode가 '위' logit을 미는 양", up: "위를 올리자", down: "위를 내리자", mean: "지금까지의 평균", truth: "참값 0.0349",
    agree: "맞는 쪽을 가리킨 표", count: "모은 episode", firstUp: "위로 출발", firstLeft: "왼쪽(벽)으로 출발", firstOther: "그 밖",
    sPanel: "350 episode 시점의 배식구 칸", hint: "버튼을 눌러 episode를 굴려 보자", wall: "벽에 부딪혀 제자리",
  },
  curves: {
    methods: ["REINFORCE", "+ baseline", "actor-critic"], episode: "episode", vstar: "최적값 0.362", head: "seed 10개의 배식구 칸 value",
    dips: "뒷걸음질 (10 episode에 0.05 넘게 하락)", finals: "1000 episode 뒤", slowest: "300 episode 때 가장 느린 seed",
  },
  gae: {
    lam: "λ", truth: "참값 Q(배식구, 위) = 0.308", head: "위로 출발한 episode 1072개, 각자의 Q(배식구, 위) 추정", mean: "평균",
    bias: "치우침", sd: "표준편차", rmse: "RMSE", curve: "λ에 따른 오차", critic: "critic이 본 배식구 칸 V̂ = 0.038",
    l0: "λ = 0: δ 하나, critic을 그대로 믿는다", l1: "λ = 1: return 그대로",
  },
  step: {
    batch: "batch", head: "350 episode의 policy에서 한 걸음", pred: "옛 data의 예측", real: "실제 J", start: "고치기 전 0.266",
    kl: "KL(π_old ‖ π_new)", trust: "KL ≤ 0.01", eta: "걸음 크기 η", hint: "점을 끌어 걸음을 키워 보자", others: "회색: 다른 batch의 실제 J",
    policy: "새 policy",
  },
  clip: {
    sign: "advantage", signs: ["A > 0", "A < 0"], eps: "ε", r: "r = π_new / π_old", obj: "min(r A, clip(r, 1 − ε, 1 + ε) A)", raw: "r A (자르지 않은 값)",
    flat: "평평: 더 밀 이유가 없다", zero: "기울기가 0이라 이 sample은 policy를 더 밀지 않는다", slope: "기울기", hint: "r을 끌어 보자", keep: "잘못 간 쪽은 그대로 둔다",
  },
  ppo: {
    clip: "clip", opts: ["끔", "켬"], iter: "반복 (batch 하나 = episode 10개, 10 epoch)", vstar: "최적값 0.362",
    below: (n: number) => `0.3 아래로 끝난 seed ${n}/10`, seedPick: "seed", final: "마지막 policy",
  },
};
