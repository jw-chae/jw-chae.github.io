/** Every label drawn on the open-vocabulary canvases. The essay itself lives in gukbap/openvocab.json. */
export const ovFig = {
  names: { gukbap: "국밥", deulkkae: "들깨순대국", kkak: "깍두기", soju: "소주병" },
  loading: "사진을 불러오는 중",
  closed: {
    paint: "칠할 이름", noRow: "행이 없다", noRowSub: "이 head는 국밥과 깍두기의 점수만 낸다", rowWord: "행", copied: "들깨순대국 행 (베낀 것)",
    plane: "cell의 feature I", cellA: "cell A", score: "점수", same: "16 cell 모두 국밥과 같은 점수", rows: "head의 행은 국밥과 깍두기 2개뿐",
    missing: "행이 없다", retrain: "새 행은 그 이름의 box를 그린", retrain2: "사진으로 다시 학습해야 생긴다", rowCtl: "들깨순대국 행", rowOpts: ["없음", "국밥 행 베끼기"],
  },
  clip: {
    capShort: ["국밥 글", "깍두기 글", "공깃밥 글"], colShort: ["국밥 글", "깍두기 글", "공깃밥 글"], step: "학습 step",
    table: "cosine 표 (행: 사진, 열: 글)", rowSoft: "국밥 사진이 글 셋에 나눠 준 확률 (×10, softmax)", loss: "loss", ln3: "ln 3 = 1.10",
    play: "재생", pause: "멈춤", one: "한 step", reset: "처음으로",
  },
  collapse: { diag: "맞는 짝 cosine의 평균", loss: "loss", ln3: "ln 3", rowSoft: "국밥 사진이 글 셋에 나눠 준 확률", slider: "한 점으로 모으기" },
  zeroshot: { pic: "사진", pics: ["전체", "뚝배기 box", "깍두기 box"], add: "목록에 더하기", u: "사진 u", head: "목록 안의 확률 (×10, softmax)", sum: "목록 안의 합은 늘 100%" },
  temp: { xAxis: "배율 s = 1/τ (로그 눈금)", hint: "끌어 보자", scale: "배율", same: "cosine은 그대로, 확률만 날카로워진다" },
  region: { paint: "칠한 이름", noName: "이름 없는 방향", pick: "이름", hint: "돌려 보자", cellA: "cell A", score: "점수" },
  align: {
    unseen: "학습에 없던 이름", frozen: "이름 화살표는 고정, 움직이는 건 cell의 점", step: "학습 step", paint: "칠할 이름", chart: "cell A의 점수",
    play: "재생", pause: "멈춤", reset: "처음으로",
  },
  fold: {
    embPlane: "object embedding 공간 (O = K I)", featPlane: "feature 공간 (I)", kRow: "Kᵀ f_θ(P), K′의 한 행", hint: "P를 돌려 보자", kMap: "I에 K를 곱하면 O",
    two: "두 걸음", one: "한 걸음", diff: "차이", once: "f_θ와 Kᵀ 곱은 이름이 정해질 때 한 번, 사진마다는 I · K′ 하나", pick: "이름",
  },
  visual: {
    paint: "visual prompt로 칠한 사진", hint: "모서리를 끌자", empty: "box 안에 cell 중심이 없다", textOf: "글", prompt: "prompt embedding",
    modeS: "SAVPE: 가중치로 섞기", modeP: "mask pooling: 같은 몫으로", cells: "box 안 cell", scoreA: "cell A 점수", scoreE: "cell E 점수",
    mix: "box 안을 섞는 법", savpe: "SAVPE", pool: "mask pooling", loose: "넉넉한 box", reset: "처음 box로",
  },
  free: {
    paint: "남은 cell과 가장 맞는 이름", axis: "cell마다 σ(o · P_s + b), 로그 눈금", default: "논문 기본값", hint: "선을 끌자",
    kept: "남은 cell", compare: "이름 4585개와의 내적", all: "모든 cell이면", real: "논문 기준: anchor point 8400개라면", real2: "8400 × 4585 = 38,514,000",
  },
  gate: {
    yw: "YOLO-World", ywSub: "neck의 gate σ(max o · t)", gd: "Grounding DINO", gdSub: "query로 뽑힌 cell (상위 3)", gateA: "cell A의 gate", picks: "뽑힌 cell:",
    ywNote: "gate만큼 줄어든 feature가 다음 layer로 간다", gdNote: "decoder query가 이 자리에서 출발한다", list: "이름 목록", lists: ["국밥 · 깍두기", "깍두기만"],
    cellNames: { 2: "접시 위", 7: "접시 오른쪽" } as Record<number, string>,
  },
  where: {
    list: "이름 목록", lists: ["국밥 · 깍두기", "깍두기만"], listNow: "이름 목록", nameIn: "+ 이름", legend: "보라 테두리: 이름이 들어오는 블록", redoHead: "주황: 목록을 바꾸면 같은 사진에서도 다시 계산되는 블록",
    models: [
      { name: "YOLOE", blocks: ["사진", "backbone", "neck", "head", "1×1 conv K′", "점수"], entry: [4], redo: "K′부터", note: "K′은 목록을 정할 때 한 번 만든다" },
      { name: "YOLO-World", blocks: ["사진", "backbone", "neck · gate", "head · 내적", "점수"], entry: [2, 3], redo: "neck부터", note: "섞는 layer가 사진마다 돈다" },
      { name: "Grounding DINO", blocks: ["사진", "backbone", "feature enhancer", "query 고르기", "decoder", "점수"], entry: [2, 3, 4], redo: "enhancer부터", note: "사진 token과 글 token을 함께 읽는다" },
    ],
  },
};
