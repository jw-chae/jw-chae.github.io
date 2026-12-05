import type { StudySection } from "./chapters";

/** The YOLO chapter's text now lives in gukbap/yolo.json. The earlier essay (cat picture) is at commit c18993b; these two
 *  stubs only keep the unused yolo-copy.ts compiling. */
export const yoloEssay: Record<string, Partial<StudySection>> = {};
export const yoloIntro = { sub: "", title: "", paragraphs: [] as string[] };

/** Every label drawn on the essay canvases, in the 국밥 scene: 뚝배기, 접시 (the 깍두기 접시), 밥공기, 숟가락. */
export const yoloFig = {
  dishes: ["뚝배기", "접시", "밥공기", "숟가락"],
  pick: {
    size: "사진 256 × 256 · 격자 4 × 4", loading: "그림을 불러오는 중", hint: "cell을 눌러보자", cell: "cell", row: "행", col: "열",
    writes: "· 적어 낸 숫자 9개", box: "box: 왼쪽 위 (x1, y1), 오른쪽 아래 (x2, y2)", wide: "가로", tall: "세로", cellSide: "cell 한 변 64",
    obj: "objectness: 여기에 물체가 있는가", cls: "클래스 확률: 있다면 무엇인가 (합 1)", score: "점수 = objectness × 클래스 확률",
  },
  thr: {
    loading: "그림을 불러오는 중", hint: "threshold를 끌어 내려보자", thr: "score threshold", left: "남은 box", onBowl: "뚝배기 위", onDish: "다른 그릇 위", onTable: "빈 식탁 위", unit: "개",
    plates: "정답 접시", jang: "장", picLabel: "상", pics: ["한 상 그대로", "접시 두 장"],
    ok: "그릇마다 box 하나", dup: "뚝배기 하나에 box가 여럿", none: "아직 못 찾은 그릇이 있다", empty: "아직 아무 box도 없다", wall: "빈 식탁 cell에서도 box가 뜬다",
    missF: "둘째 접시 F를 놓쳤다", bToo: "F를 살리니 B도 살아난다",
  },
  iou: { hint: "끌어서 기준 box 위로 옮겨보자", area: "넓이", inter: "겹친 넓이 (intersection)", union: "합친 넓이 (union)", pick: "비교할 box", second: "둘째 접시", reset: "제자리로", vs: "기준" },
  run: {
    loading: "그림을 불러오는 중", queue: "점수 순서", kept: "남김", removed: "지움", low: "0.3 아래", wait: "대기",
    say: {
      sort: "점수 순으로 줄 세우고, 0.3 아래인 D는 뺀다",
      keep: "맨 앞의 {id}를 남기고 같은 클래스 box와 IoU를 잰다",
      keepAlone: "맨 앞의 {id}를 남긴다. 같은 클래스 box가 없다",
      gone: "IoU({a}, {b}) = {v} > {t}, {b}를 지운다",
      spare: "IoU({a}, {b}) = {v} ≤ {t}, {b}는 둔다",
      done: "끝. 그릇마다 box 하나, IoU는 {n}번 쟀다",
    },
    count: "IoU를 잰 횟수", times: "번", next: "다음 단계", reset: "처음부터",
  },
  tau: {
    loading: "그림을 불러오는 중", hint: "τ를 끌어보자", tau: "IoU threshold τ", kept: "남김", removed: "지움", picLabel: "상", pics: ["한 상 그대로", "접시 두 장"],
    ok: "그릇마다 box 하나", dup: "뚝배기에 box {n}개", lostF: "둘째 접시 F까지 지웠다", lostFB: "B는 남기고 둘째 접시 F를 지웠다",
    count: "IoU 계산", times: "번", band: "띠의 초록: 그릇마다 box 하나",
  },
  metric: {
    loading: "그림을 불러오는 중", picHead: "점: anchor point · 초록 점선: 정답 box", xName: "IoU: box가 정답과 겹친 정도", yName: "p: 지금의 뚝배기 점수",
    rank: "등", hint: "β를 끌어 올려보자", cross: "A가 B를 앞지름", def: "기본값",
  },
  rule: {
    loading: "그림을 불러오는 중", train: "학습 때: cell마다 받는 뚝배기 target", infer: "추론 때: 그렇게 배운 모델의 출력", rules: ["one-to-many", "one-to-one"],
    target: "뚝배기 target t", signal: "뚝배기라고 배우는 cell", unit: "개", learned: "배운 대로 낸다",
    out: "점수 0.3을 넘는 뚝배기 box {n}개", needNms: "NMS가 지워야 한다", noNms: "NMS가 할 일이 없다", ruleLabel: "정답 주기",
  },
  scheme: {
    loading: "그림을 불러오는 중", train: "학습 때", infer: "추론 때", input: "사진", backbone: "backbone", neck: "+ neck (PAN)",
    o2m: "o2m head", o2mRule: "one-to-many", o2o: "o2o head", o2oRule: "one-to-one", none: "없음",
    sig: "backbone으로 돌아오는 뚝배기 신호: cell {n}개", sig2: "backbone으로 돌아오는 뚝배기 신호: cell {a} + {b}개",
    only: "이것만 쓴다", nms: "NMS", noNms: "필요 없음", nmsWork: "B, C, J를 지움", dropped: "o2m head는 떼어 냄",
    lat: "latency (T4)", net: "신경망 2.33", post: "후처리 4.74", ap: "COCO AP", vsO2m: "one-to-many 대비", src: "YOLOv8-S · 논문 표 3",
    modeLabel: "학습 방식", modes: ["one-to-many + NMS", "one-to-one만", "둘 다 (YOLOv10)"],
  },
  consist: {
    xName: "IoU: box가 정답과 겹친 정도", yName: "p: 지금의 뚝배기 점수", o2m: "o2m", o2o: "o2o", first: "1등",
    same: "두 head의 1등이 같다", differ: "두 head의 1등이 다르다", gap: "두 head의 target 차이", mO2o: "o2o의 m",
    noAp: "논문 표 4에 없는 조합", ap: "논문 표 4:", hint: "r을 끌어보자", ruleLabel: "o2o의 metric", keep: "α, β에 같은 r 곱하기", break: "일관성 깨기 (α 0.5, β 2)",
  },
  road: {
    xName: "FLOPs (G)", yName: "latency (ms, T4)", prop: "FLOPs에 비례했다면", hint: "점을 끌어 단계를 따라가 보자",
    steps: ["YOLOv8 + NMS", "NMS 없이 학습", "가벼운 분류 branch", "나눠 줄이는 downsampling", "rank로 고른 블록 (CIB)", "large kernel + PSA"], lastM: "PSA (large kernel 없음)",
    params: "파라미터", flops: "FLOPs", lat: "latency", apName: "AP", since2: "2단계(NMS 없이 학습)에서", since1: "1단계에서", modelLabel: "모델", models: ["S", "M"],
  },
  head: {
    headName: "YOLOv8-S의 head (가로 길이 ∝ FLOPs)", cls: "분류 branch", reg: "회귀(box) branch", swapped: "예측을 정답으로 바꿔 끼움",
    ratio: "분류 쪽이 FLOPs {f}배, 파라미터 {p}배", apHead: "COCO AP", say: ["NMS 없이 학습한 YOLOv8-S 그대로", "클래스 점수를 정답으로 바꿔 끼우면", "box를 정답 box로 바꿔 끼우면"],
    src: "논문 표 6", label: "오류 지우기", opts: ["없음", "분류 오류", "box 오류"],
  },
  down: {
    reg: "conv 하나로", regSub: "3×3, stride 2, C → 2C", dec: "둘로 나눠서", decSub: "1×1 C → 2C, 3×3 depthwise",
    pw: "pointwise 2HWC²", dw: "depthwise 4.5HWC", ratio: "곱셈 수", pRatio: "파라미터 수", hint: "C를 끌어보자",
  },
};
