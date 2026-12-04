import { useEffect, type ReactNode } from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import { ArrowLeft, Bell, Bookmark, ChevronRight, CreditCard, Database, ShieldCheck, Store } from "lucide-react";
import { PageHeader } from "@shared/components/common/PageHeader";
import BillingPanel from "@/components/billing/BillingPanel";
import { SecurityCard } from "@/components/dashboard/SecurityCard";
import { MfaCard } from "@/components/dashboard/MfaCard";
import { NotificationPrefsCard } from "@/components/dashboard/NotificationPrefsCard";
import { FundingNotificationPreferences } from "@/components/funding/FundingNotificationPreferences";
import { DataRightsCard } from "@/components/dashboard/DataRightsCard";
import { SavedOpportunities } from "@/components/dashboard/SavedOpportunities";
import { SignOutCard } from "@/components/dashboard/SignOutCard";
import {
  DASHBOARD_ACCOUNT, DASHBOARD_DATA, DASHBOARD_MEMBERSHIP,
  DASHBOARD_NOTIFICATIONS, DASHBOARD_PROFILE, DASHBOARD_SECURITY,
} from "@/lib/dashboard/routes";

const menuGroups = [
  { title: "Your account", items: [
    { label: "My profile", detail: "Your business in the directory", to: DASHBOARD_PROFILE, icon: Store, tone: "bg-[#fff0e3] text-[#814322]" },
    { label: "Bookmarks", detail: "Funding listings you saved", to: "/dashboard/account/bookmarks", icon: Bookmark, tone: "bg-[#e8effb] text-[#304e75]" },
    { label: "Membership", detail: "Plans, guest passes and payment history", to: DASHBOARD_MEMBERSHIP, icon: CreditCard, tone: "bg-[#e5f2e8] text-[#265039]" },
  ] },
  { title: "Settings", items: [
    { label: "Security", detail: "Password and two-factor authentication", to: DASHBOARD_SECURITY, icon: ShieldCheck, tone: "bg-[#e8effb] text-[#304e75]" },
    { label: "Notifications", detail: "Email preferences and funding alerts", to: DASHBOARD_NOTIFICATIONS, icon: Bell, tone: "bg-[#fff0e3] text-[#814322]" },
    { label: "Data & account", detail: "Export data, close your account or sign out", to: DASHBOARD_DATA, icon: Database, tone: "bg-[#eceafa] text-[#4e4277]" },
  ] },
];

function AccountMenu() {
  useEffect(() => { document.title = "Account menu — Cresciva"; }, []);
  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader title="Account menu" />
      <nav aria-label="Account sections" className="space-y-6">
        {menuGroups.map(({ title, items }) => (
          <section key={title}>
            <h2 className="mb-2 font-display text-base font-semibold text-ink-strong">{title}</h2>
            <ul className="space-y-1 rounded-2xl bg-card p-1.5">
              {items.map(({ label, detail, to, icon: Icon, tone }) => (
                <li key={to}>
                  <Link to={to} className="flex min-h-16 items-center gap-3 rounded-xl px-3 py-3 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon aria-hidden="true" size={19} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ink-strong">{label}</span>
                      <span className="block text-sm leading-snug text-muted-foreground">{detail}</span>
                    </span>
                    <ChevronRight aria-hidden="true" size={17} className="shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </div>
  );
}

function AccountSection({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => { document.title = `${title} — Cresciva`; }, [title]);
  return (
    <div className="space-y-5">
      <header>
        <Link to={DASHBOARD_ACCOUNT} className="inline-flex min-h-11 items-center gap-2 rounded text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft aria-hidden="true" size={16} /> Account menu
        </Link>
        <PageHeader title={title} />
      </header>
      {children}
    </div>
  );
}

export function DashboardAccount() {
  return (
    <Routes>
      <Route index element={<AccountMenu />} />
      <Route path="bookmarks" element={<AccountSection title="Bookmarks"><SavedOpportunities /></AccountSection>} />
      <Route path="membership" element={<AccountSection title="Membership"><BillingPanel showHeader={false} /></AccountSection>} />
      <Route path="security" element={<AccountSection title="Security"><div className="grid gap-4 xl:grid-cols-2"><SecurityCard /><MfaCard /></div></AccountSection>} />
      <Route path="notifications" element={<AccountSection title="Notifications"><div className="grid gap-4 xl:grid-cols-2"><NotificationPrefsCard /><FundingNotificationPreferences /></div></AccountSection>} />
      <Route path="data" element={<AccountSection title="Data & account"><div className="space-y-4"><DataRightsCard /><SignOutCard /></div></AccountSection>} />
      <Route path="*" element={<Navigate to={DASHBOARD_ACCOUNT} replace />} />
    </Routes>
  );
}

export default DashboardAccount;
