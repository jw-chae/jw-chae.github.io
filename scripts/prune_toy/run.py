"""Every training run the pruning chapter quotes, on the 국밥 toy (see toy.py). Writes out_<fold>_<seed>.json.

Usage: python -I run.py A 0
"""
import json
import sys

import numpy as np

sys.argv = sys.argv[:1] + sys.argv[1:2]
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
import toy  # noqa: E402  (reads the fold from argv[1])
from toy import CLASSES, K, N, RGB, Y, adam, forward, init  # noqa: E402

SEED = int(sys.argv_seed) if hasattr(sys, "argv_seed") else 0


def main(fold, seed):
    out = {"fold": fold, "seed": seed, "classes": CLASSES}
    R4 = lambda n: {k: np.round(v, 4) for k, v in n.items()}          # noqa: E731
    INIT = R4(init(seed))
    DENSE = R4(adam(init(seed), 4000, 0.03))
    rare = 4
    rare_cells = np.where(Y == rare)[0]
    red = RGB[:, 0] - RGB[:, 2]
    track = int(rare_cells[np.argmax(red[rare_cells])])

    def acc(n):
        return float((forward(n)[3].argmax(1) == Y).mean())

    def rare_right(n):
        return int((forward(n)[3].argmax(1)[rare_cells] == rare).sum())

    def rare_prob(n):
        return float(np.round(forward(n)[3][track, rare], 4))

    def per_class(n):
        p = forward(n)[3].argmax(1)
        return [int(((p == Y) & (Y == k)).sum()) for k in range(K)]

    def loss(n):
        q = forward(n)[3]
        return float(np.round(-np.log(q[np.arange(N), Y]).mean(), 4))

    lst = lambda n: {k: v.tolist() for k, v in n.items()}              # noqa: E731
    out["RGB"] = RGB.tolist()
    out["LABEL"] = Y.tolist()
    out["track"] = track
    out["INIT"] = lst(INIT)
    out["DENSE"] = lst(DENSE)
    out["DENSE_CHECK"] = {"acc": acc(DENSE), "eye": rare_right(DENSE), "eyeProb": rare_prob(DENSE), "loss": loss(DENSE)}

    def mag_mask(W, s):
        flat = np.abs(W).ravel()
        k = int(round(s * flat.size))
        m = np.ones(flat.size)
        m[np.argsort(flat, kind="stable")[:k]] = 0
        return m.reshape(W.shape)

    def masked(n, m1, m2):
        c = {k: v.copy() for k, v in n.items()}
        c["W1"] *= m1
        c["W2"] *= m2
        return c

    # 03 · one-shot and retrained magnitude pruning
    rows = []
    for s in [0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.85, 0.9]:
        m1, m2 = mag_mask(DENSE["W1"], s), mag_mask(DENSE["W2"], s)
        once = masked(DENSE, m1, m2)
        re = adam(once, 1500, 0.01, {"W1": m1, "W2": m2})
        rows.append({"s": s, "kept": int(m1.sum() + m2.sum()), "keptW1": int(m1.sum()), "keptW2": int(m2.sum()),
                     "oneshot": acc(once), "retrain": acc(re), "eye": rare_right(re), "eyeProb": rare_prob(re), "byClass": per_class(re), "byClassOnce": per_class(once)})
    out["RETRAIN"] = rows

    def prune_alive(W, m, frac=0.2):
        alive = np.where(m.ravel() > 0)[0]
        k = int(round(frac * alive.size))
        order = alive[np.argsort(np.abs(W.ravel()[alive]), kind="stable")]
        mm = m.ravel().copy()
        mm[order[:k]] = 0
        return mm.reshape(m.shape)

    # 03 · iterative
    cur, m1, m2, it = DENSE, np.ones_like(DENSE["W1"]), np.ones_like(DENSE["W2"]), []
    for r in range(1, 11):
        m1, m2 = prune_alive(cur["W1"], m1), prune_alive(cur["W2"], m2)
        cur = adam(masked(cur, m1, m2), 1500, 0.01, {"W1": m1, "W2": m2})
        it.append({"round": r, "kept": int(m1.sum() + m2.sum()), "acc": acc(cur), "eye": rare_right(cur), "byClass": per_class(cur)})
    out["ITERATIVE"] = it

    # 04 · lottery tickets
    rng = np.random.default_rng(7)
    prev, m1, m2, tk = DENSE, np.ones_like(DENSE["W1"]), np.ones_like(DENSE["W2"]), []
    for r in range(1, 11):
        m1, m2 = prune_alive(prev["W1"], m1), prune_alive(prev["W2"], m2)
        ticket = adam(masked(INIT, m1, m2), 4000, 0.03, {"W1": m1, "W2": m2})
        reinit = [acc(adam(masked(init(s), m1, m2), 4000, 0.03, {"W1": m1, "W2": m2})) for s in range(100, 105)]
        rand = []
        for _ in range(3):
            r1 = np.zeros(m1.size); r1[rng.choice(m1.size, int(m1.sum()), replace=False)] = 1
            r2 = np.zeros(m2.size); r2[rng.choice(m2.size, int(m2.sum()), replace=False)] = 1
            r1, r2 = r1.reshape(m1.shape), r2.reshape(m2.shape)
            rand.append(acc(adam(masked(INIT, r1, r2), 4000, 0.03, {"W1": r1, "W2": r2})))
        tk.append({"round": r, "kept": int(m1.sum() + m2.sum()), "ticket": acc(ticket), "ticketEye": rare_right(ticket),
                   "reinit": reinit, "randMask": rand})
        prev = ticket
    out["TICKET"] = tk

    # 06 · whole units by L1
    def drop(n, units):
        keep = [i for i in range(n["W1"].shape[0]) if i not in units]
        return {"W1": n["W1"][keep], "b1": n["b1"][keep], "W2": n["W2"][:, keep], "b2": n["b2"].copy()}

    l1 = np.abs(DENSE["W1"]).sum(1)
    l1_order = list(np.argsort(l1, kind="stable"))
    st = []
    for k in range(7):
        d = drop(DENSE, l1_order[:k])
        re = adam(d, 1500, 0.01)
        st.append({"k": k, "dropped": [int(u) for u in l1_order[:k]], "oneshot": acc(d), "retrain": acc(re),
                   "eye": rare_right(re), "eyeProb": rare_prob(re)})
    out["STRUCTURED"] = st
    units4 = drop(DENSE, l1_order[:4])

    # 07 · C-SGD
    F = DENSE["W1"]
    best = None
    for s in range(20):
        r = np.random.default_rng(s)
        C = F[r.choice(8, 4, replace=False)].copy()
        for _ in range(100):
            lab = np.argmin(((F[:, None] - C[None]) ** 2).sum(2), 1)
            for c in range(4):
                if (lab == c).any():
                    C[c] = F[lab == c].mean(0)
        inertia = ((F - C[lab]) ** 2).sum()
        if len(set(lab)) == 4 and (best is None or inertia < best[0] - 1e-9):
            best = (inertia, lab.copy())
    lab = best[1]
    clusters = sorted([sorted(int(i) for i in np.where(lab == c)[0]) for c in range(4)], key=lambda c: c[0])
    out_cs = {"clusters": clusters, "snaps": []}
    n = {k: v.copy() for k, v in DENSE.items()}
    eps, eta, lr = 0.1, 1e-4, 0.05
    snap_at = [0, 50, 100, 200, 400, 800, 1600, 3000]

    def spread(W1):
        return float(max(np.abs(W1[c] - W1[c].mean(0)).max() for c in clusters))

    for step in range(0, 3001):
        if step in snap_at:
            out_cs["snaps"].append({"step": step, "W1": np.round(n["W1"], 4).tolist(), "b1": np.round(n["b1"], 4).tolist(),
                                    "acc": acc(n), "eyeProb": rare_prob(n), "spread": round(spread(n["W1"]), 4)})
        if step == 3000:
            break
        _, g = toy.loss_grad(n)
        Fm = np.concatenate([n["W1"], n["b1"][:, None]], 1)
        Gm = np.concatenate([g["W1"], g["b1"][:, None]], 1)
        upd = np.zeros_like(Fm)
        for c in clusters:
            gavg = Gm[c].mean(0)
            mean = Fm[c].mean(0)
            for j in c:
                upd[j] = -gavg - eta * Fm[j] + eps * (mean - Fm[j])
        Fm = Fm + lr * upd
        n["W1"], n["b1"] = Fm[:, :3], Fm[:, 3]
        n["W2"] = n["W2"] - lr * (g["W2"] + eta * n["W2"])
        n["b2"] = n["b2"] - lr * g["b2"]
    merged = {"W1": np.array([n["W1"][c[0]] for c in clusters]), "b1": np.array([n["b1"][c[0]] for c in clusters]),
              "W2": np.stack([n["W2"][:, c].sum(1) for c in clusters], 1), "b2": n["b2"].copy()}
    zb, zm = forward(n)[2], forward(merged)[2]
    out_cs.update({"before": acc(n), "after": acc(merged), "eyeBefore": rare_prob(n), "eyeAfter": rare_prob(merged),
                   "maxOutDiff": float(np.abs((zb - zb.mean(1, keepdims=True)) - (zm - zm.mean(1, keepdims=True))).max()),
                   "merged": lst(R4(merged))})
    out["CSGD"] = out_cs

    # 07 · ResRep
    n = {k: v.copy() for k, v in DENSE.items()}
    Q = np.eye(8)
    vel = {k: np.zeros_like(v) for k, v in n.items()}
    vq = np.zeros_like(Q)
    lam, lr = 0.01, 0.002
    forget = []
    snaps, snap_at = [], [0, 200, 400, 600, 800, 1200, 1600, 2400, 4000]

    def fwd_q(n, Q):
        u = RGB @ n["W1"].T + n["b1"]
        a = u @ Q.T
        h = np.maximum(0, a)
        z = h @ n["W2"].T + n["b2"]
        z = z - z.max(1, keepdims=True)
        q = np.exp(z); q /= q.sum(1, keepdims=True)
        return u, a, h, q

    def with_q(n, Q):
        return {"W1": Q @ n["W1"], "b1": Q @ n["b1"], "W2": n["W2"].copy(), "b2": n["b2"].copy()}

    for step in range(0, 4001):
        if step >= 200 and step % 200 == 0 and len(forget) < 4:
            norms = np.linalg.norm(Q, axis=1)
            cand = [j for j in np.argsort(norms, kind="stable") if j not in forget]
            forget.append(int(cand[0]))
        if step in snap_at:
            mask = [0 if j in forget else 1 for j in range(8)]
            snaps.append({"step": step, "norms": np.round(np.linalg.norm(Q, axis=1), 4).tolist(), "mask": mask,
                          "acc": acc(with_q(n, Q)), "eyeProb": rare_prob(with_q(n, Q))})
        if step == 4000:
            break
        u, a, h, q = fwd_q(n, Q)
        dz = (q - np.eye(K)[Y]) / N
        gW2, gb2 = dz.T @ h, dz.sum(0)
        da = (dz @ n["W2"]) * (a > 0)
        gQ = da.T @ u
        du = da @ Q
        gW1, gb1 = du.T @ RGB, du.sum(0)
        for j in forget:
            gQ[j] = 0
        nr = np.linalg.norm(Q, axis=1, keepdims=True)
        gQ = gQ + lam * Q / np.maximum(nr, 1e-8)
        for k, gk in (("W1", gW1), ("b1", gb1), ("W2", gW2), ("b2", gb2)):
            vel[k] = 0.9 * vel[k] + gk
            n[k] = n[k] - lr * vel[k]
        vq = 0.99 * vq + gQ
        Q = Q - lr * vq
    kept = [j for j in range(8) if j not in forget]
    full = with_q(n, Q)
    mergedR = {"W1": (Q[kept] @ n["W1"]), "b1": (Q[kept] @ n["b1"]), "W2": n["W2"][:, kept], "b2": n["b2"].copy()}
    out["RESREP"] = {"snaps": snaps, "kept": kept, "forget": forget, "trainAcc": acc(full), "mergedAcc": acc(mergedR),
                     "eye": rare_right(mergedR), "eyeProb": rare_prob(mergedR), "merged": lst(R4(mergedR))}

    # 05 · W2 at 2:4 or 50%, retrained
    def mask24(W):
        m = np.ones_like(W)
        for r in range(W.shape[0]):
            for g0 in range(0, W.shape[1], 4):
                idx = np.argsort(np.abs(W[r, g0:g0 + 4]), kind="stable")[:2]
                m[r, g0 + idx] = 0
        return m

    one1 = np.ones_like(DENSE["W1"])
    m24, mu = mask24(DENSE["W2"]), mag_mask(DENSE["W2"], 0.5)
    n24 = adam(masked(DENSE, one1, m24), 1500, 0.01, {"W2": m24})
    nu = adam(masked(DENSE, one1, mu), 1500, 0.01, {"W2": mu})
    out["W2SPARSE"] = {"r24": acc(n24), "r24eye": rare_right(n24), "r24eyeProb": rare_prob(n24), "unstr": acc(nu), "unstrEye": rare_right(nu)}

    # 09 · distillation
    teacher = forward(DENSE)[2]
    lab_only = adam(init(seed, 4), 4000, 0.03)
    kd = adam(init(seed, 4), 4000, 0.03, teacher=teacher)
    pkd = adam(units4, 1500, 0.01, teacher=teacher)
    out["DISTILL"] = {"T": 2.0, "alpha": 0.5, "labels": acc(lab_only), "labelsEye": rare_right(lab_only), "labelsEyeProb": rare_prob(lab_only),
                      "kd": acc(kd), "kdEye": rare_right(kd), "kdEyeProb": rare_prob(kd),
                      "pruneKd": acc(pkd), "pruneKdEye": rare_right(pkd), "pruneKdEyeProb": rare_prob(pkd)}
    return out


if __name__ == "__main__":
    fold, seed = sys.argv[1], 0
    import os
    seed = int(os.environ.get("TOY_SEED", "0"))
    res = main(fold, seed)
    path = f"out_{fold}_{seed}.json"
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(res, fh, ensure_ascii=False)
    print("wrote", path)
    print("dense", res["DENSE_CHECK"], "track", res["track"])
    for r in res["RETRAIN"]:
        print("retrain", r)
    for r in res["ITERATIVE"]:
        print("iter", r)
    for r in res["TICKET"]:
        print("ticket", r["kept"], r["ticket"], r["ticketEye"], np.mean(r["reinit"]).round(3), np.mean(r["randMask"]).round(3))
    for r in res["STRUCTURED"]:
        print("struct", r)
    print("csgd", res["CSGD"]["clusters"], [(s["step"], s["acc"], s["spread"]) for s in res["CSGD"]["snaps"]], res["CSGD"]["before"], res["CSGD"]["after"], res["CSGD"]["maxOutDiff"])
    print("resrep", res["RESREP"]["kept"], res["RESREP"]["forget"], [(s["step"], s["acc"]) for s in res["RESREP"]["snaps"]], res["RESREP"]["trainAcc"], res["RESREP"]["mergedAcc"])
    print("w2sparse", res["W2SPARSE"])
    print("distill", res["DISTILL"])
