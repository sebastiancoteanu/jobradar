import { preferredTheme } from "../lib/theme";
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
        <p>We couldn’t load the jobs.</p>
        <a href="/">Try again</a>
      </main>
    );
  }
  const time = new Date().toLocaleString("en-GB", {
    timeZone: "Europe/Bucharest",
    dateStyle: "short",
    timeStyle: "short",
  });
  return (
    <Radar
      initialTheme={await preferredTheme()}
      jobs={result.jobs}
      stamp={
        time +
        (result.failed.length
          ? " · Unavailable sources — " + result.failed.join(", ")
          : "")
      }
    />
  );
}
