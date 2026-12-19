import { connect } from "../db.ts";
import { jobs } from "../schema.ts";
import { assess } from "../search.ts";
import type { Job } from "../components/job.ts";
import { isNull } from "drizzle-orm";

let queue = Promise.resolve();
export function withDatabase<T>(
  task: (db: Awaited<ReturnType<typeof connect>>) => Promise<T>,
) {
  async function run() {
    const db = await connect();
    try {
      return await task(db);
    } finally {
      await db.close();
    }
  }
  if (process.env.DATABASE_URL) return run();
  const result = queue.then(run);
  queue = result.then(
    () => {},
    () => {},
  );
  return result;
}
export async function dashboard(id: string) {
  return withDatabase(async (db) => {
    const rows = await db.orm.select().from(jobs).where(isNull(jobs.closed));
    const listings: Job[] = [];
    for (const row of rows) {
      const j = row.raw,
        info = assess(j);
      if (
        !info ||
        !/^https:\/\/jobs\.ashbyhq\.com\/supabase\/[\w-]+$/.test(row.url) ||
        !/engineer|developer/i.test(j.title)
      )
        continue;
      const date = row.published ?? row.firstSeen!;
      const match = info.salary?.evidence.replaceAll(",", "").match(/\d+/g);
      listings.push({
        id: row.url,
        url: row.url,
        title: j.title,
        company: "Supabase",
        location: j.location,
        tech: info.stack,
        description: j.descriptionPlain,
        hours: Math.max(0, Math.floor((Date.now() - date.getTime()) / 3600000)),
        observed: !row.published,
        salary: match
          ? [Number(match[0]) / 1000, Number(match[1]) / 1000]
          : null,
        contract: "Nespecificat",
        schedule:
          typeof j.employmentType === "string"
            ? j.employmentType
            : "Nespecificat",
        review: info.eligibility.startsWith("De verificat"),
      });
    }
    const saved = await db.query(
      "SELECT url FROM favorites WHERE owner_id=$1",
      [id],
    );
    const [run] = await db.query(
      "SELECT max(finished) FILTER(WHERE status='complete') AS last, (SELECT status FROM runs ORDER BY id DESC LIMIT 1) AS latest FROM runs",
    );
    return {
      jobs: listings,
      initial: saved
        .map((s) => String(s.url))
        .filter((url) => listings.some((j) => j.url === url)),
      stamp:
        (run.latest === "failed" ? "Import eșuat · " : "") +
        (run.last
          ? new Date(run.last).toLocaleString("ro-RO", {
              timeZone: "Europe/Bucharest",
              dateStyle: "short",
              timeStyle: "short",
            })
          : "Fără sincronizare"),
    };
  });
}
