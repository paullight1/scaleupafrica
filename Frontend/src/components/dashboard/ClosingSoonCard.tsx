import { OpportunityIcon } from "@/components/funding/OpportunityIcon";
import { Link } from "react-router-dom";
import { CalendarClock, ArrowRight, ExternalLink } from "lucide-react";
import { sanitizeUrl } from "@/lib/url";
import { cn } from "@shared/lib/utils";
import { verifiedUpcomingDeadlines } from "@/lib/dashboard/deadline";
import { DASHBOARD_FUNDING } from "@/lib/dashboard/routes";
import type { FundingOpportunity } from "@/lib/dashboard/types";

/**
 * The one block on Home that earns its place above everything else: money that
 * stops being available soon. Counts and percentages can wait; a deadline can't.
 *
 * Only opportunities with a deadline we could actually parse appear here —
 * `deadline` is free text, so anything ambiguous is silently excluded rather
 * than guessed at. Renders nothing when there's nothing urgent, which is the
 * common case and should cost the user no attention at all.
 */
export function ClosingSoonCard({
  feed,
  withinDays = 21,
}: {
  feed: FundingOpportunity[];
  withinDays?: number;
}) {
  const urgent = verifiedUpcomingDeadlines(feed, withinDays).slice(0, 3);
  if (urgent.length === 0) return null;

  return (
    <section
      aria-labelledby="closing-soon-heading"
      className="rounded-xl border border-border bg-card shadow-soft"
    >
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5 sm:px-6">
        <CalendarClock className="h-4 w-4 text-primary-dark" aria-hidden="true" />
        <h2
          id="closing-soon-heading"
          className="font-display text-lg font-semibold text-ink-strong"
        >
          Closing soon
        </h2>
      </div>

      <ul className="divide-y divide-border px-4 sm:px-6">
        {urgent.map(({ item: o, days }) => {
          const source = sanitizeUrl(o.source_url);
          return (
            <li key={o.id} className="flex items-start justify-between gap-3 py-3.5">
              <OpportunityIcon title={o.title} type={o.type} tags={o.tags} />
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold leading-snug text-ink-strong">
                  {source ? <a href={source} target="_blank" rel="noopener noreferrer" className="hover:underline">{o.title} <ExternalLink className="inline h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" /></a> : o.title}
                </p>
                <p className="mt-1 break-words text-sm leading-relaxed text-muted-foreground">{o.funder}{o.deadline && <> · {o.deadline}</>}</p>
              </div>
              <span
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold",
                  days <= 7
                    ? "bg-destructive/10 text-destructive-strong"
                    : "bg-card text-muted-foreground",
                )}
              >
                {days === 0 ? "Today" : days === 1 ? "Tomorrow" : `${days} days`}
              </span>
            </li>
          );
        })}
      </ul>

      <Link
        to={DASHBOARD_FUNDING}
        className="flex min-h-11 items-center gap-1.5 rounded-b-xl border-t border-border bg-surface-subtle px-4 py-2 text-sm sm:px-6 font-semibold text-navy hover:text-navy-light dark:text-primary"
      >
        Open the funding radar
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </section>
  );
}

export default ClosingSoonCard;
