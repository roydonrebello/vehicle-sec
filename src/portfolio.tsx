"use client";
import { useState } from "react";
import {
  Head,
  Query,
  Tabs,
  useAcademy,
  Meter,
  Reference,
  saveFile,
} from "./ui";
import {
  core,
  lessons,
  tracks,
  levels,
  getLesson,
} from "./data/curriculum";
import { resources } from "./data/resources";
import { labs } from "./labs";
import {
  Award,
  BookOpen,
  Download,
  FolderKanban,
  CheckCircle2,
  FlaskConical,
} from "lucide-react";
const work = [
  [
    "Vehicle architecture diagram",
    "Map a cabin status from its sensor to a display.",
    "2-6",
    "explorer",
    "Diagram editor",
    "Choose five components in the explorer.|Draw directed connections and label each signal.|Mark a trust boundary and explain its owner.",
    "Annotated architecture diagram",
    "Correct direction, readable legend and a justified boundary",
  ],
  [
    "CAN traffic visualization",
    "Turn two fictional streams into a timeline.",
    "3-1",
    "lab/0",
    "Spreadsheet",
    "Load the full CAN trace and copy times and IDs.|Plot time horizontally with one lane per ID.|Mark the longest gap and compare both streams.",
    "Two-lane timing chart",
    "Units, correct intervals and a cautious interpretation",
  ],
  [
    "Vehicle threat model",
    "Explain a privacy consequence for a change of ownership.",
    "4-6",
    "lab/4",
    "Diagram editor and workbook",
    "Draw the account, policy service and app.|Record what a former owner should no longer see.|Define an authorization goal and acceptance evidence.",
    "One-page threat model",
    "Asset, affected person, control and acceptance criterion",
  ],
  [
    "Automotive security dashboard",
    "Explain which indicators deserve attention.",
    "1-7",
    "lab/3",
    "Spreadsheet",
    "Load the monitor trace.|Calculate the frame count, longest gap and alert count.|Include the threshold and explain the observation window.",
    "Three-metric dashboard",
    "Reproducible numbers, units and visible threshold",
  ],
  [
    "Simulated network monitor",
    "Compare two timing policies on a fixed dataset.",
    "5-15",
    "lab/3",
    "Spreadsheet or Python",
    "Group the supplied intervals by identifier.|Count intervals above 180 and 320 ms.|Compare to the simulator and document blind spots.",
    "Rule comparison with event table",
    "Correct grouping, boundary conditions and missed deviations",
  ],
  [
    "Diagnostic log review",
    "Separate readiness from stored diagnostic information.",
    "3-2",
    "lab/1",
    "Workbook",
    "Record all three fictional reports.|Classify supported, incomplete and unsupported states.|Write an evidence-based summary for each.",
    "Diagnostic interpretation matrix",
    "Correct categories and explicit limits on conclusions",
  ],
  [
    "Firmware integrity verifier",
    "Compare two inert strings against an approved reference.",
    "5-4",
    "lab/2",
    "Browser or offline Python editor",
    "Copy both text samples from the lab as UTF-8 without a final newline.|Use a standard SHA-256 library on each and compare to the lab reference.|Explain the separate need for signed metadata.",
    "Two digest records and a verification decision",
    "Byte accuracy and distinction between integrity and authenticity",
  ],
  [
    "Simulated ECU architecture",
    "Describe how a model processor makes a startup decision.",
    "5-1",
    "lab/2",
    "Diagram editor",
    "Draw the bootloader, trust anchor, image and recovery store.|Show an allowed and a held image.|Explain how approved recovery is selected.",
    "State diagram for the teaching ECU",
    "Clear decisions, trust anchor and recovery state",
  ],
  [
    "Intrusion detection prototype",
    "Estimate how a timing rule performs on labeled samples.",
    "5-13",
    "lab/3",
    "Notebook or spreadsheet",
    "Label the single 300 ms pause as an expected classroom event of interest.|Compare alerts under three thresholds.|Count correct, missed and excess alerts and explain why this dataset cannot prove real-world accuracy.",
    "Detector evaluation table",
    "Transparent labels, precision and recall where defined, limitations",
  ],
  [
    "Isolated ECU security laboratory",
    "Design a repeatable software-only release exercise.",
    "5-3",
    "lab/2",
    "Workbook and offline editor",
    "Define a disposable workspace using only the inert lab strings.|Record the expected result for each sample.|Repeat from a clean document and reconcile the results.",
    "Lab procedure and observation log",
    "Isolation statement, repeatability and controlled recovery",
  ],
  [
    "Fictional vehicle assessment",
    "Evaluate the trip service against a privacy requirement.",
    "4-16",
    "lab/5",
    "Assessment lab and workbook",
    "Choose an asset and ownership boundary.|Complete the risk and treatment form.|Download the report, then add a closure criterion and reviewer.",
    "Assessment report",
    "Traceable evidence, justified impact and accountable owner",
  ],
  [
    "Monitoring dashboard",
    "Combine a signal timeline with an analyst queue.",
    "5-15",
    "lab/3",
    "Spreadsheet or local chart tool",
    "Summarize events by ID and gap length.|Assign each alert a status and reviewer.|Visualize threshold changes and explain how they affect workload.",
    "Two-view dashboard",
    "Consistent totals, useful labels and a reasoned triage rule",
  ],
  [
    "Complete TARA workbook",
    "Connect a fictional risk scenario to a treatment decision.",
    "4-7",
    "lab/5",
    "Spreadsheet and assessment lab",
    "Document the item boundary, assets and possible damage.|Describe two scenarios with impact, feasibility rationale, assumptions and risk method.|Record treatment, cybersecurity goals, residual risk, evidence and decision owner.",
    "Versioned educational TARA register",
    "Traceability, supported ratings, residual risk and review ownership",
  ],
];
export const projects = work.map(
  ([title, objective, id, url, tools, steps, output, criteria], i) => ({
    i,
    title,
    objective,
    id,
    url,
    tools,
    steps: steps.split("|"),
    output,
    criteria,
    level: i < 4 ? 0 : i < 8 ? 1 : 2,
  }),
);
export function Projects() {
  const [level, l] = useState(0),
    { p } = useAcademy();
  return (
    <>
      <Head
        tag="Portfolio studio"
        title="Hands-on projects"
        copy="Work from the teaching datasets. Record a project summary privately and download a workbook for your portfolio."
      />
      <Tabs active={level} items={levels.slice(0, 3)} set={l} />
      <div className="cards spaced">
        {projects
          .filter((x) => x.level === level)
          .map((x) => (
            <a className="panel stack" key={x.i} href={"#project/" + x.i}>
              <div className="meta">
                {p.projects[x.i] ? <CheckCircle2 /> : <FolderKanban />}
                {p.projects[x.i] ? "Submitted" : levels[level]}
              </div>
              <h3>{x.title}</h3>
              <p>{x.objective}</p>
              <small>{x.output}</small>
            </a>
          ))}
      </div>
    </>
  );
}
export function Project({ i }: { i: number }) {
  const x = projects[i],
    { p, change } = useAcademy(),
    [value, set] = useState(p.projects[i] || ""),
    [checks, t] = useState<boolean[]>(x.steps.map(() => !!p.projects[i]));
  const doc = [
    x.title,
    x.objective,
    x.tools,
    ...x.steps,
    x.output,
    x.criteria,
    value,
  ].join("\n\n");
  return (
    <>
      <a className="textlink back" href="#projects">
        <FolderKanban />
        Projects
      </a>
      <Head
        tag={levels[x.level] + " project"}
        title={x.title}
        copy={x.objective}
      />
      <div className="split reading">
        <div className="stack">
          <div className="panel stack">
            <h3>Assignment</h3>
            {x.steps.map((s, j) => (
              <label key={s} className="check">
                <input
                  type="checkbox"
                  checked={checks[j]}
                  onChange={() => t(checks.map((v, k) => (j === k ? !v : v)))}
                />
                {s}
              </label>
            ))}
            <a
              href={"#" + x.url}
              target="_blank"
              rel="noreferrer"
              className="textlink"
            >
              <FlaskConical />
              Open workspace in a new tab
            </a>
          </div>
          <div className="panel stack">
            <h3>Portfolio submission</h3>
            <p>
              Describe your method, result and limitations using fictional data.
              This summary stays private. To share a separate version, submit it
              to the community for review.
            </p>
            <textarea
              aria-label="Project summary"
              value={value}
              onChange={(e) => set(e.target.value)}
              rows={7}
              maxLength={5000}
            />
            <small>
              Check all steps and write at least 40 characters ·{" "}
              {value.trim().length} written
            </small>
            <div className="actions">
              <button
                disabled={
                  !checks.every(Boolean) ||
                  value.trim().length < 40 ||
                  p.projects[i] === value
                }
                className="btn primary"
                onClick={() =>
                  change(
                    { projects: { ...p.projects, [i]: value } },
                    "Submitted " + x.title,
                  )
                }
              >
                {p.projects[i] === value
                  ? "Submitted"
                  : p.projects[i]
                    ? "Update submission"
                    : "Submit privately"}
              </button>
              <button
                className="btn"
                onClick={() =>
                  saveFile("VEHICLESEC-project-" + (i + 1) + ".txt", doc)
                }
              >
                <Download />
                Workbook
              </button>
            </div>
          </div>
        </div>
        <aside className="panel stack">
          <h3>Required knowledge</h3>
          <a className="textlink" href={"#lesson/" + x.id}>
            {getLesson(x.id).title}
          </a>
          <h4>Tools</h4>
          <p>{x.tools}</p>
          <h4>Expected output</h4>
          <p>{x.output}</p>
          <h4>Evaluation criteria</h4>
          <p>{x.criteria}</p>
          <a className="textlink" href="#community/Project">
            Project showcase
          </a>
        </aside>
      </div>
    </>
  );
}
const roles = [
  [
    "Automotive penetration tester",
    "Plan authorized assessments, define safe boundaries and translate evidence into remediation.",
    "4-1 4-11 4-16",
    "7-1",
    10,
    "tuv-test",
  ],
  [
    "Automotive cybersecurity researcher",
    "Design controlled studies, critique datasets and communicate uncertainty.",
    "6-1 6-5 6-7",
    "7-1",
    8,
    "purdue",
  ],
  [
    "Embedded security engineer",
    "Design secure startup, isolated services and update flows for constrained devices.",
    "5-2 5-4 5-5",
    "7-4",
    6,
    "tuv",
  ],
  [
    "ECU security analyst",
    "Interpret firmware manifests, controller boundaries and signed release evidence.",
    "5-1 5-3 5-7",
    "7-1",
    9,
    "sae-course",
  ],
  [
    "Automotive security architect",
    "Define trust boundaries, evaluate engineering trade-offs and trace requirements across suppliers.",
    "4-6 5-8 6-4",
    "7-5",
    0,
    "tuv",
  ],
  [
    "Vehicle security consultant",
    "Prioritize risks and help organizations document management and approval evidence.",
    "4-7 6-6 7-3",
    "7-2",
    12,
    "sae-course",
  ],
  [
    "Automotive digital forensics analyst",
    "Preserve evidence, reconcile timestamps and communicate incident findings.",
    "5-14 5-15 5-16",
    "7-6",
    5,
    "forensics",
  ],
] as const;
export function Careers() {
  const [i, set] = useState(0),
    [title, copy, ids, std, j, res] = roles[i];
  return (
    <>
      <Head
        tag="Career roadmap"
        title="Choose your automotive security path"
        copy="Compare seven roles and build evidence of the skills each one needs."
      />
      <div className="split">
        <aside className="panel stack">
          {roles.map(([r], n) => (
            <button
              key={n}
              aria-pressed={n === i}
              onClick={() => set(n)}
              className="rowlink"
            >
              {r}
            </button>
          ))}
        </aside>
        <div className="stack">
          <div className="panel stack">
            <div className="meta">Role profile</div>
            <h2>{title}</h2>
            <p>{copy}</p>
            <h4>Recommended study sequence</h4>
            {[...ids.split(" "), std].map((id) => (
              <a className="rowlink" href={"#lesson/" + id} key={id}>
                <BookOpen />
                {getLesson(id).title}
              </a>
            ))}
            <h4>Portfolio evidence</h4>
            <p>
              {projects[j].output}. Include a methods note with assumptions,
              evidence and decisions.
            </p>
            <a className="textlink" href={"#project/" + j}>
              {projects[j].title}
            </a>
          </div>
          <h3>Training & reference material</h3>
          {[...new Set([res, "tuv"])].map((id) => (
            <Reference key={id} r={resources.find((x) => x.id === id)!} />
          ))}
        </div>
      </div>
    </>
  );
}
export function Glossary() {
  const [q, set] = useState("");
  const hits = lessons
    .filter((l) => (l.title + l.body).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.title.localeCompare(b.title));
  return (
    <>
      <Head tag="Technical glossary" title="Terms & concepts" />
      <Query q={q} set={set} hint="Search terms and definitions" />
      <div className="stack spaced">
        {hits.map((l) => (
          <details key={l.id}>
            <summary>{l.title}</summary>
            <p>{l.body}</p>
            <a className="textlink" href={"#lesson/" + l.id}>
              Study this topic
            </a>
          </details>
        ))}
        {!hits.length && <p>No matches. Try a short term such as CAN.</p>}
      </div>
    </>
  );
}
export function Dashboard() {
  const { p, next, sync, retry } = useAcademy(),
    [tab, t] = useState(0),
    done = core.filter((l) => p.done.includes(l.id)).length;
  const attempts = p.attempts,
    good = attempts.filter((a) => a.pass).length,
    fail = [...new Set(attempts.map((a) => a.id))].filter(
      (id) => !attempts.find((a) => a.id === id)?.pass,
    );
  const earned = [
    "First lesson",
    "First simulation",
    "First portfolio entry",
    "All lab exercises",
    "Study map complete",
  ].filter(
    (x, i) =>
      [
        p.done.length,
        p.labs.length,
        Object.keys(p.projects).length,
        p.labs.length === 6,
        done === core.length,
      ][i],
  );
  const active = p.started.filter((x) => !p.done.includes(x));
  return (
    <>
      <Head tag="Learning dashboard" title="Your progress">
        <div className="actions">
          <a className="textlink" href="#collections">
            Courses &amp; reading lists
          </a>
          <span className="meta">{sync}</span>
          {/failed|load progress|another tab/.test(sync) && (
            <button className="btn" onClick={retry}>
              Retry
            </button>
          )}
        </div>
      </Head>
      <div className="panel stack">
        <div className="spread">
          <div>
            <small>
              {done === core.length
                ? "All milestones achieved"
                : "Level " + (next.l + 1) + " · " + tracks[next.l]}
            </small>
            <h2>
              {done} / {core.length} roadmap lessons
            </h2>
          </div>
          <h2 className="accent">{Math.round((100 * done) / core.length)}%</h2>
        </div>
        <Meter n={done} total={core.length} />
        <div className="spread">
          <p>
            {done === core.length
              ? "Keep practicing in the virtual lab."
              : "Recommended next lesson · " + next.title}
          </p>
          <a
            className="btn primary"
            href={done === core.length ? "#labs" : "#lesson/" + next.id}
          >
            {done === core.length ? "Open lab" : "Study lesson"}
          </a>
        </div>
      </div>
      <div className="summary">
        {[
          ["Labs", p.labs.length + "/6", "labs"],
          ["Correct answers", good + "/" + attempts.length, "quiz"],
          ["Submissions", Object.keys(p.projects).length, "projects"],
          ["Bookmarks", p.saved.length, "saved"],
        ].map(([label, n, url]) => (
          <a className="panel" key={label} href={"#" + url}>
            <small>{label}</small>
            <h2>{n}</h2>
          </a>
        ))}
      </div>
      <Tabs
        items={[
          "Overview",
          "Lessons",
          "Quiz history",
          "Portfolio",
          "Bookmarks",
          "Study history",
        ]}
        active={tab}
        set={t}
      />
      <div className="spaced stack">
        {tab === 0 && (
          <div className="cards">
            <div className="panel stack">
              <h3>In progress</h3>
              {active.map((id) => (
                <a key={id} className="rowlink" href={"#lesson/" + id}>
                  {getLesson(id).title}
                </a>
              ))}
              {!active.length && (
                <p>Open a lesson to start tracking it here.</p>
              )}
            </div>
            <div className="panel stack">
              <h3>Achievements</h3>
              {earned.map((x) => (
                <div className="meta" key={x}>
                  <Award />
                  {x}
                </div>
              ))}
              {!earned.length && (
                <p>Pass a lesson check to earn your first achievement.</p>
              )}
            </div>
            <div className="panel stack">
              <h3>Laboratory record</h3>
              {labs.map((l, i) => (
                <a key={i} className="rowlink" href={"#lab/" + i}>
                  {p.labs.includes(String(i)) ? (
                    <CheckCircle2 className="pass" />
                  ) : (
                    <FlaskConical />
                  )}
                  {l.title}
                </a>
              ))}
            </div>
          </div>
        )}
        {tab === 1 && (
          <div className="panel stack">
            <h3>Completed lessons · {p.done.length}</h3>
            {!p.done.length && (
              <a className="textlink" href="#map">
                Explore the study map
              </a>
            )}
            {p.done.map((id) => (
              <a key={id} className="rowlink" href={"#lesson/" + id}>
                <CheckCircle2 />
                {getLesson(id).title}
              </a>
            ))}
          </div>
        )}
        {tab === 2 && (
          <div className="panel stack">
            <h3>Topics to revisit</h3>
            {fail.map((id) => (
              <a key={id} className="rowlink" href={"#lesson/" + id}>
                {getLesson(id).title}
              </a>
            ))}
            {!fail.length && (
              <p>
                {attempts.length
                  ? "Your latest answers were correct."
                  : "Complete a check to see your results."}
              </p>
            )}
            <a className="textlink" href="#quiz">
              Practice questions
            </a>
            <h3>Latest attempts</h3>
            {attempts.map((x, i) => (
              <div key={i} className="spread">
                <a href={"#lesson/" + x.id}>{getLesson(x.id).title}</a>
                <small>
                  {x.pass ? "Correct" : "Review"} ·{" "}
                  {new Date(x.at).toLocaleString()}
                </small>
              </div>
            ))}
          </div>
        )}
        {tab === 3 && (
          <div className="panel stack">
            <h3>Private submissions</h3>
            {Object.keys(p.projects).map((id) => (
              <a className="rowlink" key={id} href={"#project/" + id}>
                {projects[+id]?.title}
              </a>
            ))}
            <a className="textlink" href="#projects">
              Open projects
            </a>
            <h3>Exercise notes & reports</h3>
            {Object.keys(p.notes).map((id) => (
              <a
                className="rowlink"
                key={id}
                href={id === "assessment" ? "#lab/5" : "#lesson/" + id}
              >
                {id === "assessment"
                  ? "Assessment report"
                  : getLesson(id).title}
              </a>
            ))}
          </div>
        )}
        {tab === 4 && (
          <div className="cards">
            {!p.saved.length && (
              <a className="panel" href="#library">
                Find resources to bookmark
              </a>
            )}
            {resources
              .filter((r) => p.saved.includes(r.id))
              .map((r) => (
                <Reference r={r} key={r.id} />
              ))}
          </div>
        )}
        {tab === 5 && (
          <div className="panel stack">
            {!p.history.length && (
              <p>Your activity will appear here as you study.</p>
            )}
            {p.history.map((x, i) => (
              <div className="spread" key={i}>
                <span>{x.title}</span>
                <small>{new Date(x.at).toLocaleString()}</small>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
