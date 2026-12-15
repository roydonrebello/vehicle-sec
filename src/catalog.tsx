"use client";
import { useState, useEffect } from "react";
import { Head, Tabs, Query, Reference, useAcademy, apiHeaders } from "./ui";
import { resources } from "./data/resources";
import { lessons, getLesson } from "./data/curriculum";
import { CheckCircle2, BookOpen, X } from "lucide-react";
const types = ["Course", "Reading list"];
type Collection = {
  title: string;
  id?: string;
  kind: string;
  visible: boolean;
  items: string[];
};
const fresh = (i: number): Collection => ({
  title: "",
  kind: types[i],
  items: [],
  visible: false,
});
export function Collections({ type }: { type: number }) {
  const [i, t] = useState(type),
    [rows, load] = useState<Collection[]>([]),
    [admin, mod] = useState(false),
    [edit, draft] = useState<Collection | null>(null),
    [q, query] = useState(""),
    [err, error] = useState(""),
    [busy, wait] = useState(false);
  const { p } = useAcademy();
  const all = i ? resources : lessons,
    visible = rows.filter((x) => x.kind === types[i]);
  async function reload() {
    try {
      const res = await fetch("/api/catalog");
      if (res.status === 401) return;
      if (!res.ok) throw Error();
      const data = (await res.json()) as {
        admin: boolean;
        collections: Collection[];
      };
      load(data.collections);
      mod(data.admin);
    } catch {
      error("Could not load collections. Try again later.");
    }
  }
  useEffect(() => {
    void reload();
  }, []);
  async function save() {
    wait(true);
    error("");
    try {
      const res = await fetch("/api/catalog", {
        method: "PUT",
        body: JSON.stringify(edit),
        headers: apiHeaders,
      });
      if (!res.ok) throw Error();
      draft(null);
      await reload();
    } catch {
      error(
        "Unable to save this collection. Review the title and selected entries.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <Head
        tag="Shared study material"
        title="Courses & reading lists"
        copy="Follow lesson sequences and reference lists curated by the site owner. Your own progress and bookmarks remain private."
      />
      <div className="spread">
        <Tabs
          items={["Custom courses", "Reading lists"]}
          active={i}
          set={(n) => {
            t(n);
            draft(null);
            query("");
          }}
        />
        {admin && !edit && (
          <button
            className="btn primary"
            onClick={() => {
              draft(fresh(i));
              query("");
            }}
          >
            Create {types[i].toLowerCase()}
          </button>
        )}
      </div>
      {err && <p className="notice">{err}</p>}
      {admin && edit ? (
        <div className="split spaced">
          <div className="panel stack">
            <label>
              Title
              <input
                maxLength={100}
                value={edit.title}
                onChange={(e) => draft({ ...edit, title: e.target.value })}
              />
            </label>
            <small>
              Items appear in the order you select them. Remove and add an item
              again to move it to the end.
            </small>
            {edit.items.map((id) => (
              <button
                className="rowlink"
                key={id}
                onClick={() =>
                  draft({ ...edit, items: edit.items.filter((x) => x !== id) })
                }
              >
                <X />
                {all.find((x) => x.id === id)?.title}
              </button>
            ))}
            <label className="check">
              <input
                type="checkbox"
                checked={edit.visible}
                onChange={() => draft({ ...edit, visible: !edit.visible })}
              />
              Visible to site visitors
            </label>
            <div className="actions">
              <button
                className="btn primary"
                disabled={
                  busy || !edit.items.length || edit.title.trim().length < 3
                }
                onClick={save}
              >
                Save collection
              </button>
              <button className="btn" onClick={() => draft(null)}>
                Cancel
              </button>
            </div>
          </div>
          <div className="panel stack">
            <Query
              q={q}
              set={query}
              hint={i ? "Find resources" : "Find lessons"}
            />
            {all
              .filter(
                (x) =>
                  !edit.items.includes(x.id) &&
                  x.title.toLowerCase().includes(q.toLowerCase()),
              )
              .map((x) => (
                <button
                  className="rowlink"
                  key={x.id}
                  onClick={() =>
                    draft({ ...edit, items: [...edit.items, x.id] })
                  }
                >
                  + {x.title}
                </button>
              ))}
          </div>
        </div>
      ) : (
        <div className="stack spaced">
          {visible.map((c) => (
            <div className="panel stack" key={c.id}>
              <div className="spread">
                <h3>{c.title}</h3>
                {admin && (
                  <button
                    className="textlink"
                    onClick={() => {
                      draft(c);
                      query("");
                    }}
                  >
                    Edit {c.visible ? "collection" : "private draft"}
                  </button>
                )}
              </div>
              {i ? (
                <div className="cards">
                  {c.items.map((id) => (
                    <Reference
                      key={id}
                      r={resources.find((x) => x.id === id)!}
                    />
                  ))}
                </div>
              ) : (
                c.items.map((id) => (
                  <a key={id} href={"#lesson/" + id} className="rowlink">
                    {p.done.includes(id) ? (
                      <CheckCircle2 className="pass" />
                    ) : (
                      <BookOpen />
                    )}
                    {getLesson(id).title}
                  </a>
                ))
              )}
            </div>
          ))}
          {!visible.length && (
            <div className="panel stack">
              <h3>
                Get started with {i ? "the research library" : "the academy"}
              </h3>
              <p>
                There are no shared {i ? "reading lists" : "custom courses"}{" "}
                yet. Explore{" "}
                {i
                  ? "the full reference catalogue and save your own bookmarks."
                  : "the four difficulty tracks and their lessons."}
              </p>
              <a className="textlink" href={i ? "#library" : "#academy"}>
                {i ? "Browse resources" : "Browse courses"}
              </a>
            </div>
          )}
        </div>
      )}
    </>
  );
}
