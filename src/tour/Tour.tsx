"use client";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Activity,
  ArrowRight,
  CarFront,
  CircuitBoard,
  Cpu,
  Gauge,
  Move,
  Network,
  Pause,
  Play,
  Radio,
  Rotate3d,
  RotateCcw,
  Scan,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { parts } from "../vehicle";
import { getLesson } from "../data/curriculum";
import type { Scene, Mode, Viewer, Orbit } from "./engine";

const initial = { yaw: -0.81, tilt: 0.247 };
const outside = [
  { name: "Engine ECU", system: 0, icon: Cpu },
  { name: "Telematics", system: 4, icon: Radio },
  { name: "CAN bus", system: 7, icon: Network },
];
const inside = [
  {
    name: "Center display",
    system: 3,
    description:
      "This screen brings navigation, audio and guest settings together. The map shows how the driver sees route information from the infotainment unit.",
  },
  {
    name: "Steering wheel",
    system: 7,
    description:
      "Buttons on the wheel let the driver change settings without reaching for the screen. In this model, a controller shares button events over the CAN network.",
  },
  {
    name: "Instrument cluster",
    system: 0,
    description:
      "The gauges display vehicle speed and engine speed. The engine controller supplies the readings for the tachometer.",
  },
  {
    name: "Console dial",
    system: 1,
    description:
      "The rotary dial selects a cabin lighting level. The body control module turns this choice into a request for the cabin lights.",
  },
  {
    name: "Rear-view mirror",
    system: 5,
    description:
      "A light sensor in the mirror assembly detects glare from behind. The mirror uses the reading to adjust its tint.",
  },
  {
    name: "Passenger display",
    system: 8,
    description:
      "This passenger screen shows selected vehicle data. In this model the infotainment unit sends display updates through an Ethernet switch.",
  },
  {
    name: "Ambient lighting",
    system: 6,
    description:
      "The light strip in the passenger door changes brightness when the body controller sends a request. The lamp driver converts this request into light.",
  },
  {
    name: "Service port",
    system: 9,
    description:
      "Below the driver’s side of the dashboard is a diagnostic connector. It gives an approved service tool a way to communicate with vehicle controllers.",
  },
];
const systems = parts.map(([name], system) => ({ name, system }));
const itemsFor = (mode: Mode) =>
  mode === "cabin" ? inside : mode === "systems" ? systems : outside;
const views = [
  { id: "exterior", name: "Exterior", icon: CarFront },
  { id: "cabin", name: "Cabin", icon: Gauge },
  { id: "systems", name: "Systems", icon: CircuitBoard },
] as const;
const count = (i: number) => String(i + 1).padStart(2, "0");
type Pick = { mode: Mode; index: number };
type Open = { start: Pick; from: Orbit };
type SurfaceProps = Scene & {
  origin: Orbit;
  enter: (part: number | undefined, orbit: Orbit) => void;
  select: (id: number) => void;
  play?: (on: boolean) => void;
};
function Surface({ origin, enter, select, play, ...scene }: SurfaceProps) {
  const root = useRef<HTMLDivElement>(null),
    viewer = useRef<Viewer | null>(null),
    latest = useRef(scene);
  const { mode, index, playing, hidden } = scene,
    home = mode === "home",
    shell = home || mode === "exterior",
    list = itemsFor(mode);
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    drag: boolean;
  } | null>(null);
  const [error, fail] = useState(false);
  useEffect(() => {
    let done = false;
    import("./engine")
      .then(({ Viewer }) => {
        if (done || !root.current) return;
        viewer.current = new Viewer(root.current, latest.current, origin);
      })
      .catch(() => {
        if (!done) fail(true);
      });
    return () => {
      done = true;
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [origin]);
  useEffect(() => {
    latest.current = { mode, index, playing, hidden };
    viewer.current?.update(latest.current);
  }, [mode, index, playing, hidden]);
  function rotate(dx: number, dy: number) {
    play?.(false);
    viewer.current?.drag(dx, dy);
  }
  function start(e: ReactPointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    pointer.current = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      drag: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: ReactPointerEvent<HTMLDivElement>) {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (!p.drag && Math.hypot(dx, dy) < 5) return;
    p.x = e.clientX;
    p.y = e.clientY;
    p.drag = true;
    rotate(dx / e.currentTarget.clientWidth, dy / e.currentTarget.clientWidth);
  }
  function tap(i?: number) {
    enter(i, viewer.current?.angle ?? origin);
  }
  return (
    <div className={"vt-scene vt-" + mode} ref={root}>
      {shell && <div className="vt-floor" aria-hidden />}
      <div
        className="vt-camera"
        tabIndex={0}
        role={shell ? "button" : "group"}
        aria-label={
          shell
            ? "Enter vehicle in 3D. Drag or use arrow keys to rotate."
            : mode === "cabin"
              ? "Cabin. Drag or use arrow keys to look around."
              : "Vehicle systems. Drag or use arrow keys to rotate."
        }
        onPointerDown={start}
        onPointerMove={move}
        onPointerCancel={() => (pointer.current = null)}
        onClick={(e) => {
          if (shell && (e.detail === 0 || !pointer.current?.drag)) tap();
        }}
        onKeyDown={(e) => {
          if (shell && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            tap();
            return;
          }
          const offsets: Record<string, [number, number]> = {
            ArrowLeft: [-0.06, 0],
            ArrowRight: [0.06, 0],
            ArrowUp: [0, -0.05],
            ArrowDown: [0, 0.05],
          };
          if (offsets[e.key]) {
            e.preventDefault();
            rotate(...offsets[e.key]);
          }
        }}
      >
        {shell && <div className="vt-poster" aria-hidden="true" />}
        <canvas aria-hidden="true" />
      </div>
      <div className="vt-pins">
        <svg
          className="vt-leads"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {list.map(({ name }) => (
            <polyline key={name} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {list.map(({ name, system }, i) => (
          <button
            key={name}
            data-point={i}
            className="vt-dot"
            aria-label={shell ? "Inspect " + name : name}
            title={name}
            aria-pressed={shell ? undefined : i === index}
            onClick={() => (shell ? tap(system) : select(i))}
          >
            <span>{!shell && count(i)}</span>
          </button>
        ))}
        {shell &&
          outside.map(({ name, system, icon: Icon }) => (
            <button
              key={name}
              data-label
              className="vt-label"
              onClick={() => tap(system)}
            >
              <Icon size={16} />
              {name}
            </button>
          ))}
      </div>
      {error && (
        <a className="vt-fallback" href="#explorer">
          Open the vehicle diagram <ArrowRight size={16} />
        </a>
      )}
      {home ? (
        <div className="vt-actions">
          <span>
            <Rotate3d size={17} /> Drag to rotate
          </span>
          <button className="vt-enter" onClick={() => tap()}>
            <Scan size={17} />
            Enter vehicle
            <ArrowRight size={15} />
          </button>
          <button
            className="vt-square"
            title={playing ? "Pause rotation" : "Start rotation"}
            aria-label={playing ? "Pause rotation" : "Start rotation"}
            onClick={() => play?.(!playing)}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <button
            className="vt-square"
            title="Reset view"
            aria-label="Reset view"
            onClick={() => {
              play?.(false);
              viewer.current?.reset();
            }}
          >
            <RotateCcw />
          </button>
        </div>
      ) : (
        <div className="vt-tools">
          <span>
            <Move size={15} />
            {mode === "cabin" ? "Drag to look around" : "Drag to rotate"}
          </span>
          {shell && (
            <button className="vt-enter" onClick={() => tap()}>
              Enter vehicle <ArrowRight size={16} />
            </button>
          )}
          <div>
            <button
              className="vt-square"
              aria-label="Zoom out"
              title="Zoom out"
              onClick={() => viewer.current?.scale(1 / 1.24)}
            >
              <ZoomOut />
            </button>
            <button
              className="vt-square"
              aria-label="Zoom in"
              title="Zoom in"
              onClick={() => viewer.current?.scale(1.24)}
            >
              <ZoomIn />
            </button>
            <button
              className="vt-square"
              aria-label="Reset camera"
              title="Reset camera"
              onClick={() => viewer.current?.reset()}
            >
              <RotateCcw />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
function TourDialog({ open, close }: { open: Open; close: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [{ mode, index }, set] = useState(open.start);
  const list = itemsFor(mode);
  const { system, name } = list[index];
  const [part, purpose, connections, , , id] = parts[system];
  const cabin = mode === "cabin";
  useEffect(() => {
    const el = modal.current!,
      overflow = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      el.close();
    };
  }, []);
  function go(m: Mode, i: number) {
    set({ mode: m, index: i });
    if (modal.current) modal.current.scrollTop = 0;
  }
  function view(m: Mode) {
    if (mode === m) return;
    const i = itemsFor(m).findIndex((item) => item.system === system);
    go(m, Math.max(i, 0));
  }
  return (
    <dialog
      ref={modal}
      className="vt-modal"
      aria-label="Interactive 3D vehicle"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="vt-inner">
        <div className="vt-top">
          <div className="vt-title">
            <Scan size={19} /> Vehicle tour
          </div>
          <div className="vt-tabs">
            {views.map(({ id, name, icon: Icon }) => (
              <button
                key={id}
                aria-pressed={id === mode}
                onClick={() => view(id)}
              >
                <Icon size={17} />
                {name}
              </button>
            ))}
          </div>
          <button
            className="vt-square"
            title="Close tour"
            aria-label="Close tour"
            onClick={close}
          >
            <X />
          </button>
        </div>
        <div className="vt-main">
          <div className="vt-window">
            <Surface
              mode={mode}
              index={index}
              origin={open.from}
              playing={false}
              hidden={false}
              select={(i) => go(mode, i)}
              enter={(i) =>
                i === undefined ? go("cabin", 0) : go("systems", i)
              }
            />
          </div>
          <div className="vt-detail" aria-live="polite">
            <div className="vt-kicker">
              <Activity size={16} />
              {cabin
                ? "Cabin"
                : mode === "exterior"
                  ? "Exterior"
                  : "System"}{" "}
              {count(index)} / {String(list.length).padStart(2, "0")}
            </div>
            <h2>{cabin ? name : part}</h2>
            <p>{cabin ? inside[index].description : purpose}</p>
            <div className="vt-connect">
              <h3>{cabin ? "Connected system" : "Connects to"}</h3>
              {cabin ? (
                <button onClick={() => go("systems", system)}>
                  {part} <ArrowRight size={15} />
                </button>
              ) : (
                <p>{connections}</p>
              )}
            </div>
            <a
              className="vt-primary"
              href={"#lesson/" + id}
              title={getLesson(id).title}
              onClick={close}
            >
              Open lesson <ArrowRight size={16} />
            </a>
            <a
              className="vt-secondary"
              href={"#explorer/" + system}
              onClick={close}
            >
              <Network size={16} />
              View architecture
            </a>
          </div>
        </div>
        <div className="vt-tray">
          <h3>
            {cabin
              ? "Cabin parts"
              : mode === "systems"
                ? "Vehicle systems"
                : "Exterior highlights"}
          </h3>
          <div className={"vt-items vt-items-" + mode}>
            {list.map(({ name }, i) => (
              <button
                key={name}
                aria-pressed={index === i}
                onClick={() => go(mode, i)}
              >
                <span>{count(i)}</span>
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
const prefersMotion = () =>
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function subscribeMotion(update: () => void) {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  preference.addEventListener("change", update);
  return () => preference.removeEventListener("change", update);
}
export function Tour() {
  const [open, setOpen] = useState<Open | null>(null);
  const allowMotion = useSyncExternalStore(
    subscribeMotion,
    prefersMotion,
    () => false,
  );
  const [rotation, play] = useState<boolean>();
  const playing = rotation ?? allowMotion;
  return (
    <>
      <div className="visual vt-hero">
        <Surface
          mode="home"
          origin={initial}
          index={0}
          playing={playing}
          hidden={!!open}
          play={play}
          select={() => {}}
          enter={(i, from) =>
            setOpen({
              from,
              start:
                i === undefined
                  ? { mode: "cabin", index: 0 }
                  : { mode: "systems", index: i },
            })
          }
        />
      </div>
      {open && <TourDialog open={open} close={() => setOpen(null)} />}
    </>
  );
}
