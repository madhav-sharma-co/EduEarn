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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return json({ error: "Account service unavailable" }, 503);
  if (!token) return json({ error: "You must be signed in." }, 401);

  try {
    const auth = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data, error } = await auth.auth.getUser(token);
    const user = data?.user;
    if (error || !user?.id || !user.email || !user.email_confirmed_at) {
      return json({ error: "A confirmed, signed-in email account is required." }, 401);
    }
    if (user.id === "ea8e77b4-c56f-4432-9c7b-8351e0ddf8d4") {
      return json({ error: "The official EduEarn administrator account cannot be deleted here." }, 403);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    await admin.from("account_deletion_challenges").delete().eq("user_id", user.id);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    const { data: challenge, error: insertError } = await admin
      .from("account_deletion_challenges")
      .insert({ user_id: user.id, expires_at: expiresAt })
      .select("id")
      .single();
    if (insertError || !challenge?.id) {
      return json({ error: "We couldn't prepare account verification. Please try again." }, 500);
    }
    return json({ challenge_id: challenge.id, expires_in: 300 });
  } catch {
    return json({ error: "Invalid account verification request." }, 400);
  }
});
