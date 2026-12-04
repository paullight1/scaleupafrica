import { OpportunityIcon } from "@/components/funding/OpportunityIcon";
import { FundingPaywall } from "@/components/funding/FundingPaywall";
import type { FundingTeaser } from "@/lib/dashboard/types";

/**
 * What a signed-in non-member sees of the feed: a few REAL opportunities
 * (title, funder, deadline) with everything else locked.
 *
 * Before this, RLS returned them zero rows and the UI rendered "the curated
 * feed is being prepared" — telling a prospective customer the product was
 * unfinished. Real titles with a locked link is both honest and a far better
 * argument for paying than an example card ever was.
 *
 * Data comes from the `funding_teaser` RPC, which returns the advertising
 * columns only; there is no client-side hiding here to bypass.
 */
export function FundingTeaserPanel({
  teaser,
  heading = "Funding preview",
  userEmail,
}: {
  teaser: FundingTeaser;
  heading?: string;
  userEmail?: string;
}) {
  const { items, totalPublished } = teaser;
  const remaining = Math.max(totalPublished - items.length, 0);

  return (
    <section
      aria-labelledby="teaser-heading"
      className="space-y-4"
    >
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2 id="teaser-heading" className="font-display text-xl font-semibold tracking-tight text-ink-strong">
          {heading}
        </h2>
        {items.length > 0 && <span className="text-xs font-medium tabular-nums text-muted-foreground">{items.length} of {totalPublished.toLocaleString()}</span>}
      </div>

      {items.length === 0 ? (
        // Genuinely nothing published yet. This is the ONE case where "being
        // prepared" is the truth rather than an RLS artefact.
        <div className="rounded-2xl bg-card p-5">
          <p className="mb-1 font-semibold">No grants to preview yet</p>
          <p className="text-sm text-muted-foreground">
            New listings will appear here when they are published.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {items.map((o) => {
            return (
              <li key={o.id} className="flex items-start gap-4 rounded-2xl bg-card p-4 sm:items-center sm:gap-5 sm:p-5">
                <OpportunityIcon id={o.id} title={o.title} type={o.type} imageUrl={o.thumbnailUrl} large />
                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-display text-base font-semibold leading-snug text-ink-strong">{o.title}</h3>
                  {o.deadline && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Listed deadline: {o.deadline}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl bg-secondary/50 px-4 py-3">
        {remaining > 0 && (
          <p className="text-sm font-medium text-foreground">
            +{remaining} more {remaining === 1 ? "opportunity" : "opportunities"} with membership.
          </p>
        )}
        <FundingPaywall userEmail={userEmail} />
      </div>
    </section>
  );
}

export default FundingTeaserPanel;
