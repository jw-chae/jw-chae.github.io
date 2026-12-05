/** Every label drawn on the compression chapter's canvases. The prose lives in gukbap/compress.json. */
export const cmpFig = {
  classes: ["돼지국밥", "순대국", "설렁탕"],
  label: {
    photo: "사진", photoA: "사진 A", photoB: "사진 B", capA: "사진 A: 상 전체", capB: "사진 B: 고기 조각만 크게", whole: "상 전체", part: "고기 조각만 크게",
    from: "잘라 낸 자리", label: "라벨", teacher: "teacher의 확률", logit: "logit", ratioT: "teacher: 순대국 ÷ 설렁탕 =", ratioL: "라벨: 순대국도 설렁탕도 0", ghost: "점선: 사진 A",
  },
  temp: {
    t: "temperature T", line: "logit ÷ T", gap: "순대국과 설렁탕의 간격", probs: "teacher의 확률", ratio23: "순대국 ÷ 설렁탕", ratio12: "돼지국밥 ÷ 순대국",
    ghost: "점선: T = 1", hint: "끌어서 T를 올려 보자", back: "T = 1로",
  },
  spring: {
    head: "student의 확률 (파랑)", pegL: "말뚝: 라벨 [1, 0, 0]", pegT: "말뚝: teacher의 확률", stop: "닿았다: gradient 0",
    grad: "q − y", hint: "막대 끝을 끌어 보자", arrow: "빨간 화살표: 학습이 확률을 미는 방향, 길이는 |q − y|", target: "목표", targets: ["라벨", "teacher"], reset: "처음으로",
  },
  train: {
    student: "student의 확률", step: "training step", pegs: "초록 눈금: 라벨 · 주황 눈금: teacher (T = 1)", curve: "step에 따른 student의 순대국 확률",
    teacher: "teacher", label: "라벨", target: "목표", targets: ["라벨만", "teacher만", "섞어서"], temp: "temperature", temps: ["T = 1", "T = 2"],
    tNote: "라벨만일 때 T는 쓰이지 않는다", play: "재생", pause: "멈춤",
  },
  pair: {
    legend: "주황: teacher, 얼림 · 파랑: student, P는 student와 함께 학습", noPair: "4칸과 2칸: 자리끼리 뺄 짝이 없다",
    l2: "L2 distance", cos: "cosine", after: "이제 자리끼리 비교할 수 있다", mode: "projector", modes: ["P 없이", "P를 곱해서"],
  },
  space: {
    best: "L2가 가장 작은 s", bestDir: "cosine이 가장 큰 방향", ray: "이 직선 위에서는 cosine이 같다", hint: "s 끝을 끌어 보자", s: "s", len: "길이",
    l2: "L2 distance", cos: "cosine", mapL: "배경: L2, 진할수록 크다", mapC: "배경: 1 − cosine, 진할수록 크다", map: "배경", maps: ["L2 지도", "cosine 지도"],
    orig: "처음 s", double: "두 배",
  },
  flow: {
    teacher: "teacher DINO", student: "student RT-DETR",
    tState: ["1단계: teacher를 기판 결함에 맞게 다듬는다", "2단계: teacher는 얼리고 student가 베낀다", "쓸 때: teacher는 쓰지 않는다"],
    tStateShort: ["teacher를 다듬는다", "teacher는 얼림", "teacher는 쓰지 않음"],
    hild: "cosine (HILD)", cild: "contrastive (CILD)", train: "학습", last: "마지막 블록만 학습", gt: "정답 box", latency: "latency = RT-DETR 그대로",
    stage: "단계", stages: ["1단계", "2단계", "쓸 때"],
    nodesT: ["기판 사진", "DINO 블록", "patch 토큰", "RoIAlign", "분류 head", "RoI embedding", "ArcFace loss"],
    nodesS: ["기판 사진", "backbone", "encoder", "decoder", "object query", "box와 종류"],
  },
  embed: {
    kinds: ["끊김", "합선", "마우스바이트", "돌기", "바늘구멍"], teacher: "teacher의 RoI embedding (고정)", student: "student의 object query",
    same: "같은 종류까지 평균 거리", other: "다른 종류까지 평균 거리", step: "학습 step", play: "재생", pause: "멈춤",
  },
  prune: {
    head: "head", width: "폭", q: "Q", k: "K", hint: "막대 끝을 끌어 보자", even: "두 head의 폭이 같다: 나란히 계산된다", uneven: "head의 폭이 다르다: 나란히 계산할 수 없다",
    legend: "검은 막대: Q와 K의 평균 (점수)", rule: "자르는 규칙", rules: ["점수만으로", "head마다 같은 수"], reset: "처음으로",
  },
  table: {
    params: "파라미터", flops: "GFLOPs", speed: "throughput", orig: "원래", top1: "top-1", note: "ImageNet-1K, RTX 3090 한 장, batch 256. 논문이 보고한 값", model: "모델",
  },
  snap: {
    row: "돼지국밥 행의 숫자 여섯 개 (파랑: float, 주황: 옮겨 간 눈금)", rowShort: "돼지국밥 행 (파랑: float, 주황: 눈금)", unused: "쓰이지 않는 눈금", zero: "zero point Z", float: "float 값", code: "저장되는 정수", deq: "되돌린 값",
    maxErr: "가장 큰 오차", half: "scale의 절반", scale: "scale", levels: "눈금", bits: "비트", scheme: "눈금", schemes: ["0을 가운데", "범위에 맞춰"],
  },
  outlier: {
    outlier: "outlier", drag: "끌어 보자", curve: "돼지국밥·순대국 행의 평균 오차", units: ["행렬에 s 하나", "행마다 s"], probs: "사진 A의 확률",
    fromFloat: "float 행렬", fromQuant: "양자화한 행렬", unit: "scale 단위", bitUnit: "비트", bits: "비트", reset: "outlier 되돌리기",
  },
  ste: {
    w: "float 값 w", what: "되돌린 값 ŵ", boundary: "정수 2와 3의 경계", ident: "STE가 쓰는 직선", stair: "반올림의 계단", hint: "w를 끌어 보자", code: "정수",
    trueSlope: "계단의 진짜 기울기", steSlope: "STE가 쓰는 기울기", note: "scale 0.343: 08절의 per-tensor scale",
  },
  qat: {
    codes: "저장되는 정수 (주황: PTQ와 달라진 칸)", cell: "돼지국밥 행 0.88 칸의 float 값", code: "정수", boundary: "경계", probs: "사진 A의 순대국 확률",
    float: "float", ptq: "PTQ", now: "지금", loss: "여덟 장의 어긋남 (KL 평균)", perCh: "per-channel PTQ", step: "training step", ptqStep: "PTQ", play: "재생", pause: "멈춤",
  },
  kmeans: {
    hist: "정규분포 모양의 숫자 240개", after: "눈금마다 옮겨 간 숫자의 수", mse: "평균 제곱 오차", grids: ["균일", "K-Means"], levels: "눈금", bits: "비트", grid: "눈금",
  },
};
