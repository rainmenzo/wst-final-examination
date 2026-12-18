import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import TeacherDashboard from "./TeacherDashboard";
import AdminDashboard from "./AdminDashboard";
import "./StaffPortal.css";

export default function StaffPortal({ onBackToExam, expectedRole }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [error, setError] = useState("");

  // Supabase persists the auth session in browser storage. Restore the staff
  // role on reload so the portal does not return to the login form.
  useEffect(() => {
    let active = true;
    const restoreRole = async (session) => {
      if (!session?.user) {
        if (active) setRole(null);
        return;
      }
      try {
        const { data: roleRecord, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (roleError) throw roleError;
        if (!roleRecord || !["admin", "instructor"].includes(roleRecord.role)) {
          throw new Error("This account does not have an administrator or instructor role.");
        }
        if (roleRecord.role !== expectedRole) {
          // A previous staff account may still be persisted in Supabase
          // when the user selects a different portal. Clear that session so
          // the selected portal can accept a fresh sign-in.
          await supabase.auth.signOut();
          if (active) {
            setRole(null);
            setError(
              `Your previous session belongs to the ${roleRecord.role === "admin" ? "Administrator" : "Instructor"} portal. Please sign in with your ${expectedRole === "admin" ? "administrator" : "instructor"} account.`
            );
          }
          return;
        }
        if (roleRecord.role === "instructor") {
          const { data: profile, error: profileError } = await supabase
            .from("teacher_profiles")
            .select("user_id")
            .eq("user_id", session.user.id)
            .eq("is_active", true)
            .maybeSingle();
          if (profileError) throw profileError;
          if (!profile) throw new Error("Your instructor profile is inactive or missing.");
        }
        if (active) setRole(roleRecord.role);
      } catch (restoreError) {
        console.error("Staff session restoration error:", restoreError);
        if (active) {
          setRole(null);
          setError(restoreError.message || "Unable to restore your staff session.");
        }
      }
    };

    supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (sessionError) {
        if (active) setError(sessionError.message);
        return;
      }
      await restoreRole(data.session);
    }).catch((sessionError) => {
      console.error("Staff session lookup error:", sessionError);
      if (active) setError(sessionError.message || "Unable to check your staff session.");
    }).finally(() => {
      if (active) setRestoring(false);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        if (active) setRole(null);
      } else if (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") {
        // Defer database calls until after the auth callback completes.
        Promise.resolve().then(() => restoreRole(session));
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [expectedRole]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) throw signInError;

      const { data: roleRecord, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (roleError) throw roleError;
      if (!roleRecord || !["admin", "instructor"].includes(roleRecord.role)) {
        throw new Error("This account does not have an administrator or instructor role.");
      }
      if (roleRecord.role !== expectedRole) {
        throw new Error(`This account is not registered as an ${expectedRole === "admin" ? "administrator" : "instructor"}. Please choose the correct account type.`);
      }

      if (roleRecord.role === "instructor") {
        const { data: profile, error: profileError } = await supabase
          .from("teacher_profiles")
          .select("user_id")
          .eq("user_id", data.user.id)
          .eq("is_active", true)
          .maybeSingle();

        if (profileError) throw profileError;
        if (!profile) throw new Error("Your instructor profile is inactive or missing.");
      }

      setRole(roleRecord.role);
    } catch (loginError) {
      await supabase.auth.signOut();
      setError(loginError.message || "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  };

  const returnToExam = async () => {
    await supabase.auth.signOut();
    setRole(null);
    setPassword("");
    setError("");
    onBackToExam?.();
  };

  if (restoring) {
    return (
      <main className="staff-entry" aria-live="polite">
        <section className="staff-entry-card">
          <div className="staff-mark">WST</div>
          <p className="staff-eyebrow">STAFF PORTAL</p>
          <h1>Restoring your session</h1>
          <p className="staff-muted">Please wait while we securely check your account.</p>
        </section>
      </main>
    );
  }

  if (role === "admin") {
    return <AdminDashboard onSignOut={returnToExam} />;
  }

  if (role === "instructor") {
    return <TeacherDashboard onBackToExam={returnToExam} />;
  }

  return (
    <main className="staff-entry">
      <form className="staff-entry-card" onSubmit={handleLogin}>
        <div className="staff-mark">WST</div>
        <p className="staff-eyebrow">STAFF PORTAL</p>
        <h1>Welcome back</h1>
        <p className="staff-muted">Sign in with your administrator or instructor account.</p>

        {error && <div className="staff-error" role="alert">{error}</div>}

        <label htmlFor="staff-email">Email address</label>
        <input
          id="staff-email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@omsu.edu.ph"
          required
          disabled={loading}
        />

        <label htmlFor="staff-password">Password</label>
        <input
          id="staff-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
          required
          disabled={loading}
        />

        <button className="staff-submit" type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
        <button className="staff-back" type="button" onClick={onBackToExam}>
          Back to student examination
        </button>
      </form>
    </main>
  );
}
