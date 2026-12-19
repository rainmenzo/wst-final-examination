import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return reply({ error: "Server configuration is incomplete." }, 500);
  }

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return reply({ error: "Sign in as an administrator first." }, 401);

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await callerClient.auth.getUser();
  if (authError || !authData.user) return reply({ error: "Your session is invalid or expired. Please sign in again." }, 401);

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: roleRow, error: roleError } = await adminClient
    .from("user_roles")
    .select("role")
    .eq("user_id", authData.user.id)
    .maybeSingle();

  if (roleError) return reply({ error: "Unable to verify administrator permissions." }, 500);
  if (roleRow?.role !== "admin") return reply({ error: "Only administrators can invite instructors." }, 403);

  let payload: Record<string, unknown>;
  try { payload = await req.json(); }
  catch { return reply({ error: "Request body must be valid JSON." }, 400); }

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const fullname = typeof payload.fullname === "string" ? payload.fullname.trim() : "";
  const instructorId = typeof payload.instructor_id === "string" ? payload.instructor_id.trim() : "";
  const department = typeof payload.department === "string" ? payload.department.trim() : "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ error: "Enter a valid instructor email address." }, 400);
  if (fullname.length < 2 || fullname.length > 150) return reply({ error: "Instructor name must be between 2 and 150 characters." }, 400);
  if (instructorId.length > 50 || department.length > 120) return reply({ error: "Instructor ID or department is too long." }, 400);

  // Use a limited list query instead of maybeSingle(): legacy duplicate profile
  // rows must not make the existence check itself fail.
  const { data: existingProfiles, error: existingError } = await adminClient
    .from("teacher_profiles")
    .select("user_id")
    .eq("email", email)
    .limit(1);
  if (existingError) {
    console.error("Instructor profile lookup failed:", existingError);
    return reply({
      error: "Unable to check existing instructor records. Database lookup failed: " + existingError.message,
      code: existingError.code || null,
    }, 500);
  }
  if (existingProfiles?.length) return reply({ error: "An instructor profile already uses this email address." }, 409);

  const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: { fullname, account_type: "instructor" },
  });
  if (inviteError || !invited.user) {
    const message = inviteError?.message || "The invitation could not be created.";
    const conflict = /already|registered|exists/i.test(message);
    return reply({ error: conflict ? "This email already belongs to an Auth account. Use a different email or review the existing account." : message }, conflict ? 409 : 400);
  }

  const userId = invited.user.id;
  const { error: roleInsertError } = await adminClient.from("user_roles").insert({
    user_id: userId,
    role: "instructor",
  });
  if (roleInsertError) {
    await adminClient.auth.admin.deleteUser(userId);
    return reply({ error: "The invitation was created but role setup failed. The new Auth user was rolled back. Please retry." }, 500);
  }

  const { error: profileInsertError } = await adminClient.from("teacher_profiles").insert({
    user_id: userId,
    instructor_id: instructorId || null,
    fullname,
    email,
    department: department || null,
    is_active: true,
  });
  if (profileInsertError) {
    await adminClient.from("user_roles").delete().eq("user_id", userId);
    await adminClient.auth.admin.deleteUser(userId);
    return reply({ error: "The invitation was created but instructor profile setup failed. The new Auth user was rolled back. Please retry." }, 500);
  }

  return reply({
    message: "Instructor invitation sent. The instructor must use the email invitation to set a password.",
    instructor: { user_id: userId, email, fullname, instructor_id: instructorId || null },
  }, 201);
});
