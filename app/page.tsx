import Radar from "../components/Radar";
import { dashboard } from "../lib/dashboard";
export const dynamic = "force-dynamic";
export default async function Page() {
  let result;
  try {
    result = await dashboard();
  } catch {
    return (
      <main className="jr blank">
        <h1>JobRadar</h1>
        <p>Nu am putut încărca rolurile.</p>
        <a href="/">Încearcă din nou</a>
      </main>
    );
  }
  const time = new Date().toLocaleString("ro-RO", {
    timeZone: "Europe/Bucharest",
    dateStyle: "short",
    timeStyle: "short",
  });
  return (
    <Radar
      jobs={result.jobs}
      stamp={
        time +
        (result.failed.length
          ? " · Surse indisponibile — " + result.failed.join(", ")
          : "")
      }
    />
  );
}
