import { Skeleton } from "@shared/components/ui/skeleton";
import { cn } from "@shared/lib/utils";

/** Matches the OpportunityCard layout. No shimmer under prefers-reduced-motion. */
function Bone({ className }: { className?: string }) {
  return <Skeleton className={cn("motion-reduce:animate-none", className)} />;
}

export function OpportunityCardSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-card p-4 shadow-soft sm:px-4">
      <Bone className="h-24 w-24 shrink-0 sm:h-28 sm:w-36 rounded-xl" />
      <div className="min-w-0 flex-1 space-y-2">
        <Bone className="h-4 w-4/5" />
        <Bone className="h-3 w-1/2" />
        <Bone className="h-3 w-3/4" />
      </div>
    </div>
  );
}

export function OpportunityCardSkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="grid gap-2">
      <span className="sr-only">Curating funding opportunities…</span>
      {Array.from({ length: count }).map((_, i) => (
        <OpportunityCardSkeleton key={i} />
      ))}
    </div>
  );
}

export default OpportunityCardSkeleton;
