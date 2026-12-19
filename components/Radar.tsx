"use client";
import { useState, useEffect } from "react";
import {
  Radar as Mark,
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
    : (j.publishedPay ?? "Nespecificat");
const age = (hours: number) =>
  hours < 24
    ? hours + " h"
    : Math.floor(hours / 24) + (hours < 48 ? " zi" : " zile");
const key = "jobradar.favorites.v1";
function readSaved(): string[] {
  const ids: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string"))
    throw Error();
  return ids;
}
export default function Radar({ jobs, stamp }: { jobs: Job[]; stamp: string }) {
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
            {["Descoperă", "Salvate"].map((name, i) => (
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
          <small className="demo">Favorite în browser</small>
        </div>
      </header>
      <main className="wrap">
        {error && (
          <p>Salvarea a eșuat. Verifică stocarea browserului și reîncearcă.</p>
        )}
        <section className="browse">
          <h1>{favorites ? "Roluri salvate" : "Descoperă roluri"}</h1>
          <div className="filters">
            <label>
              <Search />
              <input
                aria-label="Caută"
                placeholder="Caută rol, companie sau tehnologie"
                value={term}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <label>
              <select
                aria-label="Tehnologie"
                value={tech}
                onChange={(e) => stack(e.target.value)}
              >
                <option value="">Tehnologie</option>
                {[...new Set(jobs.flatMap((j) => j.tech))].sort().map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <ChevronDown />
            </label>
            <label>
              <select
                aria-label="Minim anual"
                value={pay}
                onChange={(e) => salary(e.target.value)}
              >
                <option value="">Minim anual €</option>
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
                aria-label="Sortare"
                value={sort}
                onChange={(e) => order(e.target.value)}
              >
                <option value="">Cele mai noi</option>
                <option value="max">Maxim anual €</option>
              </select>
              <ChevronDown />
            </label>
          </div>
          <div className="summary">
            {visible.length} {visible.length === 1 ? "rol" : "roluri"} · {stamp}
            {visible.some((j) => j.review) && " (inclusiv de verificat)"}
            <select
              aria-label="Sursa anunțurilor"
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                select("");
                open(false);
              }}
            >
              <option value="">Toate sursele</option>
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
              Salariu specificat
            </label>
            {(specified || source || term || tech || pay) && (
              <button onClick={reset}>Resetează</button>
            )}
          </div>
        </section>
        {!job ? (
          <div className="blank">
            {favorites && !saved.length
              ? "Nu ai salvat încă niciun rol."
              : "Niciun rezultat. Încearcă alte filtre."}
            <Button
              onClick={() => {
                tab(false);
                reset();
              }}
            >
              Vezi toate rolurile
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
                        {j.review ? "De verificat" : j.contract}
                      </span>
                    </span>
                  </button>
                  <Button
                    variant="ghost"
                    disabled={pending}
                    className="save"
                    aria-label={"Salvează " + j.company}
                    aria-pressed={saved.includes(j.id)}
                    onClick={() => toggle(j.id)}
                  >
                    <Bookmark />
                  </Button>
                </article>
              ))}
            </section>
            <section className="detail" aria-label="Detalii rol">
              <Button
                className="back"
                variant="ghost"
                onClick={() => open(false)}
              >
                <ArrowLeft />
                Înapoi la listă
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
                  {active ? "Salvat" : "Salvează"}
                </Button>
              </div>
              <h2>{job.title}</h2>
              <p className="location">
                <MapPin />
                {job.location} ·{" "}
                {job.observed
                  ? "Dată nespecificată"
                  : "Publicat acum " + age(job.hours)}
              </p>
              <div className="facts">
                <div>
                  <small>
                    {job.salary ? "Salariu brut anual" : "Salariu în anunț"}
                  </small>
                  <strong>{money(job)}</strong>
                </div>
                <div>
                  <small>Contract</small>
                  <strong>{job.contract}</strong>
                </div>
                <div>
                  <small>Program</small>
                  <strong>{job.schedule}</strong>
                </div>
              </div>
              {job.publishedPay && !job.salary && (
                <p className="text-sm mt-3">
                  Verifică în anunț perioada și țara pentru care se aplică suma.
                </p>
              )}
              <a
                className="block mt-4 text-emerald-800 underline"
                href={job.url}
                rel="noreferrer"
                target="_blank"
              >
                Anunț oficial · {job.source} ↗
              </a>
              {job.tech.length > 0 && <h3>Tehnologii</h3>}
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
                      ? "Eligibilitate de verificat"
                      : "Eligibil din România"}
                  </strong>
                  <p>
                    {job.review
                      ? "Locația publicată nu confirmă explicit eligibilitatea din România."
                      : "Locația indicată este România, cu regim remote."}
                  </p>
                </div>
              </div>
              <h3>Despre rol</h3>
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
