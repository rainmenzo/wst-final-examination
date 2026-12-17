import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import "./AdminDashboard.css";
import SubjectManagement from "./SubjectManagement";
import InstructorManagement from "./InstructorManagement";
import InstructorInvite from "./InstructorInvite";
import AcademicManagement from "./AcademicManagement";
import CategoryManagement from "./CategoryManagement";
import ClasslistManagement from "./ClasslistManagement";
import StrategyManagement from "./StrategyManagement";
import "./SubjectManagement.css";

const displayName = (student) =>
  [student?.firstname, student?.lastname].filter(Boolean).join(" ") || "Unnamed student";

export default function AdminDashboard({ onSignOut }) {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [loadingClasslist, setLoadingClasslist] = useState(false);
  const [error, setError] = useState("");
  const [activePage, setActivePage] = useState("classlists");

  const selectedSubject = subjects.find((subject) => subject.id === selectedSubjectId);

  useEffect(() => {
    let cancelled = false;

    const loadSubjects = async () => {
      setLoadingSubjects(true);
      setError("");

      const { data, error: queryError } = await supabase
        .from("teaching_subjects")
        .select("id, subject_code, subject_title, program, year_level, academic_year, semester, term")
        .order("subject_code", { ascending: true });

      if (cancelled) return;
      if (queryError) {
        setError(queryError.message);
        setSubjects([]);
      } else {
        const records = data || [];
        setSubjects(records);
        if (records.length) setSelectedSubjectId(records[0].id);
      }
      setLoadingSubjects(false);
    };

    loadSubjects();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!selectedSubjectId) {
      setEnrollments([]);
      setStudents([]);
      return;
    }

    let cancelled = false;

    const loadClasslist = async () => {
      setLoadingClasslist(true);
      setError("");

      const { data: enrollmentRows, error: enrollmentError } = await supabase
        .from("classlist_enrollments")
        .select("id, student_id, program, year_level, section, enrollment_status, enrolled_at")
        .eq("teaching_subject_id", selectedSubjectId)
        .eq("enrollment_status", "enrolled")
        .order("section", { ascending: true })
        .order("student_id", { ascending: true });

      if (cancelled) return;
      if (enrollmentError) {
        setError(enrollmentError.message);
        setEnrollments([]);
        setStudents([]);
        setLoadingClasslist(false);
        return;
      }

      const ids = (enrollmentRows || []).map((row) => row.student_id);
      let studentRows = [];

      if (ids.length) {
        const { data, error: studentError } = await supabase
          .from("students")
          .select("id, studentid, firstname, lastname, email")
          .in("id", ids);

        if (cancelled) return;
        if (studentError) {
          setError(studentError.message);
          setEnrollments([]);
          setStudents([]);
          setLoadingClasslist(false);
          return;
        }
        studentRows = data || [];
      }

      if (!cancelled) {
        setEnrollments(enrollmentRows || []);
        setStudents(studentRows);
        setLoadingClasslist(false);
      }
    };

    loadClasslist();
    return () => { cancelled = true; };
  }, [selectedSubjectId]);

  const studentById = useMemo(
    () => new Map(students.map((student) => [student.id, student])),
    [students]
  );

  const visibleRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return enrollments
      .map((enrollment) => ({
        ...enrollment,
        student: studentById.get(enrollment.student_id),
      }))
      .filter(({ student, section }) => {
        if (!term) return true;
        return [
          displayName(student),
          student?.studentid,
          student?.email,
          section,
        ].filter(Boolean).join(" ").toLowerCase().includes(term);
      });
  }, [enrollments, studentById, search]);

  const totalStudents = enrollments.length;
  const sectionCount = new Set(enrollments.map((row) => row.section)).size;

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-brand">
          <div className="admin-brand-mark">WST</div>
          <div>
            <span>ADMINISTRATION</span>
            <strong>Learning Management System</strong>
          </div>
        </div>
        <button type="button" className="admin-signout" onClick={onSignOut}>Sign out</button>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <p className="admin-side-label">WORKSPACE</p>
          <button type="button" className={`admin-nav-item ${activePage === "overview" ? "active" : ""}`} onClick={() => setActivePage("overview")}>▦ <span>Dashboard</span></button>
          <button type="button" className={`admin-nav-item ${activePage === "subjects" ? "active" : ""}`} onClick={() => setActivePage("subjects")}>▤ <span>Subject Management</span></button>
          <button type="button" className={`admin-nav-item ${activePage === "instructors" ? "active" : ""}`} onClick={() => setActivePage("instructors")}>♙ <span>Instructor Management</span></button>
          <button type="button" className={`admin-nav-item ${activePage === "invite-instructor" ? "active" : ""}`} onClick={() => setActivePage("invite-instructor")}>＋ <span>Create Instructor Account</span></button>
          <button type="button" className={`admin-nav-item ${activePage === "academic" ? "active" : ""}`} onClick={() => setActivePage("academic")}>▦ <span>Academic Management</span></button>
          <button type="button" className={`admin-nav-item ${activePage === "categories" ? "active" : ""}`} onClick={() => setActivePage("categories")}>☷ <span>Category Management</span></button>
          <button type="button" className={`admin-nav-item ${activePage === "classlists" ? "active" : ""}`} onClick={() => setActivePage("classlists")}>▣ <span>Classlist Management</span></button>
          <button type="button" className={`admin-nav-item ${activePage === "strategies" ? "active" : ""}`} onClick={() => setActivePage("strategies")}>✦ <span>Strategy Management</span></button>
          <div className="admin-nav-note">More administration modules will be added in upcoming stages.</div>
        </aside>

        {activePage === "strategies" ? (
          <StrategyManagement />
        ) : activePage === "classlists" ? (
          <ClasslistManagement />
        ) : activePage === "invite-instructor" ? (
          <InstructorInvite />
        ) : activePage === "categories" ? (
          <CategoryManagement />
        ) : activePage === "academic" ? (
          <AcademicManagement />
        ) : activePage === "instructors" ? (
          <InstructorManagement />
        ) : activePage === "subjects" ? (
          <SubjectManagement />
        ) : activePage === "overview" ? (
          <section className="admin-content">
            <div className="admin-page-heading"><div><p className="admin-eyebrow">ADMINISTRATOR WORKSPACE</p><h1>Dashboard</h1><p>Manage academic setup, instructor assignments, and student classlists.</p></div></div>
            <div className="admin-stat-grid">
              <article className="admin-stat-card"><span>Subject offerings</span><strong>{loadingSubjects ? "…" : subjects.length}</strong></article>
              <article className="admin-stat-card"><span>Enrolled students</span><strong>{loadingClasslist ? "…" : totalStudents}</strong></article>
              <article className="admin-stat-card"><span>Sections represented</span><strong>{loadingClasslist ? "…" : sectionCount}</strong></article>
            </div>
            <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Administrator tools</h2><p>Choose a workspace from the sidebar to continue.</p></div></div>
              <div className="admin-quick-links">
                <button type="button" onClick={() => setActivePage("subjects")}><strong>Subject Management</strong><span>Maintain the shared subject catalog.</span></button>
                <button type="button" onClick={() => setActivePage("instructors")}><strong>Instructor Management</strong><span>Review instructor profiles and teaching assignments.</span></button>
                <button type="button" onClick={() => setActivePage("invite-instructor")}><strong>Create Instructor Account</strong><span>Invite an instructor securely by email.</span></button>
                <button type="button" onClick={() => setActivePage("academic")}><strong>Academic Management</strong><span>Manage academic years, semesters, and terms.</span></button>
                <button type="button" onClick={() => setActivePage("categories")}><strong>Category Management</strong><span>Set shared assignment and assessment categories.</span></button>
                <button type="button" onClick={() => setActivePage("classlists")}><strong>Classlist Management</strong><span>Review students enrolled in subject offerings.</span></button>
                <button type="button" onClick={() => setActivePage("strategies")}><strong>Strategy Management</strong><span>Maintain the teaching strategies instructors can select.</span></button>
              </div>
            </section>
          </section>
        ) : (
          <section className="admin-content">
          <div className="admin-page-heading">
            <div>
              <p className="admin-eyebrow">ACADEMIC MANAGEMENT</p>
              <h1>Classlist Management</h1>
              <p>Review subject offerings and the students assigned to each class.</p>
            </div>
          </div>

          {error && <div className="admin-alert" role="alert">{error}</div>}

          <div className="admin-stat-grid">
            <article className="admin-stat-card"><span>Subject offerings</span><strong>{loadingSubjects ? "…" : subjects.length}</strong></article>
            <article className="admin-stat-card"><span>Enrolled students in selected class</span><strong>{loadingClasslist ? "…" : totalStudents}</strong></article>
            <article className="admin-stat-card"><span>Sections represented</span><strong>{loadingClasslist ? "…" : sectionCount}</strong></article>
          </div>

          <section className="admin-panel">
            <div className="admin-panel-heading"><div><h2>Subject classlists</h2><p>Select a teaching subject to view its enrolled students.</p></div>
              <button type="button" className="admin-refresh" onClick={() => window.location.reload()} disabled={loadingSubjects || loadingClasslist}>Refresh</button>
            </div>
            <div className="admin-filter-grid">
              <label>Teaching subject<select value={selectedSubjectId} onChange={(event) => setSelectedSubjectId(event.target.value)} disabled={loadingSubjects || !subjects.length}>
                {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.subject_code} — {subject.subject_title}</option>)}
              </select></label>
              <label>Search student<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, student ID, email, or section" /></label>
            </div>
            {selectedSubject && <div className="admin-subject-meta"><span>{selectedSubject.program || "Program not set"}</span><span>{selectedSubject.year_level}</span><span>{selectedSubject.academic_year} · {selectedSubject.semester} · {selectedSubject.term}</span></div>}
            <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Student ID</th><th>Student name</th><th>Section</th><th>Email</th><th>Enrollment status</th></tr></thead><tbody>
              {visibleRows.map(({ id, student_id, section, enrollment_status, student }) => <tr key={id}><td>{student?.studentid || student_id}</td><td><strong>{displayName(student)}</strong></td><td>{section || "—"}</td><td>{student?.email || "—"}</td><td><span className="admin-status">{enrollment_status}</span></td></tr>)}
              {!loadingClasslist && visibleRows.length === 0 && <tr><td colSpan="5" className="admin-empty">No enrolled students found for this subject.</td></tr>}
              {loadingClasslist && <tr><td colSpan="5" className="admin-empty">Loading classlist…</td></tr>}
            </tbody></table></div>
            <p className="admin-footnote">This first interface is read-only. Enrollment, transfer, and removal actions will be connected after the administrator workflow and database safeguards are finalized.</p>
          </section>
        </section>
        )}
      </div>
    </main>
  );
}
