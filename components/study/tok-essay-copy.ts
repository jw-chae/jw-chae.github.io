/** Every label drawn on the token-reduction essay canvases. The essay itself lives in gukbap/tokens.json; the numbers come from
 *  tok-math.ts or the named paper. */

const KINDS = { table: "식탁보", bowl: "뚝배기", soup: "국물", plate: "접시", kkak: "깍두기", bare: "빈 접시" } as Record<string, string>;

export const tokFig = {
  tokens: {
    crop: "국밥 사진, 4 × 4 patch", hint: "patch를 눌러 보자", ax: "밝기", ay: "붉은 정도", kinds: KINDS,
    chosen: "고른 patch", row: "한 줄로 선 토큰 17개: [CLS]와 patch 16개",
  },
  area: {
    names: { toy: "사진 예", vitb: "ViT-B/16", dino: "DINOv2 392", llm: "LLM 576", video: "LLM 6272" } as Record<string, string>,
    model: "모델", tokens: "토큰", cost: "계산, 원래 대비", share: "토큰 사이 몫", per: "토큰마다", between: "토큰 사이",
    perLong: "토큰마다의 일", betweenLong: "토큰 사이의 일", strip: "폭", cells: "칸", zoom: "확대", half: "반", track: "토큰 수 N", hint: "끌어서 토큰을 줄여 보자",
  },
  attn: {
    crop: "[CLS]가 patch마다 준 attention weight", ax: "밝기", ay: "붉은 정도", kinds: KINDS, q: "[CLS]의 Q", hint: "Q 끝을 끌어 보자",
    top: "가장 많이 읽힌 patch", kk: "깍두기 patch", rank: "등", self: "[CLS] 자신", reset: "Q 되돌리기",
  },
  keep: {
    kept: "남긴 patch", bars: "[CLS]의 weight, 큰 것부터", kinds: KINDS, hint: "선을 끌어 올려 보자", ax: "밝기", ay: "붉은 정도",
    full: "모든 patch로 읽은 것", now: "남은 patch로 다시 읽은 것", dropped: "버린 weight", gap: "두 화살표 사이", kk: "깍두기", in: "남음", out: "버려짐",
  },
  merge: {
    tokens: "남은 토큰", ax: "밝기", ay: "붉은 정도", kinds: KINDS, table: "점수 표, [CLS] 포함", cells: "칸", perToken: "토큰마다의 일", kk: "깍두기 patch",
    gone: "버려짐", buried: "평균에 묻힘, 거리", alone: "혼자 남음", read: "[CLS]가 읽은 것의 변화", track: "남길 토큰", hint: "끌어서 줄여 보자",
    method: "방법", merge: "합치기", prune: "버리기",
  },
  prop: {
    head: "여섯으로 합친 뒤 [CLS]가 토큰마다 준 weight", kinds: KINDS, before: "합치기 전 patch들의 합", after: "지금", ax: "밝기", ay: "붉은 정도",
    full: "합치기 전에 읽은 것", gap: "원래와의 차이", onNote: "score에 log s를 더함", offNote: "log s 없이", on: "켬", off: "끔",
  },
  match: {
    tokens: "토큰", list: "A마다 가장 비슷한 B, similarity 순", kinds: KINDS, kk: "깍두기", buried: "평균에 묻힘", alone: "B 쪽에서 혼자 남음",
    track: "합칠 쌍의 수 r", hint: "끌어서 r을 올려 보자",
  },
  cut: {
    macs: "답의 첫 토큰 전까지의 MAC, 자르지 않을 때 대비", trillion: "조", unit: "개", reported: "논문의 8개 벤치마크 평균", reportedShort: "논문 평균", base: "576개 그대로",
    noCut: "자르지 않음", vit: "ViT layer 24개", llm: "LLM layer 32개", atCls: "LLM 앞: VTC-CLS", atFastv: "layer 2 뒤: FastV", hint: "가위를 끌어 보자",
    legVit: "ViT layer", legFull: "자르기 전 layer", legCut: "자른 뒤 layer", keep: "남길 시각 토큰",
  },
  collapse: {
    frame: "번", left: "남은 토큰: 1번 프레임의 16개", came: "들어온 토큰", remain: "남은 토큰", unit: "개", lost: "깍두기가 아래 접시 칸에 섞였다",
    dist: "깍두기에서의 거리", fine: "아직은 식탁보는 식탁보로, 국물은 국물로 합쳐진다", track: "들어온 프레임", hint: "끌어서 프레임을 넣어 보자", play: "재생",
  },
  seg: {
    frame: "번", seg: "segment", hint: "가위를 끌어 보자", served: "4번 프레임의 깍두기가 합쳐진 곳", own: "깍두기가 그대로 anchor token", kinds: KINDS,
    anchorTok: "anchor token", dist: "깍두기에서의 거리", kept: "남는 토큰", unit: "개", per: "segment마다 16개", mode: "끊는 법", dyseg: "DySeg", fixed: "네 프레임씩",
  },
  kvstep: {
    step: "step", prefill: "prefill, 질문 20토큰을 한꺼번에", decode: "decode, 답을 한 토큰씩", layer: "layer", image: "사진 16", question: "질문 4",
    questionShort: "질문", answer: "답", reads: "캐시에서 K, V를 읽기만", newOne: "새 토큰", without: "캐시 없이", with: "캐시로",
    passes: "지금까지 토큰이 모델을 지나간 횟수", entries: "cache entry", computed: "이번 step에 계산", cached: "캐시에서 읽음",
    next: "다음 step", reset: "처음으로", cache: "캐시", on: "켬", off: "끔",
  },
  kvsize: {
    perToken: "토큰당 K,V · 2 × 32 layers × 폭 4096 × 2 bytes", weights: "가중치", weightsName: "GPU 메모리", cache: "KV cache", batch: "batch",
    tokens: "토큰", ratio: "캐시 / 가중치", track: "batch 크기 B", hint: "끌어서 batch를 늘려 보자", len: "sequence 길이",
    lens: { 576: "시각 토큰 576", 1536: "질문 1024 + 답 512" } as Record<number, string>,
  },
  prefix: {
    axX: "중요도 큰 순으로 남긴 entry 수", axY: "그 layer에서 남긴 중요도", each: "layer마다", unit: "개", hint: "p를 위아래로 끌어 보자",
    cache: "cache entry, layer마다 20개", layer: "layer", total: "합", budget: "예산", fits: "예산 안에 들어온다", over: "예산을 넘는다",
    min: "가장 적게 남긴 layer", searchStep: "이분 탐색", mode: "정하는 법", same: "같은 비율", prefix: "PrefixKV", search: "p 찾기",
  },
};
