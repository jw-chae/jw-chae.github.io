/** Arithmetic behind the pruning chapter. Import-free so node can run it; every number the prose, captions and folds quote is
 *  computed here or pasted here from a measurement.
 *
 *  The toy: the 국밥 table photo (public/study/gukbap-table.webp, 256 px) cut into 16 x 16 = 256 cells of 16 px. Input per cell: its
 *  mean colour R, G, B (0..1), the average of the four rgb32 cells of meal-grids.json that make it up. Label: the dominant part of
 *  the cell, meal-parts.json parts16, folded into five classes: 식탁 (with 접시 and 숟가락), 국물 (with 파), 뚝배기, 밥 (with 밥공기), 깍두기.
 *  Network: 3 colours -> 8 hidden ReLU units -> 5 parts, W1 8 x 3, W2 5 x 8. Trained for real with numpy (Adam, full batch, seed 0)
 *  by scripts/prune_toy/toy.py and run.py (python -I run.py A 0); the trained weights are rounded to 4 decimals
 *  and pasted below. Everything that needs only forward passes is recomputed by the functions at the bottom; what needs training
 *  (retraining, tickets, C-SGD, ResRep, students) is pasted from that script's output. All of it is measured on this toy. */

/* ------------------------------------------------------------------ */
/* measured data                                                       */
/* ------------------------------------------------------------------ */

/** Class order used everywhere. */
export const CLASSES = ["식탁", "국물", "뚝배기", "밥", "깍두기"];
/** Mean colour of every cell, row by row (cell r * 16 + c), and its class. */
export const CELL_RGB: number[][] = [[0.918,0.897,0.874],[0.923,0.901,0.879],[0.926,0.903,0.882],[0.927,0.906,0.885],[0.927,0.906,0.884],[0.926,0.908,0.888],[0.926,0.909,0.888],[0.926,0.909,0.89],[0.927,0.909,0.887],[0.928,0.909,0.889],[0.928,0.908,0.887],[0.93,0.908,0.888],[0.926,0.904,0.886],[0.923,0.902,0.881],[0.92,0.899,0.878],[0.916,0.892,0.873],[0.923,0.903,0.882],[0.927,0.908,0.885],[0.93,0.909,0.89],[0.93,0.911,0.892],[0.927,0.909,0.891],[0.927,0.909,0.892],[0.929,0.913,0.894],[0.93,0.914,0.895],[0.931,0.911,0.892],[0.938,0.918,0.899],[0.92,0.891,0.866],[0.909,0.877,0.847],[0.932,0.913,0.89],[0.927,0.906,0.886],[0.924,0.903,0.885],[0.919,0.896,0.876],[0.924,0.904,0.884],[0.927,0.907,0.888],[0.929,0.909,0.892],[0.928,0.91,0.891],[0.928,0.911,0.891],[0.929,0.909,0.889],[0.929,0.91,0.89],[0.932,0.912,0.894],[0.937,0.918,0.896],[0.866,0.803,0.759],[0.848,0.589,0.401],[0.848,0.602,0.422],[0.848,0.787,0.735],[0.929,0.909,0.886],[0.925,0.904,0.882],[0.919,0.896,0.877],[0.927,0.908,0.888],[0.926,0.91,0.89],[0.928,0.912,0.892],[0.917,0.898,0.879],[0.801,0.785,0.773],[0.79,0.776,0.762],[0.912,0.892,0.871],[0.929,0.91,0.888],[0.904,0.877,0.854],[0.826,0.55,0.416],[0.885,0.446,0.13],[0.864,0.384,0.115],[0.867,0.574,0.381],[0.896,0.871,0.846],[0.922,0.901,0.877],[0.918,0.897,0.874],[0.924,0.904,0.888],[0.926,0.91,0.891],[0.702,0.683,0.662],[0.374,0.339,0.298],[0.374,0.354,0.273],[0.407,0.375,0.284],[0.338,0.322,0.283],[0.709,0.696,0.678],[0.873,0.847,0.824],[0.789,0.424,0.246],[0.714,0.289,0.106],[0.786,0.326,0.098],[0.812,0.47,0.286],[0.879,0.855,0.833],[0.626,0.599,0.561],[0.775,0.756,0.727],[0.921,0.903,0.886],[0.719,0.705,0.69],[0.38,0.363,0.31],[0.567,0.532,0.416],[0.743,0.667,0.567],[0.756,0.703,0.614],[0.632,0.596,0.48],[0.368,0.364,0.286],[0.701,0.679,0.654],[0.811,0.627,0.509],[0.705,0.298,0.1],[0.822,0.386,0.102],[0.798,0.617,0.522],[0.811,0.78,0.744],[0.478,0.44,0.387],[0.695,0.671,0.637],[0.773,0.759,0.748],[0.312,0.299,0.278],[0.678,0.648,0.554],[0.638,0.632,0.488],[0.748,0.697,0.591],[0.708,0.683,0.475],[0.724,0.682,0.538],[0.682,0.662,0.513],[0.329,0.311,0.285],[0.7,0.673,0.635],[0.82,0.713,0.649],[0.817,0.726,0.655],[0.838,0.805,0.765],[0.869,0.84,0.806],[0.822,0.805,0.786],[0.887,0.866,0.844],[0.592,0.582,0.573],[0.392,0.382,0.311],[0.792,0.708,0.614],[0.836,0.758,0.69],[0.71,0.66,0.527],[0.574,0.586,0.352],[0.604,0.596,0.393],[0.715,0.674,0.56],[0.36,0.338,0.302],[0.657,0.639,0.618],[0.768,0.731,0.675],[0.801,0.765,0.705],[0.881,0.858,0.821],[0.909,0.888,0.86],[0.855,0.829,0.799],[0.91,0.888,0.866],[0.577,0.566,0.553],[0.405,0.389,0.353],[0.77,0.701,0.611],[0.629,0.59,0.444],[0.704,0.617,0.55],[0.632,0.579,0.462],[0.634,0.578,0.439],[0.697,0.668,0.532],[0.309,0.3,0.249],[0.679,0.661,0.644],[0.827,0.802,0.773],[0.777,0.746,0.698],[0.885,0.863,0.835],[0.92,0.899,0.875],[0.84,0.813,0.78],[0.911,0.888,0.867],[0.781,0.76,0.737],[0.375,0.358,0.335],[0.698,0.629,0.567],[0.716,0.633,0.558],[0.82,0.747,0.676],[0.736,0.671,0.557],[0.761,0.66,0.552],[0.635,0.592,0.497],[0.297,0.282,0.255],[0.685,0.658,0.614],[0.821,0.793,0.738],[0.884,0.864,0.821],[0.752,0.716,0.652],[0.838,0.813,0.781],[0.832,0.806,0.776],[0.911,0.89,0.869],[0.872,0.847,0.821],[0.67,0.642,0.609],[0.412,0.387,0.363],[0.708,0.633,0.569],[0.741,0.669,0.596],[0.69,0.649,0.514],[0.719,0.651,0.574],[0.387,0.362,0.326],[0.569,0.538,0.485],[0.694,0.658,0.596],[0.902,0.876,0.821],[0.912,0.885,0.829],[0.874,0.848,0.797],[0.725,0.693,0.645],[0.803,0.774,0.746],[0.908,0.89,0.871],[0.892,0.87,0.846],[0.847,0.819,0.785],[0.619,0.591,0.557],[0.363,0.345,0.324],[0.401,0.385,0.365],[0.391,0.376,0.352],[0.367,0.343,0.312],[0.56,0.527,0.473],[0.636,0.6,0.54],[0.701,0.665,0.601],[0.873,0.837,0.771],[0.879,0.845,0.781],[0.848,0.813,0.746],[0.716,0.683,0.638],[0.772,0.74,0.711],[0.904,0.887,0.869],[0.903,0.881,0.862],[0.882,0.859,0.83],[0.839,0.809,0.774],[0.773,0.738,0.691],[0.632,0.594,0.537],[0.624,0.582,0.519],[0.702,0.659,0.596],[0.756,0.721,0.673],[0.744,0.706,0.661],[0.657,0.616,0.562],[0.767,0.727,0.662],[0.822,0.78,0.709],[0.712,0.674,0.624],[0.816,0.786,0.752],[0.732,0.702,0.67],[0.904,0.887,0.866],[0.913,0.893,0.874],[0.904,0.881,0.86],[0.883,0.859,0.83],[0.861,0.832,0.798],[0.834,0.802,0.762],[0.822,0.788,0.743],[0.833,0.803,0.765],[0.844,0.819,0.787],[0.826,0.794,0.758],[0.766,0.728,0.679],[0.666,0.622,0.553],[0.65,0.604,0.535],[0.766,0.725,0.671],[0.866,0.841,0.811],[0.752,0.725,0.698],[0.908,0.888,0.87],[0.919,0.899,0.876],[0.918,0.894,0.874],[0.908,0.885,0.865],[0.898,0.875,0.848],[0.888,0.864,0.834],[0.885,0.86,0.831],[0.884,0.861,0.834],[0.888,0.867,0.842],[0.879,0.856,0.83],[0.853,0.826,0.793],[0.823,0.789,0.746],[0.823,0.788,0.743],[0.859,0.834,0.803],[0.894,0.873,0.85],[0.909,0.886,0.867],[0.914,0.893,0.874],[0.922,0.9,0.881],[0.921,0.9,0.879],[0.919,0.897,0.874],[0.915,0.892,0.871],[0.91,0.886,0.864],[0.906,0.884,0.862],[0.904,0.882,0.861],[0.904,0.884,0.864],[0.9,0.882,0.86],[0.894,0.874,0.852],[0.884,0.863,0.836],[0.884,0.862,0.836],[0.899,0.876,0.854],[0.907,0.889,0.867],[0.911,0.893,0.874],[0.913,0.896,0.878]];
export const CELL_LABEL: number[] = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,4,4,0,0,0,0,0,0,2,1,2,2,0,0,4,4,4,4,0,0,0,0,0,1,1,1,1,1,2,0,0,4,4,0,0,0,0,0,2,1,1,1,1,1,1,2,0,0,0,0,0,0,0,0,2,1,1,1,1,1,1,2,0,0,0,0,0,0,0,0,2,1,1,1,1,1,1,2,0,0,0,0,0,0,0,0,2,1,1,1,1,1,1,2,0,3,3,3,0,0,0,0,0,2,1,1,1,1,2,0,3,3,3,3,3,0,0,0,0,0,2,2,2,2,0,0,3,3,3,3,3,0,0,0,0,0,0,0,0,0,0,0,0,3,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];

/** Weights before training (seed 0; W ~ N(0, 2/fan_in), first-layer bias 0.5) and after 4000 Adam steps (lr 0.03, L2 1e-4 on the weights). */
export const INIT = {"W1":[[0.1027,-0.1079,0.5229],[0.0857,-0.4374,0.2952],[1.0647,0.7733,-0.5746],[-1.0332,-0.5089,0.0337],[-1.8984,-0.1786,-1.0173],[-0.5979,-0.4444,-0.2583],[0.3361,0.8512,-0.1049],[1.1157,-0.5431,0.287]],"b1":[0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5],"W2":[[0.4517,0.047,-0.3717,-0.4609,-0.2289,0.1101,-0.5048,-0.1046],[-0.0796,0.2704,0.1073,0.1777,-0.3269,-0.0648,0.392,0.7467],[-0.6295,0.757,0.6729,0.3907,0.1322,-0.157,0.729,0.9801],[0.9008,0.6576,0.1787,-0.6042,-0.0022,0.3282,-0.6442,0.1976],[0.2149,0.348,-0.5921,-0.3309,-0.2182,-0.5849,0.8697,-0.248]],"b2":[0,0,0,0,0]};
export const DENSE = {"W1":[[0.2807,1.9972,2.8623],[-0.0697,-0.1475,-0.0134],[3.6414,-2.7466,-2.6068],[2.9728,6.6925,-8.4061],[-4.8708,-1.4009,-0.7826],[8.5559,-4.409,-8.4007],[2.8058,-2.9087,-2.218],[0.178,-0.3128,-0.035]],"b1":[0.8225,0.0817,1.2331,-0.8691,5.5257,2.054,1.7748,0.0125],"W2":[[2.3347,-0.0025,-0.0409,-9.4666,-4.119,7.4408,-0.0847,0.1427],[-1.0272,-0.0107,2.8673,6.8471,0.2369,-2.7139,2.197,0.0006],[-1.3941,0.0581,0.0532,-2.2107,2.9632,-0.7395,0.3973,0.2086],[-0.0909,0,-4.7869,10.4891,3.786,-10.6147,-4.4503,-0.0054],[-1.383,-0.0026,3.061,-5.2053,-2.8903,6.3412,2.8082,0.0008]],"b2":[0.5138,0.428,-0.3786,-1.0239,-1.849]};
/** Python's own check of the dense net: accuracy, 깍두기 cells right of 10, the tracked 깍두기 cell's 깍두기 probability, mean loss. */
export const DENSE_CHECK = { acc: 0.921875, rare: 9, rareProb: 1, loss: 0.1862 };

/** 03 · layer-wise magnitude pruning at sparsity s (both layers), one-shot and after 1500 Adam steps (lr 0.01) with the mask fixed. */
export const RETRAIN: { s: number; kept: number; keptW1: number; keptW2: number; oneshot: number; retrain: number; rare: number; rareProb: number; byClass: number[]; byClassOnce: number[] }[] = [{"s":0,"kept":64,"keptW1":24,"keptW2":40,"oneshot":0.921875,"retrain":0.93359375,"rare":9,"rareProb":1,"byClass":[174,28,17,11,9],"byClassOnce":[171,27,17,12,9]},{"s":0.1,"kept":58,"keptW1":22,"keptW2":36,"oneshot":0.921875,"retrain":0.9296875,"rare":9,"rareProb":1,"byClass":[173,27,18,11,9],"byClassOnce":[171,27,17,12,9]},{"s":0.2,"kept":51,"keptW1":19,"keptW2":32,"oneshot":0.921875,"retrain":0.9296875,"rare":9,"rareProb":1,"byClass":[173,27,18,11,9],"byClassOnce":[171,27,17,12,9]},{"s":0.3,"kept":45,"keptW1":17,"keptW2":28,"oneshot":0.90625,"retrain":0.9296875,"rare":9,"rareProb":1,"byClass":[173,27,18,11,9],"byClassOnce":[163,28,17,14,10]},{"s":0.4,"kept":38,"keptW1":14,"keptW2":24,"oneshot":0.2578125,"retrain":0.92578125,"rare":9,"rareProb":1,"byClass":[172,27,18,11,9],"byClassOnce":[0,22,18,16,10]},{"s":0.5,"kept":32,"keptW1":12,"keptW2":20,"oneshot":0.234375,"retrain":0.921875,"rare":9,"rareProb":1,"byClass":[171,27,18,11,9],"byClassOnce":[0,32,18,0,10]},{"s":0.6,"kept":26,"keptW1":10,"keptW2":16,"oneshot":0.203125,"retrain":0.88671875,"rare":10,"rareProb":0.853,"byClass":[173,24,17,3,10],"byClassOnce":[0,32,17,0,3]},{"s":0.7,"kept":19,"keptW1":7,"keptW2":12,"oneshot":0.0390625,"retrain":0.91796875,"rare":10,"rareProb":0.9584,"byClass":[174,25,15,11,10],"byClassOnce":[0,0,0,0,10]},{"s":0.8,"kept":13,"keptW1":5,"keptW2":8,"oneshot":0.6953125,"retrain":0.81640625,"rare":10,"rareProb":0.7929,"byClass":[173,26,0,0,10],"byClassOnce":[178,0,0,0,0]},{"s":0.85,"kept":10,"keptW1":4,"keptW2":6,"oneshot":0.6953125,"retrain":0.8125,"rare":9,"rareProb":0.8977,"byClass":[174,25,0,0,9],"byClassOnce":[178,0,0,0,0]},{"s":0.9,"kept":6,"keptW1":2,"keptW2":4,"oneshot":0.6953125,"retrain":0.671875,"rare":0,"rareProb":0.0133,"byClass":[160,12,0,0,0],"byClassOnce":[178,0,0,0,0]}];
/** 03 · iterative: each round removes 20% of the surviving weights of each layer, then retrains 1500 steps. */
export const ITERATIVE: { round: number; kept: number; acc: number; rare: number; byClass: number[] }[] = [{"round":1,"kept":51,"acc":0.9296875,"rare":9,"byClass":[173,27,18,11,9]},{"round":2,"kept":41,"acc":0.92578125,"rare":9,"byClass":[171,28,18,11,9]},{"round":3,"kept":33,"acc":0.92578125,"rare":9,"byClass":[172,27,18,11,9]},{"round":4,"kept":27,"acc":0.92578125,"rare":9,"byClass":[175,27,17,9,9]},{"round":5,"kept":22,"acc":0.8984375,"rare":10,"byClass":[173,24,17,6,10]},{"round":6,"kept":17,"acc":0.8984375,"rare":9,"byClass":[174,24,17,6,9]},{"round":7,"kept":14,"acc":0.8828125,"rare":9,"byClass":[175,24,18,0,9]},{"round":8,"kept":11,"acc":0.81640625,"rare":10,"byClass":[174,25,0,0,10]},{"round":9,"kept":9,"acc":0.796875,"rare":8,"byClass":[173,23,0,0,8]},{"round":10,"kept":7,"acc":0.78515625,"rare":8,"byClass":[171,22,0,0,8]}];
/** 04 · lottery ticket rounds (20% per round): the ticket rewinds the survivors to INIT and trains 4000 steps from there;
 *  reinit keeps the mask with five fresh random initialisations (seeds 100..104); randMask keeps INIT with three random masks of the same size. */
export const TICKET: { round: number; kept: number; ticket: number; ticketRare: number; reinit: number[]; randMask: number[] }[] = [{"round":1,"kept":51,"ticket":0.9453125,"ticketRare":10,"reinit":[0.8984375,0.89453125,0.953125,0.9453125,0.8984375],"randMask":[0.9375,0.9140625,0.93359375]},{"round":2,"kept":41,"ticket":0.94140625,"ticketRare":9,"reinit":[0.90234375,0.90234375,0.9375,0.9453125,0.90625],"randMask":[0.921875,0.8828125,0.8828125]},{"round":3,"kept":33,"ticket":0.91796875,"ticketRare":9,"reinit":[0.89453125,0.90625,0.91015625,0.9140625,0.9296875],"randMask":[0.921875,0.8984375,0.8984375]},{"round":4,"kept":27,"ticket":0.90234375,"ticketRare":10,"reinit":[0.88671875,0.91796875,0.93359375,0.90625,0.91796875],"randMask":[0.86328125,0.80078125,0.890625]},{"round":5,"kept":22,"ticket":0.91015625,"ticketRare":9,"reinit":[0.88671875,0.87890625,0.87890625,0.890625,0.8984375],"randMask":[0.8046875,0.78515625,0.8359375]},{"round":6,"kept":17,"ticket":0.90234375,"ticketRare":9,"reinit":[0.9140625,0.85546875,0.87890625,0.91796875,0.88671875],"randMask":[0.75,0.6953125,0.77734375]},{"round":7,"kept":14,"ticket":0.89453125,"ticketRare":9,"reinit":[0.91015625,0.8515625,0.875,0.91796875,0.88671875],"randMask":[0.76953125,0.6953125,0.7265625]},{"round":8,"kept":11,"ticket":0.88671875,"ticketRare":8,"reinit":[0.89453125,0.88671875,0.87109375,0.84375,0.87890625],"randMask":[0.7265625,0.78125,0.84375]},{"round":9,"kept":9,"ticket":0.7890625,"ticketRare":6,"reinit":[0.7890625,0.78515625,0.80078125,0.7890625,0.80078125],"randMask":[0.6953125,0.6953125,0.76171875]},{"round":10,"kept":7,"ticket":0.79296875,"ticketRare":6,"reinit":[0.79296875,0.79296875,0.80078125,0.79296875,0.80078125],"randMask":[0.80078125,0.6953125,0.69921875]}];
/** 06 · drop k hidden units in the order of the L1 norm of their incoming weights; one-shot and after 1500 retraining steps. */
export const STRUCTURED: { k: number; dropped: number[]; oneshot: number; retrain: number; rare: number; rareProb: number }[] = [{"k":0,"dropped":[],"oneshot":0.921875,"retrain":0.93359375,"rare":9,"rareProb":1},{"k":1,"dropped":[1],"oneshot":0.921875,"retrain":0.9296875,"rare":9,"rareProb":1},{"k":2,"dropped":[1,7],"oneshot":0.921875,"retrain":0.9296875,"rare":9,"rareProb":1},{"k":3,"dropped":[1,7,0],"oneshot":0.2578125,"retrain":0.921875,"rare":9,"rareProb":0.9992},{"k":4,"dropped":[1,7,0,4],"oneshot":0.1875,"retrain":0.921875,"rare":9,"rareProb":1},{"k":5,"dropped":[1,7,0,4,6],"oneshot":0.19921875,"retrain":0.921875,"rare":9,"rareProb":0.9998},{"k":6,"dropped":[1,7,0,4,6,2],"oneshot":0.23046875,"retrain":0.83984375,"rare":9,"rareProb":0.9999}];
/** 07 · C-SGD: k-means on the rows of W1 into 4 clusters, 3000 plain SGD steps (lr 0.05) of the centripetal update (epsilon 0.1, eta 1e-4), then merge. */
export const CSGD = { clusters: [[0,1,4,7],[2,6],[3],[5]], snaps: [{"step":0,"W1":[[0.2807,1.9972,2.8623],[-0.0697,-0.1475,-0.0134],[3.6414,-2.7466,-2.6068],[2.9728,6.6925,-8.4061],[-4.8708,-1.4009,-0.7826],[8.5559,-4.409,-8.4007],[2.8058,-2.9087,-2.218],[0.178,-0.3128,-0.035]],"b1":[0.8225,0.0817,1.2331,-0.8691,5.5257,2.054,1.7748,0.0125],"acc":0.921875,"rareProb":1,"spread":3.7504},{"step":50,"W1":[[-0.0399,1.552,2.3308],[-0.3126,-0.1168,0.0931],[3.5337,-2.7764,-2.5725],[2.949,6.6881,-8.422],[-4.0484,-1.0921,-0.5054],[8.5395,-4.4319,-8.4236],[2.8835,-2.9026,-2.27],[-0.1198,-0.2454,0.0763]],"b1":[0.9877,0.4113,1.2808,-0.9238,4.6474,1.9899,1.7023,0.3574],"acc":0.890625,"rareProb":1,"spread":2.9182},{"step":100,"W1":[[-0.3044,1.19,1.9008],[-0.5165,-0.1085,0.1596],[3.4468,-2.7973,-2.5411],[2.8997,6.671,-8.4386],[-3.4235,-0.8674,-0.3061],[8.5862,-4.3961,-8.3887],[2.9409,-2.8955,-2.3057],[-0.3666,-0.2086,0.1465]],"b1":[1.109,0.6604,1.3174,-0.9963,3.9566,1.9098,1.6454,0.6185],"acc":0.89453125,"rareProb":1,"spread":2.2707},{"step":200,"W1":[[-0.6415,0.7148,1.3257],[-0.77,-0.0714,0.2715],[3.3342,-2.8096,-2.4763],[2.7773,6.6148,-8.4887],[-2.53,-0.5309,-0.0105],[8.711,-4.2908,-8.2768],[3.0279,-2.869,-2.3337],[-0.6792,-0.132,0.2636]],"b1":[1.3238,1.0522,1.3735,-1.0337,3.0479,1.6616,1.5721,1.0268],"acc":0.87890625,"rareProb":1,"spread":1.3748},{"step":400,"W1":[[-1.1038,0.116,0.6269],[-1.1509,-0.1723,0.2404],[3.1582,-2.8605,-2.4414],[2.5799,6.5861,-8.4845],[-1.7961,-0.3407,0.1371],[9.0125,-4.0534,-8.0354],[3.0459,-2.8823,-2.3891],[-1.1176,-0.1945,0.2375]],"b1":[1.4123,1.3128,1.342,-0.9608,2.0444,0.9941,1.4148,1.3035],"acc":0.86328125,"rareProb":1,"spread":0.504},{"step":800,"W1":[[-1.3903,-0.2514,0.1997],[-1.3966,-0.2902,0.1477],[3.0536,-2.8734,-2.4487],[2.3357,6.6004,-8.4144],[-1.4833,-0.3128,0.1338],[9.5906,-3.5793,-7.591],[3.0385,-2.8763,-2.4417],[-1.3922,-0.2931,0.1474]],"b1":[1.4935,1.4801,1.3569,-0.7796,1.5784,0.057,1.3667,1.4789],"acc":0.8984375,"rareProb":0.9993,"spread":0.0677},{"step":1600,"W1":[[-1.4854,-0.3408,0.111],[-1.4855,-0.3415,0.1101],[3.0102,-2.9207,-2.5818],[2.2516,6.6746,-8.3234],[-1.487,-0.3419,0.1098],[9.7416,-3.4143,-7.5012],[3.0099,-2.9208,-2.5817],[-1.4854,-0.3415,0.1101]],"b1":[1.5525,1.5522,1.5202,-0.7808,1.554,-0.2797,1.5204,1.5522],"acc":0.89453125,"rareProb":0.9985,"spread":0.0012},{"step":3000,"W1":[[-1.6283,-0.4491,0.0538],[-1.6283,-0.4491,0.0538],[3.0524,-2.9178,-2.7644],[2.0944,6.793,-8.241],[-1.6283,-0.4491,0.0538],[9.9579,-3.2146,-7.5009],[3.0524,-2.9178,-2.7644],[-1.6283,-0.4491,0.0538]],"b1":[1.5696,1.5696,1.604,-0.7454,1.5696,-0.627,1.604,1.5696],"acc":0.9140625,"rareProb":0.998,"spread":0}] as { step: number; W1: number[][]; b1: number[]; acc: number; rareProb: number; spread: number }[], before: 0.9140625, after: 0.9140625, rareBefore: 0.998, rareAfter: 0.998, maxOutDiff: 0.0000072053950628259145, merged: {"W1":[[-1.6283,-0.4491,0.0538],[3.0524,-2.9178,-2.7644],[2.0944,6.793,-8.241],[9.9579,-3.2146,-7.5009]],"b1":[1.5696,1.604,-0.7454,-0.627],"W2":[[-1.5724,-1.3696,-8.5779,7.8462],[-2.2017,5.0925,7.0113,-2.7043],[4.3753,2.5684,-2.42,-0.3579],[3.196,-9.4677,10.1169,-10.6397],[-4.9735,5.1675,-5.6835,5.5739]],"b2":[4.1803,-1.378,-1.7483,-0.8907,-2.473]} };
/** 07 · ResRep: an 8 x 8 compactor Q (identity at the start) between W1 and the ReLU; SGD lr 0.002, momentum 0.9 (0.99 on Q),
 *  group penalty 0.01 on the rows of Q only; one more row of Q selected to forget every 200 steps from step 200 until 4 rows; 4000 steps. */
export const RESREP = { snaps: [{"step":0,"norms":[1,1,1,1,1,1,1,1],"mask":[1,1,1,1,1,1,1,1],"acc":0.921875,"rareProb":1},{"step":200,"norms":[1.0062,0.7715,0.8526,1.2457,0.9205,1.0389,0.829,0.7715],"mask":[1,1,1,1,1,1,1,0],"acc":0.93359375,"rareProb":1},{"step":400,"norms":[0.9988,0.3945,0.6716,1.3391,0.8216,1.0053,0.5756,0.3944],"mask":[1,0,1,1,1,1,1,0],"acc":0.9296875,"rareProb":1},{"step":600,"norms":[0.9982,0.0024,0.5513,1.3834,0.7365,0.9643,0.3832,0.0024],"mask":[1,0,1,1,1,1,0,0],"acc":0.93359375,"rareProb":1},{"step":800,"norms":[0.9507,0.0251,0.5714,1.4032,0.6808,0.9506,0.0988,0.0254],"mask":[1,0,0,1,1,1,0,0],"acc":0.9296875,"rareProb":1},{"step":1200,"norms":[0.6428,0.0019,0.0232,1.3754,0.3679,0.8069,0.0077,0.0013],"mask":[1,0,0,1,1,1,0,0],"acc":0.91796875,"rareProb":0.9987},{"step":1600,"norms":[0.6537,0.0003,0.0009,1.4511,0.4155,0.9411,0.0004,0.0001],"mask":[1,0,0,1,1,1,0,0],"acc":0.91796875,"rareProb":0.9994},{"step":2400,"norms":[0.7692,0.0002,0.0002,1.4592,0.4263,0.9403,0.0002,0],"mask":[1,0,0,1,1,1,0,0],"acc":0.921875,"rareProb":0.9997},{"step":4000,"norms":[0.8232,0.0001,0.0003,1.4483,0.4714,0.9423,0.0002,0.0001],"mask":[1,0,0,1,1,1,0,0],"acc":0.9296875,"rareProb":0.9998}] as { step: number; norms: number[]; mask: number[]; acc: number; rareProb: number }[], kept: [0,3,4,5], forget: [7,1,6,2], trainAcc: 0.9296875, mergedAcc: 0.9296875, rare: 9, rareProb: 0.9998, merged: {"W1":[[-2.1434,5.1908,4.5364],[1.5001,10.7821,-10.6288],[0.3643,-3.2139,-1.2084],[8.6792,0.1568,-11.9583]],"b1":[-2.1562,-1.3272,2.9073,1.1153],"W2":[[2.5356,-9.5217,-4.3218,7.1914],[-0.838,7.1427,0.6216,-2.1831],[-1.4724,-2.2019,2.9894,-0.7971],[-0.2973,10.3163,3.5837,-10.9206],[-1.4884,-5.2818,-2.8961,6.4234]],"b2":[0.5206,0.8263,-0.3898,-1.3712,-1.8956]} };
/** 05 · W2 pruned 2:4 or 50% unstructured, retrained 1500 steps with the pattern fixed. */
export const W2SPARSE = {"r24":0.92578125,"r24rare":9,"r24rareProb":1,"unstr":0.9296875,"unstrRare":9};
/** 09 · a 4-unit student trained 4000 steps on labels only, or with the dense net as teacher (T = 2, half label loss, half T²·KL);
 *  pruneKd: the 4-unit structured net of section 06 retrained 1500 steps with the same teacher. */
export const DISTILL = {"T":2,"alpha":0.5,"labels":0.91796875,"labelsRare":9,"labelsRareProb":1,"kd":0.890625,"kdRare":9,"kdRareProb":1,"pruneKd":0.90234375,"pruneKdRare":9,"pruneKdRareProb":0.9999};
/* ================================================================== */
/* the network and one forward pass                                    */
/* ================================================================== */

export type Net = { W1: number[][]; b1: number[]; W2: number[][]; b2: number[] };
export type Pass = { a: number[]; h: number[]; z: number[]; q: number[] };

export const N_CELLS = CELL_RGB.length;           // 256
export const N_HID = DENSE.W1.length;             // 8
export const TRACK_CELL = 3 * 16 + 10;           // row 3, column 10 (0-based): the reddest 깍두기 cell (largest R − B)
export const TABLE_CELL = 0;                     // top-left corner, plain table
export const RARE = 4;                            // class index of 깍두기, the rare part the chapter follows

/** Colour scales for the weight grids: the largest |w| of each trained layer. */
export const W1MAX = Math.max(...DENSE.W1.flat().map(Math.abs));
export const W2MAX = Math.max(...DENSE.W2.flat().map(Math.abs));

export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
export const clone = (n: Net): Net => ({ W1: n.W1.map((r) => [...r]), b1: [...n.b1], W2: n.W2.map((r) => [...r]), b2: [...n.b2] });

export function softmax(z: number[]): number[] {
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}

/** One cell through the network: pre-activations a (one per hidden unit), ReLU h, part scores z, probabilities q. */
export function pass(n: Net, x: number[]): Pass {
  const a = n.W1.map((row, i) => dot(row, x) + n.b1[i]);
  const h = a.map((v) => Math.max(0, v));
  const z = n.W2.map((row, k) => dot(row, h) + n.b2[k]);
  return { a, h, z, q: softmax(z) };
}

export const argmax = (v: number[]) => v.reduce((best, x, i) => (x > v[best] ? i : best), 0);
export const correct = (n: Net) => CELL_RGB.reduce((c, x, i) => c + (argmax(pass(n, x).q) === CELL_LABEL[i] ? 1 : 0), 0);
export const accuracy = (n: Net) => correct(n) / N_CELLS;
export const rareCells = CELL_LABEL.map((y, i) => (y === RARE ? i : -1)).filter((i) => i >= 0);
export const rareCorrect = (n: Net) => rareCells.filter((i) => argmax(pass(n, CELL_RGB[i]).q) === RARE).length;
export const prob = (n: Net, cell: number, cls: number) => pass(n, CELL_RGB[cell]).q[cls];
/** Mean cross-entropy over the 256 cells, natural log. The training objective without weight decay. */
export const meanLoss = (n: Net) => -CELL_RGB.reduce((s, x, i) => s + Math.log(pass(n, x).q[CELL_LABEL[i]]), 0) / N_CELLS;
/** Cells per class, in the order 식탁, 국물, 뚝배기, 밥, 깍두기. */
export const classCount = [0, 1, 2, 3, 4].map((k) => CELL_LABEL.filter((y) => y === k).length);

/** Indices sorted by value, ties kept in index order (numpy's argsort kind="stable"). */
export function argsort(v: number[]): number[] {
  return v.map((x, i) => [x, i] as [number, number]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).map((p) => p[1]);
}

/* ================================================================== */
/* 01 · magnitude on the first layer, one cell at a time              */
/* ================================================================== */

/** The 24 weights of W1 flattened row by row (unit i, colour j  ->  3i + j), smallest |w| first. */
export const W1_FLAT = DENSE.W1.flat();
export const MAG_ORDER_W1 = argsort(W1_FLAT.map(Math.abs));
/** Zero the listed W1 entries (flat indices). */
export function cutW1(n: Net, flat: number[]): Net {
  const c = clone(n);
  flat.forEach((f) => { c.W1[Math.floor(f / 3)][f % 3] = 0; });
  return c;
}
export const cutFirst = (order: number[], k: number) => cutW1(DENSE, order.slice(0, k));
export const unitOf = (f: number) => Math.floor(f / 3);
export const colourOf = (f: number) => f % 3;

/* ================================================================== */
/* 02 · Optimal Brain Damage on the same 24 weights                    */
/* ================================================================== */

/** Exact diagonal of the Hessian of the mean loss for each W1 entry (the ReLU kink has zero second derivative):
 *  h_ij = mean over cells of [unit i active] · x_j² · c_iᵀ (diag(q) − q qᵀ) c_i,   c_i = column i of W2. */
export function hessDiagW1(n: Net): number[][] {
  const H = n.W1.map((r) => r.map(() => 0));
  CELL_RGB.forEach((x) => {
    const { a, q } = pass(n, x);
    for (let i = 0; i < n.W1.length; i++) {
      if (a[i] <= 0) continue;
      const c = n.W2.map((row) => row[i]);
      const qc = dot(q, c);
      const v = q.reduce((s, qk, k) => s + qk * c[k] * c[k], 0) - qc * qc;
      for (let j = 0; j < 3; j++) H[i][j] += (v * x[j] * x[j]) / N_CELLS;
    }
  });
  return H;
}
export const HESS_W1 = hessDiagW1(DENSE);
/** OBD saliency ½ h w²: the predicted rise of the loss when one weight alone is set to zero. */
export const SAL_W1 = DENSE.W1.map((row, i) => row.map((w, j) => 0.5 * HESS_W1[i][j] * w * w));
export const OBD_ORDER_W1 = argsort(SAL_W1.flat());
export const LOSS0 = meanLoss(DENSE);
/** The real rise of the loss when one weight alone is set to zero. */
export const DL_W1 = W1_FLAT.map((_, f) => meanLoss(cutW1(DENSE, [f])) - LOSS0);
export const CUT_MAX = 12;
export const CURVE_MAG = Array.from({ length: CUT_MAX + 1 }, (_, k) => accuracy(cutFirst(MAG_ORDER_W1, k)));
export const CURVE_OBD = Array.from({ length: CUT_MAX + 1 }, (_, k) => accuracy(cutFirst(OBD_ORDER_W1, k)));

/* ================================================================== */
/* 03 · layer-wise magnitude masks for both layers                     */
/* ================================================================== */

/** In W1 and in W2 separately, zero the round(s · size) entries with the smallest |w| (numpy rounds halves to even). */
const roundHalfEven = (v: number) => { const f = Math.floor(v), d = v - f; return d > 0.5 + 1e-9 ? f + 1 : d < 0.5 - 1e-9 ? f : f % 2 === 0 ? f : f + 1; };
export function magMask(W: number[][], s: number): number[][] {
  const flat = W.flat(), k = roundHalfEven(s * flat.length), m = flat.map(() => 1);
  argsort(flat.map(Math.abs)).slice(0, k).forEach((f) => { m[f] = 0; });
  return W.map((r, i) => r.map((_, j) => m[i * r.length + j]));
}
export function applyMasks(n: Net, m1: number[][], m2: number[][]): Net {
  return { W1: n.W1.map((r, i) => r.map((w, j) => w * m1[i][j])), b1: [...n.b1], W2: n.W2.map((r, i) => r.map((w, j) => w * m2[i][j])), b2: [...n.b2] };
}
export const oneShot = (s: number) => applyMasks(DENSE, magMask(DENSE.W1, s), magMask(DENSE.W2, s));
export const countKept = (m: number[][]) => m.flat().reduce((a, b) => a + b, 0);

/* ================================================================== */
/* 04 · lottery ticket summaries                                       */
/* ================================================================== */

export const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
export const TICKET_ROWS = TICKET.map((r) => ({ ...r, reinitMean: mean(r.reinit), reinitMin: Math.min(...r.reinit), reinitMax: Math.max(...r.reinit), randMean: mean(r.randMask) }));

/* ================================================================== */
/* 05 · what a sparse table costs to store, and 2:4                    */
/* ================================================================== */

/** Bits to store an R × C table: dense (every entry), CSR (values, column index per value, R + 1 row starts),
 *  2:4 (half the values plus 2 bits of position per kept value). */
export const denseBits = (R: number, C: number, valBits = 16) => R * C * valBits;
export const csrBits = (R: number, nnz: number, valBits = 16, idxBits = 16, ptrBits = 16) => nnz * valBits + nnz * idxBits + (R + 1) * ptrBits;
export const bits24 = (R: number, C: number, valBits = 16) => (R * C / 2) * (valBits + 2);
export const BIG = 4096;
export const MB = (bits: number) => bits / 8 / 1e6;

/** 2:4 mask: in every group of four neighbouring weights of a row, zero the two smallest |w|. */
export function mask24(W: number[][]): number[][] {
  return W.map((row) => {
    const m = row.map(() => 1);
    for (let g = 0; g < row.length; g += 4) argsort(row.slice(g, g + 4).map(Math.abs)).slice(0, 2).forEach((j) => { m[g + j] = 0; });
    return m;
  });
}
export const ONES_W1 = DENSE.W1.map((r) => r.map(() => 1));
export const ONES_W2 = DENSE.W2.map((r) => r.map(() => 1));
export const M24_W2 = mask24(DENSE.W2);
export const MU50_W2 = magMask(DENSE.W2, 0.5);
export const NET_24 = applyMasks(DENSE, ONES_W1, M24_W2);
export const NET_U50 = applyMasks(DENSE, ONES_W1, MU50_W2);

/* ================================================================== */
/* 06 · whole hidden units                                             */
/* ================================================================== */

/** Li et al.'s filter score on this layer: the sum of |w| over a unit's incoming weights (its row of W1). */
export const L1_UNITS = DENSE.W1.map((r) => r.reduce((s, w) => s + Math.abs(w), 0));
export const L1_ORDER = argsort(L1_UNITS);
export function dropUnits(n: Net, units: number[]): Net {
  const keep = n.W1.map((_, i) => i).filter((i) => !units.includes(i));
  return { W1: keep.map((i) => [...n.W1[i]]), b1: keep.map((i) => n.b1[i]), W2: n.W2.map((r) => keep.map((i) => r[i])), b2: [...n.b2] };
}
export const dropFirst = (k: number) => dropUnits(DENSE, L1_ORDER.slice(0, k));
export const paramCount = (n: Net) => n.W1.flat().length + n.W2.flat().length;

/* ================================================================== */
/* 07 · C-SGD and ResRep                                               */
/* ================================================================== */

/** Merge identical units: keep the first of each cluster, add the cluster's outgoing columns together. */
export function mergeClusters(n: Net, clusters: number[][]): Net {
  return {
    W1: clusters.map((c) => [...n.W1[c[0]]]), b1: clusters.map((c) => n.b1[c[0]]),
    W2: n.W2.map((r) => clusters.map((c) => c.reduce((s, i) => s + r[i], 0))), b2: [...n.b2],
  };
}
export const CSGD_MERGED: Net = CSGD.merged;
export const RESREP_MERGED: Net = RESREP.merged;
/** Largest gap between a unit's incoming weights and its cluster's mean, at one C-SGD snapshot. */
export const clusterSpread = (W1: number[][], clusters: number[][]) =>
  Math.max(...clusters.map((c) => Math.max(...c.flatMap((i) => W1[i].map((w, j) => Math.abs(w - mean(c.map((u) => W1[u][j]))))))));

/* ================================================================== */
/* 08 · pruning a layer without retraining: magnitude, Wanda, update   */
/* ================================================================== */

/** The eight hidden values over the 256 cells: the inputs of W2. ‖h_j‖ is the l2 norm of column j. */
export function hiddenNorms(n: Net): number[] {
  const s = n.b1.map(() => 0);
  CELL_RGB.forEach((x) => pass(n, x).h.forEach((v, j) => { s[j] += v * v; }));
  return s.map(Math.sqrt);
}
/** Per output row, zero the k entries with the smallest score (Wanda compares inside each row). */
export function perRowMask(score: number[][], k: number): number[][] {
  return score.map((row) => { const m = row.map(() => 1); argsort(row).slice(0, k).forEach((j) => { m[j] = 0; }); return m; });
}
/** Write hidden unit j at c times its size: incoming weights and bias × c, outgoing column ÷ c. ReLU(c·a) = c·ReLU(a) for c > 0,
 *  so every cell's output is unchanged. */
export function rescaleUnit(n: Net, j: number, c: number): Net {
  const r = clone(n);
  r.W1[j] = r.W1[j].map((w) => w * c); r.b1[j] *= c;
  r.W2 = r.W2.map((row) => row.map((w, i) => (i === j ? w / c : w)));
  return r;
}
/** Solve A w = b for a small square system (Gaussian elimination with partial pivoting). */
export function solve(A: number[][], b: number[]): number[] {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const w = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) w[r] = (M[r][n] - M[r].slice(r + 1, n).reduce((s, v, k) => s + v * w[r + 1 + k], 0)) / M[r][r];
  return w;
}
/** SparseGPT's problem for one fixed mask, solved exactly on this small layer: in each row keep the mask and choose the kept
 *  weights that best reproduce the row's original output W2[i]·h over the 256 cells (least squares). The bias is not touched. */
export function reconW2(n: Net, mask: number[][]): Net {
  const H = CELL_RGB.map((x) => pass(n, x).h);
  const W2 = n.W2.map((row, i) => {
    const keep = mask[i].map((m, j) => (m > 0 ? j : -1)).filter((j) => j >= 0);
    const t = H.map((h) => dot(row, h));
    const A = keep.map((u) => keep.map((v) => H.reduce((s, h) => s + h[u] * h[v], 0)));
    const b = keep.map((u) => H.reduce((s, h, c) => s + h[u] * t[c], 0));
    const w = solve(A, b), out = row.map(() => 0);
    keep.forEach((j, k) => { out[j] = w[k]; });
    return out;
  });
  return { ...clone(n), W2 };
}
export type LlmMethod = "mag" | "wanda" | "update";
export const LLM_K = 4;                 // 4 of the 8 weights in each row: 50%
export const RESCALE_UNIT = 0, RESCALE_C = 10;
export function llmPrune(method: LlmMethod, rescaled: boolean) {
  const base = rescaled ? rescaleUnit(DENSE, RESCALE_UNIT, RESCALE_C) : DENSE;
  const norms = hiddenNorms(base);
  const score = method === "mag" ? base.W2.map((r) => r.map(Math.abs)) : base.W2.map((r) => r.map((w, j) => Math.abs(w) * norms[j]));
  const mask = perRowMask(score, LLM_K);
  const net = method === "update" ? reconW2(base, mask) : applyMasks(base, ONES_W1, mask);
  return { base, norms, score, mask, net };
}

/* ================================================================== */
/* 09 · the same toy through quantization, and the size of everything */
/* ================================================================== */

/** Symmetric per-row quantization (the compression chapter's "줄마다 s"): codes in −(2^(b−1)−1)..2^(b−1)−1, one scale per row. */
export function quantRows(W: number[][], bits: number): number[][] {
  const qm = 2 ** (bits - 1) - 1;
  return W.map((row) => { const s = Math.max(...row.map(Math.abs)) / qm; return row.map((w) => Math.max(-qm, Math.min(qm, Math.round(w / s))) * s); });
}
export const quantNet = (n: Net, bits: number): Net => ({ W1: quantRows(n.W1, bits), b1: [...n.b1], W2: quantRows(n.W2, bits), b2: [...n.b2] });
export const NET_Q8 = quantNet(DENSE, 8);
export const NET_Q4 = quantNet(DENSE, 4);
/** Weight bits of each variant of the toy (biases not counted). 16-bit values; CSR with 16-bit column indices and row starts;
 *  quantized tables keep one 16-bit scale per row (8 rows of W1, 5 rows of W2). */
export const TOY_BITS = {
  dense: denseBits(8, 3) + denseBits(5, 8),
  csr50: csrBits(8, 12) + csrBits(5, 20),
  w24: denseBits(8, 3) + bits24(5, 8),
  units4: denseBits(4, 3) + denseBits(5, 4),
  q8: 64 * 8 + 13 * 16,
  q4: 64 * 4 + 13 * 16,
  student4: denseBits(4, 3) + denseBits(5, 4),
};
/** The same rules on one 4096 × 4096 layer, in bits. */
export const BIG_BITS = {
  dense: denseBits(BIG, BIG),
  csr50: csrBits(BIG, (BIG * BIG) / 2),
  csr90: csrBits(BIG, (BIG * BIG) / 10),
  w24: bits24(BIG, BIG),
  half: denseBits(BIG / 2, BIG),
  q8: BIG * BIG * 8 + BIG * 16,
  q4: BIG * BIG * 4 + BIG * 16,
};

/* ================================================================== */
/* side calculations quoted in the doubts                               */
/* ================================================================== */

/** Mean colour of each part over its cells. */
export const CLASS_MEAN_RGB = [0, 1, 2, 3, 4].map((k) => {
  const cells = CELL_RGB.filter((_, i) => CELL_LABEL[i] === k);
  return [0, 1, 2].map((j) => cells.reduce((s, x) => s + x[j], 0) / cells.length);
});
/** Smallest and largest first-layer Hessian diagonal: the last factor is a variance, so every entry is at least 0. */
export const HESS_MIN = Math.min(...HESS_W1.flat());
/** CSR of the 50% W2 with 3-bit column numbers (8 columns fit in 3 bits). */
export const CSR_W2_3BIT = csrBits(5, 20, 16, 3, 16);
/** Unit order by the l2 norm of incoming weights, and by the size of the unit's values over the 256 cells. */
export const L2_ORDER = argsort(DENSE.W1.map((r) => Math.hypot(...r)));
export const ACT_ORDER = argsort(hiddenNorms(DENSE));
export const dropBy = (order: number[], k: number) => dropUnits(DENSE, order.slice(0, k));
/** Wanda's score compared across the whole of W2 instead of inside each row: the 20 smallest of 40. */
export function wandaLayerwise(): Net {
  const norms = hiddenNorms(DENSE);
  const flat = DENSE.W2.flatMap((r) => r.map((w, j) => Math.abs(w) * norms[j]));
  const m = flat.map(() => 1);
  argsort(flat).slice(0, 20).forEach((f) => { m[f] = 0; });
  return applyMasks(DENSE, ONES_W1, DENSE.W2.map((r, i) => r.map((_, j) => m[i * 8 + j])));
}

/* ================================================================== */
/* essay figures (2026-11-30): everything the new figures draw          */
/* ================================================================== */

/** The true part's logit minus the best other part's logit, for one cell. Below zero the cell is answered wrong. */
export function margin(n: Net, cell: number): number {
  const z = pass(n, CELL_RGB[cell]).z, y = CELL_LABEL[cell];
  return z[y] - Math.max(...z.filter((_, i) => i !== y));
}
/** Which of the 256 cells a net answers wrong. */
export const wrongCells = (n: Net) => CELL_RGB.map((x, i) => argmax(pass(n, x).q) !== CELL_LABEL[i]);

/** 01 · the first k weights of W1 cut, in the order of |w| or of the OBD saliency, k = 0..CUT_MAX. */
export const CUT_NETS = {
  mag: Array.from({ length: CUT_MAX + 1 }, (_, k) => cutFirst(MAG_ORDER_W1, k)),
  obd: Array.from({ length: CUT_MAX + 1 }, (_, k) => cutFirst(OBD_ORDER_W1, k)),
};
export const CUT_STATS = {
  mag: CUT_NETS.mag.map((n) => ({ correct: correct(n), rare: rareCorrect(n), loss: meanLoss(n), wrong: wrongCells(n) })),
  obd: CUT_NETS.obd.map((n) => ({ correct: correct(n), rare: rareCorrect(n), loss: meanLoss(n), wrong: wrongCells(n) })),
};
/** Every cell's margin after each of the k magnitude cuts: MARGIN_MAG[cell][k]. */
export const MARGIN_MAG = CELL_RGB.map((_, c) => CUT_NETS.mag.map((n) => margin(n, c)));

/** 03 · W2 with its k smallest |w| cut (k of 40). */
export function magMaskK(W: number[][], k: number): number[][] {
  const flat = W.flat(), m = flat.map(() => 1);
  argsort(flat.map(Math.abs)).slice(0, k).forEach((f) => { m[f] = 0; });
  return W.map((r, i) => r.map((_, j) => m[i * r.length + j]));
}
/** Rows of W2 where the 2:4 mask and the 50% unstructured mask differ. */
export const ROWS_24_DIFFER = M24_W2.filter((r, i) => r.some((v, j) => v !== MU50_W2[i][j])).length;

/** 04 · the eight hidden values of the tracked 깍두기 cell. */
export const TRACK_H = pass(DENSE, CELL_RGB[TRACK_CELL]).h;
export const H_NORMS = hiddenNorms(DENSE);

/** 05 · C-SGD snapshots projected on the two main directions of the units' [incoming weights, bias] (pooled over all snapshots). */
function topDirections(X: number[][], k: number): number[][] {
  const d = X[0].length, mu = Array.from({ length: d }, (_, j) => mean(X.map((r) => r[j])));
  const C = Array.from({ length: d }, (_, a) => Array.from({ length: d }, (_, b) => mean(X.map((r) => (r[a] - mu[a]) * (r[b] - mu[b])))));
  const out: number[][] = [];
  for (let n = 0; n < k; n++) {
    let v: number[] = Array.from({ length: d }, (_, j) => (j === n ? 1 : 0.3));
    for (let it = 0; it < 500; it++) {
      let u = C.map((row) => dot(row, v));
      out.forEach((p) => { const s = dot(u, p); u = u.map((x, j) => x - s * p[j]); });
      const l = Math.hypot(...u); v = u.map((x) => x / l);
    }
    out.push(v);
  }
  return [mu, ...out];
}
const CSGD_POINTS = CSGD.snaps.flatMap((s) => s.W1.map((r, i) => [...r, s.b1[i]]));
const [CSGD_MU, CSGD_D1, CSGD_D2] = topDirections(CSGD_POINTS, 2);
export const csgdXY = (s: { W1: number[][]; b1: number[] }) =>
  s.W1.map((r, i) => { const p = [...r, s.b1[i]].map((v, j) => v - CSGD_MU[j]); return [dot(p, CSGD_D1), dot(p, CSGD_D2)]; });
export const CSGD_XY = CSGD.snaps.map(csgdXY);
export const CSGD_MERGED_ACC = accuracy(CSGD_MERGED);
export const RESREP_MERGED_ACC = accuracy(RESREP_MERGED);

/** 06 · Wanda versus |W| when unit 1 is written at c times its size (c > 0; the net computes the same thing for every c). */
export function pruneAtScale(method: "mag" | "wanda", c: number) {
  const base = rescaleUnit(DENSE, RESCALE_UNIT, c), norms = H_NORMS.map((v, j) => (j === RESCALE_UNIT ? v * c : v));
  const score = method === "mag" ? base.W2.map((r) => r.map(Math.abs)) : base.W2.map((r) => r.map((w, j) => Math.abs(w) * norms[j]));
  const mask = perRowMask(score, LLM_K), net = applyMasks(base, ONES_W1, mask);
  return { norms, mask, W2: base.W2, correct: correct(net), rare: rareCorrect(net), col1: mask.filter((r) => r[RESCALE_UNIT] === 0).length };
}
/** Each output row's value over the 256 cells: original, Wanda's mask as is, and Wanda's mask with the kept weights refitted. */
const WANDA = llmPrune("wanda", false), REFIT = llmPrune("update", false);
const rowOut = (n: Net) => CELL_RGB.map((x) => pass(n, x).z);
export const RECON = { orig: rowOut(DENSE), wanda: rowOut(WANDA.net), refit: rowOut(REFIT.net), mask: WANDA.mask, W2wanda: WANDA.net.W2, W2refit: REFIT.net.W2 };
/** Root-mean-square gap to the original output of one row, over the 256 cells. */
export const rowGap = (which: "wanda" | "refit", row: number) => Math.sqrt(mean(RECON[which].map((z, c) => (z[row] - RECON.orig[c][row]) ** 2)));
export const LLM_SCORES = {
  mag: { correct: correct(llmPrune("mag", false).net), rare: rareCorrect(llmPrune("mag", false).net) },
  wanda: { correct: correct(WANDA.net), rare: rareCorrect(WANDA.net) },
  refit: { correct: correct(REFIT.net), rare: rareCorrect(REFIT.net) },
  magX: { correct: correct(llmPrune("mag", true).net), rare: rareCorrect(llmPrune("mag", true).net) },
};

/** 07 · every variant of the toy side by side: weight bits relative to the 16-bit original, accuracy, 깍두기 cells right of 10. */
export const VARIANTS = [
  { key: "dense", bits: TOY_BITS.dense, acc: DENSE_CHECK.acc, rare: DENSE_CHECK.rare },
  { key: "csr50", bits: TOY_BITS.csr50, acc: RETRAIN[5].retrain, rare: RETRAIN[5].rare },
  { key: "w24", bits: TOY_BITS.w24, acc: W2SPARSE.r24, rare: W2SPARSE.r24rare },
  { key: "units4", bits: TOY_BITS.units4, acc: STRUCTURED[4].retrain, rare: STRUCTURED[4].rare },
  { key: "q8", bits: TOY_BITS.q8, acc: accuracy(NET_Q8), rare: rareCorrect(NET_Q8) },
  { key: "q4", bits: TOY_BITS.q4, acc: accuracy(NET_Q4), rare: rareCorrect(NET_Q4) },
  { key: "kd", bits: TOY_BITS.student4, acc: DISTILL.kd, rare: DISTILL.kdRare },
];
