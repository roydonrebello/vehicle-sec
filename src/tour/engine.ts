import { coupe } from "./coupe";
import { interiors, anchors, cabinAnchors } from "./interior";
import { Stage, type Pose } from "./raster";
import {
  abs,
  bound,
  cos,
  lerp,
  max,
  min,
  PI,
  sin,
  tau,
  type P,
} from "./geometry";

export type Mode = "home" | "exterior" | "cabin" | "systems";
export type Orbit = { yaw: number; tilt: number };
export type Scene = {
  mode: Mode;
  index: number;
  playing: boolean;
  hidden: boolean;
};
const { body, rims } = coupe();
const { cabin, seats, modules, harness } = interiors();
const shellPins: P[] = [
  [-1.4, 0.793, 0.13],
  [1.04, 1.17, -0.1],
  [0.15, 0.49, 0.917],
];
const sample: P[] = [];
for (const { v } of [body, rims])
  for (let i = 0; i < v.length; i += 7 * 13)
    sample.push([v[i], v[i + 1], v[i + 2]]);
const ease = (v: number) => {
  const t = bound(v);
  return t * t * (3 - 2 * t);
};
const mix = (u: P, v: P, t: number): P => [
  lerp(u[0], v[0], t),
  lerp(u[1], v[1], t),
  lerp(u[2], v[2], t),
];
const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  eye: mix(a.eye, b.eye, t),
  target: mix(a.target, b.target, t),
  lens: lerp(a.lens, b.lens, t),
});
const orbit = (yaw: number, tilt: number): Pose => ({
  eye: [7.8 * sin(yaw), 0.62 + 7.8 * Math.tan(tilt), 7.8 * cos(yaw)],
  target: [0, 0.62, 0],
  lens: 1.48,
});
type Marker = {
  button: HTMLButtonElement;
  line: SVGPolylineElement;
  label?: HTMLButtonElement;
  index: number;
  x: number;
  y: number;
  sx: number;
  sy: number;
  visible: boolean;
};

export class Viewer {
  private stage = new Stage();
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private frame?: ImageData;
  private glow = document.createElement("canvas");
  private scene: Scene;
  private orbit: Orbit;
  private yaw0 = 0;
  private tilt0 = 0;
  private pan = 0;
  private pitch = 0;
  private zoom = 1;
  private desired = 1;
  private focus: P = [0, 0, 0];
  private reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
    .matches;
  private entering = 0;
  private rear = 0;
  private flight: {
    rear: number;
    start: number;
    end: number;
    from: number;
    to: number;
    duration: number;
  } | null = null;
  private last = 0;
  private refresh = true;
  private onScreen = true;
  private start = performance.now();
  private raf = 0;
  private markers: Marker[] = [];
  private io: IntersectionObserver;
  private ro: ResizeObserver;

  constructor(
    private el: HTMLDivElement,
    scene: Scene,
    origin: Orbit,
  ) {
    this.scene = scene;
    this.canvas = el.querySelector("canvas")!;
    this.ctx = this.canvas.getContext("2d", { alpha: true })!;
    this.orbit = { ...origin };
    this.stage.reduced = this.reduced;
    this.cachePins();
    if (scene.mode === "cabin" || scene.mode === "systems")
      this.moveTo(scene.mode);
    this.io = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
      this.wake();
    });
    this.io.observe(el);
    this.ro = new ResizeObserver(() => {
      this.refresh = true;
      this.wake();
    });
    this.ro.observe(el);
    document.addEventListener("visibilitychange", this.wake);
    this.wake();
  }
  get angle() {
    return { ...this.orbit };
  }
  private cachePins() {
    const labels = this.el.querySelectorAll<HTMLButtonElement>("[data-label]");
    const lines = this.el.querySelectorAll<SVGPolylineElement>("polyline");
    this.markers = Array.from(
      this.el.querySelectorAll<HTMLButtonElement>("[data-point]"),
      (button, i) => ({
        button,
        line: lines[i],
        label: labels[i],
        index: Number(button.dataset.point),
        x: 0,
        y: 0,
        sx: 0,
        sy: 0,
        visible: true,
      }),
    );
  }
  update(next: Scene) {
    const prev = this.scene;
    this.scene = next;
    if (prev.mode !== next.mode) {
      this.cachePins();
      this.moveTo(next.mode);
    } else if (prev.index !== next.index) {
      this.pan = 0;
      this.pitch = 0;
      if (next.mode === "systems") this.desired = max(this.desired, 1.15);
    }
    if (!prev.playing && next.playing) this.start = performance.now() - 750;
    this.wake();
  }
  private moveTo(mode: Mode) {
    this.pan = 0;
    this.pitch = 0;
    this.zoom = this.desired = 1;
    this.focus = [0, 0, 0];
    this.yaw0 = this.orbit.yaw;
    this.tilt0 = this.orbit.tilt;
    const dest = mode === "cabin" ? 1 : mode === "systems" ? 0.34 : 0;
    const now = performance.now();
    this.flight = {
      rear: this.rear,
      start: now,
      end: mode === "systems" ? 0.684 : 0.247,
      from: this.entering,
      to: dest,
      duration: this.reduced
        ? 0
        : dest === 1
          ? 1310
          : this.entering > 0.6
            ? 1000
            : 620,
    };
  }
  reset() {
    this.pan = this.pitch = 0;
    this.zoom = this.desired = 1;
    this.orbit = {
      yaw: -0.81,
      tilt: this.scene.mode === "systems" ? 0.684 : 0.247,
    };
    this.wake();
  }
  scale(mult: number) {
    this.desired = bound(
      this.desired * mult,
      0.82,
      this.scene.mode === "systems" ? 2.8 : 1.8,
    );
    this.wake();
  }
  drag(dx: number, dy: number) {
    if (this.flight) return;
    if (this.scene.mode === "cabin") {
      this.pan = bound(this.pan + dx * 1.6, -0.91, 0.91);
      this.pitch = bound(this.pitch + dy * 1.5, -0.34, 0.3);
    } else {
      this.orbit.yaw -= dx * 5;
      this.orbit.tilt = bound(this.orbit.tilt + dy * 3, 0.05, 1.34);
    }
    this.wake();
  }
  dispose() {
    this.io.disconnect();
    this.ro.disconnect();
    document.removeEventListener("visibilitychange", this.wake);
    cancelAnimationFrame(this.raf);
  }
  private wake = () => {
    this.refresh = true;
    if (!this.raf) this.raf = requestAnimationFrame(this.draw);
  };
  private draw = (now: number) => {
    this.raf = 0;
    if (document.hidden || !this.onScreen || this.scene.hidden) return;
    const { mode, index, playing } = this.scene;
    const dt = bound(now - this.last, 0, 55);
    const motion = playing && mode === "home";
    const wires = mode === "systems" && !this.reduced;
    const gap = motion ? 32 : wires ? 64 : 0;
    if (!this.refresh && dt < gap && !this.flight) {
      this.raf = requestAnimationFrame(this.draw);
      return;
    }
    this.last = now;
    this.refresh = false;
    if (motion)
      this.orbit.yaw =
        (this.orbit.yaw +
          dt * 0.000154 * ease((now - this.start - 700) / 1300)) %
        tau;
    if (this.flight) {
      const { start, end, from, to, duration } = this.flight;
      const t = duration ? ease((now - start) / duration) : 1;
      this.entering = lerp(from, to, t);
      this.rear =
        to === 1
          ? lerp(this.flight.rear, 1, ease(t / 0.68))
          : lerp(this.flight.rear, 0, ease((t - 0.32) / 0.68));
      this.orbit.tilt = lerp(this.tilt0, end, t);
      if (to === 0.34)
        this.orbit.yaw =
          this.yaw0 +
          Math.atan2(sin(-0.81 - this.yaw0), cos(-0.81 - this.yaw0)) * t;
      if (t >= 1) this.flight = null;
    }
    const smooth = this.reduced ? 1 : 1 - Math.exp(-dt / 118);
    this.zoom = lerp(this.zoom, this.desired, smooth);
    const pt = (mode === "cabin" ? cabinAnchors : anchors)[index];
    const f =
      mode === "cabin"
        ? ([pt[0] + 0.5, pt[1] - 0.8, pt[2]] as P)
        : mode === "systems"
          ? ([pt[0], pt[1] - 0.62, pt[2]] as P)
          : ([0, 0, 0] as P);
    this.focus = mix(this.focus, f, smooth);
    const adjusting =
      abs(this.zoom - this.desired) > 0.003 ||
      this.focus.some((v, i) => abs(v - f[i]) > 0.002);
    const w = this.el.clientWidth,
      h = this.el.clientHeight;
    if (!w || !h) return;
    const moving = motion || this.flight || wires || adjusting;
    const width = Math.round(
        min(moving ? 1024 : 1560, w * min(2.3, max(1.45, devicePixelRatio))),
      ),
      height = Math.round((width * h) / w);
    if (
      this.canvas.width !== width ||
      this.canvas.height !== height ||
      !this.frame
    ) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.stage.resize(width, height);
      this.glow.width = Math.ceil(width / 5);
      this.glow.height = Math.ceil(height / 5);
      this.frame = new ImageData(
        new Uint8ClampedArray(this.stage.pixels.buffer),
        width,
        height,
      );
    }
    this.paint(now);
    this.place(w, h);
    this.el.dataset.ready = "true";
    this.el.dataset.moving = this.flight ? "true" : "false";
    if (moving) this.raf = requestAnimationFrame(this.draw);
  };
  // A continuous orbit to the rear glass, through the shell and into the front row.
  private paint(now: number) {
    const { stage: s, ctx, entering: q } = this;
    const { width: w, height: h } = s;
    const { yaw, tilt } = this.orbit;
    const around = this.rear,
      approach = ease((q - 0.39) / 0.61);
    const heading = yaw + Math.atan2(cos(yaw), sin(yaw)) * around;
    const elevation = lerp(tilt, 0.23, around) + 0.19 * sin(around * PI);
    const outside = orbit(heading, elevation);
    const strength = bound(0.29 + (this.zoom - 1) * 0.68, 0.16, 0.85);
    const cabinPose: Pose = {
      eye: [0.53, 1.084, 0.025],
      target: [
        -0.51,
        0.796 + this.pitch + this.focus[1] * strength,
        this.pan + this.focus[2] * strength,
      ],
      lens: 0.47 * min(1, (1.66 * h) / w),
    };
    const view = mixPose(outside, cabinPose, approach);
    s.time = now;
    s.start(view);
    if (approach < 1) {
      // Center and fit the actual projected silhouette, including the roof and wheels.
      let l = w,
        r = 0,
        t = h,
        b = 0;
      if (approach < 0.49) {
        for (const p of sample) {
          const [x, y] = s.point(p);
          l = min(l, x);
          r = max(r, x);
          t = min(t, y);
          b = max(b, y);
        }
        const fit = min(
          1.27,
          (w * 0.926) / (r - l),
          (h * (this.scene.mode === "home" ? 0.724 : 0.87)) / (b - t),
        );
        const amt = 1 - ease(approach / 0.49);
        s.focus *= lerp(1, fit, amt);
        s.cx += (w - l - r) * 0.5 * fit * amt;
        s.cy +=
          ((h - t - b) * 0.5 * fit +
            h * (this.scene.mode === "home" ? 0.007 : 0)) *
          amt;
      }
    }
    if (this.scene.mode === "systems") {
      const [x, y] = s.point([
        this.focus[0],
        0.62 + this.focus[1],
        this.focus[2],
      ]);
      const a = max(0, this.zoom - 1) * 1.36;
      s.cx = (s.cx - w * 0.5) * this.zoom + w * 0.5 - (x - w * 0.5) * a;
      s.cy = (s.cy - h * 0.5) * this.zoom + h * 0.5 - (y - h * 0.5) * a;
    }
    s.focus *= this.zoom;
    if (q < 0.105) {
      s.layer(body, { brightness: 0.913 });
      s.layer(rims);
    } else if (q < 0.55) {
      s.layer(rims, { brightness: 0.63, edges: 0.52 });
      s.layer(body, { ghost: lerp(0.9, 0.365, ease((q - 0.105) / 0.17)) });
      s.layer(harness);
      modules.forEach((mod, i) =>
        s.layer(
          mod,
          i === this.scene.index
            ? { glow: true, brightness: 1.36 }
            : { brightness: 0.82, edges: 0.74 },
        ),
      );
    } else {
      s.layer(cabin);
      if (q < 0.85) s.layer(seats);
      if (q < 0.8) {
        s.layer(rims, { brightness: 0.42, edges: 0.62 });
        s.layer(body, { ghost: 0.48 * (1 - ease((q - 0.59) / 0.21)) });
      }
    }
    ctx.putImageData(this.frame!, 0, 0);
    const blur = this.glow.getContext("2d")!;
    blur.clearRect(0, 0, this.glow.width, this.glow.height);
    blur.drawImage(this.canvas, 0, 0, this.glow.width, this.glow.height);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = q > 0.6 ? 0.18 : 0.235;
    ctx.drawImage(this.glow, 0, 0, w, h);
    ctx.restore();
    if (q < 0.61) {
      // Project the underbody light pools onto the ground plane.
      ctx.save();
      ctx.globalCompositeOperation = "destination-over";
      for (const [x, z] of [
        [-1.44, 1],
        [-1.44, -1],
        [1.44, 1],
        [1.44, -1],
        [0, 0.82],
        [0, -0.82],
      ]) {
        const [px, py, depth] = s.point([x, -0.035, z]);
        if (depth <= 0) continue;
        ctx.save();
        ctx.translate(px, py);
        const radius = s.focus / depth;
        ctx.scale(radius, radius * (0.1 + 0.4 * sin(tilt)));
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        gradient.addColorStop(0, "#02d3ffa3");
        gradient.addColorStop(0.32, "#036bf779");
        gradient.addColorStop(1, "#044dff00");
        ctx.fillStyle = gradient;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  private place(w: number, h: number) {
    const { mode } = this.scene,
      s = this.stage,
      pins = this.markers;
    const outside = mode === "home" || mode === "exterior";
    const coords = outside
      ? shellPins
      : mode === "cabin"
        ? cabinAnchors
        : anchors;
    const spacing = min(37, max(28, w / 18)),
      pad = spacing * 0.56;
    for (const p of pins) {
      const xyz = coords[p.index];
      const [x, y, depth] = s.point(
        outside && p.index === 2
          ? [xyz[0], xyz[1], Math.tanh(6 * cos(this.orbit.yaw)) * xyz[2]]
          : xyz,
      );
      p.sx = (x * w) / s.width;
      p.sy = (y * h) / s.height;
      p.x = bound(p.sx, pad, w - pad);
      p.y = bound(p.sy, pad, h - pad);
      p.visible = depth > 0 && p.sx >= 0 && p.sy >= 0 && p.sx <= w && p.sy <= h;
    }
    // Spread close controls in screen space while keeping a leader to the exact 3D point.
    if (!outside)
      for (let pass = 0; pass < 12; pass++)
        for (let i = 0; i < pins.length; i++)
          for (const b of pins.slice(i + 1)) {
            const a = pins[i];
            if (!a.visible || !b.visible) continue;
            const dx = b.x - a.x || 0.01,
              dy = b.y - a.y || 0.01,
              d = Math.hypot(dx, dy);
            if (d >= spacing) continue;
            const n = ((spacing - d) * 0.52) / d;
            a.x = bound(a.x - dx * n, pad, w - pad);
            b.x = bound(b.x + dx * n, pad, w - pad);
            a.y = bound(a.y - dy * n, pad, h - pad);
            b.y = bound(b.y + dy * n, pad, h - pad);
          }
    const tag = (x: number, y: number) => (x / w) * 100 + "," + (y / h) * 100;
    for (const p of pins) {
      const set = (el: HTMLElement, x: number, y: number) => {
        el.style.transform =
          "translate(" +
          x.toFixed(2) +
          "px," +
          y.toFixed(2) +
          "px) translate(-50%,-50%)";
      };
      set(p.button, p.x, p.y);
      p.button.hidden = !p.visible;
      let end = tag(p.x, p.y);
      if (p.label) {
        const left = pins[0].sx < pins[1].sx ? 0 : 1;
        const tx =
            (p.index === 2 ? 0.766 : p.index === left ? 0.205 : 0.805) * w,
          ty = (p.index === 2 ? 0.883 : 0.096) * h;
        set(p.label, tx, ty);
        end =
          tag(p.x, lerp(p.y, ty, 0.62)) +
          " " +
          tag(lerp(p.x, tx, 0.67), ty) +
          " " +
          tag(tx, ty);
        p.label.hidden = false;
      }
      p.line.setAttribute(
        "points",
        p.visible ? tag(p.sx, p.sy) + " " + end : "",
      );
    }
  }
}
