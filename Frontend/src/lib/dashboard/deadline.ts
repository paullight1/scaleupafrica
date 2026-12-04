import { resolveFeedApplicationStatus, resolveFeedVerificationStatus } from "@/lib/funding/feedTrust";
import type { FundingOpportunity } from "./types";

/**
 * Deadline urgency, computed client-side.
 *
 * `funding_opportunities.deadline` is TEXT, not a date — curators type things
 * like "31 March 2026", "2026-03-31" or "Rolling". So urgency is best-effort by
 * construction: an entry we cannot parse is simply not urgent, never a guess.
 * That asymmetry is deliberate. Showing "closes in 3 days" for a misparsed
 * string would push someone to drop everything for a deadline that isn't real;
 * omitting a real deadline only costs us a nudge.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Parse a free-text deadline. Returns null when it isn't a real, single date. */
export function parseDeadline(raw: string | null | undefined): Date | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value) return null;

  // "Rolling", "Ongoing", "Varies" etc. are valid curator entries and are not
  // dates. Reject anything without a digit before handing it to Date.
  if (!/\d/.test(value)) return null;

  // A date without a time is a calendar date in the reader's view. Parsing
  // YYYY-MM-DD as UTC would move it to the previous day west of Greenwich.
  const isoDay = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (isoDay) {
    const [year, month, day] = isoDay.slice(1).map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
  }

  const t = Date.parse(value);
  if (Number.isNaN(t)) return null;

  // Date.parse("2026") === Jan 1 2026, which would invent a deadline out of a
  // bare year. Require something more specific than 4 digits.
  if (/^\d{4}$/.test(value)) return null;

  return new Date(t);
}

/**
 * Whole days from `now` until the deadline. Negative once it has passed, null
 * when unparseable. Uses calendar-day granularity so "closes today" doesn't
 * flip to "closes in 0 days" depending on the hour.
 */
export function daysUntilDeadline(
  raw: string | null | undefined,
  now: number = Date.now(),
): number | null {
  const d = parseDeadline(raw);
  if (!d) return null;
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfDeadline = new Date(d);
  startOfDeadline.setHours(0, 0, 0, 0);
  return Math.round((startOfDeadline.getTime() - startOfToday.getTime()) / DAY_MS);
}

/** Human urgency label, or null when there's nothing trustworthy to say. */
export function deadlineLabel(
  raw: string | null | undefined,
  now: number = Date.now(),
): string | null {
  const days = daysUntilDeadline(raw, now);
  if (days === null) return null;
  if (days < 0) return "Closed";
  if (days === 0) return "Closes today";
  if (days === 1) return "Closes tomorrow";
  return `${days} days left`;
}

/** True when the deadline is real, still open, and within `withinDays`. */
export function isClosingSoon(
  raw: string | null | undefined,
  withinDays = 30,
  now: number = Date.now(),
): boolean {
  const days = daysUntilDeadline(raw, now);
  return days !== null && days >= 0 && days <= withinDays;
}

/**
 * Opportunities closing within `withinDays`, soonest first. Anything with an
 * unparseable or passed deadline is excluded rather than sorted arbitrarily.
 */
export function closingSoon<T extends Pick<FundingOpportunity, "deadline">>(
  items: T[],
  withinDays = 30,
  now: number = Date.now(),
): T[] {
  return items
    .map((item) => ({ item, days: daysUntilDeadline(item.deadline, now) }))
    .filter((x): x is { item: T; days: number } => x.days !== null && x.days >= 0 && x.days <= withinDays)
    .sort((a, b) => a.days - b.days)
    .map((x) => x.item);
}

/** Only current verified calls with an unambiguous, confirmed date belong in the deadline list. */
export function verifiedUpcomingDeadlines(feed: FundingOpportunity[], withinDays: number, now = new Date()) {
  return feed.flatMap((item) => {
    if (item.deadline_status !== "confirmed") return [];
    const verification = resolveFeedVerificationStatus(item.verification_status, item.source_url, item.last_verified_at, now);
    const status = resolveFeedApplicationStatus(verification, item.application_status, item.status_checked_at, now, item.deadline_at);
    if (status !== "open" && status !== "closing_soon") return [];
    const raw = item.deadline_at || item.deadline?.trim();
    if (!raw) return [];
    // Unstructured editorial text can name several rounds or countries. Keep
    // that wording on the listing without deriving one countdown from it.
    if (!item.deadline_at && !/^(?:\d{4}-\d{2}-\d{2}|\d{1,2} [a-z]+ \d{4}|[a-z]+ \d{1,2},? \d{4})$/i.test(raw)) return [];
    const days = daysUntilDeadline(raw, now.getTime());
    if (days === null || days < 0 || days > withinDays) return [];
    return [{ item, days, date: parseDeadline(raw)!.getTime() }];
  }).sort((a, b) => a.date - b.date);
}
