import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { ErrorBoundary } from "@shared/components/common/ErrorBoundary";
import { EmptyState } from "@shared/components/common/EmptyState";
import { ErrorState } from "@shared/components/common/ErrorState";
import { trackEvent } from "@shared/lib/analytics";
import { OpportunityCard } from "@/components/funding/OpportunityCard";
import { OpportunityCardSkeletonList } from "@/components/funding/OpportunityCardSkeleton";
import { MoreOpportunities } from "./MoreOpportunities";
import { FundingIssueReport } from "@/components/funding/FundingIssueReport";
import { FundingSearch, SearchOpportunityPage } from "@/components/funding/FundingSearch";
import { BusinessEnrichmentPanel } from "@/components/funding/BusinessEnrichmentPanel";
import { FundingRadarTabs } from "@/components/funding/FundingRadarTabs";
import type { FundingRadarTabItem, FundingRadarView } from "@/components/funding/fundingRadarTabs.utils";
import { FundingProfilePrompt } from "@/components/funding/FundingProfilePrompt";
import { useFundingFeed, useFundingProfile, type FeedItem } from "@/hooks/queries/funding";
import { useConfirmedBusinessIdentity } from "@/hooks/queries/businessEnrichment";
import {
  useMemberOpportunityStates,
  useSetMemberOpportunityState,
  type MemberOpportunityState,
  type MemberOpportunityStateName,
} from "@/hooks/queries/memberOpportunityState";
import {
  recommendOpportunity,
  type RecommendationProfile,
  type RecommendationResult,
} from "@/lib/funding/recommendationEngine";
import {
  classifyFundingSurface,
  type FundingSurface,
  type PrimaryFundingGateInput,
} from "@/lib/funding/primaryFundingGate";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Building2, ChevronDown, Search, SlidersHorizontal } from "lucide-react";

function matches(item: FeedItem, q: string): boolean {
  const text = [item.title, item.funder, item.summary, item.eligibility, item.type, ...item.countryFocus, ...(item.tags ?? [])].join(" ").toLowerCase();
  return q.toLowerCase().trim().split(/\s+/).every((term) => text.includes(term));
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String).map((v) => v.trim()).filter(Boolean) : [];
}

function validYear(value: unknown): number | null {
  const year = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isInteger(year) && year >= 1800 && year <= new Date().getUTCFullYear() ? year : null;
}

type FeedRecommendation = RecommendationResult<FeedItem>;
type EvaluatedItem = {
  item: FeedItem;
  recommendation: FeedRecommendation;
  gate: PrimaryFundingGateInput;
  surfaces: FundingSurface[];
};

function toRecommendationInput(item: FeedItem) {
  return {
    id: item.id,
    title: item.title ?? "",
    funder: item.funder ?? "",
    type: item.type ?? null,
    summary: item.summary ?? "",
    eligibility: item.eligibility ?? "",
    url: item.url ?? null,
    deadline: item.deadline ?? "",
    tags: item.tags ?? [],
    countryFocus: item.countryFocus,
    featured: item.featured,
    lastVerifiedAt: item.lastVerifiedAt,
    sourceUrl: item.sourceUrl,
    verificationStatus: item.verificationStatus,
    applicationStatus: item.applicationStatus,
    statusCheckedAt: item.statusCheckedAt,
    statusEvidenceUrl: item.statusEvidenceUrl,
    opensAt: item.opensAt,
    deadlineAt: item.deadlineAt,
    deadlineTimezone: item.deadlineTimezone,
    deadlineStatus: item.deadlineStatus,
    currentCycleLabel: item.currentCycleLabel,
    applicationUrl: item.applicationUrl,
    details: item.details,
  };
}

function sortSurface(a: EvaluatedItem, b: EvaluatedItem): number {
  if (b.recommendation.matchScore !== a.recommendation.matchScore) return b.recommendation.matchScore - a.recommendation.matchScore;
  if (b.recommendation.confidenceScore !== a.recommendation.confidenceScore) return b.recommendation.confidenceScore - a.recommendation.confidenceScore;
  return Number(Boolean(b.item.featured)) - Number(Boolean(a.item.featured));
}

function FundingBackLink() {
  const navigate = useNavigate();
  const location = useLocation();
  return <Link className="inline-flex min-h-11 items-center gap-2 text-sm font-medium" to="/dashboard/funding" onClick={(event) => {
    if (location.state?.fromFundingList && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      navigate(-1);
    }
  }}><ArrowLeft size={16} aria-hidden="true" /> Funding radar</Link>;
}

export function FundingWorkspace({ opportunityId }: { opportunityId?: string }) {
  const feed = useFundingFeed();
  const profileQuery = useFundingProfile();
  const identityQuery = useConfirmedBusinessIdentity();
  const memberStateQuery = useMemberOpportunityStates();
  const setMemberState = useSetMemberOpportunityState();
  const impressionKeys = useRef(new Set<string>());
  const [filter, setFilter] = useState("");
  const returnPosition = useRef<{ y: number; link: HTMLAnchorElement } | null>(null);
  const [visitedList, setVisitedList] = useState(!opportunityId);
  useEffect(() => {
    if (opportunityId) return;
    setVisitedList(true);
    const saved = returnPosition.current;
    if (!saved) return;
    const frame = requestAnimationFrame(() => {
      saved.link.focus({ preventScroll: true });
      window.scrollTo(0, saved.y);
      returnPosition.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [opportunityId]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [kind, setKind] = useState("");
  const endOfList = useRef<HTMLDivElement>(null);
  const [limit, setLimit] = useState(12);
  const [surface, setSurface] = useState<FundingRadarView>("all");

  const items = useMemo(() => feed.data ?? [], [feed.data]);
  const profile = profileQuery.data ?? null;
  const identity = identityQuery.data ?? null;

  const effectiveProfile = useMemo<RecommendationProfile | null>(() => {
    if (!profile && !identity) return null;
    const enriched = identity?.enrichedProfile ?? {};
    const enrichedCountries = stringArray(enriched.operating_countries);
    const enrichedSectors = stringArray(enriched.sectors);
    const enrichedKeywords = stringArray(enriched.keywords);
    const enrichedOrganisationType = typeof enriched.organisation_type === "string" && enriched.organisation_type.trim() ? enriched.organisation_type.trim() : null;
    const enrichedFoundingYear = validYear(enriched.founding_year);
    return {
      country: profile?.country || identity?.country || enrichedCountries[0] || null,
      operatingCountries: profile?.operating_countries?.length ? profile.operating_countries : enrichedCountries,
      organisationType: profile?.organisation_type || enrichedOrganisationType,
      foundingYear: profile?.founding_year ?? enrichedFoundingYear,
      sector: profile?.sector || enrichedSectors[0] || null,
      keywords: profile?.keywords?.length ? profile.keywords : enrichedKeywords,
      shortDescription: profile?.short_description || identity?.summary || null,
      longDescription: profile?.long_description ?? null,
      businessStage: profile?.business_stage ?? null,
      preferredFundingTypes: profile?.preferred_funding_types ?? [],
      fundingTargetUsd: profile?.funding_target_usd ?? null,
      applicationReadiness: profile?.application_readiness ?? null,
    };
  }, [identity, profile]);

  const evaluated = useMemo<EvaluatedItem[]>(() => {
    return items.map((item) => {
      const raw = recommendOpportunity(effectiveProfile ?? {}, toRecommendationInput(item));
      const recommendation: FeedRecommendation = effectiveProfile
        ? { ...raw, opportunity: item }
        : { ...raw, opportunity: item, eligibilityStatus: "insufficient_information", primaryApplyEligible: false };
      const gate: PrimaryFundingGateInput = {
        verificationStatus: item.verificationStatus,
        applicationStatus: recommendation.applicationStatus,
        eligibilityStatus: recommendation.eligibilityStatus,
        statusFresh: recommendation.applicationStatusFresh,
        discoverySource: item.discovery_source === "ai_assisted" ? "ai_assisted" : "verified_feed",
      };
      return { item, recommendation, gate, surfaces: classifyFundingSurface(gate) };
    });
  }, [effectiveProfile, items]);

  const memberStateByOpportunity = useMemo(() => {
    const map = new Map<string, MemberOpportunityState>();
    for (const row of memberStateQuery.data ?? []) map.set(row.opportunityId, row);
    return map;
  }, [memberStateQuery.data]);
  const trackedIds = useMemo(() => new Set(
    (memberStateQuery.data ?? []).filter((row) => row.state !== "dismissed").map((row) => row.opportunityId),
  ), [memberStateQuery.data]);
  const tabItems = useMemo<FundingRadarTabItem[]>(() => evaluated.map(({ item, gate }) => ({
    id: item.id, gate, tracked: trackedIds.has(item.id),
  })), [evaluated, trackedIds]);
  const surfaceItems = useMemo(() => {
    if (surface === "all") return evaluated.filter(({ gate }) => gate.discoverySource !== "ai_assisted");
    if (surface === "tracker") {
      return evaluated.filter(({ item }) => trackedIds.has(item.id)).sort((a, b) =>
        (memberStateByOpportunity.get(b.item.id)?.updatedAt ?? "").localeCompare(memberStateByOpportunity.get(a.item.id)?.updatedAt ?? ""),
      );
    }
    return evaluated.filter((entry) => entry.surfaces.includes(surface)).sort(sortSurface);
  }, [evaluated, surface, trackedIds, memberStateByOpportunity]);
  const exploreCount = evaluated.filter((entry) => entry.surfaces.includes("explore")).length;
  const filtered = useMemo(() => surfaceItems.filter(({ item }) => matches(item, filter) && (!kind || item.type === kind)), [surfaceItems, filter, kind]);
  const kinds = useMemo(() => [...new Set(items.map((item) => item.type).filter(Boolean))].sort(), [items]);
  const visible = useMemo(() => filtered.slice(0, limit), [filtered, limit]);

  useEffect(() => {
    const sentinel = endOfList.current;
    if (!sentinel || opportunityId || limit >= filtered.length) return;
    const loadNext = () => setLimit(current => Math.min(current + 12, filtered.length));
    if (typeof IntersectionObserver === "undefined") {
      const checkPosition = () => {
        if (sentinel.getBoundingClientRect().top <= window.innerHeight + 300) loadNext();
      };
      checkPosition();
      window.addEventListener("scroll", checkPosition, { passive: true });
      window.addEventListener("resize", checkPosition);
      return () => {
        window.removeEventListener("scroll", checkPosition);
        window.removeEventListener("resize", checkPosition);
      };
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        loadNext();
      }
    }, { rootMargin: "0px 0px 300px 0px" });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [limit, filtered, opportunityId]);

  useEffect(() => {
    if (opportunityId) return;
    for (const { item, recommendation } of visible) {
      const key = `${surface}:${item.id}`;
      if (impressionKeys.current.has(key)) continue;
      impressionKeys.current.add(key);
      void trackEvent("recommendation_impression", {
        entityType: "funding_opportunity",
        entityId: item.id,
        metadata: {
          surface,
          match_score: recommendation.matchScore,
          confidence_score: recommendation.confidenceScore,
          verification_status: item.verificationStatus,
          application_status: recommendation.applicationStatus,
          eligibility_status: recommendation.eligibilityStatus,
          primary_apply_eligible: recommendation.primaryApplyEligible,
        },
      });
    }
  }, [visible, surface, opportunityId]);

  const setWorkflowState = (opportunityId: string, state: MemberOpportunityStateName) => setMemberState.mutate({ opportunityId, state });

  if (feed.isPending) return <OpportunityCardSkeletonList count={4} />;
  if (feed.isError) return <ErrorState title="We couldn't load the funding feed" message="This is a connection problem. Your membership is unaffected — please retry." onRetry={() => feed.refetch()} />;
  const changeView = (next: FundingRadarView) => { setSurface(next); setLimit(12); };
  const clearFilters = () => { setFilter(""); setKind(""); setLimit(12); };

  const selected = opportunityId ? evaluated.find(entry => entry.item.id === opportunityId) : undefined;
  function moreOpportunities() {
    const start = selected ? items.indexOf(selected.item) + 1 : 0;
    const others = [...items.slice(start), ...items.slice(0, start)].filter(item =>
      item.id !== opportunityId && item.discovery_source !== "ai_assisted" &&
      memberStateByOpportunity.get(item.id)?.state !== "dismissed",
    );
    return <MoreOpportunities items={others.slice(0, 8)} />;
  }
  function renderOpportunity({ item, recommendation }: EvaluatedItem, fullPage: boolean) {
    const memberState = memberStateByOpportunity.get(item.id);
    return (
      <OpportunityCard
        key={item.id}
        opportunity={item}
        opportunityId={item.id}
        imageUrl={item.details.thumbnail_url}
        fullPage={fullPage}
        detailHref={fullPage ? undefined : `/dashboard/funding/${encodeURIComponent(item.id)}`}
        lastVerifiedAt={item.lastVerifiedAt}
        verificationStatus={item.verificationStatus}
        applicationStatus={recommendation.applicationStatus}
        statusCheckedAt={item.statusCheckedAt}
        applicationUrl={item.applicationUrl}
        deadlineAt={item.deadlineAt}
        deadlineStatus={item.deadlineStatus}
        primaryApplyEligible={recommendation.primaryApplyEligible}
        matchScore={effectiveProfile ? recommendation.matchScore : undefined}
        confidenceScore={recommendation.confidenceScore}
        matchReasons={effectiveProfile ? recommendation.reasons : []}
        eligibilityStatus={recommendation.eligibilityStatus}
        eligibilityBlockers={recommendation.blockers}
        missingInformation={recommendation.missingInformation}
        memberState={memberState?.state ?? null}
        onMemberStateChange={(state) => setWorkflowState(item.id, state)}
        memberStatePending={setMemberState.isPending || memberStateQuery.isError || memberStateQuery.isPending}
      />
    );
  }

  return (
    <>
      {opportunityId && (
        <div className="mx-auto max-w-3xl space-y-3">
          <FundingBackLink />
          <ErrorBoundary key={opportunityId}>
          {opportunityId.startsWith("search-") ? <SearchOpportunityPage resultId={opportunityId}>{moreOpportunities()}</SearchOpportunityPage> : selected ? (
            <>
              {renderOpportunity(selected, true)}
              {memberStateQuery.isError && <ErrorState compact title="Couldn’t load your tracker" onRetry={() => memberStateQuery.refetch()} />}
              {setMemberState.isError && <p role="alert">Your application update could not be saved. Please try again.</p>}
              <FundingIssueReport opportunityId={selected.item.id} />
              {moreOpportunities()}
            </>
          ) : <EmptyState title="Opportunity unavailable" description="This listing may have been removed. Browse Funding Radar for current listings." />}
          </ErrorBoundary>
        </div>
      )}
      {(visitedList || !opportunityId) && <div hidden={Boolean(opportunityId)} className="space-y-4" onClickCapture={(event) => {
        const link = event.target instanceof Element ? event.target.closest("a") : null;
        if (link?.pathname.startsWith("/dashboard/funding/")) returnPosition.current = { y: window.scrollY, link };
      }}>
      {!identity && (
        <details className="group rounded-xl bg-secondary/60 px-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium"><Building2 size={17} aria-hidden="true" /> Add organisation details for better matches <ChevronDown size={16} className="ml-auto shrink-0 group-open:rotate-180" /></summary>
          <BusinessEnrichmentPanel initialBusinessName={profile?.business_name} />
          <FundingProfilePrompt profile={effectiveProfile ?? {}} />
        </details>
      )}
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden="true" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Search opportunities" value={filter} onChange={(event) => { setFilter(event.target.value); setLimit(12); }} placeholder="Search opportunities" className="h-11 rounded-xl border-0 bg-secondary/70 pl-10" />
        </div>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          title="Filters"
          aria-label="Filters"
          aria-description={kind || surface !== "all" ? "Filters applied" : undefined}
          aria-expanded={filtersOpen}
          aria-controls="radar-filters"
          className="relative shrink-0 rounded-full aria-expanded:bg-navy aria-expanded:text-white [&_svg]:size-5"
          onClick={() => setFiltersOpen(previous => !previous)}
        >
          <SlidersHorizontal aria-hidden="true" />
          {(kind || surface !== "all") && <span aria-hidden="true" className="absolute right-1 top-1 size-2 rounded-full bg-primary" />}
        </Button>
      </div>
      <div id="radar-filters" hidden={!filtersOpen} className="space-y-3 rounded-xl bg-card p-4">
        <FundingRadarTabs items={tabItems} active={surface} onChange={changeView} />
        <label className="block text-sm font-medium">Funding type
          <select className="mt-1 block min-h-11 w-full rounded-lg bg-secondary px-3" value={kind} onChange={(event) => { setKind(event.target.value); setLimit(12); }}>
            <option value="">All types</option>{kinds.map((type) => <option key={type}>{type}</option>)}
          </select>
        </label>
        <details><summary className="cursor-pointer py-2 text-sm font-medium">Advanced opportunity search</summary><FundingSearch publishedIdFor={candidate => items.find(item => item.title === candidate.title && item.funder === candidate.funder && item.url === candidate.url)?.id} /></details>
      </div>
      <section id="funding-view" aria-label="Funding opportunities" className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-ink-strong">{surface === "all" ? "All opportunities" : surface === "open_for_you" ? "Open for you" : surface === "closing_soon" ? "Closing soon" : surface === "tracker" ? "My tracker" : surface === "watchlist" ? "Watchlist" : "Explore"}</h2>
        {memberStateQuery.isError && <ErrorState compact title="Couldn’t load your tracker" onRetry={() => memberStateQuery.refetch()} />}
        <div aria-live="polite" className="sr-only">{visible.length} of {filtered.length} {filtered.length === 1 ? "opportunity" : "opportunities"} shown.</div>

        {setMemberState.isError && <p role="alert" className="rounded-lg border border-destructive/40 bg-card p-3 text-sm text-destructive-strong">Your workflow update could not be saved. Select the action again to retry.</p>}
        {surfaceItems.length === 0 && surface === "tracker" ? (
          <EmptyState illustration="empty-funding" title="Your tracker is empty" description="Save a listing or mark an application as preparing to find it here." />
        ) : surfaceItems.length === 0 && surface === "open_for_you" ? (
          <EmptyState variant="search" title="No verified open matches right now" description="Check the Watchlist for upcoming calls or listings that need more eligibility details." action={exploreCount > 0 ? { label: `Explore ${exploreCount} ${exploreCount === 1 ? "opportunity" : "opportunities"}`, onClick: () => setSurface("explore") } : { label: "Review Watchlist", onClick: () => setSurface("watchlist") }} />
        ) : surfaceItems.length === 0 ? (
          <EmptyState variant="search" title={surface === "closing_soon" ? "Nothing is closing soon for you right now" : surface === "watchlist" ? "Your Watchlist is clear" : "No published opportunities in this view"} description={surface === "closing_soon" ? "This view only contains verified eligible opportunities whose confirmed deadline is within 14 days." : surface === "watchlist" ? "Upcoming, uncertain, stale, paused and eligibility-incomplete verified opportunities will appear here." : "New funding listings will appear here as sources are checked. "} />
        ) : filtered.length === 0 ? (
          <EmptyState variant="search" title="No opportunities match that filter" description="Try another keyword or funder." action={{ label: "Clear filter", onClick: clearFilters }} />
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {visible.map(entry => renderOpportunity(entry, false))}
          </div>
        )}
        {visible.length < filtered.length && <div ref={endOfList} className="h-px" aria-hidden="true" />}
      </section>

      {identity && effectiveProfile && <FundingProfilePrompt profile={effectiveProfile} />}

      </div>}
    </>
  );
}

export default FundingWorkspace;
