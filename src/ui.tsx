"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  Check,
  Bookmark,
  Download,
  Search,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  BookOpen,
  FileText,
  SquarePlay,
} from "lucide-react";
import { empty, type Profile } from "./model";
import { core, levels } from "./data/curriculum";
import { resources, type Resource } from "./data/resources";
export const apiHeaders = {
  "Content-Type": "application/json",
  "X-Vehiclesec": "1",
};
export const useProfile = () => {
  const [p, set] = useState(empty),
    [sync, status] = useState("Connecting"),
    [loaded, ready] = useState(false);
  const ver = useRef(0),
    mode = useRef("loading"),
    last = useRef(empty),
    pending = useRef(empty),
    busy = useRef(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/progress", { cache: "no-store" })
      .then(async (r) => {
        if (!alive) return;
        if (r.status === 401) {
          mode.current = "local";
          status("On this device");
          const d =
            JSON.parse(localStorage.getItem("vs-academy") || "null") || empty;
          set(d);
          last.current = d;
        } else if (r.ok) {
          const { version, data } = (await r.json()) as {
            version: number;
            data: Profile;
          };
          ver.current = version;
          mode.current = "cloud";
          status("Synced");
          set(data);
          last.current = data;
        } else throw Error();
      })
      .catch(() => {
        mode.current = "error";
        status("Unable to load progress");
      })
      .finally(() => {
        if (alive) ready(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  function change(patch: Partial<Profile>, event?: string) {
    set((old) => ({
      ...old,
      ...patch,
      ...(event
        ? {
            history: [{ title: event, at: Date.now() }, ...old.history].slice(
              0,
              80,
            ),
          }
        : {}),
    }));
  }
  async function flush() {
    if (busy.current) return;
    busy.current = true;
    try {
      while (last.current !== pending.current) {
        const data = pending.current;
        status("Saving…");
        const res = await fetch("/api/progress", {
          method: "PUT",
          headers: apiHeaders,
          body: JSON.stringify({ version: ver.current, data }),
          keepalive: JSON.stringify(data).length < 48000,
        });
        if (res.status === 409) {
          status("Updated in another tab. Reload to continue.");
          mode.current = "conflict";
          break;
        }
        if (!res.ok) throw Error();
        ver.current = ((await res.json()) as { version: number }).version;
        last.current = data;
        status("Synced");
      }
    } catch {
      status("Save failed. Retry from Dashboard.");
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    if (!loaded || p === last.current) return;
    pending.current = p;
    if (mode.current === "local") {
      try {
        localStorage.setItem("vs-academy", JSON.stringify(p));
        last.current = p;
      } catch {
        status("Device storage full");
      }
    } else if (mode.current === "cloud") void flush();
  }, [p, loaded]);
  const next = core.find((l) => !p.done.includes(l.id)) || core[0];
  return {
    p,
    change,
    next,
    loaded,
    sync,
    retry: () => (mode.current === "cloud" ? flush() : location.reload()),
  };
};
export const Context = createContext<ReturnType<typeof useProfile>>(null!);
export const useAcademy = () => useContext(Context);
export function Head({
  tag,
  title,
  copy,
  children,
}: {
  tag: string;
  title: string;
  copy?: string;
  children?: ReactNode;
}) {
  return (
    <div className="pagehead">
      <div className="eyebrow">{tag}</div>
      <h1>{title}</h1>
      {copy && <p>{copy}</p>}
      {children}
    </div>
  );
}
export function Meter({ n, total }: { n: number; total: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Completion"
      aria-valuenow={n}
      aria-valuemin={0}
      aria-valuemax={total}
      className="meter"
    >
      <div style={{ width: (100 * n) / total + "%" }} />
    </div>
  );
}
export function Flow({ items }: { items: string[] }) {
  return (
    <div className="flow">
      {items.map((s, i) => (
        <div key={i}>
          {i > 0 && <ChevronRight size={16} />}
          <span>{s}</span>
        </div>
      ))}
    </div>
  );
}
export function Query({
  q,
  set,
  hint,
}: {
  q: string;
  set: (s: string) => void;
  hint: string;
}) {
  return (
    <label className="query">
      <Search size={19} />
      <input
        aria-label={hint}
        type="search"
        value={q}
        onChange={(e) => set(e.target.value)}
        placeholder={hint}
      />
    </label>
  );
}
export function Select({
  label,
  value,
  options,
  set,
}: {
  label: string;
  value: string;
  options: string[];
  set: (s: string) => void;
}) {
  return (
    <div className="select">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        <option value="">{label}</option>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <ChevronDown size={16} />
    </div>
  );
}
export function Tabs({
  items,
  active,
  set,
}: {
  items: string[];
  active: number;
  set: (i: number) => void;
}) {
  return (
    <div className="tabs">
      {items.map((s, i) => (
        <button key={s} aria-pressed={i === active} onClick={() => set(i)}>
          {s}
        </button>
      ))}
    </div>
  );
}
export function saveFile(name: string, body: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([body], { type: "text/plain;charset=utf-8" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export function Reference({ r }: { r: Resource }) {
  const { p, change } = useAcademy();
  const on = p.saved.includes(r.id);
  return (
    <article className="panel reference">
      <div className="spread">
        <span className="meta">
          {r.kind} · {levels[r.level - 1]}
        </span>
        <button
          className="icon"
          aria-label={on ? "Remove bookmark" : "Bookmark " + r.title}
          aria-pressed={on}
          onClick={() =>
            change({
              saved: on
                ? p.saved.filter((x) => x !== r.id)
                : [...p.saved, r.id],
            })
          }
        >
          <Bookmark size={19} fill={on ? "currentColor" : "none"} />
        </button>
      </div>
      <h3>
        <a target="_blank" rel="noreferrer" href={r.url}>
          {r.title}
        </a>
      </h3>
      <p>{r.summary}</p>
      <small>
        {r.source}
        {r.date ? " · " + r.date : ""}
      </small>
      <a className="textlink" href={r.url} target="_blank" rel="noreferrer">
        {r.pdf ? (
          <Download />
        ) : r.kind === "Video" ? (
          <SquarePlay />
        ) : (
          <BookOpen />
        )}
        {r.pdf ? "Open PDF" : r.kind === "Video" ? "View video" : "View source"}
      </a>
    </article>
  );
}
export function Library({
  news = false,
  saved = false,
}: {
  news?: boolean;
  saved?: boolean;
}) {
  const { p } = useAcademy();
  const [q, query] = useState(""),
    [kind, k] = useState(""),
    [topic, t] = useState(""),
    [level, l] = useState(""),
    [only, o] = useState(saved);
  const all = news
    ? resources
        .filter((r) => r.date)
        .sort((a, b) => b.date!.localeCompare(a.date!))
    : resources;
  const rows = all.filter(
    (r) =>
      (!only || p.saved.includes(r.id)) &&
      (!level || levels[r.level - 1] === level) &&
      (!kind || kind === r.kind) &&
      (!topic || topic === r.topic) &&
      [r.title, r.kind, r.summary, r.source, r.topic, r.id]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  return (
    <>
      <Head
        tag={news ? "Editorial selection" : "Knowledge centre"}
        title={news ? "Research & industry updates" : "Research library"}
        copy={
          news
            ? "Dated publications, standards updates and incident reports, ordered by publication date."
            : "Search papers, video lessons, standard summaries and practical references. Some publishers charge for full access."
        }
      />
      <div className="tools">
        <Query q={q} set={query} hint="Search by topic, title or source" />
        <Select
          label="All topics"
          options={[...new Set(all.map((r) => r.topic))].sort()}
          value={topic}
          set={t}
        />
        <Select
          label="All formats"
          options={[...new Set(all.map((r) => r.kind))].sort()}
          value={kind}
          set={k}
        />
        <Select label="All levels" options={levels} value={level} set={l} />
        <button className="btn" aria-pressed={only} onClick={() => o(!only)}>
          <Bookmark />
          Saved
        </button>
      </div>
      <div className="spread sectionline">
        <small>
          {rows.length} {rows.length === 1 ? "resource" : "resources"}
        </small>
        <a className="textlink" href="#collections/lists">
          Reading lists
        </a>
        <a className="textlink" href={news ? "#library" : "#research"}>
          {news ? "Full library" : "Latest research"}
        </a>
      </div>
      <div className="cards">
        {rows.map((r) => (
          <Reference r={r} key={r.id} />
        ))}
      </div>
      {!rows.length && (
        <div className="panel">
          <p>
            {only && !p.saved.length
              ? "Use the bookmark icon to save resources for later."
              : "No references match these filters."}
          </p>
          <button
            className="btn"
            onClick={() => {
              query("");
              o(false);
              l("");
              k("");
              t("");
            }}
          >
            Show all resources
          </button>
        </div>
      )}
    </>
  );
}
export function Checkpoint({
  question,
  choices,
  answer,
  why,
  onResult,
  label = "Check answer",
}: {
  question: string;
  choices: string[];
  answer: number;
  why: string;
  onResult: (ok: boolean) => void;
  label?: string;
}) {
  const [pick, set] = useState(-1),
    [checked, check] = useState(false),
    pass = pick === answer;
  return (
    <section className="panel quiz">
      <div className="meta">Knowledge check</div>
      <h3>{question}</h3>
      {choices.map((s, i) => (
        <button
          className={
            "option " +
            (checked && i === answer
              ? "correct"
              : checked && pick === i
                ? "wrong"
                : "")
          }
          disabled={checked}
          aria-pressed={i === pick}
          key={i}
          onClick={() => set(i)}
        >
          <b>{"ABCD"[i]}</b>
          {s}
          {checked && i === answer && <CheckCircle2 />}
        </button>
      ))}
      {checked ? (
        <div role="status">
          <h4 className={pass ? "pass" : "warn"}>
            {pass ? "Correct · 1 / 1" : "Review this answer · 0 / 1"}
          </h4>
          <p>
            <strong>{choices[answer]}.</strong> {why}
          </p>
          <button
            className="btn"
            onClick={() => {
              check(false);
              set(-1);
            }}
          >
            Try again
          </button>
        </div>
      ) : (
        <button
          disabled={pick < 0}
          className="btn primary"
          onClick={() => {
            check(true);
            onResult(pass);
          }}
        >
          <Check />
          {label}
        </button>
      )}
    </section>
  );
}
export function Notebook({ id, prompt }: { id: string; prompt: string }) {
  const { p, change } = useAcademy();
  const [note, set] = useState(p.notes[id] || "");
  return (
    <div className="panel">
      <h3>Practical exercise</h3>
      <p>{prompt}</p>
      <textarea
        value={note}
        rows={4}
        maxLength={3000}
        aria-label="Your exercise notes"
        onChange={(e) => set(e.target.value)}
        placeholder="Record your reasoning using fictional data only…"
      />
      <div className="actions">
        <button
          className="btn"
          disabled={!note.trim() || p.notes[id] === note}
          onClick={() =>
            change(
              { notes: { ...p.notes, [id]: note } },
              "Saved exercise " + id,
            )
          }
        >
          <FileText />
          {p.notes[id] === note ? "Notes saved" : "Save notes"}
        </button>
        {note && (
          <button
            className="textlink"
            onClick={() =>
              saveFile("VEHICLESEC-" + id + ".txt", prompt + "\n\n" + note)
            }
          >
            <Download />
            Download
          </button>
        )}
      </div>
    </div>
  );
}
