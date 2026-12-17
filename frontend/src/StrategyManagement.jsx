import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

const blank = { strategy_name: "", description: "" };

export default function StrategyManagement() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRows = async () => {
    setLoading(true); setError("");
    const { data, error: queryError } = await supabase.from("teaching_strategy_options")
      .select("id, strategy_name, description, is_active, created_at, updated_at")
      .order("strategy_name", { ascending: true });
    if (queryError) setError(queryError.message);
    else setRows(data || []);
    setLoading(false);
  };

  useEffect(() => { loadRows(); }, []);

  const save = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    const payload = { strategy_name: form.strategy_name.trim(), description: form.description.trim() || null };
    if (!payload.strategy_name) { setError("Strategy name is required."); setSaving(false); return; }
    if (rows.some((row) => row.strategy_name.toLowerCase() === payload.strategy_name.toLowerCase() && row.id !== editingId)) {
      setError("A strategy with that name already exists."); setSaving(false); return;
    }
    const result = editingId
      ? await supabase.from("teaching_strategy_options").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", editingId)
      : await supabase.from("teaching_strategy_options").insert(payload);
    if (result.error) setError(result.error.code === "23505" ? "That strategy already exists." : result.error.message);
    else { setNotice(editingId ? "Strategy updated." : "Strategy added."); setForm(blank); setEditingId(null); await loadRows(); }
    setSaving(false);
  };

  const edit = (row) => { setEditingId(row.id); setForm({ strategy_name: row.strategy_name, description: row.description || "" }); setError(""); setNotice(""); };

  const toggleStatus = async (row) => {
    setError(""); setNotice("");
    const { error: updateError } = await supabase.from("teaching_strategy_options")
      .update({ is_active: !row.is_active, updated_at: new Date().toISOString() }).eq("id", row.id);
    if (updateError) setError(updateError.message);
    else { setNotice(row.is_active ? "Strategy archived. Existing teacher reports are retained." : "Strategy restored and available to teachers."); await loadRows(); }
  };

  const remove = async (row) => {
    if (!window.confirm(`Permanently delete "${row.strategy_name}" from the strategy choices? Existing reports that already use this name will remain unchanged.`)) return;
    const { error: deleteError } = await supabase.from("teaching_strategy_options").delete().eq("id", row.id);
    if (deleteError) setError(deleteError.message);
    else { setNotice("Strategy deleted."); if (editingId === row.id) { setEditingId(null); setForm(blank); } await loadRows(); }
  };

  const visible = rows.filter((row) => showArchived || row.is_active);

  return (
    <section className="admin-content">
      <div className="admin-page-heading"><div><p className="admin-eyebrow">SHARED ACADEMIC SETTINGS</p><h1>Strategy Management</h1><p>Maintain the teaching strategies available for instructors to select when creating strategy reports.</p></div></div>
      {error && <div className="admin-alert" role="alert">{error}</div>}
      {notice && <div className="admin-notice" role="status">{notice}</div>}
      <section className="admin-panel subject-form-panel">
        <div className="admin-panel-heading"><div><h2>{editingId ? "Update strategy" : "Add a strategy"}</h2><p>Active strategies will appear in the teacher-side strategy selector.</p></div></div>
        <form className="subject-form category-form" onSubmit={save}>
          <label>Strategy name<input value={form.strategy_name} onChange={(event) => setForm((current) => ({ ...current, strategy_name: event.target.value }))} placeholder="e.g. Think-Pair-Share" maxLength={120} required /></label>
          <label>Description (optional)<textarea rows={2} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="Briefly describe the strategy." /></label>
          <div className="subject-form-actions"><button className="admin-refresh" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Add strategy"}</button>{editingId && <button className="admin-refresh" type="button" onClick={() => { setEditingId(null); setForm(blank); }}>Cancel edit</button>}</div>
        </form>
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Teaching strategies</h2><p>{rows.filter((row) => row.is_active).length} active · {rows.length} total</p></div><div className="category-list-controls"><label><input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} /> Show archived</label><button type="button" className="admin-refresh" onClick={loadRows} disabled={loading}>Refresh</button></div></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Strategy</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {visible.map((row) => <tr key={row.id}><td><strong>{row.strategy_name}</strong></td><td>{row.description || "—"}</td><td><span className={row.is_active ? "admin-status" : "subject-inactive"}>{row.is_active ? "Active" : "Archived"}</span></td><td><div className="subject-row-actions"><button type="button" onClick={() => edit(row)}>Edit</button><button type="button" onClick={() => toggleStatus(row)}>{row.is_active ? "Archive" : "Restore"}</button><button type="button" onClick={() => remove(row)}>Delete</button></div></td></tr>)}
          {!loading && visible.length === 0 && <tr><td colSpan="4" className="admin-empty">No {showArchived ? "" : "active "}strategies yet.</td></tr>}
          {loading && <tr><td colSpan="4" className="admin-empty">Loading strategies…</td></tr>}
        </tbody></table></div>
        <p className="admin-footnote">Archiving removes a strategy from future teacher selections while preserving existing reports. Deleting removes only the reusable choice; saved report text remains unchanged.</p>
      </section>
    </section>
  );
}
