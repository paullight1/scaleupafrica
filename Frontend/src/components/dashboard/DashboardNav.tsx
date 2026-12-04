import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@shared/lib/utils";
import { DASHBOARD_NAV } from "./navItems";

export function DashboardNav() {
  const { pathname } = useLocation();
  return (
    <aside className="member-dock fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card shadow-[0_-4px_20px_rgba(18,40,65,0.06)] lg:sticky lg:inset-x-auto lg:top-24 lg:bottom-auto lg:z-auto lg:min-w-0 lg:border-0 lg:bg-transparent lg:shadow-none">
      <nav aria-label="Dashboard sections" className="mx-auto max-w-xl px-2 lg:rounded-xl lg:bg-card lg:p-2">
        <p className="hidden px-3 pb-2 pt-3 text-xs font-semibold text-muted-foreground lg:block">My dashboard</p>
        <div className="grid grid-cols-3 gap-0.5 lg:grid-cols-1 lg:gap-1">
          {DASHBOARD_NAV.map(({ to, end, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={end && pathname === to + "/" ? pathname : to}
              end={end}
              className={({ isActive }) => cn(
                "group flex h-16 flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-lg px-1 text-xs font-medium transition-colors active:bg-secondary focus-visible:ring-2 focus-visible:ring-ring lg:h-11 lg:flex-row lg:justify-start lg:gap-2 lg:px-3 lg:text-sm",
                isActive ? "text-navy dark:text-white lg:bg-navy lg:text-white" : "text-foreground hover:bg-secondary",
              )}
            >
              <span className="flex h-7 w-12 items-center justify-center rounded-full group-aria-[current=page]:bg-[#ffe5d3] group-aria-[current=page]:text-[#8c3917] lg:h-auto lg:w-auto lg:group-aria-[current=page]:bg-transparent lg:group-aria-[current=page]:text-white"><Icon className="h-5 w-5 lg:h-4 lg:w-4" aria-hidden="true" /></span>
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </aside>
  );
}

export default DashboardNav;
