import { useState } from "react";
import thumbnails from "@/lib/funding/thumbnail-index.json";
import { OpportunityArtwork } from "./OpportunityArtwork";

const assets: Record<string, string> = thumbnails;
type ThumbnailProps = {
  id?: string;
  title: string;
  type?: string | null;
  tags?: string[] | null;
  imageUrl?: unknown;
  large?: boolean;
};

export function OpportunityIcon({ id, title, type, tags, imageUrl, large = false }: ThumbnailProps) {
  const [failed, setFailed] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<string>();
  const cached = id && assets[id];
  const indexed = cached?.startsWith("https://") ? cached : cached && `/funding-thumbnails/${cached}`;
  const supplied = typeof imageUrl === "string" && /^https:\/\/[^/]+\//i.test(imageUrl) ? imageUrl : undefined;
  const src = [indexed, supplied].find(url => url && !failed.includes(url));
  const size = large ? "h-24 w-24 sm:h-28 sm:w-36" : "h-12 w-12";
  const frame = `${size} shrink-0 rounded-xl`;
  return (
    <span aria-hidden="true" className={`relative block overflow-hidden bg-surface-subtle ${frame}`}>
      {(!src || loaded !== src) && <OpportunityArtwork title={title} keywords={[type, ...(tags ?? [])].join(" ")} identity={id || title} className="absolute inset-0 size-full" />}
      {src && <img key={src} src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
        onLoad={() => setLoaded(src)} onError={() => setFailed(previous => [...previous, src])}
        className={`absolute inset-0 size-full object-contain ${loaded === src ? "opacity-100" : "opacity-0"}`} />}
    </span>
  );
}
