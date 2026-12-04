import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { StudioMetricStrip } from "@/components/studio/StudioMetricStrip";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Building2,
  Download,
  Eye,
  FileText,
  Inbox,
  Newspaper,
  CalendarDays,
  TrendingUp,
  ListChecks,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { SEO } from "@shared/components/common/SEO";
import { ErrorState } from "@shared/components/common/ErrorState";
import { CardSkeleton } from "@shared/components/common/LoadingState";
import { Button } from "@shared/components/ui/button";
import { useAuth } from "@shared/hooks/useAuth";
import { cn } from "@shared/lib/utils";
import {
  useAdminContentPerformance,
  useAdminReportingSummary,
  useAdminStats,
  useAdminTimeseries,
  type AdminStats,
  type ContentPerformanceRow,
  type TimeseriesPoint,
} from "@/hooks/queries/adminDashboard";

const numberFmt = new Intl.NumberFormat("en-US");
const fmt = (n: number | undefined) => numberFmt.format(n ?? 0);

function formatDay(day: string): string {
  const date = new Date(day.length <= 10 ? `${day}T00:00:00` : day);
  if (Number.isNaN(date.getTime())) return day;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const prefersReducedMotion =
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const AXIS_TICK = { fontSize: 11, fill: "hsl(var(--muted-foreground))" } as const;
const TOOLTIP_STYLE = {
  background: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "0.75rem",
  fontSize: "0.75rem",
  color: "hsl(var(--ink-strong))",
  boxShadow: "var(--shadow-soft)",
} as const;

function KpiGrid({ stats }: { stats: AdminStats }) {
  const subscriptionShare = stats.total_users > 0 ? Math.round((stats.active_subscriptions / stats.total_users) * 100) : 0;
  return (
    <StudioMetricStrip label="Business summary" items={[
      { label: "Total users", value: fmt(stats.total_users), hint: `${fmt(stats.new_users_7d)} new this week`, icon: Users, tone: "cobalt", to: "/admin/users" },
      { label: "Active subscriptions", value: fmt(stats.active_subscriptions), hint: `${subscriptionShare}% of users`, icon: BadgeCheck, tone: "lime", to: "/admin/users" },
      { label: "Directory profiles", value: fmt(stats.total_profiles), hint: `${fmt(stats.new_profiles_7d)} new this week`, icon: Building2, tone: "orange", to: "/admin/profiles" },
      { label: "New inquiries", value: fmt(stats.new_leads), hint: stats.new_leads ? "Awaiting follow-up" : "Inbox is clear", icon: Inbox, tone: "navy", to: "/admin/leads" },
    ]} />
  );
}

function DonutBreakdown({ label, value, data, colors, legend }: { label: string; value: number; data: Array<{ name: string; value: number }>; colors: string[]; legend: Array<{ label: string; value: number; color: string }> }) {
  const hasData = data.some((entry) => entry.value > 0);
  const chartData = hasData ? data : [{ name: "No data", value: 1 }];
  return (
    <figure role="img" aria-label={label} className="flex min-w-0 items-center gap-3">
      <div className="relative h-28 w-28 shrink-0">
        <PieChart width={112} height={112}>
          <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={39} outerRadius={52} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
            {chartData.map((entry, index) => <Cell key={entry.name} fill={hasData ? colors[index % colors.length] : "hsl(var(--border))"} />)}
          </Pie>
        </PieChart>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-bold text-ink-strong">{fmt(value)}</span>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">total</span>
        </div>
      </div>
      <figcaption className="min-w-0 space-y-3">
        {legend.map((item) => (
          <div key={item.label} className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} aria-hidden="true" />
            <div className="min-w-0"><p className="text-xs leading-tight text-muted-foreground">{item.label}</p><p className="font-display text-base font-bold text-ink-strong">{fmt(item.value)}</p></div>
          </div>
        ))}
      </figcaption>
    </figure>
  );
}

function ContentType({ type }: { type: string }) {
  const isBlog = type.toLocaleLowerCase() === "blog";
  const Icon = isBlog ? Newspaper : BookOpen;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", isBlog ? "bg-[#fff0e8] text-[#a84e2d]" : "bg-[#e9f3ff] text-[#2e629f]")}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />{isBlog ? "Blog post" : "Resource"}
    </span>
  );
}

function ContentPerformance({ rows, isLoading, isError, onRetry }: { rows: ContentPerformanceRow[]; isLoading: boolean; isError: boolean; onRetry: () => void }) {
  return (
    <section aria-labelledby="content-performance-heading" className="h-full overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
      <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff0e8] text-[#c45f35]"><Newspaper className="h-5 w-5" aria-hidden="true" /></span>
          <div><h2 id="content-performance-heading" className="font-display text-lg font-semibold text-ink-strong">Content performance</h2><p className="text-xs text-muted-foreground">What readers are engaging with</p></div>
        </div>
        <Link to="/admin/blog" className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-navy hover:underline"><span className="hidden sm:inline">Manage content</span><span className="sm:hidden">Blog</span> <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </div>
      {isError ? (
        <div className="p-5"><ErrorState compact onRetry={onRetry} /></div>
      ) : isLoading ? (
        <CardSkeleton lines={5} className="border-0 shadow-none" />
      ) : rows.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center"><FileText className="h-8 w-8 text-muted-foreground/40" aria-hidden="true" /><p className="mt-3 text-sm font-medium text-ink-strong">No performance data yet</p><p className="mt-1 text-xs text-muted-foreground">Published content will appear here once readers engage.</p></div>
      ) : (
        <ol className="divide-y divide-border">
          {rows.slice(0, 3).map((row) => (
            <li key={`${row.contentType}-${row.contentId}`} className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-subtle sm:px-5">
              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", row.contentType.toLocaleLowerCase() === "blog" ? "bg-[#fff5ef] text-[#c45f35]" : "bg-[#eff6ff] text-[#3f73b5]")}>
                {row.contentType.toLocaleLowerCase() === "blog" ? <Newspaper className="h-5 w-5" role="img" aria-label="Blog post icon" /> : <BookOpen className="h-5 w-5" role="img" aria-label="Resource icon" />}
              </span>
              <div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold leading-snug text-ink-strong"><Link className="hover:underline" to={`/admin/${row.contentType.toLowerCase() === "blog" ? "blog" : "resources"}/${encodeURIComponent(row.contentId)}`}>{row.title}</Link></p><div className="mt-1"><ContentType type={row.contentType} /></div></div>
              <div className="hidden shrink-0 items-center gap-5 text-xs text-muted-foreground sm:flex"><span className="inline-flex items-center gap-1.5"><Eye className="h-3.5 w-3.5" aria-hidden="true" />{fmt(row.views)} {row.views === 1 ? "view" : "views"}</span>{row.downloads > 0 && <span className="inline-flex items-center gap-1.5"><Download className="h-3.5 w-3.5" aria-hidden="true" />{fmt(row.downloads)} {row.downloads === 1 ? "download" : "downloads"}</span>}</div>
              <span className="text-right text-xs text-muted-foreground sm:hidden"><strong className="block text-base tabular-nums text-ink-strong">{fmt(row.totalEngagement)}</strong>interactions</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const AdminDashboard = () => {
  const [period, setPeriod] = useState<7 | 30 | 90>(30);
  const { user } = useAuth();
  const statsQuery = useAdminStats();
  const reportingQuery = useAdminReportingSummary(period);
  const performanceQuery = useAdminContentPerformance(period, 3);
  const signupsQuery = useAdminTimeseries("signups", period);
  const signups = useMemo<TimeseriesPoint[]>(() => signupsQuery.data ?? [], [signupsQuery.data]);
  const fullName = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "";
  const firstName = fullName.split(/\s+/)[0] || "";
  const greeting = `${greetingForHour(new Date().getHours())}${firstName ? `, ${firstName}` : ""}`;

  const today = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const header = (
    <header className="space-y-2">
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <CalendarDays className="h-4 w-4" aria-hidden="true" />{today}
      </p>
      <h1 className="break-words font-display text-3xl font-semibold leading-tight tracking-tight text-ink-strong md:text-4xl">{greeting}</h1>
    </header>
  );

  const stats = statsQuery.data;
  const report = reportingQuery.data;
  const publishedPosts = stats?.published_posts ?? 0;
  const publishedResources = stats?.published_resources ?? 0;
  const publishingColors = ["#e59a5f", "#4f88c6"];

  return (
    <div className="space-y-7">
      <SEO title="Dashboard" noindex />
      {header}
      {statsQuery.isLoading ? <CardSkeleton lines={3} /> : statsQuery.isError || !stats ? (
        <ErrorState compact title="Couldn't load dashboard stats" onRetry={() => statsQuery.refetch()} />
      ) : <KpiGrid stats={stats} />}

      {stats && !statsQuery.isError && (stats.new_leads > 0 || stats.flagged_profiles > 0) && (
        <section aria-label="Needs attention" className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-xl border border-primary/25 bg-card px-4 py-2 sm:px-5">
          <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-ink-strong">
            <ListChecks className="h-4 w-4 text-primary-dark" aria-hidden="true" />Needs attention
          </h2>
          <div className="flex flex-wrap gap-x-5">
            {stats.new_leads > 0 && <Link className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-navy hover:underline" to="/admin/leads">{fmt(stats.new_leads)} new {stats.new_leads === 1 ? "inquiry" : "inquiries"}<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>}
            {stats.flagged_profiles > 0 && <Link className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-navy hover:underline" to="/admin/profiles?status=flagged">{fmt(stats.flagged_profiles)} flagged {stats.flagged_profiles === 1 ? "profile" : "profiles"}<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>}
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <h2 className="font-display text-xl font-semibold text-ink-strong">Reports</h2>
        <div role="group" aria-label="Reporting period" className="inline-flex rounded-xl border border-border bg-card p-1">
          {([7, 30, 90] as const).map((days) => (
            <Button key={days} size="sm" variant="ghost" aria-pressed={period === days} onClick={() => setPeriod(days)} className={cn("h-10 rounded-lg px-3", period === days && "bg-navy text-white hover:bg-navy-light hover:text-white")}>{days} days</Button>
          ))}
        </div>
      </div>
      <section aria-label="Dashboard insights" className="grid items-stretch gap-6 xl:grid-cols-2">
        <ContentPerformance rows={performanceQuery.data ?? []} isLoading={performanceQuery.isLoading} isError={performanceQuery.isError} onRetry={() => performanceQuery.refetch()} />
        <section className="h-full rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
          <div className="flex items-center justify-between"><div><h2 className="font-display text-lg font-semibold text-ink-strong">Audience and publishing</h2></div><TrendingUp className="h-5 w-5 text-primary" aria-hidden="true" /></div>
          <div className="mt-4 grid items-start gap-5 sm:grid-cols-2">
            <div>
              <h3 className="mb-3 text-sm font-semibold text-foreground">Audience · {period} days</h3>
              {reportingQuery.isError ? <ErrorState compact title="Couldn't load audience counts" onRetry={() => reportingQuery.refetch()} /> :
                reportingQuery.isLoading || !report ? <CardSkeleton lines={2} className="border-0 p-0 shadow-none" /> : (
                  <dl className="divide-y divide-border">
                    {[
                      ["Unique sessions", report.audience.unique_sessions],
                      ["New accounts", report.audience.new_users],
                    ].map(([label, value]) => (
                      <div key={label} className="flex items-baseline justify-between gap-2 py-2">
                        <dt className="text-sm text-muted-foreground">{label}</dt>
                        <dd className="font-display text-lg font-semibold tabular-nums text-ink-strong">{typeof value === "number" ? fmt(value) : "—"}</dd>
                      </div>
                    ))}
                  </dl>
                )}
            </div>
            <div className="min-w-0 rounded-xl bg-surface-subtle p-3">
              <h3 className="mb-2 text-sm font-semibold text-foreground">Published content</h3>
              {statsQuery.isLoading ? <CardSkeleton lines={2} /> : !stats || statsQuery.isError ? (
                <p className="py-3 text-sm text-muted-foreground">Publishing totals unavailable.</p>
              ) : <DonutBreakdown label={`Publishing mix: ${publishedPosts} blog posts and ${publishedResources} resources`} value={publishedPosts + publishedResources} data={[{ name: "Blog posts", value: publishedPosts }, { name: "Resources", value: publishedResources }]} colors={publishingColors} legend={[{ label: "Blog posts", value: publishedPosts, color: publishingColors[0] }, { label: "Resources", value: publishedResources, color: publishingColors[1] }]} />}
            </div>
          </div>
        </section>
      </section>

      <div className="grid items-stretch gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(340px,.75fr)]">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-display text-lg font-semibold text-ink-strong">Growth trend</h2><p className="mt-1 text-xs text-muted-foreground">New users over the last {period} days</p></div>{!signupsQuery.isError && !signupsQuery.isLoading && <span className="rounded-full bg-[#eef5ff] px-3 py-1 text-xs font-semibold text-[#2f68a9]">{fmt(signups.reduce((total, point) => total + point.count, 0))} signups</span>}</div>
          {signupsQuery.isError ? (
            <div className="mt-5"><ErrorState compact onRetry={() => signupsQuery.refetch()} /></div>
          ) : signupsQuery.isLoading ? (
            <CardSkeleton lines={4} className="mt-5 border-0 p-0 shadow-none" />
          ) : signups.length === 0 || !signups.some((point) => point.count > 0) ? (
            <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">No signups in this period.</div>
          ) : (
            <div className="mt-5 h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={signups} margin={{ top: 8, right: 6, bottom: 0, left: -22 }}>
                  <defs><linearGradient id="dashboardSignupsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ff5b45" stopOpacity={0.24} /><stop offset="100%" stopColor="#ff5b45" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 4" />
                  <XAxis dataKey="day" tickFormatter={formatDay} tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={28} />
                  <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={38} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} labelFormatter={(label) => formatDay(String(label))} formatter={(value: number) => [fmt(value), "Signups"]} cursor={{ stroke: "hsl(var(--border))" }} />
                  <Area type="monotone" dataKey="count" stroke="#ff5b45" strokeWidth={2.5} fill="url(#dashboardSignupsFill)" isAnimationActive={!prefersReducedMotion} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="flex flex-col rounded-2xl border border-border bg-navy p-6 text-white shadow-soft">
          <div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.15em] text-white/55">Revenue</p><h2 className="mt-2 font-display text-xl font-semibold text-white">Payment health</h2></div><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10"><BadgeCheck className="h-5 w-5 text-[#ff8a72]" aria-hidden="true" /></span></div>
          {reportingQuery.isError ? (
            <div className="my-5 rounded-xl bg-card text-foreground"><ErrorState compact title="Couldn't load payment totals" onRetry={() => reportingQuery.refetch()} /></div>
          ) : reportingQuery.isLoading || !report ? (
            <div className="mt-6 h-28 animate-pulse rounded-xl bg-white/10 motion-reduce:animate-none" />
          ) : Object.entries(report.revenue.byCurrency).length === 0 ? (
            <div className="my-auto py-8"><p className="font-display text-3xl font-bold">No payments</p><p className="mt-2 text-sm text-white/60">There were no successful payments in this period.</p></div>
          ) : (
            <div className="mt-6 space-y-3">{Object.entries(report.revenue.byCurrency).map(([currency, amount]) => <div key={currency} className="rounded-xl border border-white/10 bg-white/[0.07] p-4"><p className="text-xs font-semibold text-white/55">{currency}</p><p className="mt-1 font-display text-2xl font-bold">{new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount / 100)}</p></div>)}</div>
          )}
          {report && !reportingQuery.isError && <div className="mt-auto flex items-center gap-5 border-t border-white/10 pt-5 text-xs text-white/65"><span><strong className="text-white">{fmt(report.revenue.successfulPayments)}</strong> successful</span><span><strong className="text-white">{fmt(report.revenue.failedPayments)}</strong> unsuccessful</span></div>}
        </section>
      </div>

    </div>
  );
};

export default AdminDashboard;
