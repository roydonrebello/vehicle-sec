import { Vector3, PerspectiveCamera } from "three";
import {
  abs,
  min,
  max,
  sqrt,
  bound,
  lerp,
  type Layer,
  type P,
} from "./geometry";

// Small depth-buffer renderer. The same real-time mesh runs with and without WebGL.
const palette = [
  [0x010713],
  [0x010615, 0x03122a, 0x032650, 0x08508c, 0x138ed4, 0x4bdfff, 0xe5ffff],
  [0x010615, 0x030e23, 0x061733, 0x062852, 0x074073, 0x0c6db3, 0x2cbaff],
  [0x01040b, 0x020814, 0x030b17, 0x061526, 0x0a1f39, 0x0c3654, 0x14608e],
  [0x020916, 0x082541, 0x195a88, 0x2da2eb, 0x5fdbff, 0xb2faff, 0xeaffff],
  [0x01030b, 0x01060c, 0x030b18, 0x051329, 0x082441, 0x145583, 0x2572b1],
  [0x030814, 0x061830, 0x102b49, 0x143f66, 0x1d6896, 0x2484bb, 0x45caff],
  [0x020a18, 0x051b35, 0x0d375c, 0x114674, 0x1e85bc, 0x4dbbea, 0xc7ffff],
  [0x0b3377, 0x1155b9, 0x018bea, 0x05c5f9, 0x4feeff, 0x82ffff, 0xeaffff],
];
const colors = new Uint32Array(4096);
palette.forEach((stops, k) => {
  for (let i = 0; i <= 255; i++) {
    const u = (i / 255) * (stops.length - 1),
      a = stops[Math.floor(u)],
      b = stops[Math.ceil(u)],
      t = u % 1;
    const component = (s: number) =>
      Math.round(lerp((a >> s) & 255, (b >> s) & 255, t));
    colors[k * 256 + i] =
      0xff000000 | (component(0) << 16) | (component(8) << 8) | component(16);
  }
});
const bell = (d: number, w: number) => {
  const f = 1 / (1 + w * d * d);
  return f * f;
};
export type Pose = { eye: P; target: P; lens: number };
export class Stage {
  width = 0;
  height = 0;
  cx = 0;
  cy = 0;
  unit = 1;
  focus = 0;
  time = 0;
  reduced = false;
  camera = new PerspectiveCamera();
  z = new Float32Array(0);
  pixels = new Uint32Array(0);
  private coords = new Float32Array(0);
  resize(w: number, h: number) {
    this.width = w;
    this.height = h;
    this.unit = w / 820;
    this.pixels = new Uint32Array(w * h);
    this.z = new Float32Array(w * h);
  }
  start(pose: Pose) {
    this.camera.position.set(...pose.eye);
    this.camera.lookAt(...pose.target);
    this.camera.updateMatrixWorld();
    this.cx = this.width * 0.5;
    this.cy = this.height * 0.5;
    this.focus = pose.lens * this.width;
    this.z.fill(0);
    this.pixels.fill(0);
  }
  point(p: P) {
    const v = new Vector3(...p).applyMatrix4(this.camera.matrixWorldInverse);
    const t = this.focus / max(0.001, -v.z);
    return [this.cx + v.x * t, this.cy - v.y * t, -v.z];
  }
  layer(
    layer: Layer,
    options: {
      ghost?: number;
      brightness?: number;
      edges?: number;
      glow?: boolean;
    } = {},
  ) {
    const { ghost, brightness = 1, edges = 1, glow = false } = options;
    const { v, tri, lines } = layer;
    const a = this.camera.matrixWorldInverse.elements;
    const w = this.width,
      h = this.height,
      foc = this.focus;
    if (this.coords.length < v.length) this.coords = new Float32Array(v.length);
    const out = this.coords;
    for (let i = 0, j = 0; i < v.length; i += 7, j += 4) {
      const x = v[i],
        y = v[i + 1],
        z = v[i + 2],
        X = x * a[0] + y * a[4] + z * a[8] + a[12],
        Y = x * a[1] + y * a[5] + z * a[9] + a[13],
        Z = -(x * a[2] + y * a[6] + z * a[10] + a[14]);
      if (Z < 0.042) {
        out[j + 2] = -1;
        continue;
      }
      const iz = 1 / Z;
      out[j] = this.cx + X * foc * iz;
      out[j + 1] = this.cy - Y * foc * iz;
      out[j + 2] = iz;
      const m = v[i + 6];
      if (!m || ghost !== undefined) continue;
      const nx = v[i + 3],
        ny = v[i + 4],
        nz = v[i + 5],
        norm = 1 / sqrt(X * X + Y * Y + Z * Z);
      const tx = nx * a[0] + ny * a[4] + nz * a[8],
        ty = nx * a[1] + ny * a[5] + nz * a[9],
        tz = nx * a[2] + ny * a[6] + nz * a[10];
      const dot = (tz * Z - tx * X - ty * Y) * norm;
      const rx = 2 * tx * dot + X * norm,
        ry = 2 * ty * dot + Y * norm;
      const rim = 1 - min(1, abs(dot)),
        grad = 0.086 + 0.13 * abs(ny) + 0.062 * abs(tx) + 0.07 * max(0, ty);
      const stripe =
        0.66 * bell(ry - 0.46 + rx * 0.15, 95) +
        0.41 * bell(ry + 0.55 - rx * 0.125, 135) +
        0.3 * bell(rx + 0.61 - ry * 0.3, 85) +
        0.27 * bell(rx - 0.44, 48);
      const luminosity =
        grad + 0.66 * rim * rim * rim + stripe + 0.15 * bell(ry - 0.85, 13);
      out[j + 3] =
        256 * m +
        bound((luminosity + (m === 8 ? 0.38 : 0)) * brightness) * 254.8;
    }
    if (ghost === undefined) {
      for (let i = 0; i < tri.length; i += 3) {
        let p = 4 * tri[i],
          q = 4 * tri[i + 1],
          r = 4 * tri[i + 2],
          t = 0;
        if (out[p + 2] < 0 || out[q + 2] < 0 || out[r + 2] < 0) continue;
        if (out[q + 1] < out[p + 1]) {
          t = p;
          p = q;
          q = t;
        }
        if (out[r + 1] < out[q + 1]) {
          t = q;
          q = r;
          r = t;
        }
        if (out[q + 1] < out[p + 1]) {
          t = p;
          p = q;
          q = t;
        }
        const y0 = out[p + 1],
          y1 = out[q + 1],
          y2 = out[r + 1];
        if (y2 < 0 || y0 >= h || y0 === y2) continue;
        const x0 = out[p],
          x1 = out[q],
          x2 = out[r];
        if ((x0 < 0 && x1 < 0 && x2 < 0) || (x0 >= w && x1 >= w && x2 >= w))
          continue;
        const z0 = out[p + 2],
          z1 = out[q + 2],
          z2 = out[r + 2],
          c0 = out[p + 3],
          c1 = out[q + 3],
          c2 = out[r + 3];
        const dy = 1 / (y2 - y0),
          dx = (x2 - x0) * dy,
          dz = (z2 - z0) * dy,
          dc = (c2 - c0) * dy;
        const gap = x1 - x0 - (y1 - y0) * dx;
        if (abs(gap) < 0.00001) continue;
        const zx = (z1 - z0 - (y1 - y0) * dz) / gap,
          cx = (c1 - c0 - (y1 - y0) * dc) / gap;
        const yEnd = min(h, Math.ceil(y2));
        for (let y = max(0, Math.ceil(y0)); y < yEnd; y++) {
          const start = x0 + (y - y0) * dx;
          const end =
            y < y1
              ? x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)
              : x1 + ((x2 - x1) * (y - y1)) / (y2 - y1);
          const low = max(0, Math.ceil(min(start, end))),
            high = min(w, Math.ceil(max(start, end)));
          let depth = z0 + dz * (y - y0) + zx * (low - start),
            shade = c0 + dc * (y - y0) + cx * (low - start);
          for (
            let pixel = low + w * y, stop = high + w * y;
            pixel < stop;
            pixel++
          ) {
            if (depth > this.z[pixel]) {
              this.z[pixel] = depth;
              this.pixels[pixel] = colors[shade | 0];
            }
            depth += zx;
            shade += cx;
          }
        }
      }
    }
    const size = max(0.86, this.unit);
    for (const t of lines) {
      const p = t.a * 4,
        q = t.b * 4;
      if (out[p + 2] < 0 || out[q + 2] < 0) continue;
      const alpha = t.alpha * (ghost ?? edges);
      this.line(
        out[p],
        out[p + 1],
        out[p + 2],
        out[q],
        out[q + 1],
        out[q + 2],
        glow ? 0x97ffff : t.c,
        t.width * size,
        alpha,
        ghost !== undefined,
      );
      if (t.route >= 0 && !this.reduced && ghost === undefined) {
        const k = (this.time * 0.00077 + t.route * 0.17) % 1;
        this.line(
          lerp(out[p], out[q], k),
          lerp(out[p + 1], out[q + 1], k),
          lerp(out[p + 2], out[q + 2], k),
          lerp(out[p], out[q], k) + 2,
          lerp(out[p + 1], out[q + 1], k) + 1,
          lerp(out[p + 2], out[q + 2], k),
          0xd5ffff,
          3.1 * size,
          1,
          true,
        );
      }
    }
  }
  line(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    col: number,
    width: number,
    alpha: number,
    ghost: boolean,
  ) {
    const w = this.width,
      h = this.height;
    if (
      max(x0, x1) < 0 ||
      max(y0, y1) < 0 ||
      min(x0, x1) >= w ||
      min(y0, y1) >= h
    )
      return;
    const swap = abs(y1 - y0) > abs(x1 - x0);
    if (swap) {
      let k = x0;
      x0 = y0;
      y0 = k;
      k = x1;
      x1 = y1;
      y1 = k;
    }
    if (x0 > x1) {
      let k = x0;
      x0 = x1;
      x1 = k;
      k = y0;
      y0 = y1;
      y1 = k;
      k = z0;
      z0 = z1;
      z1 = k;
    }
    const span = max(x1 - x0, 0.0001),
      dy = (y1 - y0) / span,
      dz = (z1 - z0) / span,
      radius = width * 0.5 * sqrt(1 + dy * dy);
    const end = min(swap ? h : w, Math.ceil(x1)),
      r = col >> 16,
      g = (col >> 8) & 255,
      b = col & 255;
    for (let x = max(0, Math.ceil(x0)); x < end; x++) {
      const center = y0 + dy * (x - x0),
        depth = z0 + (x - x0) * dz;
      const low = max(0, Math.ceil(center - radius - 0.5)),
        high = min(swap ? w : h, Math.floor(center + radius + 0.5) + 1);
      for (let y = low; y < high; y++) {
        const idx = swap ? x * w + y : y * w + x;
        if (!ghost && this.z[idx] > depth * 1.005 + depth * depth * 0.006)
          continue;
        const a = alpha * min(1, width, radius + 0.5 - abs(y - center));
        if (a <= 0) continue;
        const old = this.pixels[idx] || 0xff220f05,
          j = 1 - a;
        this.pixels[idx] =
          0xff000000 |
          ((r * a + (old & 255) * j) | 0) |
          (((g * a + ((old >> 8) & 255) * j) | 0) << 8) |
          (((b * a + ((old >> 16) & 255) * j) | 0) << 16);
      }
    }
  }
}
