"use client";
import { useState, useEffect } from "react";
import { Head, Tabs, Flow } from "./ui";
import { getLesson } from "./data/curriculum";
import {
  Cpu,
  Radio,
  Network,
  BookOpen,
} from "lucide-react";
export const parts = [
  [
    "Engine control unit",
    "Interprets engine sensor readings and coordinates engine functions. Its software and calibration must remain consistent.",
    "Sensors, gateway and diagnostic service",
    "An incorrect software version can conflict with calibration.",
    "Bind approved software and calibration to a compatible hardware revision.",
    "5-1",
  ],
  [
    "Body control module",
    "Coordinates body features such as cabin lighting and keeps local devices synchronized.",
    "Light sensor, LIN devices and gateway",
    "A stale input could produce an inappropriate lighting state.",
    "Use bounded values, explicit validity and defined fallback states.",
    "2-4",
  ],
  [
    "Central gateway",
    "Routes approved information between network domains and translates selected signals.",
    "CAN segments, Ethernet switch and diagnostics",
    "Overly broad rules can expose unnecessary data to other domains.",
    "Limit direction and message types, then review decision logs.",
    "5-8",
  ],
  [
    "Infotainment",
    "Presents media, navigation and guest profiles. It needs a limited view of vehicle status.",
    "Phone, media services and gateway",
    "Personal destinations might persist after a rental.",
    "Use guest profiles and verify deletion of synchronized content.",
    "2-8",
  ],
  [
    "Telematics control unit",
    "Buffers selected status data and communicates with approved remote services.",
    "Gateway, mobile network and cloud",
    "Old location records may be retained after consent expires.",
    "Minimize collection and limit queue retention. Authenticate the service.",
    "5-10",
  ],
  [
    "Sensors",
    "Measure physical quantities and provide timestamped input to controllers.",
    "Local ECU and sensor interface",
    "Stale readings may be treated as current values.",
    "Check freshness, units and plausible ranges.",
    "2-4",
  ],
  [
    "Actuators",
    "Convert an approved control request into a physical response, such as changing cabin light output.",
    "Body controller and local feedback",
    "The requested state may differ from the observed state.",
    "Monitor feedback and have engineering teams define safe behavior.",
    "2-4",
  ],
  [
    "CAN network",
    "A shared communication link carries prioritized messages among multiple controllers.",
    "Cabin ECU, cluster and gateway",
    "A timing change can delay the display. Identifiers alone do not authenticate origin.",
    "Segment domains, validate values and compare timing against a contextual baseline.",
    "3-1",
  ],
  [
    "Automotive Ethernet",
    "A switched backbone carries high-bandwidth traffic and service messages.",
    "Infotainment, gateway and connected services",
    "Unnecessary connections can expand access to private data.",
    "Separate traffic groups and enforce service-level permissions.",
    "5-9",
  ],
  [
    "Diagnostic interface",
    "Provides a controlled entry point for approved service information.",
    "Service client, gateway and authorized ECU",
    "Excessive diagnostic privileges can expose protected information.",
    "Define permissions by role, service and operating conditions. Retain decision records.",
    "4-11",
  ],
];
const xy = [
  [30, 49],
  [70, 50],
  [49, 49],
  [55, 35],
  [74, 29],
  [13, 64],
  [87, 54],
  [62, 57],
  [66, 37],
  [46, 65],
];
const edges = [
  [0, 7],
  [1, 7],
  [2, 7],
  [3, 8],
  [4, 8],
  [5, 0],
  [6, 1],
  [8, 2],
  [9, 2],
];
export function VehicleArt({
  active = -1,
  choose,
}: {
  active?: number;
  choose?: (i: number) => void;
}) {
  const home = !choose;
  return (
    <div className={"car " + (home ? "showcase" : "explorecar")}>
      <img
        src="/vehicle.webp"
        alt="Blue wireframe coupe with illuminated electronic modules"
        fetchPriority="high"
      />
      <svg
        className="overlay"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {home ? (
          <>
            {[
              "30,49 30,25 21,16 13,16",
              "74,29 74,14 80,8 85,8",
              "62,57 62,77 70,85 78,85",
            ].map((d, i) => (
              <polyline key={d} points={d} className="callLine" />
            ))}
          </>
        ) : (
          edges.map(([i, j]) => (
            <line
              key={i}
              x1={xy[i][0]}
              y1={xy[i][1]}
              x2={xy[j][0]}
              y2={xy[j][1]}
              className={
                active === i || active === j ? "signal bright" : "signal"
              }
            />
          ))
        )}
      </svg>
      {home
        ? [
            ["Engine ECU", 13, 16, 0, Cpu],
            ["Telematics", 85, 8, 4, Radio],
            ["CAN Bus", 78, 85, 7, Network],
          ].map(([label, x, y, n, IC]) => {
            const Icon = IC as typeof Cpu;
            return (
              <a
                key={String(label)}
                href={"#explorer/" + n}
                className="call"
                style={{ left: x + "%", top: y + "%" }}
              >
                <Icon />
                {String(label)}
              </a>
            );
          })
        : null}
      {xy.map(([x, y], i) =>
        home && ![0, 4, 7].includes(i) ? null : (
          <button
            key={i}
            onClick={() =>
              choose ? choose(i) : (location.hash = "explorer/" + i)
            }
            className={"hot " + (i === active ? "active" : "")}
            aria-label={parts[i][0]}
            title={parts[i][0]}
            style={{ left: x + "%", top: y + "%" }}
          >
            {!home && i + 1}
          </button>
        ),
      )}
    </div>
  );
}
function Topology({
  active,
  choose,
}: {
  active: number;
  choose: (i: number) => void;
}) {
  const [angle, a] = useState(22),
    [points, set] = useState(xy),
    [error, e] = useState(false);
  useEffect(() => {
    let live = true;
    import("three")
      .then(({ Vector3, PerspectiveCamera }) => {
        const camera = new PerspectiveCamera(38, 1.6, 0.1, 200);
        camera.position.set(0, 4, 8);
        camera.lookAt(0, 0, 0);
        camera.updateMatrixWorld();
        const p = xy.map(([x, y], i) => {
          const v = new Vector3(
            (x - 50) * 0.09,
            [0, 0.2, 0.7, 1.25, 1.7, -0.2, -0.3, -0.4, 0.9, -0.2][i],
            (y - 50) * 0.112,
          )
            .applyAxisAngle(new Vector3(0, 1, 0), (angle * Math.PI) / 180)
            .project(camera);
          return [(v.x + 1) * 50, (1 - v.y) * 50];
        });
        if (live) set(p);
      })
      .catch(() => e(true));
    return () => {
      live = false;
    };
  }, [angle]);
  return (
    <>
      <div className="car mesh">
        <svg
          className="overlay"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {edges.map(([i, j]) => (
            <line
              key={i}
              x1={points[i][0]}
              y1={points[i][1]}
              x2={points[j][0]}
              y2={points[j][1]}
              className={
                active === i || active === j ? "signal bright" : "signal"
              }
            />
          ))}
        </svg>
        {points.map(([x, y], i) => (
          <button
            className={"hot " + (active === i ? "active" : "")}
            style={{ left: x + "%", top: y + "%" }}
            key={i}
            aria-label={parts[i][0]}
            onClick={() => choose(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      {error ? (
        <p>Showing the standard network projection.</p>
      ) : (
        <label>
          Rotate network · {angle}°
          <input
            type="range"
            min={-180}
            max={180}
            value={angle}
            onChange={(e) => a(+e.target.value)}
          />
        </label>
      )}
    </>
  );
}
export function Explorer({ initial }: { initial: number }) {
  const [i, set] = useState(initial),
    [mode, m] = useState(0),
    [name, detail, connect, risk, control, id] = parts[i];
  return (
    <>
      <Head
        tag="Vehicle architecture explorer"
        title="Inside the connected vehicle"
        copy="Select a numbered component on this conceptual model or rotate the network to follow its connections."
      />
      <div className="split reading">
        <div className="panel stack">
          <Tabs items={["Vehicle view", "3D network"]} active={mode} set={m} />
          {mode ? (
            <Topology active={i} choose={set} />
          ) : (
            <VehicleArt active={i} choose={set} />
          )}
          <div className="parts">
            {parts.map(([title], n) => (
              <button onClick={() => set(n)} key={n} aria-pressed={i === n}>
                <small>{n + 1}</small>
                {title}
              </button>
            ))}
          </div>
        </div>
        <aside className="panel stack" aria-live="polite">
          <span className="meta">Component {i + 1} / 10</span>
          <h2>{name}</h2>
          <p>{detail}</p>
          <h4>Communicates with</h4>
          <p>{connect}</p>
          <h4>What could go wrong</h4>
          <p>{risk}</p>
          <h4>Protective measures</h4>
          <p>{control}</p>
          <a className="textlink" href={"#lesson/" + id}>
            <BookOpen />
            {getLesson(id).title}
          </a>
        </aside>
      </div>
    </>
  );
}
export function About() {
  return (
    <>
      <Head
        tag="About VEHICLESEC"
        title="What is vehicle security?"
        copy="An interactive learning and research platform dedicated to automotive cybersecurity, vehicle architecture, embedded systems, security assessment, and ethical penetration testing."
      />
      <div className="panel stack">
        <h2>From physical access to personal data</h2>
        <p>
          Vehicle security protects people, information and the ability to use a
          vehicle as intended. Start with physical custody of keys, secure
          storage and theft prevention. Extend those protections to software
          updates, driver accounts and data that can remain in a service long
          after a journey ends.
        </p>
        <Flow
          items={[
            "Physical access",
            "Embedded systems",
            "In-vehicle networks",
            "Cloud",
            "Owner account",
          ]}
        />
        <a className="textlink" href="#simulator">
          Compare theft prevention and connected protections
        </a>
      </div>
      <div className="cards spaced">
        {parts.map(([title, body, , risk, control], i) => (
          <a key={title} className="panel stack" href={"#explorer/" + i}>
            <h3>{title}</h3>
            <p>{body}</p>
            <p>{control}</p>
            <span className="textlink">Explore component</span>
          </a>
        ))}
      </div>
    </>
  );
}
