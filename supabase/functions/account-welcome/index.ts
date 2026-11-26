import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { loadEmailConfig, normalizeEmail } from "../_shared/email/config.ts";
import { dispatch } from "../_shared/email/dispatch.ts";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const config = loadEmailConfig(Deno.env.toObject());
const headers = { ...corsHeaders, "Content-Type": "application/json" };

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers });
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers });

  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return Response.json({ error: "Authentication required" }, { status: 401, headers });

  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user) {
    return Response.json({ error: "Authentication required" }, { status: 401, headers });
  }

  const email = normalizeEmail(user.email);
  if (!user.email_confirmed_at || !email || user.is_anonymous) return Response.json({ ok: true }, { headers });

  const now = new Date();
  const leaseUntil = new Date(now.getTime() + 120_000).toISOString();
  const claim = await admin.from("account_welcome_emails")
    .update({ lease_until: leaseUntil })
    .eq("user_id", user.id)
    .is("sent_at", null)
    .or(`lease_until.is.null,lease_until.lte.${now.toISOString()}`)
    .select("user_id")
    .maybeSingle();
  if (claim.error) return unavailable(claim.error.message);
  if (!claim.data) return Response.json({ ok: true }, { headers });

  const release = async () => {
    const { error } = await admin.from("account_welcome_emails")
      .update({ lease_until: null }).eq("user_id", user.id).eq("lease_until", leaseUntil);
    if (error) console.error("Could not release welcome email lease", error.message);
  };

  try {
    const offer = await admin.from("membership_coupons")
      .select("code, expires_at")
      .eq("code", "WELCOME7")
      .eq("active", true)
      .is("max_redemptions", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (offer.error) throw offer.error;

    const row = offer.data;
    const coupon = row
      ? { code: row.code, expiresAt: row.expires_at }
      : undefined;
    const result = await dispatch(
      { kind: "account_welcome", siteUrl: config.siteUrl, coupon },
      { to: email, idempotencyKey: `account-welcome:${user.id}` },
      {
        config,
        log: async (event) => {
          const { error } = await admin.from("email_events").insert(event);
          if (error) throw error;
        },
      },
    );
    if (!result.ok) {
      await release();
      return unavailable("Email provider did not accept the account welcome");
    }
  } catch (error) {
    await release();
    return unavailable(error instanceof Error ? error.message : "Account welcome failed");
  }

  const { error: markError } = await admin.from("account_welcome_emails")
    .update({ sent_at: new Date().toISOString(), lease_until: null })
    .eq("user_id", user.id).eq("lease_until", leaseUntil);
  if (markError) return unavailable(markError.message);
  return Response.json({ ok: true }, { headers });
});

function unavailable(message: string) {
  console.error(message);
  return Response.json({ error: "Welcome email temporarily unavailable" }, { status: 503, headers });
}
