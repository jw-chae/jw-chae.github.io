import type { StudySection } from "./chapters";

/** The DETR chapter's text now lives in gukbap/detr.json. The earlier essay (cat picture) is at commit c18993b; these two
 *  stubs only keep the unused detr-copy.ts compiling. */
export const detrIntro = { sub: "", title: "", paragraphs: [] as string[] };
export const detrEssay: Record<string, Partial<StudySection>> = {};

/** Canvas labels of the essay figures, in the 국밥 scene: 뚝배기, 접시 (the 깍두기 접시), 밥공기, 숟가락. */
export const detrFig = {
  names: { bowl: "뚝배기", plate: "접시", rice: "밥공기", spoon: "숟가락", none: "∅", plate1: "접시1", plate2: "접시2" },
  slots: {
    loading: "그림을 불러오는 중", head: "슬롯 6개, 슬롯마다 클래스 다섯의 확률", slot: "슬롯", drop: "버림", take: "꺼냄",
    noIou: "box끼리 IoU를 잰 횟수: 0번", hint: "줄을 누르면 그 슬롯의 box", pic: "상", pics: ["한 상 그대로", "접시 두 장"],
  },
  nms: {
    loading: "그림을 불러오는 중", head: "YOLO의 NMS, 겹침 문턱 하나", goal: "남아야 할 것: 뚝배기의 A, 두 접시의 E와 F, 밥공기 G, 숟가락 H", hint: "막대를 끌어 문턱을 옮겨 보자",
    left: "남은 box:", lost: "둘째 접시 F가 지워졌다", saved: "둘째 접시 F는 살았다", dup: "중복이 남았다:", noDup: "중복은 다 지웠다",
    never: "어느 구간도 A, E, F, G, H만 남기지 못한다.", legend: "빨강: 둘째 접시 F를 잃음 · 주황: 중복이 남음",
  },
  flat: {
    loading: "그림을 불러오는 중", tok: "번 토큰", vec: "feature", side: "옆", sideRow: "줄에서도 바로 옆", updn: "위아래", updnRow: "줄에서 8칸 떨어짐",
    hint: "칸을 누르면 기준 토큰이 바뀐다", eight: "8칸", row: "한 줄로 편 자리: 왼쪽 위부터 1, 2, 3, ...", view: "모양", views: ["격자", "한 줄로"],
  },
  pe: {
    loading: "그림을 불러오는 중", hint: "기준점을 끌어 보자", head: "기준점과 각 칸의 positional encoding 내적", at: "기준점",
    max: "가장 큰 칸", min: "가장 작은 칸", rule: "같은 자리에서 2, 멀어질수록 작아진다. 내적이 두 칸의 가로, 세로 거리만으로 정해진다.",
    formula: "PE(a)·PE(b) = cos(πΔx/256) + cos(πΔy/256)",
  },
  read: {
    loading: "그림을 불러오는 중", hint: "×를 끌어 보자", slot: "슬롯", reads: "토큰 64개를 읽는다", qc: "Q의 내용 항", qp: "위치 항", off: "끔",
    top: "가장 많이 받은 토큰:", tok: "번", out: "attention 출력 o (V의 가중합)", probs: "class head를 지난 클래스 확률",
    sums: "칸의 %는 토큰 64개의 합 100%, 막대는 클래스 다섯의 합 1", reset: "× 되돌리기", part: "Q", parts: ["두 항 다", "위치 항만", "내용 항만"],
  },
  cost: {
    loading: "그림을 불러오는 중", gt: "정답 뚝배기", slot: "슬롯 2", hull: "두 box를 두르는 상자", hint: "box를 끌어 보자", head: "슬롯 2와 정답 뚝배기의 matching cost",
    terms: ["−p(뚝배기)", "5 × L1 거리", "2 × (1 − GIoU)"], total: "matching cost", reset: "box 되돌리기",
    apart: "안 겹치면 IoU는 0에서 멈춘다. GIoU는 멀어질수록 계속 내려간다.", near: "점선 상자는 두 box를 함께 두르는 가장 작은 상자다. GIoU는 그 안의 빈 넓이만큼 IoU에서 깎는다.",
  },
  assign: {
    loading: "그림을 불러오는 중", hint: "슬롯 1의 box를 끌어 보자", head: "matching cost 표 (행: 슬롯, 열: 정답)", slot: "슬롯",
    total: "고른 짝의 합", tried: "따져 본 짝", ways: "가지", legendBest: "주황 테두리: 합이 가장 작은 일대일 짝", legendGreedy: "점선: 정답마다 따로 고른 가장 싼 슬롯",
    conflict: "점선 둘이 한 슬롯에 몰린다. 따로 고르면 일대일이 깨진다.", pic: "상", pics: ["한 상 그대로", "접시 두 장"], reset: "box 되돌리기",
  },
  order: {
    cols: ["matching으로 짝짓기", "정답 목록 순서대로"], sheet: "정답 목록:", loading: "그림을 불러오는 중", slot: "슬롯", sum: "loss의 합",
    order: "정답 목록", orders: ["뚝배기부터", "숟가락부터"],
  },
  self: {
    loading: "그림을 불러오는 중", gone: "지움", head: "두 경우의 슬롯 2", cases: ["슬롯 1이 있을 때", "슬롯 1이 없을 때"],
    match: "matching: 뚝배기는", slot: "슬롯", target: "슬롯 2의 목표:", input: "슬롯 2가 다음 layer에 넘기는 벡터는 누구에게서 오나",
    same: "두 경우 슬롯 2의 입력이 똑같다. 목표만 다르다.", differ: "슬롯 1이 있고 없고가 슬롯 2의 입력을 바꾼다.", hint: "줄을 누르면 그 경우로 바뀐다",
    sa: "self-attention", sas: ["켬", "끔"],
  },
  layers: {
    cols: ["디코더 첫 layer", "디코더 마지막 layer"], loading: "그림을 불러오는 중", removed: "NMS가 지움", found: "찾은 정답", extra: "중복",
    lost: "맞는 box를 NMS가 지웠다", ok: "정답을 하나씩 찾았다", pic: "상", pics: ["한 상 그대로", "접시 두 장"], nms: "NMS (문턱 0.5)", nmss: ["끔", "켬"],
  },
  spread: {
    loading: "그림을 불러오는 중", head: "슬롯 1의 Q", top: "가장 큰 weight", even: "64개에 고르게 나누면 한 토큰에 1.6%",
    out: "attention 출력 o", probs: "클래스 확률", big: "토큰이 1,050개인 실제 크기라면 처음에 한 토큰에 0.1%씩이다.",
    slider: "Q의 크기", start: "학습 시작", end: "학습 뒤",
  },
  stride: {
    loading: "그림을 불러오는 중", tokens: "토큰", unit: "개", maxSpoon: "숟가락을 가장 많이 덮은 토큰", probs: "슬롯 5의 클래스 확률",
    table: "encoder attention 표 (변의 길이 = 토큰 수)", cells: "칸",
  },
  deform: {
    loading: "그림을 불러오는 중", hint: "기준점을 끌어 보자", head: "슬롯 1, 네 점만 읽기", pt: "점", w: "weight", v: "읽은 값",
    gathered: "모은 뚝배기 비율", four: "네 점:", all: "토큰 64개를 다 읽으면:", times: "번", reset: "점 되돌리기",
  },
  count: {
    xAxis: "토큰 수 N", dense: "모든 토큰끼리 N²", deform: "토큰마다 네 점 4N", deform4: "지도마다 네 점씩 16N", four: "네 장", hint: "끌어서 stride를 바꿔 보자",
    fourHead: "지도 네 장 (stride 8, 16, 32, 64)", one: "지도 한 장", tokens: "토큰", unit: "개", times: "번", ratio: "차이", x: "배",
  },
  dn: {
    loading: "그림을 불러오는 중", gt: "정답 뚝배기", posTag: "positive", negTag: "negative", head: "denoising query 하나",
    posZone: "positive", negZone: "negative", hint: "끌어서 noise를 키워 보자", iou: "정답과의 IoU", toGt: "목표: 뚝배기 정답 box로 되돌리기", toNone: "목표: no object",
    noMatch: "목표는 이 query를 만든 정답에서 바로 나온다. matching을 거치지 않는다.", redraw: "다른 방향으로 흔들기",
  },
  rt: {
    loading: "그림을 불러오는 중", head: "attention에 넣을 지도", unit: "개", tokens: "토큰", table: "attention 표", cells: "칸",
    all: "셋 다:", s5: "S5만:", ratio: "S5만의 비율", real: "짧은 변 800, 긴 변 1333인 사진이면 셋을 합쳐 토큰", maps: "지도",
  },
  bank: {
    loading: "그림을 불러오는 중", banks: ["뚝배기", "접시", "밥공기", "숟가락", "배경"], bankWord: "bank", slot: "슬롯", wall: "식탁에서 온 벡터", empty: "비어 있음", pl: "PL",
    headMatch: "student의 슬롯 여섯과 들어갈 bank", headThr: "student의 슬롯 여섯과 들어갈 bank", byMatch: "pseudo-label과 matching으로 짝이 된 슬롯만 그 그릇의 bank로",
    byThr: "student가 0.3을 넘게 적은 그릇의 bank로", rule: "bank에 넣는 규칙", rules: ["matching", "student 점수 0.3"],
    headTeacher: "teacher의 확신과 pseudo-label 문턱", tslot: "teacher", plShort: "PL", keep: "문턱", hintThr: "선을 끌어 문턱을 옮겨 보자", plCount: "pseudo-label", unit: "개",
  },
};
