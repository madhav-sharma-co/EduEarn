import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function readJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const normalized = part.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")));
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return json({ error: "Account service unavailable" }, 503);
  if (!token) return json({ error: "You must be signed in to delete your account." }, 401);

  try {
    const auth = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: authData, error: authError } = await auth.auth.getUser(token);
    const user = authData?.user;
    if (authError || !user?.id || !user.email || !user.email_confirmed_at) {
      return json({ error: "Your confirmed account session is invalid. Sign in again and retry." }, 401);
    }
    if (user.id === "ea8e77b4-c56f-4432-9c7b-8351e0ddf8d4") {
      return json({ error: "The official EduEarn administrator account cannot be deleted here." }, 403);
    }

    const body = await req.json();
    const challengeId = typeof body.challenge_id === "string" ? body.challenge_id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(challengeId)) {
      return json({ error: "A valid email verification challenge is required." }, 400);
    }

    const claims = readJwtPayload(token);
    const authTime = Number(claims?.auth_time || 0);
    const amr = Array.isArray(claims?.amr) ? claims.amr as Array<Record<string, unknown>> : [];
    const usedEmailOtp = amr.some(item => item?.method === "otp" && Number(item?.timestamp || 0) >= authTime);
    if (!authTime || !usedEmailOtp || Date.now() / 1000 - authTime > 5 * 60) {
      return json({ error: "Open the secure deletion link sent to your email, then confirm deletion within five minutes." }, 403);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: challenge, error: challengeError } = await admin
      .from("account_deletion_challenges")
      .select("id,created_at,expires_at,consumed_at")
      .eq("id", challengeId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (challengeError || !challenge || challenge.consumed_at || new Date(challenge.expires_at).getTime() <= Date.now()) {
      return json({ error: "The deletion link has expired or was already used. Request a new link." }, 410);
    }
    const challengeCreatedAt = Math.floor(new Date(challenge.created_at).getTime() / 1000);
    if (authTime < challengeCreatedAt) {
      return json({ error: "This email verification was not issued for the current deletion request." }, 403);
    }

    const { data: consumed, error: consumeError } = await admin
      .from("account_deletion_challenges")
      .update({ consumed_at: new Date().toISOString() })
      .eq("id", challengeId)
      .eq("user_id", user.id)
      .is("consumed_at", null)
      .gt("expires_at", new Date().toISOString())
      .select("id")
      .maybeSingle();
    if (consumeError || !consumed) return json({ error: "The deletion link has expired or was already used. Request a new link." }, 410);

    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) return json({ error: "We couldn't delete your account. Please contact support." }, 500);
    return json({ success: true });
  } catch {
    return json({ error: "Invalid account deletion request." }, 400);
  }
});
