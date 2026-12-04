import { useState } from "react";
import { Button } from "@shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@shared/components/ui/dialog";
import { Checkbox } from "@shared/components/ui/checkbox";
import { ArrowRight, AlertTriangle, ShieldAlert } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { usePaystackCheckout } from "@/lib/paystack";
import { isPlanCode, type PlanCode } from "@/lib/billing";
import { CouponRedeemCard } from "@/components/billing/CouponRedeemCard";

interface FundingPaywallProps {
  userEmail?: string;
}

/**
 * Shown when the subscription status is "inactive" (never on a fetch ERROR — that
 * renders ErrorState instead). Owns the fraud-warning + acknowledgement gate
 * before the Paystack hosted checkout begins.
 *
 * The example-opportunity cards that used to sit at the bottom are gone:
 * FundingTeaserPanel renders real currently-open opportunities directly above
 * this surface instead of mixing invented examples with live listings.
 */
export function FundingPaywall({ userEmail }: FundingPaywallProps) {
  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="link" className="min-h-11 px-1">See membership <ArrowRight aria-hidden="true" /></Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain rounded-2xl border-0 p-5 sm:p-7">
        <MembershipNotice userEmail={userEmail} />
      </DialogContent>
    </Dialog>
  );
}

function MembershipNotice({ userEmail }: FundingPaywallProps) {
  const [acknowledged, setAcknowledged] = useState(false);
  const [params] = useSearchParams();
  const { startCheckout, isPending } = usePaystackCheckout();
  const requestedPlan = params.get("plan");
  const planCode: PlanCode = isPlanCode(requestedPlan) ? requestedPlan : "annual";

  return (
    <div>
        <DialogTitle className="pr-7 font-display text-2xl">Funding membership</DialogTitle>
        <DialogDescription className="mt-2 mb-4">Redeem a guest pass or review the notice to continue to checkout.</DialogDescription>

        <div className="mb-6"><CouponRedeemCard /></div>

        <div className="mb-6 space-y-3 rounded-xl bg-primary/5 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-primary-dark" aria-hidden="true" />
            <div className="space-y-2 text-sm text-foreground/80">
              <p>
                Check eligibility, deadlines and current availability on the funder’s own site.
              </p>
              <p className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary-dark" aria-hidden="true" />
                <span>
                  <strong>Fraud warning:</strong> <strong>Never pay a fee to apply for or receive a grant</strong>.
                </span>
              </p>
            </div>
          </div>
          <label className="flex cursor-pointer items-start gap-3 pt-2">
            <Checkbox
              checked={acknowledged}
              onCheckedChange={(v) => setAcknowledged(v === true)}
              className="mt-0.5"
              aria-label="I acknowledge the funding notice"
            />
            <span className="text-sm text-foreground/80">
              I understand results may vary by cycle, I will do my own due diligence, and I will never pay to apply
              for or receive a grant.
            </span>
          </label>
        </div>

        <div className="text-center">
          <Button
            size="lg"
            disabled={!acknowledged || isPending}
            onClick={() => startCheckout({ plan_code: planCode, next: "/dashboard/funding?plan=" + planCode })}
          >
            {isPending ? "Starting checkout…" : "Continue to checkout"}
          </Button>
        </div>
        {userEmail && (
          <p className="mt-6 text-center text-xs text-muted-foreground">Signed in as {userEmail}</p>
        )}
    </div>
  );
}

export default FundingPaywall;
