import { Link } from "react-router-dom";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@shared/components/ui/carousel";
import type { FeedItem } from "@/hooks/queries/funding";
import { OpportunityIcon } from "./OpportunityIcon";

export function MoreOpportunities({ items }: { items: FeedItem[] }) {
  if (!items.length) return null;
  const controlClass = "static size-11 translate-y-0";
  return (
    <Carousel aria-label="More opportunities" className="min-w-0 pt-4" opts={{ align: "start" }}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold text-ink-strong">More opportunities</h2>
        {items.length > 1 && <div className="flex shrink-0 gap-1">
          <CarouselPrevious aria-label="Previous opportunity" variant="ghost" className={controlClass} />
          <CarouselNext aria-label="Next opportunity" variant="ghost" className={controlClass} />
        </div>}
      </div>
      <CarouselContent className="-ml-3 touch-pan-y">
        {items.map((item) => (
          <CarouselItem key={item.id} className="basis-[84%] pl-3 sm:basis-1/2">
            <Link to={`/dashboard/funding/${encodeURIComponent(item.id)}`}
              className="flex h-full items-start gap-3 rounded-2xl bg-card p-4 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
              <OpportunityIcon id={item.id} title={item.title} type={item.type} tags={item.tags} imageUrl={item.details?.thumbnail_url} />
              <div className="min-w-0">
                <h3 className="break-words font-display text-base font-semibold leading-snug text-ink-strong">{item.title}</h3>
                {item.funder && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.funder}</p>}
              </div>
            </Link>
          </CarouselItem>
        ))}
      </CarouselContent>
    </Carousel>
  );
}
