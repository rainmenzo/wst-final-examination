import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

const emptyForm = { subject_code: "", subject_title: "", description: "", subject_type: "Professional Subject" };

export default function SubjectManagement() {
  const [subjects, setSubjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedSectionSubjectId, setSelectedSectionSubjectId] = useState("");
  const [sections, setSections] = useState([]);
  const [sectionName, setSectionName] = useState("");
  const [sectionYear, setSectionYear] = useState("1st Year");
  const [editingSectionId, setEditingSectionId] = useState(null);
  const [savingSection, setSavingSection] = useState(false);
  const [deletingSectionId, setDeletingSectionId] = useState(null);

  const loadSubjects = async () => {
    setLoading(true);
    setError("");
    const { data, error: queryError } = await supabase
      .from("subjects")
      .select("id, subject_code, subject_title, description, subject_type, is_active, created_at")
      .order("subject_code", { ascending: true });
    if (queryError) setError(queryError.message);
    else setSubjects(data || []);
    setLoading(false);
  };

  useEffect(() => { loadSubjects(); }, []);

  useEffect(() => {
    if (!selectedSectionSubjectId) { setSections([]); return; }
    let cancelled = false;
    const loadSections = async () => {
      const { data, error: sectionError } = await supabase.from("subject_sections").select("id, subject_id, section_name, year_level, created_at").eq("subject_id", selectedSectionSubjectId).order("section_name");
      if (cancelled) return;
      if (sectionError) setError(sectionError.message); else setSections(data || []);
    };
    loadSections();
    return () => { cancelled = true; };
  }, [selectedSectionSubjectId]);

  const saveSection = async (event) => {
    event.preventDefault();
    const name = sectionName.trim();
    if (!selectedSectionSubjectId || !name) return;
    setSavingSection(true); setError(""); setNotice("");
    const result = editingSectionId
      ? await supabase.from("subject_sections").update({ section_name: name, year_level: sectionYear }).eq("id", editingSectionId)
      : await supabase.from("subject_sections").insert({ subject_id: selectedSectionSubjectId, section_name: name, year_level: sectionYear });
    if (result.error) setError(result.error.code === "23505" ? "That section already exists for this subject." : result.error.message);
    else {
      setNotice(editingSectionId ? "Section updated." : "Section added to the subject.");
      setSectionName(""); setSectionYear("1st Year"); setEditingSectionId(null);
      const { data, error: refreshError } = await supabase.from("subject_sections").select("id, subject_id, section_name, year_level, created_at").eq("subject_id", selectedSectionSubjectId).order("section_name");
      if (refreshError) setError(refreshError.message); else setSections(data || []);
    }
    setSavingSection(false);
  };

  const editSection = (section) => { setEditingSectionId(section.id); setSectionName(section.section_name); setSectionYear(section.year_level || "1st Year"); setError(""); setNotice(""); };

  const removeSection = async (section) => {
    if (!window.confirm("Remove section \"" + section.section_name + "\" from this subject? Existing student and classlist records will keep their saved section text.")) return;
    setDeletingSectionId(section.id); setError(""); setNotice("");
    const { error: removeError } = await supabase.from("subject_sections").delete().eq("id", section.id);
    if (removeError) setError(removeError.message);
    else {
      setSections(current => current.filter(item => item.id !== section.id));
      if (editingSectionId === section.id) { setEditingSectionId(null); setSectionName(""); setSectionYear("1st Year"); }
      setNotice("Section removed from this subject. Existing student and classlist records were not changed.");
    }
    setDeletingSectionId(null);
  };

  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    const payload = {
      subject_code: form.subject_code.trim(),
      subject_title: form.subject_title.trim(),
      description: form.description.trim() || null,
      subject_type: form.subject_type,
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
    setForm({ subject_code: subject.subject_code, subject_title: subject.subject_title, description: subject.description || "", subject_type: subject.subject_type || "Professional Subject" });
    setNotice(""); setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteSubject = async (subject) => {
    const confirmed = window.confirm(
      `Permanently delete ${subject.subject_code} — ${subject.subject_title}? This cannot be undone. Subjects with existing instructor offerings cannot be deleted; archive them instead.`
    );
    if (!confirmed) return;

    setDeletingId(subject.id);
    setError("");
    setNotice("");

    // Preserve historical teaching offerings and anything linked to them.
    const { count, error: usageError } = await supabase
      .from("teaching_subjects")
      .select("id", { count: "exact", head: true })
      .eq("subject_id", subject.id);

    if (usageError) {
      setError(usageError.message);
      setDeletingId(null);
      return;
    }

    if (count > 0) {
      setError("This subject is already assigned to an instructor. Archive it instead so classlists and historical records remain intact.");
      setDeletingId(null);
      return;
    }

    const { error: deleteError } = await supabase
      .from("subjects")
      .delete()
      .eq("id", subject.id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      if (editingId === subject.id) {
        setEditingId(null);
        setForm(emptyForm);
      }
      setNotice("Subject permanently deleted from the catalog.");
      await loadSubjects();
    }
    setDeletingId(null);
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
          <label>Subject type<select name="subject_type" value={form.subject_type} onChange={updateField}><option>General Subject</option><option>Professional Subject</option></select></label>
          <label className="subject-description">Description (optional)<textarea name="description" value={form.description} onChange={updateField} rows={2} placeholder="Brief subject description" /></label>
          <div className="subject-form-actions"><button className="admin-refresh" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Add subject"}</button>{editingId && <button className="admin-refresh" type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel edit</button>}</div>
        </form>
      </section>
      <section className="admin-panel subject-sections-panel">
        <div className="admin-panel-heading"><div><h2>Sections per subject</h2><p>Add, rename, or remove the section labels available for a selected subject.</p></div></div>
        <label className="subject-section-select">Subject
          <select value={selectedSectionSubjectId} onChange={(event) => { setSelectedSectionSubjectId(event.target.value); setEditingSectionId(null); setSectionName(""); setSectionYear("1st Year"); setError(""); setNotice(""); }}>
            <option value="">Select a subject</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.subject_code} — {subject.subject_title}</option>)}
          </select>
        </label>
        {selectedSectionSubjectId && <>
          <form className="subject-section-form" onSubmit={saveSection}>
            <label>Section name<input value={sectionName} onChange={(event) => setSectionName(event.target.value)} placeholder="e.g. A, B, C" maxLength={40} required /></label>
            <label>Year level<select value={sectionYear} onChange={(event) => setSectionYear(event.target.value)} required><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option><option>5th Year</option></select></label>
            <div className="subject-form-actions"><button className="admin-refresh" type="submit" disabled={savingSection}>{savingSection ? "Saving…" : editingSectionId ? "Update section" : "Add section"}</button>{editingSectionId && <button className="admin-refresh" type="button" onClick={() => { setEditingSectionId(null); setSectionName(""); }}>Cancel</button>}</div>
          </form>
          <div className="subject-section-list">
            {sections.map((section) => <div className="subject-section-item" key={section.id}><strong>{section.section_name} <span className="subject-section-year">· {section.year_level || "Year not set"}</span></strong><div className="subject-row-actions"><button type="button" onClick={() => editSection(section)}>Edit</button><button type="button" className="subject-delete-button" onClick={() => removeSection(section)} disabled={deletingSectionId === section.id}>{deletingSectionId === section.id ? "Removing…" : "Remove"}</button></div></div>)}
            {!sections.length && <p className="admin-empty">No sections have been added for this subject.</p>}
          </div>
        </>}
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Subject catalog</h2><p>{subjects.length} subject record(s)</p></div><button className="admin-refresh" type="button" onClick={loadSubjects} disabled={loading}>Refresh</button></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Code</th><th>Subject title</th><th>Type</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {subjects.map((subject) => <tr key={subject.id}><td><strong>{subject.subject_code}</strong></td><td>{subject.subject_title}</td><td>{subject.subject_type || "Professional Subject"}</td><td>{subject.description || "—"}</td><td><span className={subject.is_active ? "admin-status" : "subject-inactive"}>{subject.is_active ? "Active" : "Archived"}</span></td><td><div className="subject-row-actions"><button type="button" onClick={() => editSubject(subject)}>Edit</button><button type="button" onClick={() => toggleStatus(subject)}>{subject.is_active ? "Archive" : "Activate"}</button><button type="button" className="subject-delete-button" onClick={() => deleteSubject(subject)} disabled={deletingId === subject.id}>{deletingId === subject.id ? "Deleting…" : "Delete"}</button></div></td></tr>)}
          {!loading && subjects.length === 0 && <tr><td colSpan="6" className="admin-empty">No subjects in the catalog yet.</td></tr>}
          {loading && <tr><td colSpan="5" className="admin-empty">Loading subjects…</td></tr>}
        </tbody></table></div>
        <p className="admin-footnote">Subjects with existing instructor offerings cannot be permanently deleted. Archive those subjects to preserve classlists, enrollments, activities, and examination history.</p>
      </section>
    </section>
  );
}
