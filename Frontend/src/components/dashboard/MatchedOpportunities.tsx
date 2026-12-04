import { Link } from "react-router-dom";
import { ArrowRight, Banknote, CalendarClock } from "lucide-react";
import { recommendFundingOpportunities, starterFundingOpportunities } from "@/lib/dashboard/matchOpportunities";
import { DASHBOARD_FUNDING, DASHBOARD_PROFILE_EDIT, editProfileHref } from "@/lib/dashboard/routes";
import type { FundingOpportunity, Profile } from "@/lib/dashboard/types";
import { OpportunityIcon } from "@/components/funding/OpportunityIcon";

interface MatchedOpportunitiesProps {
  profile: Profile | null;
  feed: FundingOpportunity[];
}

function RecommendationCard({ opportunity }: { opportunity: FundingOpportunity }) {
  const { id, title, funder, amount, deadline, type, tags, details } = opportunity;
  return (
    <Link
      to={`/dashboard/funding/${encodeURIComponent(id)}`}
      aria-label={title}
      className="group grid min-w-0 content-start gap-2 rounded-xl bg-card p-3.5 shadow-soft transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex min-w-0 items-center gap-3">
        <OpportunityIcon id={id} imageUrl={details?.thumbnail_url} title={title} type={type} tags={tags} />
        <div className="min-w-0">
          <h3 className="break-words font-display text-base font-semibold leading-snug text-ink-strong group-hover:underline">{title}</h3>
          {funder && <p className="mt-0.5 truncate text-sm text-muted-foreground">{funder}</p>}
        </div>
      </div>
      {(amount || deadline) && (
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs leading-relaxed text-foreground/80">
          {amount && <div className="flex min-w-0 items-baseline gap-1.5">
            <dt><Banknote aria-hidden="true" className="inline size-3.5 align-text-bottom" /><span className="sr-only">Amount</span></dt>
            <dd className="min-w-0 break-words">{amount}</dd>
          </div>}
          {deadline && <div className="flex min-w-0 items-baseline gap-1.5">
            <dt><CalendarClock aria-hidden="true" className="inline size-3.5 align-text-bottom" /><span className="sr-only">Listed deadline</span></dt>
            <dd className="min-w-0 break-words">{deadline}</dd>
          </div>}
        </dl>
      )}
    </Link>
  );
}

export function MatchedOpportunities({ profile, feed }: MatchedOpportunitiesProps) {
  const now = new Date();
  const matched = recommendFundingOpportunities(profile, feed, now).slice(0, 5);
  const cards = profile ? matched.map(match => match.opportunity) : starterFundingOpportunities(feed, now);
  return (
    <section aria-labelledby="matched-heading" className="space-y-4">
      <header className="space-y-1">
        <h2 id="matched-heading" className="font-display text-2xl font-semibold leading-tight tracking-tight text-ink-strong">
          Recommended for you
        </h2>
        {matched.length > 0 && <p className="text-sm text-muted-foreground">Based on your business profile.</p>}
        {!profile && (
          <div className="flex flex-wrap items-center gap-x-3 text-sm">
            <p className="text-muted-foreground">{cards.length ? "Starter picks" : "Get funding matches for your business."}</p>
            <Link to={DASHBOARD_PROFILE_EDIT} className="inline-flex min-h-11 items-center gap-1 font-semibold text-navy underline decoration-primary/60 underline-offset-4 dark:text-primary">
              Set up your profile <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        )}
      </header>

      {profile && matched.length === 0 && (
        <div className="space-y-2 rounded-xl bg-card p-4 text-sm">
          <p>No current listings match your saved profile details.</p>
          <Link className="font-semibold underline underline-offset-2" to={editProfileHref("matching")}>Review funding preferences</Link>
        </div>
      )}
      {cards.length > 0 && (
        <div className="grid gap-2.5 xl:grid-cols-2">
          {cards.map(opportunity => <RecommendationCard key={opportunity.id} opportunity={opportunity} />)}
        </div>
      )}
      <Link to={DASHBOARD_FUNDING} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-secondary px-4 text-sm font-semibold text-ink-strong hover:bg-secondary/75 focus-visible:ring-2 focus-visible:ring-ring">
        Browse all opportunities <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}

export default MatchedOpportunities;
