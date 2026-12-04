import "./member-navigation.css";
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { SEO } from "@shared/components/common/SEO";
import { LoadingState } from "@shared/components/common/LoadingState";
import { DashboardNav } from "@/components/dashboard/DashboardNav";

const DashboardHome = lazy(() => import("./DashboardHome"));
const DashboardFunding = lazy(() => import("./DashboardFunding"));
const DashboardProfile = lazy(() => import("./DashboardProfile"));
const DashboardAccount = lazy(() => import("./DashboardAccount"));

// The editor pulls in react-hook-form, zod resolvers and the image cropper —
// none of which a returning member who never opens it should have to download.
const DashboardProfileEdit = lazy(() => import("./DashboardProfileEdit"));

export default function Dashboard() {
  return (
    <>
      <SEO title="Dashboard" description="Your Cresciva dashboard." noindex />

      <div className="min-h-[calc(100dvh-4rem)] bg-surface-subtle pb-[var(--member-dock-height,0px)]">
        <div className="mx-auto grid max-w-7xl items-start gap-4 px-4 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:grid-cols-[184px_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:py-8">
          <DashboardNav />

          <div className="min-w-0">
            <Suspense fallback={<LoadingState className="min-h-[40vh]" label="Loading…" />}>
              <Routes>
                <Route index element={<DashboardHome />} />
                <Route path="funding/:opportunityId?" element={<DashboardFunding />} />
                <Route path="profile" element={<DashboardProfile />} />
                <Route path="profile/edit" element={<DashboardProfileEdit />} />
                <Route path="account/*" element={<DashboardAccount />} />

                {/* Retired routes. `replace` so Back doesn't bounce the user
                    straight back into the redirect. */}
                <Route path="activity" element={<Navigate to="/dashboard" replace />} />
                <Route path="billing" element={<Navigate to="/dashboard/account/membership" replace />} />

                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Suspense>
          </div>
        </div>
      </div>
    </>
  );
}
