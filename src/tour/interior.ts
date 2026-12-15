import {
  Model,
  ink,
  mat,
  PI,
  cos,
  sin,
  tau,
  lerp,
  type P,
  type PointFn,
} from "./geometry";
const { white, neon, glint, soft, edge } = ink;
const { leather, black, alloy, glass, steel } = mat;
export const anchors: P[] = [
  [-1.48, 0.615, 0.16],
  [-0.56, 0.622, -0.57],
  [-0.676, 0.593, 0.044],
  [-0.49, 0.804, 0],
  [1.14, 0.92, -0.2],
  [-2.172, 0.424, 0.613],
  [0.15, 0.651, 0.835],
  [0.082, 0.416, 0.606],
  [0.77, 0.479, -0.503],
  [-0.338, 0.463, 0.47],
];
export const cabinAnchors: P[] = [
  [-0.428, 0.781, 0],
  [-0.152, 0.69, 0.405],
  [-0.502, 0.92, 0.405],
  [-0.22, 0.496, 0],
  [-0.304, 1.166, 0],
  [-0.511, 0.874, -0.44],
  [-0.408, 0.666, -0.665],
  [-0.345, 0.459, 0.763],
];
function dash(m: Model) {
  // Interior skin, separated from the exterior for a clear inspection view.
  const fascia: PointFn = (u, v) => {
    const z = lerp(-0.914, 0.914, u);
    const x = -0.551 + 0.14 * z * z;
    return [
      x + 0.055 * sin(v * PI) + 0.041 * sin(v * tau * 2),
      0.307 + 0.554 * v - 0.053 * z * z,
      z,
    ];
  };
  m.surface(fascia, 56, 30, leather, 3, 0.34);
  for (const v of [0.61, 0.636, 0.71, 0.947, 1])
    m.path(
      (u) => fascia(u, v),
      64,
      v === 0.61 ? glint : edge,
      v === 0.61 ? 2.1 : 1.1,
    );
  m.box([-0.76, 0.82, 0], [0.4, 0.096, 1.69], black, 0.034);
  m.box([0.2, 0.152, 0], [2.52, 0.089, 1.829], black);
  m.box([-0.742, 0.451, 0], [0.29, 0.715, 1.91], black, 0.078);
  m.box([0.065, 1.38, 0], [1.057, 0.062, 1.483], black, 0.03);
  m.box([0.14, 1.312, 0], [0.86, 0.05, 1.27], leather, 0.021);
  m.box([-0.34, 1.215, 0], [0.06, 0.04, 0.048], black, 0.01);
  m.box([-0.34, 1.164, 0], [0.045, 0.082, 0.31], steel, 0.019);
  m.box([-0.313, 1.164, 0], [0.008, 0.068, 0.29], glass);
  m.line(
    [
      [-0.303, 1.142, 0.12],
      [-0.302, 1.142, 0.035],
    ],
    neon,
    1.6,
  );
  m.line(
    [
      [-0.303, 1.142, -0.035],
      [-0.302, 1.142, -0.12],
    ],
    neon,
    1.6,
  );
  for (const s of [-1, 1]) {
    // Sloping windshield rails and interior door panels.
    const rail: PointFn = (u, v) => [
      -0.972 + 0.837 * v - 0.031 * cos(PI * u),
      0.817 + v * 0.478 + 0.038 * cos(u * PI),
      s * (0.845 - 0.21 * v - 0.075 * u + 0.005 * sin(PI * v)),
    ];
    m.surface(rail, 8, 24, steel, 2, 0.48);
    for (const t of [0, 1]) m.path((v) => rail(t, v), 32, glint, 1.6);
    m.box([0.201, 0.5, 0.923 * s], [1.85, 0.67, 0.107], leather, 0.046);
    m.line(
      [
        [-0.557, 0.673, 0.864 * s],
        [-0.28, 0.698, 0.86 * s],
        [0.015, 0.635, 0.86 * s],
        [0.535, 0.64, 0.86 * s],
      ],
      neon,
      2.3,
    );
    m.line(
      [
        [-0.557, 0.645, 0.864 * s],
        [-0.28, 0.667, 0.86 * s],
        [-0.005, 0.592, 0.86 * s],
        [0.535, 0.593, 0.86 * s],
      ],
      soft,
      1.25,
    );
    m.box([-0.029, 0.554, 0.843 * s], [0.344, 0.069, 0.045], alloy, 0.023);
    for (let j = 0; j < 7; j++)
      m.line(
        [
          [-0.407, 0.77 - j * 0.011, 0.746 * s],
          [-0.417, 0.77 - j * 0.011, 0.596 * s],
        ],
        j === 0 ? glint : edge,
        1.12,
      );
    m.oval([-0.52, 0.961, 1.036 * s], [0.096, 0.057, 0.144], steel);
  }
  // Road markings beyond the windscreen give depth as the viewer pans.
  for (const s of [-1, 1]) {
    m.line(
      [
        [-2.5, 0.0, 2.55 * s],
        [-70, 0, 2.55 * s],
      ],
      edge,
      1.5,
      0.46,
    );
    for (let i = 0; i < 13; i++) {
      const x = -2 - i * 5;
      m.line(
        [
          [x, 0, 1.65 * s],
          [x - 2, 0, 1.65 * s],
        ],
        glint,
        2.5,
        0.55,
      );
      m.line(
        [
          [x, 0, 2.8 * s],
          [x, 0.48, 2.8 * s],
        ],
        edge,
        1.3,
        0.7,
      );
      m.line(
        [
          [x, 0.48, 2.8 * s],
          [x, 0.56, 2.8 * s],
        ],
        glint,
        3,
        0.85,
      );
    }
  }
  for (let k = 0; k < 19; k++) {
    const x = -2 - k * 2;
    m.line(
      [
        [x, 0, -6],
        [x, 0, 6],
      ],
      edge,
      0.85,
      0.17,
    );
  }
  // Main display and a fictional route map.
  m.box([-0.476, 0.778, 0], [0.062, 0.249, 0.405], steel, 0.022, [0, 0, 0.1]);
  const display = (u: number, v: number): P => [
    -0.427 - 0.019 * (v - 0.5),
    0.675 + 0.21 * v,
    0.184 - 0.368 * u,
  ];
  m.surface(display, 18, 10, glass, 1, 0.51);
  for (const t of [0, 1]) {
    m.path((u) => display(u, t), 8, neon, 1.9);
    m.path((u) => display(t, u), 8, neon, 1.9);
  }
  m.line(
    [
      [0.11, 0.21],
      [0.21, 0.43],
      [0.42, 0.43],
      [0.68, 0.785],
      [0.795, 0.785],
    ].map(([u, v]) => display(u, v)),
    glint,
    3,
  );
  for (const [u, v] of [
    [0.11, 0.21],
    [0.8, 0.79],
  ])
    m.path(
      (t) => display(u + 0.021 * cos(t * tau), v + 0.033 * sin(t * tau)),
      18,
      white,
      1.8,
    );
  for (let k = 0; k < 5; k++)
    m.line(
      [
        display(0.71 + 0.055 * k, 0.12),
        display(0.71 + 0.055 * k, 0.12 + 0.035 * k),
      ],
      edge,
      2.8,
    );
  for (let j = 0; j < 6; j++)
    m.line(
      [
        [-0.444, 0.601 - 0.01 * j, 0.163],
        [-0.444, 0.601 - 0.01 * j, -0.163],
      ],
      j === 0 ? glint : soft,
      1,
    );
  // Driver display and passenger data strip.
  m.box([-0.571, 0.885, 0.411], [0.102, 0.2, 0.468], black, 0.049);
  m.box([-0.588, 0.867, -0.422], [0.102, 0.134, 0.438], steel, 0.03);
  m.box([-0.531, 0.867, -0.422], [0.016, 0.113, 0.413], glass, 0.004);
  for (let j = 0; j < 3; j++) {
    m.path(
      (t) => [
        -0.517,
        0.855 + 0.017 * sin(9 * t + 1.6 * j) + 0.006 * cos(45 * t + j),
        -0.253 - 0.328 * t,
      ],
      64,
      [white, neon, edge][j],
      1.15,
    );
  }
  for (const z of [0.292, 0.529]) {
    const gauge = (t: number, r: number): P => [
      -0.506,
      0.881 + r * sin(t),
      z + r * cos(t),
    ];
    for (const r of [0.075, 0.079, 0.057]) {
      m.path(
        (u) => gauge(lerp(-0.64, PI + 0.64, u), r),
        52,
        r === 0.075 ? glint : edge,
        r === 0.075 ? 2 : 1,
      );
    }
    for (let i = 0; i < 32; i++) {
      const a = lerp(-0.64, PI + 0.64, i / 31);
      m.line(
        [gauge(a, 0.059), gauge(a, i % 4 ? 0.063 : 0.071)],
        i % 4 ? edge : white,
        i % 4 ? 1 : 2,
      );
    }
    m.line([gauge(0.91, 0), gauge(0.91, 0.054)], white, 2.7);
    m.path((u) => gauge(u * tau, 0.008), 12, neon, 1.8);
  }
  // Tilted, three-spoke steering wheel with an illuminated center hub.
  const steering = (t: number, r: number, h = 0): P => [
    -0.211 - 0.195 * r * sin(t) + h,
    0.69 + r * sin(t),
    0.405 + r * cos(t),
  ];
  m.torus([-0.211, 0.69, 0.405], 0.183, 0.022, leather, [0, PI / 2, 0.194], 64);
  for (const r of [0.169, 0.185, 0.198]) {
    m.path(
      (u) => steering(u * tau, r, 0.02),
      70,
      r === 0.169 ? glint : edge,
      1.4,
    );
  }
  for (let i = 0; i < 60; i++) {
    const t = (tau * i) / 60;
    m.line([steering(t, 0.166, 0.022), steering(t, 0.198, 0.022)], soft, 1);
  }
  for (const a of [PI + 0.02, -0.02, 1.5 * PI]) {
    const arm: PointFn = (u, v) =>
      steering(
        a + (v - 0.5) * lerp(0.92, 0.26, u),
        lerp(0.044, 0.167, u),
        0.018,
      );
    m.surface(arm, 7, 4, alloy, 2, 0.56);
    m.path((t) => arm(t, 1), 6, neon, 1.2);
  }
  for (const s of [-1, 1]) {
    for (let d = -1; d <= 1; d++) {
      m.box(
        [-0.178, 0.689 + d * 0.022, 0.405 + s * 0.116],
        [0.012, 0.017, 0.043],
        black,
        0.004,
      );
      m.line(
        [
          [-0.17, 0.689 + d * 0.022, 0.398 + s * 0.116],
          [-0.17, 0.689 + d * 0.022, 0.412 + s * 0.116],
        ],
        glint,
        1.75,
      );
    }
  }
  m.oval([-0.19, 0.69, 0.405], [0.041, 0.079, 0.087], black);
  m.path((t) => steering(t * tau, 0.056, 0.055), 36, neon, 1.5);
  m.line(
    [
      [-0.146, 0.703, 0.431],
      [-0.146, 0.668, 0.405],
      [-0.146, 0.703, 0.38],
    ],
    white,
    2.1,
  );
  m.box([-0.394, 0.459, 0.763], [0.082, 0.068, 0.147], black, 0.012);
  m.box([-0.349, 0.459, 0.763], [0.009, 0.043, 0.122], steel, 0.004);
  for (let i = 0; i < 8; i++) {
    const z = 0.713 + i * 0.014;
    m.line(
      [
        [-0.341, 0.451, z],
        [-0.341, 0.467, z],
      ],
      glint,
      1.65,
    );
  }
  m.line(
    [
      [-0.341, 0.427, 0.833],
      [-0.341, 0.427, 0.692],
    ],
    neon,
    2.1,
  );
  // Center console.
  m.box([0.066, 0.285, 0], [0.952, 0.272, 0.314], leather, 0.048);
  m.box([-0.244, 0.428, 0], [0.294, 0.022, 0.225], glass, 0.01);
  m.wheel([-0.222, 0.465, 0], 0.061, 0.06, alloy, 32, [0, 0, 0]);
  m.path(
    (t) => [-0.222 + 0.055 * sin(t * tau), 0.495, 0.055 * cos(t * tau)],
    44,
    neon,
    2.2,
  );
  for (const s of [-1, 1]) {
    m.line(
      [
        [-0.4, 0.549, 0.153 * s],
        [-0.286, 0.431, 0.158 * s],
        [0.467, 0.414, 0.158 * s],
      ],
      glint,
      1.7,
    );
    for (let k = 0; k < 5; k++)
      m.line(
        [
          [-0.341 + k * 0.047, 0.447, 0.081 * s],
          [-0.323 + k * 0.047, 0.447, 0.081 * s],
        ],
        neon,
        1.5,
      );
  }
}
export function interiors() {
  const cabin = new Model(),
    electronics = new Model(),
    seats = new Model();
  dash(cabin);
  for (const s of [-1, 1]) {
    seats.box(
      [0.309, 0.359, 0.438 * s],
      [0.564, 0.181, 0.557],
      mat.leather,
      0.084,
    );
    seats.box(
      [0.604, 0.683, 0.438 * s],
      [0.18, 0.688, 0.51],
      mat.leather,
      0.078,
      [0, 0, -0.175],
    );
    seats.box(
      [0.693, 1.05, 0.438 * s],
      [0.155, 0.223, 0.28],
      mat.leather,
      0.068,
      [0, 0, -0.12],
    );
    for (const j of [-1, 1]) {
      const z = 0.438 * s + 0.214 * j;
      seats.line(
        [
          [0.142, 0.44, z],
          [0.489, 0.453, z],
          [0.457, 0.56, z],
          [0.565, 0.964, z],
        ],
        edge,
        1.3,
      );
    }
  }
  const modules = anchors.map(([x, y, z], i) => {
    const m = new Model();
    const a = [
        0.182, 0.119, 0.136, 0.094, 0.144, 0.076, 0.072, 0.14, 0.133, 0.067,
      ][i],
      b = i === 3 ? 0.185 : a * 0.8;
    m.box([x, y, z], [a * 2, 0.095, b * 2], mat.steel, 0.017);
    m.box([x, y + 0.059, z], [a * 1.04, 0.03, b * 1.1], mat.ice, 0.01);
    for (const h of [-0.045, 0.046]) {
      m.line(
        [
          [-1, -1],
          [-1, 1],
          [1, 1],
          [1, -1],
          [-1, -1],
        ].map(([p, q]) => [x + p * a, y + h, z + q * b]),
        neon,
        1.65,
      );
    }
    for (let k = 0; k < 7; k++) {
      const dx = (k - 3) * a * 0.26;
      for (const s of [-1, 1])
        m.line(
          [
            [x + dx, y + 0.052, z + s * 0.43 * b],
            [x + dx, y + 0.052, z + s * b * 1.08],
            [x + dx, y - 0.019, z + s * b * 1.08],
          ],
          k % 2 ? neon : glint,
          1.4,
        );
    }
    return m.pack();
  });
  // Illustrative wiring harness. All routes belong to the fictional model.
  for (const [i, j] of [
    [0, 7],
    [1, 7],
    [7, 2],
    [2, 8],
    [8, 4],
    [2, 9],
    [2, 3],
    [5, 0],
    [6, 1],
    [3, 8],
  ]) {
    const [x, y, z] = anchors[i],
      [xx, yy, zz] = anchors[j];
    const path: P[] = [
      [x, y, z],
      [x, 0.314, z],
      [(x + xx) * 0.5, 0.314, z],
      [(x + xx) * 0.5, 0.314, zz],
      [xx, 0.314, zz],
      [xx, yy, zz],
    ];
    electronics.line(path, i === 8 || j === 8 ? 0x997bff : neon, 2.5, 0.91, i);
    electronics.line(
      path.map(([x, y, z]) => [x + 0.016, y + 0.006, z + 0.017]),
      glint,
      1,
      0.68,
      j,
    );
  }
  return {
    cabin: cabin.pack(),
    seats: seats.pack(),
    modules,
    harness: electronics.pack(),
  };
}
