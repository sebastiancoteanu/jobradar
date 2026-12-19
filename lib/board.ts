import { z } from "zod";
export const endpoint =
  "https://api.ashbyhq.com/posting-api/job-board/supabase?includeCompensation=true";
const posting = z
  .object({
    jobUrl: z
      .string()
      .regex(/^https:\/\/jobs\.ashbyhq\.com\/[A-Za-z0-9-]+\/[\w-]+$/),
    title: z.string().min(1),
    location: z.string(),
    isListed: z.boolean(),
    isRemote: z.boolean().nullish(),
    publishedAt: z.string().datetime({ offset: true }).nullish(),
    descriptionPlain: z.string(),
    workplaceType: z.string().nullish(),
  })
  .passthrough();
export type Posting = z.infer<typeof posting>;

export function parseBoard(data: unknown, slug = "supabase") {
  const result = z
    .object({
      jobs: z.array(posting).min(1),
      hasMore: z.literal(false).optional(),
    })
    .parse(data);
  if (
    result.jobs.some(
      (j) => !j.jobUrl.startsWith("https://jobs.ashbyhq.com/" + slug + "/"),
    )
  )
    throw Error("Unexpected Ashby board");
  const jobs = result.jobs.filter((j) => j.isListed);
  const urls = jobs.map((j) => j.jobUrl);
  if (!jobs.length || new Set(urls).size !== urls.length)
    throw Error("Snapshot invalid");

  return jobs;
}
export async function fetchBoard() {
  const response = await fetch(endpoint, {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error("Ashby HTTP " + response.status);
  return response.json();
}
