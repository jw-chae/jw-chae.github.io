/** Every label drawn on the generative chapter's canvases or written on the controls. The prose lives in gukbap/generative.json. */
export const genFig = {
  pool: {
    orig: "원본 64 × 64", small: "줄인 것", back: "되살린 것", down: "평균", up: "그대로 칠하기", patch: "따라가는 patch",
    count: "남은 숫자", unit: "개", big: "1024 × 1024 컬러라면", lost: "잃은 양", slider: "한 변을 줄이는 배수 f",
  },
  patch: {
    input: "patch의 숫자 16개", output: "되살린 16개", weights: "숫자 하나 = 16칸 × 가중치를 더한 값", enc: "encoder", dec: "decoder",
    err: "픽셀당 오차", badNote: "빨간 칸: 0.1 넘게 틀림", meanNote: "배운 쪽은 평균 patch를 먼저 뺀다", avgNote: "평균은 두 칸에 0.5씩",
    mode: "encoder", modes: ["이웃끼리 평균", "배운 가중치"],
  },
  code: {
    bars: "latent 숫자 8개 (막대를 위아래로 끌 수 있다)", hint: "z₁을 끌어 보자", rebuilt: "되살린 patch", pattern: "의 가중치 무늬", orig: "원래 patch",
    rule: "patch = 평균 patch + z₁ × 무늬₁ + … + z₈ × 무늬₈", reset: "처음 값으로",
  },
  budget: { axis: "patch마다 남기는 숫자", yaxis: "잃은 양", avg: "이웃끼리 평균", learned: "배운 가중치", lost: "잃은 양", slider: "남기는 숫자" },
  tokens: {
    grid: "latent 16 × 16 자리 위의 토큰", carries: "토큰 하나에 들어가는 숫자", unit: "개", proj: "× 행렬", vector: "토큰 벡터",
    same: "길이는 묶는 크기와 상관없다", pe: "+ positional embedding", tokens: "토큰 수", pairs: "한 layer의 Q·K 내적", size: "묶는 크기",
  },
  cost: {
    pic: "1024 × 1024 그림의 토큰", dense: "칸이 너무 촘촘하다", matrix: "Q·K 내적 N × N (점선: 압축 없음)", matrixS: "Q·K 내적 N × N", ref8: "초록: 8배 압축",
    full: "압축 없음의 넓이", here: "지금의 N × N은 이 점 하나", hereS: "지금은 이 점", tokens: "토큰 N", pairs: "한 layer의 내적 N²", vs8: "8배 압축과 비교", u: { eok: "억", jo: "조" },
    comp: "압축", raw: "픽셀 그대로", times: "배",
  },
  steps: { curved: "DDPM의 길", straight: "직선 길", one: "굵은 점에서 군집까지", all: "400개 평균", slider: "step 수" },
  schedule: {
    xaxis: "시각 t (1은 잡음, 0은 그림)", yaxis: "그림에 곱하는 수", ask: "4 step이 묻는 시각", hint: "t를 끌어 보자",
    curved: "DDPM의 길", straight: "직선 길", pic: "그림",
  },
  pairs: {
    head: "이 자리를 지나는 선분이 가는 곳", names: ["오른쪽", "위", "왼쪽", "왼쪽 아래", "오른쪽 아래"], aim: "주황 네모: 그 비율로 섞은 곳",
    segs: "선: 지금 굵은 점 곁을 지나는 학습 선분", slider: "시각 t",
  },
  steer: {
    words: ["돼지국밥", "순대국", "설렁탕", "곰탕", "뼈해장국"], start: "출발한 잡음", prompt: "prompt", none: "없음", lands: "도착:",
    same: "출발점은 늘 같은 잡음이다", dashed: "회색 선: prompt 없이 걸은 길",
  },
  bind: {
    reader: "읽는 토큰", readers: ["깍두기 자리", "밥 자리"], attn: "attention weight (넷 합 100%)", attnS: "attention weight", carries: "V: (빨강, 하양)",
    words: ["빨간", "깍두기", "하얀", "밥"], noColour: "색 없음", red: "빨강", blue: "하양", sum: "weight × V를 이어 더한 것",
    objects: ["깍두기", "밥"], context: "encoder가 문맥을 읽는 정도", drawn: "그려진 결과", scale: "축 끝",
  },
  quant: {
    pic: "patch를 누르면 번호를 찾는다", hint: "다른 patch를 눌러 보자", book: "codebook 16개와 고른 patch까지의 거리", was: "고른 patch", nth: "번",
    dist: "거리", next: "다음 후보", members: "같은 번호를 받은 patch", membersS: "같은 번호 patch", unit: "개",
  },
  book: {
    recon: "번호로 되살린 그림", map: "patch마다 받은 번호", lost: "잃은 양", big: "가장 큰 번호 하나가 맡은 patch", unit: "개",
    track: "따라가는 patch", nth: "번", dist: "거리", slider: "codebook 크기",
  },
  write: {
    pic: "왼쪽 위부터 한 행씩 쓴다", seq: "LLM이 읽는 시퀀스", prompt: ["국밥", "한 상", "그려", "줘"], slot: "번째 자리를 쓸 차례",
    reads: "읽을 수 있는 앞 토큰: 글", unit: "개", up: "바로 위", left: "바로 왼쪽", nth: "번", answer: "학습 때 정답",
    done: "256개를 다 썼다. decoder가 그림으로 바꾼다", slider: "쓴 토큰 수", play: "재생", pause: "멈춤",
  },
  tail: {
    clip: "김 한 줄기만 한 픽셀씩 올라가는 네 장", moving: "빨간 칸: 네 장에서 달라지는 자리", axis: "네 장에 남기는 숫자", yaxis: "잃은 양",
    apart: "프레임마다 따로", joint: "네 장을 통째로", slider: "네 장에 남기는 숫자",
  },
  cube: {
    frames: "프레임", sheet: "장", time: "시간", token: "토큰 하나", px: "픽셀", numbers: "숫자", tokens: "토큰",
    vsImage: "토큰, 그림 한 장 대비", cost: "내적, 그림 한 장 대비", u: { eok: "억", jo: "조" },
    length: "720p 영상의 길이", sec: "초", pack: "시간 압축", on: "4장을 1장으로", off: "끔",
  },
  clipWalk: {
    strip: "영상: 프레임마다 가장 가까운 모습", step: "step", steady: "이웃 프레임이 같은 모습", average: "300번 다시 뽑은 평균",
    pooled: "여덟 프레임이 함께 쓰는 비율", own: "따로: 프레임마다 자기 비율만 쓴다", mode: "프레임을", apart: "따로 뽑기", together: "함께 뽑기",
    play: "다시 걷기", again: "다시 뽑기",
  },
  clipPool: {
    own: "프레임마다 자기 자리에서 구한 비율 (12 step)", out: "빠짐", hint: "막대를 눌러 빼 보자", pooled: "곱해서 다시 나눈 비율",
    used: "여덟 프레임이 모두 이 비율을 쓴다", lead: "가장 큰 몫:", reset: "모두 넣기",
  },
};
