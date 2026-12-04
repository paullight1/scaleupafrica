import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@shared/lib/utils";
import { DASHBOARD_NAV } from "./navItems";

export function DashboardNav() {
  const { pathname } = useLocation();
  return (
    <aside className="min-w-0 lg:sticky lg:top-24">
      <nav aria-label="Dashboard sections" className="rounded-xl border border-border bg-card p-1 shadow-soft lg:p-2">
        <p className="hidden px-3 pb-2 pt-3 text-xs font-semibold text-muted-foreground lg:block">My dashboard</p>
        <div className="grid grid-cols-4 gap-0.5 lg:grid-cols-1 lg:gap-1">
          {DASHBOARD_NAV.map(({ to, end, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={end && pathname === to + "/" ? pathname : to}
              end={end}
              className={({ isActive }) => cn(
                "flex min-h-11 flex-col items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1 py-1.5 text-xs font-medium transition-colors min-[480px]:flex-row min-[540px]:gap-2 min-[540px]:text-sm lg:justify-start lg:px-3",
                isActive ? "bg-navy text-white" : "text-foreground hover:bg-secondary",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </aside>
  );
}

export default DashboardNav;
