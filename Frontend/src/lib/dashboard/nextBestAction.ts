import type { Action, Profile } from "./types";
import type { CompletenessResult } from "./profileCompleteness";
import {
  DASHBOARD_ACCOUNT_BILLING,
  DASHBOARD_FUNDING,
  DASHBOARD_PROFILE,
  DASHBOARD_PROFILE_EDIT,
} from "./routes";

/**
 * Ordered next-best-actions (plan 03 §2.4). First match is the hero slot; up to
 * 3 are rendered on the guidance pane. Pure — depends only on already-fetched
 * data passed in. `subscriptionActive` is computed by the caller with the
 * centralized rule (`isSubscriptionActive` from `@/lib/subscription`, plan 05)
 * so this module stays dependency-free and unit-testable.
 */

export interface NextBestActionInput {
  profile: Profile | null | undefined;
  /**
   * Tri-state so "couldn't confirm" ≠ "inactive" (TRUST-1). `true`/`false` are a
   * confirmed read; `"unknown"` means the subscription query errored — never
   * surface the paywall/upgrade action to a possibly-paying member on a flaky
   * connection (mirrors the `!subQ.isError` guard for UpgradeBanner).
   */
  subscriptionActive: boolean | "unknown";
  completeness: CompletenessResult;
  savedCount: number | null;
  feedNewCount: number;
}

export function nextBestActions(input: NextBestActionInput): Action[] {
  const { profile, completeness, subscriptionActive, savedCount, feedNewCount } = input;
  const actions: Action[] = [];

  // 1. No profile
  if (!profile) {
    actions.push({
      key: "create-profile",
      title: "Create your business profile",
      why: "It's how partners, customers and funders find you.",
      href: DASHBOARD_PROFILE_EDIT,
    });
  } else {
    // 2. Low completeness → the top-weighted missing item
    if (completeness.percent < 70 && completeness.missing.length > 0) {
      const top = completeness.missing[0];
      actions.push({
        key: `complete-${top.key}`,
        title: top.label,
        why: "A complete profile gets matched to more opportunities.",
        href: top.href,
      });
    }

    // 3. Hidden profile
    if (profile.status === "hidden") {
      actions.push({
        key: "unhide-profile",
        title: "Manage profile visibility",
        why: "Your profile is hidden from the directory.",
        href: DASHBOARD_PROFILE,
      });
    }
  }

  // 4. No active membership — only when the read is *confirmed* inactive.
  // When "unknown" (query errored) we suppress this rather than risk paywalling a paying member.
  if (subscriptionActive === false) {
    actions.push({
      key: "unlock-radar",
      title: "See membership options",
      why: "Membership includes funding details and application links.",
      href: DASHBOARD_ACCOUNT_BILLING,
    });
  }

  // 5. New opportunities this week
  if (feedNewCount > 0) {
    actions.push({
      key: "review-new",
      title: "Open Funding Radar",
      why: `Funding Radar added ${feedNewCount} new ${feedNewCount === 1 ? "listing" : "listings"} in the past seven days.`,
      href: DASHBOARD_FUNDING,
    });
  }

  // 6. Nothing saved
  if (savedCount === 0) {
    actions.push({
      key: "save-first",
      title: "Explore funding",
      why: "Save opportunities you want to revisit.",
      href: DASHBOARD_FUNDING,
    });
  }

  // 7. Fallback — share loop
  if (profile?.status === "flagged") {
    actions.push({ key: "review-profile", title: "View profile status", why: "Your directory profile is under review.", href: DASHBOARD_PROFILE });
    return actions;
  }
  actions.push({
    key: "share-profile",
    title: "Share your profile",
    why: "Share your directory listing with customers and partners.",
    href: DASHBOARD_PROFILE,
  });

  return actions;
}
