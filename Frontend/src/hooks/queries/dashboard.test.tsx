// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { useFundingFeed as useDashboardFeed, useFundingTeaser } from "./dashboard";
import { useFundingFeed as useRadarFeed } from "./funding";

const api = vi.hoisted(() => ({ enabled: false, list: vi.fn() }));
vi.mock("@/lib/api/funding", () => ({ listCuratedFunding: api.list }));

const db = vi.hoisted(() => {
  const client: { rpc?: ReturnType<typeof vi.fn> } = {};
  client.rpc = vi.fn(function (this: unknown) {
    if (this !== client) throw new Error("rpc lost its Supabase client context");
    return Promise.resolve({
      data: [
        {
          id: "opp-1",
          title: "Growth Fund",
          funder: "Cresciva Foundation",
          type: "grant",
          deadline: null,
          total_published: 7,
        },
      ],
      error: null,
    });
  });
  return { client };
});

vi.mock("@shared/integrations/supabase/client", () => ({ supabase: db.client }));
vi.mock("@shared/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));
vi.mock("@/lib/api/flags", () => ({ useApiFor: () => api.enabled }));

describe("useFundingTeaser", () => {
  it("calls the teaser RPC with its Supabase client context intact", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useFundingTeaser(true), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({
      items: [
        {
          id: "opp-1",
          title: "Growth Fund",
          funder: "Cresciva Foundation",
          type: "grant",
          deadline: null,
        },
      ],
      totalPublished: 7,
    });
  });
});


it("keeps dashboard rows and normalized radar items distinct across a route change", async () => {
  api.enabled = true;
  const eligibility = "Applicants must be locally registered. ".repeat(12).trim();
  const amount = "Small organisations may apply for up to USD 25,000 over two years including travel and accessibility expenses.";
  api.list.mockResolvedValue([{
    id: "g1", title: "Test grant", funder: "Example Funder", url: "https://example.org/list",
    amount, eligibility, sourceUrl: "https://example.org/call", applicationUrl: "https://example.org/apply",
    details: { past_recipients: null, important_notes: "Send the annex with your application." },
    verificationStatus: "verified", lastVerifiedAt: new Date().toISOString(), countryFocus: ["Nigeria"],
    applicationStatus: "open", statusCheckedAt: new Date().toISOString(),
  }]);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  try {
    const home = renderHook(() => useDashboardFeed(true), { wrapper });
    await waitFor(() => expect(home.result.current.isSuccess).toBe(true));
    expect(home.result.current.data?.[0].application_url).toBe("https://example.org/apply");
    home.unmount();
    const radar = renderHook(() => useRadarFeed(), { wrapper });
    await waitFor(() => expect(radar.result.current.isSuccess).toBe(true));
    expect(radar.result.current.data?.[0].sourceUrl).toBe("https://example.org/call");
    expect(radar.result.current.data?.[0].applicationStatus).toBe("open");
    expect(radar.result.current.data?.[0]).toMatchObject({ amount, eligibility, important_notes: "Send the annex with your application." });
  } finally {
    api.enabled = false;
    client.clear();
  }
});
