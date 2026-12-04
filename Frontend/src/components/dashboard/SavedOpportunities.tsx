import { ErrorState } from "@shared/components/common/ErrorState";
import { CardSkeleton } from "@shared/components/common/LoadingState";
import { OpportunityRow } from "./OpportunityRow";
import { useSavedMap } from "./useSavedMap";

export function SavedOpportunities() {
  const { query, toggle, pending } = useSavedMap();
  const saved = (query.data ?? []).flatMap((row) => row.funding_opportunities ? [row.funding_opportunities] : []);

  return (
    <section id="saved-opportunities" aria-labelledby="saved-heading" className="scroll-mt-20 space-y-4">
      <h2 id="saved-heading" className="font-display text-xl font-semibold text-ink-strong">
        Dashboard bookmarks
      </h2>

      {query.isPending ? <CardSkeleton lines={2} /> : query.isError ? (
        <ErrorState compact title="Couldn't load saved opportunities" onRetry={() => query.refetch()} />
      ) : saved.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {query.data?.length ? "Your saved listings are currently unavailable." : "Bookmark an opportunity on your dashboard to find it here."}
        </p>
      ) : (
        <div className="space-y-3">
          {saved.map((opportunity) => (
            <OpportunityRow
              key={opportunity.id}
              opportunity={opportunity}
              saved
              onToggleSave={() => toggle(opportunity.id)}
              savePending={pending}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default SavedOpportunities;
