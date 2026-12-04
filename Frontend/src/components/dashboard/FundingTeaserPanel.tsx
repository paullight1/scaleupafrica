import { OpportunityIcon } from "@/components/funding/OpportunityIcon";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@shared/components/ui/button";
import { DASHBOARD_ACCOUNT_BILLING } from "@/lib/dashboard/routes";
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
  membershipHref = DASHBOARD_ACCOUNT_BILLING,
}: {
  teaser: FundingTeaser;
  heading?: string;
  membershipHref?: string;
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
        <div className="px-6 py-8 text-center">
          <p className="text-sm text-muted-foreground">
            There are no published opportunities to preview yet.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {items.map((o) => {
            return (
              <li key={o.id} className="flex items-start gap-4 rounded-2xl bg-card p-4 sm:items-center sm:gap-5 sm:p-5">
                <OpportunityIcon id={o.id} title={o.title} type={o.type} imageUrl={o.thumbnailUrl} large />
                <div className="min-w-0 flex-1">
                  <p className="mb-1 text-xs font-medium text-muted-foreground">{o.funder.replace(/^See (.+) listing$/, "$1")}</p>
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
        <Button asChild variant="link" className="min-h-11 px-0 text-navy dark:text-white">
          <Link to={membershipHref}>See membership<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </Button>
      </div>
    </section>
  );
}

export default FundingTeaserPanel;
