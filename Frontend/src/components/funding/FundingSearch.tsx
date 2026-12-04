import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { EmptyState } from "@shared/components/common/EmptyState";
import { ErrorState } from "@shared/components/common/ErrorState";
import { isStatusFresh } from "@shared/lib/fundingStatus";
import { trackEvent } from "@shared/lib/analytics";
import { OpportunityCard } from "@/components/funding/OpportunityCard";
import { OpportunityCardSkeletonList } from "@/components/funding/OpportunityCardSkeleton";
import {
  useFundingProfile,
  useFundingResult,
  useGenerateFunding,
  buildKeywordChips,
  fundingErrorMessage,
  FundingError,
} from "@/hooks/queries/funding";
import type { ApplicationStatus, Opportunity } from "@/lib/fundingSchema";
import { Search } from "lucide-react";

function relativeTime(iso:string):string{const then=new Date(iso).getTime();if(Number.isNaN(then))return"";const secs=Math.round((Date.now()-then)/1000);if(secs<60)return"just now";const mins=Math.round(secs/60);if(mins<60)return`${mins} minute${mins===1?"":"s"} ago`;const hrs=Math.round(mins/60);if(hrs<24)return`${hrs} hour${hrs===1?"":"s"} ago`;const days=Math.round(hrs/24);return`${days} day${days===1?"":"s"} ago`;}
function withConservativeTrust(opportunity:Opportunity):Opportunity{if(opportunity.discovery_source)return opportunity;return{...opportunity,discovery_source:"ai_assisted",verification_status:"unverified",source_checked_at:undefined,application_status:"unknown",status_checked_at:undefined,application_url:null,deadline_at:undefined,deadline_status:"unknown"};}
function normalizedStatus(value:Opportunity["application_status"]):ApplicationStatus{return value==="open"||value==="closing_soon"||value==="rolling"||value==="upcoming"||value==="closed"||value==="paused"?value:"unknown";}
function isVerifiedCurrent(opportunity:Opportunity,now=new Date()):boolean{if(opportunity.discovery_source!=="verified_feed"||opportunity.verification_status!=="verified")return false;const status=normalizedStatus(opportunity.application_status);if(status!=="open"&&status!=="closing_soon"&&status!=="rolling")return false;return isStatusFresh(status,opportunity.status_checked_at,now);}

function searchResultId(generatedAt: string, index: number) {
  return `search-${new Date(generatedAt).getTime()}-${index}`;
}

function SearchGroup({ title, description, opportunities, hrefFor }: {
  title: string;
  description: string;
  opportunities: Opportunity[];
  hrefFor: (opportunity: Opportunity) => string;
}) {
  if (!opportunities.length) return null;
  const headingId = `search-group-${title.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <section className="space-y-4" aria-labelledby={headingId}>
      <div><h3 id={headingId} className="font-display text-lg font-semibold text-ink-strong">{title}</h3><p className="mt-1 text-sm text-muted-foreground">{description}</p></div>
      <div className="grid grid-cols-1 gap-2">
        {opportunities.map(opportunity => {
          const href = hrefFor(opportunity);
          return <OpportunityCard key={href} opportunity={opportunity} detailHref={href} />;
        })}
      </div>
    </section>
  );
}

export function SearchOpportunityPage({ resultId, children }: { resultId: string; children?: React.ReactNode }) {
  const query = useFundingResult();
  if (query.isPending) return <OpportunityCardSkeletonList count={1} />;
  if (query.isError) return <ErrorState title="Couldn’t load this search result" onRetry={() => query.refetch()} />;
  const result = query.data;
  const item = result?.opportunities.find((_, i) => searchResultId(result.generatedAt, i) === resultId);
  if (!item) return <EmptyState title="Search result unavailable" description="Run your search again in Funding Radar to see the latest results." />;
  const opportunity = withConservativeTrust(item);
  return <><OpportunityCard opportunity={opportunity} fullPage lastVerifiedAt={opportunity.source_checked_at} statusCheckedAt={opportunity.status_checked_at} matchReasons={opportunity.match_reasons} />{children}</>;
}

export function FundingSearch({ publishedIdFor }: { publishedIdFor?: (item: Opportunity) => string | undefined } = {}){
  const inputId=useId();const[keywords,setKeywords]=useState("");const[elapsed,setElapsed]=useState(0);
  const{data:profile}=useFundingProfile();const chips=useMemo(()=>buildKeywordChips(profile),[profile]);
  const{data:result}=useFundingResult();const generate=useGenerateFunding();const lastKeywords=useRef("");const lastTrackedGeneration=useRef("");
  useEffect(()=>{if(!generate.isPending){setElapsed(0);return;}const start=Date.now();const id=setInterval(()=>setElapsed(Math.floor((Date.now()-start)/1000)),1000);return()=>clearInterval(id);},[generate.isPending]);
  const runSearch=(raw:string)=>{if(generate.isPending)return;lastKeywords.current=raw;generate.mutate(raw);};
  const opps=useMemo(()=>(result?.opportunities??[]).map(withConservativeTrust),[result?.opportunities]);
  const groups=useMemo(()=>{const current:Opportunity[]=[],otherCresciva:Opportunity[]=[],ai:Opportunity[]=[];const now=new Date();for(const opportunity of opps){if(opportunity.discovery_source==="ai_assisted"){ai.push(opportunity);}else if(isVerifiedCurrent(opportunity,now)){current.push(opportunity);}else{otherCresciva.push(opportunity);}}return{current,otherCresciva,ai};},[opps]);
  const hrefFor = (opportunity: Opportunity) => {
    const publishedId = opportunity.discovery_source === "verified_feed" ? publishedIdFor?.(opportunity) : undefined;
    const id = publishedId ?? searchResultId(result!.generatedAt, opps.indexOf(opportunity));
    return `/dashboard/funding/${encodeURIComponent(id)}`;
  };
  const verifiedCount=opps.filter((opportunity)=>opportunity.discovery_source==="verified_feed"&&opportunity.verification_status==="verified").length;
  const aiCount=groups.ai.length;
  const currentCount=groups.current.length;
  const otherCrescivaCount=groups.otherCresciva.length;
  useEffect(()=>{if(!generate.isSuccess||!result?.generatedAt)return;if(lastTrackedGeneration.current===result.generatedAt)return;lastTrackedGeneration.current=result.generatedAt;void trackEvent("funding_search",{entityType:"funding_search",metadata:{result_count:opps.length,verified_current_count:currentCount,other_curated_count:otherCrescivaCount,verified_count:verifiedCount,ai_count:aiCount,cached:result.cached}});},[aiCount,currentCount,generate.isSuccess,opps.length,otherCrescivaCount,result?.cached,result?.generatedAt,verifiedCount]);
  const errorMessage=generate.error instanceof FundingError?generate.error.message:generate.isError?fundingErrorMessage("unknown"):"";
  return <div className="space-y-8">
    <div><label htmlFor={inputId} className="mb-2 block text-sm font-semibold text-ink-strong">What kind of opportunity are you looking for?</label><div className="flex flex-col gap-3 sm:flex-row"><Input id={inputId} value={keywords} onChange={(e)=>setKeywords(e.target.value)} onKeyDown={(e)=>e.key==="Enter"&&runSearch(keywords)} placeholder="e.g. climate grant for Nigerian agritech expansion" maxLength={200} className="h-12"/><Button size="lg" onClick={()=>runSearch(keywords)} disabled={generate.isPending}>{generate.isPending?"Searching…":<><Search className="mr-2 h-4 w-4" aria-hidden="true"/>Find opportunities</>}</Button></div><div className="mt-3 flex flex-wrap gap-2" aria-label="Suggested searches">{chips.map((chip)=><button key={chip} type="button" onClick={()=>setKeywords(chip)} className="min-h-[44px] rounded-full border border-border bg-secondary px-4 py-1.5 text-sm text-secondary-foreground transition-colors hover:border-primary/40 hover:bg-primary/10">{chip}</button>)}</div></div>
    <div aria-live="polite" className="min-h-[1.25rem] text-sm text-muted-foreground">{generate.isPending?(elapsed>=45?<span>Still searching — verified matches will be shown even if AI discovery takes longer.</span>:<span><strong className="text-ink-strong">Matching your request</strong> against Cresciva's funding intelligence…</span>):opps.length>0&&!generate.isError?<span>{opps.length} {opps.length===1?"result":"results"} · {groups.current.length} verified current · {groups.otherCresciva.length} other Cresciva · {aiCount} AI {aiCount===1?"discovery":"discoveries"}</span>:null}</div>
    {generate.isPending?<OpportunityCardSkeletonList count={3}/>:generate.isError?<ErrorState title="We couldn't complete that search" message={errorMessage} onRetry={()=>runSearch(lastKeywords.current||keywords)}/>:opps.length>0?<div className="space-y-8">{result?.generatedAt&&<div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground"><span>Results prepared {relativeTime(result.generatedAt)}{result.cached?" · saved result":""}</span><Button variant="outline" size="sm" onClick={()=>runSearch(keywords||result.keywordsRaw)}>Search again</Button></div>}<SearchGroup title="Verified current matches" description="Source-verified Cresciva records with a fresh open, closing-soon or rolling current cycle. Search results remain exploratory until your eligibility profile is applied in Funding Radar." opportunities={groups.current} hrefFor={hrefFor}/><SearchGroup title="Other Cresciva records" description="Curated Cresciva records outside the verified-current class. Each card keeps its own verified, stale or unverified source label visible." opportunities={groups.otherCresciva} hrefFor={hrefFor}/><SearchGroup title="AI discoveries" description="Long-tail candidates discovered with AI. Cresciva has not verified these records or their current application cycle." opportunities={groups.ai} hrefFor={hrefFor}/></div>:result?<EmptyState variant="search" title="No reliable matches for that search" description="Try broader terms or one of the suggestions above. Cresciva will not pad the list with uncertain opportunities."/>:<EmptyState variant="search" title="Explore funding opportunities" description="Enter a request or tap a suggestion. Cresciva searches verified opportunities first and uses AI only for long-tail discovery."/>}
  </div>;
}
export default FundingSearch;
