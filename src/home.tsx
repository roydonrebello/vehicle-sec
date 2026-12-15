"use client";
import { useEffect, useState, useRef, type CSSProperties } from "react";
import {
  Play,
  Map,
  FlaskConical,
  GraduationCap,
  LibraryBig,
  ChevronDown,
  CarFront,
  ShieldCheck,
  LayoutDashboard,
  Search,
  Menu,
  X,
  Route,
  BookMarked,
  SquareTerminal,
  MessagesSquare,
  ClipboardList,
  BriefcaseBusiness,
  CircleHelp,
  Gauge,
  FileCheck2,
  Newspaper,
  FolderKanban,
} from "lucide-react";
import { motion } from "framer-motion";
import { Tour } from "./tour/Tour";
import { courses } from "./learn";
import { labs } from "./labs";
import { lessons, groups } from "./data/curriculum";
import { resources } from "./data/resources";
import { Reference, useAcademy } from "./ui";
const links = [
  ["home", "Home"],
  ["map", "Study Map"],
  ["academy", "Academy"],
  ["labs", "Virtual Lab"],
  ["library", "Library"],
];
const other = [
  ["explorer", "Vehicle Explorer", CarFront],
  ["simulator", "Security Simulator", Gauge],
  ["projects", "Projects", FolderKanban],
  ["quiz", "Knowledge Checks", ClipboardList],
  ["standards", "Standards", FileCheck2],
  ["research", "Latest Research", Newspaper],
  ["careers", "Career Paths", BriefcaseBusiness],
  ["community", "Community", MessagesSquare],
  ["glossary", "Glossary", BookMarked],
  ["about", "About Vehicle Security", ShieldCheck],
  ["faq", "FAQ", CircleHelp],
  ["contact", "Contact", MessagesSquare],
] as const;
export const siteLinks = [
  ...links,
  ...other.map((a) => [a[0], a[1]]),
  ["dashboard", "Dashboard"],
];
const index = [
  ...siteLinks.map(([href, title]) => ({
    title,
    href: "#" + href,
    group: "Page",
  })),
  ...lessons.map((l) => ({
    title: l.title,
    href: "#lesson/" + l.id,
    group: l.l < 6 ? "Lesson" : "Standard",
  })),
  ...labs.map((l, i) => ({ title: l.title, href: "#lab/" + i, group: "Lab" })),
  ...resources.map((r) => ({ title: r.title, href: r.url, group: r.source })),
];
function Logo() {
  return (
    <a className="logo" href="#home">
      <img src="/favicon.svg" alt="" />
      <span>
        VEHICLE<b>SEC</b>
      </span>
    </a>
  );
}
export function Header({ page }: { page: string }) {
  const [more, m] = useState(false),
    [menu, toggle] = useState(false),
    [q, set] = useState(""),
    dialog = useRef<HTMLDialogElement>(null),
    header = useRef<HTMLElement>(null);
  function close() {
    m(false);
    toggle(false);
    dialog.current?.close();
  }
  function open() {
    close();
    set("");
    dialog.current?.showModal();
    dialog.current?.querySelector("input")?.focus();
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        open();
      }
    }
    function outside(e: Event) {
      if (!header.current?.contains(e.target as Node)) close();
    }
    window.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("hashchange", close);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("hashchange", close);
    };
  }, []);
  const hits = index
    .filter((o) =>
      [o.title, o.group]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    )
    .slice(0, q ? 50 : 7);
  const navPage =
    page === "lesson" ? "academy" : page === "lab" ? "labs" : page;
  return (
    <header ref={header}>
      <div className="wrap nav">
        <Logo />
        <nav className={menu ? "open" : ""}>
          {links.map(([href, label]) => (
            <a
              href={"#" + href}
              aria-current={href === navPage ? "page" : undefined}
              key={href}
              onClick={close}
            >
              {label}
            </a>
          ))}
          <button
            className="more"
            onClick={() => m(!more)}
            aria-expanded={more}
          >
            More <ChevronDown size={15} />
          </button>
          {(more || menu) && (
            <div className="dropdown">
              {other.map(([href, label, Icon]) => (
                <a href={"#" + href} key={href} onClick={close}>
                  <Icon size={18} />
                  {label}
                </a>
              ))}
            </div>
          )}
        </nav>
        <div className="navend">
          <button
            className="icon searchicon"
            onClick={open}
            aria-label="Search VEHICLESEC"
          >
            <Search />
          </button>
          <a
            href="#dashboard"
            className="btn dash"
            onClick={close}
            aria-label="Dashboard"
          >
            <LayoutDashboard />
            <span>Dashboard</span>
          </a>
          <button
            className="icon hamburger"
            aria-label="Toggle navigation"
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <dialog
        ref={dialog}
        aria-label="Site search"
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <div className="panel stack">
          <div className="spread">
            <h2>Search VEHICLESEC</h2>
            <button aria-label="Close search" className="icon" onClick={close}>
              <X />
            </button>
          </div>
          <label className="query">
            <Search />
            <input
              aria-label="Search lessons, labs and resources"
              type="search"
              placeholder="Search lessons, labs and resources"
              value={q}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <div className="hits">
            {!hits.length && <p>Try CAN, secure boot or projects.</p>}
            {hits.map((o, i) => (
              <a
                key={i}
                href={o.href}
                target={o.href.startsWith("http") ? "_blank" : undefined}
                rel="noreferrer"
                onClick={close}
              >
                {o.title}
                <small>{o.group}</small>
              </a>
            ))}
          </div>
        </div>
      </dialog>
    </header>
  );
}
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="spread">
          <Logo />
          <small>Understand. Analyze. Test. Secure.</small>
        </div>
        <div className="footerlinks">
          {other.map(([href, label]) => (
            <a href={"#" + href} key={href}>
              {label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
const areas = [
  [
    "map",
    "Study Map",
    "Explore Study Roadmap",
    groups.length - 1 + " levels",
    "Follow a guided path from fundamentals to research.",
    Route,
    "#2dd9ff",
  ],
  [
    "academy",
    "Academy",
    "Explore Academy",
    courses.length + " courses",
    "Build your skills with lessons and knowledge checks.",
    GraduationCap,
    "#8f82ff",
  ],
  [
    "labs",
    "Virtual Lab",
    "Enter Virtual Lab",
    labs.length + " labs",
    "Practice on simulated vehicle systems and networks.",
    SquareTerminal,
    "#37e5bd",
  ],
  [
    "library",
    "Research Library",
    "Explore Research Library",
    resources.length + " resources",
    "Find papers, standards and technical references.",
    LibraryBig,
    "#549fff",
  ],
] as const;
function Traces({ n }: { n: number }) {
  return (
    <svg className="traces" viewBox="0 0 200 100" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => {
        const x = 45 + i * 9,
          y = 12 + i * 11,
          dx = 36 + (i % 3) * 8;
        return (
          <g key={i}>
            <path
              d={
                "M0 " +
                y +
                "H" +
                x +
                "l" +
                dx +
                " " +
                (i % 2 === 0 ? "-" : "") +
                dx +
                "h80"
              }
              strokeDasharray={i % 3 ? "" : "3 3"}
            />
            <circle cx={x} cy={y} r={i % 2 ? 2 : 2.8} />
          </g>
        );
      })}
    </svg>
  );
}
export function Home() {
  const { p, next } = useAcademy();
  const news = resources
    .filter((r) => r.date)
    .sort((a, b) => b.date!.localeCompare(a.date!))
    .slice(0, 3);
  return (
    <>
      <section className="hero">
        <div className="wrap heroInner">
          <div className="heroText">
            <div className="eyebrow">
              <i />
              Understand. Analyze. Test. Secure.
            </div>
            <h1>
              <span>Master the art of</span> <span>Automotive</span>{" "}
              <span>Cybersecurity</span>
            </h1>
            <p>
              Explore Vehicle Security. Learn Automotive Penetration Testing.
              Build the Future of Connected Vehicle Protection.
            </p>
            <div className="actions">
              <a href={"#lesson/" + next.id} className="btn primary">
                <Play fill="currentColor" />
                {p.started.length ? "Continue Learning" : "Start Learning"}
              </a>
              <a href="#labs" className="btn secondary">
                <FlaskConical />
                Enter Virtual Lab
              </a>
            </div>
          </div>
          <Tour />
        </div>
      </section>
      <div className="wrap">
        <div className="featuregrid">
          {areas.map(([href, title, label, count, copy, Icon, color], i) => (
            <motion.a
              whileHover={{ y: -4 }}
              transition={{ duration: 0.2 }}
              key={href}
              href={"#" + href}
              aria-label={label}
              className="feature"
              style={{ "--tint": color } as CSSProperties}
            >
              <Traces n={i} />
              <div className="spread">
                <span className="tileicon">
                  <Icon />
                </span>
                <span className="count">{count}</span>
              </div>
              <h2>{title}</h2>
              <p>{copy}</p>
            </motion.a>
          ))}
        </div>
        <section className="below">
          <div className="eyebrow">Learning path</div>
          <div className="spread">
            <h2>Six levels of vehicle security</h2>
            <a className="btn" href="#map">
              <Map />
              Explore Study Roadmap
            </a>
          </div>
          <div className="homepath">
            {[
              "Cybersecurity",
              "Engineering",
              "Protocols",
              "Assessment",
              "Advanced",
              "Research",
            ].map((t, i) => (
              <a key={t} href={"#lesson/" + groups[i][0].id}>
                <span>0{i + 1}</span>
                <b>{t}</b>
                <small>{groups[i].length} lessons</small>
              </a>
            ))}
          </div>
        </section>
        <section className="below">
          <div className="eyebrow">From the library</div>
          <div className="spread">
            <h2>Latest research</h2>
            <a className="textlink" href="#research">
              View all updates
            </a>
          </div>
          <div className="cards">
            {news.map((r) => (
              <Reference r={r} key={r.id} />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
