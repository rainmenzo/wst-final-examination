import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

const emptyForm = { subject_code: "", subject_title: "", description: "" };

export default function SubjectManagement() {
  const [subjects, setSubjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSubjects = async () => {
    setLoading(true);
    setError("");
    const { data, error: queryError } = await supabase
      .from("subjects")
      .select("id, subject_code, subject_title, description, is_active, created_at")
      .order("subject_code", { ascending: true });
    if (queryError) setError(queryError.message);
    else setSubjects(data || []);
    setLoading(false);
  };

  useEffect(() => { loadSubjects(); }, []);

  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    const payload = {
      subject_code: form.subject_code.trim(),
      subject_title: form.subject_title.trim(),
      description: form.description.trim() || null,
    };
    const result = editingId
      ? await supabase.from("subjects").update(payload).eq("id", editingId)
      : await supabase.from("subjects").insert(payload);
    if (result.error) setError(result.error.message);
    else {
      setNotice(editingId ? "Subject updated." : "Subject added to the catalog.");
      setForm(emptyForm); setEditingId(null); await loadSubjects();
    }
    setSaving(false);
  };

  const editSubject = (subject) => {
    setEditingId(subject.id);
    setForm({ subject_code: subject.subject_code, subject_title: subject.subject_title, description: subject.description || "" });
    setNotice(""); setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleStatus = async (subject) => {
    setError(""); setNotice("");
    const { error: updateError } = await supabase.from("subjects").update({ is_active: !subject.is_active }).eq("id", subject.id);
    if (updateError) setError(updateError.message);
    else { setNotice(subject.is_active ? "Subject archived." : "Subject activated."); await loadSubjects(); }
  };

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div><p className="admin-eyebrow">ACADEMIC SETUP</p><h1>Subject Management</h1><p>Maintain the shared subject catalog used when assigning subjects to instructors.</p></div>
      </div>
      {error && <div className="admin-alert" role="alert">{error}</div>}
      {notice && <div className="admin-notice" role="status">{notice}</div>}
      <section className="admin-panel subject-form-panel">
        <div className="admin-panel-heading"><div><h2>{editingId ? "Edit subject" : "Add a subject"}</h2><p>Catalog changes do not alter existing classlists or examination records.</p></div></div>
        <form className="subject-form" onSubmit={handleSubmit}>
          <label>Subject code<input name="subject_code" value={form.subject_code} onChange={updateField} placeholder="e.g. WST" maxLength={50} required /></label>
          <label>Subject title<input name="subject_title" value={form.subject_title} onChange={updateField} placeholder="e.g. Web Systems and Technology" required /></label>
          <label className="subject-description">Description (optional)<textarea name="description" value={form.description} onChange={updateField} rows={2} placeholder="Brief subject description" /></label>
          <div className="subject-form-actions"><button className="admin-refresh" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Add subject"}</button>{editingId && <button className="admin-refresh" type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel edit</button>}</div>
        </form>
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Subject catalog</h2><p>{subjects.length} subject record(s)</p></div><button className="admin-refresh" type="button" onClick={loadSubjects} disabled={loading}>Refresh</button></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Code</th><th>Subject title</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {subjects.map((subject) => <tr key={subject.id}><td><strong>{subject.subject_code}</strong></td><td>{subject.subject_title}</td><td>{subject.description || "—"}</td><td><span className={subject.is_active ? "admin-status" : "subject-inactive"}>{subject.is_active ? "Active" : "Archived"}</span></td><td><div className="subject-row-actions"><button type="button" onClick={() => editSubject(subject)}>Edit</button><button type="button" onClick={() => toggleStatus(subject)}>{subject.is_active ? "Archive" : "Activate"}</button></div></td></tr>)}
          {!loading && subjects.length === 0 && <tr><td colSpan="5" className="admin-empty">No subjects in the catalog yet.</td></tr>}
          {loading && <tr><td colSpan="5" className="admin-empty">Loading subjects…</td></tr>}
        </tbody></table></div>
        <p className="admin-footnote">Subjects already assigned to instructors remain in their teaching records. Archive a catalog entry instead of deleting it.</p>
      </section>
    </section>
  );
}
