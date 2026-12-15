"use client";
import { useState, useEffect } from "react";
import {
  Activity,
  Radio,
  Network,
  Cloud,
  Cpu,
  ClipboardCheck,
  Play,
  Pause,
  RotateCcw,
  Download,
  ShieldCheck,
  FlaskConical,
} from "lucide-react";
import {
  Head,
  useAcademy,
  Checkpoint,
  Tabs,
  Flow,
  Select,
  saveFile,
} from "./ui";
export const labs = [
  {
    title: "CAN bus simulator",
    icon: Network,
    copy: "Play a cabin network trace and compare message intervals.",
    lesson: "3-1",
  },
  {
    title: "OBD-II learning simulator",
    icon: Activity,
    copy: "Interpret emissions monitor readiness and diagnostic states.",
    lesson: "3-2",
  },
  {
    title: "ECU security lab",
    icon: Cpu,
    copy: "Compare a software image with a trusted integrity record.",
    lesson: "5-4",
  },
  {
    title: "Automotive network monitor",
    icon: Radio,
    copy: "Tune a timing rule and review the evidence behind an alert.",
    lesson: "5-15",
  },
  {
    title: "Connected vehicle security",
    icon: Cloud,
    copy: "Model access and data minimization for a trip service.",
    lesson: "5-11",
  },
  {
    title: "Vehicle security assessment",
    icon: ClipboardCheck,
    copy: "Map a fictional service, prioritize risk and export your report.",
    lesson: "4-7",
  },
];
export function Labs() {
  const { p } = useAcademy();
  return (
    <>
      <Head
        tag="Isolated workspace"
        title="Virtual automotive security lab"
        copy="Practice on fictional vehicle data and offline scenarios. No vehicle, adapter or external account is connected."
      />
      <div className="cards labcards">
        {labs.map(({ title, icon: Icon, copy }, i) => (
          <a className="panel stack" href={"#lab/" + i} key={title}>
            <div className="spread">
              <Icon size={32} className="accent" />
              <span className="meta">
                {p.labs.includes(String(i)) ? "Completed" : "Lab 0" + (i + 1)}
              </span>
            </div>
            <h3>{title}</h3>
            <p>{copy}</p>
            <b className="textlink">
              {p.labs.includes(String(i)) ? "Reopen lab" : "Launch lab"}
            </b>
          </a>
        ))}
      </div>
      <div className="panel spaced spread">
        <div>
          <h3>Compare protection packages</h3>
          <p>Try five fictional vehicle configurations.</p>
        </div>
        <a className="btn" href="#simulator">
          Security simulator
        </a>
      </div>
    </>
  );
}
const sample = [0, 100, 200, 300, 400, 700, 800, 900, 1000, 1100].flatMap(
  (t, i) => [
    {
      t,
      id: "0x321",
      unit: "Cabin ECU",
      data: "1" + (i < 6 ? "5" : "6") + " 01",
      delta: i === 0 ? 0 : i === 5 ? 300 : 100,
    },
    {
      t: t + 30,
      id: "0x486",
      unit: "Ambient light",
      data: "2A 01",
      delta: i === 0 ? 0 : i === 5 ? 300 : 100,
    },
  ],
);
sample.splice(
  10,
  0,
  ...[530, 630].map((t) => ({
    t,
    id: "0x486",
    unit: "Ambient light",
    data: "2A 01",
    delta: 100,
  })),
);
sample[13].delta = 100;
function Trace({ monitor, unlock }: { monitor: boolean; unlock: () => void }) {
  const [n, set] = useState(5),
    [playing, run] = useState(false),
    [id, filter] = useState(""),
    [limit, threshold] = useState(180),
    [selected, pick] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () => set((v) => Math.min(sample.length, v + 1)),
      400,
    );
    return () => clearInterval(timer);
  }, [playing]);
  useEffect(() => {
    if (n >= sample.length) run(false);
    if (n > 12) unlock();
  }, [n]);
  const rows = sample.slice(0, n),
    alerts = rows.filter((x) => x.delta > limit),
    row = sample[selected];
  return (
    <div className="panel stack">
      <div className="spread">
        <h3>Atlas · Cabin network</h3>
        <span className="meta">
          {playing ? "Playing" : "Paused"} · {n}/{sample.length}
        </span>
      </div>
      <Flow items={["Cabin ECU", "CAN bus", "Gateway", "Display"]} />
      <p>
        {monitor
          ? "The monitor flags a gap above your threshold for each ID. Normal cadence is 100 ms. Compare the alert with the other signal before deciding what happened."
          : "Each row is a fictional Classical CAN data frame. The identifier labels a message type. DLC here gives the number of data bytes. Select a frame to read its signal definition."}
      </p>
      <div className="tools">
        <button
          className="btn primary"
          onClick={() => {
            if (n === sample.length) {
              set(1);
              pick(0);
            }
            run(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? "Pause" : n === sample.length ? "Replay" : "Play trace"}
        </button>
        <button
          className="btn"
          onClick={() => {
            set(1);
            run(false);
            pick(0);
          }}
        >
          <RotateCcw />
          Reset
        </button>
        <button
          className="btn"
          onClick={() => {
            run(false);
            set(sample.length);
          }}
        >
          Show full trace
        </button>
        <Select
          label="All identifiers"
          value={id}
          set={filter}
          options={["0x321", "0x486"]}
        />
      </div>
      {monitor && (
        <>
          <label>
            Alert threshold · {limit} ms
            <input
              type="range"
              min={80}
              max={340}
              step={10}
              value={limit}
              onChange={(e) => threshold(+e.target.value)}
            />
          </label>
          <div
            className={"notice " + (alerts.length ? "warn" : "")}
            aria-live="polite"
          >
            {alerts.length
              ? alerts.length +
                (alerts.length === 1 ? " timing alert" : " timing alerts") +
                " across all IDs. First event at " +
                alerts[0].t +
                " ms · " +
                alerts[0].id +
                " · " +
                alerts[0].delta +
                " ms gap."
              : "No gaps above the threshold in the loaded frames."}
          </div>
        </>
      )}
      <div className="trace">
        <table>
          <thead>
            <tr>
              {[
                "Time (ms)",
                "Source",
                "ID",
                "DLC",
                "Data (hex)",
                "Gap (ms)",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows
              .map((x, i) =>
                id && id !== x.id ? null : (
                  <tr
                    key={i}
                    className={
                      selected === i
                        ? "selected"
                        : x.delta > limit
                          ? "alert"
                          : ""
                    }
                    onClick={() => pick(i)}
                  >
                    <td>
                      <button onClick={() => pick(i)}>{x.t}</button>
                    </td>
                    <td>{x.unit}</td>
                    <td>{x.id}</td>
                    <td>2</td>
                    <td>{x.data}</td>
                    <td>{x.delta || "—"}</td>
                  </tr>
                ),
              )
              .reverse()}
          </tbody>
        </table>
      </div>
      <div className="notice">
        {row.id} at {row.t} ms ·{" "}
        {row.id === "0x321"
          ? "Cabin temperature " + parseInt(row.data, 16) + " °C"
          : "Ambient light level 42"}{" "}
        · 01 means valid in the fictional signal dictionary.{" "}
        {row.delta === 300 && "The gap is three times the expected interval."}
      </div>
    </div>
  );
}
function Diagnostics({ unlock }: { unlock: () => void }) {
  const [i, set] = useState(0);
  const cases = [
    [
      "Complete",
      "Off",
      "None reported",
      "The supported monitor has finished its evaluation. This snapshot describes only the reported emissions items.",
    ],
    [
      "Incomplete",
      "Off",
      "None reported",
      "The monitor has yet to finish. A lamp that is off does not establish readiness.",
    ],
    [
      "Unsupported",
      "Off",
      "None reported",
      "This monitor does not apply to the fictional configuration. Exclude it from the readiness denominator.",
    ],
  ];
  return (
    <div className="panel stack">
      <h3>Diagnostic report reader</h3>
      <Flow
        items={["Emissions ECU", "Diagnostic interface", "Report viewer"]}
      />
      <p>
        The status service summarizes emissions readiness and the malfunction
        indicator lamp. A separate service reports stored diagnostic trouble
        codes. Compare all three snapshots.
      </p>
      <Tabs
        items={["Vehicle A", "Vehicle B", "Vehicle C"]}
        active={i}
        set={(v) => {
          set(v);
          if (v === 1) unlock();
        }}
      />
      <div className="readouts">
        {["Monitor B", "Indicator lamp", "Stored codes"].map((s, j) => (
          <div key={s}>
            <small>{s}</small>
            <b>{cases[i][j]}</b>
          </div>
        ))}
      </div>
      <div className="notice">{cases[i][3]}</div>
    </div>
  );
}
const original = "ATLAS / DISPLAY / v3 / ICONS=BLUE / POLICY=RELEASE";
function Integrity({ unlock }: { unlock: () => void }) {
  const [i, set] = useState(0),
    [v, verify] = useState<string[]>([]),
    [error, err] = useState("");
  const data = i ? original.replace("BLUE", "GOLD") : original;
  async function hash(t: string) {
    return Array.from(
      new Uint8Array(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)),
      ),
      (x) => x.toString(16).padStart(2, "0"),
    ).join("");
  }
  return (
    <div className="panel stack">
      <h3>Firmware integrity bench</h3>
      <Flow
        items={["Trust anchor", "Bootloader", "Image check", "Application"]}
      />
      <p>
        This teaching image is inert text representing a header, application
        data and policy. The original classroom loader trusts a version label
        alone. Compare the two images to see what this misses.
      </p>
      <Tabs
        active={i}
        set={(i) => {
          set(i);
          verify([]);
        }}
        items={["Approved image", "Changed image"]}
      />
      <pre>{data}</pre>
      <button
        className="btn primary"
        onClick={async () => {
          try {
            verify(await Promise.all([hash(original), hash(data)]));
            if (i) unlock();
          } catch {
            err("This browser needs a secure context for SHA-256.");
          }
        }}
      >
        <ShieldCheck />
        Verify SHA-256
      </button>
      {error && <p>{error}</p>}
      {v.length > 0 && (
        <>
          <small>Trusted reference</small>
          <pre>{v[0]}</pre>
          <small>Selected image</small>
          <pre>{v[1]}</pre>
          <div className="notice">
            {v[0] === v[1]
              ? "Digests match. Now compare the changed image."
              : "Integrity check failed. Hold this image and recover an approved copy. A secure boot design verifies signed metadata against a trusted key before execution and enforces an approved version policy."}
          </div>
        </>
      )}
    </div>
  );
}
function CloudLab({ unlock }: { unlock: () => void }) {
  const [role, set] = useState(0),
    [verified, toggle] = useState(true),
    [privacy, share] = useState(false),
    [message, test] = useState("");
  return (
    <div className="panel stack">
      <h3>Monthly trip service</h3>
      <Flow items={["TCU", "Cloud policy", "Mobile app"]} />
      <p>
        The service authenticates a user, checks the current relationship with
        Atlas and returns only the allowed summary. The owner can opt in to a
        city-level breakdown. A guest has no trip access.
      </p>
      <Tabs
        items={["Owner", "Guest", "Former owner"]}
        active={role}
        set={(x) => {
          set(x);
          test("");
        }}
      />
      <label className="check">
        <input
          type="checkbox"
          checked={verified}
          onChange={() => {
            toggle(!verified);
            test("");
          }}
        />
        Identity verified
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={privacy}
          onChange={() => {
            share(!privacy);
            test("");
          }}
        />
        Owner consent for city breakdown
      </label>
      <button
        className="btn primary"
        onClick={() => {
          test(
            !verified
              ? "Sign-in required. No data released."
              : role
                ? "Access denied. The verified account has no current trip permission."
                : "Access granted · July · 320 km" +
                  (privacy
                    ? " · Northport 210 km · Bayview 110 km"
                    : " · Location omitted"),
          );
          if (role && verified) unlock();
        }}
      >
        Evaluate policy
      </button>
      {message && <div className="notice">{message}</div>}
    </div>
  );
}
const checks = [
  [
    "Which identifier has a 300 ms gap in the complete trace?",
    "0x486",
    "0x321",
    "Both",
    "Only the cabin stream pauses between 400 and 700 ms. The light stream continues every 100 ms.",
  ],
  [
    "What does Vehicle B establish?",
    "Its monitor failed",
    "It has no monitor",
    "One evaluation remains incomplete",
    "Readiness and diagnostic trouble codes describe different conditions.",
  ],
  [
    "What changed even though the version stayed the same?",
    "Image content and digest",
    "Trusted reference",
    "Boot policy name",
    "The icon data changed. A version string cannot establish integrity.",
  ],
  [
    "What is justified by the isolated 300 ms gap?",
    "A confirmed intrusion",
    "A timing alert for review",
    "All traffic stopped",
    "Check collection quality and operating state before attributing a cause.",
  ],
  [
    "Why can a verified former owner be denied?",
    "Authentication always fails",
    "The service is offline",
    "Current ownership is also required",
    "Identity and resource authorization are separate decisions.",
  ],
];
function Assessment({ complete }: { complete: () => void }) {
  const { p, change } = useAcademy(),
    [asset, a] = useState("Monthly trip total"),
    [boundary, b] = useState("Cloud summary service"),
    [impact, i] = useState("2"),
    [chance, c] = useState("2"),
    [harm, h] = useState(""),
    [control, k] = useState(""),
    [proof, t] = useState(""),
    [report, save] = useState(p.notes.assessment || "");
  const score = +impact * +chance,
    priority = score >= 6 ? "High" : score >= 3 ? "Medium" : "Low",
    route = ["Atlas TCU", boundary, "Owner app"];
  return (
    <div className="panel stack">
      <h3>Atlas · Trip summary review</h3>
      <p>
        Atlas sends a monthly distance summary to its owner. Its fictional
        retention agreement allows seven days of detail. A supplied report
        contains twelve days of routes and still lists a former owner. Choose
        one consequence to assess.
      </p>
      <div className="tools">
        <label>
          Asset
          <Select
            label="Select asset"
            options={[
              "Monthly trip total",
              "Route history",
              "Ownership record",
            ]}
            value={asset}
            set={a}
          />
        </label>
        <label>
          Processing boundary
          <Select
            label="Select boundary"
            options={[
              "Cloud summary service",
              "Account service",
              "Local aggregator",
            ]}
            value={boundary}
            set={b}
          />
        </label>
      </div>
      <Flow items={route} />
      <label>
        Threat scenario and affected person
        <textarea
          value={harm}
          maxLength={900}
          onChange={(e) => h(e.target.value)}
        />
      </label>
      <div className="tools">
        <label>
          Impact
          <Select
            label="Impact"
            options={["1", "2", "3"]}
            value={impact}
            set={i}
          />
        </label>
        <label>
          Likelihood
          <Select
            label="Likelihood"
            options={["1", "2", "3"]}
            value={chance}
            set={c}
          />
        </label>
        <strong>
          {priority} · {score}/9
        </strong>
      </div>
      <small>
        Classroom rubric · Low 1–2, medium 3–5, high 6–9. Multiply impact by
        likelihood, each rated 1 to 3.
      </small>
      <label>
        Recommended control and responsible team
        <textarea
          value={control}
          maxLength={900}
          onChange={(e) => k(e.target.value)}
        />
      </label>
      <label>
        Evidence needed for closure
        <textarea
          value={proof}
          maxLength={900}
          onChange={(e) => t(e.target.value)}
        />
      </label>
      <button
        className="btn primary"
        disabled={
          !asset ||
          !boundary ||
          !score ||
          [proof, harm, control].some((x) => x.trim().length < 10)
        }
        onClick={() => {
          const text = [
            "VEHICLESEC | Atlas security assessment",
            new Date().toISOString().slice(0, 10),
            "Fictional exercise based on the supplied retention and ownership report",
            "Asset · " + asset,
            route.join(" → "),
            "Observation · 12 days of route history against a 7-day limit. Former owner listed.",
            "Scenario · " + harm,
            "Priority · " +
              priority +
              " (" +
              impact +
              " × " +
              chance +
              " = " +
              score +
              ")",
            "Treatment · " + control,
            "Acceptance evidence · " + proof,
          ].join("\n\n");
          save(text);
          change({ notes: { ...p.notes, assessment: text } });
          complete();
        }}
      >
        Prepare assessment report
      </button>
      <small>Complete each text field with at least 10 characters.</small>
      {report && (
        <>
          <pre>{report}</pre>
          <button
            className="btn"
            onClick={() => saveFile("Atlas-assessment.txt", report)}
          >
            <Download />
            Download saved report
          </button>
        </>
      )}
    </div>
  );
}
export function Lab({ i }: { i: number }) {
  const { p, change } = useAcademy(),
    [ready, r] = useState(false),
    l = labs[i],
    done = p.labs.includes(String(i)),
    q = checks[i];
  const unlock = () => r(true),
    complete = () => {
      if (!done)
        change({ labs: [...p.labs, String(i)] }, "Completed " + l.title);
    };
  return (
    <>
      <a href="#labs" className="textlink back">
        <FlaskConical />
        Virtual lab
      </a>
      <Head
        tag={"Lab 0" + (i + 1) + " · Fictional data"}
        title={l.title}
        copy={l.copy}
      />
      <div className="split reading">
        <div className="stack">
          {i === 0 || i === 3 ? (
            <Trace monitor={i === 3} unlock={unlock} />
          ) : i === 1 ? (
            <Diagnostics unlock={unlock} />
          ) : i === 2 ? (
            <Integrity unlock={unlock} />
          ) : i === 4 ? (
            <CloudLab unlock={unlock} />
          ) : (
            <Assessment complete={complete} />
          )}
          {q && (ready || done) && (
            <Checkpoint
              question={q[0]}
              choices={q.slice(1, 4)}
              answer={[1, 2, 0, 1, 2][i]}
              why={q[4]}
              onResult={(pass) => {
                if (pass) complete();
              }}
            />
          )}
          {done && (
            <div className="panel success">
              <h3>Lab complete</h3>
              <a
                className="btn"
                href={i < 5 ? "#lab/" + (i + 1) : "#dashboard"}
              >
                {i < 5 ? "Next lab" : "View dashboard"}
              </a>
            </div>
          )}
        </div>
        <aside className="stack">
          <div className="panel stack">
            <span className="meta">{done ? "Completed" : "Your task"}</span>
            <p>
              {
                [
                  "Play the full trace. Find the signal whose expected 100 ms interval changes.",
                  "Select Vehicle B. Compare its readiness state to A and C.",
                  "Verify the changed image and compare both digests.",
                  "Load the full trace. Compare thresholds of 180 and 320 ms.",
                  "Evaluate a verified former owner or guest. Compare with an owner.",
                  "Describe one risk, assign a priority and prepare your report.",
                ][i]
              }
            </p>
            <a className="textlink" href={"#lesson/" + l.lesson}>
              Open related lesson
            </a>
          </div>
          <a className="btn" href="#explorer">
            Vehicle explorer
          </a>
        </aside>
      </div>
    </>
  );
}
const protection = [
  [
    "Physical locks",
    "Physical access is less restricted.",
    "Secure doors and manage physical keys.",
  ],
  [
    "Immobilizer",
    "Unauthorized starting remains a concern.",
    "Consider an approved immobilizer.",
  ],
  [
    "GPS recovery",
    "Locating a missing vehicle may be harder.",
    "Consider a recovery service with consent and retention limits.",
  ],
  [
    "Account protection",
    "A connected account could expose personal data.",
    "Require strong authentication and review current permissions.",
  ],
  [
    "Verified updates",
    "Software changes may lack evidence of origin.",
    "Verify publisher and compatibility before installation.",
  ],
  [
    "Security monitoring",
    "Unusual behavior may go unnoticed.",
    "Review system events and set an escalation owner.",
  ],
];
export function Simulator() {
  const options = [
      "Basic",
      "Immobilizer",
      "GPS tracking",
      "Layered",
      "Connected",
    ],
    presets = [[0], [0, 1], [0, 2], [0, 1, 2, 4], [0, 1, 2, 3, 4, 5]];
  const [base, b] = useState(0),
    [active, set] = useState(presets[0]),
    score = (n: number) => Math.round((n * 100) / protection.length);
  return (
    <>
      <Head
        tag="Protection simulator"
        title="Compare security controls"
        copy="Choose a fictional baseline and change its configuration. Each selected control contributes equally. Scores illustrate coverage and cannot predict real-world security."
      />
      <Tabs
        items={options}
        active={base}
        set={(i) => {
          b(i);
          set(presets[i]);
        }}
      />
      <div className="split spaced">
        <div className="panel stack">
          <h2>
            {options[base]} · {score(presets[base].length)}%
          </h2>
          {protection.map(([label], i) => (
            <label className="check" key={label}>
              <input
                type="checkbox"
                checked={active.includes(i)}
                onChange={() =>
                  set(
                    active.includes(i)
                      ? active.filter((x) => x !== i)
                      : [...active, i],
                  )
                }
              />
              {label}
            </label>
          ))}
        </div>
        <div className="panel stack">
          <span className="meta">Illustrative readiness</span>
          <h2>
            {score(active.length)}% · {active.length} of 6 controls
          </h2>
          {protection.map(([label, risk, action], i) =>
            active.includes(i) ? null : (
              <p key={i}>
                <strong>{risk}</strong> {action}
              </p>
            ),
          )}
          {active.length === 6 && (
            <p>
              All modeled controls selected. Maintenance, coverage and
              operational effectiveness still need independent review.
            </p>
          )}
          <a
            className="textlink"
            href="https://www.nhtsa.gov/vehicle-safety/vehicle-theft-prevention"
            rel="noreferrer"
            target="_blank"
          >
            NHTSA theft prevention guide
          </a>
        </div>
      </div>
    </>
  );
}
