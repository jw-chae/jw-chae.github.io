/** Every label drawn on the skip essay canvases (skip-figs-a.tsx, skip-figs-b.tsx). The essay text lives in gukbap/skip.json.
 *  The scene: an order ticket is a token, the kitchen staff are the experts, the counter is the router. An order's two numbers are
 *  [양, 맵기]: portion (0 normal, + bigger) and heat (0 house standard, + hotter, − milder). The diffusion half draws one picture of
 *  국밥 as a point whose two numbers are how red and how clear the broth is. */
export const skipFig = {
  router: {
    token: "주문", hot: "얼큰 곱빼기", mild: "순한 특", hint: "x 끝을 잡고 돌려보자", exp: "번", head: "router logit과 weight",
    top: "top-2", off: "계산 안 함", renorm: "고른 둘 사이에서 다시 맞춘 weight", region: "옅은 색: 그 자리에서 1위인 직원",
    axisX: "양", axisY: "맵기",
  },
  mix: {
    token: "주문", hot: "얼큰 곱빼기", mild: "순한 특", k: "섞는 직원", k1: "1명", k2: "2명", all: "넷 다", exp: "번",
    y: "y", out: "이 layer의 출력", yAll: "넷 다 섞은 출력", ghost: "넷 다 섞은 y", dropped: "버린 weight", gap: "두 출력의 차이",
    faint: "옅은 화살표: 부르지 않은 직원의 E(x)는 계산하지 않는다",
  },
  store: {
    n: "expert 수", k: "주문마다 부르는 expert", token: "주문", lit: "한 번이라도 켜진 expert", mem: "메모리에 두는 숫자",
    used: "주문 하나가 곱하는 숫자", unit: "억 개", gb: "16비트로", mixtral: "Mixtral", cell: "칸 하나 = Mixtral 8x7B의 expert 하나, 32개 layer",
  },
  balance: {
    push: "1번 logit에 더하는 값", exp: "번", slots: "capacity 2", over: "넘친 주문: 이 layer를 건너뛴다", f: "f 고른 비율", P: "P weight의 평균",
    loss: "N·Σ f·P", down: "loss를 줄이는 쪽: 1번 logit을 내린다", even: "f가 고르면 미는 힘이 0이다", legend: "1 얼큰 곱빼기 · 2 순한 특",
    axisX: "양", axisY: "맵기",
  },
  mask: {
    token: "주문", rare: "땡초 국밥 4번", freq: "얼큰 곱빼기 12번", rareName: "땡초 국밥", freqName: "얼큰 곱빼기", rule: "배정 방식", learned: "학습되는 router",
    hash: "고정 배정", mask: "MaskMoE", clock: "학습 진행", start: "시작", end: "끝", hint: "학습 시계를 끌어보자", play: "처음부터 재생", logit: "logit",
    maskRow: "mask", weight: "weight", fixed: "고정", exp: "번", experts: "맡은 직원", most: "한 직원이 본 최대", times: "회", count: "명",
    turn: "router가 돈 각도",
  },
  drift: {
    step: "step", hint: "끌어서 step을 넘겨보자", change: "앞 step과의 차이", chart: "step마다 앞 step과의 v 차이", guess: "짐작한 도착점",
    share: "짐작 속 맑은 국물과 빨간 국물의 weight", v: "−v", play: "재생", start: "출발", axisX: "붉은 정도", axisY: "맑은 정도",
  },
  /** The two clusters of training pictures. */
  blob: { clear: "맑은 국물", red: "빨간 국물", clearShort: "맑은", redShort: "빨간" },
  reuse: {
    n: "신경망을 부르는 간격", every: "step마다", calls: "부른 횟수", speed: "배 빠르게", dev: "끝점 차이", full: "매 step 부른 길", path: "다시 쓴 길",
    called: "부른 step", reused: "다시 쓴 step", times: "번", start: "출발", chart: "출발점 200개의 평균 끝점 차이", axis: "부른 횟수", hint: "점을 눌러 간격을 바꿔보자",
  },
  where: {
    preset: "배치", three: "3 step마다", early: "앞에 몰아서", best: "가장 좋은 7번", custom: "직접 고름", tap: "칸을 눌러 부를 step을 바꿔보자",
    calls: "부른 횟수", dev: "끝점 차이", change: "step마다 앞 step과의 v 차이", on: "부름", off: "다시 씀", step: "step", start: "출발",
  },
  cfg: {
    head: "s = 3", du: "δu", dc: "δc", sdu: "(1 − s)δu", sdc: "s·δc", dp: "δp", hint: "δc 끝을 잡고 돌려보자", mean: "두 branch 오차의 평균",
    np: "‖δp‖", ratio: "평균의", times: "배", cos: "cos(δu, δc)", preset: "오차", drag: "직접", s1: "1 step의 실제 오차", s7: "7 step의 실제 오차",
    real: "실제 크기", formula: "δp = (1 − s)δu + s·δc",
  },
  spread: {
    stage: "단계", stages: ["다시 쓰기만", "다음 계산으로 고치기"], truth: "매 step 계산한 답", stair: "다시 쓴 답", fixed: "고친 답",
    comp: "v의 가로 성분 (붉은 정도 축)", called: "부른 step", innov: "anchor innovation", step: "step",
  },
  walk: {
    gap: "부르는 간격", calls: "부른 횟수", reuse: "다시 쓰기만", fixed: "고친 뒤", dev: "끝점 차이", better: "출발점 200개 중 고친 쪽이 더 가까운 점",
    tail: "고칠 근거가 없는 step", anchors: "부른 step", full: "매 step 부른 길", step: "step", count: "개",
  },
};
