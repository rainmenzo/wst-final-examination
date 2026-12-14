import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

const blankPeriod = { academic_year: "", semester: "", term: "", start_date: "", end_date: "", is_active: false };

export default function AcademicManagement() {
  const [periods, setPeriods] = useState([]);
  const [form, setForm] = useState(blankPeriod);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadPeriods = async () => {
    setLoading(true); setError("");
    const { data, error: queryError } = await supabase
      .from("academic_periods")
      .select("id, academic_year, semester, term, start_date, end_date, is_active, created_at")
      .order("academic_year", { ascending: false })
      .order("semester")
      .order("term");
    if (queryError) setError(queryError.message);
    else setPeriods(data || []);
    setLoading(false);
  };

  useEffect(() => { loadPeriods(); }, []);

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const resetForm = () => { setForm(blankPeriod); setEditingId(null); };

  const savePeriod = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      setError("End date must be on or after the start date."); setSaving(false); return;
    }
    const payload = {
      academic_year: form.academic_year.trim(),
      semester: form.semester.trim(),
      term: form.term.trim(),
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      is_active: Boolean(form.is_active),
    };
    if (!payload.academic_year || !payload.semester || !payload.term) {
      setError("Academic year, semester, and term are required."); setSaving(false); return;
    }

    let result;
    if (payload.is_active) {
      const previousActive = periods.find((item) => item.is_active && item.id !== editingId);
      const { error: deactivateError } = await supabase.from("academic_periods").update({ is_active: false }).eq("is_active", true).neq("id", editingId || "00000000-0000-0000-0000-000000000000");
      if (deactivateError) { setError(deactivateError.message); setSaving(false); return; }
      result = editingId
        ? await supabase.from("academic_periods").update(payload).eq("id", editingId)
        : await supabase.from("academic_periods").insert(payload);
      if (result.error && previousActive) {
        await supabase.from("academic_periods").update({ is_active: true }).eq("id", previousActive.id);
      }
    } else {
      result = editingId
        ? await supabase.from("academic_periods").update(payload).eq("id", editingId)
        : await supabase.from("academic_periods").insert(payload);
    }

    if (result.error) setError(result.error.code === "23505" ? "That academic year, semester, and term already exist." : result.error.message);
    else {
      setNotice(editingId ? "Academic period updated." : "Academic period created.");
      resetForm(); await loadPeriods();
    }
    setSaving(false);
  };

  const editPeriod = (period) => {
    setEditingId(period.id);
    setForm({
      academic_year: period.academic_year || "",
      semester: period.semester || "",
      term: period.term || "",
      start_date: period.start_date || "",
      end_date: period.end_date || "",
      is_active: Boolean(period.is_active),
    });
    setError(""); setNotice("");
  };

  const toggleActive = async (period) => {
    setError(""); setNotice("");
    if (period.is_active) {
      setError("The active academic period cannot be deactivated without selecting another active period. Edit another period and mark it active.");
      return;
    }
    const previousActive = periods.find((item) => item.is_active);
    const { error: deactivateError } = await supabase.from("academic_periods").update({ is_active: false }).eq("is_active", true);
    if (deactivateError) { setError(deactivateError.message); return; }
    const { error: activateError } = await supabase.from("academic_periods").update({ is_active: true }).eq("id", period.id);
    if (activateError) {
      if (previousActive) await supabase.from("academic_periods").update({ is_active: true }).eq("id", previousActive.id);
      setError(activateError.message);
    } else { setNotice("Active academic period changed."); await loadPeriods(); }
  };

  return (
    <section className="admin-content">
      <div className="admin-page-heading"><div><p className="admin-eyebrow">ACADEMIC SETUP</p><h1>Academic Management</h1><p>Create and manage academic years, semesters, and terms. Names are flexible and are not hardcoded.</p></div></div>
      {error && <div className="admin-alert" role="alert">{error}</div>}
      {notice && <div className="admin-notice" role="status">{notice}</div>}
      <section className="admin-panel subject-form-panel">
        <div className="admin-panel-heading"><div><h2>{editingId ? "Edit academic period" : "Create academic period"}</h2><p>Set an optional date range and choose whether this is the current active period.</p></div></div>
        <form className="subject-form academic-period-form" onSubmit={savePeriod}>
          <label>Academic year<input name="academic_year" value={form.academic_year} onChange={updateField} placeholder="e.g. 2026-2027" maxLength={20} required /></label>
          <label>Semester<input name="semester" value={form.semester} onChange={updateField} placeholder="e.g. 1st Semester" maxLength={50} required /></label>
          <label>Term<input name="term" value={form.term} onChange={updateField} placeholder="e.g. Midterm" maxLength={50} required /></label>
          <label>Start date<input type="date" name="start_date" value={form.start_date} onChange={updateField} /></label>
          <label>End date<input type="date" name="end_date" value={form.end_date} onChange={updateField} min={form.start_date || undefined} /></label>
          <label className="academic-active-check"><input type="checkbox" name="is_active" checked={form.is_active} onChange={updateField} /> Set as the active academic period</label>
          <div className="subject-form-actions"><button className="admin-refresh" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Create period"}</button>{editingId && <button className="admin-refresh" type="button" onClick={resetForm}>Cancel edit</button>}</div>
        </form>
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Academic periods</h2><p>{periods.length} period record(s)</p></div><button className="admin-refresh" type="button" onClick={loadPeriods} disabled={loading}>Refresh</button></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Academic year</th><th>Semester</th><th>Term</th><th>Date range</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {periods.map((period) => <tr key={period.id}><td><strong>{period.academic_year}</strong></td><td>{period.semester}</td><td>{period.term}</td><td>{period.start_date || "—"} to {period.end_date || "—"}</td><td><span className={period.is_active ? "admin-status" : "subject-inactive"}>{period.is_active ? "Active" : "Inactive"}</span></td><td><div className="subject-row-actions"><button type="button" onClick={() => editPeriod(period)}>Edit</button>{!period.is_active && <button type="button" onClick={() => toggleActive(period)}>Set active</button>}</div></td></tr>)}
          {!loading && periods.length === 0 && <tr><td colSpan="6" className="admin-empty">No academic periods created yet.</td></tr>}
          {loading && <tr><td colSpan="6" className="admin-empty">Loading academic periods…</td></tr>}
        </tbody></table></div>
        <p className="admin-footnote">Academic periods already linked to teaching subject offerings are retained. This screen does not delete periods or rewrite historical exam records.</p>
      </section>
    </section>
  );
}
