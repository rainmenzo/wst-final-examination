import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";

const fullName = (student) => [student?.firstname, student?.lastname].filter(Boolean).join(" ") || "Unnamed student";

export default function ClasslistManagement() {
  const [offerings, setOfferings] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState([]);
  const [transferTargets, setTransferTargets] = useState({});
  const [showDropped, setShowDropped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selected = offerings.find((item) => item.id === selectedId);
  const studentMap = useMemo(() => new Map(students.map((item) => [item.id, item])), [students]);
  const rows = enrollments.filter((item) => showDropped || item.enrollment_status === "enrolled");

  const loadOfferings = async () => {
    const { data, error: e } = await supabase.from("teaching_subjects")
      .select("id, user_id, subject_code, subject_title, program, year_level, academic_year, semester, term")
      .order("subject_code");
    if (e) { setError(e.message); return; }
    setOfferings(data || []);
    if (!selectedId && data?.length) setSelectedId(data[0].id);
  };

  const loadClasslist = async (subjectId = selectedId) => {
    if (!subjectId) { setEnrollments([]); setStudents([]); return; }
    setLoading(true); setError("");
    const { data, error: e } = await supabase.from("classlist_enrollments")
      .select("id, student_id, program, year_level, section, enrollment_status, enrolled_at")
      .eq("teaching_subject_id", subjectId)
      .order("section").order("student_id");
    if (e) { setError(e.message); setLoading(false); return; }
    const ids = [...new Set((data || []).map((item) => item.student_id))];
    let studentRows = [];
    if (ids.length) {
      const result = await supabase.from("students")
        .select("id, studentid, firstname, lastname, email, program, year_level, section")
        .in("id", ids);
      if (result.error) { setError(result.error.message); setLoading(false); return; }
      studentRows = result.data || [];
    }
    setEnrollments(data || []);
    setStudents(studentRows);
    setLoading(false);
  };

  useEffect(() => { loadOfferings(); }, []);
  useEffect(() => { if (selectedId) loadClasslist(selectedId); }, [selectedId]);

  const searchStudents = async () => {
    const term = query.trim();
    if (term.length < 2) { setError("Enter at least two characters to search students."); return; }
    setBusy("search"); setError(""); setNotice("");
    const pattern = `%${term.replace(/[%_,]/g, " ")}%`;
    const { data, error: e } = await supabase.from("students")
      .select("id, studentid, firstname, lastname, email, program, year_level, section")
      .or(`studentid.ilike.${pattern},firstname.ilike.${pattern},lastname.ilike.${pattern}`)
      .limit(25).order("lastname");
    if (e) setError(e.message);
    else setMatches(data || []);
    setBusy("");
  };

  const enroll = async (student) => {
    if (!selected) return;
    if (selected.program && student.program && selected.program !== student.program) {
      setError("This student belongs to a different program and cannot be added to this offering.");
      return;
    }
    if (selected.year_level && student.year_level && selected.year_level !== student.year_level) {
      setError("This student belongs to a different year level and cannot be added to this offering.");
      return;
    }
    setBusy(String(student.id)); setError(""); setNotice("");
    const existing = enrollments.find((item) => item.student_id === student.id);
    let result;
    if (existing) {
      if (existing.enrollment_status === "enrolled") {
        setError("This student is already enrolled in the selected class.");
        setBusy(""); return;
      }
      result = await supabase.from("classlist_enrollments")
        .update({ enrollment_status: "enrolled", program: student.program, year_level: student.year_level, section: student.section })
        .eq("id", existing.id);
    } else {
      result = await supabase.from("classlist_enrollments").insert({
        teaching_subject_id: selected.id,
        student_id: student.id,
        enrollment_status: "enrolled",
        program: student.program,
        year_level: student.year_level,
        section: student.section,
      });
    }
    if (result.error) setError(result.error.code === "23505" ? "This student already has an enrollment record for this class." : result.error.message);
    else {
      setNotice(`${fullName(student)} enrolled successfully.`);
      setMatches((current) => current.filter((item) => item.id !== student.id));
      await loadClasslist(selected.id);
    }
    setBusy("");
  };

  const setStatus = async (row, status) => {
    setBusy(String(row.id)); setError(""); setNotice("");
    const { error: e } = await supabase.from("classlist_enrollments")
      .update({ enrollment_status: status }).eq("id", row.id);
    if (e) setError(e.message);
    else { setNotice(status === "dropped" ? "Student removed from this classlist. Enrollment history retained." : "Student enrollment reactivated."); await loadClasslist(); }
    setBusy("");
  };

  const transfer = async (row) => {
    const targetId = transferTargets[row.id];
    const target = offerings.find((item) => item.id === targetId);
    const student = studentMap.get(row.student_id);
    if (!target || !student) { setError("Choose a destination class first."); return; }
    if (target.id === selectedId) { setError("Choose a different destination class."); return; }
    if (target.program && student.program && target.program !== student.program) { setError("Destination class belongs to a different program."); return; }
    if (target.year_level && student.year_level && target.year_level !== student.year_level) { setError("Destination class belongs to a different year level."); return; }

    setBusy(`transfer-${row.id}`); setError(""); setNotice("");
    const { data: existing, error: lookupError } = await supabase.from("classlist_enrollments")
      .select("id, enrollment_status").eq("teaching_subject_id", target.id).eq("student_id", row.student_id).maybeSingle();
    if (lookupError) { setError(lookupError.message); setBusy(""); return; }
    if (existing?.enrollment_status === "enrolled") { setError("Student is already enrolled in the destination class."); setBusy(""); return; }

    const { error: dropError } = await supabase.from("classlist_enrollments")
      .update({ enrollment_status: "dropped" }).eq("id", row.id);
    if (dropError) { setError(dropError.message); setBusy(""); return; }

    const destinationResult = existing
      ? await supabase.from("classlist_enrollments").update({ enrollment_status: "enrolled", program: student.program, year_level: student.year_level, section: student.section }).eq("id", existing.id)
      : await supabase.from("classlist_enrollments").insert({ teaching_subject_id: target.id, student_id: student.id, enrollment_status: "enrolled", program: student.program, year_level: student.year_level, section: student.section });

    if (destinationResult.error) {
      await supabase.from("classlist_enrollments").update({ enrollment_status: "enrolled" }).eq("id", row.id);
      setError(`Transfer could not be completed: ${destinationResult.error.message}. The original enrollment was restored.`);
    } else {
      setNotice(`${fullName(student)} transferred to ${target.subject_code}.`);
      await loadClasslist();
    }
    setBusy("");
  };

  return (
    <section className="admin-content">
      <div className="admin-page-heading"><div><p className="admin-eyebrow">STUDENT RECORDS</p><h1>Classlist Management</h1><p>Enroll students, transfer between subject offerings, and manage enrollment status without deleting history.</p></div></div>
      {error && <div className="admin-alert" role="alert">{error}</div>}
      {notice && <div className="admin-notice" role="status">{notice}</div>}
      <section className="admin-panel classlist-tools">
        <div className="admin-panel-heading"><div><h2>Selected subject offering</h2><p>Choose the classlist you want to manage.</p></div><button type="button" className="admin-refresh" onClick={() => { loadOfferings(); loadClasslist(); }} disabled={loading}>Refresh</button></div>
        <label className="classlist-subject-select">Teaching subject
          <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} disabled={!offerings.length}>
            {offerings.map((item) => <option key={item.id} value={item.id}>{item.subject_code} — {item.subject_title} · {item.year_level} · {item.academic_year} {item.semester} {item.term}</option>)}
          </select>
        </label>
        {selected && <div className="admin-subject-meta"><span>{selected.program || "Program not set"}</span><span>{selected.year_level}</span><span>{selected.academic_year} · {selected.semester} · {selected.term}</span></div>}
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Add student to classlist</h2><p>Search the existing student registry by name or student ID.</p></div></div>
        <div className="classlist-search-row"><input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") searchStudents(); }} placeholder="Enter student name or ID…" /><button type="button" className="admin-refresh" onClick={searchStudents} disabled={busy === "search"}>{busy === "search" ? "Searching…" : "Search students"}</button></div>
        {matches.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Student ID</th><th>Name</th><th>Program / Year / Section</th><th>Action</th></tr></thead><tbody>
          {matches.map((student) => <tr key={student.id}><td>{student.studentid}</td><td><strong>{fullName(student)}</strong></td><td>{[student.program, student.year_level, student.section].filter(Boolean).join(" · ")}</td><td><button className="subject-action-button" type="button" disabled={Boolean(busy)} onClick={() => enroll(student)}>{busy === String(student.id) ? "Adding…" : "Enroll"}</button></td></tr>)}
        </tbody></table></div>}
        {matches.length === 0 && query.trim().length >= 2 && <p className="admin-footnote">No search results yet. Select Search students to look up the registry.</p>}
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Classlist records</h2><p>{enrollments.filter((item) => item.enrollment_status === "enrolled").length} enrolled · {enrollments.filter((item) => item.enrollment_status !== "enrolled").length} historical/dropped</p></div><label className="classlist-history-toggle"><input type="checkbox" checked={showDropped} onChange={(event) => setShowDropped(event.target.checked)} /> Show dropped records</label></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Student ID</th><th>Student name</th><th>Section</th><th>Email</th><th>Status</th><th>Manage</th></tr></thead><tbody>
          {rows.map((row) => { const student = studentMap.get(row.student_id); return <tr key={row.id}><td>{student?.studentid || row.student_id}</td><td><strong>{fullName(student)}</strong></td><td>{row.section || "—"}</td><td>{student?.email || "—"}</td><td><span className={row.enrollment_status === "enrolled" ? "admin-status" : "subject-inactive"}>{row.enrollment_status}</span></td><td><div className="classlist-row-actions">{row.enrollment_status === "enrolled" ? <><select aria-label="Transfer destination" value={transferTargets[row.id] || ""} onChange={(event) => setTransferTargets((current) => ({ ...current, [row.id]: event.target.value }))}><option value="">Transfer to…</option>{offerings.filter((item) => item.id !== selectedId).map((item) => <option key={item.id} value={item.id}>{item.subject_code} · {item.year_level}</option>)}</select><button type="button" disabled={Boolean(busy)} onClick={() => transfer(row)}>Transfer</button><button type="button" disabled={Boolean(busy)} onClick={() => setStatus(row, "dropped")}>Drop</button></> : <button type="button" disabled={Boolean(busy)} onClick={() => setStatus(row, "enrolled")}>Reactivate</button>}</div></td></tr>; })}
          {!loading && rows.length === 0 && <tr><td colSpan="6" className="admin-empty">No classlist records for this subject.</td></tr>}
          {loading && <tr><td colSpan="6" className="admin-empty">Loading classlist…</td></tr>}
        </tbody></table></div>
        <p className="admin-footnote">Drop and transfer actions update enrollment status; they do not delete student records, exam attempts, or historical enrollments. Please verify the selected subject before confirming changes.</p>
      </section>
    </section>
  );
}
