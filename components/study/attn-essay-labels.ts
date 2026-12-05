/** Canvas and control labels for the attention essay figures (attn-figs-a/b/c.tsx). */

export const attnFig = {
  table: {
    side: "사진 크기", tokens: "토큰", patches: "patch", table: "score table", cells: "칸", kk: "깍두기", hint: "patch를 끌어 옮겨보자",
    prev: "앞 크기의 표", times: "앞 크기보다", tokX: "토큰", tabX: "표", rowOf: "고른 patch의 행", scores: "점수",
    share: "ViT-B layer 하나의 곱셈", perToken: "토큰마다 하는 일", between: "표를 만들고 V를 섞는 일",
  },
  memory: {
    side: "사진 크기", mode: "때", infer: "추론", train: "학습", layer: "layer", heads: "head 1 … 12", now: "지금 계산하는 layer",
    one: "표 하나", perLayer: "layer 하나 (head 12개)", alive: "지금 들고 있는 표", gpu: "GPU 메모리 80GB (A100 한 장)", weights: "가중치",
    tables: "attention 표", kept: "backward pass까지 남긴다", dropped: "다음 layer로 넘어가면 버린다",
  },
  stream: {
    tiles: "읽은 tile", cropTitle: "깍두기 주변 4 × 4 patch, 한 줄이 tile 하나", cropShort: "깍두기 주변 4 × 4 patch", order: "순서", down: "위 줄부터", up: "아래 줄부터", q: "Q", tile: "tile", unread: "아직 안 읽음",
    base: "e⁰ = 1", m: "running max m", l: "running sum ℓ", rescale: "앞의 막대 ×", exact: "한 번에 계산한 출력", now: "지금까지의 출력 = acc ÷ ℓ",
    same: "같다", lum: "밝기", red: "붉은 정도", bars: "e^(score − m)", none: "아직 아무것도 읽지 않았다",
    names: { table: "식탁", bowl: "뚝배기", soup: "국물", plate: "접시", kkak: "깍두기" } as Record<string, string>,
  },
  where: {
    method: "방식", std: "표준", flash: "FlashAttention", replay: "다시 재생", hbm: "HBM · 80GB · 2.0TB/s", sram: "칩 위 SRAM · SM마다 192KB",
    phases: ["S = QKᵀ를 계산해 HBM에 쓴다", "S를 읽어 softmax, P를 HBM에 쓴다", "P와 V를 읽어 O를 쓴다"],
    flashPhase: "Q tile 하나를 SRAM에 앉히고 K, V tile을 흘려보낸다", done: "끝", left: "HBM에 남은 것",
    leftStd: "P 표 32MB (backward pass용)", leftFlash: "O와 행마다 m, ℓ (32KB)", stile: "S tile", gone: "곧 버린다",
    qtile: "Q tile", kvtile: "K, V tile", moved: "HBM을 오간 바이트", flops: "곱셈은 둘 다 4.3 GFLOP",
    compute: "계산", memory: "메모리", bound: "A100 시간 하한", memBound: "memory-bound", compBound: "compute-bound",
    table: "N × N 표 자리", idle: "재생을 기다리는 중", sramDoneStd: ["S tile을 만들 때마다", "HBM으로 내보냈다"], sramDoneFlash: ["S tile은 여기서 만들고", "여기서 버렸다"],
  },
  tile: {
    br: "Q tile 행 수", axisX: "Q tile 행 수 B_r", axisY: "HBM을 오간 바이트", std: "표준", balance: "계산 시간 = 메모리 시간",
    compute: "compute-bound", sramOver: "SRAM 192KB 초과", passes: "K, V를 다시 읽는 횟수", bytes: "HBM 바이트", sram: "SRAM 사용",
    time: "A100 시간 하한", c: "계산", m: "메모리", memBound: "memory-bound", compBound: "compute-bound", hint: "점을 끌어보자", times: "번",
  },
  mask: {
    pattern: "패턴", names: { full: "전부", swin: "window", slide2: "sliding", strided: "행과 열", slideGlobal: "sliding + global" } as Record<string, string>,
    reads: "patch 하나가 읽는 key", pairs: "한 layer의 점수", of: "전부 읽을 때의", hint: "patch를 끌어보자", query: "query", global: "global",
    mask: "256 × 256 표에서 계산하는 칸", maskShort: "계산하는 칸", photoTitle: "16 × 16 patch",
  },
  reach: {
    pattern: "패턴", layer: "layer", names: { swin: "window", swinShift: "shifted window", slide2: "sliding", slideGlobal: "sliding + global" } as Record<string, string>,
    reached: "깍두기의 정보가 닿은 토큰", tip: "숟가락 끝", at: "layer에서 닿음", never: "끝내 닿지 않음", notYet: "아직",
    kk: "깍두기", tipName: "숟가락 끝", chart: "layer마다 닿은 토큰 수", global: "global",
  },
  order: {
    n: "토큰 수 N", thenV: "그다음 V를 곱한다", thenQ: "그다음 Q에 곱한다", tableFirst: "(QKᵀ)V", stateFirst: "Q(KᵀV)", madds: "곱셈-덧셈", ratio: "배", axisX: "N (log)", axisY: "곱셈-덧셈 (log)", d: "head 길이 d = 64",
  },
  sharp: {
    scale: "q의 길이 배율", soft: "softmax", kern: "φ(q)·φ(k)", kk: "깍두기", table: "식탁 일곱 칸 합", top: "가장 큰 weight",
  },
  pool: {
    k: "섞은 key 수 k", keys: "key", kkKey: "깍두기가 든 key의 weight", top: "가장 큰 weight", err: "정확한 출력과의 거리", exact: "정확한 출력", lin: "Linformer 출력",
    lum: "밝기", red: "붉은 정도", group: "묶음",
    names: { table: "식탁", bowl: "뚝배기", soup: "국물", plate: "접시", kkak: "깍두기" } as Record<string, string>,
  },
  heads: {
    kv: "K, V head 수", q: "Q head 32개", kvRow: "K, V head", perToken: "토큰 하나의 KV cache", perSeq: "sequence 하나 (4,096 토큰)",
    intensity: "attention의 arithmetic intensity", read: "step마다 HBM에서 읽는 바이트 (batch 8)", weights: "가중치", cache: "KV cache", step: "step 하나",
    names: { 32: "MHA", 16: "GQA-16", 8: "GQA-8", 4: "GQA-4", 2: "GQA-2", 1: "MQA" } as Record<number, string>,
  },
  cache: {
    ctx: "context 길이", axisX: "context 길이 (토큰)", axisY: "KV cache", gpu: "GPU 80GB", outside: "학습 길이 밖", hint: "끌어보자",
    names: { llama2: "Llama 2 7B (MHA)", llama3: "Llama 3.1 8B (GQA-8)", mistral: "Mistral 7B (GQA-8 + window)", mqa: "MQA 가정" } as Record<string, string>,
  },
  map: {
    situation: "상황", names: { small: "224px 추론", img1k: "1024px 학습", img2k: "2048px 학습", longgen: "32K 생성" } as Record<string, string>,
    axisX: "남는 계산", axisY: "남는 메모리 (log)", exact: "답이 그대로", approx: "모델이 바뀜", zero: "0",
    methods: { flash: "FlashAttention", window: "7×7 window", sparse: "행과 열", linformer: "Linformer k=256", linear: "linear", gqa: "GQA-8" } as Record<string, string>,
    windowGen: "sliding window 4096",
    loses: {
      flash: "잃는 것 없음. 곱셈은 그대로", window: "먼 두 토큰을 같은 layer에서 직접 비교하지 못한다", sparse: "미리 정하지 않은 쌍을 못 본다",
      linformer: "드문 토큰이 이웃과 평균 나 묻힌다", linear: "softmax의 날카로움, 한 토큰에 몰아주는 능력", gqa: "head마다 다른 K, V",
    } as Record<string, string>,
    base: { share: "표 쪽 몫", tables: "남기는 P", layer: "layer 하나의 표", cache: "KV cache" },
    loseLabel: "잃는 것", cShort: "계산", mShort: "메모리", tap: "점을 누르면 잃는 것이 나온다",
  },
};
