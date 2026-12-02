/** Every label drawn on the causal-inference figures (kept out of the components so the wording lives in one place). */

export const causalFig = {
  arm: { A: "A 개복 수술", B: "B 내시경 수술" },
  armShort: { A: "A", B: "B" },
  size: { small: "작은 돌", large: "큰 돌" },
  split: {
    view: "보기", views: ["합쳐서", "돌 크기로 나눠서"],
    people: "명", ok: "성공", bad: "실패", bigDot: "큰 점 = 큰 돌 (2 cm 이상)",
    merged: (who: string, d: string) => `합쳐 보면 ${who}가 ${d} 높다`,
    splitV: (ds: string, dl: string) => `나눠 보면 작은 돌에서 A가 ${ds}, 큰 돌에서도 A가 ${dl} 높다`,
  },
  mix: {
    x: "그룹 안 큰 돌 환자의 비율", y: "성공률", hint: "끌어서 비율을 바꿔 보자", all: "병원 전체 49%",
    own: (x: string) => `실제 ${x}`, at: "이 비율에서", gap: "A − B", always: "어느 비율에서나 A가 위",
    table: "실제 표의 비교",
  },
  cells: {
    yA: "Y(A)", yB: "Y(B)", eff: "효과", god: "신의 눈", gods: ["끔", "켬"], preset: "배정", presets: ["큰 돌은 A", "동전으로"],
    hint: "환자를 눌러 수술을 바꿔 보자", seen: "보이는 칸으로 계산", truth: "신의 눈으로 계산", got: (x: string) => `${x}를 받은 사람`,
    naive: "단순 비교", allA: "모두 A였다면", allB: "모두 B였다면", ate: "ATE", hidden: "볼 수 없음", groupS: "작은 돌 12명", groupL: "큰 돌 12명",
  },
  drift: {
    s: "의사가 돌 크기를 보는 정도", ticks: ["거꾸로", "안 봄", "이 병원"], large: "큰 돌", rate: "성공", naive: "단순 비교", ate: "ATE (신의 눈)",
    chartY: "A − B", chartX: "의사가 돌 크기를 보는 정도", hint: "끌어서 규칙을 바꿔 보자", gap: "어긋남 (단순 비교 − ATE)", small: "작은 돌",
  },
  coin: {
    rule: "배정", rules: ["동전", "병원의 확률"], one: "한 번 던지기", hundred: "100번 더", thousand: "1000번 더", reset: "처음부터",
    large: "큰 돌", thisOne: "이번 단순 비교", hist: "던질 때마다 단순 비교 하나", ate: "ATE", mean: "평균", draws: "번",
    press: "동전을 던져 보자", spread: "표준편차",
  },
  three: {
    world: "구조", worlds: ["X←Z→Y", "X→Z→Y", "X→Z←Y"], cut: "Z로 나누기", cuts: ["끔", "켬"],
    roles: ["Z = confounder", "Z = mediator", "Z = collider"], all: "전체", within: (z: number) => `Z = ${z} 안에서`,
  },
  story: {
    z: "Z는", stories: ["돌 크기 (수술 전)", "출혈 (수술 뒤, 가상)"], xs: ["그룹 안 큰 돌 환자의 비율", "그룹 안 출혈 환자의 비율"],
    zName: ["돌 크기", "출혈"], zLow: ["작은 돌", "출혈 없음"], zHigh: ["큰 돌", "출혈"], xName: "수술", yName: "성공",
    rule: ["Z가 수술보다 먼저: 같은 구성에서 비교", "Z가 수술의 결과: 각자의 구성 그대로 비교"],
    winner: (x: string) => `${x}가 낫다`,
  },
  berk: {
    x: "결석 증상", y: "당뇨 증상", line: "입원하는 선", hint: "선을 끌어 올리고 내려 보자", show: "보기", shows: ["모두", "병원 안만"],
    everyone: (n: number) => `${n}명 전체`, inside: (n: number) => `입원한 ${n}명`, admitted: "입원", r: "r",
  },
  surgery: {
    mode: "계산", modes: ["보기 P(y|x)", "하기 P(y|do(x))"], width: "폭 = 그 그룹의 구성", height: "높이 = 돌 크기별 성공률",
    area: "넓이 = 성공률", z: "돌 크기", x: "수술", y: "성공", doing: "do(x)", seeing: "의사가 고름",
  },
  adjust: {
    names: { Z: "돌 크기", X: "수술", M: "남은 조각", Y: "성공", C: "재수술" },
    hint: "Z, M, C를 눌러 회귀에 넣어 보자", paths: "X와 Y를 잇는 길", open: "열림", closed: "막힘",
    kinds: { direct: "효과 (직접)", viaM: "효과 (M을 거침)", back: "뒷문 (Z)", coll: "collider (C)" },
    est: "X의 계수", truth: "진짜 효과", set: "넣은 변수", none: "없음",
  },
  weights: {
    t: "가중치", ts: ["안 줌", "1 / e"], wsum: "가중치 합", large: "큰 돌", rate: "성공률", per: (v: string) => `작은 돌로 A를 받은 한 명 = ${v}명 몫`,
    people: "명", real: "실제 인원",
  },
  overlap: {
    s: "의사가 돌 크기를 보는 정도", pA: (z: string) => `${z}이면 A 확률`, maxW: "가장 큰 가중치", naive: "단순 비교", ipw: "IPW", ate: "ATE",
    sd: "표준편차", mean: "평균", draws: "매번 새로 배정해 400번 계산 (높이는 각자의 최대에 맞춤)",
  },
  shortcut: {
    p: "학습 장소에서 배경이 맞는 비율", env: "시험 장소", envs: ["학습한 곳", "새 곳", "뒤집힌 곳"], envP: ["배경이 학습 때만큼 맞음", "배경이 50%만 맞음", "배경이 10%만 맞음"],
    shapeRow: ["소처럼 생김", "낙타처럼 생김"], bgCol: ["풀밭", "모래"], call: "모델", cow: "소", camel: "낙타", share: "데이터의", hit: "맞힘",
    trainAcc: "학습 장소 정확도", testAcc: "시험 장소 정확도", shapeOnly: "모양만 썼다면 어디서나 75%", usesBg: "엇갈리는 칸에서 배경 편을 든다", usesShape: "엇갈리는 칸에서 모양 편을 든다",
    disagree: "점선 칸: 모양과 배경이 서로 다른 답을 가리킴",
  },
  envs: {
    p2: "장소 2에서 배경이 맞는 비율", showTest: "새 장소", shows: ["숨김", "보임"], y: "단서가 '소'라고 할 때 진짜 소일 확률",
    places: ["장소 1", "장소 2", "새 장소"], shape: "모양", bg: "배경", invariant: "학습 장소 둘에서 변하지 않는 단서", irm: "IRM이 남기는 단서", erm: "ERM (전부 합쳐 학습)",
    test: "새 장소 정확도", and: ", ",
  },
};
