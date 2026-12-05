import type { StudySection } from "./chapters";

/** Legacy overlay read by prob-copy.ts. The essay itself now lives in gukbap/probability.json (sections' walk). */
export const probEssay: Record<string, Partial<StudySection>> = {};

const look = (a: string, na: string, s: string) => ({
  a, na, given: `P(${s} | ${a})`, notGiven: `P(${s} | ${na})`, post: `P(${a} | ${s})`, postNot: na,
});

/** Every label the probability essay figures draw. */
export const probFig = {
  kinds: ["매운맛·빨강", "매운맛·하양", "순한맛·빨강", "순한맛·하양"],
  classes: ["매운맛", "순한맛"],
  ours: "눈앞의 그릇",
  legend: "초록 점: 매운맛 · 국물 색: 붉은 정도",
  draw: {
    n: "뽑은 횟수", times: "번", counted: "뽑아서 센 비율", truth: "확률", hint: "아래 버튼으로 그릇을 뽑아 보자",
    one: "1번 더", ten: "10번 더", play: "재생", pause: "멈춤", reset: "처음부터",
  },
  scope: { scope: "뽑는 범위", all: "100그릇 전체", spicy: "매운맛 10그릇만", denom: "분모", bowls: "그릇", ratio: "매운맛·빨강 ÷ 매운맛·하양" },
  logit: {
    head: "logit z", exp: "e^z", div: "÷ 합", prob: "확률 q", hint: "위아래로 끌어 보자", shift: "둘 다 함께", shiftShort: "함께",
    cake: "합 100%", ratio: "매운맛 ÷ 순한맛", sum: "e^z의 합", reset: "logit 되돌리기",
    table: "매운맛 logit만 0에서 5까지", tableNote: "순한맛 logit은 지금 값 그대로", tZ: "z", tE: "e^z", tQ: "매운맛 q", now: "지금",
  },
  evid: {
    head: "단서", hint: "눌러서 켜고 꺼 보자",
    chips: ["국물이 빨갛다", "고추기름이 떴다", "청양고추가 보인다", "손님이 물을 연거푸 마신다", "주문서에 \"덜 맵게\"", "아이 손님 그릇"],
    chipsShort: ["빨간 국물", "고추기름", "청양고추", "물을 연거푸 마심", "\"덜 맵게\" 주문", "아이 손님"],
    pans: ["매운맛", "순한맛"], tilt: "logit 차이", prob: "매운맛일 확률", probShort: "확률", odds: "매운맛 : 순한맛",
    axis: "logit 차이 (기운 정도)", cap: "100%는 넘지 못한다", floor: "0% 아래로 안 내려간다", reset: "처음 단서로",
  },
  temp: { T: "temperature T", back: "T = 1", resample: "다시 뽑기", strip: "이 분포에서 60번 뽑은 결과", ghost: "검은 눈금: T = 1일 때", zt: "z/T" },
  red: {
    th: "기준", hint: "끌어 보자", count: "빨간 그릇", bowls: "그릇", ghost: "검은 눈금: 100그릇 전체에서의 확률",
    pale: "0 뽀얀 국물", deep: "1 새빨간 국물",
  },
  pile: {
    ask: "물음", modes: ["P(빨강 ∩ 매운맛)", "P(빨강 | 매운맛)", "P(매운맛 | 빨강)"], th: "빨강의 기준", bowls: "그릇 수", red: "빨간 그릇",
    gather: "맛별로 모으기", back: "식탁으로 되돌리기",
  },
  bayes: {
    find: "빨강의 기준", ths: ["보통 0.5", "느슨하게 0.35"], view: "보기", whole: "전체", onlyRed: "빨간 그릇만", onlyAlarm: "경보 난 것만", bowls: "그릇", items: "개",
    bowl: { ...look("매운맛", "순한맛", "빨강"), rowA: "매운맛이고 빨강", rowB: "순한맛인데 빨강" },
    fac: { ...look("금 감", "멀쩡함", "경보"), rowA: "금 갔고 경보", rowB: "멀쩡한데 경보" },
    hint: "끌어 보자", rate: "금 간 비율", recallCtl: "금 간 그릇에 울리는 비율", recall: "recall", fpr: "false positive rate", precision: "precision",
  },
  balance: {
    pivot: "받침", pull: "Σ(x − 받침) ÷ 100 =", level: "수평: 평균 5.0분", right: "오른쪽으로 기운다", left: "왼쪽으로 기운다",
    band: "평균 ± σ", hint: "받침을 끌어 보자", reset: "받침 되돌리기", unit: "분",
  },
  sample: { round: "이번에 뽑은 그릇", mean: "전체 평균", reps: "되풀이", measured: "잰 폭", nCtl: "뽑는 그릇 수 n", play: "재생", pause: "멈춤", unit: "분" },
  bell: {
    hint: "어깨를 끌면 σ", area: "곡선 아래 넓이", zOf: "90g 국자의 z", height: "높이: 꼭대기의", fitted: "국자 40번의 μ와 σ",
    fit: "국자 40번에 맞추기", reset: "처음으로", odd: "새 국자 90g", unit: "g",
  },
  shift: { zOf: "90g 국자의 z", add: "영점: 모든 무게에 더하기", mul: "감도: 모든 무게에 곱하기", same: "그대로", scale: "저울에 뜬 새 국자" },
  lik: {
    top: "p를 정해 두면, 주문 한 건의 확률", dist: "곱빼기 p · 보통 1 − p", orders: "단골의 주문 10건이 그 p에서 나올 확률",
    big: "곱", normal: "보", hint: "좌우로 끌어 보자", peak: "꼭대기", likName: "곱 L(p)", logName: "로그 합 log L(p)",
    view: "아래 곡선", product: "곱", log: "로그 합",
  },
  sq: { mean: "평균", hint: "μ를 끌어 보자", min: "가장 작을 때 (μ = 평균)", swap: "넷째 국자를 90g으로", restore: "되돌리기" },
  surp: { qAxis: "실제로 나온 답에 준 확률 q", sAxis: "surprisal −ln q", edge: "q가 0으로 가면 끝없이 커진다", hint: "끌어 보자", sName: "−ln q" },
  reshape: {
    left: "빨간 그릇에 대한 분포", pq: "주황: 모델 q · 초록: 센 p", hint: "막대 끝을 끌어 보자", sticks: "빨간 26그릇, 그릇마다 surprisal",
    floor: "엔트로피 H(p)", ce: "cross-entropy", ceShort: "cross-entropy", hShort: "엔트로피 H(p)", klShort: "KL(p ‖ q)",
    model: "모델", presets: ["손으로 정한 logit", "센 분포 그대로", "매운맛만 확신"],
  },
};
