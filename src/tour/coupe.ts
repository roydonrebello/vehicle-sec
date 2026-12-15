import {
  Model,
  mat,
  ink,
  bound,
  lerp,
  curve,
  abs,
  sin,
  cos,
  PI,
  tau,
  sqrt,
  type P,
  type PointFn,
} from "./geometry";
const belt = [
  [-2.28, 0.532],
  [-2.1, 0.662],
  [-1.8, 0.795],
  [-1.44, 0.873],
  [-1.17, 0.862],
  [-0.86, 0.828],
  [-0.5, 0.808],
  [0.25, 0.81],
  [0.9, 0.854],
  [1.43, 0.92],
  [1.8, 0.904],
  [2.16, 0.848],
  [2.26, 0.81],
];
const width = [
  [-2.28, 0.793],
  [-2.14, 0.896],
  [-1.83, 0.973],
  [-1.45, 0.997],
  [-1, 0.964],
  [-0.35, 0.94],
  [0.54, 0.952],
  [1.31, 1.02],
  [1.65, 1.016],
  [2, 0.962],
  [2.26, 0.84],
];
const roof = [
  [-2.28, 0.543],
  [-2.14, 0.614],
  [-1.8, 0.692],
  [-1.25, 0.775],
  [-0.98, 0.822],
  [-0.84, 0.877],
  [-0.51, 1.084],
  [-0.16, 1.26],
  [0.1, 1.319],
  [0.46, 1.335],
  [0.82, 1.308],
  [1.18, 1.208],
  [1.65, 1.02],
  [1.99, 0.913],
  [2.2, 0.91],
  [2.26, 0.89],
];
const sill = (x: number) => 0.128 + 0.016 * x * x;
const arch = (x: number) => {
  const d = abs(abs(x) - 1.424);
  return d < 0.431 ? 0.38 + sqrt(0.431 ** 2 - d * d) : sill(x);
};
function outer(x: number, t: number, s: number): P {
  const w = curve(width, x),
    b = curve(belt, x),
    base = arch(x);
  const y = lerp(base, b, t),
    h = bound((y - sill(x)) / (b - sill(x)));
  const offset = curve(
    [
      [0, -0.041],
      [0.06, -0.01],
      [0.13, -0.035],
      [0.4, -0.05],
      [0.63, -0.018],
      [0.84, 0.001],
      [0.955, -0.003],
      [1, -0.029],
    ],
    h,
  );
  const ripple = bound((abs(abs(x) - 1.424) - 0.36) * 5);
  return [
    x,
    y,
    s * (w + offset * (0.48 + 0.52 * ripple) + 0.011 * sin(PI * t)),
  ];
}
// Continuous cross-sections from the centerline over the hood, glasshouse and fenders.
function top(x: number, u: number, s: number): P {
  const height = curve(roof, x),
    b = curve(belt, x),
    w = curve(width, x);
  const rise = bound((height - b + 0.016) / 0.3),
    edge = outer(x, 1, s)[2] * s;
  const broad = height * (1 - u * u * 0.039);
  const raised = curve(
    [
      [0, height],
      [0.41, height - 0.012],
      [0.6, height - 0.029],
      [0.69, height - 0.067],
      [0.77, lerp(height, b, 0.42)],
      [0.88, b + 0.036],
      [0.95, b + 0.019],
      [1, b],
    ],
    u,
  );
  const flat =
    lerp(broad, b, bound((u - 0.5) * 2) ** 1.35) +
    (0.037 + 0.018 * sin(x * 3)) * sin(PI * bound((u - 0.52) * 2.1)) ** 3;
  const px = x - 0.112 * u * u * bound((x + 1.18) * 2) * bound((1.88 - x) * 2);
  return [px, lerp(flat, raised, rise), s * lerp(0.97 * w, edge, u) * u];
}
const lx = -2.28,
  rx = 2.26;
function shell(car: Model, s: number) {
  const f: PointFn = (u, v) => top(lerp(lx, rx, u), v, s);
  car.surface(f, 108, 26, mat.body, 2, 0.49, true);
  const g: PointFn = (u, v) => outer(lerp(lx, rx, u), v, s);
  // Split around the wheel openings so the sill ends precisely at each arch.
  const segments = [lx, -1.855, -0.993, 0.993, 1.855, rx];
  for (let j = 0; j < 5; j++) {
    const left = segments[j],
      right = segments[j + 1];
    const fn: PointFn = (u, v) => {
      const t = j % 2 ? 0.5 - 0.5 * cos(u * PI) : u;
      let x = lerp(left, right, t);
      if (t === 0 && j > 0) x += 0.00001;
      if (t === 1 && j < 4) x -= 0.00001;
      return outer(x, v, s);
    };
    car.surface(
      fn,
      j === 2 ? 48 : j % 2 ? 32 : 12,
      16,
      mat.body,
      2,
      0.62,
      true,
    );
    car.path((u) => fn(u, 0), 40, ink.glint, 1, 0.85);
  }
  car.path((u) => g(u, 1), 104, ink.glint, 1.35, 0.87);
  car.path((u) => g(u, 0.886), 104, ink.soft, 1.2, 0.68);
  for (const v of [0.46, 0.53, 0.88])
    car.path(
      (u) => f(0.03 + 0.29 * u, v - 0.12 * u),
      40,
      v === 0.53 ? ink.glint : ink.edge,
      v === 0.53 ? 1.35 : 0.95,
      0.76,
    );
  // Flush glazing and C pillars sit slightly above the coachwork.
  function glaze(fn: PointFn, nu: number, nv: number) {
    const glass: PointFn = (u, v) => {
      const p = fn(u, v);
      p[1] += 0.008;
      p[2] += s * 0.009;
      return p;
    };
    car.surface(glass, nu, nv, mat.glass, 3, 0.34);
    for (const side of [0, 1]) {
      car.path((t) => glass(t, side), nu, ink.glint, 1, 0.83);
      car.path((t) => glass(side, t), nv, ink.edge, 1.1, 0.84);
    }
  }
  glaze(
    (u, v) =>
      top(
        lerp(-0.85 + 0.05 * v * v, -0.105 - 0.006 * v * v, u),
        v * lerp(0.813, 0.657, u),
        s,
      ),
    24,
    21,
  );
  glaze(
    (u, v) =>
      top(
        lerp(0.843 + 0.011 * v, 1.762 - 0.12 * v * v, u),
        v * lerp(0.63, 0.74, u),
        s,
      ),
    30,
    21,
  );
  const win: PointFn = (u, v) => {
    const x = lerp(-0.712, 1.505, u);
    const t = curve(
      [
        [0, 0.862],
        [0.17, 0.774],
        [0.335, 0.71],
        [0.56, 0.7],
        [0.74, 0.718],
        [0.9, 0.792],
        [1, 0.86],
      ],
      u,
    );
    return top(x, lerp(t, 0.87, v), s);
  };
  glaze(win, 54, 9);
  for (const u of [0.62, 0.635])
    car.path(
      (v) => win(u, v).map((c, j) => (j === 2 ? c + s * 0.021 : c)) as P,
      14,
      ink.shadow,
      3,
    );
  const seam = [
    [-0.738, 0.991],
    [-0.77, 0.83],
    [-0.8, 0.59],
    [-0.786, 0.24],
    [-0.69, 0.119],
    [-0.42, 0.113],
    [0.592, 0.112],
    [0.733, 0.21],
    [0.768, 0.52],
    [0.765, 0.94],
    [0.761, 0.997],
  ];
  for (const [off, col, wt] of [
    [0, ink.shadow, 3],
    [0.006, ink.edge, 1],
  ]) {
    car.line(
      seam.map(([x, t]) => {
        const p = outer(x + off, t, s);
        p[2] += 0.009 * s;
        return p;
      }),
      col,
      wt,
    );
  }
  car.path(
    (t) => outer(lerp(-0.982, 0.993, t), 0.065 + 0.06 * t, s),
    36,
    ink.glint,
    1.6,
  );
  car.path(
    (t) => outer(lerp(-0.977, 0.993, t), 0.109 + 0.1 * t, s),
    36,
    ink.edge,
    0.9,
  );
  car.box([0.514, 0.737, 0.957 * s], [0.174, 0.031, 0.019], mat.black, 0.008);
  car.line(
    [
      [0.444, 0.742, 0.969 * s],
      [0.583, 0.742, 0.974 * s],
    ],
    ink.glint,
    1.7,
  );
  car.oval([-0.549, 0.933, 1.01 * s], [0.134, 0.054, 0.117], mat.body);
  car.oval([-0.592, 0.89, 0.92 * s], [0.068, 0.055, 0.127], mat.black);
  car.path(
    (t) => [
      -0.55 + 0.129 * cos(t * PI),
      0.931 + 0.01 * cos(t * PI),
      s * (1.01 + 0.119 * sin(t * PI)),
    ],
    24,
    ink.glint,
    1.25,
  );
}
function fascia(car: Model, s: number, front: boolean) {
  const x = front ? lx : rx,
    sign = front ? -1 : 1;
  const face: PointFn = (u, v) => {
    const p = top(x, u, s),
      q = outer(x, v, s);
    return [
      x +
        sign *
          (0.058 * sin(PI * v) +
            0.045 * (1 - u * u) +
            0.019 * cos(2 * PI * v)) *
          (1 - 0.96 * u ** 4) *
          (1 - v ** 6),
      lerp(q[1], p[1], v ** 7),
      lerp(q[2] * u, p[2], v ** 7),
    ];
  };
  car.surface(face, 26, 16, mat.body, 2, 0.46, true);
  const skin = (u: number, v: number, d = 0.008): P => {
    const p = face(u, v);
    p[0] += d * sign;
    return p;
  };
  if (front) {
    const mouth: PointFn = (u, v) =>
      skin(u * lerp(0.617, 0.49, v), 0.041 + v * 0.659, 0.018);
    car.surface(mouth, 21, 9, mat.black, 1, 0.18, true);
    car.path((t) => mouth(t, 1), 32, ink.edge, 1.2);
    car.path((t) => mouth(1, t), 12, ink.glint, 1.4);
    const scoop: PointFn = (u, v) =>
      skin(
        lerp(0.726 - 0.131 * v, 0.99 - 0.056 * v, u),
        0.073 + v * (0.62 + 0.046 * u),
        0.011,
      );
    car.surface(scoop, 10, 8, mat.black, 2, 0.18);
    for (const i of [0.2, 0.38, 0.57, 0.77])
      car.path((t) => scoop(t, i), 12, ink.soft, 1.4);
    car.path((t) => scoop(0, t), 16, ink.edge, 1.7);
    const lamp: PointFn = (u, v) => {
      const p = top(
        lerp(lx, -2.16, u ** 2) + v * 0.032,
        lerp(0.34, 0.94, u) - 0.053 * v,
        s,
      );
      p[1] += 0.012 + v * 0.017;
      p[0] -= 0.022 * v;
      return p;
    };
    car.surface(lamp, 24, 5, mat.black);
    car.path((t) => lamp(t, 0.19), 34, ink.neon, 9, 0.37);
    for (const n of [0, 0.83])
      car.path((t) => lamp(t, n), 34, ink.white, n === 0 ? 3.9 : 1.4);
    for (let k = 0; k < 5; k++)
      car.path((t) => lamp(0.365 + k * 0.114, t * 0.75), 4, ink.glint, 2.6);
    car.path(
      (t) => skin(0.34 + 0.64 * t, 0.875 + 0.081 * t, 0.035),
      25,
      ink.neon,
      2.1,
    );
    car.path((t) => skin(0.961, 0.954 - 0.259 * t, 0.04), 8, ink.neon, 2);
  } else {
    car.surface((u, v) => skin(u, 0.594 + 0.253 * v, 0.01), 26, 5, mat.black);
    car.path(
      (t) => skin(t, 0.765 + 0.026 * sin(t * PI), 0.019),
      28,
      0x2383ff,
      4,
    );
    car.path(
      (t) => skin(t, 0.787 + 0.026 * sin(t * PI), 0.019),
      28,
      ink.glint,
      1.8,
    );
    car.path(
      (t) => skin(0.5 + 0.47 * t, 0.66 + 0.038 * t, 0.021),
      18,
      0x568dff,
      2,
    );
    car.surface(
      (u, v) => skin(u * (0.82 - 0.161 * v), v * 0.29, 0.012),
      28,
      8,
      mat.black,
      2,
      0.27,
    );
    for (let k = 0; k < 6; k++)
      car.path((t) => skin(0.1 + k * 0.108, t * 0.23, 0.032), 6, ink.edge, 1);
  }
  car.path((t) => skin(t, 0.002, 0.026), 40, ink.neon, 2.1);
  const corner: PointFn = (u, v) => {
    const p = skin(1, v, 0),
      q = outer(x, v, s);
    return [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)];
  };
  car.surface(corner, 3, 16, mat.body);
}
function wheels(car: Model, s: number, x: number) {
  const z = x > 0 ? 1.008 : 0.988,
    y = 0.38;
  car.wheel([x, y, (z - 0.14) * s], 0.381, 0.255, mat.tire, 52);
  car.torus([x, y, (z - 0.035) * s], 0.341, 0.041, mat.tire);
  car.wheel([x, y, (z + 0.005) * s], 0.309, 0.016, mat.black);
  const ring = (r: number, h: number, t: number): P => [
    x + r * cos(t),
    y + r * sin(t),
    s * (z + h),
  ];
  for (const [r, w, c] of [
    [0.377, 1, ink.edge],
    [0.36, 0.8, ink.soft],
    [0.321, 1.4, ink.edge],
    [0.305, 1.5, ink.glint],
    [0.288, 0.9, ink.neon],
    [0.237, 1, ink.soft],
    [0.2, 0.65, ink.edge],
    [0.074, 1, ink.glint],
    [0.052, 1.4, ink.edge],
  ]) {
    car.path((t) => ring(r, 0.018, t * tau), 68, c, w, 0.94);
  }
  for (let i = 0; i < 44; i++)
    car.line(
      [
        ring(0.367, 0.014, (i * tau) / 44),
        ring(0.38, -0.012, (i * tau) / 44 + 0.008),
        ring(0.383, -0.148, (i * tau) / 44 + 0.049),
      ],
      ink.soft,
      0.7,
      0.7,
    );
  for (let i = 0; i < 10; i++) {
    const t = (i * tau) / 10;
    const spoke: PointFn = (u, v) =>
      ring(
        0.06 + 0.235 * u,
        0.026 + 0.018 * u + 0.01 * sin(v * PI),
        t + u * 0.26 + v * lerp(0.29, 0.075, u),
      );
    car.surface(spoke, 7, 3, mat.alloy);
    car.path((t) => spoke(t, 0.16), 10, ink.glint, 1.14);
    car.path((t) => spoke(t, 1), 10, ink.edge, 0.9);
    car.path(
      (u) => ring(0.086 + 0.211 * u, 0.037, t + 0.205 + 0.32 * u),
      9,
      ink.edge,
      1.1,
    );
    car.line([ring(0.195, 0.02, t), ring(0.24, 0.02, t)], ink.soft, 1);
  }
  car.wheel([x, y, (z + 0.027) * s], 0.061, 0.016, mat.steel, 16);
  car.path((t) => ring(0.031, 0.04, t * tau), 16, ink.glint, 1.6);
}
export function coupe() {
  const body = new Model(),
    rims = new Model();
  for (const s of [-1, 1]) {
    shell(body, s);
    fascia(body, s, true);
    fascia(body, s, false);
    for (const x of [-1.424, 1.424]) wheels(rims, s, x);
  }
  body.box([0, 0.16, 0], [3.23, 0.09, 1.45], mat.black);
  return { body: body.pack(), rims: rims.pack() };
}
