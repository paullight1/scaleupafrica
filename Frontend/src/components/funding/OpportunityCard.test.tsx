import { Link, MemoryRouter, Route, Routes, useParams } from "react-router-dom";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { OpportunityCard } from "@/components/funding/OpportunityCard";
import { parseOpportunities, type Opportunity } from "@/lib/fundingSchema";

const [opA] = parseOpportunities([{ title: "Alpha Grant", funder: "Alpha Org", url: "https://alpha.example", funder_about: "About Alpha org." }]);
const [opB] = parseOpportunities([{ title: "Beta Grant", funder: "Beta Org", url: "https://beta.example", funder_about: "About Beta org." }]);
const [opNoUrl] = parseOpportunities([{ title: "Gamma Grant", funder: "Gamma Org", url: "javascript:alert(1)", funder_about: "About Gamma org." }]);

function MultiHarness({ opps }: { opps: Opportunity[] }) {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (k: string) => setOpen((prev) => { const next = new Set(prev); if (next.has(k)) next.delete(k); else next.add(k); return next; });
  return <>{opps.map((o) => <OpportunityCard key={o.title} opportunity={o} open={open.has(o.title)} onToggle={() => toggle(o.title)} />)}</>;
}

describe("OpportunityCard", () => {
  it("navigates from a compact listing to its own full page with its official application route", () => {
    function Detail() {
      const { id } = useParams();
      if (id !== "alpha") return null;
      return <><Link to="/dashboard/funding">Funding radar</Link><OpportunityCard opportunity={opA} fullPage verificationStatus="verified" applicationStatus="open" applicationUrl="https://alpha.example/apply" eligibilityStatus="eligible" primaryApplyEligible /></>;
    }
    render(<MemoryRouter initialEntries={["/dashboard/funding"]}><Routes>
      <Route path="/dashboard/funding" element={<OpportunityCard opportunity={opA} detailHref="/dashboard/funding/alpha" />} />
      <Route path="/dashboard/funding/:id" element={<Detail />} />
    </Routes></MemoryRouter>);
    expect(screen.queryByRole("link", { name: /apply on official site/i })).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: "Alpha Grant" }));
    expect(screen.getByRole("heading", { level: 1, name: "Alpha Grant" })).toBeVisible();
    expect(screen.getByRole("link", { name: /apply on official site/i })).toHaveAttribute("href", "https://alpha.example/apply");
    fireEvent.click(screen.getByRole("link", { name: "Funding radar" }));
    expect(screen.getByRole("link", { name: "Alpha Grant" })).toBeVisible();
  });

  it("keeps multiple cards open at once", () => {
    render(<MultiHarness opps={[opA, opB]} />);
    const buttons = screen.getAllByRole("button", { name: /grant/i });
    fireEvent.click(buttons[0]);
    fireEvent.click(buttons[1]);
    expect(screen.getByText("About Alpha org.")).toBeInTheDocument();
    expect(screen.getByText("About Beta org.")).toBeInTheDocument();
  });

  it("renders no official-source link when the url is null", () => {
    render(<OpportunityCard opportunity={opNoUrl} open onToggle={() => {}} />);
    expect(opNoUrl.url).toBeNull();
    expect(screen.queryByRole("link", { name: /official source/i })).toBeNull();
  });

  it("toggles aria-expanded", () => {
    render(<MultiHarness opps={[opA]} />);
    const btn = screen.getByRole("button", { name: "Alpha Grant" });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(btn);
    expect(screen.getByRole("button", { name: "Alpha Grant" })).toHaveAttribute("aria-expanded", "true");
  });

  it("reveals the source and details on expansion and hides them on collapse", () => {
    render(<MultiHarness opps={[{ ...opA, verification_status: "verified" }, opB]} />);
    const trigger = screen.getByRole("button", { name: "Alpha Grant" });
    expect(screen.queryByRole("link")).toBeNull();
    fireEvent.click(trigger);
    expect(screen.getByRole("link", { name: /official source/i })).toHaveAttribute("href", "https://alpha.example/");
    expect(screen.getByRole("button", { name: "Beta Grant" })).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByText("About Alpha org.")).toBeNull();
  });

  it("labels an aggregator discovery as a source listing rather than an official funder", () => {
    render(<OpportunityCard opportunity={{ ...opA, verification_status: "unverified" }} open onToggle={() => {}} verificationStatus="unverified" />);
    expect(screen.getByRole("link", { name: /view source listing/i })).toHaveAttribute("href", "https://alpha.example/");
    expect(screen.queryByRole("link", { name: /official source/i })).toBeNull();
  });

  it("renders match evidence and verified trust state", () => {
    render(<OpportunityCard opportunity={opA} open onToggle={() => {}} matchScore={92} confidenceScore={94} matchReasons={["Nigeria is in the eligible geography.", "Agritech aligns with this program's focus."]} verificationStatus="verified" lastVerifiedAt="2026-08-20T00:00:00Z" />);
    expect(screen.getByText("92% match")).toBeInTheDocument();
    expect(screen.getByText(/verified source/i)).toBeInTheDocument();
    expect(screen.getByText(/why it matches/i)).toBeInTheDocument();
    expect(screen.getByText(/Nigeria is in the eligible geography/i)).toBeInTheDocument();
  });

  it("does not style stale data as verified", () => {
    render(<OpportunityCard opportunity={opA} open onToggle={() => {}} verificationStatus="stale" lastVerifiedAt="2026-01-01T00:00:00Z" />);
    expect(screen.getByText(/source needs recheck/i)).toBeInTheDocument();
    expect(screen.queryByText(/^Verified source$/i)).toBeNull();
  });

  it("shows Apply on official site only for a trusted fresh open eligible recommendation", () => {
    render(<OpportunityCard opportunity={opA} open onToggle={() => {}} verificationStatus="verified" applicationStatus="open" statusCheckedAt="2026-08-22T10:00:00Z" applicationUrl="https://alpha.example/apply" primaryApplyEligible eligibilityStatus="eligible" />);
    expect(screen.getByText(/^Open now$/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /apply on official site/i })).toHaveAttribute("href", "https://alpha.example/apply");
  });

  it("never shows the application CTA for closed or unknown status", () => {
    const { rerender } = render(<OpportunityCard opportunity={opA} open onToggle={() => {}} verificationStatus="verified" applicationStatus="closed" applicationUrl="https://alpha.example/apply" primaryApplyEligible={false} eligibilityStatus="eligible" />);
    expect(screen.getByText(/^Closed$/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /apply on official site/i })).toBeNull();
    rerender(<OpportunityCard opportunity={opA} open onToggle={() => {}} verificationStatus="verified" applicationStatus="unknown" applicationUrl="https://alpha.example/apply" primaryApplyEligible={false} eligibilityStatus="eligible" />);
    expect(screen.getByText(/current status unconfirmed/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /apply on official site/i })).toBeNull();
  });

  it("never enables the application CTA when hard eligibility has not passed", () => {
    render(<OpportunityCard opportunity={opA} open onToggle={() => {}} verificationStatus="verified" applicationStatus="open" statusCheckedAt="2026-08-22T10:00:00Z" applicationUrl="https://alpha.example/apply" primaryApplyEligible eligibilityStatus="insufficient_information" />);
    expect(screen.queryByRole("link", { name: /apply on official site/i })).toBeNull();
  });

  it("labels AI-assisted results unknown even if model data tries to claim open", () => {
    const [ai] = parseOpportunities([{ title: "AI Candidate", funder: "Possible Funder", url: "https://possible.example", discovery_source: "ai_assisted", verification_status: "unverified", application_status: "open", application_url: "https://possible.example/apply" }]);
    render(<OpportunityCard opportunity={ai} open onToggle={() => {}} applicationStatus="open" applicationUrl="https://possible.example/apply" primaryApplyEligible eligibilityStatus="eligible" />);
    expect(screen.getByText(/AI discovery · unverified/i)).toBeInTheDocument();
    expect(screen.getByText(/current status unconfirmed/i)).toBeInTheDocument();
    expect(screen.queryByText(/^Open now$/i)).toBeNull();
    expect(screen.queryByRole("link", { name: /apply on official site/i })).toBeNull();
  });

  it("shows a deadline as confirmed only when current-cycle deadline provenance is confirmed", () => {
    const { rerender } = render(<OpportunityCard opportunity={opA} open onToggle={() => {}} deadlineStatus="confirmed" deadlineAt="2026-09-15T23:59:59Z" />);
    expect(screen.getByText(/confirmed deadline/i)).toBeInTheDocument();
    rerender(<OpportunityCard opportunity={opA} open onToggle={() => {}} deadlineStatus="unknown" deadlineAt="2026-09-15T23:59:59Z" />);
    expect(screen.queryByText(/confirmed deadline/i)).toBeNull();
  });

  it("shows the confirmed source deadline without inventing a time or timezone", () => {
    const opportunity = { ...opA, deadline: "16 November 2026 (closing time and timezone not stated)" };
    const { rerender } = render(<OpportunityCard opportunity={opportunity} open onToggle={() => {}} deadlineStatus="confirmed" />);
    expect(screen.getByText("Confirmed deadline: 16 November 2026 (closing time and timezone not stated)")).toBeInTheDocument();
    rerender(<OpportunityCard opportunity={opportunity} open onToggle={() => {}} deadlineStatus="unknown" />);
    expect(screen.queryByText(/confirmed deadline/i)).toBeNull();
  });
});
