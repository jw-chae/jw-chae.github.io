import type { StudySection } from "./chapters";

/** Legacy overlay read by loss-copy.ts. The essay itself now lives in gukbap/loss.json (sections' walk). */
export const lossEssay: Record<string, Partial<StudySection>> = {};

const MENU = ["순대국", "돼지국밥", "깍두기"];

/** Every label drawn on the loss essay canvases. */
export const lossFig = {
  loading: "사진을 불러오는 중",
  combine: {
    hint: "끌어서 옮겨보자", ew: "너비 차이", eh: "높이 차이", answer: "정답", before: "처음", after: "바뀐 뒤", now: "지금",
    sq: "제곱해서 더하기", abs: "크기만 더하기", better: "나아졌다", worse: "나빠졌다", same: "그대로", split: "두 규칙이 엇갈리는 곳", reset: "처음 자리로",
    boxLegend: ["초록: 정답", "점선: 처음", "주황: 바뀐 뒤"],
  },
  slope: {
    hint: "좌우로 끌어보자", curve: "loss = (2w − 138)²", width: "너비", answer: "정답 138", loss: "loss", grad: "gradient", way: "w가 갈 쪽", bottom: "바닥",
  },
  eta: {
    eta: "learning rate η", h: "입력", factor: "step마다 차이에 곱해지는 수 1 − 2ηh²", curve: "loss와 step마다의 w", series: "step마다 적은 너비", answer: "정답 138", out: "그래프 밖", step: "step",
  },
  softmax: {
    names: MENU, logit: "logit", prob: "softmax 확률 (합 100%)", curve: "−ln p(순대국)", pAxis: "p(순대국)", plus: "세 logit에 +3",
    reset: "처음 logit으로", hint: "막대 끝을 위아래로", loss: "loss", answer: "정답",
  },
  tower: {
    names: ["뚝배기 box", "깍두기 접시 box", "돼지국밥 사진"], curve: "−ln p (정답에 준 확률 p)", pAxis: "p", tower: "−ln을 쌓은 탑", sum: "합", product: "세 확률의 곱 (likelihood)",
    hint: "좌우로 끌어보자", eq: "탑의 높이와 같다", reset: "처음 확률로",
  },
  push: {
    zc: "순대국 logit", loss: "loss의 값", grad: "순대국 logit에 걸리는 gradient의 크기", ce: "cross-entropy", se: "squared error", probs: "확률",
    peak: "봉우리", ratio: "배", ratioHead: "cross-entropy의 gradient가", gradOf: "순대국 logit에 걸리는 gradient", hint: "좌우로 끌어보자", names: MENU,
  },
  why: {
    lin: "p(순대국), 보통 눈금", log: "p(순대국), 로그 눈금", up: "+1", amount: "양으로", times: "배로", slopeLin: "기울기 p(1 − p)", slopeLog: "기울기 1 − p",
    hint: "좌우로 끌어보자", zc: "순대국 logit",
  },
  pull: {
    kinds: ["squared error", "L1", "Huber δ = 2"], kind: "loss", labels: "배달 다섯 건의 기록 (분)", est: "예측", net: "합", still: "합 0, 멈춤",
    hint: "끌었다 놓아보자", mean: "평균", median: "중앙값", reset: "40분으로 되돌리기", force: "기록마다 예측을 당기는 힘 (gradient의 반대)", unit: "분",
    days: ["월", "화", "수", "목", "폭설"],
  },
  fcurve: {
    easy: "p_t ≥ 0.9", axisY: "anchor 하나의 loss", axisX: "p_t (정답 쪽 확률)", ce: "cross-entropy", fl: "focal loss", hint: "좌우로 끌어보자",
    factor: "(1 − p_t)^γ:", ofCe: "cross-entropy의",
  },
  heat: {
    moment: "순간", moments: ["학습 첫 step", "학습 도중"], loss: "loss", rows: ["CE", "α = 0.75", "γ = 1", "γ = 2", "γ = 5"],
    groups: ["positive", "hard negative", "easy negative"], head: "loss의 합에서 차지하는 몫", count: "개", none: "없음",
    ap: "논문 표 1의 COCO AP", apNote: "ResNet-50, 600픽셀, minival", legend: "색이 진할수록 그 칸에 loss가 많이 쌓였다",
  },
  gap: {
    names: MENU, gap: "logit 차이 z순대국 − z돼지국밥", step: "학습 step", plain: "ε = 0", stop: "멈출 자리", noStop: "ε = 0: 멈출 자리 없음",
    targetIs: "초록 눈금: 목표 q", grad: "순대국 칸의 gradient p − q", play: "재생", pause: "멈춤",
  },
  triplet: {
    names: ["anchor: 낮에 찍은 뚝배기", "positive: 밤에 찍은 같은 뚝배기", "negative: 깍두기 접시"],
    namesShort: ["anchor: 낮", "positive: 밤", "negative: 깍두기"], margin: "margin 경계", hint: "점을 끌어보자",
    tri: "triplet loss", pull: "짝만 당기는 loss", zero: "loss 0, gradient 0", rule: "[ |a − p|² − |a − n|² + α ]₊",
    state: "상태", states: ["처음", "모두 옮기기", "두 배로", "negative 멀리", "모두 한 점"],
  },
  giou: {
    obj: "물체", objs: ["뚝배기", "깍두기 접시"], push: "옆으로", pushes: ["너비의 10%", "1.2배", "2배"], hint: "끌어보자",
    plot: "옆으로 민 정도에 따른 loss", axisX: "너비의 몇 배만큼 밀었나", iouL: "1 − IoU", giouL: "1 − GIoU", l1L: "L1 (사진 크기로 나눔)", shift: "민 정도",
  },
  mix: {
    unit: "L1 단위", units: ["사진 크기로 나눔", "픽셀"], scale: "사진", scales: ["256픽셀", "512픽셀"], head: "뚝배기 하나의 loss 합",
    names: ["클래스", "5 × L1", "2 × (1 − GIoU)"], total: "합", side: "사진", px: "픽셀",
    unitN: "DETR처럼 box를 사진 크기로 나눈 단위", unitPx: "box를 픽셀 그대로 잰 단위",
  },
};
