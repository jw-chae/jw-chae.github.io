/** Every label drawn on the pruning figures. The essay text lives in gukbap/pruning.json; every number either is printed by
 *  prune-math.ts or is a paper's. The toy names a cell of the 국밥 photo by its part: 식탁, 국물, 뚝배기, 밥, 깍두기. */

/** Ordinals for "the n-th weight cut", 1-based. */
export const ORDINAL = ["", "첫째", "둘째", "셋째", "넷째", "다섯째", "여섯째", "일곱째", "여덟째", "아홉째", "열째", "열한째", "열두째"];

export const pruneFig = {
  parts: ["식탁", "국물", "뚝배기", "밥", "깍두기"],
  rareOf: "깍두기 10칸 중",
  cut: {
    w1: "첫 layer W1 (뉴런 8 × 색 3)", w1t: "첫 layer W1ᵀ (색 3 × 뉴런 8)", map: "틀리는 칸 (빨강)", right: "맞힌 칸", loss: "평균 loss", axisX: "지운 가중치 수",
    mag: "크기 순서", obd: "OBD 순서", hint: "좌우로 끌어 보자", k: "지운 가중치", order: "고르는 기준", last: "방금 지운 것", next: "다음 차례", none: "아직 없음",
  },
  margin: {
    pick: "따라갈 칸", truth: "이 칸의 정답:", m0: "처음 margin", after: "뒤", below: "0 아래면 틀린다", axisX: "크기 순서로 지운 가중치",
    sum: ["이 칸에서 ", "번 뉴런의 합, ", " 전과 후"], on: "켜짐", off: "꺼짐",
    passes: "켜져 있으니 바뀐 값이 logit까지 간다", blocked: "꺼진 채라 ReLU가 0을 내보내고, logit은 그대로다",
    hint: "칸을 눌러 보자", table: "식탁 칸", rare: "깍두기 칸",
  },
  obd: {
    yPred: "OBD가 예측한 loss 증가 ½hw²", yReal: "실제로 지워 본 loss 증가", x: "크기 |w|", size: "크기 |w|", curv: "휨 h", pred: "예측 ½hw²", real: "실제 증가",
    rank: "지우는 차례", byMag: "크기", byObd: "OBD", of: "번 뉴런이", of2: "에 곱하는 가중치", hint: "점을 눌러 보자", axis: "세로축", predBtn: "OBD 예측", realBtn: "실제로 지워 봄",
  },
  retrain: {
    w1: "W1 마스크", w1t: "W1 마스크 (색 3 × 뉴런 8)", w2: "W2 마스크 (부위 5 × 뉴런 8)", kept: "남은 가중치", rare: "깍두기 10칸 (다시 학습)", once: "지우고 그대로", re: "다시 학습",
    iter: "20%씩 되풀이", axisX: "지운 비율", hint: "좌우로 끌어 보자", s: "지운 비율", lost: "다시 학습한 뒤 한 칸도 못 맞히는 부위", none: "없음",
  },
  ticket: {
    axisX: "남은 가중치 수", hint: "끌어서 줄여 보자", kept: "남은 가중치", ticket: "티켓 (θ₀로 되돌림)", reinit: "같은 마스크, 새 처음 값", rand: "무작위 마스크, θ₀", mean: "평균",
  },
  csr: {
    table: "W2 (부위 5 × 뉴런 8)", dense: "dense", csr: "CSR", bits: "비트", values: "값", cols: "column index", ptr: "row pointer",
    big: "한 변이 4096인 layer라면", b24: "2:4", hint: "끌어 보자", cutShare: "지운 비율",
  },
  snap: {
    table: "W2 (부위 5 × 뉴런 8), 절반을 지움", ptr: "row pointer", idx24: "값마다 2비트: group 안의 자리", idxU: "값마다 16비트: column index",
    store: "저장", mults: "Tensor Core가 칸 하나에 하는 곱셈", peak: "A100 FP16 최대 throughput (NVIDIA)", bits: "비트", refLine: "점선: dense일 때",
    differ: "두 마스크가 다른 행", fmt: "적는 법", u: "비정형", b24: "2:4", replay: "다시 보기",
  },
  whole: {
    w1t: "W1ᵀ", w2: "W2", kept: "남은 가중치", shape: "행렬 모양 (W1 · W2)", mults: "칸 하나의 곱셈 수", acc: "다시 학습한 정확도",
    noteWhole: "열이 통째로 빠져 행렬 자체가 작아졌다", noteScatter: "구멍은 났지만 모양은 그대로다", mode: "지우는 단위", scatter: "흩어 지우기", wholeBtn: "뉴런 통째로",
  },
  l1: {
    l1: "들어오는 가중치의 L1", act: "256칸에서 낸 값의 크기 ‖h‖", rareVal: "깍두기 칸에서 낸 값", unit: "번", cut: "지움", nextUp: "다음 차례",
    acc: "지우고 그대로", rareP: "깍두기 칸의 깍두기 확률", k: "지운 뉴런", hint: "끌어 보자", crit: "고르는 기준", l1Btn: "L1", actBtn: "출력 크기",
  },
  csgd: {
    plane: "뉴런마다 [가중치 셋, 편향]을 평면에 내린 것", spread: "cluster 평균과의 최대 차이", acc: "정확도", units: "뉴런 수", rareP: "깍두기 칸의 깍두기 확률",
    mergedNote: "합친 뒤에도 정확도가 그대로다", ready: "다 모였다. 합치기를 눌러 보자", pulling: "같은 cluster를 평균 쪽으로 당기는 중",
    hint: "끌어 보자", step: "C-SGD step", merge: "합치기",
  },
  resrep: {
    norms: "compactor 행 길이 ‖Q_j‖", keptRR: "ResRep이 남긴 뉴런", keptL1: "L1으로 넷을 지우면 남는 뉴런", acc: "정확도", rareP: "깍두기 칸의 깍두기 확률",
    foldTitle: "Q의 남은 네 행을 W1에 접은 W1′ (4 × 3)", foldNote: "행은 남은 뉴런", unitSuffix: "번", ready: "끝났다. 접기를 눌러 보자",
    forgetting: "빨강: 고른 행. penalty만 받아 0으로 간다", remembering: "파랑: 남은 행. loss의 gradient로 평소대로 학습", hint: "끌어 보자", step: "ResRep step", fold: "접기",
  },
  wanda: {
    norms: "W2의 입력 길이 ‖h_j‖ (256칸, 눈금 한 칸 = 10배)", hint: "위아래로 끌어 보자", table: "W2를 이 c로 적은 것, 행마다 넷을 지움", scale: "1번 뉴런을 적는 배율",
    denseAcc: "망 자체 (c와 무관)", magAcc: "|W|로 지운 뒤", wandaAcc: "Wanda로 지운 뒤", col1: "1번 열에서 지운 원소",
    magRule: "점수 |W|: 1번 열의 숫자가 작아지면 그 열부터 지운다", wandaRule: "점수 |W|·‖h‖: c로 나뉜 만큼 c배가 곱해져 그대로다",
    rule: "고르는 기준", magBtn: "크기 |W|", wandaBtn: "Wanda |W|·‖X‖",
  },
  recon: {
    yName: "logit, 지운 뒤", xName: "원래 logit", gap: "이 행의 RMS 오차", acc: "256칸 정확도", dense: "지우기 전",
    rareDots: "깍두기 칸", otherDots: "나머지 칸", diag: "원래와 같은 자리", mode: "남은 가중치", asIs: "Wanda 그대로", refit: "다시 맞추기 (SparseGPT식)", row: "행",
  },
  area: {
    w1t: "W1ᵀ", w2: "W2", scale: "행마다 scale", bits: "가중치를 적는 비트 (점선 = 원래 16비트 행렬)", sv: "값", si: "index", sp: "row pointer", ss: "scale",
    acc: "256칸 정확도", reduces: "줄이는 것", needs: "필요한 것", faster: "실제로 빨라지는 곳", method: "방법",
    names: ["원래", "흩어 지우기 50%", "2:4", "뉴런 넷", "8비트", "4비트", "증류 student"],
    rows: [
      ["없음. 16비트 가중치 64개", "없음", "기준"],
      ["0이 아닌 숫자의 개수. 모양은 그대로", "다시 학습, 희소 엔진", "희소 엔진이 있는 곳에서만"],
      ["행마다 네 칸에 둘. 자리는 2비트", "다시 학습, 2:4를 아는 GPU", "Ampere 이후 GPU의 행렬 곱"],
      ["행렬의 모양. 뉴런 8개에서 4개", "다시 학습", "어느 장치든 곱셈과 memory traffic"],
      ["숫자 하나의 비트. 16에서 8", "반올림뿐 (calibration 조금)", "memory traffic, 정수 커널이 있으면 곱셈도"],
      ["숫자 하나의 비트. 16에서 4", "비트가 적을수록 QAT가 필요", "memory traffic, 4비트 커널이 있을 때"],
      ["처음부터 작은 모양", "student 학습, 그동안 teacher 실행", "어느 장치든 곱셈과 memory traffic"],
    ] as [string, string, string][],
  },
};
