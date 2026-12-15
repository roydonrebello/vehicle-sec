import {
  BufferGeometry,
  Matrix4,
  Vector3,
  Euler,
  BoxGeometry,
  CylinderGeometry,
  TorusGeometry,
  SphereGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export type P = [number, number, number];
export type PointFn = (a: number, b: number) => P;
export const tau = Math.PI * 2;
export const { sin, cos, abs, sqrt, min, max, PI } = Math;
export const lerp = (a: number, b: number, t: number) => a + t * (b - a);
export const bound = (x: number, l = 0, h = 1) => max(l, min(h, x));
export function curve(k: number[][], x: number) {
  const i = k.findIndex(([a]) => a >= x);
  if (i === -1) return k[k.length - 1][1];
  if (i === 0) return k[0][1];
  const p = k[i - 1],
    q = k[i],
    r = k[max(0, i - 2)],
    s = k[min(k.length - 1, i + 1)],
    len = q[0] - p[0],
    t = (x - p[0]) / len;
  return (
    lerp(p[1], q[1], t * t * (3 - 2 * t)) +
    len *
      t *
      (1 - t) *
      (((1 - t) * (q[1] - r[1])) / (q[0] - r[0]) -
        (t * (s[1] - p[1])) / (s[0] - p[0]))
  );
}
export const mat = {
  body: 1,
  glass: 2,
  tire: 3,
  alloy: 4,
  black: 5,
  leather: 6,
  steel: 7,
  ice: 8,
};
export const ink = {
  edge: 0x149fe6,
  soft: 0x125385,
  glint: 0x60edff,
  neon: 0x09caff,
  white: 0xe4ffff,
  shadow: 0x031326,
};
export type Wire = {
  a: number;
  b: number;
  c: number;
  width: number;
  alpha: number;
  route: number;
};
export class Model {
  coords: number[] = [];
  faces: number[] = [];
  lines: Wire[] = [];
  vertex(p: P, n: P = [0, 0, 0], m = 0) {
    const i = this.coords.length / 7;
    this.coords.push(...p, ...n, m);
    return i;
  }
  link(a: number, b: number, c: number, width = 1, alpha = 1, route = -1) {
    this.lines.push({ a, b, c, width, alpha, route });
  }
  line(points: P[], color = ink.edge, width = 1, alpha = 1, route = -1) {
    let prev = -1;
    for (const p of points) {
      const v = this.vertex(p);
      if (prev !== -1) this.link(prev, v, color, width, alpha, route);
      prev = v;
    }
  }
  path(fn: (u: number) => P, n: number, col = ink.edge, w = 1, a = 1) {
    this.line(
      Array.from({ length: n + 1 }, (_, i) => fn(i / n)),
      col,
      w,
      a,
    );
  }
  // A ruled mesh with shared vertices, smooth normals and independent visible isolines.
  surface(
    f: PointFn,
    nu: number,
    nv: number,
    m: number,
    wire = 0,
    alpha = 0.48,
    triangle = false,
  ) {
    const at = (i: number, j: number) => i * (nv + 1) + j,
      base = this.coords.length / 7,
      vs: Vector3[] = [];
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) vs.push(new Vector3(...f(i / nu, j / nv)));
    const a = new Vector3(),
      b = new Vector3();
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const idx = at(i, j),
          p = idx + base;
        a.subVectors(vs[at(min(i + 1, nu), j)], vs[at(max(i - 1, 0), j)]);
        b.subVectors(vs[at(i, min(j + 1, nv))], vs[at(i, max(j - 1, 0))]);
        a.cross(b).normalize();
        this.vertex(vs[idx].toArray(), a.toArray(), m);
        if (i && j) {
          this.faces.push(p - nv - 2, p - 1, p, p - nv - 2, p, p - nv - 1);
        }
        if (wire) {
          if (i && j % wire === 0)
            this.link(p - nv - 1, p, ink.edge, 0.79, alpha);
          if (j && i % wire === 0) this.link(p - 1, p, ink.edge, 0.79, alpha);
          if (triangle && i && j && i % wire === 0 && j % wire === 0)
            this.link(p - (nv + 2) * wire, p, 0x0775ba, 0.63, alpha * 0.68);
        }
      }
  }
  add(
    g: BufferGeometry,
    m: number,
    xyz: P,
    rot: P = [0, 0, 0],
    scale: P = [1, 1, 1],
  ) {
    const mx = new Matrix4()
      .makeRotationFromEuler(new Euler(...rot))
      .scale(new Vector3(...scale))
      .setPosition(...xyz);
    g.applyMatrix4(mx);
    const p = g.getAttribute("position"),
      n = g.getAttribute("normal"),
      start = this.coords.length / 7;
    for (let i = 0; i < p.count; i++)
      this.coords.push(
        p.getX(i),
        p.getY(i),
        p.getZ(i),
        n.getX(i),
        n.getY(i),
        n.getZ(i),
        m,
      );
    if (g.index)
      for (let i = 0; i < g.index.count; i++)
        this.faces.push(start + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) this.faces.push(start + i);
    g.dispose();
  }
  box(xyz: P, dim: P, m: number, radius = 0, rot: P = [0, 0, 0]) {
    this.add(
      radius
        ? new RoundedBoxGeometry(...dim, 1, radius)
        : new BoxGeometry(...dim),
      m,
      xyz,
      rot,
    );
  }
  wheel(
    xyz: P,
    r: number,
    depth: number,
    m: number,
    n = 44,
    rot: P = [PI / 2, 0, 0],
  ) {
    this.add(new CylinderGeometry(r, r, depth, n), m, xyz, rot);
  }
  torus(
    xyz: P,
    r: number,
    tube: number,
    m: number,
    rot: P = [0, 0, 0],
    n = 52,
  ) {
    this.add(new TorusGeometry(r, tube, 8, n), m, xyz, rot);
  }
  oval(xyz: P, size: P, m: number) {
    this.add(new SphereGeometry(1, 20, 10), m, xyz, [0, 0, 0], size);
  }
  pack() {
    return {
      v: new Float32Array(this.coords),
      tri: new Uint32Array(this.faces),
      lines: this.lines,
    };
  }
}
export type Layer = ReturnType<Model["pack"]>;
