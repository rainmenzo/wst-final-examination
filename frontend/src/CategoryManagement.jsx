import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

const types = {
  assignments: { table: "assignment_categories", title: "Assignment Categories", singular: "assignment category", description: "Shared categories instructors can choose when creating assignments." },
  assessments: { table: "assessment_categories", title: "Assessment Categories", singular: "assessment category", description: "Shared categories instructors can choose when creating assessments." },
};

const blank = { category_name: "", description: "" };

export default function CategoryManagement() {
  const [kind, setKind] = useState("assignments");
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const config = types[kind];

  const loadRows = async () => {
    setLoading(true); setError("");
    const { data, error: queryError } = await supabase.from(config.table)
      .select("id, category_name, description, is_active, created_at, updated_at")
      .order("category_name", { ascending: true });
    if (queryError) setError(queryError.message);
    else setRows(data || []);
    setLoading(false);
  };

  useEffect(() => {
    setForm(blank); setEditingId(null); setNotice(""); setError("");
    loadRows();
  }, [kind]);

  const save = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    const payload = { category_name: form.category_name.trim(), description: form.description.trim() || null };
    if (!payload.category_name) { setError("Category name is required."); setSaving(false); return; }
    const duplicate = rows.some((row) => row.category_name.toLowerCase() === payload.category_name.toLowerCase() && row.id !== editingId);
    if (duplicate) { setError("A category with that name already exists in this list."); setSaving(false); return; }
    const result = editingId
      ? await supabase.from(config.table).update({ ...payload, updated_at: new Date().toISOString() }).eq("id", editingId)
      : await supabase.from(config.table).insert(payload);
    if (result.error) setError(result.error.code === "23505" ? "That category name already exists." : result.error.message);
    else {
      setNotice(editingId ? "Category updated." : "Category created.");
      setForm(blank); setEditingId(null); await loadRows();
    }
    setSaving(false);
  };

  const edit = (row) => {
    setEditingId(row.id); setForm({ category_name: row.category_name, description: row.description || "" });
    setError(""); setNotice("");
  };

  const toggleStatus = async (row) => {
    setError(""); setNotice("");
    const { error: updateError } = await supabase.from(config.table)
      .update({ is_active: !row.is_active, updated_at: new Date().toISOString() }).eq("id", row.id);
    if (updateError) setError(updateError.message);
    else { setNotice(row.is_active ? "Category archived. Existing records are retained." : "Category activated."); await loadRows(); }
  };

  const visible = rows.filter((row) => showArchived || row.is_active);

  return (
    <section className="admin-content">
      <div className="admin-page-heading"><div><p className="admin-eyebrow">SHARED ACADEMIC SETTINGS</p><h1>Category Management</h1><p>Define reusable categories for all instructors. Instructors can view active categories when preparing class activities.</p></div></div>
      <div className="category-tabs" role="tablist" aria-label="Category type">
        <button type="button" role="tab" aria-selected={kind === "assignments"} className={kind === "assignments" ? "selected" : ""} onClick={() => setKind("assignments")}>Assignment Categories</button>
        <button type="button" role="tab" aria-selected={kind === "assessments"} className={kind === "assessments" ? "selected" : ""} onClick={() => setKind("assessments")}>Assessment Categories</button>
      </div>
      {error && <div className="admin-alert" role="alert">{error}</div>}
      {notice && <div className="admin-notice" role="status">{notice}</div>}
      <section className="admin-panel subject-form-panel">
        <div className="admin-panel-heading"><div><h2>{editingId ? "Edit category" : "Add " + config.singular}</h2><p>{config.description}</p></div></div>
        <form className="subject-form category-form" onSubmit={save}>
          <label>Category name<input value={form.category_name} onChange={(event) => setForm((current) => ({ ...current, category_name: event.target.value }))} placeholder={kind === "assignments" ? "e.g. Individual Activity" : "e.g. Written Examination"} maxLength={100} required /></label>
          <label>Description (optional)<textarea rows={2} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="Explain when this category should be used." /></label>
          <div className="subject-form-actions"><button className="admin-refresh" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Add category"}</button>{editingId && <button className="admin-refresh" type="button" onClick={() => { setEditingId(null); setForm(blank); }}>Cancel edit</button>}</div>
        </form>
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>{config.title}</h2><p>{rows.filter((row) => row.is_active).length} active · {rows.length} total</p></div><div className="category-list-controls"><label><input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} /> Show archived</label><button type="button" className="admin-refresh" onClick={loadRows} disabled={loading}>Refresh</button></div></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Category</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {visible.map((row) => <tr key={row.id}><td><strong>{row.category_name}</strong></td><td>{row.description || "—"}</td><td><span className={row.is_active ? "admin-status" : "subject-inactive"}>{row.is_active ? "Active" : "Archived"}</span></td><td><div className="subject-row-actions"><button type="button" onClick={() => edit(row)}>Edit</button><button type="button" onClick={() => toggleStatus(row)}>{row.is_active ? "Archive" : "Activate"}</button></div></td></tr>)}
          {!loading && visible.length === 0 && <tr><td colSpan="4" className="admin-empty">No {showArchived ? "" : "active "}categories yet.</td></tr>}
          {loading && <tr><td colSpan="4" className="admin-empty">Loading categories…</td></tr>}
        </tbody></table></div>
        <p className="admin-footnote">Archiving hides a category from future selections. It does not delete historical assignments, assessments, or related records.</p>
      </section>
    </section>
  );
}
