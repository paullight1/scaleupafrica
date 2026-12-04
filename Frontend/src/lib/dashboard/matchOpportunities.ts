import {
  rankRecommendations,
  recommendOpportunity,
  type RecommendationOpportunity,
  type RecommendationProfile,
  type RecommendationResult,
} from "@/lib/funding/recommendationEngine";
import { resolveFeedApplicationStatus, resolveFeedVerificationStatus } from "@/lib/funding/feedTrust";
import { daysUntilDeadline } from "./deadline";
import type { FundingOpportunity, Profile } from "./types";

export type FundingRecommendation = RecommendationResult<FundingOpportunity>;

function recommendationProfile(profile: Profile): RecommendationProfile {
  return {
    country: profile.country,
    operatingCountries: profile.operating_countries,
    organisationType: profile.organisation_type,
    foundingYear: profile.founding_year,
    sector: profile.sector,
    keywords: profile.keywords,
    shortDescription: profile.short_description,
    longDescription: profile.long_description,
    businessStage: profile.business_stage,
    preferredFundingTypes: profile.preferred_funding_types,
    fundingTargetUsd: profile.funding_target_usd,
    applicationReadiness: profile.application_readiness,
  };
}

function recommendationOpportunity(opportunity: FundingOpportunity, now: Date): RecommendationOpportunity {
  const verification = resolveFeedVerificationStatus(opportunity.verification_status, opportunity.source_url, opportunity.last_verified_at, now);
  return {
    id: opportunity.id,
    title: opportunity.title,
    funder: opportunity.funder,
    type: opportunity.type,
    summary: opportunity.summary,
    eligibility: opportunity.eligibility,
    url: opportunity.url,
    deadline: opportunity.deadline,
    tags: opportunity.tags,
    countryFocus: opportunity.country_focus,
    featured: opportunity.featured,
    lastVerifiedAt: opportunity.last_verified_at,
    sourceUrl: opportunity.source_url,
    verificationStatus: verification,
    applicationStatus: resolveFeedApplicationStatus(verification, opportunity.application_status, opportunity.status_checked_at, now, opportunity.deadline_at),
    statusCheckedAt: opportunity.status_checked_at,
    deadlineAt: opportunity.deadline_at,
    applicationUrl: opportunity.application_url,
    details:
      opportunity.details && typeof opportunity.details === "object" && !Array.isArray(opportunity.details)
        ? (opportunity.details as Record<string, unknown>)
        : null,
  };
}

export function recommendFundingOpportunity(
  profile: Profile,
  opportunity: FundingOpportunity,
  now = new Date(),
): FundingRecommendation {
  const result = recommendOpportunity(
    recommendationProfile(profile),
    recommendationOpportunity(opportunity, now),
    now,
  );
  return { ...result, opportunity };
}

export function scoreOpportunity(profile: Profile, opportunity: FundingOpportunity): number {
  return recommendFundingOpportunity(profile, opportunity).matchScore;
}

/** Closed cycles can stay in the catalogue without appearing as suggestions. */
function isRecommendationCandidate(item: FundingOpportunity, now: Date): boolean {
  if (item.application_status === "closed" || item.application_status === "paused") return false;
  if (item.deadline_status !== "confirmed") return true;
  if (item.deadline_at) return Date.parse(item.deadline_at) > now.getTime();
  const deadline = item.deadline?.trim() ?? "";
  // Only compare a single date. Chapter-specific and multi-round deadlines retain their wording.
  if (!/^(?:\d{4}-\d{2}-\d{2}|\d{1,2} [a-z]+ \d{4}|[a-z]+ \d{1,2},? \d{4})$/i.test(deadline)) return true;
  return (daysUntilDeadline(deadline, now.getTime()) ?? 0) >= 0;
}

export function starterFundingOpportunities(opportunities: FundingOpportunity[], now = new Date()): FundingOpportunity[] {
  return opportunities.filter(item => isRecommendationCandidate(item, now)).map(item => {
    const verification = resolveFeedVerificationStatus(item.verification_status, item.source_url, item.last_verified_at, now);
    const status = resolveFeedApplicationStatus(verification, item.application_status, item.status_checked_at, now, item.deadline_at);
    const accepting = status === "open" || status === "rolling" || status === "closing_soon";
    return { item, accepting, verified: verification === "verified" };
  }).sort((a, b) => Number(b.accepting) - Number(a.accepting) || Number(b.verified) - Number(a.verified))
    .slice(0, 3).map(entry => entry.item);
}

export function recommendFundingOpportunities(
  profile: Profile | null | undefined,
  opportunities: FundingOpportunity[],
  now = new Date(),
): FundingRecommendation[] {
  if (!profile || opportunities.length === 0) return [];

  const byId = new Map(opportunities.map((opportunity) => [opportunity.id, opportunity]));
  return rankRecommendations(
    recommendationProfile(profile),
    opportunities.filter(item => isRecommendationCandidate(item, now)).map(item => recommendationOpportunity(item, now)),
    now,
  ).map((result) => ({
    ...result,
    opportunity: byId.get(result.opportunity.id ?? "")!,
  }));
}

export function matchOpportunities(
  profile: Profile | null | undefined,
  opportunities: FundingOpportunity[],
): FundingOpportunity[] {
  return recommendFundingOpportunities(profile, opportunities).map((result) => result.opportunity);
}
