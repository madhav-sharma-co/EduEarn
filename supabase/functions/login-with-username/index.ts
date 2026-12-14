import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const allowedOrigin = "https://eduearn-app.vercel.app";
const headersFor = (_origin: string | null) => ({
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", "Content-Type": "application/json"
});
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
  const headers = headersFor(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers });
  const supabaseUrl = Deno.env.get("SUPABASE_URL"), anonKey = Deno.env.get("SUPABASE_ANON_KEY"), serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return new Response(JSON.stringify({ error: "Authentication service unavailable" }), { status: 503, headers });
  try {
    const body = await req.json();
    const identifier = typeof body.identifier === "string" ? body.identifier.trim().replace(/^@/, "").toLowerCase() : typeof body.username === "string" ? body.username.trim().replace(/^@/, "").toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const isEmail = identifier.includes("@");
    if ((!isEmail && !/^[a-z0-9_]{3,24}$/.test(identifier) && identifier !== "axion.co") || (isEmail && (identifier.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier))) || password.length < 1 || password.length > 256) return new Response(JSON.stringify({ error: "Invalid credentials" }), { status: 400, headers });
    const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const auth = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    let email = "", userId = "";
    if (isEmail) {
      const user = await findUserByEmail(admin, identifier);
      if (!user) return new Response(JSON.stringify({ error: "Invalid credentials" }), { status: 401, headers });
      email = user.email || ""; userId = user.id;
    } else {
      const { data: profile, error: profileError } = await admin.from("profiles").select("id").eq("username", identifier).maybeSingle();
      if (profileError || !profile?.id) return new Response(JSON.stringify({ error: "Invalid credentials" }), { status: 401, headers });
      userId = profile.id;
      const { data: userData, error: userError } = await admin.auth.admin.getUserById(userId);
      email = userData?.user?.email || "";
      if (userError || !email) return new Response(JSON.stringify({ error: "Invalid credentials" }), { status: 401, headers });
    }
    if (userId === "ea8e77b4-c56f-4432-9c7b-8351e0ddf8d4" && isEmail) return new Response(JSON.stringify({ error: "Use the official administrator username to sign in." }), { status: 401, headers });
    const { data: signIn, error: signInError } = await auth.auth.signInWithPassword({ email, password });
    if (signInError || !signIn.session) return new Response(JSON.stringify({ error: "Invalid credentials" }), { status: 401, headers });
    return new Response(JSON.stringify({ access_token: signIn.session.access_token, refresh_token: signIn.session.refresh_token, token_type: signIn.session.token_type, expires_in: signIn.session.expires_in }), { status: 200, headers });
  } catch { return new Response(JSON.stringify({ error: "Invalid request" }), { status: 400, headers }); }
});