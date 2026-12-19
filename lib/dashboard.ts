import { publishedPay } from "./salary.ts";
import { boards, normalize, loadBoard } from "./sources.ts";
import { assess } from "../search.ts";
import type { Job } from "../components/job.ts";

export async function dashboard(load = loadBoard) {
  const results = await Promise.allSettled(
    boards.map(async (board) => normalize(board, await load(board))),
  );
  const failed: string[] = [];
  const seen = new Set<string>();
  const listings: Job[] = [];
  for (const [i, result] of results.entries()) {
    const [source, slug, company] = boards[i];
    if (result.status === "rejected") {
      failed.push(company);
      continue;
    }
    for (const j of result.value) {
      if (seen.has(j.jobUrl)) continue;
      if (
        slug !== "supabase" &&
        !/\b(romania|bucharest|europe|emea|worldwide|anywhere|global)\b|^remote$/i.test(
          j.location,
        )
      )
        continue;
      if (/hybrid|on.site|onsite/i.test(j.location)) continue;
      const info = assess(j);
      if (!info || !/engineer|developer/i.test(j.title)) continue;
      const date = j.publishedAt ? new Date(j.publishedAt) : new Date();
      const match = info.salary?.evidence.replaceAll(",", "").match(/\d+/g);
      seen.add(j.jobUrl);
      listings.push({
        source,
        id: j.jobUrl,
        url: j.jobUrl,
        title: j.title,
        company,
        location: j.location,
        tech: info.stack,
        description: j.descriptionPlain,
        hours: Math.max(0, Math.floor((Date.now() - date.getTime()) / 3600000)),
        observed: !j.publishedAt,
        publishedPay: publishedPay(j.descriptionPlain),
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
  }
  if (failed.length === boards.length) throw Error("No board available");
  return { jobs: listings, failed };
}
