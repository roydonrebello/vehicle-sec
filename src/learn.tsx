"use client";
import { useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  Circle,
  BookOpen,
  Route,
  Shield,
  Network,
  GraduationCap,
  Microscope,
  Cpu,
  ShieldCheck,
  FileCheck,
  FlaskConical,
} from "lucide-react";
import {
  core,
  groups,
  levels,
  tracks,
  getLesson,
  trackNotes,
} from "./data/curriculum";
import { resources } from "./data/resources";
import {
  useAcademy,
  Meter,
  Tabs,
  Head,
  Reference,
  Flow,
  Notebook,
  Checkpoint,
  Query,
} from "./ui";
import { motion } from "framer-motion";
const badges = [
  Shield,
  Cpu,
  Network,
  Microscope,
  ShieldCheck,
  GraduationCap,
  FileCheck,
];
const names = [
  "Fundamentals",
  "Engineering",
  "Protocols",
  "Assessment",
  "Advanced",
  "Research",
];
export function MapPage() {
  const { p, next } = useAcademy();
  const [active, show] = useState(next.l);
  return (
    <>
      <Head
        tag="Interactive study map"
        title="Your journey to becoming an automotive security researcher"
        copy="Follow the six milestones in sequence. You can preview any lesson. To complete a milestone, pass every check in that level and all earlier levels."
      />
      <div className="panel mapbar">
        <div className="spread">
          <b>
            {p.done.filter((x) => getLesson(x).l < 6).length} of {core.length}{" "}
            lessons complete
          </b>
          <a className="textlink" href={"#lesson/" + next.id}>
            <BookOpen />{" "}
            {p.started.length ? "Continue learning" : "Start learning"}
          </a>
        </div>
        <div className="path">
          {names.map((n, i) => {
            const finished = groups
              .slice(0, i + 1)
              .flat()
              .every((x) => p.done.includes(x.id));
            const Icon = finished ? CheckCircle2 : badges[i];
            return (
              <button
                key={i}
                onClick={() => show(i)}
                aria-pressed={active === i}
                className={finished ? "finished" : ""}
              >
                <span>
                  <Icon />
                </span>
                <small>Level {i + 1}</small>
                <b>{n}</b>
              </button>
            );
          })}
        </div>
      </div>
      <motion.div
        key={active}
        initial={{ opacity: 0.5, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="split roadmap"
      >
        <aside className="panel">
          <div className="meta">Level {active + 1} of 6</div>
          <h2>{tracks[active]}</h2>
          <p>{trackNotes[active]}</p>
          <Meter
            n={groups[active].filter((l) => p.done.includes(l.id)).length}
            total={groups[active].length}
          />
          <p>
            {groups[active].filter((l) => p.done.includes(l.id)).length} /{" "}
            {groups[active].length} lessons
          </p>
          {active > 0 && (
            <button className="textlink" onClick={() => show(active - 1)}>
              <Route />
              Prerequisite · Level {active}
            </button>
          )}
          {active > next.l && (
            <p className="notice">
              Preview mode. Finish the earlier levels to unlock this milestone.
            </p>
          )}
          {active < 5 ? (
            <button className="btn" onClick={() => show(active + 1)}>
              View next level
            </button>
          ) : (
            <a className="btn" href="#projects">
              Explore projects
            </a>
          )}
        </aside>
        <div className="nodes">
          {groups[active].map((l) => (
            <a
              key={l.id}
              className={"lessonrow " + (l.id === next.id ? "current" : "")}
              href={"#lesson/" + l.id}
            >
              <span className="node">
                {p.done.includes(l.id) ? (
                  <CheckCircle2 className="pass" />
                ) : l.id === next.id ? (
                  <BookOpen />
                ) : (
                  <Circle />
                )}
              </span>
              <div>
                <small>
                  Lesson {l.i + 1}{" "}
                  {p.done.includes(l.id)
                    ? " · Completed"
                    : l.id === next.id
                      ? " · Up next"
                      : p.started.includes(l.id)
                        ? " · In progress"
                        : ""}
                </small>
                <h3>{l.title}</h3>
                <p>{l.objective}</p>
              </div>
            </a>
          ))}
          <div className="milestone">
            <Award />
            {active < next.l || core.every((l) => p.done.includes(l.id))
              ? "Milestone achieved"
              : "Milestone · " + names[active]}
          </div>
        </div>
      </motion.div>
    </>
  );
}
const courseText = [
  "Introduction to vehicle penetration testing:1-2 4-1 4-2|Automotive cybersecurity fundamentals:1-1 1-10 1-11|Vehicle electronic architecture:2-1 2-2 2-3|Introduction to CAN:2-6 3-1|OBD-II fundamentals:3-2 4-11|Automotive networking:1-4 2-6 3-5",
  "CAN protocol analysis:3-1 3-4 4-10|ECU architecture:2-3 2-5 2-10|Diagnostic communication:3-2 3-3 3-8|Automotive threat modeling:4-4 4-5 4-6|Firmware security fundamentals:1-8 4-9 5-4|Automotive vulnerability assessment:1-9 4-14 4-15|Network monitoring:4-10 5-13 5-15",
  "ECU security research:5-1 5-5 6-1|Embedded firmware analysis:5-2 5-3 5-7|Secure boot assessment:5-4 5-6 4-18|Automotive Ethernet security:3-6 5-8 5-9|Telematics security:2-7 4-12 5-10|Connected vehicle security:4-13 5-11 5-12|Automotive intrusion detection:5-13 5-14 5-16|Security architecture assessment:4-3 6-2 6-4",
  "ISO/SAE 21434:7-1 4-7|UNECE R155:7-2 5-15|UNECE R156:7-3 7-4 5-7|Automotive TARA:4-6 4-7 4-15|Security engineering lifecycle:7-1 7-5 7-6|Professional reporting:4-16 4-17 6-6|Research methodology:6-1 6-5 6-7 6-8 6-9",
];
export const courses = courseText.flatMap((list, i) =>
  list.split("|").map((s) => {
    const [title, ids] = s.split(":");
    return { title, ids: ids.split(" "), i };
  }),
);
export function Academy() {
  const { p } = useAcademy(),
    [level, set] = useState(0),
    [q, query] = useState("");
  const hits = courses.filter((c) =>
    q ? c.title.toLowerCase().includes(q.toLowerCase()) : c.i === level,
  );
  return (
    <>
      <Head
        tag="Learning academy"
        title="Learn automotive penetration testing"
        copy="Study the scope, safeguards and evidence behind an authorized assessment. Each course pairs lessons with offline assignments and knowledge checks."
      />
      <div className="tools">
        <Tabs
          items={levels}
          active={q ? -1 : level}
          set={(i) => {
            query("");
            set(i);
          }}
        />
        <Query q={q} set={query} hint="Search all courses" />
        <a className="textlink" href="#collections">
          Custom courses
        </a>
      </div>
      <div className="cards">
        {hits.map((c) => {
          const n = c.ids.filter((id) => p.done.includes(id)).length;
          return (
            <div className="panel stack" key={c.title}>
              <span className="meta">
                {levels[c.i]} · {n}/{c.ids.length} complete
              </span>
              <h3>{c.title}</h3>
              <Meter n={n} total={c.ids.length} />
              {c.ids.map((id) => (
                <a
                  className="rowlink"
                  key={id}
                  href={"#lesson/" + id + "/_" + courses.indexOf(c)}
                >
                  {p.done.includes(id) ? (
                    <CheckCircle2 className="pass" />
                  ) : (
                    <BookOpen />
                  )}
                  {getLesson(id).title}
                </a>
              ))}
            </div>
          );
        })}
      </div>
      {!hits.length && (
        <p>No matching courses. Try CAN, firmware or research.</p>
      )}
    </>
  );
}
export function LessonView({ id, context }: { id: string; context?: string }) {
  const { p, change } = useAcademy(),
    l = getLesson(id),
    c = context?.startsWith("_") ? courses[+context.slice(1)] : undefined;
  const section = c ? c.ids.map(getLesson) : l.l === 6 ? groups[6] : core;
  const pos = section.indexOf(l),
    prev = section[pos - 1],
    after = section[pos + 1],
    suffix = c ? "/" + context : "";
  useEffect(() => {
    if (!p.started.includes(l.id))
      change({ started: [...p.started, l.id] }, "Opened " + l.title);
  }, [id]);
  const video =
    [
      "can",
      "lin",
      "ethernet",
      "ornl",
      "isotp",
      "flexray",
      "doip",
      "uds",
      "j1939",
      "obd",
    ].includes(l.ref) ||
    l.l === 2 ||
    l.id === "2-6"
      ? "can-video"
      : (l.l === 4 && l.i < 7) ||
          ["firmware", "mcuboot", "uptane", "24089", "r156"].includes(l.ref)
        ? "boot-video"
        : "csf-video";
  const paper =
    video === "can-video"
      ? "ornl"
      : video === "boot-video"
        ? "ota"
        : l.ref === "tara"
          ? "edge"
          : l.l === 4
            ? "can-survey"
            : "tara";
  const refs = [
    l.ref,
    video,
    paper,
    ...(resources.find((x) => x.id === l.ref)?.kind === "Paper"
      ? ["nhtsa"]
      : []),
  ];
  const done = p.done.includes(l.id);
  return (
    <>
      <a
        className="textlink back"
        href={c ? "#academy" : l.l === 6 ? "#standards" : "#map"}
      >
        <Route />
        {c?.title || tracks[l.l]}
      </a>
      <Head
        tag={
          (l.l === 6 ? "Standards" : "Level " + (l.l + 1)) +
          " · Lesson " +
          (l.i + 1) +
          (done ? " · Complete" : "")
        }
        title={l.title}
        copy={l.objective}
      />
      <div className="split reading">
        <div className="stack">
          <article className="panel copy">
            <h2>How it works</h2>
            <p>{l.body}</p>
            <Flow items={l.chart} />
            <h3>Technical note</h3>
            <p>{l.note}</p>
            {l.fields && l.example && (
              <>
                <h3>Message structure</h3>
                <div className="fields">
                  {l.fields.map((s) => (
                    <code key={s}>{s}</code>
                  ))}
                </div>
                <small>Conceptual fields · Simplified classroom record</small>
                <pre>{l.example.split(" • ")[0]}</pre>
                <p>{l.example.split(" • ")[1]}</p>
              </>
            )}
          </article>
          <Notebook id={id} prompt={l.task} />
          <Checkpoint
            {...l}
            why={l.body + " " + l.note}
            onResult={(pass) =>
              change(
                {
                  attempts: [
                    { at: Date.now(), id: l.id, pass },
                    ...p.attempts,
                  ].slice(0, 500),
                  done: pass && !done ? [...p.done, l.id] : p.done,
                },
                (pass ? "Passed " : "Reviewed ") + l.title,
              )
            }
          />
          {done && (
            <div className="panel success">
              <h3>
                <CheckCircle2 /> Lesson complete
              </h3>
              <p>{after?.title || "You finished this sequence."}</p>
              <a
                className="btn primary"
                href={
                  after
                    ? "#lesson/" + after.id + suffix
                    : c
                      ? "#academy"
                      : "#dashboard"
                }
              >
                {after
                  ? "Next lesson"
                  : c
                    ? "Browse courses"
                    : "View dashboard"}
              </a>
            </div>
          )}
        </div>
        <aside className="stack">
          {prev && (
            <div className="panel">
              <small>Recommended prerequisite</small>
              <a className="rowlink" href={"#lesson/" + prev.id + suffix}>
                {p.done.includes(prev.id) ? <CheckCircle2 /> : <BookOpen />}
                {prev.title}
              </a>
            </div>
          )}
          <h3>Further study</h3>
          {[...new Set(refs)].map((x) => (
            <Reference key={x} r={resources.find((r) => r.id === x)!} />
          ))}
          <a className="btn" href={"#lab/" + [0, 1, 0, 5, 2, 5, 5][l.l]}>
            <FlaskConical />
            Related lab
          </a>
        </aside>
      </div>
    </>
  );
}
const stages = [
  [
    "Concept",
    "Define the item, stakeholders, data boundaries and possible damage. Agree on cybersecurity goals before selecting controls.",
    "7-1",
  ],
  [
    "Design",
    "Allocate requirements across controllers and suppliers. Record assumptions about safety and component interfaces.",
    "7-5",
  ],
  [
    "Verification",
    "Link each requirement to evidence. Resolve discrepancies and remaining risk before release.",
    "4-18",
  ],
  [
    "Production",
    "Track approved configurations and show that the intended software reaches the correct hardware.",
    "7-4",
  ],
  [
    "Operations",
    "Review fleet signals, handle reports, coordinate updates and document recovery.",
    "7-2",
  ],
  [
    "Retirement",
    "Revoke access, close service associations and account for stored data and support obligations.",
    "5-11",
  ],
];
export function Standards() {
  const [s, set] = useState(0);
  return (
    <>
      <Head
        tag="Engineering reference"
        title="Standards & lifecycle"
        copy="Explore six frameworks and regulations. These lessons introduce concepts. Consult the applicable official text for approval and compliance decisions."
      />
      <div className="panel stack">
        <h2>Cybersecurity engineering lifecycle</h2>
        <Tabs active={s} set={set} items={stages.map((x) => x[0])} />
        <p>{stages[s][1]}</p>
        <a className="textlink" href={"#lesson/" + stages[s][2]}>
          {getLesson(stages[s][2]).title}
        </a>
      </div>
      <div className="cards spaced">
        {groups[6].map((l) => (
          <a className="panel" href={"#lesson/" + l.id} key={l.id}>
            <FileCheck className="accent" />
            <h3>{l.title}</h3>
            <p>{l.objective}</p>
          </a>
        ))}
      </div>
    </>
  );
}
export function Review() {
  const { p, change } = useAcademy(),
    [group, g] = useState(0),
    [i, set] = useState(0),
    [score, s] = useState(0),
    [miss, m] = useState<string[]>([]),
    [answered, a] = useState<boolean | null>(null),
    [run, r] = useState(0);
  const list = groups[group],
    l = list[i];
  function reset(n: number) {
    g(n);
    set(0);
    s(0);
    m([]);
    a(null);
    r(run + 1);
  }
  return (
    <>
      <Head
        tag="Assessment centre"
        title="Knowledge checks"
        copy="Practice by subject. Your latest answer counts toward this practice round. Complete the lesson check to earn study map credit."
      />
      <Tabs items={[...names, "Standards"]} active={group} set={reset} />
      <div className="readinglimit stack">
        <div className="spread">
          <h3>{tracks[group]}</h3>
          <small>
            {i + (answered === null ? 0 : 1)} / {list.length}
          </small>
        </div>
        <Meter n={i + (answered === null ? 0 : 1)} total={list.length} />
        {l ? (
          <>
            <Checkpoint
              key={run + l.id}
              {...l}
              why={l.body}
              onResult={(pass) => {
                change(
                  {
                    attempts: [
                      { id: l.id, pass, at: Date.now() },
                      ...p.attempts,
                    ].slice(0, 500),
                  },
                  "Practice · " + l.title,
                );
                a(pass);
              }}
            />
            {answered !== null && (
              <button
                className="btn primary"
                onClick={() => {
                  if (answered) s(score + 1);
                  else m([...miss, l.id]);
                  set(i + 1);
                  a(null);
                }}
              >
                {i === list.length - 1 ? "See results" : "Next question"}
              </button>
            )}
          </>
        ) : (
          <div className="panel stack">
            <h2>
              {score}/{list.length} correct
            </h2>
            <p>
              {miss.length
                ? "Review these lessons before trying again."
                : "All checks passed in this round."}
            </p>
            {miss.map((id) => (
              <a className="rowlink" href={"#lesson/" + id} key={id}>
                {getLesson(id).title}
              </a>
            ))}
            <button className="btn" onClick={() => reset(group)}>
              Retry practice
            </button>
          </div>
        )}
      </div>
    </>
  );
}
