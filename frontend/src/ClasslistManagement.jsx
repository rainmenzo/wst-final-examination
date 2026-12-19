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
  const [registry, setRegistry] = useState([]);
  const [registryQuery, setRegistryQuery] = useState("");
  const [showArchivedStudents, setShowArchivedStudents] = useState(false);
  const [studentForm, setStudentForm] = useState({ studentid: "", firstname: "", lastname: "", email: "", sex: "Male", program: "BSIT", year_level: "1st Year", section: "" });
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [provisioningStudent, setProvisioningStudent] = useState(null);
  const [provisionPassword, setProvisionPassword] = useState("");
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState([]);
  const [transferTargets, setTransferTargets] = useState({});
  const [showDropped, setShowDropped] = useState(false);
  const [semesterFilter, setSemesterFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [schoolYearFilter, setSchoolYearFilter] = useState("all");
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


  const loadRegistry = async () => {
    const { data, error: e } = await supabase.from("students")
      .select("id, studentid, firstname, lastname, email, sex, program, year_level, section, is_active, auth_user_id, must_change_password")
      .order("lastname").order("firstname");
    if (e) setError(e.message);
    else setRegistry(data || []);
  };

  const resetStudentForm = () => {
    setStudentForm({ studentid: "", firstname: "", lastname: "", email: "", sex: "Male", program: "BSIT", year_level: "1st Year", section: "" });
    setEditingStudentId(null);
    setTemporaryPassword("");
    setShowStudentForm(false);
  };

  const saveStudent = async (event) => {
    event.preventDefault();
    setBusy("student-save"); setError(""); setNotice("");
    const payload = {
      studentid: studentForm.studentid.trim(), firstname: studentForm.firstname.trim(),
      lastname: studentForm.lastname.trim(), email: studentForm.email.trim().toLowerCase(),
      sex: studentForm.sex, program: studentForm.program.trim(), year_level: studentForm.year_level,
      section: studentForm.section.trim(),
      yearandsection: `MB ${studentForm.program.trim()} ${String(studentForm.year_level).match(/\d+/)?.[0] || studentForm.year_level}-${studentForm.section.trim()}`.trim(),
    };
    if (Object.values(payload).some((value) => !value)) {
      setError("Please complete all student fields."); setBusy(""); return;
    }
    if (editingStudentId) {
      const result = await supabase.from("students").update(payload).eq("id", editingStudentId);
      if (result.error) setError(result.error.code === "23505" ? "Student ID or email already exists." : result.error.message);
      else {
        setNotice("Student record updated. Existing login credentials were not changed.");
        resetStudentForm(); await loadRegistry();
        if (selectedId) await loadClasslist(selectedId);
      }
    } else {
      if (temporaryPassword.length < 8) {
        setError("Set a temporary password with at least 8 characters.");
        setBusy("");
        return;
      }
      const { data, error: createError } = await supabase.functions.invoke("student-auth", {
        body: { action: "create", student: payload, temporary_password: temporaryPassword },
      });
      if (createError || data?.error) {
        setError(data?.error || createError?.message || "Unable to create the student account.");
      } else {
        setNotice("Student record and Supabase Auth account created. The student must change the temporary password on first login.");
        resetStudentForm(); await loadRegistry();
        if (selectedId) await loadClasslist(selectedId);
      }
    }
    setBusy("");
  };

  const provisionExistingStudent = async (event) => {
    event.preventDefault();
    if (!provisioningStudent || provisionPassword.length < 8) {
      setError("Enter a temporary password with at least 8 characters.");
      return;
    }
    setBusy("provision-" + provisioningStudent.id); setError(""); setNotice("");
    const { data, error: invokeError } = await supabase.functions.invoke("student-auth", {
      body: { action: "provision-existing", student_id: provisioningStudent.id, temporary_password: provisionPassword },
    });
    if (invokeError || data?.error) {
      let responseMessage = data?.error || "";
      if (!responseMessage && invokeError?.context && typeof invokeError.context.clone === "function") {
        try {
          const responseBody = await invokeError.context.clone().json();
          responseMessage = responseBody?.error || responseBody?.message || "";
        } catch {
          // Keep the SDK error message when the response has no readable JSON body.
        }
      }
      setError(responseMessage || invokeError?.message || "Unable to provision student login.");
    } else {
      setNotice("Supabase Auth login created for " + fullName(provisioningStudent) + ". Give the temporary password to the student.");
      setProvisioningStudent(null); setProvisionPassword(""); await loadRegistry();
    }
    setBusy("");
  };

  const editStudent = (student) => {
    setStudentForm({ studentid: student.studentid || "", firstname: student.firstname || "", lastname: student.lastname || "", email: student.email || "", sex: student.sex || "Male", program: student.program || "BSIT", year_level: student.year_level || "1st Year", section: student.section || "" });
    setEditingStudentId(student.id); setShowStudentForm(true); setError(""); setNotice("");
  };

  const toggleStudentArchive = async (student) => {
    setBusy(String(student.id)); setError(""); setNotice("");
    const { error: e } = await supabase.from("students").update({ is_active: student.is_active === false }).eq("id", student.id);
    if (e) setError(e.message);
    else { setNotice(student.is_active === false ? "Student restored to the active registry." : "Student archived. Enrollments and history are preserved."); await loadRegistry(); }
    setBusy("");
  };

  const deleteStudent = async (student) => {
    if (!window.confirm("Permanently delete " + fullName(student) + " (" + student.studentid + ")? This is only allowed when the student has no enrollment history. Archive is safer for existing students.")) return;
    setBusy(String(student.id)); setError(""); setNotice("");
    const { count, error: checkError } = await supabase.from("classlist_enrollments")
      .select("id", { count: "exact", head: true }).eq("student_id", student.id);
    if (checkError) { setError(checkError.message); setBusy(""); return; }
    if (count > 0) { setError("This student has enrollment history and cannot be deleted. Archive the record instead."); setBusy(""); return; }
    const { count: attempts, error: attemptError } = await supabase.from("examination_summary")
      .select("id", { count: "exact", head: true }).eq("student_id", student.id);
    if (attemptError) { setError(attemptError.message); setBusy(""); return; }
    if (attempts > 0) { setError("This student has examination records and cannot be deleted. Archive the record instead."); setBusy(""); return; }
    const { count: violations, error: violationError } = await supabase.from("exam_violations")
      .select("id", { count: "exact", head: true }).eq("student_id", student.id);
    if (violationError) { setError(violationError.message); setBusy(""); return; }
    if (violations > 0) { setError("This student has examination violation history and cannot be deleted. Archive the record instead."); setBusy(""); return; }
    const { error: deleteError } = await supabase.from("students").delete().eq("id", student.id);
    if (deleteError) setError(deleteError.message);
    else { setNotice("Student record deleted."); await loadRegistry(); }
    setBusy("");
  };

  const loadOfferings = async () => {
    const { data, error: e } = await supabase.from("teaching_subjects")
      .select("id, user_id, subject_id, subject_code, subject_title, program, year_level, academic_year, semester, term")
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

  useEffect(() => { loadOfferings(); loadRegistry(); }, []);
  useEffect(() => { if (selectedId) loadClasslist(selectedId); }, [selectedId]);

  const searchStudents = async () => {
    const term = query.trim();
    if (term.length < 2) { setError("Enter at least two characters to search students."); return; }
    setBusy("search"); setError(""); setNotice("");
    const pattern = `%${term.replace(/[%_,]/g, " ")}%`;
    const { data, error: e } = await supabase.from("students")
      .select("id, studentid, firstname, lastname, email, sex, program, year_level, section")
      .eq("is_active", true)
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
      <section className="admin-panel classlist-top-filters">
        <div className="admin-panel-heading"><div><h2>Filter classlists</h2><p>Choose a subject, school year, and semester to narrow the teaching offerings.</p></div></div>
        <div className="classlist-filter-stack">
          <label className="classlist-subject-select">Subject
            <select value={subjectFilter} onChange={(event) => {
              const value = event.target.value;
              setSubjectFilter(value);
              const available = offerings.filter((item) =>
                (value === "all" || String(item.subject_id) === value) &&
                (schoolYearFilter === "all" || item.academic_year === schoolYearFilter) &&
                (semesterFilter === "all" || item.semester === semesterFilter)
              );
              setSelectedId(available[0]?.id || "");
            }}>
              <option value="all">All subjects</option>
              {[...new Map(offerings.map((item) => [String(item.subject_id), item])).values()]
                .sort((a, b) => String(a.subject_code || "").localeCompare(String(b.subject_code || "")))
                .map((item) => <option key={item.subject_id} value={String(item.subject_id)}>{item.subject_code} — {item.subject_title}</option>)}
            </select>
          </label>
          <label className="classlist-subject-select">School year
            <select value={schoolYearFilter} onChange={(event) => {
              const value = event.target.value;
              setSchoolYearFilter(value);
              const available = offerings.filter((item) =>
                (subjectFilter === "all" || String(item.subject_id) === subjectFilter) &&
                (value === "all" || item.academic_year === value) &&
                (semesterFilter === "all" || item.semester === semesterFilter)
              );
              setSelectedId(available[0]?.id || "");
            }}>
              <option value="all">All school years</option>
              {[...new Set(offerings.map((item) => item.academic_year).filter(Boolean))]
                .sort((a, b) => String(b).localeCompare(String(a), undefined, { numeric: true }))
                .map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </label>
          <label className="classlist-subject-select">Semester
            <select value={semesterFilter} onChange={(event) => {
              const value = event.target.value;
              setSemesterFilter(value);
              const available = offerings.filter((item) =>
                (subjectFilter === "all" || String(item.subject_id) === subjectFilter) &&
                (schoolYearFilter === "all" || item.academic_year === schoolYearFilter) &&
                (value === "all" || item.semester === value)
              );
              setSelectedId(available[0]?.id || "");
            }}>
              <option value="all">All semesters</option>
              {[...new Set(offerings.map((item) => item.semester).filter(Boolean))].sort().map((semester) => <option key={semester} value={semester}>{semester}</option>)}
            </select>
          </label>
          <label className="classlist-subject-select">Teaching offering
            <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} disabled={!offerings.filter((item) =>
              (subjectFilter === "all" || String(item.subject_id) === subjectFilter) &&
              (schoolYearFilter === "all" || item.academic_year === schoolYearFilter) &&
              (semesterFilter === "all" || item.semester === semesterFilter)
            ).length}>
              {offerings.filter((item) =>
                (subjectFilter === "all" || String(item.subject_id) === subjectFilter) &&
                (schoolYearFilter === "all" || item.academic_year === schoolYearFilter) &&
                (semesterFilter === "all" || item.semester === semesterFilter)
              ).map((item) => <option key={item.id} value={item.id}>{item.subject_code} — {item.subject_title} · {item.program} · {item.year_level} · {item.academic_year} {item.semester} {item.term}</option>)}
            </select>
          </label>
        </div>
        <div className="classlist-search-row"><input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") searchStudents(); }} placeholder="Enter student name or ID…" /><button type="button" className="admin-refresh" onClick={searchStudents} disabled={busy === "search"}>{busy === "search" ? "Searching…" : "Search students"}</button></div>
      </section>
      {error && <div className="admin-alert" role="alert">{error}</div>}
      {notice && <div className="admin-notice" role="status">{notice}</div>}

      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Student registry</h2><p>{registry.filter((student) => student.is_active !== false).length} active · {registry.filter((student) => student.is_active === false).length} archived · {registry.length} total</p></div><div className="category-list-controls"><label><input type="checkbox" checked={showArchivedStudents} onChange={(event) => setShowArchivedStudents(event.target.checked)} /> Show archived</label><button type="button" className="admin-refresh" onClick={() => { resetStudentForm(); setShowStudentForm(true); }}>+ Add student</button></div></div>
        {showStudentForm && <form className="subject-form category-form" onSubmit={saveStudent}>
          <div className="admin-panel-heading"><div><h3>{editingStudentId ? "Edit student" : "New student record"}</h3><p>New students receive a Supabase login. Provide a temporary password; the student must change it at first login. Editing a record does not reset credentials.</p></div></div>
          <div className="student-registry-form-grid">
            <label>Student ID<input value={studentForm.studentid} onChange={(e) => setStudentForm((v) => ({...v,studentid:e.target.value}))} required maxLength={50} /></label>
            <label>First name<input value={studentForm.firstname} onChange={(e) => setStudentForm((v) => ({...v,firstname:e.target.value}))} required maxLength={100} /></label>
            <label>Last name<input value={studentForm.lastname} onChange={(e) => setStudentForm((v) => ({...v,lastname:e.target.value}))} required maxLength={100} /></label>
            <label>Email<input type="email" value={studentForm.email} onChange={(e) => setStudentForm((v) => ({...v,email:e.target.value}))} required maxLength={150} /></label>
            <label>Sex<select value={studentForm.sex} onChange={(e) => setStudentForm((v) => ({...v,sex:e.target.value}))}><option>Male</option><option>Female</option><option>Other</option></select></label>
            <label>Program<input value={studentForm.program} onChange={(e) => setStudentForm((v) => ({...v,program:e.target.value}))} required /></label>
            <label>Year level<select value={studentForm.year_level} onChange={(e) => setStudentForm((v) => ({...v,year_level:e.target.value}))}><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option></select></label>
            <label>Section<input value={studentForm.section} onChange={(e) => setStudentForm((v) => ({...v,section:e.target.value}))} required placeholder="e.g. A" /></label>
            {!editingStudentId && <label className="student-temp-password-field">Temporary password<input type="password" value={temporaryPassword} onChange={(e) => setTemporaryPassword(e.target.value)} required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" /><small>Give this temporary password to the student. They must change it after their first login.</small></label>}
          </div>
          <div className="subject-form-actions"><button className="admin-refresh" type="submit" disabled={busy === "student-save"}>{busy === "student-save" ? "Saving…" : editingStudentId ? "Save changes" : "Add student"}</button><button className="admin-refresh" type="button" onClick={resetStudentForm}>Cancel</button></div>
        </form>}
        {provisioningStudent && <form className="subject-form category-form" onSubmit={provisionExistingStudent}>
          <div className="admin-panel-heading"><div><h3>Create login for {fullName(provisioningStudent)}</h3><p>{provisioningStudent.email} · {provisioningStudent.studentid}</p></div></div>
          <label>Temporary password<input type="password" value={provisionPassword} onChange={(e) => setProvisionPassword(e.target.value)} minLength={8} required autoComplete="new-password" placeholder="At least 8 characters" /><small>The student must change this password after their first login.</small></label>
          <div className="subject-form-actions"><button className="admin-refresh" type="submit" disabled={busy === "provision-" + provisioningStudent.id}>{busy === "provision-" + provisioningStudent.id ? "Creating…" : "Create login"}</button><button className="admin-refresh" type="button" onClick={() => { setProvisioningStudent(null); setProvisionPassword(""); }}>Cancel</button></div>
        </form>}
        <div className="classlist-search-row"><input value={registryQuery} onChange={(e) => setRegistryQuery(e.target.value)} placeholder="Search registry by student ID or name…" /><button type="button" className="admin-refresh" onClick={loadRegistry}>Refresh</button></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Student ID</th><th>Name</th><th>Sex</th><th>Program</th><th>Year</th><th>Section</th><th>Email</th><th>Status</th><th>Login</th><th>Actions</th></tr></thead><tbody>
          {registry.filter((student) => showArchivedStudents || student.is_active !== false).filter((student) => [student.studentid,student.firstname,student.lastname].some((v) => String(v || "").toLowerCase().includes(registryQuery.toLowerCase()))).map((student) => <tr key={student.id}><td>{student.studentid}</td><td><strong>{fullName(student)}</strong></td><td>{student.sex || "—"}</td><td>{student.program || "—"}</td><td>{student.year_level || "—"}</td><td>{student.section || "—"}</td><td>{student.email || "—"}</td><td><span className={student.is_active === false ? "subject-inactive" : "admin-status"}>{student.is_active === false ? "Archived" : "Active"}</span></td><td>{student.auth_user_id ? <span className="admin-status">Linked</span> : <button type="button" disabled={Boolean(busy) || student.is_active === false} onClick={() => { setProvisioningStudent(student); setProvisionPassword(""); setError(""); setNotice(""); }}>Create login</button>}</td><td><div className="subject-row-actions"><button type="button" onClick={() => editStudent(student)}>Edit</button><button type="button" disabled={Boolean(busy)} onClick={() => toggleStudentArchive(student)}>{student.is_active === false ? "Restore" : "Archive"}</button><button type="button" disabled={Boolean(busy)} onClick={() => deleteStudent(student)}>Delete</button></div></td></tr>)}
          {registry.length === 0 && <tr><td colSpan="10" className="admin-empty">No student records found.</td></tr>}
        </tbody></table></div>
        <p className="admin-footnote">Archiving preserves student details and history. Permanent deletion is blocked when enrollment history exists.</p>
      </section>
      <section className="admin-panel classlist-tools">
        <div className="admin-panel-heading"><div><h2>Selected subject offering</h2><p>Choose the classlist you want to manage.</p></div><button type="button" className="admin-refresh" onClick={() => { loadOfferings(); loadClasslist(); }} disabled={loading}>Refresh</button></div>
        {selected && <div className="admin-subject-meta"><span>{selected.program || "Program not set"}</span><span>{selected.year_level}</span><span>{selected.academic_year} · {selected.semester} · {selected.term}</span></div>}
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Add student to classlist</h2><p>Search the existing student registry by name or student ID.</p></div></div>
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
