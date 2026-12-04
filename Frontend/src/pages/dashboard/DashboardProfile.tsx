import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Eye, ExternalLink, PartyPopper, Pencil, Store } from "lucide-react";
import { PageHeader } from "@shared/components/common/PageHeader";
import { useAuth } from "@shared/hooks/useAuth";
import { ErrorState } from "@shared/components/common/ErrorState";
import { CardSkeleton } from "@shared/components/common/LoadingState";
import { Button } from "@shared/components/ui/button";
import { useMyProfile } from "@/hooks/queries/dashboard";
import { computeCompleteness } from "@/lib/dashboard/profileCompleteness";
import { publicProfilePath } from "@/lib/dashboard/profileUrl";
import { PROFILE_SECTIONS, DASHBOARD_PROFILE_EDIT, DASHBOARD_ACCOUNT } from "@/lib/dashboard/routes";
import { ProfileSectionRow } from "@/components/dashboard/ProfileSectionRow";
import { ShareLinkCard } from "@/components/dashboard/ShareLinkCard";
import { VisibilityCard } from "@/components/dashboard/VisibilityCard";

export function DashboardProfile() {
  useEffect(() => {
    document.title = "My profile — Cresciva";
  }, []);

  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [justPublished] = useState(() => params.get("published") === "1");

  const { data: profile, isPending, isError, refetch } = useMyProfile();

  // Strip ?published=1 after the first render so the banner only shows once.
  useEffect(() => {
    if (justPublished) {
      const next = new URLSearchParams(params);
      next.delete("published");
      setParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const header = (
    <header>
      <Link to={DASHBOARD_ACCOUNT} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground"><ArrowLeft size={16} /> Menu</Link>
      <PageHeader title="My profile" />
    </header>
  );

  if (isPending) {
    return (
      <div className="space-y-8">
        {header}
        <div className="space-y-3">
          <CardSkeleton lines={2} />
          <CardSkeleton lines={2} />
          <CardSkeleton lines={2} />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-8">
        {header}
        <ErrorState title="Couldn't load your profile" onRetry={() => refetch()} />
      </div>
    );
  }

  if (!profile) {
    const business = user?.user_metadata?.business_name;
    const founder = user?.user_metadata?.full_name;
    const hasBusiness = typeof business === "string" && business.trim().length > 0;
    return (
      <div className="space-y-4">
        {header}
        <section className="rounded-2xl bg-card p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary-dark"><Store aria-hidden="true" /></span>
            <div className="min-w-0">
              <h2 className="break-words font-display text-xl font-semibold">{hasBusiness ? business : "Your business profile"}</h2>
              {typeof founder === "string" && founder.trim() && <p className="break-words text-sm text-muted-foreground">Founder · {founder}</p>}
            </div>
          </div>
          <p className="mt-5 max-w-prose text-sm text-muted-foreground">{hasBusiness ? "These are your signup details. Complete your business profile to publish it in the directory." : "Add your business name, location and what you offer to create your directory listing."}</p>
          <Button asChild className="mt-4 min-h-11"><Link to={DASHBOARD_PROFILE_EDIT}><Pencil aria-hidden="true" />{hasBusiness ? "Complete business profile" : "Create business profile"}</Link></Button>
        </section>
      </div>
    );
  }

  const completeness = computeCompleteness(profile);
  const gapsBySection = (section: (typeof PROFILE_SECTIONS)[number]) =>
    completeness.missing.filter((m) => m.section === section);

  return (
    <div className="space-y-8">
      {header}

      {justPublished && profile.status === "active" && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl bg-navy p-5 text-white shadow-medium"
        >
          <PartyPopper className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <p className="font-display text-lg font-semibold text-white">You're live.</p>
            <p className="mt-1 text-sm text-white/80">
              This is what the world sees. Share your link below to start getting found.
            </p>
          </div>
        </div>
      )}


      <div className="flex flex-col items-start gap-4 rounded-2xl bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="w-full min-w-0 flex-1">
          <h2 className="mb-2 break-words font-display text-xl font-semibold text-ink-strong">{profile.business_name}</h2>
          {profile.logo_url && <img src={profile.logo_url} alt="" className="mb-3 size-14 rounded-xl object-contain" />}
          <p className="text-sm text-muted-foreground">{[profile.sector, profile.country].filter(Boolean).join(" · ")}</p>
          {profile.founder_name && <p className="mt-1 text-sm">Founder · {profile.founder_name}</p>}
          {profile.short_description && <p className="mt-3 max-w-prose break-words">{profile.short_description}</p>}
          <p className="mt-4 font-display text-2xl font-semibold text-ink-strong tabular-nums">
            {completeness.percent}%
            <span className="ml-2 text-sm font-normal text-muted-foreground">complete</span>
          </p>
          <div aria-hidden="true" className="my-3 h-1.5 max-w-sm overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${completeness.percent}%` }} /></div>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Eye className="h-4 w-4" aria-hidden="true" />
            {profile.view_count} {profile.view_count === 1 ? "view" : "views"} in total
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
        <Button asChild><Link to={DASHBOARD_PROFILE_EDIT}><Pencil aria-hidden="true" />Edit business profile</Link></Button>
        {profile.status === "active" && <Button asChild variant="outline">
          <Link to={publicProfilePath(profile)}>
            View public page
            <ExternalLink className="ml-1.5 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>}
        </div>
      </div>

      <section aria-labelledby="sections-heading">
        <h2 id="sections-heading" className="mb-3 font-display text-lg font-semibold text-ink-strong">
          Profile sections
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 [&_a]:h-full">
          {PROFILE_SECTIONS.map((section) => (
            <ProfileSectionRow key={section} section={section} gaps={gapsBySection(section)} />
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {profile.status === "active" && <ShareLinkCard profile={profile} />}
        <VisibilityCard profile={profile} />
      </div>
    </div>
  );
}

export default DashboardProfile;
