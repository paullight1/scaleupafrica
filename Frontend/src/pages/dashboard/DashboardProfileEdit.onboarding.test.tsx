import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { OnboardingCard } from "@/components/dashboard/OnboardingCard";
import { onboardingState } from "@/lib/dashboard/onboarding";
import type { Profile } from "@/lib/dashboard/types";
import DashboardProfileEdit from "./DashboardProfileEdit";

const save = vi.hoisted(() => vi.fn().mockResolvedValue({ slug: "test-farm" }));
vi.mock("@shared/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "test-member" } }) }));
vi.mock("@/hooks/queries/directory", () => ({
  useOwnProfile: () => ({ isSuccess: true, data: null }),
  useSaveProfile: () => ({ mutateAsync: save, isPending: false }),
}));

it("advances the real profile wizard and derives the next checklist step from its saved fields", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route path="/dashboard" element={<OnboardingCard state={onboardingState(null)} />} />
          <Route path="/dashboard/profile/edit" element={<DashboardProfileEdit />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
  fireEvent.click(screen.getByRole("link", { name: "Start" }));
  fireEvent.change(screen.getByLabelText("Business name *"), { target: { value: "Test Farm" } });
  fireEvent.change(screen.getByLabelText("Country *"), { target: { value: "Kenya" } });
  const sector = screen.getByLabelText<HTMLSelectElement>("Sector / industry *");
  fireEvent.change(sector, { target: { value: sector.options[1].value } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  fireEvent.change(await screen.findByLabelText("About the business"), { target: { value: "Solar irrigation for small farms." } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  const keywords = await screen.findByLabelText("Keywords");
  for (const keyword of ["agriculture", "solar", "irrigation"]) {
    fireEvent.change(keywords, { target: { value: keyword } });
    fireEvent.keyDown(keywords, { key: "Enter" });
  }
  fireEvent.click(screen.getByRole("button", { name: "Publish my profile" }));
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  const payload = save.mock.calls[0][0] as Profile;
  expect(payload).toMatchObject({ founding_year: null, funding_target_usd: null });
  expect(payload.keywords).toEqual(["agriculture", "solar", "irrigation"]);
  expect(onboardingState(payload)).toMatchObject({ doneCount: 4, total: 5, next: { key: "logo" } });
});
