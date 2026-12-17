import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import "./ClasslistManagement.css";

const fullName = (student) => [student?.firstname, student?.lastname].filter(Boolean).join(" ") || "Unnamed student";

export default function ClasslistManagement() {
  const [offerings, setOfferings] = useState([]);
  const [activePeriods, setActivePeriods] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState([]);
  const [transferTargets, setTransferTargets] = useState({});
  const [showDropped, setShowDropped] = useState(false);
  const [semesterFilter, setSemesterFilter] = useState("all");
  const [sectionFilter, setSectionFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name-asc");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selected = offerings.find((item) => item.id === selectedId);
  const studentMap = useMemo(() => new Map(students.map((item) => [item.id, item])), [students]);
  const rows = enrollments.filter((item) => showDropped || item.enrollment_status === "enrolled")
    .filter((item) => sectionFilter === "all" || (item.section || studentMap.get(item.student_id)?.section || "") === sectionFilter)
    .filter((item) => yearFilter === "all" || String(item.year_level || studentMap.get(item.student_id)?.year_level || "") === yearFilter)
    .sort((a, b) => {
      const sa = studentMap.get(a.student_id) || {}, sb = studentMap.get(b.student_id) || {};
      const getValue = (row, student) => sortBy.startsWith("name") ? fullName(student).toLowerCase()
        : sortBy.startsWith("id") ? String(student.studentid || row.student_id).toLowerCase()
        : sortBy === "section-asc" ? String(row.section || student.section || "").toLowerCase()
        : sortBy === "year-asc" ? String(row.year_level || student.year_level || "").toLowerCase()
        : sortBy === "sex-asc" ? String(student.sex || "").toLowerCase() : fullName(student).toLowerCase();
      const result = getValue(a, sa).localeCompare(getValue(b, sb), undefined, { numeric: true });
      return sortBy.endsWith("-desc") ? -result : result;
    });

  const loadOfferings = async () => {
    const { data, error: e } = await supabase.from("teaching_subjects")
      .select("id, user_id, subject_code, subject_title, program, year_level, academic_year, semester, term")
      .order("subject_code");
    if (e) { setError(e.message); return; }
    setOfferings(data || []);
    if (!selectedId && data?.length) setSelectedId(data[0].id);
    const { data: periods, error: periodError } = await supabase.from("academic_periods")
      .select("id, academic_year, semester, term")
      .eq("is_active", true)
      .order("academic_year", { ascending: false })
      .order("semester")
      .order("term");
    if (periodError) setError(periodError.message);
    else setActivePeriods(periods || []);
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
        .select("id, studentid, firstname, lastname, email, sex, program, year_level, section")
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
      .select("id, studentid, firstname, lastname, email, sex, program, year_level, section")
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
        <div className="classlist-filter-stack">
          <label className="classlist-subject-select">Semester
            <select value={semesterFilter} onChange={(event) => { const value = event.target.value; setSemesterFilter(value); const available = offerings.filter((item) => value === "all" || item.semester === value); if (available.length) setSelectedId(available[0].id); }}>
              <option value="all">All semesters</option>
              {[...new Set(activePeriods.map((period) => period.semester).filter(Boolean))].sort().map((semester) => <option key={semester} value={semester}>{semester}</option>)}
            </select>
          </label>
          <label className="classlist-subject-select">Teaching subject
            <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} disabled={!offerings.filter((item) => semesterFilter === "all" || item.semester === semesterFilter).length}>
              {offerings.filter((item) => semesterFilter === "all" || item.semester === semesterFilter).map((item) => <option key={item.id} value={item.id}>{item.subject_code} — {item.subject_title} · {item.year_level} · {item.academic_year} {item.semester} {item.term}</option>)}
            </select>
          </label>
        </div>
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
        <div className="classlist-filter-stack">
          <label className="classlist-subject-select">Section
            <select value={sectionFilter} onChange={(event) => setSectionFilter(event.target.value)}><option value="all">All sections</option>{[...new Set(enrollments.map((item) => item.section || studentMap.get(item.student_id)?.section).filter(Boolean))].sort().map((value) => <option key={value} value={value}>{value}</option>)}</select>
          </label>
          <label className="classlist-subject-select">Year level
            <select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}><option value="all">All year levels</option>{[...new Set(enrollments.map((item) => item.year_level || studentMap.get(item.student_id)?.year_level).filter(Boolean).map(String))].sort((a,b) => a.localeCompare(b, undefined, {numeric:true})).map((value) => <option key={value} value={value}>{value}</option>)}</select>
          </label>
          <label className="classlist-subject-select">Sort by
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="name-asc">Name (A–Z)</option><option value="name-desc">Name (Z–A)</option><option value="id-asc">Student ID (ascending)</option><option value="id-desc">Student ID (descending)</option><option value="section-asc">Section</option><option value="year-asc">Year level</option><option value="sex-asc">Sex</option></select>
          </label>
        </div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Student ID</th><th>Student name</th><th>Sex</th><th>Year level</th><th>Section</th><th>Email</th><th>Status</th><th>Manage</th></tr></thead><tbody>
          {rows.map((row) => { const student = studentMap.get(row.student_id); return <tr key={row.id}><td>{student?.studentid || row.student_id}</td><td><strong>{fullName(student)}</strong></td><td>{student?.sex || "—"}</td><td>{row.year_level || student?.year_level || "—"}</td><td>{row.section || student?.section || "—"}</td><td>{student?.email || "—"}</td><td><span className={row.enrollment_status === "enrolled" ? "admin-status" : "subject-inactive"}>{row.enrollment_status}</span></td><td><div className="classlist-row-actions">{row.enrollment_status === "enrolled" ? <><select aria-label="Transfer destination" value={transferTargets[row.id] || ""} onChange={(event) => setTransferTargets((current) => ({ ...current, [row.id]: event.target.value }))}><option value="">Transfer to…</option>{offerings.filter((item) => item.id !== selectedId).map((item) => <option key={item.id} value={item.id}>{item.subject_code} · {item.year_level}</option>)}</select><button type="button" disabled={Boolean(busy)} onClick={() => transfer(row)}>Transfer</button><button type="button" disabled={Boolean(busy)} onClick={() => setStatus(row, "dropped")}>Drop</button></> : <button type="button" disabled={Boolean(busy)} onClick={() => setStatus(row, "enrolled")}>Reactivate</button>}</div></td></tr>; })}
          {!loading && rows.length === 0 && <tr><td colSpan="8" className="admin-empty">No classlist records for this subject.</td></tr>}
          {loading && <tr><td colSpan="8" className="admin-empty">Loading classlist…</td></tr>}
        </tbody></table></div>
        <p className="admin-footnote">Drop and transfer actions update enrollment status; they do not delete student records, exam attempts, or historical enrollments. Please verify the selected subject before confirming changes.</p>
      </section>
    </section>
  );
}
