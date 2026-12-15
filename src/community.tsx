"use client";
import { useState, useEffect } from "react";
import { Head, Tabs, apiHeaders, saveFile } from "./ui";
import type { Post } from "./model";
const topics = ["Discussion", "Research", "Project", "Contact"];
const faq = [
  [
    "Where should I begin?",
    "Start with Level 1 on the study map. The Academy also groups the same lessons into shorter topic-based courses. Courses share your lesson progress.",
  ],
  [
    "Do the labs connect to vehicles?",
    "No. Every dataset, message and vehicle in the simulations is fictional. The labs do not request hardware access. Keep practical work within those examples.",
  ],
  [
    "How do I complete a lesson?",
    "Read the material, try the exercise and pass the knowledge check on the lesson page. For a milestone, pass all checks in the level and its prerequisites. Practice quizzes track attempts separately.",
  ],
  [
    "What gets saved?",
    "The signed-in dashboard keeps completed lessons, the last 500 question attempts, notes, lab completions, submissions, bookmarks and up to 80 activity entries. Device-only mode uses browser storage.",
  ],
  [
    "Does the academy award certification?",
    "Achievements record learning activity. They have no accreditation. The library links to external training providers, who set their own fees and requirements.",
  ],
  [
    "Can I share my projects?",
    "Your dashboard submissions stay private. Submit a separate, sanitized project summary to the showcase. The site owner reviews it before it becomes visible to other permitted visitors.",
  ],
  [
    "What if a reference is paywalled?",
    "Publisher abstracts and catalogue pages identify the work. Use an institutional subscription for licensed text or select an open PDF in the library.",
  ],
  [
    "How should I report an issue with a lesson?",
    "Use Contact to send the lesson title and a brief description to the site owner. Omit private details, technical secrets and sensitive evidence.",
  ],
];
export function FAQ() {
  return (
    <>
      <Head tag="Help centre" title="Frequently asked questions" />
      <div className="stack readinglimit">
        {faq.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
        <a className="textlink" href="#contact">
          Contact the site owner
        </a>
      </div>
    </>
  );
}
export function Community({ initial }: { initial: string }) {
  const [i, set] = useState(Math.max(0, topics.indexOf(initial))),
    [rows, load] = useState<Post[]>([]),
    [admin, mod] = useState(false),
    [error, err] = useState(""),
    [message, msg] = useState(""),
    [title, name] = useState(""),
    [body, write] = useState(""),
    [parent, reply] = useState(""),
    [pending, busy] = useState(false),
    [access, allow] = useState(false);
  const kind = topics[i];
  async function refresh() {
    try {
      const res = await fetch("/api/community", { cache: "no-store" });
      if (!res.ok) {
        err(
          res.status === 401
            ? "Sign in on the hosted site to submit content. You can download a draft here."
            : "Unable to load submissions.",
        );
        return;
      }
      const data = (await res.json()) as { admin: boolean; rows: Post[] };
      load(data.rows);
      mod(data.admin);
      allow(true);
      err("");
    } catch {
      err("Unable to load submissions.");
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  async function send(data: object, method = "POST") {
    busy(true);
    msg("");
    try {
      const res = await fetch("/api/community", {
        method,
        headers: apiHeaders,
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        msg(
          ((await res.json()) as { error?: string }).error ||
            "Request declined. Check your access and try again.",
        );
        return;
      }
      if (method === "POST") {
        msg(
          i === 3
            ? "Message delivered to the private owner inbox."
            : "Submitted for owner review.",
        );
        write("");
        name("");
        reply("");
      }
      await refresh();
    } catch {
      msg("Unable to confirm submission. Refresh to review your entries.");
    } finally {
      busy(false);
    }
  }
  const filter = rows.filter((r) => r.kind === kind),
    choose = (n: number) => {
      set(n);
      reply("");
      name("");
      write("");
      msg("");
    };
  function thread(r: Post) {
    return (
      <article key={r.id} className="panel stack">
        <small>
          {r.mine ? "Your entry" : "Community member"} ·{" "}
          {new Date(r.created).toLocaleDateString()} · {r.status}
        </small>
        <h3>{r.title}</h3>
        <p className="preserve">{r.body}</p>
        {admin && (
          <div className="actions">
            {r.kind === "Contact" ? (
              r.status === "Pending" && (
                <button
                  className="btn"
                  disabled={pending}
                  onClick={() =>
                    send({ id: r.id, status: "Resolved" }, "PATCH")
                  }
                >
                  Resolve
                </button>
              )
            ) : (
              <>
                {r.status !== "Approved" && (
                  <button
                    disabled={pending}
                    className="btn"
                    onClick={() =>
                      send({ id: r.id, status: "Approved" }, "PATCH")
                    }
                  >
                    Approve
                  </button>
                )}
                {r.status !== "Declined" && (
                  <button
                    disabled={pending}
                    className="btn"
                    onClick={() =>
                      send({ id: r.id, status: "Declined" }, "PATCH")
                    }
                  >
                    Decline
                  </button>
                )}
              </>
            )}
          </div>
        )}
        {r.kind !== "Reply" && r.status === "Approved" && i !== 3 && (
          <>
            <button
              className="textlink"
              onClick={() => {
                reply(r.id);
                name(r.title);
                write("");
                document
                  .getElementById("entry")
                  ?.scrollIntoView({ block: "center" });
              }}
            >
              Write a reply
            </button>
            {rows.filter((x) => x.parent === r.id).map(thread)}
          </>
        )}
      </article>
    );
  }
  return (
    <>
      <Head
        tag="Community"
        title={i === 3 ? "Contact the site owner" : "Learning community"}
        copy={
          i === 3
            ? "Leave a private message about the academy. Messages stay in the site owner’s inbox."
            : "Discuss a learning question, recommend published research or share a project summary. Only approved entries appear to other visitors."
        }
      />
      <Tabs
        items={[
          "Discussion",
          "Research submissions",
          "Project showcase",
          "Contact",
        ]}
        active={i}
        set={choose}
      />
      <div className="split spaced">
        <form
          className="panel stack"
          id="entry"
          onSubmit={(e) => {
            e.preventDefault();
            void send({
              title,
              body,
              kind: parent ? "Reply" : kind,
              parent: parent || undefined,
            });
          }}
        >
          <h3>
            {parent
              ? "Reply to " + title
              : [
                  "Start a discussion",
                  "Suggest published research",
                  "Share your project",
                  "Message the owner",
                ][i]}
          </h3>
          <p>
            Use fictional data. Omit links, personal information, secrets and
            operational instructions.{" "}
            {i === 1 ? "Include the publisher and year." : ""}
          </p>
          {!parent ? (
            <label>
              Title
              <input
                required
                minLength={3}
                maxLength={110}
                value={title}
                onChange={(e) => name(e.target.value)}
              />
            </label>
          ) : (
            <button
              type="button"
              className="textlink"
              onClick={() => choose(i)}
            >
              Cancel reply
            </button>
          )}
          <label>
            Message
            <textarea
              required
              minLength={10}
              maxLength={3500}
              rows={6}
              value={body}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          {access ? (
            <button disabled={pending} className="btn primary">
              {i === 3 ? "Send private message" : "Submit for review"}
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              onClick={() =>
                saveFile("VEHICLESEC-draft.txt", title + "\n" + body)
              }
            >
              Download draft
            </button>
          )}
          <p role="status">{error || message}</p>
          {error && (
            <button type="button" className="textlink" onClick={refresh}>
              Refresh
            </button>
          )}
        </form>
        <div className="stack">
          <h3>
            {admin ? "Owner review · " : ""}
            {
              [
                "Discussion board",
                "Reading recommendations",
                "Project showcase",
                "Private messages",
              ][i]
            }
          </h3>
          {filter.map(thread)}
          {!filter.length && (
            <div className="panel">
              <h3>
                {
                  [
                    "Discussion prompt",
                    "Research review prompt",
                    "Example project brief",
                    "Message history",
                  ][i]
                }
              </h3>
              <p>
                {
                  [
                    "How would you distinguish a missed cabin message from an incomplete trace? Compare the two identifiers in the CAN lab.",
                    "Choose a paper from the library and describe one conclusion that depends on the authors’ dataset.",
                    "Turn the fictional CAN trace into two timelines and explain the 300 ms gap. Include the sample period and a limitation.",
                    "No private messages to display.",
                  ][i]
                }
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
