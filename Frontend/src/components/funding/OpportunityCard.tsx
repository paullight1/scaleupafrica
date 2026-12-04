import { OpportunityIcon } from "./OpportunityIcon";
import { Link } from "react-router-dom";
import { useEffect, useId } from "react";
import { Button } from "@shared/components/ui/button";
import { trackEvent } from "@shared/lib/analytics";
import type { Opportunity } from "@/lib/fundingSchema";
import type { EligibilityStatus } from "@/lib/funding/recommendationEngine";
import type { MemberOpportunityStateName } from "@/hooks/queries/memberOpportunityState";
import {
  ExternalLink,
  Calendar,
  ChevronDown,
  ChevronRight,
  Info,
  Target,
  Users,
  Lightbulb,
  Plane,
  ShieldAlert,
  ShieldCheck,
  Clock3,
  Bookmark,
  ClipboardCheck,
  Trophy,
  XCircle,
} from "lucide-react";

export type CardApplicationStatus = "open"|"closing_soon"|"rolling"|"upcoming"|"closed"|"paused"|"unknown";

interface OpportunityCardProps {
  opportunity: Opportunity;
  opportunityId?: string;
  imageUrl?: unknown;
  open?: boolean;
  onToggle?: () => void;
  detailHref?: string;
  fullPage?: boolean;
  sample?: boolean;
  lastVerifiedAt?: string | null;
  verificationStatus?: "verified" | "stale" | "unverified";
  applicationStatus?: CardApplicationStatus;
  statusCheckedAt?: string | null;
  applicationUrl?: string | null;
  deadlineAt?: string | null;
  deadlineStatus?: "confirmed" | "rolling" | "unknown";
  primaryApplyEligible?: boolean;
  matchScore?: number;
  confidenceScore?: number;
  matchReasons?: string[];
  eligibilityStatus?: EligibilityStatus;
  eligibilityBlockers?: string[];
  missingInformation?: string[];
  memberState?: MemberOpportunityStateName | null;
  onMemberStateChange?: (state: MemberOpportunityStateName) => void;
  memberStatePending?: boolean;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function normalizedStatus(value: unknown): CardApplicationStatus {
  return value === "open" || value === "closing_soon" || value === "rolling" || value === "upcoming" || value === "closed" || value === "paused" ? value : "unknown";
}

function StatusPill({ status }: { status: CardApplicationStatus }) {
  if (status === "open") return <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-success-strong">Open now</span>;
  if (status === "closing_soon") return <span className="rounded-full bg-warning/20 px-2.5 py-0.5 text-xs font-semibold text-foreground">Closing soon</span>;
  if (status === "rolling") return <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary-dark">Rolling applications</span>;
  if (status === "upcoming") return <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">Upcoming</span>;
  if (status === "closed") return <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">Closed</span>;
  if (status === "paused") return <span className="rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-foreground">Paused</span>;
  return <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">Current status unconfirmed</span>;
}

function EligibilityPill({ status }: { status: EligibilityStatus }) {
  if (status === "eligible") return <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-success-strong">Eligible</span>;
  if (status === "possibly_eligible") return <span className="rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-foreground">Possibly eligible</span>;
  if (status === "insufficient_information") return <span className="rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-foreground">Needs information</span>;
  return <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">Not eligible</span>;
}

function memberStateLabel(state: MemberOpportunityStateName): string {
  switch (state) {
    case "saved": return "Saved";
    case "preparing": return "Preparing";
    case "applied": return "Applied";
    case "won": return "Won";
    case "rejected": return "Rejected";
    case "dismissed": return "Not relevant";
  }
}

export function OpportunityCard({
  opportunity: o,
  opportunityId,
  imageUrl,
  open: expanded,
  onToggle,
  detailHref,
  fullPage = false,
  sample,
  lastVerifiedAt,
  verificationStatus,
  applicationStatus,
  statusCheckedAt,
  applicationUrl,
  deadlineAt,
  deadlineStatus,
  primaryApplyEligible = false,
  matchScore,
  confidenceScore,
  matchReasons = [],
  eligibilityStatus,
  eligibilityBlockers = [],
  missingInformation = [],
  memberState = null,
  onMemberStateChange,
  memberStatePending = false,
}: OpportunityCardProps) {
  const open = fullPage || Boolean(expanded);
  const detailsId = useId();
  useEffect(() => {
    if (fullPage) document.title = `${o.title} — Cresciva`;
  }, [fullPage, o.title]);
  const checked = lastVerifiedAt ? formatDate(lastVerifiedAt) : "";
  const statusChecked = statusCheckedAt ? formatDate(statusCheckedAt) : "";
  const aiDiscovery = o.discovery_source === "ai_assisted";
  const resolvedVerification = aiDiscovery ? "unverified" : o.verification_status ?? verificationStatus;
  const resolvedStatus = aiDiscovery ? "unknown" : normalizedStatus(o.application_status ?? applicationStatus);
  const resolvedDeadlineStatus = o.deadline_status ?? deadlineStatus ?? "unknown";
  const resolvedDeadlineAt = o.deadline_at ?? deadlineAt ?? null;
  const resolvedApplicationUrl = o.application_url ?? applicationUrl ?? null;
  const confirmedDeadline = resolvedDeadlineStatus === "confirmed"
    ? o.deadline.trim() || (resolvedDeadlineAt ? formatDate(resolvedDeadlineAt) : "")
    : "";
  const canApplyNow = Boolean(primaryApplyEligible && resolvedApplicationUrl && resolvedVerification === "verified" && eligibilityStatus === "eligible" && (resolvedStatus === "open" || resolvedStatus === "closing_soon" || resolvedStatus === "rolling"));

  const showApplicationInstructions = !canApplyNow && !aiDiscovery && resolvedVerification === "verified"
    && Boolean(resolvedApplicationUrl && resolvedApplicationUrl !== o.url)
    && (resolvedStatus === "open" || resolvedStatus === "rolling" || resolvedStatus === "closing_soon");

  const handleToggle = () => {
    if (!open && typeof matchScore === "number") {
      void trackEvent("recommendation_open", {
        entityType: "funding_opportunity",
        entityId: opportunityId,
        metadata: {
          match_score: matchScore,
          confidence_score: confidenceScore ?? null,
          verification_status: resolvedVerification ?? null,
          application_status: resolvedStatus,
          eligibility_status: eligibilityStatus ?? null,
          primary_apply_eligible: canApplyNow,
        },
      });
    }
    onToggle?.();
  };

  const trackSourceClick = () => {
    void trackEvent("opportunity_source_click", {
      entityType: "funding_opportunity",
      entityId: opportunityId,
      metadata: {
        discovery_source: o.discovery_source ?? "verified_feed",
        verification_status: resolvedVerification ?? null,
        application_status: resolvedStatus,
        eligibility_status: eligibilityStatus ?? null,
        match_score: matchScore ?? null,
      },
    });
  };

  const trackApplyClick = () => {
    const metadata = {
      match_score: matchScore ?? null,
      verification_status: resolvedVerification ?? null,
      application_status: resolvedStatus,
      eligibility_status: eligibilityStatus ?? null,
    };
    void trackEvent("recommendation_apply_click", {
      entityType: "funding_opportunity",
      entityId: opportunityId,
      metadata,
    });
    void trackEvent("application_started", {
      entityType: "funding_opportunity",
      entityId: opportunityId,
      metadata,
    });
  };

  const rowContent = (
    <>
      <OpportunityIcon large={Boolean(detailHref)} id={opportunityId} imageUrl={imageUrl} title={o.title} type={o.type} tags={o.tags} />
      <span className="min-w-0 flex-1">
        <span id={`${detailsId}-title`} className={`break-words font-display text-base font-semibold leading-snug text-ink-strong ${open ? "block" : "line-clamp-2"}`}>{o.title}</span>
        {o.funder && <span className={`mt-1 block text-xs text-muted-foreground ${open ? "break-words" : "truncate"}`}>{o.funder}</span>}
        {detailHref && o.summary && <span className="mt-2 line-clamp-2 break-words text-sm leading-snug text-foreground/80">{o.summary}</span>}
      </span>
      {detailHref ? <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" /> : <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-muted-foreground ${open ? "rotate-180" : ""}`} />}
    </>
  );
  const rowClass = "flex min-h-14 w-full items-center gap-3 rounded-xl px-3.5 py-4 text-left hover:bg-secondary/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring sm:px-4";
  if (detailHref) {
    return (
      <article className="min-w-0 rounded-xl bg-card shadow-soft">
        <h3><Link to={detailHref} state={{ fromFundingList: true }} aria-labelledby={`${detailsId}-title`} className={rowClass} onClick={handleToggle}>{rowContent}</Link></h3>
      </article>
    );
  }

  return (
    <article className="min-w-0 rounded-xl bg-card shadow-soft">
      {fullPage ? (
        <header className="space-y-3 rounded-t-xl bg-navy p-5 text-white sm:p-8">
          <div className="flex items-center gap-3">
            <OpportunityIcon id={opportunityId} imageUrl={imageUrl} title={o.title} type={o.type} tags={o.tags} />
            <p className="min-w-0 break-words text-sm font-medium text-white/85">{o.funder}</p>
          </div>
          <h1 className="max-w-3xl break-words font-display text-2xl font-semibold leading-tight text-white sm:text-4xl">{o.title}</h1>
        </header>
      ) : (
        <h3><button type="button" className={rowClass} aria-labelledby={`${detailsId}-title`} aria-expanded={open} aria-controls={detailsId} onClick={handleToggle}>{rowContent}</button></h3>
      )}
      <div id={detailsId} hidden={!open}>
        {open && (
          <div className="p-4 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {typeof matchScore === "number" && <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary-dark">{matchScore}% match</span>}
              {eligibilityStatus ? <EligibilityPill status={eligibilityStatus} /> : null}
              <StatusPill status={resolvedStatus} />
              {aiDiscovery ? (
                <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">AI discovery · unverified</span>
              ) : resolvedVerification === "verified" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-success-strong"><ShieldCheck className="h-3 w-3" aria-hidden="true" /> Verified source</span>
              ) : resolvedVerification === "stale" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-foreground"><ShieldAlert className="h-3 w-3" aria-hidden="true" /> Source needs recheck</span>
              ) : resolvedVerification === "unverified" ? (
                <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">Unverified</span>
              ) : null}
              {memberState && memberState !== "dismissed" ? <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-foreground">{memberStateLabel(memberState)}</span> : null}
              {sample && <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">Example</span>}
              {o.type && <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">{o.type}</span>}
              {o.travel_component && <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary-dark"><Plane className="h-3 w-3" aria-hidden="true" /> Travel</span>}

            </div>

            <div className="mb-4 space-y-2 rounded-xl bg-secondary/50 p-4 text-sm">
              {o.amount && <p className="font-semibold text-ink-strong">Funding amount <span className="ml-1 font-normal">{o.amount}</span></p>}
              {o.opens_at && <p className="flex items-start gap-2"><Calendar className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> Opens: {formatDate(o.opens_at)}</p>}
              {confirmedDeadline ? <p className="flex items-start gap-2 font-semibold"><Calendar className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> Confirmed deadline: {confirmedDeadline}</p>
                : resolvedDeadlineStatus === "rolling" ? <p className="flex items-center gap-2"><Clock3 className="size-4 shrink-0" aria-hidden="true" /> No fixed deadline · rolling intake</p>
                : <p className="flex items-center gap-2"><Calendar className="size-4 shrink-0" aria-hidden="true" /> Deadline unconfirmed</p>}
            </div>

            <h2 className="mb-2 font-display text-lg font-semibold">How to apply</h2>
            {!(o.url || canApplyNow || showApplicationInstructions) && <p className="text-sm text-muted-foreground">Application instructions are unavailable for this listing.</p>}
            {(o.url || canApplyNow || showApplicationInstructions) && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {canApplyNow && resolvedApplicationUrl && (
                  <Button asChild variant="default" size="sm" className="min-h-11">
                    <a href={resolvedApplicationUrl} target="_blank" rel="noopener noreferrer nofollow" onClick={trackApplyClick}>Apply on official site <ExternalLink className="ml-1 h-3 w-3" aria-hidden="true" /></a>
                  </Button>
                )}
                {showApplicationInstructions && resolvedApplicationUrl && (
                  <Button asChild size="sm" className="min-h-11">
                    <a href={resolvedApplicationUrl} target="_blank" rel="noopener noreferrer nofollow" onClick={trackSourceClick}>Check application instructions <ExternalLink className="ml-1 h-3 w-3" aria-hidden="true" /></a>
                  </Button>
                )}
                {o.url && (
                  <Button asChild variant={canApplyNow || showApplicationInstructions ? "outline" : "default"} size="sm" className="min-h-11">
                    <a href={o.url} target="_blank" rel="noopener noreferrer nofollow" onClick={trackSourceClick}>{resolvedVerification === "verified" ? "Official source" : "View source listing"} <ExternalLink className="ml-1 h-3 w-3" aria-hidden="true" /></a>
                  </Button>
                )}
              </div>
            )}

            {o.summary && <section className="my-6"><h2 className="mb-2 font-display text-lg font-semibold">Overview</h2><p className="whitespace-pre-line text-sm leading-relaxed">{o.summary}</p></section>}
            {o.eligibility && <section className="my-6"><h2 className="mb-2 font-display text-lg font-semibold">Who can apply</h2><p className="whitespace-pre-line text-sm leading-relaxed">{o.eligibility}</p></section>}

            {matchReasons.length > 0 && (
              <details className="group mb-3 rounded-lg bg-surface-subtle px-3">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-ink-strong">Why it matches<ChevronDown className="h-4 w-4 group-open:rotate-180" aria-hidden="true" /></summary>
                <ul className="space-y-1 pb-3 text-sm text-foreground/80">
                  {matchReasons.slice(0, 3).map((reason) => <li key={reason} className="flex gap-2"><span aria-hidden="true">✓</span><span>{reason}</span></li>)}
                </ul>
              </details>
            )}

            {missingInformation.length > 0 && (
              <div className="mb-4 rounded-lg bg-surface-subtle p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-foreground">{eligibilityStatus === "eligible" ? "Improve your match" : "Eligibility information needed"}</p>
                <ul className="mt-1 space-y-1 text-sm text-foreground/80">{missingInformation.slice(0, 3).map((item) => <li key={item}>• {item}</li>)}</ul>
              </div>
            )}

            {eligibilityBlockers.length > 0 && (
              <div className="mb-4 rounded-lg bg-surface-subtle p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Eligibility blocker</p>
                <ul className="mt-1 space-y-1 text-sm text-foreground/80">{eligibilityBlockers.slice(0, 3).map((item) => <li key={item}>• {item}</li>)}</ul>
              </div>
            )}

            {o.tags.length > 0 && <div className="mb-4 flex flex-wrap gap-2">{o.tags.map((t) => <span key={t} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">{t}</span>)}</div>}

            {(checked || statusChecked) && (
              <p className="mb-4 inline-flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {checked ? `Source verified ${checked}` : ""}
                {checked && statusChecked ? " · " : ""}
                {statusChecked ? `cycle checked ${statusChecked}` : ""}
                {typeof confidenceScore === "number" && confidenceScore < 60 ? " · low source confidence" : ""}
              </p>
            )}

            {onMemberStateChange && opportunityId ? (
              <section><h2 className="mt-6 font-display text-lg font-semibold">Your application</h2>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button type="button" variant={memberState === "saved" ? "secondary" : "ghost"} aria-pressed={memberState === "saved"} size="sm" disabled={memberStatePending} onClick={() => onMemberStateChange("saved")}><Bookmark className="mr-1.5 h-4 w-4" />{memberState === "saved" ? "Saved to tracker" : "Save to tracker"}</Button>
                <Button type="button" variant={memberState === "preparing" ? "secondary" : "ghost"} size="sm" disabled={memberStatePending} onClick={() => onMemberStateChange("preparing")}><ClipboardCheck className="mr-1.5 h-4 w-4" />I'm preparing</Button>
                <Button type="button" variant={memberState === "applied" ? "secondary" : "ghost"} size="sm" disabled={memberStatePending} onClick={() => onMemberStateChange("applied")}>Applied</Button>
                {memberState === "applied" || memberState === "won" || memberState === "rejected" ? (
                  <>
                    <Button type="button" variant={memberState === "won" ? "secondary" : "ghost"} size="sm" disabled={memberStatePending} onClick={() => onMemberStateChange("won")}><Trophy className="mr-1.5 h-4 w-4" />Won</Button>
                    <Button type="button" variant={memberState === "rejected" ? "secondary" : "ghost"} size="sm" disabled={memberStatePending} onClick={() => onMemberStateChange("rejected")}><XCircle className="mr-1.5 h-4 w-4" />Rejected</Button>
                  </>
                ) : null}
                <Button type="button" variant="ghost" size="sm" disabled={memberStatePending} onClick={() => onMemberStateChange("dismissed")}>Not relevant</Button>
              </div></section>
            ) : null}

            <div className="mt-5 space-y-4">
              {o.funder_about && <Section icon={Info} title="About the funder"><p className="text-sm text-foreground/80">{o.funder_about}</p></Section>}
              {o.travel_component && <Section icon={Plane} title="Travel / exchange component"><p className="text-sm text-foreground/80">{o.travel_component}</p></Section>}
              {o.sdg_focus.length > 0 && <Section icon={Target} title="SDG focus"><div className="flex flex-wrap gap-2">{o.sdg_focus.map((s) => <span key={s} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">{s}</span>)}</div></Section>}
              {o.past_recipients.length > 0 && <Section icon={Users} title="Businesses previously funded"><ul className="space-y-2">{o.past_recipients.map((r, idx) => <li key={idx} className="text-sm text-foreground/80"><span className="font-semibold text-foreground">{r.business_name}</span>{r.founder_name && <> — founded by {r.founder_name}</>}{r.website && <> · <a href={r.website} target="_blank" rel="noopener noreferrer" className="text-primary-dark underline-offset-4 hover:underline">website</a></>}{r.note && <div className="mt-0.5 text-xs text-muted-foreground">{r.note}</div>}</li>)}</ul></Section>}
              {o.application_tips.length > 0 && <Section icon={Lightbulb} title="Tips for a stellar application"><ul className="list-inside list-disc space-y-1 text-sm text-foreground/80">{o.application_tips.map((t, idx) => <li key={idx}>{t}</li>)}</ul></Section>}
              {o.important_notes && <Section icon={Info} title="Important to note"><p className="text-sm text-foreground/80">{o.important_notes}</p></Section>}

            </div>
          </div>
        )}
      </div>
    </article>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof Info; title: string; children: React.ReactNode }) {
  return <div><h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink-strong"><Icon className="h-4 w-4 text-primary-dark" aria-hidden="true" /> {title}</h4>{children}</div>;
}

export default OpportunityCard;
