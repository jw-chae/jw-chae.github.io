"""The pruning chapter's toy on the 국밥 photo: 16 x 16 cells, mean colour in, part out, 3 -> 8 -> 5.

Data: components/study/meal-grids.json rgb32 (2 x 2 blocks averaged = the mean colour of a 16-pixel cell) and
components/study/meal-parts.json parts16 (the dominant part of each cell), folded into five classes.
Training mirrors the old cat toy: He init (seed 0, first-layer bias 0.5), Adam full batch, mean cross-entropy, L2 1e-4 on weights.
"""
import json
import sys
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[2]
grids = json.loads((REPO / "components/study/meal-grids.json").read_text(encoding="utf-8"))
parts = json.loads((REPO / "components/study/meal-parts.json").read_text(encoding="utf-8"))

R32 = np.array(grids["rgb32"], dtype=np.float64)                  # 32 x 32 x 3
RGB = R32.reshape(16, 2, 16, 2, 3).mean(axis=(1, 3)).reshape(256, 3)
RGB = np.round(RGB, 3)
P16 = np.array(parts["parts16"]).reshape(256)
NAMES = parts["parts"]                                             # 식탁 뚝배기 국물 파 깍두기 접시 밥 밥공기 숟가락
CLASSES = ["식탁", "국물", "뚝배기", "밥", "깍두기"]
FOLD = {"식탁": 0, "접시": 0, "숟가락": 0, "국물": 1, "파": 1, "뚝배기": 2, "밥": 3, "밥공기": 3, "깍두기": 4}
if len(sys.argv) > 1 and sys.argv[1] == "B":
    FOLD["밥공기"] = 0
Y = np.array([FOLD[NAMES[p]] for p in P16])
N = 256
K = 5
H = 8


def init(seed, hid=H):
    r = np.random.default_rng(seed)
    return {
        "W1": r.normal(0, np.sqrt(2 / 3), (hid, 3)), "b1": np.full(hid, 0.5),
        "W2": r.normal(0, np.sqrt(2 / hid), (K, hid)), "b2": np.zeros(K),
    }


def forward(n, X=RGB):
    a = X @ n["W1"].T + n["b1"]
    h = np.maximum(0, a)
    z = h @ n["W2"].T + n["b2"]
    z = z - z.max(1, keepdims=True)
    q = np.exp(z)
    q /= q.sum(1, keepdims=True)
    return a, h, z, q


def loss_grad(n, teacher=None, T=2.0, alpha=0.5):
    a, h, z, q = forward(n)
    onehot = np.eye(K)[Y]
    dz = (q - onehot) / N
    loss = -np.log(q[np.arange(N), Y] + 1e-12).mean()
    if teacher is not None:
        zt = teacher / T
        pt = np.exp(zt - zt.max(1, keepdims=True)); pt /= pt.sum(1, keepdims=True)
        zs = z / T
        ps = np.exp(zs - zs.max(1, keepdims=True)); ps /= ps.sum(1, keepdims=True)
        dz = alpha * dz + (1 - alpha) * T * T * (ps - pt) / T / N
    g = {}
    g["W2"] = dz.T @ h
    g["b2"] = dz.sum(0)
    dh = dz @ n["W2"]
    da = dh * (a > 0)
    g["W1"] = da.T @ RGB
    g["b1"] = da.sum(0)
    return loss, g


def adam(n, steps, lr, masks=None, wd=1e-4, teacher=None):
    n = {k: v.copy() for k, v in n.items()}
    m = {k: np.zeros_like(v) for k, v in n.items()}
    v = {k: np.zeros_like(v) for k, v in n.items()}
    for t in range(1, steps + 1):
        _, g = loss_grad(n, teacher)
        for k in n:
            gk = g[k] + (wd * n[k] if k in ("W1", "W2") else 0)
            if masks is not None and k in masks:
                gk = gk * masks[k]
            m[k] = 0.9 * m[k] + 0.1 * gk
            v[k] = 0.999 * v[k] + 0.001 * gk * gk
            n[k] -= lr * (m[k] / (1 - 0.9 ** t)) / (np.sqrt(v[k] / (1 - 0.999 ** t)) + 1e-8)
            if masks is not None and k in masks:
                n[k] *= masks[k]
    return n


def predict(n):
    return forward(n)[3].argmax(1)


def acc(n):
    return float((predict(n) == Y).mean())


if __name__ == "__main__":
    print("classes", CLASSES, np.bincount(Y, minlength=K))
    for k in range(K):
        print(CLASSES[k], RGB[Y == k].mean(0).round(2))
    net = adam(init(0), 4000, 0.03)
    p = predict(net)
    print("acc", acc(net), "correct", int((p == Y).sum()))
    conf = np.zeros((K, K), int)
    for t, q in zip(Y, p):
        conf[t, q] += 1
    print(conf)
    for s in (1, 2, 3):
        n2 = adam(init(s), 4000, 0.03)
        print("seed", s, acc(n2), (predict(n2) == Y)[Y == 4].sum(), (predict(n2) == Y)[Y == 3].sum())
