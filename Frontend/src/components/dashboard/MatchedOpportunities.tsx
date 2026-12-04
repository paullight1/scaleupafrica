import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { recommendFundingOpportunities, starterFundingOpportunities } from "@/lib/dashboard/matchOpportunities";
import { DASHBOARD_FUNDING, DASHBOARD_PROFILE_EDIT, editProfileHref } from "@/lib/dashboard/routes";
import type { FundingOpportunity, Profile } from "@/lib/dashboard/types";
import { OpportunityRow } from "./OpportunityRow";
import { useSavedMap } from "./useSavedMap";

interface MatchedOpportunitiesProps {
  profile: Profile | null;
  feed: FundingOpportunity[];
}

export function MatchedOpportunities({ profile, feed }: MatchedOpportunitiesProps) {
  const { savedMap, toggle, pending } = useSavedMap();
  const now = new Date();
  const matched = recommendFundingOpportunities(profile, feed, now).slice(0, 5);
  const discovery = profile ? [] : starterFundingOpportunities(feed, now);
  return (
    <section aria-labelledby="matched-heading" className="space-y-4">
      <header className="space-y-1">
        <h2 id="matched-heading" className="font-display text-2xl font-semibold leading-tight tracking-tight text-ink-strong">
          Recommended for you
        </h2>
        {matched.length > 0 && <p className="text-sm text-muted-foreground">Based on your business profile.</p>}
        {!profile && (
          <div className="flex flex-wrap items-center gap-x-3 text-sm">
            <p className="text-muted-foreground">{discovery.length ? "Starter picks" : "Get funding matches for your business."}</p>
            <Link to={DASHBOARD_PROFILE_EDIT} className="inline-flex min-h-11 items-center gap-1 font-semibold text-navy underline decoration-primary/60 underline-offset-4 dark:text-primary">
              Set up your profile <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        )}
      </header>

      {discovery.length > 0 && (
        <div className="grid gap-3 xl:grid-cols-2">
          {discovery.map(item => (
            <OpportunityRow key={item.id} opportunity={item} saved={savedMap.has(item.id)} onToggleSave={() => toggle(item.id, { source: "dashboard_discovery" })} savePending={pending} />
          ))}
        </div>
      )}
      {profile && matched.length === 0 && (
        <div className="space-y-2 rounded-xl bg-card p-4 text-sm">
          <p>No current listings match your saved profile details.</p>
          <Link className="font-semibold underline underline-offset-2" to={editProfileHref("matching")}>Review funding preferences</Link>
        </div>
      )}
      {matched.length > 0 && (
        <div className="grid gap-3 xl:grid-cols-2">
          {matched.map(({ opportunity, matchScore, confidenceScore, eligibilityStatus, reasons }) => (
            <OpportunityRow
              key={opportunity.id}
              opportunity={opportunity}
              saved={savedMap.has(opportunity.id)}
              onToggleSave={() => toggle(opportunity.id, {
                match_score: matchScore,
                confidence_score: confidenceScore,
                eligibility_status: eligibilityStatus,
              })}
              savePending={pending}
              matchScore={matchScore}
              confidenceScore={confidenceScore}
              matchReasons={reasons}
            />
          ))}
        </div>
      )}
      <Link to={DASHBOARD_FUNDING} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-secondary px-4 text-sm font-semibold text-ink-strong hover:bg-secondary/75 focus-visible:ring-2 focus-visible:ring-ring">
        Browse all opportunities <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}

export default MatchedOpportunities;
