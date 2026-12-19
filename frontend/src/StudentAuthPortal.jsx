import { useEffect, useRef, useState } from "react";
import { supabase } from "./lib/supabase";

export default function StudentAuthPortal({ onStudentReady, onBack }) {
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [student, setStudent] = useState(null);
  const [mustChange, setMustChange] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const readyPromiseRef = useRef(null);

  const notifyStudentReady = (studentRecord) => {
    if (readyPromiseRef.current) return readyPromiseRef.current;
    readyPromiseRef.current = Promise.resolve(onStudentReady?.(studentRecord)).then((success) => {
      if (success === false) readyPromiseRef.current = null;
      return success;
    }).catch((readyError) => {
      readyPromiseRef.current = null;
      throw readyError;
    });
    return readyPromiseRef.current;
  };

  const loadStudent = async () => {
    const { data, error: sessionError } = await supabase.functions.invoke("student-auth", {
      body: { action: "session" },
    });
    if (sessionError || data?.error) throw new Error(data?.error || sessionError.message);
    setStudent(data.student);
    setMustChange(Boolean(data.student.must_change_password));
    if (!data.student.must_change_password) await notifyStudentReady(data.student);
  };

  useEffect(() => {
    let active = true;
    const restore = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session?.user) {
          if (active) setLoading(true);
          const { data, error: fnError } = await supabase.functions.invoke("student-auth", {
            body: { action: "session" },
          });
          if (fnError || data?.error) throw new Error(data?.error || fnError.message);
          if (!active) return;
          setStudent(data.student);
          setMustChange(Boolean(data.student.must_change_password));
          if (!data.student.must_change_password) await notifyStudentReady(data.student);
        }
      } catch (err) {
        if (active) {
          await supabase.auth.signOut();
          setError(err.message || "Unable to restore your student session.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    restore();
    return () => { active = false; };
  }, []);

  const handleLogin = async (event) => {
    event.preventDefault();
    setSubmitting(true); setError("");
    try {
      const { data, error: loginError } = await supabase.functions.invoke("student-auth", {
        body: { action: "student-login", student_id: studentId.trim(), password },
      });
      if (loginError || data?.error) throw new Error(data?.error || loginError.message);
      if (!data?.session || !data?.student) throw new Error("The server returned an incomplete student session.");

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
      if (sessionError) throw sessionError;

      setStudent(data.student);
      setMustChange(Boolean(data.student.must_change_password));
      setPassword("");
      if (!data.student.must_change_password) await notifyStudentReady(data.student);
    } catch (err) {
      await supabase.auth.signOut();
      setError(err.message || "Unable to sign in.");
    } finally { setSubmitting(false); }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault(); setError("");
    if (newPassword.length < 8) { setError("Your new password must contain at least 8 characters."); return; }
    if (newPassword !== confirmPassword) { setError("The new passwords do not match."); return; }
    setSubmitting(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke("student-auth", {
        body: { action: "change-password", current_password: currentPassword, new_password: newPassword },
      });
      if (fnError || data?.error) throw new Error(data?.error || fnError.message);
      setMustChange(false);
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      await notifyStudentReady({ ...student, must_change_password: false });
    } catch (err) {
      setError(err.message || "Unable to update your password.");
    } finally { setSubmitting(false); }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setStudent(null); setMustChange(false); setPassword(""); setError("");
  };

  if (loading) return <main className="verification-card"><p>Checking your student session…</p></main>;

  return (
    <section className="verification-card student-auth-card">
      <span className="pill-badge">Secure Student Account</span>
      <h2>{mustChange ? "Change Your Temporary Password" : student ? "Student Account" : "Student Sign In"}</h2>
      {mustChange ? (
        <>
          <p className="description">Welcome, {student?.firstname} {student?.lastname}. For your account security, you must create a new password before accessing your student dashboard.</p>
          <form onSubmit={handlePasswordChange}>
            <label htmlFor="student-current-password">Temporary password</label>
            <input id="student-current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            <label htmlFor="student-new-password">New password</label>
            <input id="student-new-password" type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            <label htmlFor="student-confirm-password">Confirm new password</label>
            <input id="student-confirm-password" type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            {error && <p className="error-message" role="alert">{error}</p>}
            <button className="primary-button" type="submit" disabled={submitting}>{submitting ? "Updating password…" : "Update Password & Go to Dashboard →"}</button>
            <button className="secondary-button" type="button" onClick={signOut} disabled={submitting}>Sign out</button>
          </form>
        </>
      ) : student ? (
        <>
          <p className="description">Signed in as {student.email}.</p>
          <button className="primary-button" type="button" disabled={submitting} onClick={async () => { setSubmitting(true); setError(""); try { await notifyStudentReady(student); } catch (err) { setError(err.message || "Unable to open your dashboard."); } finally { setSubmitting(false); } }}>{submitting ? "Opening dashboard…" : "Go to Dashboard"}</button>
          <button className="secondary-button" type="button" onClick={signOut} disabled={submitting}>Sign out</button>
          {error && <p className="error-message" role="alert">{error}</p>}
        </>
      ) : (
        <>
          <p className="description">Enter your institutional Student ID and the temporary or personal password assigned to your account.</p>
          <form onSubmit={handleLogin}>
            <label htmlFor="student-id">Student ID</label>
            <input id="student-id" type="text" autoComplete="username" value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="Enter your Student ID" required disabled={submitting} />
            <label htmlFor="student-password">Password</label>
            <input id="student-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={submitting} />
            {error && <p className="error-message" role="alert">{error}</p>}
            <button className="primary-button" type="submit" disabled={submitting}>{submitting ? "Signing in…" : "Sign In →"}</button>
            <button className="secondary-button" type="button" onClick={onBack} disabled={submitting}>Back to account selection</button>
          </form>
        </>
      )}
    </section>
  );
}
