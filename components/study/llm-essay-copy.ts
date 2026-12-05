/** Every label drawn on the LLM essay canvases. The essay itself lives in gukbap/llm.json; the numbers come from llm-math.ts. */
export const llmFig = {
  blank: {
    input: "지금까지의 글", book: "메뉴판에 적힌 다음 토큰", drawn: "sampling으로 뽑힌 토큰",
    vocab: "vocabulary 20개 · 칸마다 다음 토큰의 확률 (합 100%)", strip: "0과 1 사이의 수를 하나 뽑아, 떨어진 구간의 토큰을 쓴다",
    u: "뽑은 수", lands: "빈칸에 들어간 토큰", hint: "바늘을 끌어 보자", same: "몇 번을 뽑아도 격자의 숫자는 그대로다",
    noDice: "학습할 때는 뽑지 않는다. 메뉴판의 정답으로 채점만 한다", answerP: "정답 포함에 준 확률", curve: "벌점 −log p", pAxis: "정답에 준 확률 p",
    mode: "쓰임", write: "쓸 때", train: "학습할 때", throw: "주사위 던지기",
  },
  window: {
    presets: [
      { name: "국밥·공깃밥", toks: ["국밥", "에", "공깃밥", "은"] },
      { name: "수육·공깃밥", toks: ["수육", "에", "공깃밥", "은"] },
      { name: "순대·새우젓", toks: ["순대", "에", "새우젓", "은"] },
      { name: "순대·공깃밥", toks: ["순대", "에", "공깃밥", "은"] },
    ] as { name: string; toks: string[] }[],
    reads: "읽는 범위", tokUnit: "토큰", hint: "왼쪽으로 끌기", probs: "다음 토큰의 확률",
    noRow: "이 문맥은 메뉴판 열한 줄에 없다", noNumber: "표가 낼 숫자가 없다",
    row: "표에서 찾은 행", cases: "사례", times: "번", none: "근거로 쓸 문장이 하나도 없다", context: "문맥",
  },
  bpe: {
    merge: "merge", th: "번째", times: "번", none: "아직 음절 그대로다. 이웃한 두 조각의 쌍을 센다",
    next: "다음 후보 (글 전체에서 붙어 나온 횟수)", done: "더 합칠 쌍이 없다",
    unseenLabel: "처음 보는 말", unseen: ["돼지국물", "순대국", "밥"], pieces: "조각",
    trade: "merge할수록", tokens: "글 전체의 토큰 수", vocab: "vocabulary", axis: "merge 횟수", hint: "끌어서 merge", merges: "merge 횟수",
  },
  shift: {
    start: "<시작>", input: "입력", target: "정답", mask: "mask", hint: "왼쪽으로 한 칸",
    pos: "자리", reads: "읽는 것:", must: "맞힐 것:",
    fair: "뒤에 놓인 정답은 causal mask에 가려 읽을 수 없다", copy: "정답이 읽는 범위 안에 있다. 베끼면 끝이다",
    same: "그대로", one: "한 칸 민 것",
  },
  chain: {
    prob: "정답에 준 확률", cum: "누적 loss", sum: "여섯 loss의 합", is: "= −log P(문장)", sentence: "문장",
    mean: "평균 loss", meanNote: "학습 로그에 찍히는 값", reads: "읽는 토큰 수",
  },
  learn: {
    problems: "문제", unit: "개", probs: "모델이 낸 확률 · 초록 눈금은 정답인 문제의 비율", rest: "나머지",
    tick: "화살표: 이번 step에 logit이 움직이는 방향과 크기", loss: "loss", floor: "바닥", stepAxis: "학습 step (로그 눈금)",
    hint: "끌어서 step 바꾸기", context: "문맥", play: "학습 재생", pause: "멈춤", reset: "처음으로",
  },
  tail: {
    dist: "같은 빈칸의 확률 (100 step 학습한 모델)", rest: "나머지 16개", each: "꼬리의 토큰 하나는",
    grid: "같은 빈칸을 200번 채운 결과 (빨간 칸: 꼬리)", tails: "꼬리에서 나온 칸", cellUnit: "개",
    allSame: "200칸 모두 무료", never: "200번 내내 꼬리가 안 나올 확률", how: "고르는 법", asIs: "확률 그대로", greedy: "가장 높은 것만 (greedy)", again: "다시 뽑기",
  },
  knobs: {
    logit: "logit ÷ T", three: "포함·별도·리필", tailN: "나머지 16개", after: "sampling에 쓰는 확률",
    tick: "회색 눈금: 모델이 낸 원래 확률", strip: "정해 둔 무작위 수 100개로 뽑기", tails: "꼬리에서 나온 칸",
    temp: "temperature", topk: "top-k", off: "끔",
  },
  loop: {
    line: "지금까지의 sequence (다음 step의 입력)", stages: ["넣기", "확률", "고르기", "붙이기"],
    runs: "모델 실행", times: "번", inputLen: "입력", tokUnit: "토큰",
    end: "마침표가 붙어 문장이 끝났다", full: "열두 토큰에서 멈췄다",
    seen: "메뉴판에 있던 문장이다", novel: "메뉴판에 없던 문장이다", novel2: "그래도 이음 하나하나는 메뉴판에 있었다",
    fullNote: "한 토큰 모델은 문장이 어디까지 왔는지 모른다",
    cands: "다음 자리의 확률 · 눌러서 고르기", unit: "개", hint: "눌러 보자", reads: "읽는 토큰 수", auto: "확률대로 하나 뽑기", reset: "처음으로",
  },
  many: {
    writing: "쓰는 중 (토큰 아래: 그 토큰이 뽑힌 확률)", last: "방금 쓴 문장 (토큰 아래: 그 토큰이 뽑힌 확률)", idle: "아래에서 한 문장 쓰기를 눌러 보자", history: "지금까지 쓴 문장",
    seenS: "메뉴판 문장", newS: "새 문장", empty: "아직 쓴 문장이 없다", tally: "메뉴판 문장(초록)과 새 문장(빨강)",
    exact: "계산한 값: 메뉴판 문장", topNew: "가장 자주 나온 새 문장", reads: "읽는 토큰 수", one: "한 문장 쓰기", hundred: "100문장 쓰기", clear: "지우기",
  },
  scale: {
    yAxis: "test loss L", xAxis: "parameter 수 N", crowd: "GPT-2 이하 다섯 모델은 전부 0 근처", tenX: "N × 10",
    hint: "끌어서 크기 바꾸기", params: "parameter 수", lossIs: "loss", per10: "N을 10배로 할 때마다 loss",
    solid: "실선: Kaplan 등이 실험한 범위", dashed: "점선: 같은 식을 연장한 것", solidShort: "실선은 실험한 범위, 점선은 연장",
    axis: "축", log: "로그", linear: "선형",
  },
};
