import { decode } from "html-entities";
import { z } from "zod";
import { parseBoard, type Posting } from "./board.ts";

export const boards = [
  ["Ashby", "supabase", "Supabase"],
  ["Ashby", "linear", "Linear"],
  ["Ashby", "resend", "Resend"],
  ["Greenhouse", "elastic", "Elastic"],
  ["Greenhouse", "canonical", "Canonical"],
  ["Lever", "offchainlabs", "Offchain Labs"],
  ["Ashby", "buffer", "Buffer"],
  ["Ashby", "Railway", "Railway"],
  ["Ashby", "ElevenLabs", "ElevenLabs"],
  ["Ashby", "PostHog", "PostHog"],
  ["Ashby", "phantom", "Phantom"],
  ["Ashby", "sanity", "Sanity"],
  ["Ashby", "coder", "Coder"],
  ["Ashby", "clickhouse", "ClickHouse"],
  ["Ashby", "attio", "Attio"],
  ["Ashby", "revenuecat", "RevenueCat"],
  ["Ashby", "polar", "Polar"],
  ["Ashby", "dash0", "Dash0"],
  ["Ashby", "unstructured", "Unstructured"],
  ["Ashby", "alchemy", "Alchemy"],
  ["Greenhouse", "stripe", "Stripe"],
  ["Greenhouse", "consensys", "Consensys"],
  ["Greenhouse", "wikimedia", "Wikimedia Foundation"],
  ["Greenhouse", "brave", "Brave"],
  ["Greenhouse", "aptoslabs", "Aptos Labs"],
  ["Greenhouse", "openzeppelin", "OpenZeppelin"],
  ["Greenhouse", "mozilla", "Mozilla"],
  ["Lever", "certik", "CertiK"],
  ["Lever", "coinmarketcap", "CoinMarketCap"],
] as const;
type Board = (typeof boards)[number];

function plain(html: string) {
  return decode(
    decode(html)
      .replace(/<li\b[^>]*>/gi, "\n• ")
      .replace(/<\/?(?:p|br|div|h[1-6]|ul)\b[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n/g, "\n\n")
    .trim();
}
const customOrigins: Record<string, string> = {
  elastic: "https://jobs.elastic.co",
  stripe: "https://stripe.com",
  openzeppelin: "https://openzeppelin.com",
};
const greenhouse = z.object({
  jobs: z.array(
    z.object({
      title: z.string(),
      location: z.object({ name: z.string() }),
      content: z.string(),
      first_published: z.string().datetime({ offset: true }).nullish(),
      absolute_url: z.string().url(),
    }),
  ),
});
const lever = z.array(
  z.object({
    text: z.string(),
    categories: z.object({
      location: z.string(),
      commitment: z.string().optional(),
    }),
    workplaceType: z.string().optional(),
    hostedUrl: z.string().url(),
    descriptionPlain: z.string(),
    lists: z
      .array(z.object({ text: z.string(), content: z.string() }))
      .optional(),
    additionalPlain: z.string().nullish(),
  }),
);
export function normalize([source, slug]: Board, data: unknown): Posting[] {
  if (source === "Ashby") return parseBoard(data, slug);
  if (source === "Greenhouse")
    return greenhouse.parse(data).jobs.map((j) => {
      const url = new URL(j.absolute_url);
      if (
        url.origin !== "https://job-boards.greenhouse.io" &&
        url.origin !== customOrigins[slug]
      )
        throw Error("Invalid Greenhouse URL");
      return {
        jobUrl: j.absolute_url,
        title: j.title,
        location: j.location.name,
        descriptionPlain: plain(j.content),
        publishedAt: j.first_published,
        isListed: true,
      };
    });
  return lever.parse(data).map((j) => {
    if (!j.hostedUrl.startsWith("https://jobs.lever.co/" + slug + "/"))
      throw Error("Invalid Lever URL");
    return {
      jobUrl: j.hostedUrl,
      title: j.text,
      location: j.categories.location,
      workplaceType: j.workplaceType,
      employmentType: j.categories.commitment,
      descriptionPlain: [
        j.descriptionPlain,
        ...(j.lists ?? []).map((l) => l.text + "\n" + plain(l.content)),
        j.additionalPlain,
      ]
        .filter(Boolean)
        .join("\n\n"),
      isListed: true,
    };
  });
}
export async function loadBoard([source, slug]: Board): Promise<unknown> {
  const url = {
    Ashby:
      "https://api.ashbyhq.com/posting-api/job-board/" +
      slug +
      "?includeCompensation=true",
    Greenhouse:
      "https://boards-api.greenhouse.io/v1/boards/" +
      slug +
      "/jobs?content=true",
    Lever: "https://api.lever.co/v0/postings/" + slug + "?mode=json",
  }[source];
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error(source + " HTTP " + response.status);
  return response.json();
}
