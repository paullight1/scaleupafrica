import { useRef, type KeyboardEvent } from "react";
import { fundingSurfaceCounts, type FundingRadarTabItem, type FundingRadarView } from "./fundingRadarTabs.utils";

const TABS: Array<{ id: FundingRadarView; label: string }> = [
  { id: "all", label: "All listings" },
  { id: "open_for_you", label: "Open for you" },
  { id: "closing_soon", label: "Closing soon" },
  { id: "watchlist", label: "Watchlist" },
  { id: "explore", label: "Explore" },
  { id: "tracker", label: "My tracker" },
];

export function FundingRadarTabs({
  items,
  active,
  onChange,
}: {
  items: FundingRadarTabItem[];
  active: FundingRadarView;
  onChange: (surface: FundingRadarView) => void;
}) {
  const counts = { all: items.filter((item) => item.gate.discoverySource !== "ai_assisted").length, ...fundingSurfaceCounts(items), tracker: items.filter((item) => item.tracked).length };
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const destinations: Record<string, number> = {
      ArrowRight: (index + 1) % TABS.length,
      ArrowLeft: (index + TABS.length - 1) % TABS.length,
      Home: 0, End: TABS.length - 1,
    };
    const next = destinations[event.key];
    if (next === undefined) return;
    event.preventDefault();
    buttons.current[next]?.focus();
    onChange(TABS[next].id);
  }
  return (
    <div
      role="tablist"
      aria-label="Funding Radar views"
      className="grid grid-cols-2 gap-1 rounded-xl bg-card p-1.5 shadow-soft sm:grid-cols-3"
    >
      {TABS.map((tab, index) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          id={`funding-tab-${tab.id}`}
          aria-controls="funding-view"
          ref={(element) => { buttons.current[index] = element; }}
          onKeyDown={(event) => moveFocus(event, index)}
          aria-selected={active === tab.id}
          tabIndex={active === tab.id ? 0 : -1}
          onClick={() => onChange(tab.id)}
          className={`flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 py-2 text-sm font-medium transition-colors ${
            active === tab.id
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
          }`}
        >
          {tab.label} <span className="rounded bg-navy/10 px-1.5 text-xs tabular-nums">{counts[tab.id]}</span>
        </button>
      ))}
    </div>
  );
}
