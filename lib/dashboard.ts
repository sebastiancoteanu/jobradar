import { parseBoard, fetchBoard } from "./board.ts";
import { assess } from "../search.ts";
import type { Job } from "../components/job.ts";

export async function ashbyJobs(): Promise<Job[]> {
  const listings: Job[] = [];
  for (const j of parseBoard(await fetchBoard())) {
    const info = assess(j);
    if (!info || !/engineer|developer/i.test(j.title)) continue;
    const date = j.publishedAt ? new Date(j.publishedAt) : new Date();
    const match = info.salary?.evidence.replaceAll(",", "").match(/\d+/g);
    listings.push({
      id: j.jobUrl,
      url: j.jobUrl,
      title: j.title,
      company: "Supabase",
      location: j.location,
      tech: info.stack,
      description: j.descriptionPlain,
      hours: Math.max(0, Math.floor((Date.now() - date.getTime()) / 3600000)),
      observed: !j.publishedAt,
      salary: match ? [Number(match[0]) / 1000, Number(match[1]) / 1000] : null,
      contract: "Nespecificat",
      schedule:
        typeof j.employmentType === "string"
          ? j.employmentType
          : "Nespecificat",
      review: info.eligibility.startsWith("De verificat"),
    });
  }
  return listings;
}
