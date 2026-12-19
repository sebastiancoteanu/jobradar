"use client";
import { useState, useEffect } from "react";
import {
  Radar as Mark,
  Monitor,
  Sun,
  Moon,
  Bookmark,
  Search,
  Orbit,
  Layers,
  AudioLines,
  Mountain,
  Hexagon,
  Box,
  MapPin,
  ArrowLeft,
  ChevronDown,
  CheckCircle2,
  CircleHelp,
  Compass,
  ArrowDownWideNarrow,
} from "lucide-react";
import type { Job } from "./job";
import { Button } from "./ui/button";

const brands = {
  orbit: Orbit,
  fold: Layers,
  wave: AudioLines,
  peak: Mountain,
  hex: Hexagon,
  box: Box,
};
function Logo({ id }: { id: string }) {
  const Icon = brands[id as keyof typeof brands] ?? Box;
  return (
    <span className={"brand " + id}>
      <Icon size="62%" strokeWidth={2.3} />
    </span>
  );
}
const money = (j: Job) =>
  j.salary
    ? "€" + j.salary.join("k – €") + "k"
    : (j.publishedPay ?? "Not listed");
const age = (hours: number) =>
  hours < 24
    ? hours + "h"
    : Math.floor(hours / 24) + (hours < 48 ? " day" : " days");
const key = "jobradar.favorites.v1";
function readSaved(): string[] {
  const ids: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string"))
    throw Error();
  return ids;
}
export default function Radar({
  jobs,
  stamp,
  initialTheme,
}: {
  jobs: Job[];
  stamp: string;
  initialTheme: string;
}) {
  const [theme, setTheme] = useState(initialTheme);
  const ThemeIcon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    function refresh() {
      try {
        const ids = new Set(readSaved());
        setSaved(jobs.filter((j) => ids.has(j.id)).map((j) => j.id));
      } catch {
        setError(true);
      }
    }
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [jobs]);
  const [pending, busy] = useState(false);
  const [error, setError] = useState(false);
  const [favorites, tab] = useState(false);
  const [term, search] = useState("");
  const [source, setSource] = useState("");
  const [tech, stack] = useState("");
  const [specified, setSpecified] = useState(false);
  const [pay, salary] = useState("");
  const [sort, order] = useState("");
  const [selected, select] = useState("");
  const [mobile, open] = useState(false);
  async function toggle(id: string) {
    if (pending) return;
    busy(true);
    try {
      const add = !saved.includes(id);
      const ids = new Set(readSaved());
      if (add) ids.add(id);
      else ids.delete(id);
      localStorage.setItem(key, JSON.stringify([...ids]));
      setSaved(add ? [...saved, id] : saved.filter((x) => x !== id));
      setError(false);
      if (favorites) open(false);
    } catch {
      setError(true);
    } finally {
      busy(false);
    }
  }
  function reset() {
    search("");
    setSource("");
    stack("");
    salary("");
    setSpecified(false);
    order("");
    select("");
    open(false);
  }
  const visible = jobs
    .filter(
      (j) =>
        (!favorites || saved.includes(j.id)) &&
        (!source || j.source === source) &&
        [j.company, j.title, ...j.tech]
          .join(" ")
          .toLowerCase()
          .includes(term.trim().toLowerCase()) &&
        (!tech || j.tech.includes(tech)) &&
        (!specified || j.salary || j.publishedPay) &&
        (!pay || (j.salary?.[0] ?? 0) >= Number(pay)),
    )
    .sort((a, b) =>
      sort
        ? (b.salary?.[1] ?? 0) - (a.salary?.[1] ?? 0)
        : Number(a.observed) - Number(b.observed) || a.hours - b.hours,
    );
  const job = visible.find((j) => j.id === selected) ?? visible[0];
  const active = job && saved.includes(job.id);
  return (
    <div className={"jr " + (mobile && job ? "reading" : "")}>
      <header>
        <div className="wrap flex items-center">
          <div className="word">
            <Mark size={30} />
            JobRadar
          </div>
          <nav>
            {["Explore", "Saved"].map((name, i) => (
              <button
                key={name}
                aria-pressed={favorites === !!i}
                onClick={() => {
                  tab(!!i);
                  reset();
                }}
              >
                {i ? <Bookmark /> : <Compass />}
                {name}
                {i === 1 && <b>{saved.length}</b>}
              </button>
            ))}
          </nav>
          <label className="theme-picker">
            <ThemeIcon aria-hidden="true" />
            <select
              aria-label="Theme"
              value={theme}
              onChange={(event) => {
                const value = event.target.value;
                document.documentElement.dataset.theme = value;
                document.cookie =
                  "jobradar-theme=" +
                  value +
                  "; Path=/; Max-Age=31536000; SameSite=Lax";
                setTheme(value);
              }}
            >
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
            <ChevronDown aria-hidden="true" />
          </label>
        </div>
      </header>
      <main className="wrap">
        {error && (
          <p>
            Couldn’t save your changes. Check browser storage and try again.
          </p>
        )}
        <section className="browse">
          <h1>{favorites ? "Saved jobs" : "Explore jobs"}</h1>
          <div className="filters">
            <label>
              <Search />
              <input
                aria-label="Search"
                placeholder="Search jobs, companies or skills"
                value={term}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <label>
              <select
                aria-label="Technology"
                value={tech}
                onChange={(e) => stack(e.target.value)}
              >
                <option value="">Technology</option>
                {[...new Set(jobs.flatMap((j) => j.tech))].sort().map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <ChevronDown />
            </label>
            <label>
              <select
                aria-label="Annual min."
                value={pay}
                onChange={(e) => salary(e.target.value)}
              >
                <option value="">Annual min. €</option>
                {[...new Set(jobs.flatMap(j => j.salary ? [j.salary[0]] : []))].sort((a,b) => a-b).map((n) => (
                  <option value={n} key={n}>
                    €{n}k+
                  </option>
                ))}
              </select>
              <ChevronDown />
            </label>
            <label>
              <ArrowDownWideNarrow />
              <select
                aria-label="Sort by"
                value={sort}
                onChange={(e) => order(e.target.value)}
              >
                <option value="">Newest first</option>
                <option value="max">Highest annual pay (€)</option>
              </select>
              <ChevronDown />
            </label>
          </div>
          <div className="summary">
            {visible.length} {visible.length === 1 ? "job" : "jobs"} · Updated{" "}
            {stamp}
            {visible.some((j) => j.review) &&
              " (includes jobs with unconfirmed eligibility)"}
            <select
              aria-label="Job source"
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                select("");
                open(false);
              }}
            >
              <option value="">All sources</option>
              {[...new Set(jobs.map((j) => j.source))].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <label className="specified">
              <input
                type="checkbox"
                checked={specified}
                onChange={(e) => {
                  setSpecified(e.target.checked);
                  select("");
                  open(false);
                }}
              />
              Salary listed
            </label>
            {(specified || source || term || tech || pay) && (
              <button onClick={reset}>Reset filters</button>
            )}
          </div>
        </section>
        {!job ? (
          <div className="blank">
            {favorites && !saved.length
              ? "You haven’t saved any jobs in this browser yet."
              : "No matches. Try different filters."}
            <Button
              onClick={() => {
                tab(false);
                reset();
              }}
            >
              View all jobs
            </Button>
          </div>
        ) : (
          <div className="columns">
            <section className="list">
              {visible.map((j) => (
                <article key={j.id} className={job.id === j.id ? "chosen" : ""}>
                  <button
                    className="row"
                    aria-pressed={job.id === j.id}
                    onClick={() => {
                      select(j.id);
                      open(true);
                      if (window.matchMedia("(max-width: 850px)").matches)
                        window.scrollTo(0, 0);
                    }}
                  >
                    <Logo id="supabase" />
                    <span>
                      <strong>{j.title}</strong>
                      <span className="company">
                        {j.company} · {j.source}
                        {!j.observed && " · " + age(j.hours)}
                      </span>
                      <span className="range">
                        {money(j)} <i>·</i>{" "}
                        {j.review ? "Check eligibility" : j.contract}
                      </span>
                    </span>
                  </button>
                  <Button
                    variant="ghost"
                    disabled={pending}
                    className="save"
                    aria-label={"Save " + j.company}
                    aria-pressed={saved.includes(j.id)}
                    onClick={() => toggle(j.id)}
                  >
                    <Bookmark />
                  </Button>
                </article>
              ))}
            </section>
            <section className="detail" aria-label="Job details">
              <Button
                className="back"
                variant="ghost"
                onClick={() => open(false)}
              >
                <ArrowLeft />
                Back to jobs
              </Button>
              <div className="flex items-center gap-3">
                <Logo id="supabase" />
                <strong>{job.company}</strong>
                <Button
                  disabled={pending}
                  className="ml-auto"
                  aria-pressed={active}
                  onClick={() => toggle(job.id)}
                >
                  <Bookmark fill={active ? "currentColor" : "none"} />
                  {active ? "Saved" : "Save"}
                </Button>
              </div>
              <h2>{job.title}</h2>
              <p className="location">
                <MapPin />
                {job.location} ·{" "}
                {job.observed
                  ? "Posting date unavailable"
                  : "Posted " + age(job.hours) + " ago"}
              </p>
              <div className="facts">
                <div>
                  <small>
                    {job.salary ? "Gross annual salary" : "Listed salary"}
                  </small>
                  <strong>{money(job)}</strong>
                </div>
                <div>
                  <small>Contract</small>
                  <strong>{job.contract}</strong>
                </div>
                <div>
                  <small>Schedule</small>
                  <strong>{job.schedule}</strong>
                </div>
              </div>
              {job.publishedPay && !job.salary && (
                <p className="text-sm mt-3">
                  Check the original listing for the pay period and eligible
                  countries.
                </p>
              )}
              <a
                className="block mt-4 text-[var(--accent)] underline"
                href={job.url}
                rel="noreferrer"
                target="_blank"
              >
                View original listing · {job.source} ↗
              </a>
              {job.tech.length > 0 && <h3>Technologies</h3>}
              <div className="tags">
                {job.tech.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <div className={"notice " + (job.review ? "uncertain" : "")}>
                {job.review ? <CircleHelp /> : <CheckCircle2 />}
                <div>
                  <strong>
                    {job.review
                      ? "Check eligibility"
                      : "Open to applicants in Romania"}
                  </strong>
                  <p>
                    {job.review
                      ? "The listing doesn’t confirm whether you can work remotely from Romania."
                      : "The employer lists Romania as a remote location."}
                  </p>
                </div>
              </div>
              <h3>About the role</h3>
              <p className="whitespace-pre-line wrap-anywhere">
                {job.description}
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
