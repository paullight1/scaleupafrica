import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@shared/lib/utils";

export type StudioTone = "orange" | "cobalt" | "lime" | "navy";

const STUDIO_TONES: Record<StudioTone, { card: string; icon: string }> = {
  cobalt: { card: "border-[#dce8fa] bg-[#eef5ff]", icon: "text-[#4f7fc9]" },
  lime: { card: "border-[#d8eadf] bg-[#eef8f1]", icon: "text-[#4a9b6d]" },
  orange: { card: "border-[#f2ded2] bg-[#fff3ec]", icon: "text-[#d98255]" },
  navy: { card: "border-[#eee4bb] bg-[#fff9df]", icon: "text-[#b88a22]" },
};

export interface StudioMetricItem {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: LucideIcon;
  tone?: StudioTone;
  onClick?: () => void;
  to?: string;
  actionLabel?: string;
}

export function StudioMetricStrip({ items, label = "Page summary", className }: {
  items: StudioMetricItem[];
  label?: string;
  className?: string;
}) {
  return (
    <section aria-label={label} className={cn("studio-metric-grid grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4", className)}>
      {items.map(({ label, value, hint, icon: Icon, tone = "cobalt", to, onClick, actionLabel }) => (
        <article
          key={label}
          className={cn(
            "relative isolate flex min-w-0 flex-col overflow-hidden rounded-xl border p-3.5 shadow-soft sm:p-5",
            (to || onClick) && "transition-shadow hover:shadow-medium focus-within:ring-2 focus-within:ring-ring",
            STUDIO_TONES[tone].card,
          )}
        >
          <Icon className={cn("pointer-events-none absolute -bottom-3 -right-3 -z-10 h-16 w-16 stroke-[1.25] opacity-[0.14] sm:h-24 sm:w-24", STUDIO_TONES[tone].icon)} aria-hidden="true" />
          <span className="text-sm font-medium leading-snug text-navy">{label}</span>
          <span className="mt-1.5 break-words font-display text-2xl font-semibold leading-tight tracking-tight text-navy tabular-nums sm:text-3xl">{value}</span>
          {hint && <span className="mt-auto pt-2 text-xs leading-snug text-navy-light">{hint}</span>}
          {to && <Link to={to} className="absolute inset-0 rounded-xl" aria-label={actionLabel ?? label} />}
          {onClick && !to && <button type="button" onClick={onClick} className="absolute inset-0 rounded-xl" aria-label={actionLabel ?? label} />}
        </article>
      ))}
    </section>
  );
}

export default StudioMetricStrip;
