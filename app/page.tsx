"use client";
import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { Home, Header, Footer, siteLinks } from "@/src/home";
import { Context, useProfile, Library } from "@/src/ui";
import { MapPage, Academy, Review, Standards, LessonView } from "@/src/learn";
import { Labs, Lab, Simulator, labs } from "@/src/labs";
import { Explorer, About, parts } from "@/src/vehicle";
import {
  Dashboard,
  Projects,
  Project,
  Careers,
  Glossary,
  projects,
} from "@/src/portfolio";
import { Collections } from "@/src/catalog";
import { FAQ, Community } from "@/src/community";
import { lessons } from "@/src/data/curriculum";
function Screen({ slug }: { slug: string }) {
  const [page, id, context] = slug.split("/"),
    n = Number(id);
  switch (page) {
    case "collections":
      return <Collections type={id === "lists" ? 1 : 0} />;
    case "map":
      return <MapPage />;
    case "academy":
      return <Academy />;
    case "lesson":
      if (lessons.some((x) => x.id === id))
        return <LessonView id={id} context={context} />;
      break;
    case "quiz":
      return <Review />;
    case "standards":
      return <Standards />;
    case "labs":
      return <Labs />;
    case "lab":
      if (labs[n]) return <Lab i={n} />;
      break;
    case "explorer":
      return <Explorer initial={parts[n] ? n : 0} />;
    case "about":
      return <About />;
    case "library":
    case "research":
    case "saved":
      return <Library saved={page === "saved"} news={page === "research"} />;
    case "projects":
      return <Projects />;
    case "project":
      if (projects[n]) return <Project i={n} />;
      break;
    case "careers":
      return <Careers />;
    case "simulator":
      return <Simulator />;
    case "glossary":
      return <Glossary />;
    case "dashboard":
      return <Dashboard />;
    case "faq":
      return <FAQ />;
    case "community":
    case "contact":
      return <Community initial={page === "contact" ? "Contact" : id} />;
  }
  return (
    <div className="pagehead">
      <h1>Page unavailable</h1>
      <a href="#home" className="textlink">
        Return home
      </a>
    </div>
  );
}
export default function App() {
  const user = useProfile(),
    [slug, set] = useState("home"),
    page = slug.split("/")[0];
  useEffect(() => {
    function route() {
      const target = window.location.hash.slice(1) || "home";
      set(target);
      window.scrollTo(0, 0);
      document.title =
        "VEHICLESEC | " +
        (siteLinks.find((x) => x[0] === target)?.[1] ||
          "Automotive Security Academy");
    }
    route();
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <Context.Provider value={user}>
        <Header page={page} />
        {user.sync.match(/failed|another tab|Unable|full/) && (
          <div role="status" className="notice">
            {user.sync}{" "}
            <button className="textlink" onClick={user.retry}>
              Retry
            </button>
          </div>
        )}
        <main>
          {page === "home" ? (
            <Home />
          ) : (
            <div className="wrap inner" key={slug}>
              {user.loaded ? (
                <Screen slug={slug} />
              ) : (
                <p>Loading learning profile…</p>
              )}
            </div>
          )}
        </main>
        <Footer />
      </Context.Provider>
    </MotionConfig>
  );
}
