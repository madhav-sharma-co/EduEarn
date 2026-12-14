import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const allowedOrigin = "https://eduearn-app.vercel.app";
const headers = { "Access-Control-Allow-Origin": allowedOrigin, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", "Content-Type": "application/json" };
const genericMessage = { message: "If an eligible EduEarn account matches that information, a password reset email has been sent." };
async function findUserByEmail(admin: ReturnType<typeof createClient>, email: string) {
  const normalized = email.toLowerCase();
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const match = data.users.find(user => user.email?.toLowerCase() === normalized);
    if (match) return match;
    if (data.users.length < 1000) return null;
  }
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers });
  const supabaseUrl = Deno.env.get("SUPABASE_URL"), anonKey = Deno.env.get("SUPABASE_ANON_KEY"), serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return new Response(JSON.stringify({ error: "Authentication service unavailable" }), { status: 503, headers });
  try {
    const body = await req.json();
    const identifier = typeof body.identifier === "string" ? body.identifier.trim().replace(/^@/, "").toLowerCase() : "";
    if (!identifier || identifier.length > 254) return new Response(JSON.stringify({ error: "Enter a valid username or email." }), { status: 400, headers });
    const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const auth = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    let email = "", userId = "";
    if (identifier.includes("@")) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) return new Response(JSON.stringify(genericMessage), { status: 200, headers });
      const user = await findUserByEmail(admin, identifier);
      if (user) { email = user.email || ""; userId = user.id; }
    } else if (/^[a-z0-9_]{3,24}$/.test(identifier)) {
      const { data: profile, error } = await admin.from("profiles").select("id").eq("username", identifier).maybeSingle();
      if (!error && profile?.id) {
        userId = profile.id;
        const { data: userData } = await admin.auth.admin.getUserById(userId);
        email = userData?.user?.email || "";
      }
    }
    if (userId && userId !== "ea8e77b4-c56f-4432-9c7b-8351e0ddf8d4" && email) await auth.auth.resetPasswordForEmail(email, { redirectTo: "https://eduearn-app.vercel.app/?auth=recovery" });
    return new Response(JSON.stringify(genericMessage), { status: 200, headers });
  } catch { return new Response(JSON.stringify(genericMessage), { status: 200, headers }); }
});