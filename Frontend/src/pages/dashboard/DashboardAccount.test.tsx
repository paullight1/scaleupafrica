// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { DashboardAccount } from "./DashboardAccount";

vi.mock("@/components/billing/BillingPanel", () => ({ default: () => <div>Billing panel</div> }));
vi.mock("@/components/dashboard/SecurityCard", () => ({ SecurityCard: () => <div>Security card</div> }));
vi.mock("@/components/dashboard/MfaCard", () => ({ MfaCard: () => <div>MFA card</div> }));
vi.mock("@/components/dashboard/NotificationPrefsCard", () => ({ NotificationPrefsCard: () => <div>General email preferences</div> }));
vi.mock("@/components/funding/FundingNotificationPreferences", () => ({ FundingNotificationPreferences: () => <div>Granular funding alerts</div> }));
vi.mock("@/components/dashboard/DataRightsCard", () => ({ DataRightsCard: () => <div>Data rights</div> }));
vi.mock("@/components/dashboard/SignOutCard", () => ({ SignOutCard: () => <div>Sign out</div> }));

function renderAccount(path = "/dashboard/account") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/dashboard/account/*" element={<DashboardAccount />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("DashboardAccount", () => {
  it("opens the account menu without mounting any settings or billing panels", () => {
    renderAccount();
    expect(screen.getByRole("navigation", { name: "Account sections" })).toBeVisible();
    expect(screen.getByRole("link", { name: /my profile/i })).toHaveAttribute("href", "/dashboard/profile");
    expect(screen.queryByText("Billing panel")).not.toBeInTheDocument();
  });

  it.each([
    ["Membership", "Billing panel"],
    ["Security", "MFA card"],
    ["Notifications", "Granular funding alerts"],
    ["Data & account", "Sign out"],
  ])("opens %s from the menu and returns to it", (name, panel) => {
    renderAccount();
    fireEvent.click(screen.getByRole("link", { name: new RegExp(name, "i") }));
    expect(screen.getByText(panel)).toBeVisible();
    fireEvent.click(screen.getByRole("link", { name: "Account menu" }));
    expect(screen.getByRole("heading", { name: "Account menu" })).toBeVisible();
    expect(screen.queryByText(panel)).not.toBeInTheDocument();
  });

  it("keeps existing direct membership links working", () => {
    renderAccount("/dashboard/account/membership");
    expect(screen.getByText("Billing panel")).toBeVisible();
    expect(screen.getByRole("link", { name: "Account menu" })).toHaveAttribute("href", "/dashboard/account");
  });
});
