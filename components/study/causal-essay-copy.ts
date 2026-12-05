/** Every label drawn on the causal-inference figures (kept out of the components so the wording lives in one place). */

export const causalFig = {
  arm: { A: "수육 받음", B: "안 받음" },
  armShort: { A: "받음", B: "안 받음" },
  armWho: { A: "받은 쪽", B: "안 받은 쪽" },
  kind: { new: "신규", reg: "단골" },
  split: {
    view: "보기", views: ["합쳐서", "단골과 신규로 나눠서"],
    people: "명", ok: "다시 옴", bad: "안 옴", bigDot: "큰 점 = 단골",
    revisit: "재방문",
    merged: (who: string, d: string) => `합쳐 보면 ${who}이 ${d} 높다`,
    splitV: (dn: string, dr: string, who: string) => `나눠 보면 신규에서 ${who}이 ${dn}, 단골에서도 ${who}이 ${dr} 높다`,
  },
  mix: {
    x: "그룹 안 단골의 비율", y: "재방문율", hint: "끌어서 비율을 바꿔 보자", all: "손님 전체 50%",
    own: (x: string) => `장부의 ${x}`, at: "이 비율에서", gap: "받음 − 안 받음", always: (who: string) => `어느 비율에서나 ${who}이 위`,
    table: "장부의 비교",
  },
  cells: {
    yA: "Y(1)", yB: "Y(0)", eff: "효과", god: "신의 눈", gods: ["끔", "켬"], preset: "배정", presets: ["단골에게 수육", "동전으로"],
    hint: "손님을 눌러 수육을 줬다 뺐다 해 보자", seen: "보이는 칸으로 계산", truth: "신의 눈으로 계산", got: { A: "받은 손님", B: "안 받은 손님" },
    naive: "단순 비교", allA: "모두 받았다면", allB: "아무도 안 받았다면", ate: "ATE", hidden: "볼 수 없음", groupS: "신규 12명", groupL: "단골 12명",
  },
  drift: {
    s: "사장님이 단골 여부를 보는 정도", ticks: ["거꾸로", "안 봄", "장부 그대로"], reg: "단골", rate: "재방문", naive: "단순 비교", ate: "ATE (신의 눈)",
    chartY: "받음 − 안 받음", hint: "끌어서 규칙을 바꿔 보자", gap: "어긋남 (단순 비교 − ATE)", fresh: "신규",
  },
  coin: {
    rule: "배정", rules: ["동전", "사장님의 확률"], one: "한 번 던지기", hundred: "100번 더", thousand: "1000번 더", reset: "처음부터",
    reg: "단골", thisOne: "이번 단순 비교", hist: "던질 때마다 단순 비교 하나", ate: "ATE", mean: "평균", draws: "번",
    press: "동전을 던져 보자", spread: "표준편차",
  },
  three: {
    world: "구조", worlds: ["X←Z→Y", "X→Z→Y", "X→Z←Y"], cut: "Z로 나누기", cuts: ["끔", "켬"],
    roles: ["Z = confounder", "Z = mediator", "Z = collider"], all: "전체", within: (z: number) => `Z = ${z} 안에서`,
    names: [
      { X: "수육", Y: "재방문", Z: "단골 여부" },
      { X: "수육", Y: "재방문", Z: "만족" },
      { X: "서비스 고마움", Y: "음식 불만", Z: "후기 작성" },
    ],
  },
  story: {
    z: "Z는", stories: ["단골 여부 (수육 전)", "만족 (식사 뒤, 가상)"], xs: ["그룹 안 단골의 비율", "그룹 안 만족한 손님의 비율"],
    zName: ["단골 여부", "만족"], zLow: ["신규", "불만족"], zHigh: ["단골", "만족"], xName: "수육", yName: "재방문",
    rule: ["Z가 수육보다 먼저: 같은 구성에서 비교", "Z가 수육의 결과: 각자의 구성 그대로 비교"],
    winner: (who: string) => `${who}이 낫다`,
  },
  berk: {
    x: "서비스가 고마운 정도", y: "음식 불만", line: "후기를 쓰는 선", hint: "선을 끌어 올리고 내려 보자", show: "보기", shows: ["모두", "후기 쓴 사람만"],
    everyone: (n: number) => `손님 ${n}명 전체`, inside: (n: number) => `후기 쓴 ${n}명`, r: "r",
  },
  service: {
    mode: "계산", modes: ["보기 P(y|x)", "하기 P(y|do(x))"], width: "폭 = 그 그룹의 손님 구성", height: "높이 = 신규·단골별 재방문율",
    area: "넓이 = 재방문율", z: "단골 여부", x: "수육", y: "재방문", doing: "do(x)", seeing: "사장님이 고름",
  },
  adjust: {
    names: { Z: "단골 정도", X: "수육", M: "만족", Y: "재방문", C: "후기 작성" },
    hint: "Z, M, C를 눌러 회귀에 넣어 보자", paths: "X와 Y를 잇는 길", open: "열림", closed: "막힘",
    kinds: { direct: "효과 (직접)", viaM: "효과 (M을 거침)", back: "뒷문 (Z)", coll: "collider (C)" },
    est: "X의 계수", truth: "진짜 효과", set: "넣은 변수", none: "없음",
  },
  weights: {
    t: "가중치", ts: ["안 줌", "1 / e"], wsum: "가중치 합", reg: "단골", rate: "재방문율", per: (v: string) => `신규로 수육을 받은 한 명 = ${v}명 몫`,
    people: "명", real: "실제 인원",
  },
  overlap: {
    s: "사장님이 단골 여부를 보는 정도", pA: { reg: "단골이면 수육 확률", new: "신규면 수육 확률" }, maxW: "가장 큰 가중치", naive: "단순 비교", ipw: "IPW", ate: "ATE",
    sd: "표준편차", mean: "평균", draws: "매번 새로 배정해 400번 계산 (높이는 각자의 최대에 맞춤)",
  },
  shortcut: {
    p: "본점에서 접시 색이 맞는 비율", env: "시험 지점", envs: ["본점", "새 분점", "뒤집힌 분점"],
    shapeRow: ["수육처럼 생김", "순대처럼 생김"], plateCol: ["빨간 접시", "흰 접시"], call: "모델", meat: "수육", other: "순대", share: "데이터의", hit: "맞힘",
    trainAcc: "본점 정확도", testAcc: "시험 지점 정확도", shapeOnly: "고기 모양만 봤다면 어디서나 75%", usesPlate: "엇갈리는 칸에서 접시 색 편을 든다", usesShape: "엇갈리는 칸에서 고기 모양 편을 든다",
    disagree: "점선 칸: 고기 모양과 접시 색이 서로 다른 답을 가리킴",
  },
  envs: {
    p2: "2호점에서 접시 색이 맞는 비율", showTest: "새 분점", shows: ["숨김", "보임"], y: "단서가 '수육'이라고 할 때 진짜 수육일 확률",
    places: ["본점", "2호점", "새 분점"], shape: "고기 모양", bg: "접시 색", invariant: "두 지점에서 변하지 않는 단서", irm: "IRM이 남기는 단서", erm: "ERM (두 지점을 합쳐 학습)",
    test: "새 분점 정확도", and: ", ",
  },
};
