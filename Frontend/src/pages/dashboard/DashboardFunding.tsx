import { useEffect } from "react";
import { Bookmark, ChevronDown, ShieldCheck } from "lucide-react";
import { useAuth } from "@shared/hooks/useAuth";
import { useSubscription } from "@/lib/subscription";
import { ErrorState } from "@shared/components/common/ErrorState";
import { OpportunityCardSkeletonList } from "@/components/funding/OpportunityCardSkeleton";
import { FundingPaywall } from "@/components/funding/FundingPaywall";
import { FundingWorkspace } from "@/components/funding/FundingWorkspace";
import { SavedOpportunities } from "@/components/dashboard/SavedOpportunities";
import { FundingTeaserPanel } from "@/components/dashboard/FundingTeaserPanel";
import { useFundingTeaser } from "@/hooks/queries/dashboard";

/**
 * The one funding surface. Previously this lived at `/funding` as a separate
 * page with its own navy hero, while the dashboard home ALSO listed matched and
 * saved opportunities — two places to learn, with contradictory gating between
 * them. Everything funding now happens here.
 *
 * `useSubscription` is the single client-side home of the access rule
 * (`Frontend/src/lib/subscription.ts`); this page never re-derives it. Its
 * "error" state is load-bearing: a subscription read that FAILS must render an
 * error, never the paywall, so a paying member on a bad connection is never told
 * "members only".
 */
export function DashboardFunding() {
  useEffect(() => {
    document.title = "Funding — Cresciva";
  }, []);

  const { user } = useAuth();
  const { status, refetch } = useSubscription();
  const teaserQ = useFundingTeaser(status === "inactive");

  return (
    <div className="space-y-5 sm:space-y-7">
      <header className="relative isolate overflow-hidden rounded-2xl bg-navy px-5 py-6 text-white sm:px-8 sm:py-8">
        <svg aria-hidden="true" focusable="false" viewBox="0 0 180 160" className="pointer-events-none absolute -right-6 -top-3 -z-10 h-40 w-44 opacity-70 sm:right-2 sm:h-48 sm:w-56">
          <g fill="none" stroke="white" strokeOpacity=".16">
            <circle cx="125" cy="76" r="25" /><circle cx="125" cy="76" r="49" /><circle cx="125" cy="76" r="73" />
            <path d="M42 76h138M125 0v152" />
          </g>
          <path d="m125 76-50-52a72 72 0 0 1 43-20z" fill="#ff792f" opacity=".17" />
          <path d="m125 76-50-52" stroke="#ff9856" strokeWidth="1.5" />
          <g fill="#ff9856"><circle cx="91" cy="41" r="4" /><circle cx="147" cy="102" r="3" /><circle cx="64" cy="115" r="2" /></g>
        </svg>
        <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Funding radar</h1>
        <p className="mt-2 max-w-[75%] text-sm leading-relaxed text-white/80">Find funding for your business and track your applications.</p>
        {status === "active" && <a className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-white/10 px-3 text-sm font-medium text-white hover:bg-white/20" href="#saved-opportunities"><Bookmark className="h-4 w-4" aria-hidden="true" />Dashboard bookmarks</a>}
      </header>

      {status === "loading" && <OpportunityCardSkeletonList count={3} />}

      {status === "error" && (
        <ErrorState
          title="We couldn't confirm your membership"
          message="This is a connection problem on our side or yours — your subscription is unaffected. Please retry."
          onRetry={refetch}
        />
      )}

      {status === "inactive" && (
        <>
          {/* Real opportunities first, argument second. A prospect who can see
              three genuine, currently-open titles has evidence; a prospect shown
              only a value proposition has a claim. */}
          {teaserQ.isPending ? (
            <OpportunityCardSkeletonList count={3} />
          ) : teaserQ.isError || !teaserQ.data ? (
            null
          ) : (
            <FundingTeaserPanel teaser={teaserQ.data} membershipHref="#funding-membership" />
          )}
          <section id="funding-membership" className="scroll-mt-20"><FundingPaywall userEmail={user?.email ?? undefined} /></section>
        </>
      )}

      {status === "active" && (
        <>
          <FundingWorkspace />
          <SavedOpportunities />
        </>
      )}
      <details className="group px-1 text-sm text-muted-foreground">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium text-ink-strong"><ShieldCheck className="h-4 w-4 text-primary-dark" aria-hidden="true" />Applying safely<ChevronDown className="h-4 w-4 group-open:rotate-180" aria-hidden="true" /></summary>
        <p className="max-w-prose pb-2 leading-relaxed">Check the deadline and application instructions on the funder’s own site. Never pay a fee to receive a grant.</p>
      </details>
    </div>
  );
}

export default DashboardFunding;
