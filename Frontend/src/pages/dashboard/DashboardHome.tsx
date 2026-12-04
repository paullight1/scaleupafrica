import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bookmark, Eye, Store, type LucideIcon } from "lucide-react";
import { isSubscriptionActive } from "@/lib/subscription";
import { useAuth } from "@shared/hooks/useAuth";
import { Button } from "@shared/components/ui/button";
import { ErrorState } from "@shared/components/common/ErrorState";
import { CardSkeleton } from "@shared/components/common/LoadingState";
import { useFundingFeed, useFundingTeaser, useMyProfile, useMySubscription, useSavedOpportunities } from "@/hooks/queries/dashboard";
import { computeCompleteness } from "@/lib/dashboard/profileCompleteness";
import { onboardingState } from "@/lib/dashboard/onboarding";
import { nextBestActions } from "@/lib/dashboard/nextBestAction";
import { countNewThisWeek } from "@/lib/dashboard/feed";
import { OnboardingCard } from "@/components/dashboard/OnboardingCard";
import { ClosingSoonCard } from "@/components/dashboard/ClosingSoonCard";
import { MatchedOpportunities } from "@/components/dashboard/MatchedOpportunities";
import { FundingTeaserPanel } from "@/components/dashboard/FundingTeaserPanel";
import { FundingPaywall } from "@/components/funding/FundingPaywall";
import { WorkspaceIllustration } from "@/components/dashboard/WorkspaceIllustration";
import { DASHBOARD_FUNDING, DASHBOARD_PROFILE } from "@/lib/dashboard/routes";

function SummaryLink({ label, value, icon: Icon, to, tone }: { label: string; value: string; icon: LucideIcon; to: string; tone: string }) {
  return (
    <Link to={to} className={`group flex min-w-0 flex-col items-start rounded-xl border border-black/5 p-3 transition-shadow hover:shadow-soft sm:p-5 ${tone}`}>
      <Icon aria-hidden="true" className="mb-2 h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.8} />
      <span className="break-all font-display text-2xl font-semibold leading-tight tabular-nums tracking-tight sm:text-3xl">{value}</span>
      <span className="mt-1 text-xs font-medium leading-tight group-hover:underline sm:text-sm">{label}</span>
    </Link>
  );
}

export function DashboardHome() {
  useEffect(() => { document.title = "Home — Cresciva"; }, []);

  const { user } = useAuth();
  const profileQ = useMyProfile();
  const subQ = useMySubscription();
  const savedQ = useSavedOpportunities();
  const active = !subQ.isPending && !subQ.isError && isSubscriptionActive(subQ.data ?? null);
  const membershipKnown = !subQ.isError && !subQ.isPending;
  const feedQ = useFundingFeed(active);
  const teaserQ = useFundingTeaser(membershipKnown && !active);

  const profileKnown = !profileQ.isPending && !profileQ.isError;
  const profile = profileQ.data ?? null;
  const feed = feedQ.data ?? [];
  const savedCount = savedQ.isError ? null : savedQ.data?.length ?? null;
  const onboarding = onboardingState(profile);
  const completeness = computeCompleteness(profile);
  const name = profile?.founder_name?.trim() || profile?.business_name?.trim() || user?.email?.split("@")[0] || "there";
  const hero = profileKnown && onboarding.complete ? nextBestActions({
    profile, completeness, subscriptionActive: membershipKnown ? active : "unknown",
    savedCount, feedNewCount: active ? countNewThisWeek(feed) : 0,
  })[0] : null;

  return (
    <div className="space-y-6 sm:space-y-8">
      <section aria-labelledby="member-greeting" className="space-y-3">
        <div className="relative isolate grid grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-x-2 overflow-hidden rounded-2xl bg-navy p-5 sm:grid-cols-[minmax(0,1fr)_30%] sm:px-8 sm:py-7">
          <div className="min-w-0">
            {profile?.business_name && <p className="mb-2 break-words text-sm font-medium text-white/75">{profile.business_name}</p>}
            <h1 id="member-greeting" className="break-words font-display text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl xl:text-4xl">
              {profileKnown && onboarding.complete ? "Welcome back" : "Welcome"}, {name}.
            </h1>
          </div>
          <WorkspaceIllustration className="pointer-events-none row-span-1 w-full self-center sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:max-w-64 sm:justify-self-end" />
          {hero ? (
            <div className="col-span-2 mt-3 min-w-0 sm:col-span-1">
              <p className="max-w-prose text-sm leading-relaxed text-white/80">{hero.why}</p>
              <Button asChild className="mt-4 h-auto min-h-11 max-w-full whitespace-normal text-left">
                <Link to={hero.href}>{hero.title}<ArrowRight aria-hidden="true" /></Link>
              </Button>
            </div>
          ) : profileKnown && !onboarding.complete ? (
            <p className="col-span-2 mt-2 text-sm leading-relaxed text-white/80 sm:col-span-1">
              {onboarding.doneCount} of {onboarding.total} profile setup steps complete.
            </p>
          ) : null}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-4" aria-label="Your business summary">
          <SummaryLink tone="bg-[#e8effb] text-[#233e69]" label="Profile views" value={profileKnown ? (profile?.view_count ?? 0).toLocaleString() : "—"} icon={Eye} to={DASHBOARD_PROFILE} />
          <SummaryLink tone="bg-[#e5f2e8] text-[#244e38]" label="Profile complete" value={profileKnown ? `${completeness.percent}%` : "—"} icon={Store} to={DASHBOARD_PROFILE} />
          <SummaryLink tone="bg-[#fff0e3] text-[#753e23]" label="Bookmarks" value={savedCount?.toLocaleString() ?? "—"} icon={Bookmark} to={active ? `${DASHBOARD_FUNDING}#saved-opportunities` : DASHBOARD_FUNDING} />
        </div>
      </section>

      {profileQ.isPending ? <CardSkeleton lines={3} /> : profileQ.isError ? (
        <ErrorState compact title="Couldn't load your business profile" onRetry={() => profileQ.refetch()} />
      ) : !onboarding.complete && <OnboardingCard state={onboarding} />}

      {subQ.isPending ? <CardSkeleton lines={4} /> : subQ.isError ? (
        <ErrorState compact title="We couldn't confirm your membership" message="Try again to load your membership details." onRetry={() => subQ.refetch()} />
      ) : !active ? (
        teaserQ.isPending ? <CardSkeleton lines={4} /> : teaserQ.isError || !teaserQ.data ? (
          <FundingPaywall userEmail={user?.email ?? undefined} />
        ) : <FundingTeaserPanel teaser={teaserQ.data} />
      ) : feedQ.isPending ? <CardSkeleton lines={4} /> : feedQ.isError ? (
        <ErrorState compact title="Couldn't load opportunities" onRetry={() => feedQ.refetch()} />
      ) : (
        <>
          <ClosingSoonCard feed={feed} />
          {profileKnown && <MatchedOpportunities profile={profile} feed={feed} />}
        </>
      )}
    </div>
  );
}

export default DashboardHome;
