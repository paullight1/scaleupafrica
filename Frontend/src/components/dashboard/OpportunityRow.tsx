import { Link } from "react-router-dom";
import { OpportunityIcon } from "@/components/funding/OpportunityIcon";
import { Bookmark, BookmarkCheck, Banknote, CalendarClock, ExternalLink } from "lucide-react";
import { cn } from "@shared/lib/utils";
import { trackEvent } from "@shared/lib/analytics";
import { sanitizeUrl } from "@/lib/url";
import { isNewThisWeek } from "@/lib/dashboard/feed";
import type { FundingOpportunity } from "@/lib/dashboard/types";

interface OpportunityRowProps {
  opportunity: FundingOpportunity;
  saved: boolean;
  onToggleSave: () => void;
  savePending?: boolean;
  matchScore?: number;
  confidenceScore?: number;
  matchReasons?: string[];
}

export function OpportunityRow({
  opportunity: o,
  saved,
  onToggleSave,
  savePending = false,
  matchScore,
  confidenceScore,
  matchReasons = [],
}: OpportunityRowProps) {
  const officialUrl = sanitizeUrl(o.source_url);
  const sourceUrl = officialUrl ?? sanitizeUrl(o.url);
  const deadline = o.deadline?.trim();
  const isNew = isNewThisWeek(o);
  const BookmarkIcon = saved ? BookmarkCheck : Bookmark;

  const trackSourceClick = () => {
    void trackEvent("opportunity_source_click", {
      entityType: "funding_opportunity",
      entityId: o.id,
      metadata: {
        surface: "dashboard_recommendations",
        match_score: matchScore ?? null,
        confidence_score: confidenceScore ?? null,
      },
    });
  };

  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-2xl bg-card p-4 shadow-soft sm:p-5">
      <div className="flex items-center gap-3">
        <OpportunityIcon id={o.id} imageUrl={o.details?.thumbnail_url} title={o.title} type={o.type} tags={o.tags} />
        <div className="min-w-0 flex-1">
          {o.funder && <p className="line-clamp-2 break-words text-sm font-medium leading-snug text-ink-strong">{o.funder}</p>}
          <div className="flex flex-wrap items-center gap-x-2 text-xs leading-relaxed text-muted-foreground">
            {o.type && <span className="capitalize">{o.type}</span>}
            {isNew && <span className="font-medium text-ink-strong">New this week</span>}
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleSave}
          disabled={savePending}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${o.title} from saved` : `Save ${o.title}`}
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:opacity-50",
            saved
              ? "bg-primary/10 text-ink-strong"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground",
          )}
        >
          <BookmarkIcon className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <h3 className="break-words font-display text-lg font-semibold leading-snug tracking-tight text-ink-strong">
        <Link to={`/dashboard/funding/${encodeURIComponent(o.id)}`} className="rounded-sm hover:underline focus-visible:ring-2 focus-visible:ring-ring">{o.title}</Link>
      </h3>
      {(o.amount || deadline) && (
        <dl className="space-y-2 rounded-xl bg-surface-subtle px-3 py-2.5 text-sm leading-snug">
          {o.amount && (
            <div className="flex items-start gap-2">
              <dt><Banknote aria-hidden="true" className="mt-0.5 size-4 text-muted-foreground" /><span className="sr-only">Funding amount</span></dt>
              <dd className="break-words font-medium text-ink-strong">{o.amount}</dd>
            </div>
          )}
          {deadline && (
            <div className="flex items-start gap-2">
              <dt><CalendarClock aria-hidden="true" className="mt-0.5 size-4 text-muted-foreground" /><span className="sr-only">Deadline</span></dt>
              <dd className="break-words text-foreground">Listed deadline · {deadline}</dd>
            </div>
          )}
        </dl>
      )}
      {(typeof matchScore === "number" || matchReasons.length > 0) && (
        <div className="space-y-1 text-sm">
          {typeof matchScore === "number" && <p className="font-semibold text-ink-strong">{matchScore}% profile match</p>}
          {matchReasons.length > 0 && <ul className="space-y-1 text-muted-foreground" aria-label="Why this matches">
            {matchReasons.slice(0, 2).map(reason => <li key={reason}>{reason}</li>)}
          </ul>}
        </div>
      )}
      {typeof confidenceScore === "number" && confidenceScore < 60 && <p className="text-xs text-muted-foreground">Source needs recheck</p>}
      {sourceUrl && (
        <a href={sourceUrl} target="_blank" rel="noopener noreferrer nofollow" onClick={trackSourceClick}
          className="-mb-1 mt-auto inline-flex min-h-11 items-center gap-1.5 self-start rounded-md text-sm font-semibold text-navy hover:underline focus-visible:ring-2 focus-visible:ring-ring dark:text-primary">
          {officialUrl ? "Funder source" : "Source listing"} <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      )}
    </article>
  );
}

export default OpportunityRow;
