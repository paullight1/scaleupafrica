import { z } from "zod";
import type { CuratedOpportunity } from "@/lib/api/types";
import { OpportunitySchema, type Opportunity } from "@/lib/fundingSchema";

// Published award terms are funder/editorial text. Generated search results
// keep their separate length and item limits.
const text = z.string().trim();
const publishedSchema = OpportunitySchema.extend({
  title: text.min(1),
  funder: text.min(1),
  type: text.optional(),
  summary: text,
  amount: text,
  opens: text,
  deadline: text,
  eligibility: text,
  tags: z.array(text),
});

type PublishedFields = Pick<CuratedOpportunity,
  "title" | "funder" | "type" | "summary" | "amount" | "opens" | "deadline" | "eligibility" | "url" | "tags"
>;

export function readPublishedOpportunity(row: PublishedFields, details: Record<string, unknown>): Opportunity | null {
  const fields = {
    title: row.title, funder: row.funder, type: row.type ?? undefined,
    summary: row.summary ?? "", amount: row.amount ?? "", opens: row.opens ?? "",
    deadline: row.deadline ?? "", eligibility: row.eligibility ?? "", url: row.url,
    tags: Array.isArray(row.tags) ? row.tags : [],
  };
  const input: Record<string, unknown> = { ...details, ...fields };
  const listing = publishedSchema.safeParse(input);
  if (listing.success) return listing.data;

  // Drop only malformed enrichment fields. Keep the call and its other editorial details.
  for (const issue of listing.error.issues) {
    const key = issue.path[0];
    if (typeof key !== "string" || Object.prototype.hasOwnProperty.call(fields, key)) return null;
    delete input[key];
  }
  const recovered = publishedSchema.safeParse(input);
  return recovered.success ? recovered.data : null;
}
