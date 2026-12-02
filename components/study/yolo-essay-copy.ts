import type { StudySection } from "./chapters";

/** YOLO sections as essays in the user's blog voice: narration between full-width figures. Overlaid on the older
 *  section text by id (see yolo-copy.ts). Every number here was checked against yolo-math.ts / yolo-essay-math.ts
 *  or the YOLOv10 paper's tables. */
export const yoloEssay: Record<string, Partial<StudySection>> = {
  cell: {
    takeaway: "cell 하나는 box 숫자 넷, objectness 하나, 클래스마다의 확률을 적는다. 클래스 확률은 물체가 있다는 가정 아래 합이 1이고, 물체가 있는지는 objectness가 따로 맡는다.",
    essay: [
      {
        p: [
          "사람은 이 사진을 보는 순간 안다. 고양이 한 마리, 컵 하나. 문제는 신경망의 출력이 정해진 길이의 숫자 묶음이라는 데 있다. 물체 수에 맞춰 늘었다 줄었다 하는 목록을 낼 수가 없다. YOLO는 이걸 격자로 푼다. 사진을 4×4로 자르고, 16개 cell이 똑같은 양식의 숫자를 한 장씩 채우게 한다. 물체가 몇 개든 출력의 모양은 그대로다.",
          "그럼 cell 하나는 뭘 적을까. 아래에서 cell을 하나씩 눌러보자. 고양이 가슴이 든 cell A부터, 벽만 있는 오른쪽 위 구석까지.",
        ],
        fig: "cell:pick",
      },
      {
        p: [
          "cell A가 적은 box부터 좀 놀랍다. cell은 한 변이 40픽셀인데 box는 가로 66, 세로 110으로 귀 끝에서 꼬리까지 고양이 전체를 두른다. cell은 숫자를 적는 자리일 뿐이고, box는 cell 밖으로 얼마든지 뻗어 나갈 수 있다. YOLO는 물체의 한가운데가 떨어진 cell이 그 물체를 맡게 했는데, 초록 점선으로 그린 정답 고양이 box의 한가운데가 바로 cell A 안에 있다.",
          "숫자는 모두 일곱 개다. box의 두 모서리 좌표 넷, 여기에 물체가 있긴 한지를 적는 objectness 하나, 있다면 무엇인지를 적는 클래스 확률 둘. 구석의 벽 cell을 눌러 보면 이 두 가지가 왜 따로 있는지 바로 보인다. objectness는 0.05로 바닥인데 클래스 확률 막대는 여전히 꽉 차 있다. 고양이 0.5, 컵 0.5. 클래스 확률은 \"물체가 있다면\"이라는 가정 아래 나눠 적은 것이라 빈 cell에서도 합이 1이다. 없다는 말은 objectness가 한다.",
          "그래서 box의 점수는 둘을 곱해서 만든다. cell A의 고양이 점수는 0.9 × 0.8 = 0.72이고 벽 cell은 0.05 × 0.5 = 0.025다. 그럼 고양이를 맡은 건 정말 cell A 하나일까. 이번엔 점수 threshold를 위에서부터 천천히 내려보자. threshold를 넘는 box만 사진에 남는다.",
        ],
        fig: "cell:thr",
      },
      {
        p: [
          "0.72에서 A가 먼저 뜨고, 0.63에서 얼굴이 든 B, 0.51에서 등과 엉덩이가 든 C, 0.24에서 귀 끝만 걸친 D까지 줄줄이 뜬다. 고양이의 일부를 본 cell들이 저마다 고양이라고 손을 든 셈이다. 0.1 아래로 내리면 벽과 바닥의 cell들까지 작은 box를 쏟아 낸다.",
          "그럼 threshold를 0.7쯤에 두면 되지 않을까. 한 마리일 땐 그럴듯해 보인다. 이제 사진을 겹쳐 앉은 두 마리로 바꿔보자. 둘째 고양이 위의 box F는 0.58인데, 첫째 고양이의 중복인 B가 0.63이다. F를 살리려고 threshold를 내리면 B가 먼저 살아난다. box 하나에 붙은 점수만으로는 같은 고양이의 중복과 옆 고양이를 가를 수 없다는 뜻이다. box 둘 사이의 관계를 재는 숫자가 따로 필요하다.",
        ],
      },
    ],
    fine: [
      "cell이 적은 box와 점수는 학습이 끝난 모델이 낼 법한 값을 손으로 정했다. 정답 box와 cell마다 고양이가 덮은 비율은 고양이 그림의 알파 채널에서 쟀다.",
      "2016년 YOLO는 7×7 격자에 cell마다 box 둘과 클래스 20개의 확률을 적었고, box의 중심은 cell 안의 상대 위치로, 가로세로는 사진 전체에 대한 비율로 적었다. 여기서는 4×4 격자, box 하나, 클래스 둘로 줄이고 사진의 픽셀 좌표로 적었다.",
      "두 마리 사진의 box F와 그 점수 0.58은 둘째 고양이 위에 손으로 놓았다.",
    ],
    bridge: "box 하나의 점수로는 안 된다. 두 box가 같은 고양이를 가리키는지는 무엇으로 재고, 그 숫자로 무엇을 지울까?",
  },

  nms: {
    takeaway: "NMS는 점수가 가장 높은 box를 남기고, 그 box와 IoU가 threshold를 넘는 같은 클래스의 box를 지운다. 점수는 box 하나의 숫자이고 IoU는 box 한 쌍의 숫자다.",
    essay: [
      {
        p: [
          "두 box가 같은 물체를 가리키는지 사람은 겹쳐 보고 판단한다. 많이 겹치면 같은 거고, 조금 겹치면 다른 거겠지. 이 감을 숫자 하나로 만든 게 IoU(intersection over union)다. 겹친 넓이를 두 box가 덮은 넓이 전체로 나눈 값이다. 아래에서 B를 잡고 A 위로 이리저리 끌어보자.",
        ],
        fig: "nms:iou",
      },
      {
        p: [
          "B를 제자리에 두면 겹친 넓이가 5000이고, 두 box가 덮은 넓이는 7260 + 5500 − 5000 = 7760이다. 겹친 부분을 두 번 세지 않으려고 한 번 뺀 것이다. 그래서 IoU는 0.644. 멀리 떼어 놓으면 0으로 떨어지고, A 안에 쏙 넣으면 0.758까지 오른다. B가 A보다 작으니 여기가 끝이고, 1은 두 box가 똑같을 때만 나온다.",
          "이 숫자 하나로 중복을 지우는 규칙은 생각보다 단순하다. 점수 순으로 줄을 세우고, 맨 앞의 box를 남긴 뒤, 그 box와 IoU가 threshold τ를 넘는 같은 클래스의 box를 지운다. 남은 것으로 다시 반복. 아래에서 τ = 0.5로 한 단계씩 넘겨보자.",
        ],
        fig: "nms:run",
      },
      {
        p: [
          "먼저 점수가 0.3 아래인 D가 빠진다. 맨 앞의 컵 E는 같은 클래스가 없으니 잴 것도 없이 남는다. 다음 차례인 A가 남으면서 B와 0.644, C와 0.732를 재고, 둘 다 0.5를 넘으니 지운다. 끝나고 보면 물체마다 box가 하나씩이고, IoU는 딱 두 번 쟀다. 가장 높은 것(maximum)만 남기고 나머지를 눌러 버린다(suppression)고 해서 non-maximum suppression, 줄여서 NMS다.",
          "근데 τ = 0.5는 누가 정했을까. 사람이 정한다. 이번엔 τ를 직접 밀어보고, 사진을 두 마리로 바꿔 다시 밀어보자. 선 아래의 띠가 τ마다의 결과이고, 초록이 물체마다 box 하나를 남긴 구간이다.",
        ],
        fig: "nms:thr",
      },
      {
        p: [
          "한 마리일 때는 τ를 0.644 아래에만 두면 된다. 두 마리로 바꾸면 초록 구간이 통째로 사라진다. 둘째 고양이의 box F는 A와 0.670이나 겹친다. 같은 고양이의 중복인 B(0.644)보다 오히려 더 많이 겹친다. F를 살리려면 τ가 0.670 이상이어야 하고 B를 지우려면 0.644보다 낮아야 하니, 둘을 함께 만족하는 τ는 없다. 두 고양이가 실제로 그만큼 겹쳐 앉아 있어서 정답 box끼리도 IoU가 0.633이다. YOLOv10 논문이 NMS 때문에 성능이 이 손잡이 값에 예민해진다고 쓴 게 딱 이 얘기다.",
          "시간 문제도 있다. 이 사진에서는 IoU를 두 번 쟀지만 실제 검출기는 후보 box가 수천 개다. 게다가 NMS는 box 하나를 남길 때마다 앞 결과를 보고서야 다음 차례가 정해지는 순차적인 계산이고, 신경망이 다 끝나야 시작할 수 있다. YOLOv8-S가 신경망 2.33 ms에 후처리 4.74 ms였던 게 그래서다. FLOPs는 신경망 안의 곱셈과 덧셈만 세니 이 4.74 ms가 아예 안 보인다.",
        ],
      },
    ],
    fine: [
      "cell이 적은 box와 점수는 01절과 같은 손으로 정한 값이다. 여기의 NMS는 클래스마다 따로 돈다.",
      "후처리 4.74 ms는 YOLOv10 논문 표 1의 YOLOv8-S에서 latency 7.07 ms와 신경망만의 latency 2.33 ms의 차이다. T4, TensorRT FP16, batch 1이고, 후처리에는 TensorRT의 efficientNMSPlugin을 붙였다. 논문은 그 안에서 NMS만의 시간을 따로 적지 않았다.",
    ],
    bridge: "고양이 위에 box가 셋이나 뜬 것은 모델이 그렇게 배웠기 때문이다. 학습할 때 정답의 고양이는 하나였다. 그 하나를 두고 열여섯 cell 가운데 누구에게 \"이게 고양이다\"라고 말해 줬기에 추론 때 셋이 손을 들까?",
  },

  assign: {
    takeaway: "label assignment는 학습 때 어느 cell이 그 물체를 맞히도록 고쳐질지 정한다. 여러 cell에 주면 신호가 풍부하지만 추론 때 중복이 나오고, 한 cell에 주면 중복이 없지만 신호가 약하다.",
    essay: [
      {
        p: [
          "학습 데이터에 적힌 건 고양이 box 하나와 컵 box 하나뿐이다. \"cell A가 맡아라\" 같은 말은 어디에도 없다. 그러니 정답 고양이를 열여섯 cell 중 누구의 답과 맞춰 볼지는 따로 정해야 한다. 이 짝짓기 규칙을 label assignment라고 부른다. 짝지어진 cell은 그 box를 맞히도록, 나머지는 \"여긴 아무것도 없다\"고 말하도록 고쳐진다.",
          "YOLOv10이 쓰는 규칙은 두 단계다. 먼저 후보를 거른다. 예측이 나오는 자리, 곧 cell 한가운데의 점(anchor point)이 정답 box 안에 들어 있는 cell만 후보가 된다. 이 사진에서는 A, B, C, D 넷이다. 그다음 후보마다 짝짓기 점수를 매기는데, 그 cell이 지금 고양이라고 얼마나 말하는지(p)와 그 cell의 box가 정답과 얼마나 겹치는지(IoU)를 함께 본다.",
          "학습 도중 한 순간을 멈춰 놓고 보자. 얼굴이 든 B는 지금 0.9로 제일 자신 있게 고양이라고 말하는데, box는 가슴이 든 A가 정답과 가장 잘 맞는다(IoU 0.899). 둘 중 누가 1등이어야 할까. 아래에서 β를 0부터 끌어 올려보자.",
        ],
        fig: "assign:metric",
      },
      {
        p: [
          "짝짓기 점수, 곧 matching metric은 m = s · p^α · IoU^β다. s는 anchor point가 정답 box 안이면 1, 아니면 0이고 α = 0.5다. 오른쪽 평면의 곡선 하나하나는 m이 같은 점들을 이은 등고선이고, 가장 높은 등고선 위의 점이 1등이다. β가 0이면 IoU를 아예 안 보는 셈이라 점수가 높은 B가 1등이다. β를 올리면 IoU의 작은 차이가 크게 벌어지면서 수평이던 등고선들이 왼쪽 위로 휘어 올라가고, 2.39를 넘는 순간 A가 B를 앞지른다. YOLOv8에서 가져온 기본값 β = 6에서는 A가 √0.25 × 0.899⁶ = 0.5 × 0.528 = 0.264, B가 √0.9 × 0.688⁶ = 0.949 × 0.106 = 0.100으로 꽤 벌어진다. 지금 점수가 낮아도 box가 정답에 가장 가까운 cell이 1등이 되는 것이다.",
          "왼쪽 사진의 점이 anchor point다. 귀 끝만 걸친 D는 고양이가 cell의 6%만 덮는데도 점이 정답 box 안이라 후보이고, 꼬리와 발이 든 아래 줄은 고양이가 25%, 31%를 덮어도 점이 box 밖이라 후보가 아니다. 그리고 이 순위는 정답만 보고 미리 정해 둔 게 아니라 모델이 지금 내놓은 p와 box로 그때그때 계산한다. 학습이 진행되면 1등이 바뀔 수도 있다.",
          "남은 질문은 몇 명에게 정답을 주느냐다. 아래에서 one-to-many와 one-to-one을 바꿔보자. 왼쪽은 학습 때 cell마다 받는 고양이 target, 오른쪽은 그렇게 배운 모델이 추론 때 내는 출력이다.",
        ],
        fig: "assign:rule",
      },
      {
        p: [
          "one-to-many는 m이 높은 cell 몇 개에 정답을 준다. 여기서는 셋, A, B, C다. 셋 모두 box가 정답 고양이 box에 맞도록 고쳐지고, 고양이 점수도 target을 받는다. target은 1이 아니라, 후보 중 가장 큰 IoU u*(A의 0.899)에 1등 대비 m의 비율을 곱한 값이다. 그래서 A는 0.899 그대로, B는 0.899 × 0.100 ÷ 0.264 = 0.341, C는 0.189다. 점수가 \"고양이다\"뿐 아니라 \"내 box가 이만큼 맞다\"까지 담도록 배우는 것이다.",
          "오른쪽을 보면 결과가 그대로 나온다. 셋이 고양이라고 배웠으니 추론 때도 셋이 손을 든다. 02절에서 NMS로 지웠던 바로 그 box 셋이다. 그러니까 중복 box는 모델이 잘못 배워서 나온 게 아니라 배운 대로 낸 것이다. 대신 얻는 것도 있다. 고양이 한 마리가 나올 때마다 세 cell의 loss가 backbone을 고친다. YOLOv10 논문은 이걸 풍부한 supervision signal이라고 부른다.",
          "one-to-one으로 바꾸면 A 하나만 0.899를 받고, 고양이를 보고 있던 B, C, D는 전부 0을 받는다. 지금 0.9라고 말하던 B에게 \"너는 고양이가 아니다\"라고 가르치는 셈이다. 추론 때 고양이 위에 뜨는 box는 하나뿐이라 NMS가 할 일이 없다. 대신 신호가 가늘어진다. 논문 표 3에서 COCO로 학습한 YOLOv8-S는 one-to-many가 44.9 AP에 NMS까지 7.07 ms, one-to-one이 43.4 AP에 2.44 ms다. AP(average precision)는 여러 IoU 기준에서 box를 얼마나 잘 찾았는지 평균 낸 검출 점수다.",
        ],
      },
    ],
    fine: [
      "학습 도중의 점수 p(A 0.25, B 0.9, C 0.3, D 0.2)와 추론 때의 점수는 손으로 정했다. m과 target은 YOLOv10 논문의 식으로 계산했다.",
      "one-to-many에서 정답을 줄 cell 수를 셋으로 둔 것도 이 예를 위해서다. YOLOv8과 YOLOv10의 공개 구현은 정답 하나에 m이 높은 cell을 10개까지 준다.",
      "box는 정답과 덜 겹칠수록 커지는 IoU 기반 loss로 고친다. 실제 구현은 여기에 다른 box loss 항도 더한다.",
    ],
    bridge: "one-to-many면 신호가 풍부한 대신 NMS가 필요하고, one-to-one이면 NMS가 없는 대신 신호가 약하다. 둘 중 하나를 꼭 골라야 할까?",
  },

  dual: {
    takeaway: "YOLOv10은 같은 backbone에 head 둘을 달아, 학습 때는 o2m head로 풍부한 신호를 받고 추론 때는 o2o head만 쓴다. 두 head의 matching metric을 같은 비율로 맞춰 1등이 같게 한다.",
    essay: [
      {
        p: [
          "앞 절의 갈림길에서 YOLOv10은 고르지 않았다. 둘 다 학습한다. 칭화대의 Ao Wang, Hui Chen, Lihao Liu, Kai Chen, Zijia Lin, Jungong Han, Guiguang Ding이 NeurIPS 2024에 낸 논문이다.",
          "방법은 생각보다 단순하다. 검출기는 사진에서 특징을 만드는 backbone, 크기가 다른 feature map을 섞는 neck(YOLO에서는 PAN), cell마다 box와 클래스 점수를 내는 head로 되어 있다. 여기에 원래 head와 구조가 똑같은 head를 하나 더 단다. 원래 head는 one-to-many로 정답을 받으니 o2m head, 새 head는 one-to-one으로 받으니 o2o head다. 둘은 같은 backbone과 neck 위에 나란히 붙어 있고, 다른 건 정답을 나눠 주는 규칙뿐이다. 아래에서 세 가지 학습 방식을 차례로 눌러보자.",
        ],
        fig: "dual:scheme",
      },
      {
        p: [
          "one-to-many만 쓰면 backbone으로 고양이 신호가 세 갈래 들어오지만, 추론 때 NMS가 IoU를 재며 B와 C를 지워야 한다. one-to-one만 쓰면 NMS는 사라지는데 신호가 한 갈래로 준다. 둘 다 쓰면 학습 때는 두 head의 loss가 함께 backbone과 neck을 고치고, 추론 때는 o2m head를 떼어 내고 o2o head로만 답한다.",
          "재밌는 건 오른쪽 출력이 세 경우 모두 같다는 점이다. 고양이에 A, 컵에 E. 다른 건 거기까지 가는 길이다. 논문 표 3에서 둘 다 학습하고 o2o head로 쓴 YOLOv8-S는 44.3 AP에 2.44 ms다. latency는 one-to-one만 쓴 것과 똑같은데 AP가 0.9 높아서, one-to-many의 44.9에 거의 붙는다. head는 떼어 냈어도 그 head가 학습하는 동안 backbone에 남긴 것은 그대로 남아 있는 셈이다.",
          "근데 여기엔 함정이 하나 있다. 두 head가 같은 cell을 두고 서로 다른 말을 들으면 어떻게 될까. 아래 평면은 03절의 그 평면이다. 주황 곡선이 o2m head의 m, 파란 점선이 o2o head의 m이다. o2o의 α와 β에 같은 수 r을 곱해 가며 r을 끌어보고, 그다음 일관성을 깨 보자.",
        ],
        fig: "dual:consist",
      },
      {
        p: [
          "r을 아무리 바꿔도 파란 점선이 주황 곡선에 딱 붙어서 떨어지지 않는다. α와 β에 같은 r을 곱하면 o2o의 m은 o2m의 m을 r제곱한 값이 된다. s는 0 아니면 1이라 제곱해도 그대로고, 0과 1 사이의 양수는 같은 수만큼 제곱해도 크기 순서가 안 바뀐다. 등고선에 붙은 값만 바뀌고 모양은 그대로이니 1등도 늘 A다. 논문은 이걸 consistent matching metric이라 부르고, 기본으로 r = 1을 쓴다.",
          "일관성을 깨서 o2o만 α 0.5, β 2로 두면 곡선이 갈라지면서 o2o의 1등이 B로 넘어간다. 03절에서 본 β 2.39 아래의 세계다. 이제 cell A는 o2m head에게서 가장 높은 target을, o2o head에게서는 0을 듣는다. 같은 backbone 위의 두 head가 같은 cell을 두고 거꾸로 배우는 것이다. 논문은 두 head의 분류 target이 얼마나 어긋나는지를 숫자 하나로 정의했는데, 이 예에서 계산하면 같은 metric일 때 0.53, 어긋난 metric일 때 1.65다. 논문 표 4에서도 r을 0.5, 1, 2로 둔 세 쌍은 모두 44.3 AP인데, o2o만 β를 2로 둔 쌍은 42.7 AP로 떨어지고 비율이 어긋난 다른 쌍들도 43.5에서 44.2 AP에 그친다.",
          "물론 잃는 게 아예 없지는 않다. 같은 YOLOv8-S에서 NMS를 쓰던 학습이 44.9, NMS 없는 학습이 44.3으로 아직 조금 낮다. 논문은 이 차이가 YOLOv10-N에서 1.0 AP, YOLOv10-S에서 0.5 AP이고 모델이 커질수록 줄어 가장 큰 YOLOv10-X에서는 사라진다고 쓰면서, 작은 모델의 특징이 one-to-one 짝짓기에 필요한 만큼 서로 구별되지 않는 데서 원인을 찾는다.",
        ],
      },
    ],
    fine: [
      "o2o head가 추론 때 내는 점수(A 0.7, E 0.68, B·C·D는 0.12 이하)는 학습한 대로라면 이런 값이 나와야 한다는 뜻으로 손으로 정했다. B와 C가 실제로 그만큼 내려가는지는 이 예로 보일 수 없다.",
      "AP와 latency는 논문 표 3의 YOLOv8-S 값이다. one-to-many의 7.07 ms는 표 1에서 신경망 2.33 ms와 후처리로 나뉜다.",
      "o2o head는 정답마다 m이 가장 높은 cell 하나를 고른다(top-one selection). 논문은 Hungarian matching과 성능이 같고 학습 시간이 덜 든다고 썼다.",
      "target 차이는 논문 식 2의 값(논문은 A로 적고 1-Wasserstein distance라 부른다)을 이 예의 target으로 계산한 것이다.",
    ],
    bridge: "NMS가 빠지자 NMS 없이 학습한 YOLOv8-S의 latency는 2.44 ms가 됐고, 이제 그 전부가 신경망 계산이다. 남은 시간을 줄이려면 신경망 자체를 봐야 한다. 어디가 무거웠을까?",
  },

  design: {
    takeaway: "YOLOv10은 가벼운 분류 branch, 채널과 크기를 나눠 줄이는 downsampling, rank를 보고 고른 작은 블록으로 FLOPs를 4분의 1 넘게 줄이고, large kernel과 PSA로 정확도를 되찾았다. latency는 FLOPs만큼 줄지 않았다.",
    essay: [
      {
        p: [
          "NMS가 빠지고 나니 남은 시간은 전부 신경망 계산이다. 그럼 신경망을 가볍게 만들면 그만큼 빨라질까. YOLOv10은 YOLO를 stem, downsampling layer, stage마다 쌓인 블록, head로 나누고, 계산이 거의 들지 않는 stem을 뺀 나머지를 하나씩 손봤다. 아래 평면의 가로축은 FLOPs, 세로축은 T4에서 잰 latency이고 점 하나가 한 단계다. 점을 잡고 단계를 따라 끌어보자.",
        ],
        fig: "design:road",
      },
      {
        p: [
          "길이 묘하게 꺾인다. 첫걸음은 수직 낙하다. NMS를 뺐을 뿐이라 FLOPs는 28.6 G 그대로인데 latency는 7.07 ms에서 2.44 ms로 떨어진다. 그다음 세 걸음은 거의 수평이다. 파라미터는 44.6%, FLOPs는 27.3% 줄었는데 latency는 2.44 ms에서 2.31 ms로 5.3% 줄었을 뿐이다. 파란 점선은 latency가 FLOPs에 비례했다면 갔을 자리인데, 실제 점은 그보다 한참 위에 떠 있다. FLOPs는 곱셈과 덧셈의 횟수일 뿐이고, latency에는 feature map을 메모리에서 읽고 쓰는 시간과 layer마다 계산을 시작할 때 드는 고정 시간까지 들어 있기 때문이다.",
          "세 걸음을 하나씩 보자. 첫째는 head다. YOLOv8-S에서 분류 branch는 회귀 branch보다 FLOPs가 2.5배, 파라미터가 2.4배 무겁다. 그럼 무거운 쪽이 더 중요한 걸까. 아래에서 각 branch의 오류를 하나씩 지워보자.",
        ],
        fig: "design:head",
      },
      {
        p: [
          "예측한 클래스 점수를 정답으로 바꿔 끼우면 AP가 44.3에서 59.9로, 예측한 box를 정답 box로 바꿔 끼우면 64.5로 오른다. box 쪽 오류를 지울 때 더 많이 오른다. 무거운 쪽이 덜 중요했던 셈이다. 그래서 분류 branch를 depthwise separable conv, 곧 채널마다 따로 거는 3×3 depthwise conv와 채널을 섞는 1×1 pointwise conv의 짝으로 가볍게 바꿨다. AP는 44.2로 거의 그대로다.",
          "둘째는 downsampling layer다. 보통은 stride 2의 3×3 conv 하나가 가로세로를 절반으로 줄이면서 채널을 C에서 2C로 늘린다. YOLOv10은 이 두 일을 갈라서, 1×1 pointwise conv로 채널만 늘린 뒤 3×3 depthwise conv로 채널마다 따로 크기를 줄인다. 곱셈 수가 4.5HWC²에서 2HWC² + 4.5HWC로 준다. 아래에서 C를 키워보자.",
        ],
        fig: "design:down",
      },
      {
        p: [
          "두 식을 HWC로 나누면 곱셈 비율은 (2C + 4.5) ÷ 4.5C라, C가 64면 132.5 ÷ 288 = 0.46배다. 파라미터는 0.13배다. C가 커질수록 곱셈은 2 ÷ 4.5 = 0.44배에 다가간다. 채널을 늘리는 pointwise conv의 몫이 거의 전부를 차지하기 때문이다.",
          "셋째는 블록이다. 논문은 stage마다 마지막 블록의 마지막 conv 가중치에서, 가장 큰 singular value의 절반을 넘는 singular value가 몇 개인지 셌다. 그 layer가 실제로 쓰는 독립된 방향의 수, 곧 rank를 어림한 것이다. LoRA 챕터에서 본 바로 그 rank다. rank가 작은 stage일수록 가중치에 겹치는 내용이 많다고 보고, 그런 stage부터 블록을 CIB(compact inverted block)로 바꾼다. CIB는 공간을 섞는 일은 값싼 depthwise conv에, 채널을 섞는 일은 pointwise conv에 맡긴 작은 블록이다. 바꿀 때마다 AP를 재서 떨어지면 멈춘다.",
          "아낀 계산 일부로는 정확도를 되찾았다. CIB의 depthwise conv 하나를 7×7로 키우고(large kernel), 학습 때만 3×3 depthwise branch를 하나 더 붙였다가 추론 때 합친다. 재매개변수화 챕터에서 본 structural reparameterization이다. 큰 모델은 이미 넓게 보니 작은 모델에만 썼다. 또 self-attention은 cell 수의 제곱으로 비싸니까, 채널을 절반으로 나눠 한쪽만 multi-head self-attention과 FFN을 지나게 하는 PSA(partial self-attention)를 cell 수가 가장 적은 마지막 stage 뒤에만 뒀다. YOLOv10-S에서 large kernel은 0.03 ms를 들여 0.4 AP를, PSA는 0.15 ms를 들여 1.4 AP를 벌었다. 평면의 마지막 점이 살짝 오른쪽 위로 튀는 게 이 값이다.",
          "그렇게 나온 YOLOv10-S는 46.3 AP에 2.49 ms다. 같은 NMS 없는 검출기인 RT-DETR-R18은 46.5 AP에 4.58 ms로, 논문은 비슷한 AP에서 1.8배 빠르다고 적었다. 모두 COCO 검증 세트, T4, TensorRT FP16, batch 1에서 잰 값이다.",
        ],
      },
    ],
    fine: [
      "평면의 점은 모두 논문 표 2와 표 5의 값이다. 2단계는 NMS 없이 학습한 YOLOv8, 3~5단계는 표 5의 효율 쪽 변경, 6단계가 YOLOv10이다. M에는 large kernel을 쓰지 않았다.",
      "head 그림의 AP는 NMS 없이 학습한 YOLOv8-S에서 오류를 지운 값(표 6)이고, FLOPs와 파라미터는 YOLOv8-S의 head에서 잰 값(3.2절)이다.",
      "downsampling 그림의 H = W = 80은 손으로 정한 크기이고, 식은 논문의 것이다.",
      "latency는 T4 한 종류에서 잰 값이라, CPU나 모바일 기기, 큰 batch에서도 같은 차이가 난다는 보장은 없다.",
    ],
    bridge: "YOLOv10은 정답을 나눠 주는 규칙을 바꿔 NMS를 없앴다. 그래도 답은 여전히 격자의 cell마다 하나씩 나오고, one-to-one 규칙은 물체마다 그 cell들 가운데 하나를 고를 뿐이다. 논문 표 1에서 나란히 선 RT-DETR은 처음부터 cell을 고르지 않는 계열이다. cell이라는 틀을 아예 버리고, 정해진 개수의 빈 슬롯에 물체를 하나씩 채우게 하면 어떻게 될까. 2020년의 DETR이 바로 그렇게 했다.",
  },
};

/** The chapter's opening and subtitle, in the same voice. */
export const yoloIntro = {
  sub: "사진 한 장을 한 번 계산해 물체 여럿의 box와 클래스를 내는 YOLO, 한 물체 위에 겹쳐 뜬 box를 지우던 NMS, 그리고 학습 때 정답을 나눠 주는 규칙 하나를 바꿔 그 NMS를 없앤 YOLOv10까지. 샴고양이와 컵이 있는 사진 한 장 위에서 threshold를 밀고 box를 끌어 보며 따라간다.",
  title: "이야기의 시작: 답이 몇 개인지 모르는 문제",
  paragraphs: [
    "지금까지 본 모델은 사진 한 장을 받으면 답을 하나 냈다. 고양이다, 아니다. 근데 자율주행 차나 공장 라인의 카메라가 원하는 건 그게 아니다. 사진에 물체가 몇 개 있는지부터 모르고, 물체마다 어디 있는지와 무엇인지를 따로 말해 줘야 한다. 어디 있는지는 물체를 두르는 사각형, bounding box(줄여서 box)로 적는다. 게다가 이걸 사진 한 장에 몇 ms 안에 끝내야 한다. 실시간 object detection이라 부르는 문제다.",
    "2016년 Redmon 등이 내놓은 YOLO(You Only Look Once)의 아이디어는 이름 그대로다. 사진을 격자로 자르고, 격자의 칸(grid cell, 줄여서 cell)마다 box와 클래스 점수를 적게 한 다음, 이 전부를 신경망 한 번의 계산으로 낸다. 복잡하게 생각할 필요 없이 사진 위에 답안지를 한 장 깔아 두고 칸마다 같은 양식을 채우게 한다고 보면 된다. 문제는 한 고양이 위의 이웃한 칸들이 너도나도 \"여기 고양이\"라고 적어 낸다는 것이다.",
    "그래서 겹쳐 뜬 box를 지우는 후처리, NMS(non-maximum suppression)가 붙었다. YOLO는 그 뒤로 판을 여러 번 갈아엎는 동안에도 이 꼬리표를 떼지 못했다. 근데 NMS는 신경망 바깥에서 돈다. 모델이 얼마나 무거운지 셀 때 흔히 쓰는 FLOPs, 곧 곱셈과 덧셈의 횟수에는 전혀 안 잡히는데, 사진 한 장에 실제로 걸리는 시간 latency에는 고스란히 잡힌다. YOLOv10 논문이 T4 GPU에서 잰 YOLOv8-S는 신경망 계산이 2.33 ms인데 후처리까지 넣으면 7.07 ms다. 시간의 3분의 2가 신경망 밖에서 새고 있었던 셈이다.",
    "2024년 칭화대 Guiguang Ding 연구실의 Ao Wang 등은 YOLOv10에서 이 단계를 아예 없앴다. 재밌는 건 추론 때의 구조를 손본 게 아니라는 점이다. 학습 때 정답을 어느 칸에 나눠 줄지 정하는 규칙, label assignment 하나를 바꿨다. NMS가 빠지니 남은 시간은 전부 신경망 계산이 됐고, 논문의 나머지 절반은 그 계산을 head, downsampling layer, 블록에서 하나씩 덜어 낸다.",
    "이번 장은 사진 한 장을 처음부터 끝까지 들고 간다. 가로세로 160픽셀에 샴고양이 한 마리와 컵 하나가 있고, 그 위에 4×4 격자가 깔려 있다. cell 하나가 뭘 적는지, 한 고양이 위에 box가 넷 뜨면 뭘 지우는지, 학습 때 어느 cell에게 \"이게 고양이다\"라고 말해 주는지를 같이 따라가 보자. 다 읽고 나면 NMS가 왜 필요했는지, 그리고 YOLOv10이 학습 규칙 하나로 그걸 어떻게 없앴는지가 같은 사진 위에서 한 줄로 이어질 것이다.",
  ],
};

/** Every label drawn on the essay canvases. */
export const yoloFig = {
  pick: {
    size: "사진 160 × 160 · 격자 4 × 4", loading: "그림을 불러오는 중", hint: "cell을 눌러보자", cell: "cell", row: "행", col: "열",
    writes: "· 적어 낸 숫자 7개", box: "box: 왼쪽 위 (x1, y1), 오른쪽 아래 (x2, y2)", wide: "가로", tall: "세로", cellSide: "cell 한 변 40",
    obj: "objectness: 여기에 물체가 있는가", cls: "클래스 확률: 있다면 무엇인가 (합 1)", score: "점수 = objectness × 클래스 확률", cat: "고양이", cup: "컵",
  },
  thr: {
    loading: "그림을 불러오는 중", hint: "threshold를 끌어 내려보자", thr: "score threshold", left: "남은 box", onCat: "고양이 위", onCup: "컵 위", onWall: "벽과 바닥 위", unit: "개",
    cats: "정답 고양이", mari: "마리", picLabel: "사진", pics: ["한 마리", "겹쳐 앉은 두 마리"],
    ok: "물체마다 box 하나", dup: "한 고양이에 box가 여럿", none: "고양이를 아직 못 찾았다", empty: "아직 아무 box도 없다", wall: "빈 cell에서도 box가 뜬다",
    missF: "둘째 고양이 F를 놓쳤다", bToo: "F를 살리니 B도 살아난다",
  },
  iou: { hint: "끌어서 A 위로 옮겨보자", area: "넓이", inter: "겹친 넓이 (intersection)", union: "합친 넓이 (union)", pick: "A와 비교할 box", second: "둘째 고양이", reset: "제자리로" },
  run: {
    loading: "그림을 불러오는 중", queue: "점수 순서", cat: "고양이", cup: "컵", kept: "남김", removed: "지움", low: "0.3 아래", wait: "대기",
    say: {
      sort: "점수 순으로 줄 세우고, 0.3 아래인 D는 뺀다",
      keep: "맨 앞의 {id}를 남기고 같은 클래스 box와 IoU를 잰다",
      keepAlone: "맨 앞의 {id}를 남긴다. 같은 클래스 box가 없다",
      gone: "IoU({a}, {b}) = {v} > {t}, {b}를 지운다",
      spare: "IoU({a}, {b}) = {v} ≤ {t}, {b}는 둔다",
      done: "끝. 물체마다 box 하나, IoU는 {n}번 쟀다",
    },
    count: "IoU를 잰 횟수", times: "번", next: "다음 단계", reset: "처음부터",
  },
  tau: {
    loading: "그림을 불러오는 중", hint: "τ를 끌어보자", tau: "IoU threshold τ", kept: "남김", removed: "지움", picLabel: "사진", pics: ["한 마리", "겹쳐 앉은 두 마리"],
    ok: "물체마다 box 하나", dup: "첫 고양이에 box {n}개", lostF: "둘째 고양이 F까지 지웠다", lostFB: "B는 남기고 둘째 고양이 F를 지웠다",
    count: "IoU 계산", times: "번", band: "띠의 초록: 물체마다 box 하나",
  },
  metric: {
    loading: "그림을 불러오는 중", picHead: "점: anchor point · 초록 점선: 정답 box", xName: "IoU: box가 정답과 겹친 정도", yName: "p: 지금의 고양이 점수",
    rank: "등", hint: "β를 끌어 올려보자", cross: "A가 B를 앞지름", def: "기본값",
  },
  rule: {
    loading: "그림을 불러오는 중", train: "학습 때: cell마다 받는 고양이 target", infer: "추론 때: 그렇게 배운 모델의 출력", rules: ["one-to-many", "one-to-one"],
    target: "고양이 target t", signal: "고양이라고 배우는 cell", unit: "개", learned: "배운 대로 낸다",
    out: "점수 0.3을 넘는 고양이 box {n}개", needNms: "NMS가 지워야 한다", noNms: "NMS가 할 일이 없다", ruleLabel: "정답 주기",
  },
  scheme: {
    loading: "그림을 불러오는 중", train: "학습 때", infer: "추론 때", input: "사진", backbone: "backbone", neck: "+ neck (PAN)",
    o2m: "o2m head", o2mRule: "one-to-many", o2o: "o2o head", o2oRule: "one-to-one", none: "없음",
    sig: "backbone으로 돌아오는 고양이 신호: cell {n}개", sig2: "backbone으로 돌아오는 고양이 신호: cell {a} + {b}개",
    only: "이것만 쓴다", nms: "NMS", noNms: "필요 없음", nmsWork: "B, C를 지움", dropped: "o2m head는 떼어 냄",
    lat: "latency (T4)", net: "신경망 2.33", post: "후처리 4.74", ap: "COCO AP", vsO2m: "one-to-many 대비", src: "YOLOv8-S · 논문 표 3",
    modeLabel: "학습 방식", modes: ["one-to-many + NMS", "one-to-one만", "둘 다 (YOLOv10)"],
  },
  consist: {
    xName: "IoU: box가 정답과 겹친 정도", yName: "p: 지금의 고양이 점수", o2m: "o2m", o2o: "o2o", first: "1등",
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
