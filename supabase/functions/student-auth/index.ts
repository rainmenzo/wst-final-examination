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
  let action = "unknown";
  try {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) {
    console.error("[student-auth] Missing required function secret", {
      SUPABASE_URL: Boolean(url),
      SUPABASE_ANON_KEY: Boolean(anonKey),
      SUPABASE_SERVICE_ROLE_KEY: Boolean(serviceKey),
    });
    return reply({ error: "Server configuration is incomplete." }, 500);
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); }
  catch (error) {
    console.error("[student-auth] Invalid JSON request body", error instanceof Error ? error.message : String(error));
    return reply({ error: "Request body must be valid JSON." }, 400);
  }
  action = typeof body.action === "string" ? body.action : "missing";

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Student sign-in uses the institutional Student ID, while Supabase Auth
  // continues to authenticate against the private email stored in the registry.
  if (body.action === "student-login") {
    const studentId = typeof body.student_id === "string" ? body.student_id.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!studentId || !password) return reply({ error: "Enter your Student ID and password." }, 400);

    const { data: student, error: studentError } = await admin.from("students")
      .select("id, studentid, email, auth_user_id, firstname, lastname, must_change_password, is_active, yearandsection")
      .eq("studentid", studentId).maybeSingle();
    if (studentError) {
      console.error("[student-auth] student-login: registry lookup failed", studentError);
      return reply({ error: "Unable to verify your student account." }, 500);
    }
    if (!student || student.is_active === false || !student.auth_user_id || !student.email) {
      return reply({ error: "No active login account was found for that Student ID. Please contact your instructor." }, 401);
    }

    const verifier = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: signedIn, error: signInError } = await verifier.auth.signInWithPassword({
      email: student.email.trim().toLowerCase(),
      password,
    });
    if (signInError || signedIn.user?.id !== student.auth_user_id || !signedIn.session) {
      return reply({ error: "The Student ID or password is incorrect." }, 401);
    }
    return reply({
      session: signedIn.session,
      student: {
        id: student.id,
        studentid: student.studentid,
        firstname: student.firstname,
        lastname: student.lastname,
        email: student.email,
        yearandsection: student.yearandsection,
        must_change_password: student.must_change_password,
      },
    });
  }

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return reply({ error: "Authentication is required." }, 401);

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await caller.auth.getUser();
  if (authError || !authData.user) return reply({ error: "Your session is invalid or expired." }, 401);

  if (body.action === "session") {
    const { data: student, error } = await admin.from("students")
      .select("id, auth_user_id, studentid, firstname, lastname, email, program, year_level, section, yearandsection, must_change_password, is_active")
      .eq("auth_user_id", authData.user.id)
      .maybeSingle();
    if (error) { console.error("[student-auth] session: student lookup failed", error); return reply({ error: "Unable to retrieve your student profile." }, 500); }
    if (!student || student.is_active === false) return reply({ error: "No active student record is linked to this account." }, 403);
    return reply({ student });
  }

  if (body.action === "start-exam" || body.action === "resume-exam") {
    const { data: student, error: studentError } = await admin.from("students")
      .select("id, auth_user_id, studentid, firstname, lastname, email, yearandsection, must_change_password, is_active")
      .eq("auth_user_id", authData.user.id)
      .maybeSingle();
    if (studentError) { console.error("[student-auth] exam initialization: student lookup failed", studentError); return reply({ error: "Unable to retrieve your student profile." }, 500); }
    if (!student || student.is_active === false) return reply({ error: "No active student record is linked to this account." }, 403);
    if (student.must_change_password) return reply({ error: "You must change your temporary password before accessing examinations." }, 403);

    const rpcName = body.action === "start-exam" ? "verify_student" : "resume_student_attempt";
    const { data: attempt, error: attemptError } = await admin.rpc(rpcName, {
      p_student_id: student.studentid,
      p_fullname: [student.firstname, student.lastname].filter(Boolean).join(" "),
      p_section: student.yearandsection,
      p_exam_id: 1,
    });
    if (attemptError) return reply({ error: attemptError.message }, 400);
    if (!attempt?.ok) return reply({ error: attempt?.message || "Unable to initialize your examination." }, 400);
    return reply({ ...attempt, student: { ...attempt.student, email: student.email } });
  }

  if (body.action === "change-password") {
    const currentPassword = typeof body.current_password === "string" ? body.current_password : "";
    const newPassword = typeof body.new_password === "string" ? body.new_password : "";
    if (newPassword.length < 8) return reply({ error: "Your new password must contain at least 8 characters." }, 400);
    if (newPassword === currentPassword) return reply({ error: "Your new password must be different from your temporary password." }, 400);

    const verifier = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: verified, error: verifyError } = await verifier.auth.signInWithPassword({
      email: authData.user.email || "",
      password: currentPassword,
    });
    if (verifyError || verified.user?.id !== authData.user.id) {
      return reply({ error: "The current temporary password is incorrect." }, 400);
    }

    const { data: linkedStudent, error: lookupError } = await admin.from("students")
      .select("id, must_change_password")
      .eq("auth_user_id", authData.user.id)
      .maybeSingle();
    if (lookupError) { console.error("[student-auth] change-password: student lookup failed", lookupError); return reply({ error: "Unable to verify your student account." }, 500); }
    if (!linkedStudent) return reply({ error: "No student record is linked to this account." }, 403);
    if (!linkedStudent.must_change_password) return reply({ error: "Your password has already been changed." }, 409);

    const { error: updateAuthError } = await admin.auth.admin.updateUserById(authData.user.id, {
      password: newPassword,
    });
    if (updateAuthError) return reply({ error: updateAuthError.message }, 400);

    const { error: updateStudentError } = await admin.from("students")
      .update({ must_change_password: false })
      .eq("id", linkedStudent.id);
    if (updateStudentError) {
      console.error("[student-auth] change-password: student flag update failed", updateStudentError);
      // Keep the account gated if the registry update fails; an administrator can reconcile it.
      await admin.auth.admin.updateUserById(authData.user.id, { app_metadata: { password_change_pending: true } });
      return reply({ error: "Password changed, but the student account status could not be updated. Contact an administrator." }, 500);
    }
    return reply({ message: "Password updated successfully. You may now continue to the examination portal." });
  }

  if (body.action === "provision-existing") {
    const { data: roleRow, error: roleError } = await admin.from("user_roles")
      .select("role").eq("user_id", authData.user.id).maybeSingle();
    if (roleError) { console.error("[student-auth] staff role lookup failed", roleError); return reply({ error: "Unable to verify staff permissions." }, 500); }
    if (!roleRow || !["admin", "instructor"].includes(roleRow.role)) {
      return reply({ error: "Only authorized administrators and instructors can provision student accounts." }, 403);
    }
    if (roleRow.role === "instructor") {
      const { data: profile, error: profileError } = await admin.from("teacher_profiles")
        .select("user_id").eq("user_id", authData.user.id).eq("is_active", true).maybeSingle();
      if (profileError || !profile) return reply({ error: "Your instructor profile is inactive or unavailable." }, 403);
    }

    const studentId = Number(body.student_id);
    const temporaryPassword = typeof body.temporary_password === "string" ? body.temporary_password : "";
    if (!Number.isInteger(studentId) || studentId <= 0) return reply({ error: "Select a valid student record." }, 400);
    if (temporaryPassword.length < 8) return reply({ error: "Temporary password must contain at least 8 characters." }, 400);

    const { data: student, error: studentError } = await admin.from("students")
      .select("id, studentid, firstname, lastname, email, auth_user_id, is_active")
      .eq("id", studentId).maybeSingle();
    if (studentError) { console.error("[student-auth] provision-existing: student lookup failed", studentError); return reply({ error: "Unable to retrieve the student record." }, 500); }
    if (!student || student.is_active === false) return reply({ error: "Student record is missing or archived." }, 404);
    if (student.auth_user_id) return reply({ error: "This student already has a linked login account." }, 409);

    const email = typeof student.email === "string" ? student.email.trim().toLowerCase() : "";
    if (!email || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
      return reply({ error: "This student record does not have a valid email address. Edit the student record, add a valid email, then try Create Login again." }, 400);
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password: temporaryPassword,
      email_confirm: true,
      user_metadata: { account_type: "student", studentid: student.studentid, must_change_password: true },
    });
    if (createError || !created.user) return reply({ error: createError?.message || "Unable to create the student Auth account." }, 400);

    const { error: linkError } = await admin.from("students")
      .update({ auth_user_id: created.user.id, must_change_password: true })
      .eq("id", student.id).is("auth_user_id", null);
    if (linkError) {
      console.error("[student-auth] provision-existing: linking Auth user failed", linkError);
      await admin.auth.admin.deleteUser(created.user.id);
      return reply({ error: "Unable to link the Auth account. The new account was rolled back." }, 500);
    }
    return reply({ message: "Existing student record linked to Supabase Auth. The student must change the temporary password at first login.", student: { id: student.id, studentid: student.studentid, email: student.email, auth_user_id: created.user.id } }, 201);
  }

  if (body.action === "create") {
    const { data: roleRow, error: roleError } = await admin.from("user_roles")
      .select("role").eq("user_id", authData.user.id).maybeSingle();
    if (roleError) return reply({ error: "Unable to verify staff permissions." }, 500);
    if (!roleRow || !["admin", "instructor"].includes(roleRow.role)) {
      return reply({ error: "Only authorized administrators and instructors can create student accounts." }, 403);
    }
    if (roleRow.role === "instructor") {
      const { data: profile, error: profileError } = await admin.from("teacher_profiles")
        .select("user_id").eq("user_id", authData.user.id).eq("is_active", true).maybeSingle();
      if (profileError || !profile) return reply({ error: "Your instructor profile is inactive or unavailable." }, 403);
    }

    const student = (body.student && typeof body.student === "object" ? body.student : {}) as Record<string, unknown>;
    const studentid = typeof student.studentid === "string" ? student.studentid.trim() : "";
    const firstname = typeof student.firstname === "string" ? student.firstname.trim() : "";
    const lastname = typeof student.lastname === "string" ? student.lastname.trim() : "";
    const email = typeof student.email === "string" ? student.email.trim().toLowerCase() : "";
    const sex = typeof student.sex === "string" ? student.sex : "";
    const program = typeof student.program === "string" ? student.program.trim() : "";
    const year_level = typeof student.year_level === "string" ? student.year_level.trim() : "";
    const section = typeof student.section === "string" ? student.section.trim() : "";
    const yearandsection = typeof student.yearandsection === "string" ? student.yearandsection.trim() : "";
    const temporaryPassword = typeof body.temporary_password === "string" ? body.temporary_password : "";

    if (!studentid || !firstname || !lastname || !email || !program || !year_level || !section || !yearandsection) {
      return reply({ error: "Complete all required student fields." }, 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ error: "Enter a valid student email address." }, 400);
    if (!["Male", "Female", "Other"].includes(sex)) return reply({ error: "Select a valid student sex value." }, 400);
    if (temporaryPassword.length < 8) return reply({ error: "Temporary password must contain at least 8 characters." }, 400);

    const { data: duplicate, error: duplicateError } = await admin.from("students")
      .select("id").or(`studentid.eq.${studentid},email.eq.${email}`).limit(1).maybeSingle();
    if (duplicateError) { console.error("[student-auth] create: duplicate check failed", duplicateError); return reply({ error: "Unable to check the student registry for duplicates." }, 500); }
    if (duplicate) return reply({ error: "A student record already uses this Student ID or email address." }, 409);

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password: temporaryPassword,
      email_confirm: true,
      user_metadata: { account_type: "student", studentid, must_change_password: true },
    });
    if (createError || !created.user) {
      return reply({ error: createError?.message || "Unable to create the student Auth account." }, 400);
    }

    const { data: inserted, error: insertError } = await admin.from("students").insert({
      studentid, firstname, lastname, email, sex, program, year_level, section, yearandsection,
      auth_user_id: created.user.id,
      must_change_password: true,
      is_active: true,
    }).select("id, studentid, firstname, lastname, email, auth_user_id, must_change_password").single();

    if (insertError) {
      console.error("[student-auth] create: student insert failed", insertError);
      await admin.auth.admin.deleteUser(created.user.id);
      const conflict = insertError.code === "23505";
      return reply({ error: conflict ? "Student ID or email already exists." : "Student record could not be saved. The new Auth account was rolled back." }, conflict ? 409 : 500);
    }

    return reply({ message: "Student record and Supabase Auth account created. The student must change the temporary password on first login.", student: inserted }, 201);
  }

  return reply({ error: "Unsupported action." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const safeMessage = message
      .replace(/Bearer\\s+[^\\s]+/gi, "Bearer [REDACTED]")
      .replace(/eyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+/g, "[REDACTED_JWT]");
    console.error("[student-auth] Unhandled exception", {
      action,
      error: error instanceof Error ? error.name : "UnknownError",
      message: safeMessage,
      stack: error instanceof Error ? error.stack : undefined,
    });
    return reply({ error: "An unexpected server error occurred. Check the student-auth function logs." }, 500);
  }
});
