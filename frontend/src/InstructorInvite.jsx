import { useState } from "react";
import { supabase } from "./lib/supabase";

const blank = { fullname: "", email: "", instructor_id: "", department: "" };

export default function InstructorInvite() {
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [created, setCreated] = useState(null);

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setNotice(""); setCreated(null);
    const { data, error: invokeError } = await supabase.functions.invoke("create-instructor", {
      body: {
        fullname: form.fullname.trim(),
        email: form.email.trim(),
        instructor_id: form.instructor_id.trim(),
        department: form.department.trim(),
      },
    });
    if (invokeError) {
      let message = invokeError.message || "Unable to send instructor invitation.";
      try {
        const details = await invokeError.context?.json?.();
        if (details?.error) message = details.error;
      } catch {}
      setError(message);
    } else if (data?.error) {
      setError(data.error);
    } else {
      setNotice(data?.message || "Instructor invitation sent.");
      setCreated(data?.instructor || null);
      setForm(blank);
    }
    setSaving(false);
  };

  return (
    <section className="admin-content">
      <div className="admin-page-heading"><div><p className="admin-eyebrow">PEOPLE & ACCESS</p><h1>Create Instructor Account</h1><p>Invite a new instructor by email. The instructor sets their own password through the secure invitation link.</p></div></div>
      {error && <div className="admin-alert" role="alert">{error}</div>}
      {notice && <div className="admin-notice" role="status">{notice}</div>}
      {created && <section className="admin-panel instructor-created-panel"><h2>Instructor profile created</h2><p><strong>{created.fullname}</strong> · {created.email}</p><p>Instructor ID: {created.instructor_id || "Not provided"}</p><p className="admin-footnote">The invitation email must be accepted before the instructor can set a password and sign in.</p></section>}
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Instructor details</h2><p>All fields except Instructor ID and Department are required.</p></div></div>
        <form className="subject-form instructor-invite-form" onSubmit={submit}>
          <label>Full name<input name="fullname" value={form.fullname} onChange={update} placeholder="Instructor full name" maxLength={150} required /></label>
          <label>Email address<input name="email" type="email" value={form.email} onChange={update} placeholder="instructor@example.com" required /></label>
          <label>Instructor ID (optional)<input name="instructor_id" value={form.instructor_id} onChange={update} placeholder="e.g. TEACHER-003" maxLength={50} /></label>
          <label>Department (optional)<input name="department" value={form.department} onChange={update} placeholder="e.g. Information Technology" maxLength={120} /></label>
          <div className="subject-form-actions"><button className="admin-refresh" type="submit" disabled={saving}>{saving ? "Sending invitation…" : "Create and invite instructor"}</button></div>
        </form>
        <p className="admin-footnote">This action creates the Supabase Auth invitation, instructor role, and instructor profile through a server-side function. The service-role key is never sent to the browser.</p>
      </section>
    </section>
  );
}
