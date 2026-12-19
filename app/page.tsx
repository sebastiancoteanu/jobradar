import Radar from "../components/Radar";
import { ashbyJobs } from "../lib/dashboard";
export const dynamic = "force-dynamic";
export default async function Page() {
  let jobs;
  try {
    jobs = await ashbyJobs();
  } catch {
    return (
      <main className="jr blank">
        <h1>JobRadar</h1>
        <p>Nu am putut încărca rolurile de pe Ashby.</p>
        <a href="/">Încearcă din nou</a>
      </main>
    );
  }
  const time = new Date().toLocaleString("ro-RO", {
    timeZone: "Europe/Bucharest",
    dateStyle: "short",
    timeStyle: "short",
  });
  return <Radar jobs={jobs} stamp={"Ashby · " + time} />;
}
